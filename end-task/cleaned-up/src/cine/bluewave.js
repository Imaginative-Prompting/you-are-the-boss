// The blue screen that eats the room: a world-space wave painted over every surface from the depth of the frame.
// Works inside any post pipeline (it is one full-screen quad in the scene that renders its own depth first).
import * as THREE from 'three';

let _tex = null;
export function bsodTexture() {
  if (_tex) return _tex;
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const x = c.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 1024);
  x.fillStyle = '#fff'; x.textBaseline = 'top';
  const F = '"Lucida Console","Consolas","Menlo","Courier New",monospace';
  x.font = 'bold 40px ' + F;
  x.fillRect(392, 34, 240, 54); x.fillStyle = '#000'; x.fillText('PANEFUL', 427, 42);
  x.fillStyle = '#fff'; x.font = 'bold 26px ' + F;
  const L = [
    'A fatal exception WP has occurred at 50%:HEALTH',
    'in CEO.EXE. The current employee will be',
    'terminated.',
    '',
    '*  Press any key to terminate the employee.',
    '*  Press CTRL+ALT+DEL to restart your CEO.',
    '   You will lose any unsaved colleagues.',
    '',
    '      Press any key to continue _'];
  L.forEach((s, i) => x.fillText(s, 60, 124 + i * 37));
  x.font = 'bold 22px ' + F;
  let r = 7; const R = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const W = ['0E', 'FF', 'C0', 'DE', '95', '00', 'B5', '0D', 'A1', '1F', '7C', 'EE'];
  for (let i = 0; i < 18; i++) {
    let s = '0x' + Math.floor(R() * 65535).toString(16).toUpperCase().padStart(8, '0') + '  ';
    for (let k = 0; k < 14; k++) s += W[Math.floor(R() * W.length)] + ' ';
    x.globalAlpha = .45 + R() * .55; x.fillText(s, 60, 486 + i * 29);
  }
  x.globalAlpha = 1;
  _tex = new THREE.CanvasTexture(c);
  _tex.wrapS = _tex.wrapT = THREE.RepeatWrapping; _tex.anisotropy = 8; _tex.generateMipmaps = true;
  return _tex;
}

