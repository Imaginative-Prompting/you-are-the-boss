// The look of the whole game goes through here.
// scene -> HDR (MSAA) -> half-res AO + floor reflections -> bloom -> (DOF) -> grade -> FXAA/upscale -> screen
// Use:
//   const pipe = createPipeline(renderer, { quality: 'high' });
//   pipe.setSize(cssW, cssH); each frame: pipe.render(scene, camera, dt);
//   pipe.fx.flash('#fff', 0.8, 0.15); pipe.fx.punch(0.6); pipe.fx.radial(x, y, 0.5, 0.25); pipe.fx.fade(1, 0.5); pipe.fx.letterbox(true);
//   pipe.grade is a plain object: write to it, or pipe.to({..}, seconds) to glide there.
import * as THREE from 'three';

const TRI = (() => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
  return g;
})();

const VERT = /* glsl */`
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

function pass(fragmentShader, uniforms, defines) {
  return new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader, uniforms, defines: defines || {},
    depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending,
  });
}

const DEPTH = /* glsl */`
uniform sampler2D tDepth;
uniform mat4 uProjInv; uniform mat4 uProj; uniform mat4 uViewInv; uniform mat4 uView;
vec3 viewPos(vec2 uv){ float d = texture2D(tDepth, uv).x; vec4 c = uProjInv * vec4(vec3(uv, d) * 2.0 - 1.0, 1.0); return c.xyz / c.w; }
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
`;

const AO_FRAG = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D tColor; uniform vec2 uPx; uniform float uAoRadius; uniform float uTime; uniform float uReflect; uniform float uRough; uniform float uCarpet;
${DEPTH}
void main(){
  float d = texture2D(tDepth, vUv).x;
  if (d >= 0.99999) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
  vec3 P = viewPos(vUv);
  vec3 r = viewPos(vUv + vec2(uPx.x, 0.0)), l = viewPos(vUv - vec2(uPx.x, 0.0));
  vec3 u = viewPos(vUv + vec2(0.0, uPx.y)), b = viewPos(vUv - vec2(0.0, uPx.y));
  vec3 dx = abs(r.z - P.z) < abs(l.z - P.z) ? r - P : P - l;
  vec3 dy = abs(u.z - P.z) < abs(b.z - P.z) ? u - P : P - b;
  vec3 N = normalize(cross(dx, dy));
  float n0 = ign(gl_FragCoord.xy);
  // ambient occlusion: spiral
  float occ = 0.0;
  float rad = uAoRadius;
  float sr = clamp(rad * uProj[1][1] * 0.5 / max(-P.z, 0.3), 0.004, 0.22);
  float asp = uPx.y / uPx.x;
  for (int i = 0; i < AO_N; i++) {
    float a = (float(i) + n0) / float(AO_N);
    float th = a * 6.2831853 * 3.0 + n0 * 6.2831853;
    vec2 o = vec2(cos(th) / asp, sin(th)) * a * sr;
    vec3 S = viewPos(vUv + o) - P;
    float dd = dot(S, S);
    float nd = dot(S, N);
    float f = max(1.0 - dd / (rad * rad), 0.0);
    occ += max(nd - 0.02 - 0.004 * -P.z, 0.0) / (sqrt(dd) + 0.02) * f;
  }
  float ao = clamp(1.0 - occ * 2.2 / float(AO_N), 0.0, 1.0);
  ao *= ao;
  // floor reflections: only where we look at the floor (world y ~ 0, normal up)
  vec3 refl = vec3(0.0);
  #ifdef SSR
  if (uReflect > 0.001) {
    vec3 W = (uViewInv * vec4(P, 1.0)).xyz;
    vec3 Nw = mat3(uViewInv) * N;
    if (abs(W.y) < 0.06 && Nw.y > 0.8 && !(uCarpet > 0.5 && abs(W.x) < 2.2 && abs(W.z) > 6.45)) {
      vec3 up = mat3(uView) * vec3(0.0, 1.0, 0.0);
      vec3 V = normalize(P);
      float n1 = ign(gl_FragCoord.yx + 17.0) - 0.5, n2 = n0 - 0.5;
      vec3 R = normalize(reflect(V, up) + vec3(n1, n2, n1 * n2) * uRough);
      float stp = 0.16; vec3 p = P + R * (0.08 + stp * n0 * 0.8);
      float hit = 0.0; vec2 huv = vec2(0.0);
      for (int i = 0; i < SSR_N; i++) {
        vec4 c = uProj * vec4(p, 1.0); vec2 q = c.xy / c.w * 0.5 + 0.5;
        if (q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0) break;
        float sz = viewPos(q).z;
        float df = sz - p.z;
        if (df > 0.0 && df < 0.3 + stp * 1.3) {
          vec3 a = p - R * stp, b = p; // refine
          for (int j = 0; j < 4; j++) { vec3 m = (a + b) * 0.5; vec4 cm = uProj * vec4(m, 1.0); vec2 qm = cm.xy / cm.w * 0.5 + 0.5; if (viewPos(qm).z > m.z) { b = m; q = qm; } else a = m; }
          hit = 1.0; huv = q; break; }
        p += R * stp; stp *= 1.16;
      }
      if (hit > 0.5) {
        vec2 e = smoothstep(vec2(0.0), vec2(0.1), huv) * smoothstep(vec2(0.0), vec2(0.1), 1.0 - huv);
        refl = min(texture2D(tColor, huv).rgb, vec3(6.0)) * e.x * e.y;
      }
    }
  }
  #endif
  gl_FragColor = vec4(refl, ao);
}`;

const BLUR_FRAG = /* glsl */`
precision highp float;
varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uDir; uniform float uNear; uniform float uFar; uniform sampler2D tDepth;
float lin(vec2 uv){ float d = texture2D(tDepth, uv).x; return uNear * uFar / (uFar - d * (uFar - uNear)); }
void main(){
  float z = lin(vUv); vec4 s = texture2D(tMap, vUv); float w = 1.0;
  for (int i = -3; i <= 3; i++) { if (i == 0) continue;
    vec2 q = vUv + uDir * float(i) * 1.4; float zz = lin(q);
    float k = exp(-float(i * i) * 0.12) * max(0.0, 1.0 - abs(zz - z) * 3.0 / (0.25 + z * 0.06));
    s += texture2D(tMap, q) * k; w += k; }
  gl_FragColor = s / w;
}`;

