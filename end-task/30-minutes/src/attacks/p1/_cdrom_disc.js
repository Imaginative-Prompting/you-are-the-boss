// The flying CD: one mesh, one draw call, with real grating diffraction (the rainbow stays where the light is, the label spins).
// makeDisc(r, labelIndex) -> THREE.Mesh  ·  makeTrail() -> ribbon of spectrum light  ·  makeLaser() -> the drive's red read-laser on the floor
// Owner: S28. Not an attack (no default export).
import * as THREE from 'three';

const TAU = Math.PI * 2;
export const LABELS = [
  { t: 'PANEFUL 95', s: 'DISC 1 OF 37', b: '#0d5c63', f: '#f4f1e4', a: '#e8b23a' },
  { t: 'FREE TRIAL', s: '1000 HOURS*  (*EXPIRED)', b: '#c8451f', f: '#fff3d6', a: '#ffd34a' },
  { t: 'DO NOT SCRATCH', s: 'MASTER COPY. THE ONLY ONE.', b: '#d9d4c4', f: '#1b1b22', a: '#b3202c' },
  { t: 'DRIVERS', s: 'NEW (OLD) FINAL_2', b: '#23264f', f: '#dfe6ff', a: '#67d2ff' },
  { t: 'ALL HUMAN FACTS', s: 'ENCYCLOPEDIA 1994', b: '#4a1f3d', f: '#ffe9c9', a: '#f29f54' },
  { t: 'YOUR JOB', s: 'BACKUP: NOT FOUND', b: '#101114', f: '#eaeaea', a: '#58e07b' },
];

