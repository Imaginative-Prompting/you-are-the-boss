// The arena floor: black-navy marble laid with brass, a crimson runner to the desk, and real reflections
// (a half-size mirrored view of the room, blurred by mip level). Everything on it is procedural in the shader.
import * as THREE from 'three';

function noiseTex(n = 256) {
  const d = new Uint8Array(n * n * 4), P = [];
  let s = 1234567; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let c = 0; c < 4; c++) { const g = []; for (let o = 0; o < 6; o++) { const m = 4 << o, a = new Float32Array(m * m); for (let i = 0; i < a.length; i++) a[i] = rnd(); g.push([m, a]); } P.push(g); }
  const sm = t => t * t * (3 - 2 * t);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let c = 0; c < 4; c++) {
    let v = 0, amp = .5; for (const [m, a] of P[c]) { const u = x / n * m, w = y / n * m, i = u | 0, j = w | 0, fu = sm(u - i), fw = sm(w - j), i1 = (i + 1) % m, j1 = (j + 1) % m;
      v += amp * ((a[j * m + i] * (1 - fu) + a[j * m + i1] * fu) * (1 - fw) + (a[j1 * m + i] * (1 - fu) + a[j1 * m + i1] * fu) * fw); amp *= .5; }
    d[(y * n + x) * 4 + c] = Math.min(255, v * 258);
  }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}