const BRIGHT_FRAG = /* glsl */`
precision highp float;
varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uPx; uniform float uThreshold;
vec3 s(vec2 o){ vec3 c = min(texture2D(tMap, vUv + o * uPx).rgb, vec3(24.0)); return c / (1.0 + max(c.r, max(c.g, c.b)) * 0.25); }
void main(){
  vec3 c = (s(vec2(-1.,-1.)) + s(vec2(1.,-1.)) + s(vec2(-1.,1.)) + s(vec2(1.,1.))) * 0.25;
  float m = max(c.r, max(c.g, c.b)); c /= max(1.0 - m * 0.25, 0.2);
  m = max(c.r, max(c.g, c.b));
  float k = max(0.0, m - uThreshold); k = k * k / (k + 0.5);
  gl_FragColor = vec4(c * k / max(m, 1e-4), 1.0);
}`;
const DOWN_FRAG = /* glsl */`
precision highp float; varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uPx;
void main(){ vec3 c = texture2D(tMap, vUv).rgb * 4.0;
  c += texture2D(tMap, vUv + vec2(-1.,-1.) * uPx).rgb + texture2D(tMap, vUv + vec2(1.,-1.) * uPx).rgb + texture2D(tMap, vUv + vec2(-1.,1.) * uPx).rgb + texture2D(tMap, vUv + vec2(1.,1.) * uPx).rgb;
  gl_FragColor = vec4(c / 8.0, 1.0); }`;
const UP_FRAG = /* glsl */`
precision highp float; varying vec2 vUv; uniform sampler2D tMap; uniform sampler2D tBase; uniform vec2 uPx; uniform float uK;
void main(){ vec3 c = texture2D(tMap, vUv + vec2(-1.,0.) * uPx).rgb * 2.0 + texture2D(tMap, vUv + vec2(1.,0.) * uPx).rgb * 2.0 + texture2D(tMap, vUv + vec2(0.,1.) * uPx).rgb * 2.0 + texture2D(tMap, vUv + vec2(0.,-1.) * uPx).rgb * 2.0;
  c += texture2D(tMap, vUv + vec2(-.7,-.7) * uPx).rgb + texture2D(tMap, vUv + vec2(.7,-.7) * uPx).rgb + texture2D(tMap, vUv + vec2(-.7,.7) * uPx).rgb + texture2D(tMap, vUv + vec2(.7,.7) * uPx).rgb;
  gl_FragColor = vec4(texture2D(tBase, vUv).rgb + c / 12.0 * uK, 1.0); }`;

const DOF_FRAG = /* glsl */`
precision highp float; varying vec2 vUv; uniform sampler2D tMap; uniform sampler2D tDepth; uniform vec2 uPx; uniform float uNear; uniform float uFar; uniform vec3 uDof; // focus, range, amount
float lin(vec2 uv){ float d = texture2D(tDepth, uv).x; return uNear * uFar / (uFar - d * (uFar - uNear)); }
float coc(float z){ return clamp((z - uDof.x) / max(uDof.y, 0.01) * (z < uDof.x ? 1.6 : 1.0) , -1.0, 1.0) * uDof.z; }
void main(){
  float z = lin(vUv); float c0 = coc(z); vec3 s = min(texture2D(tMap, vUv).rgb, vec3(12.0)); float w = 1.0;
  for (int i = 1; i <= 28; i++) { float a = float(i) * 2.399963; float r = sqrt(float(i) / 28.0) * 13.0;
    vec2 q = vUv + vec2(cos(a), sin(a)) * r * uPx; float zz = lin(q); float c = coc(zz);
    float reach = abs(zz > z ? min(abs(c), max(abs(c0), 0.0)) : abs(c)) * 13.0; float k = smoothstep(r - 1.5, r + 1.0, reach);
    vec3 t = min(texture2D(tMap, q).rgb, vec3(12.0)); k *= 1.0 + dot(t, vec3(0.12)); s += t * k; w += k; }
  gl_FragColor = vec4(s / w, abs(c0));
}`;

// Light shafts: walks from the eye into the room and asks the sun's own shadow map, at every step, whether the dust there is lit.
const SHAFT_FRAG = /* glsl */`
precision highp float; precision highp sampler2DShadow;
varying vec2 vUv; uniform sampler2DShadow tShadow; uniform mat4 uShadowM; uniform vec3 uSunDir, uSunCol; uniform vec4 uFog; uniform float uTime, uFrame;
${DEPTH}
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 u = i.xy + i.z * 37.0;
  float a = mix(mix(h21(u), h21(u + vec2(1., 0.)), f.x), mix(h21(u + vec2(0., 1.)), h21(u + vec2(1., 1.)), f.x), f.y);
  u += 37.0; float b = mix(mix(h21(u), h21(u + vec2(1., 0.)), f.x), mix(h21(u + vec2(0., 1.)), h21(u + vec2(1., 1.)), f.x), f.y); return mix(a, b, f.z); }
void main(){
  vec3 P = viewPos(vUv); vec3 W = (uViewInv * vec4(P, 1.0)).xyz, cam = uViewInv[3].xyz; vec3 rd = W - cam; float L = length(rd); rd /= L; L = min(L, uFog.y);
  float st = L / 24.0, n = ign(gl_FragCoord.xy + uFrame * 5.588), acc = 0.0;
  for (int i = 0; i < 24; i++) {
    vec3 p = cam + rd * st * (float(i) + n);
    if (abs(p.x) > 18.6 || abs(p.z) > 14.2 || p.y > 9.0 || p.y < 0.0) continue; // only the air in the room
    vec4 s = uShadowM * vec4(p, 1.0); s.xyz /= s.w;
    if (s.x < 0.0 || s.x > 1.0 || s.y < 0.0 || s.y > 1.0 || s.z > 1.0) continue;
    float v = texture(tShadow, vec3(s.xy, s.z - 0.0015)); if (v <= 0.0) continue;
    acc += v * st * (0.15 + 1.7 * n3(p * 0.6 + vec3(uTime * 0.09, -uTime * 0.05, uTime * 0.04))) * exp(-p.y * uFog.z);
  }
  float g = 0.55, c = dot(rd, -uSunDir), ph = (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * c, 1.5) * 0.11 + 0.012;
  vec3 sc = uSunCol * acc * ph * uFog.x; float sl = max(sc.r, max(sc.g, sc.b)); gl_FragColor = vec4(sc / (1.0 + sl * 1.6), 1.0);
}`;
const STREAK_FRAG = /* glsl */`
precision highp float; varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uPx;
void main(){ vec3 s = vec3(0.0); float w = 0.0; for (int i = -11; i <= 11; i++) { float k = exp(-abs(float(i)) * 0.2); s += max(texture2D(tMap, vUv + vec2(float(i) * uPx.x, 0.0)).rgb - 0.35, 0.0) * k; w += k; } gl_FragColor = vec4(s / w, 1.0); }`;

