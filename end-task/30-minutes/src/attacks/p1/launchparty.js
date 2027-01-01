// LAUNCH PARTY (S26). Room, all around me. The most awkward launch dance in software, used as a weapon.
// House lights down, truss and mirror ball (90 CD-ROMs) come down, the floor lights up. He claps. Every clap is a shape on the floor:
//   stick neutral = the routine (round me, then the ring outside, then the finger gun) · forward = finger gun · back = outer ring · side = half circle on that side
//   tap ROOM during the dance = one more move (up to 6) · HOLD ROOM = he comes in late, the clap hangs (catches everybody who dodges to the rhythm)
// Finale: the mirror ball drops on whoever has just finished rolling. HOLD = it hangs. Release = it comes down, and 90 CDs roll out in a ring.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2, BEAT = .62, TELE = .46, R_IN = 4.7, R_OUT = 9.2, NCD = 104, NCONF = 880, HEADS = 6;
const TRUSS_Y = 7.7, BALL_Y = 5.9;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k);
const PALGL = /* glsl */`
vec3 pal(float i){ i = mod(i, 4.0); return i < 1.0 ? vec3(0.03,0.52,1.0) : i < 2.0 ? vec3(1.0,0.035,0.30) : i < 3.0 ? vec3(1.0,0.52,0.02) : vec3(0.03,0.85,0.32); }
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }`;
const PREMUL = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, toneMapped: false };

