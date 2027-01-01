// SYSTEM RESTORE, the part that lives on while the boss does something else (owner: S39, attack file: attacks/p2/restore.js)
//
// plant(e)  a restore point is taken where the employee stands: a clock on the floor, a frozen copy of them, a calendar.
//           From now on every step they take is taped: the tape and "previous versions" of them stay on the floor.
// fire(A)   (the player's second press, or when the calendar runs out) they are pulled back along that very tape,
//           whatever they healed since is undone, their own old versions go off one after another towards them,
//           then the point itself, then a ring. Where they ran decides what the attack looks like.
import * as THREE from 'three';

const R = 3.3;            // blast at the restore point (m)
const LIFE = 6;           // s until it fires by itself
const REWIND = .62;       // s the pull back takes
const MAXV = 6;           // previous versions
const MAIN = .8, RING = .44; // s after landing: the point goes off / then the ring behind whoever rolled out of it
const STEP = 2.3;         // m between two versions
const MAXP = 420;         // path samples
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _n = new THREE.Matrix3(), _o = new THREE.Object3D();
const NAMES = ['_v1', '_v2', '_final', '_final_2', '_FINAL_final', '_final_v3_ok', '_USE_THIS_ONE', '_copy(8)', '_real_final'];
const fileName = e => { const w = String(e.name || e.def?.name || 'employee').toLowerCase().match(/[a-z]+/g) || ['employee']; return w[0] === 'the' ? w.slice(1).join('') : w[0]; };
const rnd = (a, b) => a + Math.random() * (b - a);
const hurtable = e => e && !e.dead && !(e.hp <= 0);

// ---------------------------------------------------------------- shaders
const NOISE = `float h1(float n){return fract(sin(n*91.345)*47453.5453);} float h2(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}`;

const dialMat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
  uniforms: { uFrac: { value: 1 }, uFire: { value: 0 }, uIn: { value: 0 }, uA: { value: 1 }, uMin: { value: 0 }, uHour: { value: 0 }, uR: { value: R } },
  vertexShader: `varying vec2 vP; uniform float uR; void main(){ vP=vec2(position.x,-position.y); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `varying vec2 vP; uniform float uFrac,uFire,uIn,uA,uMin,uHour,uR;
    float hand(vec2 p,float a,float len,float w){ vec2 d=vec2(sin(a),-cos(a)); float t=clamp(dot(p,d),-len*.16,len); return length(p-d*t)-w*(1.-.72*max(t,0.)/len); }
    void main(){
      float R=max(uR*uIn,.01), r=length(vP), aa=fwidth(r)*1.3+.002;
      float ang=fract(atan(vP.x,-vP.y)/6.2831853+1.);
      float in1=smoothstep(R+aa,R-aa,r);
      if(in1*uA<.003) discard;
      vec3 cool=vec3(.25,.85,1.), hot=vec3(1.,.13,.3), ac=mix(cool,hot,uFire);
      float wedge=step(ang,uFrac);
      vec3 col=mix(vec3(.008,.02,.075),ac*.36,wedge*(.25+.75*pow(r/R,2.2)));
      float al=in1*mix(.62,.8,wedge);
      float t60=abs(fract(ang*60.+.5)-.5)/60.*6.2831853*r, t12=abs(fract(ang*12.+.5)-.5)/12.*6.2831853*r;
      float tick=smoothstep(.02+aa,.02,t60)*step(R*.9,r)*step(r,R*.955);
      tick=max(tick,smoothstep(.06+aa,.06,t12)*step(R*.79,r)*step(r,R*.955));
      float ring=smoothstep(.055+aa,.055,abs(r-R*.978))*1.5+.55*smoothstep(.014+aa,.014,abs(r-R*.75))+.4*smoothstep(.012+aa,.012,abs(r-R*.4));
      float edge=smoothstep(.05,.0,abs(ang-uFrac)*6.2831853*r)*step(r,R*.95)*step(.001,uFrac)*step(uFrac,.999);
      float hd=min(hand(vP,uMin,R*.86,.07),hand(vP,uHour,R*.55,.11)); hd=min(hd,r-.17);
      float hands=smoothstep(aa,-aa,hd), glow=exp(-max(hd,0.)*7.)*.5;
      col+=ac*(ring*1.25+tick*1.5+edge*1.2+glow);
      col=mix(col,vec3(1.5,1.6,1.7),hands);
      al=max(al,clamp(ring+tick+hands+edge,0.,1.)*in1);
      gl_FragColor=vec4(col,al*uA);
    }`
});

const ghostMat = (col = 0x58d8ff) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { uT: { value: 0 }, uA: { value: 0 }, uHot: { value: 0 }, uGl: { value: .25 }, uC: { value: new THREE.Color(col) } },
  vertexShader: `varying vec3 vN,vV; varying float vY; uniform float uT,uGl; ${NOISE}
    void main(){ vec3 p=position; float s=floor(p.y*16.), k=floor(uT*14.); float g=step(1.-uGl*.55,h2(vec2(s,k)))*(h2(vec2(s,k+3.))-.5);
      p.x+=g*.42*uGl*2.; p.z+=g*.2*uGl; vY=p.y; vec4 mv=modelViewMatrix*vec4(p,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `varying vec3 vN,vV; varying float vY; uniform float uT,uA,uHot; uniform vec3 uC;
    void main(){ float f=pow(clamp(1.-abs(dot(normalize(vN),normalize(vV))),0.,1.),1.7); float sc=.62+.38*sin(vY*105.-uT*11.); float sw=(fract(vY*.42-uT*.55)-.5)*7.; float sweep=exp(-sw*sw);
      vec3 c=mix(mix(uC,vec3(1.,.12,.3),uHot),vec3(1.),f*.55+uHot*.25); float a=(.07+f*.95+sweep*.22+uHot*.35)*sc*uA; gl_FragColor=vec4(c*a*1.25,1.); }`
});