const GRADE_FRAG = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D tColor; uniform sampler2D tAo; uniform sampler2D tBloom; uniform sampler2D tDof;
uniform vec2 uPx; uniform float uTime;
uniform float uAo, uReflect, uExposure, uContrast, uSaturation, uBloom, uVignette, uAberration, uFade, uDofOn, uWarp, uDesat, uHurt, uDark;
uniform vec3 uShadowTint, uHighTint, uFlash, uFadeColor, uAoTint, uVigColor; uniform float uFlashAmt;
uniform vec4 uRadial; // x, y, amount, -
uniform sampler2D tShaft, tStreak; uniform float uShaft, uStreak, uCrt, uInk, uRetro, uPix; uniform vec4 uBsod; uniform vec2 uRes;
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
${DEPTH}
vec3 aces(vec3 x){
  const mat3 A = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
  const mat3 B = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
  x = A * x; vec3 a = x * (x + 0.0245786) - 0.000090537; vec3 b = x * (0.983729 * x + 0.4329510) + 0.238081; return clamp(B * (a / b), 0.0, 1.0);
}
vec3 fetch(vec2 uv){
  vec3 c = min(texture2D(tColor, uv).rgb, vec3(120.0));
  #ifdef USE_DOF
  if (uDofOn > 0.0) { vec4 d = texture2D(tDof, uv); c = mix(c, d.rgb, smoothstep(0.02, 0.16, d.a)); }
  #endif
  return c;
}
void main(){
  vec2 uv = vUv;
  vec2 ctr = uv - 0.5; float r2 = dot(ctr, ctr);
  uv += ctr * r2 * uWarp;
  float edge = 1.0;
  if (uCrt > 0.01) { vec2 q = uv * 2.0 - 1.0; q *= 1.0 + uCrt * 0.035 * vec2(q.y * q.y, q.x * q.x * 1.2); uv = q * 0.5 + 0.5; vec2 e = smoothstep(vec2(0.0), vec2(0.006), uv) * smoothstep(vec2(0.0), vec2(0.006), 1.0 - uv); edge = mix(1.0, e.x * e.y, min(1.0, uCrt * 2.0)); }
  if (uPix > 1.5) { vec2 gr = uRes / uPix; uv = (floor(uv * gr) + 0.5) / gr; }
  vec3 col;
  float ab = uAberration * r2 * 4.0;
  vec2 rd = uRadial.xy - uv; float ra = uRadial.z * smoothstep(0.02, 0.6, length(rd));
  if (ra > 0.002) {
    col = vec3(0.0); float jit = ign(gl_FragCoord.xy);
    for (int i = 0; i < 9; i++) { float t = (float(i) + jit) / 9.0 * ra * 0.22; vec2 q = uv + rd * t;
      col += vec3(texture2D(tColor, q + ctr * ab * 0.02).r, texture2D(tColor, q).g, texture2D(tColor, q - ctr * ab * 0.02).b); }
    col /= 9.0;
  } else if (ab > 0.02) {
    col = vec3(fetch(uv + ctr * ab * 0.012).r, fetch(uv).g, fetch(uv - ctr * ab * 0.012).b);
  } else col = fetch(uv);
  vec4 ar = texture2D(tAo, uv);
  col = clamp(col, vec3(0.0), vec3(120.0));
  float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
  float ao = mix(1.0, ar.a, uAo * (1.0 - smoothstep(0.7, 3.0, lum)));
  col *= mix(uAoTint, vec3(1.0), ao);
  if (uReflect > 0.001) {
    vec3 P = viewPos(uv); vec3 W = (uViewInv * vec4(P, 1.0)).xyz;
    if (abs(W.y) < 0.05) { float fl = dot(col, vec3(0.2126, 0.7152, 0.0722)); if (fl > 0.9) col *= (0.9 + (fl - 0.9) * 0.16 / (1.0 + (fl - 0.9) * 0.1)) / fl; vec3 V = normalize(mat3(uViewInv) * P); float f = 0.09 + 0.91 * pow(1.0 - clamp(-V.y, 0.0, 1.0), 4.0); col += ar.rgb * f * uReflect; }
  }
  if (uShaft > 0.001) col += texture2D(tShaft, uv).rgb * uShaft;
  vec3 bl = texture2D(tBloom, uv).rgb;
  col += bl * uBloom;
  if (uStreak > 0.003) col += texture2D(tStreak, uv).rgb * vec3(0.5, 0.75, 1.3) * uStreak;
  col *= uExposure;
  col = mix(col, uFlash * 3.0, uFlashAmt * 0.85);
  // split tone in log-ish space, contrast around mid grey
  lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
  float hi = smoothstep(0.02, 0.9, lum);
  col *= mix(uShadowTint, uHighTint, hi);
  col = pow(max(col, 0.0) / 0.18, vec3(uContrast)) * 0.18;
  col = aces(col * 1.35);
  float l2 = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = max(mix(vec3(l2), col, uSaturation * (1.0 - uDesat)), 0.0);
  float v = smoothstep(0.18, 0.95, length(ctr * vec2(1.25, 1.0)) * 1.25);
  col = mix(col, col * uVigColor, v * uVignette);
  float hv = smoothstep(0.22, 0.85, length(ctr * vec2(1.15, 1.0)) * 1.3 + (sin(ctr.y * 9.0 + uTime * 1.3) + sin(ctr.x * 11.0 - uTime)) * 0.012);
  col = mix(col, vec3(0.42, 0.012, 0.02) * (0.25 + col.r * 0.9), hv * uHurt);
  col *= 1.0 - uDark;
  col = mix(col, uFadeColor, uFade);
  col = mix(12.92 * col, 1.055 * pow(max(col, vec3(0.0031308)), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), col));
  if (uInk > 0.003) { // black-and-white impact frame, reds stay red
    float l = dot(col, vec3(0.3, 0.59, 0.11)), k = smoothstep(0.26, 0.32, l); vec3 ink = mix(vec3(0.02, 0.02, 0.03), vec3(0.97, 0.96, 0.92), k); ink = mix(ink, vec3(0.86, 0.06, 0.05), step(0.25, col.r - max(col.g, col.b)) * k); col = mix(col, ink, uInk); }
  if (uRetro > 0.003) { // ordered dither down to a handful of colours, like an old screen
    vec2 q = floor(gl_FragCoord.xy / max(uPix, 2.0)); int x = int(mod(q.x, 4.0)), y = int(mod(q.y, 4.0)); int xy = x ^ y;
    float th = (float((xy & 1) * 8 + (y & 1) * 4 + ((xy >> 1) & 1) * 2 + ((y >> 1) & 1)) + 0.5) / 16.0 - 0.5; float lv = mix(24.0, 3.0, uRetro);
    col = mix(col, clamp(floor(col * lv + 0.5 + th * 0.95) / lv, 0.0, 1.0), min(1.0, uRetro * 1.6)); }
  if (uBsod.a > 0.002) { vec2 g = floor(vUv * vec2(64.0, 36.0)); float n = h21(g) * 0.6 + h21(floor(g / 4.0) + 7.0) * 0.4, k = step(n, uBsod.a * 1.02), e = step(n, uBsod.a * 1.02 + 0.05) - k; col = mix(col, uBsod.rgb, k); col = mix(col, vec3(1.0), e * 0.85); }
  if (uCrt > 0.01) { col *= mix(1.0, 0.82 + 0.22 * (0.5 + 0.5 * cos(gl_FragCoord.y * 2.0944)), uCrt); col *= 1.0 + uCrt * 0.02 * sin(uTime * 7.0 + vUv.y * 9.0); col *= edge; }
  gl_FragColor = vec4(col, dot(col, vec3(0.299, 0.587, 0.114)));
}`;

const FINAL_FRAG = /* glsl */`
precision highp float;
varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uPx; uniform float uTime, uGrain, uBars, uSharp, uAspect;
uniform float uGhost, uGlitch, uScan; uniform sampler2D tFeed; uniform float uFeedR, uFeedLin; uniform vec4 uFeedRect; uniform float uFeedOn; uniform vec2 uScreen;
float hash(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
void main(){
  vec2 p = vUv;
  if (uGlitch > 0.001) { // torn picture: blocks jump sideways
    float row = floor(p.y * 27.0), tk = floor(uTime * 22.0); float h = hash(vec2(row, tk)), h2 = hash(vec2(floor(p.y * 5.0), tk + 7.0));
    p.x += (h - 0.5) * 0.12 * step(1.0 - uGlitch * 0.55, h2) * uGlitch + (hash(vec2(tk, 3.0)) - 0.5) * 0.008 * uGlitch;
    if (hash(vec2(floor(p.x * 14.0), row) + tk) > 1.0 - uGlitch * 0.10) p = fract(p + vec2(0.13, 0.31) * h);
  }
  vec4 m = texture2D(tMap, p);
  float nw = texture2D(tMap, p + vec2(-1., -1.) * uPx).a, ne = texture2D(tMap, p + vec2(1., -1.) * uPx).a;
  float sw = texture2D(tMap, p + vec2(-1., 1.) * uPx).a, se = texture2D(tMap, p + vec2(1., 1.) * uPx).a;
  float mn = min(m.a, min(min(nw, ne), min(sw, se))), mx = max(m.a, max(max(nw, ne), max(sw, se)));
  vec3 col = m.rgb;
  if (mx - mn > max(0.04, mx * 0.10)) {
    vec2 dir = vec2(-((nw + ne) - (sw + se)), (nw + sw) - (ne + se));
    float rd = max((nw + ne + sw + se) * 0.03125, 0.0078125);
    float rm = 1.0 / (min(abs(dir.x), abs(dir.y)) + rd);
    dir = clamp(dir * rm, vec2(-8.0), vec2(8.0)) * uPx;
    vec3 a = 0.5 * (texture2D(tMap, p + dir * (1.0 / 3.0 - 0.5)).rgb + texture2D(tMap, p + dir * (2.0 / 3.0 - 0.5)).rgb);
    vec3 b = a * 0.5 + 0.25 * (texture2D(tMap, p + dir * -0.5).rgb + texture2D(tMap, p + dir * 0.5).rgb);
    float lb = dot(b, vec3(0.299, 0.587, 0.114));
    col = (lb < mn || lb > mx) ? a : b;
  } else if (uSharp > 0.0) {
    vec3 n = texture2D(tMap, p + vec2(0., -1.) * uPx).rgb + texture2D(tMap, p + vec2(0., 1.) * uPx).rgb + texture2D(tMap, p + vec2(1., 0.) * uPx).rgb + texture2D(tMap, p + vec2(-1., 0.) * uPx).rgb;
    col = max(col + (col - n * 0.25) * uSharp, 0.0);
  }
  if (uGlitch > 0.001) { float s = 0.006 * uGlitch; col.r = texture2D(tMap, p + vec2(s, 0.0)).r; col.b = texture2D(tMap, p - vec2(s, 0.0)).b; }
  if (uScan > 0.001) col *= 1.0 - uScan * 0.35 * (0.5 + 0.5 * sin(gl_FragCoord.y * 2.1));
  if (uGhost > 0.001) { float gl = dot(col, vec3(0.299, 0.587, 0.114)); col = mix(col, mix(vec3(gl), vec3(1.0), 0.42), uGhost); }
  float g = hash(gl_FragCoord.xy + fract(uTime) * 517.0) - 0.5;
  float l = dot(col, vec3(0.333));
  col += g * uGrain * (0.35 + 0.65 * (1.0 - l)) ;
  if (uFeedOn > 0.5) {
    vec2 q = vec2(gl_FragCoord.x, uScreen.y - gl_FragCoord.y);
    vec2 f = (q - uFeedRect.xy) / uFeedRect.zw;
    if (f.x > 0.0 && f.x < 1.0 && f.y > 0.0 && f.y < 1.0) {
      vec3 fc = texture2D(tFeed, vec2(f.x, 1.0 - f.y)).rgb; if (uFeedLin > 0.5) fc = pow(max(fc, 0.0), vec3(1.0 / 2.2));
      vec2 e = abs(f - 0.5) * uFeedRect.zw - uFeedRect.zw * 0.5 + uFeedR; float dd = length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - uFeedR; col = mix(col, fc, 1.0 - smoothstep(-0.7, 0.7, dd)); }
  }
  float bar = uBars * 0.5 * max(0.0, 1.0 - (uAspect / 2.39));
  if (vUv.y < bar || vUv.y > 1.0 - bar) col = vec3(0.0);
  gl_FragColor = vec4(col, 1.0);
}`;

const FEED_FRAG = /* glsl */`
precision highp float; varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uPx; uniform float uExposure; uniform float uTime; uniform vec4 uRadial; uniform float uFlashAmt;
vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
void main(){
  vec3 c = texture2D(tMap, vUv).rgb;
  vec3 b = vec3(0.0); for (int i = 0; i < 8; i++) { float a = float(i) * 0.7854; b += max(texture2D(tMap, vUv + vec2(cos(a), sin(a)) * uPx * 5.0).rgb - 1.0, 0.0); }
  c += min(b, vec3(20.0)) * 0.05;
  c = aces(c * uExposure * 0.95);
  c = pow(c, vec3(1.0 / 2.2));
  vec2 k = vUv - 0.5; c *= 1.0 - dot(k, k) * 0.7;
  gl_FragColor = vec4(c, 1.0);
}`;

export const QUALITY = {
  low: { scale: 0.7, samples: 0, ao: 6, ssr: 0, bloom: 5, shadow: 1024, feed: [480, 270], feedEvery: 4 },
  medium: { scale: 0.85, samples: 2, ao: 8, ssr: 18, bloom: 6, shadow: 1536, feed: [640, 360], feedEvery: 3 },
  high: { scale: 1, samples: 4, ao: 10, ssr: 26, bloom: 6, shadow: 2048, feed: [768, 432], feedEvery: 2 },
};

export const GRADE_DEFAULT = {
  exposure: 1.0, contrast: 1.06, saturation: 1.08, bloom: 0.55, bloomThreshold: 1.0,
  vignette: 0.75, grain: 0.045, aberration: 0.06, ao: 0.9, aoRadius: 0.7, reflect: 0.55, roughness: 0.05, sharpen: 0.18, warp: 0.0,
  shadowTint: [0.92, 0.98, 1.10], highTint: [1.05, 1.0, 0.95], aoTint: [0.05, 0.06, 0.10], vigColor: [0.10, 0.10, 0.16],
  dofFocus: 6, dofRange: 6, dofAmount: 0, feedExposure: 1.0,
  // light shafts through the windows (dust = how thick the air is), wide-lens streaks on the brightest lights
  shafts: 1.0, dust: 0.013, dustFar: 48, dustFall: 0.10, streak: 0.10,
  // broken-computer effects, all 0..1 (pixels = size of a block): crt tube, ink frame, retro = 16-colour dither, bsod = blue blocks eat the picture
  crt: 0, ink: 0, retro: 0, pixels: 0, bsod: 0, bsodColor: [0.02, 0.16, 0.82],
};

export function createPipeline(renderer, opts = {}) {
  let qName = opts.quality || 'high';
  let Q = { ...QUALITY[qName] };
  const HF = THREE.HalfFloatType;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.autoClear = true;
  renderer.info.autoReset = false;

  let W = 2, H = 2, rw = 2, rh = 2, scale = Q.scale, dyn = 1;
  const rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), {
    type: HF, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
    depthBuffer: false, stencilBuffer: false, generateMipmaps: false, ...o,
  });
  let T = null;

  const u = (v) => ({ value: v });
  const px = new THREE.Vector2(), hpx = new THREE.Vector2();
  const depthU = { tDepth: u(null), uProjInv: u(new THREE.Matrix4()), uProj: u(new THREE.Matrix4()), uViewInv: u(new THREE.Matrix4()), uView: u(new THREE.Matrix4()) };
  const near = u(0.1), far = u(200), time = u(0);

  const mAo = pass(AO_FRAG, { ...depthU, tColor: u(null), uPx: u(hpx), uAoRadius: u(0.7), uTime: time, uReflect: u(0), uRough: u(0.05), uCarpet: u(1) }, { AO_N: Q.ao, SSR_N: Math.max(1, Q.ssr), ...(Q.ssr ? { SSR: 1 } : {}) });
  const mBlur = pass(BLUR_FRAG, { tMap: u(null), tDepth: depthU.tDepth, uDir: u(new THREE.Vector2()), uNear: near, uFar: far });
  const mBright = pass(BRIGHT_FRAG, { tMap: u(null), uPx: u(new THREE.Vector2()), uThreshold: u(1) });
  const mDown = pass(DOWN_FRAG, { tMap: u(null), uPx: u(new THREE.Vector2()) });
  const mUp = pass(UP_FRAG, { tMap: u(null), tBase: u(null), uPx: u(new THREE.Vector2()), uK: u(1) });
  const mDof = pass(DOF_FRAG, { tMap: u(null), tDepth: depthU.tDepth, uPx: u(new THREE.Vector2()), uNear: near, uFar: far, uDof: u(new THREE.Vector3()) });
  const v3 = () => u(new THREE.Vector3(1, 1, 1));
  const mGrade = pass(GRADE_FRAG, {
    ...depthU, tColor: u(null), tAo: u(null), tBloom: u(null), tDof: u(null), uPx: u(px), uTime: time,
    uAo: u(1), uReflect: u(0), uExposure: u(1), uContrast: u(1), uSaturation: u(1), uBloom: u(0.5), uVignette: u(0.7), uAberration: u(0), uFade: u(0), uDofOn: u(0), uWarp: u(0), uDesat: u(0), uHurt: u(0), uDark: u(0),
    uShadowTint: v3(), uHighTint: v3(), uFlash: v3(), uFadeColor: u(new THREE.Vector3(0, 0, 0)), uAoTint: v3(), uVigColor: v3(), uFlashAmt: u(0),
    uRadial: u(new THREE.Vector4(0.5, 0.5, 0, 0)),
  }, { USE_DOF: 1 });
  Object.assign(mGrade.uniforms, { tShaft: u(null), tStreak: u(null), uShaft: u(0), uStreak: u(0), uCrt: u(0), uInk: u(0), uRetro: u(0), uPix: u(0), uBsod: u(new THREE.Vector4()), uRes: u(new THREE.Vector2()) });
  const mShaft = pass(SHAFT_FRAG, { ...depthU, tShadow: u(null), uShadowM: u(new THREE.Matrix4()), uSunDir: u(new THREE.Vector3()), uSunCol: u(new THREE.Vector3()), uFog: u(new THREE.Vector4()), uTime: time, uFrame: u(0) });
  const mStreak = pass(STREAK_FRAG, { tMap: u(null), uPx: u(new THREE.Vector2()) });
  const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;
  let frameNo = 0, sunFound; const vA = new THREE.Vector3();
  const findSun = (scene) => {
    if (pipe.sun) return pipe.sun.visible && pipe.sun.intensity > 0.01 ? pipe.sun : null;
    if (sunFound === undefined || frameNo % 45 === 0) { sunFound = null; scene.traverseVisible((o) => { if (o.isDirectionalLight && o.castShadow && (!sunFound || o.intensity > sunFound.intensity)) sunFound = o; }); }
    return sunFound && sunFound.intensity > 0.01 ? sunFound : null;
  };
  const feedRect = new THREE.Vector4();
  const mFinal = pass(FINAL_FRAG, { tMap: u(null), uPx: u(px), uTime: time, uGrain: u(0.04), uBars: u(0), uSharp: u(0.2), uGhost: u(0), uGlitch: u(0), uScan: u(0), uAspect: u(1.78), tFeed: u(null), uFeedRect: u(feedRect), uFeedOn: u(0), uFeedR: u(6), uFeedLin: u(0), uScreen: u(new THREE.Vector2()) });
  const mFeed = pass(FEED_FRAG, { tMap: u(null), uPx: u(new THREE.Vector2()), uExposure: u(1), uTime: time, uRadial: u(new THREE.Vector4()), uFlashAmt: u(0) });

  const quad = new THREE.Mesh(TRI, mFinal); quad.frustumCulled = false;
  const qScene = new THREE.Scene(); qScene.add(quad);
  const qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  function blit(mat, target) {
    quad.material = mat; renderer.setRenderTarget(target); renderer.render(qScene, qCam);
  }

  function build() {
    if (T) { for (const k in T) { const v = T[k]; if (!v) continue; Array.isArray(v) ? v.forEach((r) => r.dispose()) : v.dispose(); } }
    rw = Math.max(2, Math.round(W * scale * dyn)); rh = Math.max(2, Math.round(H * scale * dyn));
    const depthTexture = new THREE.DepthTexture(rw, rh); depthTexture.type = THREE.UnsignedIntType;
    const hw = rw >> 1, hh = rh >> 1;
    T = {
      main: rt(rw, rh, { depthBuffer: true, depthTexture, samples: dyn > 0.9 ? Q.samples : dyn > 0.7 ? Math.min(2, Q.samples) : 0 }), // the edge filter at the end carries the rest
      ao: rt(hw, hh), ao2: rt(hw, hh), dof: rt(hw, hh),
      ldr: rt(rw, rh, { type: THREE.UnsignedByteType }), world: null, shA: rt(rw >> 2, rh >> 2), shB: rt(rw >> 2, rh >> 2), streak: rt(rw >> 3, rh >> 3),
      down: [], up: [],
    };
    let w = hw, h = hh;
    for (let i = 0; i < Q.bloom; i++) { T.down.push(rt(w, h)); if (i < Q.bloom - 1) T.up.push(rt(w, h)); w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); }
    px.set(1 / rw, 1 / rh); hpx.set(1 / hw, 1 / hh);
  }

  // the live camera in the meeting
  const feedHdr = rt(Q.feed[0], Q.feed[1], { depthBuffer: true, samples: Q.samples ? 2 : 0 });
  const feedOut = rt(Q.feed[0], Q.feed[1], { type: THREE.UnsignedByteType });
  feedOut.texture.colorSpace = THREE.NoColorSpace;
  let feedTick = 0;

  const grade = JSON.parse(JSON.stringify(GRADE_DEFAULT));
  let tweens = [];
  const fxs = { flash: 0, flashT: 0, flashDur: 1, radial: 0, radialT: 0, radialDur: 1, punch: 0, fade: 0, fadeTo: 0, fadeRate: 0, bars: 0, barsTo: 0, desat: 0, desatTo: 0, desatRate: 1 };
  const kicks = { glitch: 0, ink: 0, inkT: 0, hurt: 0 };
  const flashCol = new THREE.Color(1, 1, 1);
  const tmpC = new THREE.Color();

  const pipe = {
    grade, targets: () => T, feedTexture: feedOut.texture, quality: () => qName, Q: () => Q,
    get frozen() { return pipe.freeze; }, set frozen(v) { pipe.freeze = v; }, feedShow: null, sun: null,
    /** 'impact' (blur + colour split), 'flash' (colour, seconds), 'glitch', 'ink' (black-and-white impact frame), 'hurt' */
    kick(kind, amt = 1, c, sec) {
      if (kind === 'flash') pipe.fx.flash(c && c.color ? c.color : c || '#ffffff', amt, sec || (c && c.time) || 0.12);
      else if (kind === 'impact') { pipe.fx.punch(amt * 0.8); if (c && c.at) pipe.fx.radial(c.at, amt * 0.7, sec || 0.25); }
      else if (kind === 'glitch') { kicks.glitch = Math.max(kicks.glitch, amt); }
      else if (kind === 'ink') { kicks.ink = amt; kicks.inkT = (c && c.time) || sec || 0.09; }
      else if (kind === 'hurt') kicks.hurt = Math.max(kicks.hurt, amt);
    },
    /** rectangle in CSS pixels (from top left) where the live picture is drawn on the main canvas, or null */
    feedRect: null,
    /** one full-screen pass with colour AND depth before bloom, for scenes: {fragment, uniforms} or null.
     *  given: tColor, tDepth, uInvViewProj, uCamPos, uTime, uRes + varying vUv. Write linear HDR to gl_FragColor. */
    worldPass: null,
    /** true = the picture hangs (nothing is drawn anew); ghost 0..1 = the white '(Not Responding)' veil; glitch 0..1 = torn; scan 0..1 = CRT lines; dark 0..1 = lights out */
    freeze: false, ghost: 0, glitch: 0, scan: 0, dark: 0, hurt: 0,
    stats: { scale: 1, calls: 0, tris: 0 },
    adaptive: opts.adaptive !== false,
    fx: {
      flash(color = '#ffffff', amt = 0.8, dur = 0.16) { flashCol.set(color); fxs.flash = amt; fxs.flashT = 0; fxs.flashDur = Math.max(dur, 0.01); },
      /** short colour split + swell of the lens, for hits */
      punch(a = 0.5) { fxs.punch = Math.max(fxs.punch, a); },
      /** zoom blur around a screen point (0..1, from bottom left) or a THREE.Vector3 in the world */
      radial(x = 0.5, y = 0.5, amt = 0.6, dur = 0.3) {
        if (x && x.isVector3) { const p = x.clone().project(pipe._cam || qCam); dur = amt; amt = y; x = p.x * 0.5 + 0.5; y = p.y * 0.5 + 0.5; if (dur === undefined) dur = 0.3; }
        mGrade.uniforms.uRadial.value.set(x, y, 0, 0); fxs.radial = amt; fxs.radialT = 0; fxs.radialDur = Math.max(dur, 0.01);
      },
      fade(to = 1, dur = 0.4, color = '#000000') { tmpC.set(color); mGrade.uniforms.uFadeColor.value.set(tmpC.r, tmpC.g, tmpC.b); fxs.fadeTo = to; fxs.fadeRate = dur <= 0 ? 1e9 : 1 / dur; if (dur <= 0) fxs.fade = to; },
      letterbox(on = true) { fxs.barsTo = on ? 1 : 0; },
      desaturate(to = 1, dur = 0.5) { fxs.desatTo = to; fxs.desatRate = dur <= 0 ? 1e9 : 1 / dur; },
      reset() { fxs.flash = fxs.radial = fxs.punch = fxs.fade = fxs.fadeTo = fxs.bars = fxs.barsTo = fxs.desat = fxs.desatTo = 0; },
    },
    state: fxs,
    /** glide the grade somewhere: pipe.to({exposure: 1.4, shadowTint: [..]}, 1.5) */
    to(goal, dur = 1) {
      for (const k in goal) { tweens = tweens.filter((t) => t.k !== k); const a = grade[k]; tweens.push({ k, a: Array.isArray(a) ? a.slice() : a, b: goal[k], t: 0, d: Math.max(dur, 1e-3) }); }
    },
    set(goal) { tweens = tweens.filter((t) => !(t.k in goal)); for (const k in goal) grade[k] = Array.isArray(goal[k]) ? goal[k].slice() : goal[k]; },
    setQuality(name) {
      if (!QUALITY[name]) return; qName = name; Q = { ...QUALITY[name] }; scale = Q.scale; dyn = 1;
      mAo.defines.AO_N = Q.ao; mAo.defines.SSR_N = Math.max(1, Q.ssr); if (Q.ssr) mAo.defines.SSR = 1; else delete mAo.defines.SSR; mAo.needsUpdate = true;
      build();
    },
    setSize(w, h) { if (w === W && h === H && T) return; W = Math.max(2, w | 0); H = Math.max(2, h | 0); renderer.setPixelRatio(1); renderer.setSize(W, H, false); build(); },
    /** draw the scene through another camera into the meeting's big picture. Cheap: only every n-th call really draws. */
    renderFeed(scene, camera, force = false) {
      if (!force && (feedTick++ % Q.feedEvery)) return false;
      const a = Q.feed[0] / Q.feed[1];
      if (camera.aspect !== a) { camera.aspect = a; camera.updateProjectionMatrix(); }
      const sh = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
      renderer.setRenderTarget(feedHdr); renderer.clear(); renderer.render(scene, camera);
      renderer.shadowMap.autoUpdate = sh;
      mFeed.uniforms.tMap.value = feedHdr.texture; mFeed.uniforms.uPx.value.set(1 / Q.feed[0], 1 / Q.feed[1]); mFeed.uniforms.uExposure.value = grade.exposure * grade.feedExposure;
      blit(mFeed, feedOut); renderer.setRenderTarget(null);
      return true;
    },
    render(scene, camera, dt = 1 / 60) {
      if (!T) pipe.setSize(window.innerWidth, window.innerHeight);
      adapt(dt);
      const d = Math.min(dt, 0.05);
      time.value = (time.value + d) % 1000;
      pipe._cam = camera;
      // tweens + effects
      for (const t of tweens) { t.t = Math.min(1, t.t + d / t.d); const e = t.t * t.t * (3 - 2 * t.t); if (Array.isArray(t.b)) { for (let i = 0; i < t.b.length; i++) grade[t.k][i] = t.a[i] + (t.b[i] - t.a[i]) * e; } else grade[t.k] = t.a + (t.b - t.a) * e; }
      tweens = tweens.filter((t) => t.t < 1);
      fxs.flashT += d; fxs.radialT += d;
      const fl = fxs.flash * Math.pow(Math.max(0, 1 - fxs.flashT / fxs.flashDur), 1.6);
      const ra = fxs.radial * Math.max(0, 1 - fxs.radialT / fxs.radialDur);
      fxs.punch *= Math.exp(-d * 9); if (fxs.punch < 0.002) fxs.punch = 0;
      const step = d * fxs.fadeRate; fxs.fade += Math.max(-step, Math.min(step, fxs.fadeTo - fxs.fade));
      fxs.bars += (fxs.barsTo - fxs.bars) * (1 - Math.exp(-d * 6));
      if (Math.abs(fxs.bars - fxs.barsTo) < 0.002) fxs.bars = fxs.barsTo;
      const ds = d * fxs.desatRate; fxs.desat += Math.max(-ds, Math.min(ds, fxs.desatTo - fxs.desat));

      if (kicks.inkT > 0) kicks.inkT -= d; else kicks.ink = 0;
      kicks.glitch *= Math.exp(-d * 4.2); if (kicks.glitch < 0.004) kicks.glitch = 0; kicks.hurt *= Math.exp(-d * 3); frameNo++;
      if (pipe.freeze && pipe._drawn) { finish(); return; }
      pipe._drawn = true;
      renderer.info.reset();
      // one shadow pass per frame at most, shared by every camera; a struggling machine gets it every other frame
      const sm0 = renderer.shadowMap; sm0.autoUpdate = false; if (frameNo < 4 || qName === 'high' && dyn > 0.9 || frameNo & 1) sm0.needsUpdate = true;
      renderer.setRenderTarget(T.main); renderer.clear(); renderer.render(scene, camera);
      let base = T.main.texture;
      const wp = pipe.worldPass;
      if (wp && wp.fragment) {
        if (!T.world) T.world = rt(rw, rh);
        const m = wp._mat || (wp._mat = pass(wp.fragment, Object.assign({ tColor: u(null), tDepth: u(null), uInvViewProj: u(new THREE.Matrix4()), uCamPos: u(new THREE.Vector3()), uTime: time, uRes: u(new THREE.Vector2()) }, wp.uniforms || {})));
        for (const k in wp.uniforms || {}) m.uniforms[k] = wp.uniforms[k];
        m.uniforms.tColor.value = T.main.texture; m.uniforms.tDepth.value = T.main.depthTexture; m.uniforms.uRes.value.set(rw, rh); m.uniforms.uCamPos.value.setFromMatrixPosition(camera.matrixWorld);
        m.uniforms.uInvViewProj.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
        blit(m, T.world); base = T.world.texture;
      }
      pipe.stats.calls = renderer.info.render.calls; pipe.stats.tris = renderer.info.render.triangles;

      near.value = camera.near; far.value = camera.far;
      depthU.tDepth.value = T.main.depthTexture; depthU.uProj.value.copy(camera.projectionMatrix); depthU.uProjInv.value.copy(camera.projectionMatrixInverse);
      depthU.uViewInv.value.copy(camera.matrixWorld); depthU.uView.value.copy(camera.matrixWorldInverse);

      let shaft = 0; const sun = grade.shafts > 0.01 && Q.shafts !== false ? findSun(scene) : null, sm = sun && sun.shadow && sun.shadow.map && sun.shadow.map.depthTexture;
      if (sm && sm.compareFunction) {
        const S = mShaft.uniforms; S.tShadow.value = sm; S.uShadowM.value.copy(sun.shadow.matrix); vA.setFromMatrixPosition(sun.matrixWorld); S.uSunDir.value.setFromMatrixPosition(sun.target.matrixWorld).sub(vA).normalize();
        S.uSunCol.value.set(sun.color.r, sun.color.g, sun.color.b).multiplyScalar(sun.intensity); S.uFog.value.set(grade.dust * 1.6, grade.dustFar, grade.dustFall, 0); S.uFrame.value = frameNo % 8; blit(mShaft, T.shA);
        mBlur.uniforms.tMap.value = T.shA.texture; mBlur.uniforms.uDir.value.set(1 / T.shA.width, 0); blit(mBlur, T.shB); mBlur.uniforms.tMap.value = T.shB.texture; mBlur.uniforms.uDir.value.set(0, 1 / T.shA.height); blit(mBlur, T.shA); shaft = grade.shafts;
      }

      const au = mAo.uniforms; au.tColor.value = base; au.uAoRadius.value = grade.aoRadius; au.uReflect.value = Q.ssr ? grade.reflect : 0; au.uRough.value = grade.roughness; au.uCarpet.value = pipe.carpet === false ? 0 : 1;
      blit(mAo, T.ao);
      mBlur.uniforms.tMap.value = T.ao.texture; mBlur.uniforms.uDir.value.set(hpx.x, 0); blit(mBlur, T.ao2);
      mBlur.uniforms.tMap.value = T.ao2.texture; mBlur.uniforms.uDir.value.set(0, hpx.y); blit(mBlur, T.ao);

      mBright.uniforms.tMap.value = base; mBright.uniforms.uPx.value.copy(px); mBright.uniforms.uThreshold.value = grade.bloomThreshold; blit(mBright, T.down[0]);
      for (let i = 1; i < T.down.length; i++) { mDown.uniforms.tMap.value = T.down[i - 1].texture; mDown.uniforms.uPx.value.set(0.5 / T.down[i].width, 0.5 / T.down[i].height); blit(mDown, T.down[i]); }
      let src = T.down[T.down.length - 1];
      for (let i = T.up.length - 1; i >= 0; i--) { mUp.uniforms.tMap.value = src.texture; mUp.uniforms.tBase.value = T.down[i].texture; mUp.uniforms.uPx.value.set(1 / src.width, 1 / src.height); mUp.uniforms.uK.value = 0.95; blit(mUp, T.up[i]); src = T.up[i]; }

      if (grade.streak > 0.003) { const b = T.down[Math.min(2, T.down.length - 1)]; mStreak.uniforms.tMap.value = b.texture; mStreak.uniforms.uPx.value.set(2.4 / b.width, 0); blit(mStreak, T.streak); }

      const dofOn = grade.dofAmount > 0.01;
      if (dofOn) { mDof.uniforms.tMap.value = base; mDof.uniforms.uPx.value.copy(hpx); mDof.uniforms.uDof.value.set(grade.dofFocus, grade.dofRange, grade.dofAmount); blit(mDof, T.dof); }

      const g = mGrade.uniforms;
      g.tShaft.value = shaft ? T.shA.texture : black; g.uShaft.value = shaft; g.tStreak.value = T.streak.texture; g.uStreak.value = grade.streak; g.uRes.value.set(rw, rh);
      g.uCrt.value = grade.crt; g.uInk.value = Math.min(1, grade.ink + kicks.ink); g.uRetro.value = grade.retro; g.uPix.value = grade.pixels; g.uBsod.value.set(grade.bsodColor[0], grade.bsodColor[1], grade.bsodColor[2], grade.bsod);
      g.tColor.value = base; g.tAo.value = T.ao.texture; g.tBloom.value = src.texture; g.tDof.value = T.dof.texture; g.uDofOn.value = dofOn ? 1 : 0;
      g.uAo.value = grade.ao; g.uReflect.value = Q.ssr ? grade.reflect : 0; g.uExposure.value = grade.exposure; g.uContrast.value = grade.contrast; g.uSaturation.value = grade.saturation;
      g.uBloom.value = grade.bloom; g.uVignette.value = grade.vignette; g.uAberration.value = grade.aberration + fxs.punch * 1.1; g.uWarp.value = grade.warp - fxs.punch * 0.08; g.uFade.value = fxs.fade; g.uDesat.value = fxs.desat;
      g.uShadowTint.value.fromArray(grade.shadowTint); g.uHighTint.value.fromArray(grade.highTint); g.uAoTint.value.fromArray(grade.aoTint); g.uVigColor.value.fromArray(grade.vigColor);
      g.uFlash.value.set(flashCol.r, flashCol.g, flashCol.b); g.uFlashAmt.value = fl * (pipe.flashK ?? 1); g.uRadial.value.z = ra; g.uHurt.value = Math.min(1, (pipe.hurt || 0) + kicks.hurt); g.uDark.value = pipe.dark;
      blit(mGrade, T.ldr);
      finish();

      function finish() {
      const f = mFinal.uniforms; f.uGhost.value = pipe.ghost; f.uGlitch.value = Math.min(1, pipe.glitch + kicks.glitch); f.uScan.value = pipe.scan; f.tMap.value = T.ldr.texture; f.uGrain.value = grade.grain; f.uSharp.value = grade.sharpen + (dyn * scale < 1 ? 0.12 : 0); f.uBars.value = fxs.bars; f.uAspect.value = W / H; f.uScreen.value.set(W, H);
      f.tFeed.value = pipe.feedShow || feedOut.texture; f.uFeedLin.value = pipe.feedShow ? 1 : 0; const R = pipe.feedRect; f.uFeedOn.value = R ? 1 : 0; if (R) { feedRect.set(R.x, R.y, R.w, R.h); f.uFeedR.value = R.r || 0.01; }
      blit(mFinal, null);
      }
    },
    /** hand every pass to the driver at once, so they compile side by side while the game loads */
    precompile() {
      try { for (const m of [mAo, mBlur, mBright, mDown, mUp, mDof, mGrade, mShaft, mStreak, mFeed, mFinal]) { quad.material = m; renderer.setRenderTarget(m === mFinal ? null : T.main); renderer.compile(qScene, qCam); } } catch (e) { console.warn('[post] precompile', e.message); }
      renderer.setRenderTarget(null);
    },
    dispose() { for (const k in T) { const v = T[k]; if (!v) continue; Array.isArray(v) ? v.forEach((r) => r.dispose()) : v.dispose(); } },
  };

  // keep it smooth on an ordinary laptop: step the resolution down (and back up) from real frame times
  let acc = 0, frames = 0, calm = 0, settle = 0;
  function adapt(dt) {
    if (!pipe.adaptive || document.hidden) return;
    settle += dt; if (settle < 3) return;
    acc += dt; frames++;
    if (acc < 1.25) return;
    const avg = acc / frames; acc = 0; frames = 0;
    if (avg > 0.25) return; // a stall, not a slow machine
    if (avg > 1 / 50 && dyn > 0.6) { dyn = Math.max(0.6, dyn - (avg > 1 / 36 ? 0.16 : 0.08)); calm = 0; build(); settle = 1.5; }
    else if (avg < 1 / 57 && dyn < 1) { if (++calm > 7) { calm = 0; dyn = Math.min(1, dyn + 0.06); build(); settle = 1.5; } }
    pipe.stats.scale = dyn * scale;
  }
  return pipe;
}