let V = null;
function visuals(G) {
  if (V) return V;
  const g = new THREE.Group(); g.name = 'launchparty';
  // ── the floor
  const floorU = { uT: { value: 0 }, uIn: { value: 0 }, uK: { value: 0 }, uHit: { value: 9 }, uBeat: { value: 0 }, uHang: { value: 0 }, uS: { value: new THREE.Vector4() }, uL: { value: new THREE.Vector4() }, uC: { value: new THREE.Vector2() }, uPerf: { value: 0 } };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(20.6, 20.6).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    ...PREMUL, uniforms: floorU,
    vertexShader: `uniform vec2 uC; varying vec2 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xz - uC; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uT, uIn, uK, uHit, uBeat, uHang, uPerf; uniform vec4 uS, uL; varying vec2 vP; ${PALGL}
    float shp(vec2 p, vec4 s){
      float d = length(p); if (s.x < 0.5) return 0.0;
      if (s.x < 1.5) return step(d, s.z) * step(s.y, d);
      vec2 f = vec2(sin(s.w), cos(s.w)); float a = dot(p, f), e = abs(p.x * f.y - p.y * f.x);
      if (s.x < 2.5) return step(e, s.y) * step(0.0, a) * step(a, s.z);
      return step(acos(clamp(a / max(d, 0.001), -1.0, 1.0)), s.y) * step(d, s.z);
    }
    void main(){
      const float S = 0.86; vec2 q = vP / S, id = floor(q), f = fract(q) - 0.5, cc = (id + 0.5) * S; float cd = length(cc);
      if (cd > 9.75) discard;
      float n = h21(id), on = smoothstep(0.0, 0.10, uIn * 1.35 - cd / 9.75 * 1.2 - n * 0.06); if (on <= 0.0) discard;
      vec2 a = abs(f); float bx = max(a.x, a.y), fw = fwidth(q.x) + 0.012;
      float tile = 1.0 - smoothstep(0.455 - fw, 0.455 + fw, bx);
      float rim = smoothstep(0.30, 0.45, bx) * tile, core = 1.0 - smoothstep(0.0, 0.62, length(f));
      float pulse = exp(-uHit * 3.6);
      float ci = floor(mod(n * 4.0 + uBeat + mod(id.x + id.y, 2.0), 4.0));
      vec3 c = pal(ci) * (0.05 + 0.16 * n + 0.42 * pulse * step(0.45, h21(id + uBeat * 7.0)));
      c = mix(c, pal(floor(cd * 0.8 - uT * 5.0)) * 0.55, uPerf * 0.8);
      float inS = shp(cc, uS), inL = shp(cc, uL);
      vec3 warn = mix(vec3(1.0, 0.36, 0.03) * (0.30 + 1.25 * uK), vec3(2.6, 2.1, 1.4), smoothstep(0.80, 1.0, uK));
      warn *= 0.82 + 0.18 * sin(uT * 38.0) * uHang + 0.18 * (1.0 - uHang);
      c = mix(c, warn, inS * step(0.001, uK));
      float w = uHit - cd * 0.016; c += inL * step(0.0, w) * exp(-max(w, 0.0) * 8.5) * mix(vec3(2.6), pal(ci) * 3.0, smoothstep(0.02, 0.14, w));
      vec3 o = c * (0.55 * core + 0.55 + 1.1 * rim) * tile;
      o += vec3(0.02, 0.03, 0.05) * (1.0 - tile);
      gl_FragColor = vec4(o * on, 0.80 * on);
    }` }));
  floor.position.y = .028; floor.renderOrder = 2; g.add(floor);
  // ── house lights down + the mirror ball's dots on floor, walls and ceiling (one box around everything)
  const roomU = { uBall: { value: new THREE.Vector3(0, BALL_Y, 0) }, uA: { value: 0 }, uRot: { value: 0 }, uD: { value: 0 }, uBeat: floorU.uBeat, uHit: floorU.uHit };
  const room = new THREE.Mesh(new THREE.BoxGeometry(37.0, 8.84, 27.7), new THREE.ShaderMaterial({
    ...PREMUL, side: THREE.BackSide, uniforms: roomU,
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uBall; uniform float uA, uRot, uD, uBeat, uHit; varying vec3 vW; ${PALGL}
    void main(){
      vec3 d = normalize(vW - uBall); float lat = asin(clamp(d.y, -1.0, 1.0)), lon = atan(d.z, d.x);
      const float N = 17.0; float r = floor((lat / 3.14159 + 0.5) * N), rl = ((r + 0.5) / N - 0.5) * 3.14159, cl = cos(rl), cols = floor(max(3.0, 2.0 * N * cl));
      float u = (lon + uRot * (mod(r, 2.0) < 1.0 ? 1.0 : -0.6)) / 6.28318 * cols + r * 0.37;
      vec2 f = vec2((fract(u) - 0.5) / cols * 6.28318 * cl, lat - rl); float rn = h21(vec2(mod(floor(u), cols), r) + 3.0);
      float dt = smoothstep(0.050, 0.022, length(f)) * step(0.22, rn);
      vec3 c = mix(vec3(0.9, 0.95, 1.0), pal(floor(rn * 9.0) + uBeat), step(0.55, rn)) * dt * (0.45 + 0.9 * exp(-uHit * 4.0));
      gl_FragColor = vec4(c * uA, uD);
    }` }));
  room.position.y = 4.43; room.renderOrder = 1; g.add(room);
  // ── the truss
  const parts = [];
  for (const [r, y] of [[5.5, 0], [5.9, 0], [5.7, .32]]) parts.push(new THREE.TorusGeometry(r, .035, 5, 48).rotateX(Math.PI / 2).translate(0, y, 0));
  for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, s = new THREE.CylinderGeometry(.018, .018, .44, 4).rotateZ(i % 2 ? .5 : -.5).rotateY(-a); s.translate(Math.cos(a) * (i % 2 ? 5.6 : 5.8), .16, Math.sin(a) * (i % 2 ? 5.6 : 5.8)); parts.push(s); }
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4; parts.push(new THREE.CylinderGeometry(.03, .03, 4, 5).translate(Math.cos(a) * 5.7, 2.2, Math.sin(a) * 5.7)); }
  for (let i = 0; i < 2; i++) parts.push(new THREE.BoxGeometry(11.2, .07, .07).rotateY(i * Math.PI / 2));
  const truss = new THREE.Mesh(mergeGeometries(parts.map(p => { const q = p.index ? p.toNonIndexed() : p; q.deleteAttribute('uv'); return q; })), new THREE.MeshStandardMaterial({ color: 0x3a3d44, metalness: .9, roughness: .35, emissive: 0x0a0c12 }));
  g.add(truss);
  // ── moving heads, their beams, their pools on the floor
  const headG = mergeGeometries([new THREE.CylinderGeometry(.17, .2, .5, 12).translate(0, .1, 0).toNonIndexed(), new THREE.BoxGeometry(.5, .1, .12).translate(0, .42, 0).toNonIndexed()]);
  const heads = new THREE.InstancedMesh(headG, new THREE.MeshStandardMaterial({ color: 0x17181c, metalness: .5, roughness: .4 }), HEADS); heads.frustumCulled = false; g.add(heads);
  const col = new THREE.InstancedBufferAttribute(new Float32Array(HEADS * 3), 3);
  const beamG = new THREE.CylinderGeometry(.13, 1.15, 1, 28, 1, true).translate(0, -.5, 0); beamG.setAttribute('aC', col);
  const beamU = { uA: { value: 0 }, uT: floorU.uT };
  const beams = new THREE.InstancedMesh(beamG, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, uniforms: beamU,
    vertexShader: `attribute vec3 aC; varying vec3 vC, vN, vE, vW; varying float vH; void main(){ vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); mat3 m = mat3(instanceMatrix); vN = normalize(m * vec3(normal.x, 0.0, normal.z)); vE = cameraPosition - w.xyz; vW = w.xyz; vH = -position.y; vC = aC; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uA, uT; varying vec3 vC, vN, vE, vW; varying float vH;
    void main(){ float f = pow(abs(dot(normalize(vN), normalize(vE))), 2.4); float dust = 0.78 + 0.22 * sin(vW.x * 2.1 + uT * 0.8 + sin(vW.y * 3.0 - uT) * 1.4) * sin(vW.z * 1.7 - uT * 0.6);
      float near = smoothstep(1.2, 4.0, length(vE)); gl_FragColor = vec4(vC * f * dust * near * uA * (0.42 * pow(1.0 - vH, 1.4) + 0.05 + 0.8 * exp(-vH * 16.0)), 1.0); }` }), HEADS);
  beams.frustumCulled = false; beams.renderOrder = 6; g.add(beams);
  const poolG = new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2); poolG.setAttribute('aC', col);
  const pools = new THREE.InstancedMesh(poolG, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: beamU,
    vertexShader: `attribute vec3 aC; varying vec3 vC; varying vec2 vU; void main(){ vU = uv * 2.0 - 1.0; vC = aC; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uA; varying vec3 vC; varying vec2 vU; void main(){ float d = length(vU); gl_FragColor = vec4(vC * uA * (smoothstep(1.0, 0.75, d) * 0.22 + exp(-d * d * 4.0) * 0.2), 1.0); }` }), HEADS);
  pools.frustumCulled = false; pools.position.y = .034; pools.renderOrder = 3; g.add(pools);
  // ── the mirror ball: a core, a chain and 104 CD-ROMs
  const ball = new THREE.Group(); g.add(ball);
  const core = new THREE.Mesh(new THREE.SphereGeometry(1.02, 28, 18), new THREE.MeshStandardMaterial({ color: 0x14161c, metalness: .9, roughness: .3 })); ball.add(core);
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 9, 6).translate(0, 4.5, 0), truss.material); ball.add(chain);
  const cdU = { uT: floorU.uT, uGlow: { value: 1 } };
  const cds = new THREE.InstancedMesh(new THREE.RingGeometry(.036, .2, 26, 1), new THREE.ShaderMaterial({
    side: THREE.DoubleSide, toneMapped: false, uniforms: cdU,
    vertexShader: `varying vec2 vL; varying vec3 vN, vE, vTx, vTy; void main(){ mat4 m = modelMatrix * instanceMatrix; vec4 w = m * vec4(position, 1.0); mat3 r = mat3(m); vL = position.xy; vN = normalize(r * vec3(0,0,1)); vTx = normalize(r * vec3(1,0,0)); vTy = normalize(r * vec3(0,1,0)); vE = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uT, uGlow; varying vec2 vL; varying vec3 vN, vE, vTx, vTy;
    vec3 spec(float h){ return clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); }
    void main(){
      float r = length(vL); vec2 t = vL / max(r, 0.001); vec3 L = normalize(vec3(0.4, 0.9, 0.3)); vec3 h = normalize(vE + L);
      float a = dot(normalize(vTx * t.x + vTy * t.y), h), b = abs(dot(normalize(vTx * -t.y + vTy * t.x), h));
      float streak = pow(1.0 - min(b, 1.0), 7.0); vec3 rain = spec(fract(abs(a) * 1.9 + r * 1.6));
      float fres = pow(1.0 - abs(dot(vN, vE)), 2.0), glint = pow(max(dot(reflect(-vE, vN), L), 0.0), 26.0);
      vec3 c = vec3(0.10, 0.12, 0.16) + rain * rain * streak * 1.5 * uGlow + vec3(0.5, 0.62, 0.8) * fres * 0.35 + vec3(3.2) * glint;
      if (r < 0.062) c = vec3(0.35, 0.40, 0.46) * (0.6 + fres);
      gl_FragColor = vec4(c, 1.0);
    }` }), NCD);
  cds.frustumCulled = false; g.add(cds);
  const cd = []; const gold = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < NCD; i++) { const y = 1 - (i + .5) / NCD * 2, r = Math.sqrt(1 - y * y), a = i * gold; cd.push({ n: new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), a: i / NCD * TAU + (i % 3) * .02, s: .85 + (i * 37 % 10) / 24, v: (i % 4) ? 1 : .55 + (i * 13 % 10) / 28, y: (i % 4) ? 0 : 1.5 + (i * 7 % 10) * .5 }); }
  // the shadow of the ball on the floor
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 36).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uA: { value: 0 } }, vertexShader: `varying vec2 vU; void main(){ vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`, fragmentShader: `uniform float uA; varying vec2 vU; void main(){ gl_FragColor = vec4(0.0, 0.0, 0.0, uA * smoothstep(1.0, 0.35, length(vU))); }` }));
  shadow.position.y = .036; shadow.renderOrder = 4; g.add(shadow);
  g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });

  // ── confetti: lives on after the attack, lies on the floor for a while. All motion in the vertex shader.
  const cg = new THREE.PlaneGeometry(.11, .06), aP = new THREE.InstancedBufferAttribute(new Float32Array(NCONF * 4), 4), aV = new THREE.InstancedBufferAttribute(new Float32Array(NCONF * 4), 4);
  for (let i = 0; i < NCONF; i++) aP.array[i * 4 + 3] = -99;
  aP.setUsage(THREE.DynamicDrawUsage); aV.setUsage(THREE.DynamicDrawUsage); cg.setAttribute('aP', aP); cg.setAttribute('aV', aV);
  const confU = { uT: { value: 0 } };
  const conf = new THREE.InstancedMesh(cg, new THREE.ShaderMaterial({
    side: THREE.DoubleSide, toneMapped: false, uniforms: confU,
    vertexShader: `attribute vec4 aP, aV; uniform float uT; varying vec3 vC; ${PALGL}
    void main(){
      float t = uT - aP.w, k = 2.3, e = (1.0 - exp(-k * t)) / k, vt = 1.05 + aV.w * 0.9; vec3 p = aP.xyz + aV.xyz * e; p.y += vt * e - vt * t;
      p.xz += vec2(sin(t * 2.3 + aV.w * 40.0), cos(t * 1.9 + aV.w * 70.0)) * 0.22 * min(t, 1.0);
      float fl = 0.042 + aV.w * 0.012, air = smoothstep(0.0, 0.25, p.y - fl); p.y = max(p.y, fl);
      float a = aV.w * 60.0 + t * (5.0 + aV.w * 9.0) * air, y = aV.w * 91.0; vec3 q = position * step(0.0, t) * (1.0 - smoothstep(17.0, 20.0, t + aV.w * 3.0));
      float ca = cos(a * air + 1.5708 * (1.0 - air)), sa = sin(a * air + 1.5708 * (1.0 - air)); q = vec3(q.x, q.y * ca - q.z * sa, q.y * sa + q.z * ca); float cy = cos(y), sy = sin(y); q = vec3(q.x * cy + q.z * sy, q.y, -q.x * sy + q.z * cy);
      vec3 n = vec3(0.0, -sa, ca); vC = mix(pal(floor(aV.w * 16.0)), vec3(0.85), step(0.86, fract(aV.w * 7.7))) * (0.22 + 0.75 * abs(n.y) * air + 0.12 * (1.0 - air));
      gl_Position = projectionMatrix * viewMatrix * vec4(p + q, 1.0);
    }`, fragmentShader: `varying vec3 vC; void main(){ gl_FragColor = vec4(vC, 1.0); }` }), NCONF);
  { const m = new THREE.Matrix4(); for (let i = 0; i < NCONF; i++) conf.setMatrixAt(i, m); } conf.frustumCulled = false; conf.visible = false; conf.name = 'confetti'; G.scene.add(conf);

  const aim = Array.from({ length: HEADS }, () => new THREE.Vector3()), want = Array.from({ length: HEADS }, () => new THREE.Vector3());
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), D = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0), ZZ = new THREE.Vector3(0, 0, 1), Q2 = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1);
  const RGB = [[.05, .5, 1], [1, .05, .34], [1, .55, .05], [.05, .85, .35], [1, .93, .82]];
  V = {
    g, conf, floorU, roomU, beamU, ball, cx: 0, cz: 0, yaw: 0, in: 0, ballY: 12, bx: 0, bz: 0, rot: 0, crash: -1, cp: 0, sway: 0, out: 0, spot: null,
    open(x, z, yaw) {
      Object.assign(V, { cx: x, cz: z, yaw, in: 0, ballY: 12, bx: x, bz: z, crash: -1, out: 0, spot: null, live: true, closing: false, drop: false, age: 0, sway: 0 });
      floorU.uC.value.set(x, z); floor.position.x = x; floor.position.z = z; truss.position.set(x, 13, z); floorU.uHit.value = 9; floorU.uK.value = 0; floorU.uS.value.set(0, 0, 0, 0); floorU.uL.value.set(0, 0, 0, 0); floorU.uPerf.value = 0; floorU.uIn.value = 0;
      core.visible = chain.visible = true; shadow.material.uniforms.uA.value = 0; for (let i = 0; i < HEADS; i++) { aim[i].set(x + Math.cos(i / HEADS * TAU) * 9, 0, z + Math.sin(i / HEADS * TAU) * 9); } V.look(0); V.tick(0); g.visible = true; G.scene.add(g);
    },
    close() { if (V.live) V.closing = true; },
    kill() { V.live = false; G.scene.remove(g); },
    look(k) { // where the beams go for the next beat
      for (let i = 0; i < HEADS; i++) { const a = i / HEADS * TAU + k * 1.3, r = k % 2 ? 6.4 : 3.1; want[i].set(V.cx + Math.cos(a) * r, 0, V.cz + Math.sin(a) * r); const c = RGB[(i + k) % 4]; col.setXYZ(i, c[0], c[1], c[2]); } col.needsUpdate = true;
    },
    confetti(x, y, z, yaw, n, power, spread = .5) {
      conf.visible = true; V.confT = 21; const t = confU.uT.value;
      for (let i = 0; i < n; i++) {
        const j = V.cp; V.cp = (V.cp + 1) % NCONF; const a = yaw + (Math.random() - .5) * spread * 2, p = power * (.45 + Math.random() * .75), e = .75 + Math.random() * .55;
        aP.setXYZW(j, x, y, z, t); aV.setXYZW(j, Math.sin(a) * Math.cos(e) * p, Math.sin(e) * p, Math.cos(a) * Math.cos(e) * p, Math.random());
      } aP.needsUpdate = aV.needsUpdate = true;
    },
    tick(dt) { // the attack's own clock
      V.age += dt; if (V.in < 1) { V.in = Math.min(1, V.in + dt / .7); if (!V.drop) V.ballY = lerp(12, BALL_Y, ease(V.in)) - Math.sin(V.in * Math.PI) * .25; }
      if (V.closing || V.age > 14) { V.out = Math.min(1, V.out + dt / .9); if (V.out >= 1 && (V.crash < 0 || V.crash > 2.1)) return V.kill(); }
      floorU.uT.value += dt; floorU.uHit.value += dt; V.rot += dt * (V.crash >= 0 ? 0 : 1.1);
      const inn = V.in * (1 - V.out); floorU.uIn.value = V.in * (1 - V.out * 1.05); roomU.uA.value = inn * (V.crash >= 0 ? Math.max(0, 1 - V.crash * 5) : 1) * smooth(9.5, 6.4, V.ballY); roomU.uD.value = .56 * inn; roomU.uRot.value = V.rot * .8; beamU.uA.value = inn * 1.0;
      truss.position.y = lerp(13, TRUSS_Y, ease(clamp(V.in * 1.5, 0, 1))) + V.out * 5 + Math.sin(floorU.uT.value * 14) * .05 * Math.exp(-V.in * 3);
      ball.position.set(V.bx + Math.sin(floorU.uT.value * 2.2) * V.sway, V.ballY, V.bz); ball.rotation.y = V.rot; roomU.uBall.value.copy(ball.position);
      const k = 1 - Math.exp(-dt * 11);
      for (let i = 0; i < HEADS; i++) {
        if (V.spot) want[i].set(V.spot.x + Math.cos(i / HEADS * TAU) * .5, 0, V.spot.z + Math.sin(i / HEADS * TAU) * .5);
        aim[i].lerp(want[i], k); const a = i / HEADS * TAU; P.set(V.cx + Math.cos(a) * 5.7, truss.position.y - .3, V.cz + Math.sin(a) * 5.7); D.copy(aim[i]).sub(P); const l = D.length(); D.divideScalar(l); Q.setFromUnitVectors(DOWN, D);
        S.set(1, l, 1); beams.setMatrixAt(i, M.compose(P, Q, S)); heads.setMatrixAt(i, M.compose(P, Q, ONE)); P.set(aim[i].x, 0, aim[i].z); S.set(1.2, 1, 1.2); Q.identity(); pools.setMatrixAt(i, M.compose(P, Q, S));
      }
      beams.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = pools.instanceMatrix.needsUpdate = true;
      if (V.crash < 0) for (let i = 0; i < NCD; i++) { const c = cd[i]; D.copy(c.n).applyAxisAngle(UPY, V.rot); P.copy(ball.position).addScaledVector(D, 1.07); Q.setFromUnitVectors(ZZ, D); cds.setMatrixAt(i, M.compose(P, Q, ONE)); }
      else {
        V.crash += dt; const t = V.crash, fade = 1 - smooth(1.5, 2.1, t); core.visible = chain.visible = false;
        for (let i = 0; i < NCD; i++) {
          const c = cd[i], d = c.y ? c.v * 7 * (1 - Math.exp(-t * 1.6)) : 1.2 + 10.5 * t; let y = .2; if (c.y) y = Math.max(.05, .5 + c.y * t * 1.6 - 7 * t * t);
          P.set(V.bx + Math.sin(c.a) * d, y, V.bz + Math.cos(c.a) * d);
          if (c.y && y <= .051) Q.setFromAxisAngle(XX, -Math.PI / 2); else { Q.setFromAxisAngle(UPY, c.a + Math.PI / 2); Q2.setFromAxisAngle(ZZ, -d / .2 * .5); Q.multiply(Q2); if (c.y) { Q2.setFromAxisAngle(XX, t * 9 + i); Q.multiply(Q2); } }
          S.setScalar(Math.max(.001, fade * (c.y ? 1 : d > 9.6 ? Math.max(0, 1 - (d - 9.6) * .8) : 1))); cds.setMatrixAt(i, M.compose(P, Q, S));
        }
      }
      cds.instanceMatrix.needsUpdate = true; shadow.position.x = V.bx; shadow.position.z = V.bz;
    },
    shadow, truss,
  };
  return V;
}
const UPY = new THREE.Vector3(0, 1, 0), XX = new THREE.Vector3(1, 0, 0);
const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };

// the mirror ball goes on without him: it follows the target along the truss, HOLD ROOM keeps it hanging (while he already swings again), then it falls
function* dropBall(G, b, A, v, x, z) {
  let hold = 0, px = x, pz = z; const R = 3.4;
  const th = A.strike({ shape: 'circle', at: { x, z }, r: R, delay: 1, dmg: 27, kb: 10, fx: 'slam', breaks: true, color: 0xffb020, why: 'THE BALL WAS OVER YOU ALL ALONG' });
  try {
    A.sfx('party-riser');
    while (true) {
      const dt = (yield) || G.dt || 1 / 60; if (th.dead || th.gone) return; hold += dt;
      const p = A.predict(.32), k = 1 - Math.exp(-dt * 4.6), dx = (p.x - px) * k, dz = (p.z - pz) * k, m = Math.min(1, 13 * dt / Math.max(Math.hypot(dx, dz), 1e-6));
      px += dx * m; pz += dz * m; th.x = px; th.z = pz; th.hitAt = G.t + .46; th.endAt = th.hitAt + .05;
      if (v) { v.bx = px; v.bz = pz; v.sway = .12; if (v.in >= 1) v.ballY = BALL_Y + .08 * Math.sin(hold * 7); v.spot = v.spot || { x: 0, z: 0 }; v.spot.x = px; v.spot.z = pz; v.shadow.material.uniforms.uA.value = .5; v.shadow.scale.setScalar(R * (.62 + .1 * Math.sin(hold * 9))); }
      if (hold > .5 && (!A.holding || hold > 2.1)) break;
    }
    const fall = .46, y0 = v ? v.ballY : 0; let t = 0; th.hitAt = G.t + fall; th.endAt = th.hitAt + .05; if (v) { v.drop = true; v.sway = 0; }
    A.sfx('whoosh-heavy');
    while (t < fall) { t += (yield) || G.dt || 1 / 60; const k = Math.min(1, t / fall); if (v) { v.ballY = lerp(y0, .9, k * k * k); v.shadow.scale.setScalar(R * (.55 + .45 * k)); v.shadow.material.uniforms.uA.value = .5 + .35 * k; } if (th.dead) return; }
    if (v) { v.crash = 0; v.floorU.uHit.value = 0; v.shadow.material.uniforms.uA.value = 0; v.spot = null; v.look(7); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; v.confetti(px + Math.sin(a), .6, pz + Math.cos(a), a, 60, 12, .5); } }
    A.sfx('party-crash'); A.sfx('confetti'); A.shake(.8, .45); G.hitstop?.(.06);
    A.wave({ at: { x: px, z: pz }, r0: R + .2, speed: 10.5, width: .9, maxR: 9.6, dmg: 10, color: 0x7fd8ff, why: 'NINETY COMPACT DISCS' });
    let w = 0; while (w < .7) w += (yield) || G.dt || 1 / 60;
  } finally { v?.close(); }
}

export default {
  id: 'launchparty', name: 'LAUNCH PARTY', phase: 1, btn: 'room', dir: 'n', cd: 16, move: 0,
  desc: 'He dances: every clap is a shape on the floor. The stick picks the move, a tap keeps him dancing. Then the mirror ball drops: hold it over them.',
  tip: 'Drains stamina: every clap wants a roll. HOLD one clap back and they roll into it. Keep holding and the ball hangs while you already swing.',
  init(G) { if (G.headless || !G.scene) return null; return visuals(G).g; },
  tick(G, dt) {
    if (!V) return; if (V.live) V.tick(dt);
    if (V.conf.visible) { V.conf.material.uniforms.uT.value += dt; if ((V.confT -= dt) <= 0) V.conf.visible = false; }
  },
  *run(G, b, A) {
    const v = G.headless || !G.scene ? null : visuals(G), I = G.input, x = b.pos.x, z = b.pos.z;
    let forked = false;
    const press = () => { const q = b.queue; if (q && q.btn === 'room') { b.queue = null; return true; } return false; };
    const lean = s => ({ hips: [0, 0, s * .16], spine: [0, s * .12, s * .14], chest: [.05, s * .22, s * .12], head: [-.05, -s * .25, -s * .26] });
    try {
      // ── house lights out, truss down, floor on, arms open. HOLD: he can't find the beat, and neither can they.
      v?.open(x, z, b.yaw); G.bus?.emit('dance', { on: true });
      A.track(1.6); A.pose({ base: 'open', ...lean(1) }, .5); A.sfx('party-truss');
      A.say(['Launch party. Attendance is mandatory.', 'Everybody. On my beat. Not that one.'][(G.run?.used?.launchparty || 0) % 2]);
      yield* A.windup(.74, { max: 1.1, keepTrack: true }); press(); A.shake(.2, .15);

      // ── the dance
      let moves = 3, side = 1, perfect = 0, extra = 0;
      for (let i = 0; i < moves; i++) {
        A.winding = false; side = -side; let o, s; const dir = I?.dir || 'n', out = A.dist > R_IN + .4, tele = i ? TELE : .38;
        const kind = dir === 'f' ? 'point' : dir === 'b' ? 'ring' : dir === 's' ? 'half' : i % 3 === 2 ? 'point' : i === 0 ? (out && A.dist < R_OUT ? 'ring' : 'disc') : out ? 'ring' : 'disc';
        if (kind === 'disc') { o = { shape: 'circle', r: R_IN, dmg: 11, why: 'CLAPPED' }; s = [1, 0, R_IN, 0]; }
        else if (kind === 'ring') { o = { shape: 'ring', r0: R_IN - .5, r: R_OUT, dmg: 11, why: 'CLAPPED FROM AFAR' }; s = [1, R_IN - .5, R_OUT, 0]; }
        else if (kind === 'point') { b.yaw = A.angleTo(); o = { shape: 'line', len: 15, w: 2.6, yaw: b.yaw, dmg: 13, why: 'FINGER GUN' }; s = [2, 1.3, 15, b.yaw]; }
        else { const y = b.yaw - (I?.side || 1) * Math.PI / 2; o = { shape: 'arc', r: 7.4, angle: 3.5, yaw: y, dmg: 12, why: 'SWAYED INTO' }; s = [3, 1.75, 7.4, y]; }
        A.track(kind === 'point' ? 0 : 1.2); A.pose({ base: kind === 'point' ? 'cockR' : 'open', ...lean(side) }, tele * .6);
        const th = A.strike({ ...o, at: { x, z }, delay: tele, fx: false, kb: 5, group: 'dance', gap: .3, color: 0xffa21a });
        if (v) { v.floorU.uS.value.set(...s); v.look(i + 1); }
        let hang = 0, dt, on = false;
        while (G.t < th.hitAt - 1e-4 && !th.dead) {
          dt = (yield) || G.dt || 1 / 60; const left = th.hitAt - G.t;
          if (i && A.holding && left < .2 && hang < .8) { hang += dt; th.hitAt += dt; th.endAt += dt; if (hang > .1) th.o.why = 'ROLLED TO THE BEAT'; } // he comes in late. Nobody has ever danced like this
          if (press()) on = true;
          if (v) { v.floorU.uK.value = clamp(1 - left / tele, .02, 1); v.floorU.uHang.value = hang > 0 ? 1 : 0; }
          b.tilt.vz += side * dt * 9;
        }
        A.pose({ base: kind === 'point' ? 'throwR' : 'clap', ...lean(-side) }, .07);
        A.sfx('party-clap', { rate: 1 + i * .03 }); A.sfx('party-b' + Math.min(i, 5)); A.shake(.22 + i * .03, .16); b.seatHV += 1.5; b.tilt.vz -= side * 1.8;
        if (v) {
          v.floorU.uL.value.set(...s); v.floorU.uHit.value = 0; v.floorU.uS.value.x = 0; v.floorU.uK.value = 0; v.floorU.uBeat.value++;
          const a = b.yaw + side * 1.2, pt = kind === 'point'; v.confetti(x + Math.sin(a) * 1.3, 1.2, z + Math.cos(a) * 1.3, pt ? b.yaw : a, pt ? 90 : 60, 9.5, pt ? .25 : .9);
        }
        G.bus?.emit('beat', { i, kind, hang });
        // tap in the bar: one more move. On the beat: he's getting good at this, and that's frightening
        let t = 0; const rest = BEAT - TELE; A.winding = true;
        while (t < rest) { dt = (yield) || G.dt || 1 / 60; t += dt; if (press()) { on = true; if (t < .12) perfect++; } }
        if (on && moves < 6 && i === moves - 1) { moves++; extra++; } else if (on && moves < 6 && extra < 3) { moves++; extra++; }
        if (v) v.floorU.uPerf.value = perfect >= 2 ? 1 : 0;
      }
      A.winding = false;
      if (perfect >= 3) G.bus?.emit('secret', { id: 'on-beat', text: 'On the beat. Three times. He practised.' });

      // ── and that is the product
      forked = true; A.fork(dropBall(G, b, A, v, x, z)); A.pose('summonR', .22); A.track(1); A.say('And that is the product.');
      yield .5;
      A.recover?.(); A.pose('slump', .35); G.bus?.emit('dance', { on: false });
      yield .85; A.sfx('party-cough'); A.pose('glasses', .3); yield .35;
      A.say('Okay. Nobody filmed that.');
    } finally { A.winding = false; if (!forked) v?.close(); }
  },
};
