// RUBBER BAND (s49). The oldest office weapon there is: a paperclip, fired from a rubber band. Only this paperclip is six metres long.
// Two giant pushpins come down, the band goes tight between them, he hooks himself in and pulls back.
//   HOLD            = more stretch: further back, faster, more bounces (2 .. 6). The whole ricochet path is on the floor.
//   RELEASE         = the path goes white-hot (.42 s), then he fires himself.
//   HOLD on a wall  = he clings there, humming, and goes when YOU let go. That's how you break the rhythm they've just learned.
// Every bounce leans towards the target, the last one ends as a dart in the floor next to them: stuck, quivering, open.
import * as THREE from 'three';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const wrap = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const smooth = k => k * k * (3 - 2 * k);
const back = k => { const c = 1.9; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };

const N_MIN = 2, N_MAX = 6;          // bounces
const V0 = 30, V1 = 39;              // m/s: tap .. full stretch
const LANE = 2.5;                    // width of what he hits
const LOCK = .42, CLING = .24, CLING_MAX = 1.05;
const PIN = 4.1, DEPTH0 = 1.3, DEPTH1 = 5.4, BAND_Y = 1.32;
const T_FULL = 1.35;                 // seconds of holding for the full stretch

// ------------------------------------------------------------------ the path: a mirror that leans towards you
function bounds(G) { const r = 1.3; return { x: (G.arena?.hx ?? 17) - r, z: (G.arena?.hz ?? 13) - r }; }
function ray(p, yaw, B) {
  const dx = Math.sin(yaw), dz = Math.cos(yaw); let t = 1e9, nx = 0, nz = 1;
  if (dx > 1e-4) { const k = (B.x - p.x) / dx; if (k < t) { t = k; nx = -1; nz = 0; } } else if (dx < -1e-4) { const k = (-B.x - p.x) / dx; if (k < t) { t = k; nx = 1; nz = 0; } }
  if (dz > 1e-4) { const k = (B.z - p.z) / dz; if (k < t) { t = k; nx = 0; nz = -1; } } else if (dz < -1e-4) { const k = (-B.z - p.z) / dz; if (k < t) { t = k; nx = 0; nz = 1; } }
  t = clamp(t, 0, 60); return { x: p.x + dx * t, z: p.z + dz * t, len: t, nx, nz, yaw };
}
function bounceYaw(h, T, bend) {
  const dx = Math.sin(h.yaw), dz = Math.cos(h.yaw), mir = Math.atan2(h.nx ? -dx : dx, h.nz ? -dz : dz);
  const want = Math.atan2(T.x - h.x, T.z - h.z), y = mir + clamp(wrap(want - mir), -bend, bend), ny = Math.atan2(h.nx, h.nz);
  return ny + clamp(wrap(y - ny), -1.2, 1.2);          // never scrapes along the wall
}
function plan(p, yaw, n, T, B, bend) {
  const out = []; let P = { x: clamp(p.x, -B.x, B.x), z: clamp(p.z, -B.z, B.z) }, y = yaw, d = 0;
  for (let i = 0; i <= n; i++) {
    const h = ray(P, y, B); let len = h.len, ex = h.x, ez = h.z;
    if (i === n) { const al = (T.x - P.x) * Math.sin(y) + (T.z - P.z) * Math.cos(y); len = clamp(al + .6, 3, h.len); ex = P.x + Math.sin(y) * len; ez = P.z + Math.cos(y) * len; }
    out.push({ ax: P.x, az: P.z, bx: ex, bz: ez, len, yaw: y, d0: d, last: i === n, nx: h.nx, nz: h.nz });
    d += len; y = bounceYaw(h, T, bend); P = h;
  }
  out.total = d; return out;
}