const tapeMat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
  uniforms: { uT: { value: 0 }, uA: { value: 0 }, uHot: { value: 0 }, uLen: { value: 1 }, uHead: { value: 1e4 } },
  vertexShader: `attribute vec2 aS; varying vec2 vS; void main(){ vS=aS; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `varying vec2 vS; uniform float uT,uA,uHot,uLen,uHead;
    void main(){ float y=abs(vS.y); float x=vS.x*1.15+uT*mix(1.6,9.,uHot)-y*.42; float f=fract(x); float aa=fwidth(x)*1.2+.01;
      float ch=smoothstep(.0,aa,f)*smoothstep(.42+aa,.42,f)*step(y,.72);
      float ed=smoothstep(.8,.86,y)*smoothstep(1.,.94,y);
      vec3 c=mix(vec3(.18,.82,1.),vec3(1.,.16,.34),uHot); float on=step(vS.x,uHead);
      float a=(.34*step(y,.9)+ch*.75+ed*.95)*uA*on*smoothstep(0.,.5,vS.x);
      gl_FragColor=vec4(mix(vec3(.01,.03,.1),c*1.7,clamp(ch+ed,0.,1.)),clamp(a,0.,1.)); }`
});

const tapeScreenMat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
  uniforms: { uT: { value: 0 }, uA: { value: 0 } },
  vertexShader: `varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy*2.,0.,1.); }`,
  fragmentShader: `varying vec2 vU; uniform float uT,uA; ${NOISE}
    void main(){ float k=floor(uT*48.); float ln=floor(vU.y*270.); float o=0.;
      for(int i=0;i<3;i++){ float fi=float(i); float c=fract(h1(fi+2.)+uT*(1.1+fi*.57)); float d=abs(vU.y-c); float w=.012+.05*h1(fi+7.);
        float n=step(.52,h2(vec2(floor(vU.x*(70.+50.*h1(ln+k))),ln+k*3.))); o+=smoothstep(w,0.,d)*(.12+.5*n); }
      o+=step(.988,h2(vec2(ln,k)))*step(h1(ln*3.+k),vU.x)*step(vU.x,h1(ln*3.+k)+.35)*.5;
      float scan=.035*sin(vU.y*1600.); vec3 c=vec3(.75,.9,1.)*o+vec3(.02,.05,.08)+scan;
      gl_FragColor=vec4(c*uA,1.); }`
});

const beamMat = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  uniforms: { uT: { value: 0 }, uA: { value: 0 } },
  vertexShader: `varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `varying vec2 vU; uniform float uT,uA; ${NOISE}
    void main(){ float c=floor(vU.x*84.); float sp=.8+h1(c)*2.4; float st=fract(vU.y*.9-uT*sp+h1(c+3.)); float s=smoothstep(.55,1.,st)*step(.35,h1(c+9.));
      float g=pow(clamp(1.-vU.y,0.,1.),1.6); vec3 col=mix(vec3(.2,.75,1.),vec3(1.),g); gl_FragColor=vec4(col*(g*.85+s*g*1.6)*uA,1.); }`
});