// brass inlay: the PANEFUL seal, a window with one cracked pane
function sealTex() {
  const N = 2048, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), C = N / 2, S = N / 13;
  g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'round';
  const ring = (r, w) => { g.lineWidth = w * S; g.beginPath(); g.arc(C, C, r * S, 0, 7); g.stroke(); };
  ring(6.2, .09); ring(5.98, .025); ring(4.95, .025); ring(4.75, .07);
  // rays
  for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2, r0 = i % 6 ? 4.3 : 3.75; g.lineWidth = (i % 6 ? .018 : .045) * S; g.beginPath(); g.moveTo(C + Math.cos(a) * r0 * S, C + Math.sin(a) * r0 * S); g.lineTo(C + Math.cos(a) * 4.7 * S, C + Math.sin(a) * 4.7 * S); g.stroke(); }
  // ring text
  const txt = 'WHERE DO YOU WANT TO CRASH TODAY?  \u2726  PANEFUL  \u2726  IT IS NOT A BUG, IT IS A FOUNDATION  \u2726  PANEFUL  \u2726  ';
  g.font = `600 ${.66 * S}px Cinzel, Georgia, "Times New Roman", serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  let tot = 0; const ws = [...txt].map(ch => { const w = g.measureText(ch).width; tot += w; return w; }); const k = Math.PI * 2 / tot; let a = -Math.PI / 2 - k * tot * .16;
  [...txt].forEach((ch, i) => { const w = ws[i] * k; a += w / 2; g.save(); g.translate(C + Math.cos(a) * 5.46 * S, C + Math.sin(a) * 5.46 * S); g.rotate(a + Math.PI / 2); g.scale(Math.min(1.15, k * 5.46 * S), 1); g.fillText(ch, 0, 0); g.restore(); a += w / 2; });
  // the arched window
  const w = 2.1 * S, h = 2.9 * S, top = C - 1.0 * S;
  g.lineJoin = 'miter'; g.lineWidth = .2 * S; g.beginPath(); g.moveTo(C - w, C + h * .82); g.lineTo(C - w, top); g.arc(C, top, w, Math.PI, 0); g.lineTo(C + w, C + h * .82); g.closePath(); g.stroke();
  g.lineWidth = .11 * S; g.beginPath(); g.moveTo(C, top - w); g.lineTo(C, C + h * .82); g.moveTo(C - w, top); g.lineTo(C + w, top); g.moveTo(C - w, C + .72 * S); g.lineTo(C + w, C + .72 * S); g.stroke();
  g.lineWidth = .3 * S; g.lineCap = 'butt'; g.beginPath(); g.moveTo(C - w - .35 * S, C + h * .82 + .12 * S); g.lineTo(C + w + .35 * S, C + h * .82 + .12 * S); g.stroke();
  // the cracked pane (lower right)
  const cx = C + w * .47, cy = C + 1.5 * S; g.lineWidth = .035 * S; g.lineCap = 'round';
  let sd = 7; const rr = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 9; i++) { let an = i / 9 * Math.PI * 2 + rr() * .5, x = cx, y = cy; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 4; j++) { an += (rr() - .5) * .8; x += Math.cos(an) * .27 * S; y += Math.sin(an) * .22 * S; x = Math.min(C + w - .14 * S, Math.max(C + .1 * S, x)); y = Math.min(C + h * .82 - .14 * S, Math.max(C + .8 * S, y)); g.lineTo(x, y); } g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 16; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.colorSpace = THREE.NoColorSpace; return t;
}

export function createFloor(G, hx = 19, hz = 14) {
  const U = { tN: { value: noiseTex() }, tSeal: { value: sealTex() }, tRefl: { value: null }, uRM: { value: new THREE.Matrix4() }, uRefl: { value: 1 }, uWet: { value: 0 } };
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .3, metalness: 0 });
  mat.envMapIntensity = .55;
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec4 vR; uniform mat4 uRM;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n vec4 wp_=modelMatrix*vec4(transformed,1.); vW=wp_.xyz; vR=uRM*wp_;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vW; varying vec4 vR; uniform sampler2D tN,tSeal,tRefl; uniform float uRefl,uWet;
float fRough, fMetal, fShine, fPuddle; vec3 fBump;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float lineAA(float d,float w){ float f=fwidth(d); return 1.-smoothstep(w-f,w+f,abs(d)); }
vec3 marble(vec2 p,float seed,out float vein){
  vec2 q=p*.062+seed*vec2(3.7,9.1); vec4 a=texture2D(tN,q); vec4 b=texture2D(tN,q*2.3+a.xy*.35);
  float v1=1.-abs(b.x*2.-1.); v1=pow(clamp(v1,0.,1.),22.)*smoothstep(.42,.62,a.w); float v2=1.-abs(b.y*2.-1.+(a.z-.5)*.6); v2=pow(clamp(v2,0.,1.),40.);
  vec3 c=mix(vec3(.0065,.0062,.0085),vec3(.017,.0165,.021),smoothstep(.3,.75,a.x*.6+b.z*.4));
  vein=v1*.5+v2; v2*=smoothstep(.46,.66,b.w); c+=vec3(.040,.034,.030)*v1; c+=vec3(.12,.088,.05)*v2*.6; return c; }
`).replace('#include <map_fragment>', `
  vec2 p=vW.xz; vec4 nz=texture2D(tN,p*.35), nz2=texture2D(tN,p*1.7);
  vec2 tp=p/2.; vec2 id=floor(tp), f=fract(tp)-.5; float se=h21(id+7.); float vein;
  vec3 col=marble(mat2(cos(se*6.),-sin(se*6.),sin(se*6.),cos(se*6.))*p,floor(se*9.),vein); col*=.75+.5*se;
  // border of paler stone
  float edge=max(abs(p.x)-(${(hx - 2.2).toFixed(2)}),abs(p.y)-(${(hz - 2.2).toFixed(2)}));
  float bord=smoothstep(-.01,.01,edge);
  col=mix(col,vec3(.045,.036,.028)*(.6+nz.x*.9)+vein*.02,bord*.9);
  float brass=0.;
  vec2 gd=(.5-abs(f))*2.; brass=max(brass,max(lineAA(gd.x,.009),lineAA(gd.y,.009))*(1.-bord)*.85);
  brass=max(brass,lineAA(edge,.045)); brass=max(brass,lineAA(edge+.16,.012));
  float rs=length(p); 
  if(rs<6.5){ vec2 uv=p/13.+.5; uv.x=1.-uv.x; float inS=1.-smoothstep(6.2,6.24,rs); brass*=1.-inS; col=mix(col,marble(p*.7,3.,vein)*.8+vec3(0.,.0005,.002),inS); brass=max(brass,texture2D(tSeal,uv).r); }
  // crimson runner: lift -> seal -> desk
  float rx=abs(p.x), run=step(6.45,abs(p.y))*(1.-smoothstep(2.18,2.2,rx)); run*=smoothstep(6.38,6.42,rs);
  float weave=.5+.5*sin(p.x*260.)*sin(p.y*260.); 
  if(run>.01){ float pat=lineAA(rx-1.98,.05)+lineAA(rx-1.82,.015); vec2 cp=vec2(rx,abs(p.y)); vec2 pn=abs(fract(cp*vec2(1.1,1.1)+vec2(.5,0.))-.5); float wn=max(lineAA(max(pn.x,pn.y)-.3,.018),(1.-step(.3,max(pn.x,pn.y)))*max(lineAA(pn.x,.012),lineAA(pn.y,.012)))*step(rx,1.7);
    vec3 cc=mix(vec3(.085,.006,.010),vec3(.15,.011,.015),nz2.x)*(.72+.35*weave); cc=mix(cc,vec3(.36,.19,.06)*(.7+.5*weave),clamp(pat+wn*.3,0.,1.)); col=mix(col,cc,run); brass*=1.-run; }
  brass=clamp(brass,0.,1.); float worn=.75+.45*nz2.y;
  col=mix(col,vec3(.86,.58,.27)*worn,brass);
  fPuddle=uWet*smoothstep(.52,.66,nz.y*.7+nz.x*.45);
  fRough=mix(mix(.2+.16*nz2.z,.34,brass),1.,run); fRough=mix(fRough,.05,fPuddle*(1.-run)); fMetal=brass; fShine=(1.-run)*(1.-.45*smoothstep(.55,.8,nz.z)); fShine=mix(fShine,1.3,fPuddle*(1.-run));
  fBump=vec3((nz2.x-.5)*.02+(nz.w-.5)*.02,0.,(nz2.y-.5)*.02+(nz.z-.5)*.02)*(1.-fPuddle)+run*vec3(nz2.x-.5,0.,nz2.y-.5)*.35;
  diffuseColor.rgb=col*mix(1.,.62,brass);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=fRough;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=fMetal*.9;')
      .replace('#include <normal_fragment_maps>', 'normal=normalize(normal+(viewMatrix*vec4(fBump,0.)).xyz);')
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n  reflectedLight.directSpecular=min(reflectedLight.directSpecular,mix(vec3(.10),vec3(.42,.28,.12),fMetal)); reflectedLight.indirectSpecular=min(reflectedLight.indirectSpecular,vec3(.35));')
      .replace('#include <opaque_fragment>', `
  if(uRefl>.001){ vec3 vd=normalize(cameraPosition-vW); float fr=pow(1.-clamp(vd.y,0.,1.),4.); vec2 ruv=vR.xy/vR.w+fBump.xz*.9; float lod=mix(2.2,.6,fPuddle)+1.4*nz2.z;
    vec3 rc=textureLod(tRefl,ruv,lod).rgb*.6+textureLod(tRefl,ruv,lod+1.6).rgb*.4; rc=min(rc,vec3(6.));
    outgoingLight+=rc*fShine*uRefl*mix(vec3(.10+.72*fr),vec3(.75,.5,.24)*(.35+.5*fr),fMetal); }
  #include <opaque_fragment>`);
  };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(hx * 2, hz * 2, 1, 1).rotateX(-Math.PI / 2), mat);
  mesh.receiveShadow = true; mesh.name = 'floor';

  // ---- mirror pass -------------------------------------------------------------------------------
  const rt = new THREE.WebGLRenderTarget(960, 540, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: 0 });
  U.tRefl.value = rt.texture;
  const vc = new THREE.PerspectiveCamera(), plane = new THREE.Plane(), clip = new THREE.Vector4(), q = new THREE.Vector4(), n = new THREE.Vector3(0, 1, 0), o = new THREE.Vector3(), cw = new THREE.Vector3(), look = new THREE.Vector3(), tgt = new THREE.Vector3(), up = new THREE.Vector3(), rot = new THREE.Matrix4();
  const api = { mesh, mat, U, rt, enabled: true, every: 1, hide: [], _n: 0 };
  api.render = () => {
    const cam = G.camera, R = G.renderer; if (!cam || !R || !api.enabled || !mesh.visible || !mesh.parent?.visible) { U.uRefl.value = 0; return; }
    U.uRefl.value = 1; if (api._n++ % api.every) return;
    cam.updateMatrixWorld(); cw.setFromMatrixPosition(cam.matrixWorld); if (cw.y < .05) return;
    rot.extractRotation(cam.matrixWorld); look.set(0, 0, -1).applyMatrix4(rot).add(cw);
    vc.position.set(cw.x, -cw.y, cw.z); tgt.set(look.x, -look.y, look.z); up.set(0, 1, 0).applyMatrix4(rot); up.y *= -1; up.negate(); // mirrored up
    up.set(0, 1, 0).applyMatrix4(rot).reflect(n); vc.up.copy(up); vc.lookAt(tgt); vc.near = cam.near; vc.far = cam.far; vc.updateMatrixWorld(); vc.projectionMatrix.copy(cam.projectionMatrix);
    U.uRM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
    plane.setFromNormalAndCoplanarPoint(n, o.set(0, .012, 0)).applyMatrix4(vc.matrixWorldInverse); clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const P = vc.projectionMatrix, e = P.elements; q.x = (Math.sign(clip.x) + e[8]) / e[0]; q.y = (Math.sign(clip.y) + e[9]) / e[5]; q.z = -1; q.w = (1 + e[10]) / e[14];
    clip.multiplyScalar(2 / clip.dot(q)); e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1; e[14] = clip.w;
    const orp = R.getRenderTarget(), oa = R.shadowMap.autoUpdate, ob = G.scene.background; const vis = mesh.visible; mesh.visible = false; const hid = []; for (const h of api.hide) if (h && h.visible) { h.visible = false; hid.push(h); }
    G.scene.traverseVisible?.(x => { if (x.userData.noReflect && x.visible) { x.visible = false; hid.push(x); } });
    R.shadowMap.autoUpdate = false; R.setRenderTarget(rt); R.clear?.(); R.render(G.scene, vc); R.setRenderTarget(orp); R.shadowMap.autoUpdate = oa; mesh.visible = vis; for (const h of hid) h.visible = true;
  };
  return api;
}