// ------------------------------------------------------------------ everything you see (made once, then reused)
let L = null;
function bandTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#a9702c'); gr.addColorStop(.18, '#d9a052'); gr.addColorStop(.5, '#cf9242'); gr.addColorStop(.82, '#d9a052'); gr.addColorStop(1, '#97601f');
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 128);
  for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${i % 2 ? '70,35,5' : '255,225,170'},${.03 + Math.random() * .06})`; g.fillRect(Math.random() * 1024, Math.random() * 128, 6 + Math.random() * 60, 1 + Math.random() * 2); }
  g.fillStyle = 'rgba(66,30,6,.86)'; g.font = '900 58px Arial Narrow, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('PROPERTY OF PANEFUL  \u2022  DO NOT STRETCH', 512, 66, 980);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; return t;
}
function clipGeometry() {      // the classic: three bends, drawn as one wire, lying in the plane y=0, tip towards +z
  const P = [], arc = (cx, cz, r, a0, a1, n = 9) => { for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; P.push(new THREE.Vector3(cx + Math.cos(a) * r, 0, cz + Math.sin(a) * r)); } };
  P.push(new THREE.Vector3(-.36, 0, -1.2)); arc(.0, 1.9, .36, Math.PI, 0); arc(-.1, -2.1, .46, 0, -Math.PI); arc(.04, 2.35, .6, Math.PI, 0); P.push(new THREE.Vector3(.64, 0, -1.5));
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P, false, 'centripetal'), 110, .085, 7, false);
}
const FOG = { fog: false, transparent: true, depthWrite: false, toneMapped: false };
function build(G) {
  if (L) { if (L.root.parent !== G.scene) G.scene.add(L.root); return L; }
  const root = new THREE.Group(); root.name = 'rubberband'; root.visible = false;
  const std = o => new THREE.MeshStandardMaterial(o), M4 = new THREE.Matrix4();
  // pushpins
  const prof = [[0, .5], [.6, .5], [.7, .56], [.7, .66], [.58, .76], [.33, .88], [.26, 1.02], [.235, 1.3], [.26, 1.58], [.36, 1.78], [.56, 1.9], [.62, 1.98], [.62, 2.08], [.54, 2.16], [.2, 2.2], [0, 2.2]].map(a => new THREE.Vector2(a[0], a[1]));
  const pins = new THREE.InstancedMesh(new THREE.LatheGeometry(prof, 40), std({ roughness: .16, metalness: .05, envMapIntensity: 1.5 }), 2);
  pins.setColorAt(0, new THREE.Color('#e01b2b')); pins.setColorAt(1, new THREE.Color('#ffc41c')); pins.frustumCulled = false; pins.castShadow = true;
  const ng = new THREE.CylinderGeometry(.055, .012, 1.3, 12); ng.translate(0, 0, 0);
  const needles = new THREE.InstancedMesh(ng, std({ color: '#dfe6f0', roughness: .12, metalness: 1 }), 2); needles.frustumCulled = false;
  // the band: a closed loop, 104 x 8, rebuilt every frame while it lives
  const BN = 104, BM = 8, bg = new THREE.BufferGeometry(), bp = new Float32Array((BN + 1) * BM * 3), bn = new Float32Array((BN + 1) * BM * 3), bu = new Float32Array((BN + 1) * BM * 2), bi = [];
  const V8 = [.02, .1, .4, .49, .51, .6, .9, .99];
  for (let i = 0; i <= BN; i++) for (let k = 0; k < BM; k++) { const o = (i * BM + k) * 2; bu[o] = i / BN * 6; bu[o + 1] = (V8[k] * 2) % 1; }
  for (let i = 0; i < BN; i++) for (let k = 0; k < BM; k++) { const a = i * BM + k, b = i * BM + (k + 1) % BM, c = a + BM, d = b + BM; bi.push(a, b, c, b, d, c); }
  bg.setAttribute('position', new THREE.BufferAttribute(bp, 3).setUsage(THREE.DynamicDrawUsage)); bg.setAttribute('normal', new THREE.BufferAttribute(bn, 3).setUsage(THREE.DynamicDrawUsage)); bg.setAttribute('uv', new THREE.BufferAttribute(bu, 2)); bg.setIndex(bi);
  const bandM = std({ map: bandTexture(), roughness: .52, emissive: '#ff5a12', emissiveIntensity: 0, side: THREE.DoubleSide }); const band = new THREE.Mesh(bg, bandM); band.frustumCulled = false; band.castShadow = true;
  // the path on the floor
  const PQ = N_MAX + 1, pg = new THREE.BufferGeometry(), pp = new Float32Array(PQ * 12), pd = new Float32Array(PQ * 8), pi = [];
  for (let i = 0; i < PQ; i++) { const o = i * 4; pi.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); }
  pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('aD', new THREE.BufferAttribute(pd, 2)); pg.setIndex(pi);
  const U = { uT: { value: 0 }, uReveal: { value: 0 }, uHead: { value: 0 }, uLock: { value: 0 }, uFade: { value: 1 } };
  const path = new THREE.Mesh(pg, new THREE.ShaderMaterial({ ...FOG, uniforms: U, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3,
    vertexShader: 'attribute vec2 aD; varying vec2 v; void main(){v=aD;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 v; uniform float uT,uReveal,uHead,uLock,uFade;
    void main(){ float s=abs(v.x), d=v.y, a=0.;
      float edge=smoothstep(.84,.9,s)*(1.-smoothstep(.95,1.,s));
      float c=fract((d-uT*(5.+9.*uLock))/2.3+s*.42), ch=smoothstep(.0,.07,c)*(1.-smoothstep(.3,.4,c))*(1.-smoothstep(.74,.82,s));
      float ahead=d-uHead, near=exp(-max(ahead,0.)*.085)*uLock, gone=ahead<0.?exp(ahead*.42):1.;
      float rev=1.-smoothstep(uReveal-1.6,uReveal,d), tip=smoothstep(uReveal-1.8,uReveal-.4,d)*rev;
      a=(.13+edge*.95+ch*(.42+.5*near)+tip*1.2+near*.45)*rev*gone;
      vec3 col=mix(vec3(.5,.82,1.),vec3(1.,.12,.3),clamp(near*1.25,0.,1.)); col=mix(col,vec3(1.),clamp(tip*.7+edge*near*.5,0.,1.));
      if(ahead<0.) col=vec3(.5,.75,1.);
      gl_FragColor=vec4(col*a*uFade*1.25,1.); }` })); path.frustumCulled = false; path.renderOrder = 6;
  // where he will hit the wall
  const rg = new THREE.PlaneGeometry(4.4, 4.4), rings = new THREE.InstancedMesh(rg, new THREE.ShaderMaterial({ ...FOG, uniforms: U, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute float aAt; varying vec2 v; varying float d; void main(){v=uv*2.-1.;d=aAt;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 v; varying float d; uniform float uT,uReveal,uHead,uLock,uFade;
    void main(){ float r=length(v), ah=d-uHead; float on=smoothstep(d-.5,d+.5,uReveal);
      float R=.34+.6*clamp(ah/26.,0.,1.), ring=1.-smoothstep(.0,.05,abs(r-R)), dot_=1.-smoothstep(.1,.16,r), tick=step(abs(v.x*v.y),.004)*step(.4,r)*step(r,.62);
      float hit=ah<0.?exp(ah*.28):0., wave=(1.-smoothstep(0.,.12,abs(r-min(1.,-ah*.06))))*hit*2.4;
      float a=ah<0.?wave:(ring+dot_*.8+tick*.8)*on; gl_FragColor=vec4(mix(vec3(.6,.86,1.),vec3(1.,.2,.36),clamp(uLock*exp(-max(ah,0.)*.1)*1.3-hit,0.,1.))*a*uFade*step(r,1.),1.); }` }), N_MAX);
  rg.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(N_MAX), 1)); rings.frustumCulled = false; rings.renderOrder = 6;
  // the streak behind him: two crossed ribbons that follow the path round its corners
  const TN = 44, tg = new THREE.BufferGeometry(), tp = new Float32Array(TN * 4 * 3), ta = new Float32Array(TN * 4 * 2), ti = [];
  for (let i = 0; i < TN; i++) for (let k = 0; k < 4; k++) { const o = (i * 4 + k) * 2; ta[o] = i / (TN - 1); ta[o + 1] = k % 2 ? 1 : -1; }
  for (let i = 0; i < TN - 1; i++) for (const k of [0, 2]) { const o = i * 4 + k; ti.push(o, o + 1, o + 4, o + 4, o + 1, o + 5); }
  tg.setAttribute('position', new THREE.BufferAttribute(tp, 3).setUsage(THREE.DynamicDrawUsage)); tg.setAttribute('aU', new THREE.BufferAttribute(ta, 2)); tg.setIndex(ti);
  const TU = { uA: { value: 0 }, uT: U.uT }, trail = new THREE.Mesh(tg, new THREE.ShaderMaterial({ ...FOG, uniforms: TU, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute vec2 aU; varying vec2 v; void main(){v=aU;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 v; uniform float uA,uT; void main(){ float s=clamp(abs(v.y),0.,1.), k=clamp(1.-v.x,0.,1.); float core=1.-smoothstep(.0,.22,s), glow=(1.-s)*(1.-s);
      float st=.6+.4*sin(v.y*23.+v.x*7.-uT*60.); vec3 c=mix(vec3(.16,.42,1.),vec3(1.,.72,.34),k*k*k); gl_FragColor=vec4((c*glow*.55*st+vec3(1.,.96,.9)*core)*k*k*uA,1.); }` })); trail.frustumCulled = false; trail.renderOrder = 7;
  // afterimages: a hung window leaves copies of itself. So does he
  const GN = 18, gg = clipGeometry(), ghosts = new THREE.InstancedMesh(gg, new THREE.ShaderMaterial({ ...FOG, uniforms: U, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute float aBorn; varying float f; varying float b; void main(){vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);vec3 n=normalize((modelViewMatrix*instanceMatrix*vec4(normal,0.)).xyz);f=clamp(1.-abs(dot(n,normalize(-p.xyz))),0.,1.);b=aBorn;gl_Position=projectionMatrix*p;}',
    fragmentShader: 'varying float f; varying float b; uniform float uT; void main(){float k=1.-clamp((uT-b)/.5,0.,1.); gl_FragColor=vec4(mix(vec3(.2,.5,1.),vec3(.85,.95,1.),f)*(.18+f*f*1.1)*k*k,1.);}' }), GN);
  gg.setAttribute('aBorn', new THREE.InstancedBufferAttribute(new Float32Array(GN).fill(-9), 1)); ghosts.frustumCulled = false; ghosts.renderOrder = 7;
  for (let i = 0; i < GN; i++) ghosts.setMatrixAt(i, M4.makeScale(0, 0, 0));
  root.add(pins, needles, band, path, rings, trail, ghosts); G.scene.add(root);

  const o = new THREE.Object3D(), q = new THREE.Quaternion(), ax = new THREE.Vector3(), pts = new Float32Array((BN + 1) * 3);
  let gi = 0;
  L = { root, U, TU, pins, needles, band, bandM, path, rings, trail, ghosts,
    pin(i, x, z, y, tilt, tx, tz, s = 1) {       // tilt: leans towards (tx,tz) when the band pulls
      const l = Math.hypot(tx - x, tz - z) || 1; ax.set((tz - z) / l, 0, -(tx - x) / l); q.setFromAxisAngle(ax, tilt);
      o.position.set(x, y, z); o.quaternion.copy(q); o.scale.setScalar(s); o.updateMatrix(); pins.setMatrixAt(i, o.matrix);
      ax.set(0, .3 * s, 0).applyQuaternion(q); o.position.set(x + ax.x, y + ax.y, z + ax.z); o.updateMatrix(); needles.setMatrixAt(i, o.matrix);
      pins.instanceMatrix.needsUpdate = needles.instanceMatrix.needsUpdate = true;
    },
    // lx,lz / rx,rz = pins, hx,hz = the hook, wob = swing after the shot, y = height
    bandTo(lx, lz, rx, rz, hx, hz, tight, wob, ph, y, flop) {
      const w = .27 + .02 * tight, H = (.25 - .1 * tight), T = .055 - .018 * tight, S1 = .43, S2 = .5, S3 = .93;
      const ex = rx - lx, ez = rz - lz, el = Math.hypot(ex, ez) || 1, fx = -ez / el, fz = ex / el;
      for (let i = 0; i <= BN; i++) {
        const u = (i % BN) / BN; let s, side, x, z, py = y;
        if (u < S1) { s = u / S1; side = 1; } else if (u < S2) { s = -1; side = (u - S1) / (S2 - S1); } else if (u < S3) { s = 1 - (u - S2) / (S3 - S2); side = -1; } else { s = -2; side = (u - S3) / (1 - S3); }
        if (s >= 0) {
          const a = s < .5, k = a ? s * 2 : (s - .5) * 2, x0 = a ? lx : hx, z0 = a ? lz : hz, x1 = a ? hx : rx, z1 = a ? hz : rz; x = x0 + (x1 - x0) * k; z = z0 + (z1 - z0) * k;
          let nx = -(z1 - z0), nz = x1 - x0; const nl = Math.hypot(nx, nz) || 1, mix = Math.max(0, 1 - Math.abs(s - .5) * 14); nx = nx / nl * (1 - mix) + fx * mix; nz = nz / nl * (1 - mix) + fz * mix; const n2 = Math.hypot(nx, nz) || 1;
          x += nx / n2 * w * side; z += nz / n2 * w * side;
          const sw = Math.sin(Math.PI * s) * Math.cos(ph) + .45 * Math.sin(TAU * s) * Math.cos(ph * 1.63 + side) + .25 * Math.sin(3 * Math.PI * s) * Math.sin(ph * 2.4); x += fx * sw * wob; z += fz * sw * wob; py += Math.sin(Math.PI * s) * (Math.sin(ph * 1.31 + side * .8) * wob * .34 - flop);
        } else {
          const R = s === -1, cx = R ? rx : lx, cz = R ? rz : lz, ox = R ? rx - hx : lx - hx, oz = R ? rz - hz : lz - hz, b0 = Math.atan2(oz, ox), an = b0 + Math.PI / 2 - side * Math.PI;
          x = cx + Math.cos(an) * w * 1.02; z = cz + Math.sin(an) * w * 1.02;
        }
        const j = i * 3; pts[j] = x; pts[j + 1] = py; pts[j + 2] = z;
      }
      for (let i = 0; i <= BN; i++) {
        const a = ((i + BN - 1) % BN) * 3, b = ((i + 1) % BN) * 3; let tx = pts[b] - pts[a], tz = pts[b + 2] - pts[a + 2]; const tl = Math.hypot(tx, tz) || 1; const nx = tz / tl, nz = -tx / tl, j = i * 3;
        for (let k = 0; k < BM; k++) {
          const outer = k < 4 ? 1 : -1, v = k < 4 ? k : 7 - k, yy = [-1, -.72, .72, 1][v], tt = v === 0 || v === 3 ? .35 : 1, o3 = (i * BM + k) * 3;
          bp[o3] = pts[j] + nx * T * tt * outer; bp[o3 + 1] = pts[j + 1] + yy * H; bp[o3 + 2] = pts[j + 2] + nz * T * tt * outer;
          const ny = v === 0 ? -.75 : v === 3 ? .75 : yy * .15, nh = Math.sqrt(1 - ny * ny); bn[o3] = nx * outer * nh; bn[o3 + 1] = ny; bn[o3 + 2] = nz * outer * nh;
        }
      }
      bg.attributes.position.needsUpdate = bg.attributes.normal.needsUpdate = true;
    },
    setPath(S) {
      for (let i = 0; i < PQ; i++) {
        const s = S[i], a = i * 12, b = i * 8; if (!s) { for (let k = 0; k < 12; k++) pp[a + k] = 0; continue; }
        const nx = Math.cos(s.yaw) * LANE / 2, nz = -Math.sin(s.yaw) * LANE / 2, y = .05 + i * .004;
        pp.set([s.ax + nx, y, s.az + nz, s.ax - nx, y, s.az - nz, s.bx + nx, y, s.bz + nz, s.bx - nx, y, s.bz - nz], a);
        pd.set([1, s.d0, -1, s.d0, 1, s.d0 + s.len, -1, s.d0 + s.len], b);
      }
      pg.attributes.position.needsUpdate = pg.attributes.aD.needsUpdate = true;
      const at = rg.attributes.aAt; let c = 0;
      for (const s of S) if (!s.last && c < N_MAX) { o.position.set(s.bx - s.nx * 1.15, 1.9, s.bz - s.nz * 1.15); o.rotation.set(0, Math.atan2(s.nx, s.nz), 0); o.scale.setScalar(1); o.updateMatrix(); rings.setMatrixAt(c, o.matrix); at.array[c++] = s.d0 + s.len; }
      rings.count = c; rings.instanceMatrix.needsUpdate = true; at.needsUpdate = true;
    },
    streak(hist, y) {                          // hist: newest first [x,z,...]
      const n = hist.length / 2; for (let i = 0; i < TN; i++) {
        const k = Math.min(i, n - 1), m = Math.min(k + 1, n - 1), x = hist[k * 2], z = hist[k * 2 + 1]; let dx = x - hist[m * 2], dz = z - hist[m * 2 + 1]; const l = Math.hypot(dx, dz); if (l < 1e-4) { dx = 0; dz = 1; } else { dx /= l; dz /= l; }
        const w = .95 * (1 - i / TN) + .1, a = i * 12; tp[a] = x + dz * w; tp[a + 1] = y; tp[a + 2] = z - dx * w; tp[a + 3] = x - dz * w; tp[a + 4] = y; tp[a + 5] = z + dx * w; tp[a + 6] = x; tp[a + 7] = y + w; tp[a + 8] = z; tp[a + 9] = x; tp[a + 10] = y - w; tp[a + 11] = z;
      } tg.attributes.position.needsUpdate = true;
    },
    ghost(x, y, z, yaw, roll) { o.position.set(x, y, z); o.rotation.set(0, yaw, roll, 'YXZ'); o.scale.setScalar(1.15); o.updateMatrix(); ghosts.setMatrixAt(gi, o.matrix); gg.attributes.aBorn.array[gi] = U.uT.value; gi = (gi + 1) % GN; ghosts.instanceMatrix.needsUpdate = gg.attributes.aBorn.needsUpdate = true; },
    show() { root.visible = true; pins.visible = needles.visible = band.visible = path.visible = rings.visible = true; U.uHead.value = 0; U.uLock.value = 0; U.uReveal.value = 0; U.uFade.value = 1; TU.uA.value = 0; gg.attributes.aBorn.array.fill(-9); gg.attributes.aBorn.needsUpdate = true; },
    hide() { root.visible = false; },
  };
  return L;
}