// ---------------------------------------------------------------- a frozen copy of whatever is under root, as one mesh
function bake(root, ox, oz) {
  root.updateWorldMatrix(true, true);
  const parts = []; let nv = 0, ni = 0;
  root.traverseVisible(o => {
    if (!o.isMesh || o.isInstancedMesh || o.userData.noGhost) return;
    const g = o.geometry, p = g && g.attributes.position; if (!p) return;
    const mt = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!mt || mt.isShaderMaterial || (mt.transparent && mt.opacity < .35)) return;
    if (nv + p.count > 60000) return;
    parts.push(o); nv += p.count; ni += g.index ? g.index.count : p.count;
  });
  if (!nv) return null;
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), I = new Uint32Array(ni);
  let v0 = 0, i0 = 0;
  for (const o of parts) {
    const g = o.geometry, p = g.attributes.position, n = g.attributes.normal, M = o.matrixWorld; _n.getNormalMatrix(M);
    for (let i = 0; i < p.count; i++) {
      _v.fromBufferAttribute(p, i); if (o.isSkinnedMesh) o.applyBoneTransform(i, _v); _v.applyMatrix4(M);
      const k = (v0 + i) * 3; P[k] = _v.x - ox; P[k + 1] = _v.y; P[k + 2] = _v.z - oz;
      if (n) { _v.fromBufferAttribute(n, i).applyMatrix3(_n).normalize(); N[k] = _v.x; N[k + 1] = _v.y; N[k + 2] = _v.z; } else N[k + 1] = 1;
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) I[i0++] = g.index.getX(i) + v0; else for (let i = 0; i < p.count; i++) I[i0++] = v0 + i;
    v0 += p.count;
  }
  const b = new THREE.BufferGeometry();
  b.setAttribute('position', new THREE.BufferAttribute(P, 3)); b.setAttribute('normal', new THREE.BufferAttribute(N, 3)); b.setIndex(new THREE.BufferAttribute(I, 1));
  b.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2.5);
  return b;
}

const canvasTex = (w, h, draw) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
};
const pageTex = n => canvasTex(256, 304, (x, w, h) => {
  x.fillStyle = '#f4f1e8'; x.fillRect(0, 0, w, h);
  x.fillStyle = '#c3271d'; x.fillRect(0, 0, w, 66); x.fillStyle = '#fff'; x.font = '700 30px "Segoe UI",Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(n > 0 ? 'YESTERDAY' : 'BACK THEN', w / 2, 35);
  x.fillStyle = '#15171c'; x.font = '800 190px "Segoe UI",Arial,sans-serif'; x.fillText(n > 0 ? String(n) : '◀◀', w / 2, 176, 210);
  x.fillStyle = '#7d7a72'; x.font = '600 21px "Segoe UI",Arial,sans-serif'; x.fillText('when it still worked', w / 2, 282);
  x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = 3; x.strokeRect(1.5, 1.5, w - 3, h - 3);
});
const tagTex = s => canvasTex(384, 64, (x, w, h) => {
  x.font = '600 30px "Segoe UI",Arial,sans-serif'; const tw = Math.min(w - 40, x.measureText(s).width + 28), l = (w - tw) / 2;
  x.fillStyle = 'rgba(3,12,48,.86)'; x.fillRect(l, 8, tw, 48); x.strokeStyle = '#7fe3ff'; x.lineWidth = 2; x.strokeRect(l + 1, 9, tw - 2, 46);
  x.fillStyle = '#e8fbff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, w / 2, 33, tw - 16);
});