export class BlueWave {
  constructor(G, origin) {
    this.G = G; this.dirty = true; this.on = true;
    const s = G.renderer.getDrawingBufferSize(new THREE.Vector2());
    const w = Math.max(320, s.x >> 1), h = Math.max(180, s.y >> 1);
    this.rt = new THREE.WebGLRenderTarget(w, h, { depthBuffer: true });
    this.rt.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    this.rt.depthTexture.minFilter = this.rt.depthTexture.magFilter = THREE.NearestFilter;
    this.over = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
    this.u = {
      tDepth: { value: this.rt.depthTexture }, tText: { value: bsodTexture() },
      uInv: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Vector3() }, uO: { value: origin.clone() },
      uR: { value: 0 }, uTime: { value: 0 }, uAlpha: { value: 1 }, uDark: { value: 0 }, uText: { value: 1 }, uGain: { value: 1 }, uVoid: { value: 0 }, uNF: { value: new THREE.Vector2(.1, 200) },
    };
    this.mat = new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthTest: true, depthFunc: THREE.LessEqualDepth, depthWrite: false, fog: false, toneMapped: true,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `
precision highp float;
uniform sampler2D tDepth, tText; uniform mat4 uInv; uniform vec3 uCam, uO;
uniform float uR, uTime, uAlpha, uDark, uText, uGain, uVoid; uniform vec2 uNF; varying vec2 vUv;
float h31(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p, p.zyx+31.32); return fract((p.x+p.y)*p.z); }
vec3 posAt(vec2 uv){ float d = texture2D(tDepth, uv).x; vec4 w = uInv*vec4(uv*2.-1., d*2.-1., 1.); return w.xyz/w.w; }
vec3 ega(float r){ r*=6.; return r<1.?vec3(1.,.05,.6):r<2.?vec3(0.,.9,.9):r<3.?vec3(1.,.9,.1):r<4.?vec3(.05,1.,.15):r<5.?vec3(1.):vec3(0.); }
void main(){
  if(uAlpha<=0.) discard;
  // what is not in the depth pass (the people, the wire, the glasses) stays in front of the blue
  { vec2 q = 1.2/vec2(textureSize(tDepth,0)); float m = texture2D(tDepth, vUv).x;
    m = min(m, min(min(texture2D(tDepth, vUv+vec2(q.x,0.)).x, texture2D(tDepth, vUv-vec2(q.x,0.)).x), min(texture2D(tDepth, vUv+vec2(0.,q.y)).x, texture2D(tDepth, vUv-vec2(0.,q.y)).x)));
    float n = uNF.x, f = uNF.y, z = 2.*n*f/(f+n-(m*2.-1.)*(f-n)); z *= m>=.99995 ? 1. : .984; gl_FragDepth = m>=.99995 ? 1. : clamp(((f+n-2.*n*f/max(z,n*1.001))/(f-n))*.5+.5, 0., 1.); }
  float d = texture2D(tDepth, vUv).x;
  vec3 P = posAt(vUv);
  vec3 dir = normalize(P-uCam);
  bool sky = d>=.99995; if(sky) P = uCam + dir*55.;
  vec3 N = normalize(cross(dFdx(P), dFdy(P))+1e-7); if(dot(N,dir)>0.) N=-N;
  vec3 a = abs(N);
  float cs = .5;
  vec3 c = floor(P/cs - N*.02);
  float rnd = h31(c);
  vec3 cc = (c+.5)*cs;
  float dist = length((cc-uO)*vec3(1.,1.25,1.));
  float e = uR - dist - rnd*2.4;
  float e2 = uR - dist + 2.2;                       // glitch front that runs ahead of the wave
  float tick = floor(uTime*24.);
  vec3 col = vec3(0.); float al = 0.;
  vec2 uv;
  if(a.y>a.x && a.y>a.z) uv = vec2(P.x, -P.z*sign(N.y));
  else if(a.x>a.z) uv = vec2(-P.z*sign(N.x), P.y);
  else uv = vec2(P.x*sign(N.z), P.y);
  float cell = max(abs(fract(P.x/cs)-.5), max(abs(fract(P.y/cs)-.5), abs(fract(P.z/cs)-.5)));
  if(e>0.){
    float t = 0., scroll = floor(uTime*3.)*.0361;
    float far = length(P-uCam);
    t  = texture2D(tText, uv/7.5 + vec2(0.,.12)).r;
    float t2 = texture2D(tText, uv/2.6 + vec2(rnd*0., scroll)).r*.35;
    t = max(t, t2*step(.5, h31(vec3(floor(uv/2.6),3.))));
    float nv = abs(dot(N,dir));
    vec3 blue = vec3(.004,.012,.62)*(.42+.75*pow(1.-nv,1.4)+.35*max(N.y,0.));
    blue *= mix(1.1,.55,smoothstep(6.,34.,far));
    // edges of things: lines drawn from depth
    vec2 px = 1./vec2(textureSize(tDepth,0));
    float dd = abs(length(posAt(vUv+vec2(px.x,0.))-uCam)+length(posAt(vUv-vec2(px.x,0.))-uCam)-2.*far)
             + abs(length(posAt(vUv+vec2(0.,px.y))-uCam)+length(posAt(vUv-vec2(0.,px.y))-uCam)-2.*far);
    float edge = sky?0.:smoothstep(.02,.16,dd/(.35+far*.09));
    col = blue + vec3(.62,.74,1.)*(t*uText*1.15 + edge*.85);
    float hot = exp(-e*1.5);
    col += vec3(.75,.9,1.)*hot*3.2;
    col *= .94+.06*sin(gl_FragCoord.y*1.6);
    al = 1.;
  } else if(e2>0.){
    float g = h31(c+tick);
    if(g>.8){ col = ega(h31(c+tick+7.))*1.25; al = .9*smoothstep(0.,2.2,e2)+.1; }
    else if(g>.55){ col = vec3(.05,.25,1.)*2.; al = .5*smoothstep(0.,2.2,e2); }
    if(cell>.47){ col = vec3(.6,.85,1.)*2.6; al = max(al,.85*smoothstep(0.,2.2,e2)); }
  }
  col *= uGain*(1.-uDark); al = max(al, uVoid); 
  gl_FragColor = vec4(col, al*uAlpha);
}`,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat);
    this.quad.position.set(0, -80, 0); this.quad.frustumCulled = false; this.quad.renderOrder = 5.5; this.quad.userData.noAO = true;
    this.quad.castShadow = this.quad.receiveShadow = false;
    this.quad.onBeforeRender = (r, sc, cam) => this._depth(r, sc, cam);
    this.keep = new Set();               // objects drawn over the blue (chrome, glasses): not in the depth pass
    G.scene.add(this.quad);
  }
  _depth(r, sc, cam) {
    if (cam !== this.G.camera) { this.u.uAlpha.value = 0; return; }
    this.u.uAlpha.value = this.alpha ?? 1;
    if (!this.dirty || this.u.uAlpha.value <= 0) return; this.dirty = false;
    this.u.uNF.value.set(cam.near, cam.far);
    cam.updateMatrixWorld();
    this.u.uInv.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); this.u.uCam.value.setFromMatrixPosition(cam.matrixWorld);
    const hid = [];
    sc.traverseVisible(o => {
      if (o === this.quad || this.keep.has(o) || o.isSprite || o.isPoints || o.isLine) { hid.push(o); return; }
      if (o.isMesh) { const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!m || (m.transparent && !(m.opacity > .9 && m.depthWrite)) || m.depthWrite === false || m.isShaderMaterial && m.transparent) hid.push(o); }
    });
    for (const o of hid) o.visible = false;
    const rt = r.getRenderTarget(), om = sc.overrideMaterial, bg = sc.background, sh = r.shadowMap.autoUpdate, xr = r.xr.enabled, ac = r.autoClear;
    r.shadowMap.autoUpdate = false; r.xr.enabled = false; sc.overrideMaterial = this.over; sc.background = null; r.autoClear = true;
    r.setRenderTarget(this.rt); r.clear(true, true, false); r.render(sc, cam);
    sc.overrideMaterial = om; sc.background = bg; r.shadowMap.autoUpdate = sh; r.xr.enabled = xr; r.autoClear = ac; r.setRenderTarget(rt);
    for (const o of hid) o.visible = true;
  }
  update(dt) { this.dirty = true; this.u.uTime.value += dt; }
  set radius(v) { this.u.uR.value = v; }
  get radius() { return this.u.uR.value; }
  dispose() { this.G.scene.remove(this.quad); this.quad.geometry.dispose(); this.mat.dispose(); this.rt.depthTexture.dispose(); this.rt.dispose(); this.over.dispose(); }
}