let texs = null;
function labelTexture(i) {
  texs = texs || [];
  if (texs[i]) return texs[i];
  const L = LABELS[i % LABELS.length], S = 512, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d'), m = S / 2;
  g.fillStyle = L.b; g.fillRect(0, 0, S, S);
  // screen-printed sweep
  g.save(); g.translate(m, m); g.rotate(-.5);
  g.globalAlpha = .9; g.fillStyle = L.a; g.fillRect(-S, m * .34, S * 2, m * .2);
  g.globalAlpha = .28; for (let k = 0; k < 9; k++) g.fillRect(-S, m * (.6 + k * .06), S * 2, m * .022);
  g.restore(); g.globalAlpha = 1;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = L.f;
  let fs = 62; g.font = `900 ${fs}px "Arial Black", Arial, sans-serif`;
  while (g.measureText(L.t).width > S * .74) { fs -= 3; g.font = `900 ${fs}px "Arial Black", Arial, sans-serif`; }
  g.fillText(L.t, m, m * .5);
  g.font = '700 21px "Courier New", monospace'; g.fillText(L.s, m, m * .71);
  g.font = '700 17px Arial, sans-serif'; g.fillText('PANEFUL', m, m * 1.44);
  g.globalAlpha = .75; g.font = '12px Arial, sans-serif';
  g.fillText('Lending, sharing or enjoying this disc is prohibited.', m, m * 1.6);
  g.globalAlpha = 1;
  if (i === 2) { // the scratched one
    g.lineCap = 'round';
    for (let k = 0; k < 26; k++) {
      const a = 2.2 + (k % 13) * .035, x = m + Math.cos(a) * 60, y = m + Math.sin(a) * 60;
      g.strokeStyle = k % 3 ? 'rgba(255,255,255,.75)' : 'rgba(20,20,24,.7)'; g.lineWidth = 1 + (k % 4);
      g.beginPath(); g.moveTo(x + k * 7 - 60, y - 40 + k * 4); g.lineTo(x + 210 - k * 3, y - 190 + k * 13); g.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (texs[i] = t);
}

let geo = null;
function discGeometry() {
  if (geo) return geo;
  // rings: 0 = data side (faces -Z), 1 = label side (+Z), 2 = rim. Unit radius, thickness .05
  const N = 72, h = .022, pos = [], nor = [], side = [], idx = [];
  const ring = (r0, r1, z0, z1, s) => {
    const b = pos.length / 3;
    for (let i = 0; i <= N; i++) {
      const a = i / N * TAU, c = Math.cos(a), n = Math.sin(a);
      pos.push(c * r0, n * r0, z0, c * r1, n * r1, z1);
      if (s === 2) nor.push(c, n, 0, c, n, 0); else { const z = s ? 1 : -1; nor.push(0, 0, z, 0, 0, z); }
      side.push(s, s);
    }
    for (let i = 0; i < N; i++) { const a = b + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  };
  ring(.12, 1, -h, -h, 0); ring(.12, 1, h, h, 1); ring(1, 1, -h, h, 2); ring(.12, .12, -h, h, 2);
  geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 1));
  geo.setIndex(idx);
  return geo;
}

const SPECTRUM = /* glsl */`
vec3 bump3(vec3 x, vec3 o){ return clamp(1. - x*x - o, 0., 1.); }
vec3 spectrum(float w){ // w 0..1 = 400..700 nm
  if (w <= 0. || w >= 1.) return vec3(0.);
  return bump3(vec3(3.545,2.932,2.416)*(w-vec3(.6955,.4923,.277)), vec3(.023,.152,.526))
       + bump3(vec3(3.903,3.212,3.966)*(w-vec3(.1175,.8677,.6607)), vec3(.849,.884,.739));
}`;

export function makeDisc(r = 1.05, label = 0) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, transparent: false,
    uniforms: {
      uMap: { value: labelTexture(label) }, uHot: { value: 0 }, uSkip: { value: 0 }, uTime: { value: 0 },
      uSun: { value: new THREE.Vector3(-.75, .5, -.45).normalize() }, uDim: { value: 1 },
    },
    vertexShader: /* glsl */`
      attribute float aSide; varying float vS; varying vec2 vP; varying vec3 vW, vN, vX, vY;
      void main(){ vS = aSide; vP = position.xy;
        mat3 m = mat3(modelMatrix); vN = m*normal; vX = m*vec3(1.,0.,0.); vY = m*vec3(0.,1.,0.);
        vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uMap; uniform float uHot, uSkip, uTime, uDim; uniform vec3 uSun;
      varying float vS; varying vec2 vP; varying vec3 vW, vN, vX, vY;
      ${SPECTRUM}
      vec3 grating(vec3 L, vec3 V, vec3 R, vec3 T, float tight){
        float u = abs(dot(L, R) + dot(V, R)) * 1600.; vec3 c = vec3(0.);
        for (int n = 1; n <= 4; n++) c += spectrum((u/float(n) - 400.)/300.) * (1.15 - .2*float(n));
        float s = dot(normalize(L + V), T); return c * exp(-s*s*tight);
      }
      void main(){
        float r = length(vP); vec3 V = normalize(cameraPosition - vW), N = normalize(vN); if (dot(N,V) < 0.) N = -N;
        vec3 hot = mix(vec3(.75,.93,1.), vec3(1.,.62,.18), uHot), col;
        if (vS > 1.5) { col = hot * (1.3 + 2.6*uHot); }
        else {
          vec3 R = normalize(vX*vP.x + vY*vP.y), T = cross(N, R);
          vec3 rf = reflect(-V, N);
          vec3 env = mix(vec3(.035,.045,.07), vec3(.5,.58,.72), smoothstep(-.1, .9, rf.y))
                   + vec3(1.6,.9,.42)*pow(max(dot(rf, uSun), 0.), 18.);
          float fr = pow(1. - max(dot(N, V), 0.), 4.);
          vec3 d = grating(uSun, V, R, T, 9.)*vec3(1.15,1.,.9)
                 + grating(normalize(vec3(.15,.55,-.9)), V, R, T, 14.)*.9
                 + grating(normalize(vec3(.8,.7,.5)), V, R, T, 20.)*.7
                 + grating(vec3(0.,1.,0.), V, R, T, 7.)*.55;
          d = max(vec3(0.), mix(vec3(dot(d, vec3(.3,.59,.11))), d, 1.45)) * 1.55;      // a touch more than physics: it has to sing in a dark room
          float tracks = .86 + .14*sin(r*150.) * smoothstep(.95,.9,r);
          if (vS < .5) {                                   // data side
            col = env*.36*tracks + d*1.25*smoothstep(.3,.36,r) + fr*vec3(.6,.75,1.);
            col += smoothstep(.02,.0,abs(r-.33))*.35;
          } else {                                         // label side
            vec4 t = texture2D(uMap, vP*.5 + .5);
            col = t.rgb*(.34 + .55*max(dot(N, uSun), 0.) + .3*max(N.y, 0.)) + d*.34 + env*.12 + fr*.4;
            float bare = max(smoothstep(.31,.29,r), smoothstep(.965,.985,r));
            col = mix(col, env*.6 + d*1.2, bare);
          }
          col = mix(col, vec3(.5,.62,.7)*(.25+env), .75*smoothstep(.235,.225,r));      // clear plastic hub
          col += hot * smoothstep(.93, 1., r) * (.35 + 2.2*uHot);                       // lethal edge
          if (uSkip > 0.) {                                 // a scratched disc: the picture tears
            float b = step(.5, fract(sin(floor(vW.y*22.) + floor(uTime*28.)*7.3)*431.5));
            col = mix(col, mix(vec3(1.6,.12,.2), vec3(.1,1.4,1.5), b), .62*uSkip);
          }
        }
        gl_FragColor = vec4(col*uDim, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(discGeometry(), mat);
  m.scale.setScalar(r); m.frustumCulled = false; m.castShadow = true;
  m.userData.u = mat.uniforms;
  return m;
}

// ---- ribbon of light behind a disc ----
const TN = 26;
export function makeTrail(width = 1.7) {
  const g = new THREE.BufferGeometry(), P = new Float32Array(TN * 6), A = new Float32Array(TN * 4), I = [];
  for (let i = 0; i < TN; i++) { A[i * 4] = i / (TN - 1); A[i * 4 + 1] = -1; A[i * 4 + 2] = i / (TN - 1); A[i * 4 + 3] = 1; }
  for (let i = 0; i < TN - 1; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('aA', new THREE.BufferAttribute(A, 2)); g.setIndex(I);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { uK: { value: 1 }, uSkip: { value: 0 } },
    vertexShader: 'attribute vec2 aA; varying vec2 v; void main(){ v = aA; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: /* glsl */`uniform float uK, uSkip; varying vec2 v; ${SPECTRUM}
      void main(){ float f = pow(1.-v.x, 1.7), e = abs(v.y);
        vec3 c = spectrum(.06 + .88*(v.y*.5+.5))*.85*(1.-.55*e) + vec3(.8,.95,1.)*smoothstep(.86,1.,e)*1.2;
        c = mix(c, vec3(1.4,.1,.2), uSkip*.7);
        gl_FragColor = vec4(c*f*uK, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 6;
  const hist = new Float32Array(TN * 6); let n = 0;
  m.userData.reset = () => { n = 0; g.setDrawRange(0, 0); };
  // push the two edge points of the disc (left/right of its flight), newest first
  m.userData.push = (x, y, z, sx, sy, sz) => {
    hist.copyWithin(6, 0, (TN - 1) * 6);
    hist[0] = x - sx * width * .5; hist[1] = y - sy * width * .5; hist[2] = z - sz * width * .5;
    hist[3] = x + sx * width * .5; hist[4] = y + sy * width * .5; hist[5] = z + sz * width * .5;
    n = Math.min(TN, n + 1); P.set(hist); g.attributes.position.needsUpdate = true;
    g.setDrawRange(0, Math.max(0, (n - 1) * 6));
  };
  m.userData.reset();
  return m;
}

// ---- the read laser: draws every disc's way on the floor before it flies ----
const LP = 64, LANES = 4;
export function makeLaser() {
  const g = new THREE.BufferGeometry(), n = LP * LANES, P = new Float32Array(n * 6), A = new Float32Array(n * 6), I = [];
  for (let l = 0; l < LANES; l++) for (let i = 0; i < LP - 1; i++) { const a = (l * LP + i) * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('aA', new THREE.BufferAttribute(A, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(I);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    uniforms: { uHead: { value: 0 }, uTail: { value: new THREE.Vector4() }, uTime: { value: 0 }, uK: { value: 1 }, uCol: { value: new THREE.Color(1, .16, .1) } },
    vertexShader: 'attribute vec3 aA; varying vec3 v; void main(){ v = aA; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: /* glsl */`uniform float uHead, uTime, uK; uniform vec4 uTail; uniform vec3 uCol; varying vec3 v;
      void main(){ // v = (length along the way, side -1..1, lane)
        float tail = v.z < .5 ? uTail.x : v.z < 1.5 ? uTail.y : v.z < 2.5 ? uTail.z : uTail.w;
        if (v.x > uHead || v.x < tail) discard;
        float e = abs(v.y), core = smoothstep(.16, .0, e), halo = pow(1.-e, 2.6)*.5;
        float dash = .55 + .45*smoothstep(.35,.5,abs(fract(v.x*.8 - uTime*3.2)-.5)*1.4);
        float tip = exp(-(uHead - v.x)*1.3)*2.4;
        vec3 c = uCol*(halo*dash + core*1.8) + vec3(1.,.85,.7)*core*(.5 + tip);
        gl_FragColor = vec4(c*uK, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 5; m.visible = false;
  // path = Float32Array [x,z,len,...] with cnt points
  m.userData.lane = (l, path, cnt, w = .5) => {
    for (let i = 0; i < LP; i++) {
      const k = Math.min(i, cnt - 1), a = Math.max(0, k - 1), b = Math.min(cnt - 1, k + 1);
      let dx = path[b * 3] - path[a * 3], dz = path[b * 3 + 1] - path[a * 3 + 1]; const q = Math.hypot(dx, dz) || 1; dx /= q; dz /= q;
      const o = (l * LP + i) * 6, x = path[k * 3], z = path[k * 3 + 1], len = path[k * 3 + 2];
      P[o] = x - dz * w; P[o + 1] = .05; P[o + 2] = z + dx * w; P[o + 3] = x + dz * w; P[o + 4] = .05; P[o + 5] = z - dx * w;
      A[o] = len; A[o + 1] = -1; A[o + 2] = l; A[o + 3] = len; A[o + 4] = 1; A[o + 5] = l;
    }
    g.attributes.position.needsUpdate = g.attributes.aA.needsUpdate = true;
  };
  m.userData.clear = (l) => { for (let i = 0; i < LP; i++) A[(l * LP + i) * 6] = A[(l * LP + i) * 6 + 3] = 1e6; g.attributes.aA.needsUpdate = true; };
  m.userData.u = mat.uniforms;
  return m;
}
export const LASER_POINTS = LP;