// ---------------------------------------------------------------- the view (never built when headless)
class View {
  constructor(G) {
    this.G = G; const g = this.root = new THREE.Group(); g.name = 'restorePoint'; g.visible = false; G.scene.add(g);
    this.dial = new THREE.Mesh(new THREE.PlaneGeometry(R * 2.1, R * 2.1), dialMat()); this.dial.rotation.x = -Math.PI / 2; this.dial.position.y = .03; this.dial.renderOrder = 3; g.add(this.dial);
    this.dial.material.uniforms.uR.value = R;
    this.ghost = new THREE.Mesh(new THREE.BufferGeometry(), ghostMat()); this.ghost.frustumCulled = false; this.ghost.renderOrder = 6; g.add(this.ghost);
    // tape
    const tg = this.tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAXP * 6), 3).setUsage(THREE.DynamicDrawUsage));
    tg.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(MAXP * 4), 2).setUsage(THREE.DynamicDrawUsage));
    const ix = new Uint16Array((MAXP - 1) * 6); for (let i = 0; i < MAXP - 1; i++) ix.set([i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2], i * 6);
    tg.setIndex(new THREE.BufferAttribute(ix, 1)); tg.setDrawRange(0, 0);
    this.tape = new THREE.Mesh(tg, tapeMat()); this.tape.frustumCulled = false; this.tape.renderOrder = 4; g.add(this.tape);
    // versions
    this.vers = []; const tagG = new THREE.PlaneGeometry(1.5, .25);
    for (let i = 0; i < MAXV; i++) {
      const m = new THREE.Mesh(new THREE.BufferGeometry(), ghostMat(0x3f9dff)); m.frustumCulled = false; m.visible = false; m.renderOrder = 5; g.add(m);
      const t = new THREE.Mesh(tagG, new THREE.MeshBasicMaterial({ map: tagTex(NAMES[i]), transparent: true, depthWrite: false, toneMapped: false })); t.visible = false; t.renderOrder = 7; g.add(t);
      this.vers.push({ m, t, key: '' });
    }
    // calendar
    const cal = this.cal = new THREE.Group(); g.add(cal);
    const block = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.34, .16), new THREE.MeshStandardMaterial({ color: 0xd9d4c4, roughness: .7 })); block.position.z = -.09; cal.add(block);
    this.pages = [0, 1, 2, 3, 4, 5, 6].map(pageTex);
    const pg = new THREE.PlaneGeometry(1.12, 1.33); const pm = () => new THREE.MeshBasicMaterial({ map: this.pages[6], side: THREE.DoubleSide, toneMapped: false, color: 0xe8e8e8 });
    this.front = new THREE.Mesh(pg, pm()); cal.add(this.front);
    this.flip = new THREE.Group(); this.flip.position.y = .665; const fp = this.flipPage = new THREE.Mesh(pg, pm()); fp.position.y = -.665; fp.position.z = .012; this.flip.add(fp); cal.add(this.flip);
    const rg = new THREE.TorusGeometry(.06, .018, 8, 16), rm = new THREE.MeshStandardMaterial({ color: 0xcfd6de, metalness: 1, roughness: .2 });
    for (const x of [-.32, .32]) { const r = new THREE.Mesh(rg, rm); r.rotation.y = Math.PI / 2; r.position.set(x, .68, 0); cal.add(r); }
    // full-frame tape noise
    this.scr = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), tapeScreenMat()); this.scr.frustumCulled = false; this.scr.renderOrder = 999; this.scr.visible = false; g.add(this.scr);
    // beam
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(R * .92, R * .98, 11, 56, 1, true).translate(0, 5.5, 0), beamMat()); this.beam.visible = false; this.beam.renderOrder = 8; this.beam.frustumCulled = false; g.add(this.beam);
    // shards + pages
    this.NS = 150; this.NP = 34;
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-.09, -.12, 0, .1, -.05, 0, -.01, .15, 0]), 3)); sg.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]), 3));
    this.shards = new THREE.InstancedMesh(sg, new THREE.MeshBasicMaterial({ color: 0x9fe9ff, side: THREE.DoubleSide, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false }), this.NS);
    this.papers = new THREE.InstancedMesh(new THREE.PlaneGeometry(.42, .5), new THREE.MeshStandardMaterial({ map: this.pages[1], side: THREE.DoubleSide, roughness: .8, emissive: 0x333333 }), this.NP);
    for (const im of [this.shards, this.papers]) { im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); g.add(im); }
    this.sp = Array.from({ length: this.NS }, () => ({ l: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Vector3(), w: new THREE.Vector3(), s: 1 }));
    this.pp = Array.from({ length: this.NP }, () => ({ l: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Vector3(), w: new THREE.Vector3(), s: 1 }));
    this.noteM = new THREE.Mesh(new THREE.PlaneGeometry(3.3, .55), new THREE.MeshBasicMaterial({ map: tagTex('heal undone'), transparent: true, depthWrite: false, depthTest: false, toneMapped: false })); this.noteM.visible = false; this.noteM.renderOrder = 20; g.add(this.noteM); this.noteT = 9;
    this.si = 0; this.beamT = 9; this.hot = 0;
  }
  start(e, src, x, z) {
    this.root.visible = true; this.dial.position.set(x, .03, z); this.beam.position.set(x, 0, z);
    this.setGeo(this.ghost, src, x, z); this.ghost.position.set(x, 0, z); this.cal.position.set(x, 3.05, z);
    for (const v of this.vers) { v.m.visible = v.t.visible = false; }
    this.front.material.map = this.pages[6]; this.flip.visible = false; this.day = 6; this.flipT = 1; this.hot = 0; this.end = 0; this.a = 0;
    const U = this.dial.material.uniforms; U.uFire.value = 0; U.uIn.value = 0; U.uA.value = 1; U.uMin.value = 0; U.uHour.value = 1.1;
  }
  setGeo(mesh, src, x, z) { const g = src && bake(src, x, z); mesh.geometry.dispose(); mesh.geometry = g || new THREE.CapsuleGeometry(.32, 1.05, 4, 10).translate(0, .87, 0); }
  version(i, src, x, z, name) {
    const v = this.vers[i]; this.setGeo(v.m, src, x, z); v.m.position.set(x, 0, z); v.m.visible = true; v.m.material.uniforms.uHot.value = 0; v.m.material.uniforms.uA.value = 0;
    const key = name + NAMES[i % NAMES.length]; if (v.key !== key) { v.t.material.map?.dispose(); v.t.material.map = tagTex(key); v.key = key; }
    v.t.position.set(x, 2.12, z); v.t.visible = true; v.t.material.opacity = 0;
  }
  path(pts) {
    const P = this.tg.attributes.position, S = this.tg.attributes.aS, n = pts.length; if (n < 2) { this.tg.setDrawRange(0, 0); return; }
    for (let i = Math.max(0, (this.done || 0) - 2); i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], c = pts[i]; let dx = b.x - a.x, dz = b.z - a.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const w = .34;
      P.setXYZ(i * 2, c.x - dz * w, .036, c.z + dx * w); P.setXYZ(i * 2 + 1, c.x + dz * w, .036, c.z - dx * w); S.setXY(i * 2, c.s, -1); S.setXY(i * 2 + 1, c.s, 1);
    }
    this.done = n; P.needsUpdate = S.needsUpdate = true; this.tg.setDrawRange(0, (n - 1) * 6); this.tape.material.uniforms.uLen.value = pts[n - 1].s;
  }
  burst(x, z, n, pow, y = 1) {
    for (let i = 0; i < n; i++) { const s = this.sp[this.si = (this.si + 1) % this.NS]; const a = rnd(0, 6.283), u = rnd(.3, 1); s.l = rnd(.5, 1.05); s.p.set(x + Math.cos(a) * .25, y * rnd(.3, 1.7), z + Math.sin(a) * .25); s.v.set(Math.cos(a) * pow * u, rnd(.3, 1.2) * pow, Math.sin(a) * pow * u); s.r.set(rnd(0, 6), rnd(0, 6), rnd(0, 6)); s.w.set(rnd(-14, 14), rnd(-14, 14), rnd(-9, 9)); s.s = rnd(.8, 2.4); }
  }
  note(txt, x, z) { const m = this.noteM.material; m.map?.dispose(); m.map = tagTex(txt); this.noteM.position.set(x, 2.5, z); this.noteT = 0; this.noteM.visible = true; }
  pop(i) { const v = this.vers[i]; if (!v.m.visible) return; v.m.visible = v.t.visible = false; this.burst(v.m.position.x, v.m.position.z, 14, 5.5); }
  boom(x, z) {
    this.beamT = 0; this.beam.visible = true; this.ghost.visible = false; this.cal.visible = false; this.burst(x, z, 46, 9.5, 1.4);
    for (const s of this.pp) { const a = rnd(0, 6.283), u = rnd(1.5, 7); s.l = rnd(2, 3.4); s.p.set(x + Math.cos(a) * .5, rnd(.6, 3), z + Math.sin(a) * .5); s.v.set(Math.cos(a) * u, rnd(6, 13), Math.sin(a) * u); s.r.set(rnd(0, 6), rnd(0, 6), rnd(0, 6)); s.w.set(rnd(-7, 7), rnd(-7, 7), rnd(-7, 7)); s.s = rnd(.8, 1.5); }
  }
  ring(x, z) { for (let i = 0; i < 56; i++) { const a = i / 56 * 6.283, s = this.sp[this.si = (this.si + 1) % this.NS], q = R * 1.2; s.l = rnd(.4, .7); s.p.set(x + Math.cos(a) * q, .3, z + Math.sin(a) * q); s.v.set(Math.cos(a) * 13, rnd(1, 3.5), Math.sin(a) * 13); s.r.set(rnd(0, 6), rnd(0, 6), rnd(0, 6)); s.w.set(rnd(-14, 14), rnd(-14, 14), 0); s.s = rnd(1.4, 2.6); } this.G.sfx?.('notresponding-crash', { pos: { x, y: 1, z }, vol: 1, rate: .6 }); }
  update(rp, dt) {
    if (this.warm > 0) { if (--this.warm <= 0) { this.root.visible = false; this.root.position.y = 0; } return; }
    if (!this.root.visible) return;
    const t = this.t = (this.t || 0) + dt, cam = this.G.camera, live = rp.state !== 'idle', rew = rp.state === 'rewind';
    const D = this.dial.material.uniforms, T = this.tape.material.uniforms, Gh = this.ghost.material.uniforms;
    const inK = Math.min(1, rp.age / .4), pop = 1 + .12 * Math.sin(Math.min(1, inK) * Math.PI);
    this.hot += ((rp.fired ? 1 : 0) - this.hot) * Math.min(1, dt * 14);
    if (!live) this.end += dt;
    const out = live && !rp.boomed ? 1 : Math.max(0, 1 - this.end / .7);
    D.uIn.value = (1 - Math.pow(1 - inK, 3)) * pop * .93; D.uFrac.value = rp.fired ? 1 : Math.max(0, 1 - rp.age / LIFE); D.uFire.value = this.hot; D.uA.value = out;
    const spin = rew ? 26 : rp.fired ? 3 : 1.1 + rp.age * .35; D.uMin.value -= spin * dt; D.uHour.value -= spin * dt / 5;
    T.uT.value += dt; T.uHot.value = this.hot; T.uA.value = Math.min(1, rp.age / .3) * out * .9;
    T.uHead.value = rew ? rp.headS : rp.fired ? 1e4 : 1e4;
    Gh.uT.value = t; Gh.uA.value = Math.min(1, rp.age / .25) * out * 1.05; Gh.uHot.value = this.hot; Gh.uGl.value = rew ? 1.2 : .2 + .3 * this.hot; this.ghost.visible = live && !rp.boomed; this.cal.visible = live && !rp.boomed;
    // calendar: every second a torn-off page comes back
    const day = rp.fired ? 0 : Math.max(1, Math.ceil(LIFE - rp.age));
    if (day !== this.day) { this.day = day; this.flipT = 0; this.flipPage.material.map = this.pages[Math.min(6, day)]; this.flip.visible = true; if (rp.age > .1 && !rp.fired) this.G.sfx?.('os-tick', { pos: this.cal.position, vol: .5, rate: 1.25 - day * .07 }); }
    if (this.flipT < 1) { this.flipT = Math.min(1, this.flipT + dt / (rp.fired ? .12 : .3)); const k = this.flipT; this.flip.rotation.x = -(1 - k * k) * 2.9; if (k >= 1) { this.front.material.map = this.flipPage.material.map; this.flip.visible = false; } }
    this.cal.position.y = 3.05 + Math.sin(t * 2.1) * .06; const cs = (.2 + .8 * inK) * (1 + (1 - Math.min(1, this.flipT)) * .1) * (rp.fired ? 1.15 : 1); this.cal.scale.setScalar(cs);
    if (cam) { const c = cam.getWorldPosition(_v); this.cal.rotation.set(0, Math.atan2(c.x - this.cal.position.x, c.z - this.cal.position.z), 0); for (const v of this.vers) if (v.t.visible) v.t.rotation.y = Math.atan2(c.x - v.t.position.x, c.z - v.t.position.z); }
    for (const v of this.vers) if (v.m.visible) { const u = v.m.material.uniforms; u.uT.value = t + v.m.position.x; u.uA.value += ((live ? .62 : 0) - u.uA.value) * Math.min(1, dt * 9); u.uHot.value = this.hot; v.t.material.opacity = Math.min(1, u.uA.value * 1.5); if (!live && this.end > .5) v.m.visible = v.t.visible = false; }
    if (this.noteT < 1.7) { this.noteT += dt; const k = this.noteT; this.noteM.position.y = 2.45 + 1.1 * (1 - Math.exp(-k * 2.2)); this.noteM.scale.setScalar(Math.min(1, k * 9) * (1 + .25 * Math.exp(-k * 9))); this.noteM.material.opacity = Math.min(1, (1.7 - k) * 2.5); if (cam) this.noteM.quaternion.copy(cam.quaternion); } else this.noteM.visible = false;
    const S = this.scr.material.uniforms; const sa = rew ? 1 : 0; S.uA.value += (sa - S.uA.value) * Math.min(1, dt * (sa ? 30 : 11)); S.uT.value += dt; this.scr.visible = S.uA.value > .02;
    if (this.beamT < .75) { this.beamT += dt; const k = this.beamT / .75; this.beam.scale.set(.35 + .75 * Math.min(1, k * 5), 1, .35 + .75 * Math.min(1, k * 5)); const B = this.beam.material.uniforms; B.uT.value = this.beamT * 2; B.uA.value = Math.pow(1 - k, 1.5) * 1.5; } else this.beam.visible = false;
    let any = this.parts(this.shards, this.sp, dt, 15, .4); any = this.parts(this.papers, this.pp, dt, 9, 3.2) || any;
    if (!live && this.end > 1 && !any) this.root.visible = false;
  }
  parts(im, arr, dt, g, drag) {
    let any = false;
    for (let i = 0; i < arr.length; i++) {
      const s = arr[i]; if (s.l <= 0) { im.setMatrixAt(i, _m.makeScale(0, 0, 0)); continue; }
      any = true; s.l -= dt; const f = Math.exp(-drag * dt * .6); s.v.x *= f; s.v.z *= f; s.v.y = Math.max(s.v.y - g * dt, drag > 1 ? -1.5 : -30); s.p.addScaledVector(s.v, dt);
      if (s.p.y < .04) { s.p.y = .04; s.v.set(s.v.x * .5, -s.v.y * .25, s.v.z * .5); s.w.multiplyScalar(.5); }
      s.r.addScaledVector(s.w, dt); _q.setFromEuler(_e.set(s.r.x, s.r.y, s.r.z)); im.setMatrixAt(i, _m.compose(s.p, _q, _s.setScalar(s.s * Math.min(1, s.l * 3))));
    }
    im.instanceMatrix.needsUpdate = true; im.visible = any; return any;
  }
}