export default {
  prewarm(G) { return G.headless || typeof document === 'undefined' ? null : build(G).root; },            // built while loading (systems/warmup.js), not in the middle of the fight
  id: 'rubberband', name: 'RUBBER BAND', phase: 2, btn: 'light', dir: 'f', cd: 7, move: 0,
  desc: 'Hooks himself into a giant rubber band and fires himself across the room. HOLD: more stretch, more bounces. HOLD again on a wall: wait, then go.',
  tip: 'Drains STAMINA: every bounce has to be dodged. Let them learn the beat, then cling to a wall for a moment and break it.',
  warm(G) { if (!G.headless) build(G); },
  *run(G, b, A) {
    const vis = !G.headless && typeof document !== 'undefined' ? build(G) : null, B = bounds(G), e0 = A.target || G.emp, tgt = () => (A.target || G.emp || e0)?.pos || { x: 0, z: 0 };
    const v3 = new THREE.Vector3(), place = (x, z, y, roll, pitch = 0, h = 1.05) => { b.ownRoot = true; body.rotation.set(pitch, y, roll, 'YXZ'); v3.set(0, h, 0).applyEuler(body.rotation); body.position.set(x - v3.x, h - v3.y, z - v3.z); };
    const dtOf = () => G.dt || 1 / 60, P = b.pos, body = !G.headless ? b.body?.root || b.root || null : null; let shot = null, t = 0; const uncam = sec => { if (shot && G.cam?.cur === shot) G.cam.release(sec); shot = null; };
    try {
      // ---- 1. two pushpins, one band
      let yaw = b.yawTo ? b.yawTo(tgt()) : b.yaw; const face = yaw;
      const fx = Math.sin(face), fz = Math.cos(face), rx = Math.cos(face), rz = -Math.sin(face);
      let cx = P.x + fx * 1.6, cz = P.z + fz * 1.6;                                    // middle of the band
      for (let i = 0; i < 24; i++) {                                                    // room to pull back, and both pins inside the walls
        const hx = cx - fx * DEPTH1, hz = cz - fz * DEPTH1; let mx = 0, mz = 0;
        for (const [x, z] of [[hx, hz], [cx + rx * PIN, cz + rz * PIN], [cx - rx * PIN, cz - rz * PIN]]) { mx = Math.abs(x) > B.x + .5 ? -Math.sign(x) * (Math.abs(x) - B.x - .4) : mx; mz = Math.abs(z) > B.z + .5 ? -Math.sign(z) * (Math.abs(z) - B.z - .4) : mz; }
        if (!mx && !mz) break; cx += mx * .6; cz += mz * .6;
      }
      const LP = { x: cx - rx * PIN, z: cz - rz * PIN }, RP = { x: cx + rx * PIN, z: cz + rz * PIN }, sx = P.x, sz = P.z;
      if (vis) { vis.show(); vis.path.visible = vis.rings.visible = false; }
      A.track(0); A.pose('coil', .4); A.sfx('clip-rise', { vol: .5 });
      A.winding = true;
      for (t = 0; t < .44;) {
        const dt = dtOf(); t += dt; const k = clamp(t / .3, 0, 1), fall = 15 * (1 - k * k), k2 = clamp((t - .24) / .2, 0, 1);
        P.x = sx + (cx - fx * DEPTH0 - sx) * smooth(clamp(t / .44, 0, 1)); P.z = sz + (cz - fz * DEPTH0 - sz) * smooth(clamp(t / .44, 0, 1)); b.vel.x = b.vel.z = 0; b.yaw = yaw;
        if (vis) { vis.U.uT.value += dt; const y = .1 + fall, sq = k >= 1 ? 1 : 1; vis.pin(0, LP.x, LP.z, y - .1, 0, P.x, P.z, sq); vis.pin(1, RP.x, RP.z, y - .1, 0, P.x, P.z, sq); vis.band.visible = k2 > 0; if (k2 > 0) vis.bandTo(LP.x, LP.z, RP.x, RP.z, cx, cz, .1, .5 * (1 - k2), t * 60, BAND_Y + (1 - k2) * 2, 0); }
        if (t >= .3 && !this._pin) { this._pin = true; A.sfx('rb-pin', { pos: LP, vol: 1 }); A.shake(.32, .22); }
        yield;
      }
      this._pin = false;

      // ---- 2. pull back. Hold = more
      A.say('I am stretching our resources.'); A.sfx('rb-stretch', { vol: 1 }); A.pose('dart', .35);
      const frame = G.cam?.frame ? G.cam.frame({ dist: 2.6, height: 1.6, fov: 4, id: 'rb' }, 6, { in: .8, out: .5 }) : null;
      let told = false, s = 0, n = N_MIN, segs = null, tw = 0, rev = 0; A.track(0);
      for (t = 0; ; ) {
        const dt = dtOf(); t += dt; const hold = A.holding && t < T_FULL + .9; s = Math.min(1, t / T_FULL);
        A._held = Math.max(0, t - .26); if (hold && t > .26 && !told) { told = true; G.bus.emit('hold', { id: this.id, atk: this }); }
        if (t > .26 && !hold) break;
        const want = Math.atan2(tgt().x - cx, tgt().z - cz); yaw = face + clamp(wrap(yaw + clamp(wrap(want - yaw), -1.5 * dt, 1.5 * dt) - face), -1.05, 1.05);
        const D = DEPTH0 + (DEPTH1 - DEPTH0) * (1 - (1 - s) ** 2) * (t < .26 ? t / .26 : 1), jit = s * s * .035;
        P.x = clamp(cx - Math.sin(yaw) * D + (G.rng() - .5) * jit, -B.x, B.x); P.z = clamp(cz - Math.cos(yaw) * D + (G.rng() - .5) * jit, -B.z, B.z); b.vel.x = b.vel.z = 0; b.yaw = yaw;
        const n2 = clamp(N_MIN + Math.floor(s * (N_MAX - N_MIN + .01)), N_MIN, N_MAX); if (n2 !== n) { n = n2; A.sfx('clip-tap', { vol: .5, rate: 1 + n * .08 }); G.input?.rumble?.(.2, .06); }
        tw -= dt; if (tw <= 0 || !segs) { tw = .05; segs = plan(P, yaw, n, tgt(), B, .5); if (vis) vis.setPath(segs); }
        rev += (segs.total + 2 - rev) * Math.min(1, dt * 7);
        if (vis) { vis.path.visible = vis.rings.visible = true; vis.U.uT.value += dt; vis.U.uReveal.value = rev; vis.bandM.emissiveIntensity = s * s * .55; const le = .1 + .2 * s; vis.pin(0, LP.x, LP.z, 0, le + (G.rng() - .5) * jit, P.x, P.z); vis.pin(1, RP.x, RP.z, 0, le + (G.rng() - .5) * jit, P.x, P.z); vis.bandTo(LP.x, LP.z, RP.x, RP.z, P.x - Math.sin(yaw) * .5, P.z - Math.cos(yaw) * .5, s, jit, t * 90, BAND_Y, 0); }
        yield;
      }

      // ---- 3. white-hot: this is where he goes
      G.bus.emit('release', { atk: this, id: this.id, held: A._held || 0 }); A.winding = false; A.wound = true;
      const V = V0 + (V1 - V0) * s, D = Math.hypot(cx - P.x, cz - P.z); segs = plan(P, yaw, n, tgt(), B, .5); if (vis) { vis.setPath(segs); vis.U.uReveal.value = segs.total + 3; }
      const lane = (g, delay, dmg) => {                       // the lane in short pieces, each one timed to when he is there
        const m = Math.max(1, Math.ceil(g.len / 5)), l = g.len / m;
        for (let i = 0; i < m; i++) A.strike({ shape: 'line', at: { x: g.ax + Math.sin(g.yaw) * l * i, z: g.az + Math.cos(g.yaw) * l * i }, yaw: g.yaw, len: l + .3, w: LANE - .42, delay: delay + (l * (i + .35)) / V, dur: .1, dmg, kb: 9, mark: false, fx: null, sfx: null, breaks: true, group: 'rb', gap: .42, onHit: () => { got++; if (!hitOnce) { hitOnce = true; A.say('Please find me attached.'); } G.hitstop(.07); A.sfx('clip-stab', { vol: 1 }); } });
      };
      let hitOnce = false, got = 0; const pay = d => got === 0 ? d : got === 1 ? Math.round(d * .6) : got === 2 ? Math.round(d * .4) : 4; lane(segs[0], LOCK, 24);
      A.strike({ shape: 'line', at: { x: cx, z: cz }, yaw: yaw, len: 3.2, w: PIN * 1.9, delay: LOCK + .05, dur: .1, dmg: 12, kb: 8, mark: false, fx: null, sfx: null, group: 'rb', gap: .42 });   // the band comes back too
      for (t = 0; t < LOCK;) { const dt = dtOf(); t += dt; const j = .07 * (1 - t / LOCK) + .02; b.yaw = yaw; b.vel.x = b.vel.z = 0; if (vis) { vis.U.uT.value += dt; vis.U.uLock.value = clamp(t / .18, 0, 1); vis.bandM.emissiveIntensity = .5 + s * .9 + Math.sin(t * 60) * .2; vis.bandTo(LP.x, LP.z, RP.x, RP.z, P.x - Math.sin(yaw) * .5 + (G.rng() - .5) * j, P.z - Math.cos(yaw) * .5 + (G.rng() - .5) * j, s, j * .5, t * 120, BAND_Y, 0); } yield; }

      // ---- 4. fly
      A.sfx('rb-twang', { vol: 1 }); A.shake(.55, .3); G.cam?.punch?.(7); G.cam?.kick?.(Math.sin(yaw), Math.cos(yaw), .8); A.say('Let me bounce something off you.'); G.input?.rumble?.(.9, .2); A.fx('dust', { x: cx, y: .1, z: cz }, { power: 1.6 });
      const e1 = tgt(), C = G.cam, lv = vis ? new THREE.Vector3(e1.x, 1.2, e1.z) : null;
      if (vis && C && C.shot && C.mode === 'follow' && G.camera) {
        const p0 = G.camera.position.clone(), p1 = p0.clone(); p1.x += (p0.x - e1.x) * .1; p1.z += (p0.z - e1.z) * .1; p1.y = Math.max(p0.y, 8.6); p1.x = clamp(p1.x, -G.arena.hx - .6, G.arena.hx + .6); p1.z = clamp(p1.z, -G.arena.hz - .5, G.arena.hz + .5);
        shot = C.shot({ from: p0, to: p1, time: .7, ease: 'out', look: () => lv, fov: G.camera.fov, fovTo: 62, hand: .2, blend: .2 });
      }
      const gaze = dt => { if (!lv) return; const q = tgt(), k = 1 - Math.exp(-dt * 6); lv.x += (q.x * .66 + P.x * .34 - lv.x) * k; lv.z += (q.z * .66 + P.z * .34 - lv.z) * k; };
      let bt = 0, head = 0, roll = 0, gd = 0; const hist = [];
      const bandStep = dt => { bt += dt; if (!vis) return; gaze(dt); const k = Math.exp(-bt * 2.6), fade = clamp((bt - 1.1) / .35, 0, 1); vis.bandM.emissiveIntensity = Math.max(0, .9 * (1 - bt * 3)); vis.bandTo(LP.x, LP.z, RP.x, RP.z, cx, cz, .15, 2.4 * k, bt * 46, BAND_Y - fade * 1.1, 0); const l = .28 * k * Math.cos(bt * 30); vis.pin(0, LP.x, LP.z, 0, l + fade * 1.45, cx - fx * 3, cz - fz * 3, 1 - fade * .999); vis.pin(1, RP.x, RP.z, 0, l + fade * 1.45, cx - fx * 3, cz - fz * 3, 1 - fade * .999); if (fade >= 1) vis.band.visible = vis.pins.visible = vis.needles.visible = false; };
      const put = (g, d, dt) => {                              // boss.js adds vel*dt afterwards, so take it off here
        const x = g.ax + Math.sin(g.yaw) * d, z = g.az + Math.cos(g.yaw) * d; P.x = x - Math.sin(g.yaw) * V * dt; P.z = z - Math.cos(g.yaw) * V * dt; b.setVel ? b.setVel(g.yaw, V) : 0; b.freeRoll = .1; b.yaw = b.heading = g.yaw; roll += dt * 17; if (body) place(x, z, g.yaw, roll);
        if (vis) { hist.unshift(x, z); if (hist.length > 88) hist.length = 88; vis.streak(hist, 1.25); vis.TU.uA.value = 1; vis.U.uT.value += dt; vis.U.uHead.value = g.d0 + d; if ((gd += V * dt) > 2.7) { gd = 0; vis.ghost(x - Math.sin(g.yaw) * 2, 1.25, z - Math.cos(g.yaw) * 2, g.yaw, roll); } }
      };
      for (let i = 0; i < segs.length; i++) {
        const g = segs[i];
        for (let d = 0; d < g.len;) { const dt = dtOf(); d = Math.min(g.len, d + V * dt); put(g, d, dt); bandStep(dt); yield; }
        b.vel.x = b.vel.z = 0; P.x = g.bx; P.z = g.bz; head = g.d0 + g.len;
        if (g.last) break;
        // ---- on the wall: he folds up, looks for you, and goes again
        const w = { x: g.bx - g.nx * 1.1, y: 1.3, z: g.bz - g.nz * 1.1 }; A.sfx('rb-boing', { pos: w, vol: 1, rate: .92 + i * .07 }); A.shake(.5, .22); G.cam?.kick?.(-g.nx, -g.nz, .7); G.input?.rumble?.(.7, .12); A.fx('sparks', w, { dir: { x: g.nx, y: .5, z: g.nz }, n: 40, color: 0xffd9a0 }); A.fx('clips', w, { dir: { x: g.nx, y: .6, z: g.nz }, power: 1.3 }); G.bus.emit('crash', { pos: { x: g.bx, y: 0, z: g.bz }, n: { x: -g.nx, z: -g.nz }, speed: 8, by: 'rubberband' });
        const left = segs.length - 1 - (i + 1), y2 = bounceYaw({ x: g.bx, z: g.bz, nx: g.nx, nz: g.nz, yaw: g.yaw }, A.predict ? A.predict(.3) || tgt() : tgt(), .62), rest = plan({ x: g.bx, z: g.bz }, y2, left, tgt(), B, .5);
        for (const r of rest) r.d0 += head; segs.length = i + 1; for (const r of rest) segs.push(r); segs.total = head + rest.total; if (vis) { vis.setPath(segs.slice(i + 1)); vis.U.uReveal.value = segs.total + 3; vis.U.uHead.value = head; }
        const nx = segs[i + 1], extra = nx.last ? .2 : 0; let c = 0, gone = false;
        const quick = !A.holding; if (quick) { lane(nx, CLING + extra, pay(nx.last ? 20 : 16)); gone = true; }
        for (; ;) {
          const dt = dtOf(); c += dt; const q = clamp(c / CLING, 0, 1); b.vel.x = b.vel.z = 0; b.yaw = b.heading = g.yaw + wrap(nx.yaw - g.yaw) * smooth(q); if (body) { place(g.bx, g.bz, b.yaw, roll + Math.sin(c * 70) * .1); const sq = 1 - .45 * Math.sin(Math.PI * Math.min(1, q * .8)); body.scale.set(1 + (1 - sq) * .5, 1 + (1 - sq) * .5, sq); }
          if (vis) { vis.U.uT.value += dt; vis.TU.uA.value = Math.max(0, 1 - c * 5); vis.U.uLock.value = gone ? 1 : .45 + .3 * Math.sin(c * 40); } bandStep(dt);
          if (!gone && (!A.holding || c > CLING_MAX)) { gone = true; lane(nx, .26 + extra, pay(nx.last ? 24 : 20)); c = CLING - .26; }
          if (gone && c >= CLING + extra) break;
          yield;
        }
        if (body) body.scale.set(1, 1, 1); A.sfx('clip-whip', { vol: .8, rate: 1 + i * .06 }); hist.length = 0;
      }

      // ---- 5. a dart in the floor. That's the opening
      uncam(.55);
      if (vis) { vis.U.uHead.value = segs.total + 1; vis.TU.uA.value = 0; }
      if (body) { body.scale.set(1, 1, 1); body.rotation.order = 'XYZ'; b.ownRoot = false; }
      A.pose('stuck', .08); A.strike({ shape: 'circle', at: { x: P.x, z: P.z }, r: 2.6, delay: .02, dur: .08, dmg: pay(14), kb: 7, mark: false, fx: 'slam', breaks: true, sfx: null, group: 'rb', gap: .42 });
      A.recover();
      A.sfx('rb-quiver', { vol: 1 }); A.sfx('clip-slam', { vol: .8 }); A.shake(.6, .35); G.cam?.unframe?.(frame);
      const rec = .85 + .15 * n;
      for (t = 0; t < rec;) { const dt = dtOf(); t += dt; b.vel.x = b.vel.z = 0; const q = Math.exp(-t * 2.4) * .3 * Math.sin(t * 52); if (body && !G.headless) { place(P.x, P.z, b.yaw, q, 0, 0); } bandStep(dt); if (vis) { vis.U.uT.value += dt; vis.U.uFade.value = Math.max(0, 1 - t * 2); } if (t > .55 && !hitOnce && !this._s) { this._s = true; A.say('It looks like I am stuck. Would you like to help?'); } if (t > rec - .4 && !this._u) { this._u = true; A.pose('idle', .35); } yield; }
    } finally {
      uncam(.35);
      this._s = this._u = this._pin = false; b.freeRoll = 0; b.ownRoot = false; if (body) { body.rotation.set(0, b.yaw, 0, 'XYZ'); body.scale.set(1, 1, 1); } if (vis) vis.hide();
    }
  },
};