// ---------------------------------------------------------------- the rules
class RestorePoint {
  constructor(G) { this.G = G; this.state = 'idle'; this.age = 0; this.pts = []; this.vs = []; this.fired = false; this.view = null; }
  get active() { return this.state === 'armed' && this.e === this.G.emp; }
  get left() { return this.active ? LIFE - this.age : 0; }
  get dist() { const e = this.e; return this.active && e ? Math.hypot(e.pos.x - this.x, e.pos.z - this.z) : 0; }
  src(e) { return e.root || e.obj || e.group || e.mesh || e.rig?.root || null; }
  plant(e, atk) {
    if (!hurtable(e)) return false; this.atk = atk;
    const G = this.G; this.e = e; this.x = e.pos.x; this.z = e.pos.z; this.yaw = e.yaw || 0; this.state = 'armed'; this.age = 0; this.fired = false; this.boomed = this.rung = this.let = false; this.healed = 0; this.lastHp = e.hp;
    this.pts = [{ x: this.x, z: this.z, yaw: this.yaw, s: 0 }]; this.vs = []; this.sinceV = 0;
    if (!G.headless && G.scene) { try { this.view ||= new View(G); this.view.done = 0; this.view.start(e, this.src(e), this.x, this.z); this.view.path(this.pts); } catch (err) { console.warn('restorepoint view', err); this.view = null; } }
    G.sfx?.('restore-point', { pos: { x: this.x, y: 1, z: this.z }, vol: .9 }); G.bus?.emit('restorePoint', { emp: e, x: this.x, z: this.z });
    return true;
  }
  // strike: how the blows are made (A.strike of the running attack, or the engine's own when it goes off by itself). hold(): true while the last blow is held back
  fire(strike, o = {}) {
    if (!this.active) return false;
    const G = this.G, e = this.e; if (!hurtable(e)) { this.stop(); return false; }
    this.sample(true); this.state = 'rewind'; this.fired = true; this.k = 0; this.strike = strike; this.o = o; this.total = this.pts[this.pts.length - 1].s; this.headS = this.total; this.wait = 0; this.next = 0; this.bt = 0;
    this.lock(e, REWIND + .05); if (this.o.auto) G.sfx?.('restore-rewind', { pos: e.pos, vol: 1, rate: 1.9 }); G.shake?.(.25, REWIND); G.bus?.emit('restoreRewind', { emp: e, length: this.total });
    return true;
  }
  lock(e, s) {
    e.grabbed = true; e.grabbedBy = this.G.boss; e.grab?.(true); this.locked = e; e.rewound = this.G.t; if (e.vel) e.vel.x = e.vel.z = 0;
  }
  unlock() { const e = this.locked; if (e) { e.grabbed = false; e.pos.y = 0; if (e.state === 'grabbed') { e.state = 'down'; e.t = 0; e.lock = .22; e.inv = 0; } this.locked = null; } }
  auto() { const G = this.G, d = this.atk; if (!G.combat) return this.stop(); if (G.boss?.cds && d) G.boss.cds[d.id] = G.t + d.cool; this.fire(o => G.combat.strike({ ...o, atk: d }), { atk: d, auto: true, onUnheal: d?.unheal && (n => d.unheal(G, n)) }); }
  sample(force) {
    const e = this.e, l = this.pts[this.pts.length - 1], d = Math.hypot(e.pos.x - l.x, e.pos.z - l.z);
    if (d < (force ? .02 : .16)) return;
    if (this.pts.length < MAXP) this.pts.push({ x: e.pos.x, z: e.pos.z, yaw: e.yaw || 0, s: l.s + d }); else { l.x = e.pos.x; l.z = e.pos.z; }
    this.sinceV += d;
    if (this.sinceV > STEP && !force) {
      const far = Math.hypot(e.pos.x - this.x, e.pos.z - this.z) > R * .75 && this.vs.every(v => Math.hypot(v.x - e.pos.x, v.z - e.pos.z) > 1.5);
      if (far && this.vs.length < MAXV) { this.sinceV = 0; const i = this.vs.length; this.vs.push({ x: e.pos.x, z: e.pos.z, s: l.s + d }); try { this.view?.version(i, this.src(e), e.pos.x, e.pos.z, fileName(e)); } catch (err) { console.warn(err); } }
    }
    this.view?.path(this.pts);
  }
  at(s) { const P = this.pts; let i = P.length - 1; while (i > 0 && P[i - 1].s > s) i--; const b = P[i], a = P[Math.max(0, i - 1)], k = b.s > a.s ? (s - a.s) / (b.s - a.s) : 0; return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, yaw: b.yaw }; }
  update(dt) {
    const G = this.G, e = this.e; this.tick = G.t;
    if (this.state !== 'idle') {
      this.age += dt;
      if (!hurtable(e) || G.emp !== e) this.stop();
      else if (this.state === 'armed') {
        if (e.hp > this.lastHp) this.healed += e.hp - this.lastHp; this.lastHp = e.hp; this.sample();
        if (this.age >= LIFE) this.auto();
      } else if (this.state === 'rewind') {
        this.k = Math.min(1, this.k + dt / REWIND); const k = this.k, u = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; this.headS = this.total * (1 - u);
        const p = this.at(this.headS); e.pos.x = p.x; e.pos.z = p.z; e.pos.y = Math.sin(Math.PI * Math.min(1, k)) * .55; if ('yaw' in e) e.yaw = p.yaw; if (e.vel) e.vel.x = e.vel.z = 0;
        if (k >= 1) this.land();
      } else if (this.state === 'blast') this.blast(dt);
    }
    if (this.view) try { this.view.update(this, dt); } catch (err) { console.warn('restorepoint view', err); this.view.root.visible = false; this.view = null; }   // the picture may fail, the fight never
  }
  land() {
    const G = this.G, e = this.e; this.unlock(); this.state = 'blast'; this.bt = 0; this.next = 0; this.held = 0; this.boomed = false;
    if (this.healed > 0 && e.hp > 1) { const n = Math.min(this.healed, e.hp - 1); e.hp -= n; this.undone = n; this.view?.note('−' + Math.round(n) + ' HP   heal undone', this.x, this.z); G.bus?.emit('unheal', { emp: e, amount: n }); G.sfx?.('restore-unheal', { pos: e.pos, vol: 1 }); this.o.onUnheal?.(n, e); }
    G.shake?.(.35, .15); G.hitstop?.(.06);
    // their own versions, from the far end towards them: a fuse that burns home
    const n = this.vs.length, span = .42, c = { x: this.x, z: this.z };
    this.order = this.vs.map((v, i) => ({ i, v, at: .3 + span * (n - 1 - i) / Math.max(1, n) })).sort((p, q) => p.at - q.at);
    for (const q of this.order) this.strike({ shape: 'circle', at: { x: q.v.x, z: q.v.z }, r: 1.7, delay: q.at, dmg: 12, kb: 2, fx: false });
    this.main = this.strike({ shape: 'circle', at: c, r: R, delay: MAIN, dmg: 34, kb: 8, breaks: true, fx: 'slam' });       // the point
    this.ring = this.strike({ shape: 'ring', at: c, r0: R * 1.12, r: R * 2.5, delay: MAIN + RING, dmg: 14, kb: 5, fx: false });   // and everybody who rolled out of it: back in is safe
    this.boomAt = MAIN;
  }
  blast(dt) {
    const G = this.G; this.bt += dt;
    while (this.next < this.order.length && this.bt >= this.order[this.next].at) { const q = this.order[this.next]; this.view?.pop(q.i); G.sfx?.('notresponding-crash', { pos: { x: q.v.x, y: 1, z: q.v.z }, vol: .7, rate: .85 + this.next * .07 }); G.shake?.(.12, .1); this.next++; }
    if (!this.boomed) {
      if (this.o.holding?.() && this.held < .95 && this.bt > .45 && this.main) { // held back: the blow hangs, then falls .17 s after you let go
        this.held += dt; this.boomAt = Math.max(this.boomAt, this.bt + .17); const late = this.boomAt - this.bt;
        this.main.hitAt = Math.max(this.main.hitAt, G.t + late); this.main.endAt = this.main.hitAt + .06; if (this.ring) { this.ring.hitAt = this.main.hitAt + RING; this.ring.endAt = this.ring.hitAt + .06; }
      } else if (this.held > 0 && !this.let) { this.let = true; G.bus?.emit('release', { atk: this.o.atk, id: this.o.atk?.id }); }
      if (this.bt >= this.boomAt) {
        this.boomed = true; this.let = false; this.view?.boom(this.x, this.z); G.sfx?.('shutdown-blast', { pos: { x: this.x, y: 1, z: this.z }, vol: .9 }); G.sfx?.('notresponding-shatter', { pos: { x: this.x, y: 1, z: this.z }, vol: 1 }); G.shake?.(.8, .5); G.flash?.(0x9fe9ff, .3); this.stopT = 0;
      }
    } else if (!this.rung && (this.stopT += dt) >= RING) { this.rung = true; this.view?.ring(this.x, this.z); } else if (this.rung && (this.stopT += dt) > RING + .12) this.stop();
  }
  stop() { this.unlock(); if (this.state !== 'idle') { this.state = 'idle'; if (this.view) this.view.end = 0; } this.rung = false; }
}

export default {
  id: 'restorepoint', order: 56, sim: true,
  init(G) { const rp = G.restorePoint = new RestorePoint(G);
    if (!G.headless && G.scene) try { const v = rp.view = new View(G); v.root.traverse(o => { if (o.isMesh) o.visible = true; }); v.root.visible = true; v.root.position.y = -80; v.warm = 4; } catch (e) { console.warn('restorepoint view', e); rp.view = null; }
    const off = () => G.restorePoint.stop(); G.bus?.on?.('empDead', off); G.bus?.on?.('empEnter', off); G.bus?.on?.('bossDead', off);
    G.bus?.on?.('stagger', () => { if (rp.state === 'armed') { G.say?.('boss', 'Restore failed.'); rp.stop(); } }); },
  update(G, dt) { G.restorePoint?.update(dt); }
};
