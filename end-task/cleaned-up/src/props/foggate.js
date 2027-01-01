// THE LIFT. Every employee comes up in it. Inside: a fog gate, because to them this is the boss room.
// One prop = marble portal, brushed steel doors, floor indicator that really counts, volumetric-looking fog, floor spill, light shaft, motes.
// Others use it through G.lift (see api at the bottom). Owner: s84.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const LIFT = { x: 0, z: 13.96, yaw: Math.PI, w: 3.2, h: 3.6, top: 44 };

const PI2 = Math.PI / 2;
const NOISE = /* glsl */`
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.1;a*=.5;}return s;}
`;
const VERT = `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

function fogMat(U, layer) {
  return new THREE.ShaderMaterial({
    uniforms: { ...U, layer: { value: layer } },
    vertexShader: VERT, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.NormalBlending,
    fragmentShader: `varying vec2 vUv;uniform float t,dens,part,glow,layer,dark,cut;uniform vec2 body,size;uniform vec3 colA,colB;${NOISE}
void main(){
  vec2 p=(vUv-vec2(.5,0.))*size;                      // metres, y from the floor
  vec2 d=p-body;float bd=length(d*vec2(1.,.52));
  float push=part*exp(-bd*1.7);
  float an=push*2.6*(layer>.5?-1.:1.);float cs=cos(an),sn=sin(an);
  vec2 q=body+mat2(cs,-sn,sn,cs)*d+normalize(d+1e-4)*push*.55;
  q*=.62+layer*.22;q+=layer*9.3;
  vec2 w=vec2(fbm(q*1.5+vec2(0.,t*.11)),fbm(q*1.5+vec2(5.2,-t*.13)));
  float f=fbm(q*1.9+w*2.1+vec2(t*.03,-t*.24));
  float st=fbm(vec2(q.x*3.4+w.x*1.4,q.y*.42-t*.42));
  float v=mix(f,st,.42);
  float ex=smoothstep(0.,.05,vUv.x)*smoothstep(1.,.95,vUv.x);
  float a=smoothstep(.2,.7,v)*.72+.1;
  float hole=part*smoothstep(1.02,.28,bd);
  float rim=part*exp(-pow((bd-.92)*4.2,2.));
  a=a*(1.-hole*.93)+rim*.35*v;
  float cl=dot(p-vec2(0.,1.75),normalize(vec2(.52,.86)));float gap=cut*.75*(1.+.12*sin(p.x*9.+t*3.)*cut);float inside=smoothstep(gap,gap-.1,abs(cl))*step(.001,cut);a*=1.-inside;float ce=exp(-pow((abs(cl)-gap)*9.,2.))*min(1.,cut*4.)*(1.4-cut*.8);a=max(a,ce*.9*step(.001,cut));
  float low=exp(-p.y*.55);
  vec3 c=mix(colA,colB,smoothstep(.22,.72,v)+low*.14);
  c*=glow*(.55+.75*v+low*.25);c+=colB*rim*1.25*v*glow+colB*ce*1.8*step(.001,cut);
  gl_FragColor=vec4(c*(1.-dark),clamp(a*ex*dens,0.,1.));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
}

export default {
  id: 'foggate',
  build(G) {
    const L = LIFT, W = L.w, H = L.h;
    if (G.arena && G.arena.lift) Object.assign(L, G.arena.lift);
    const root = new THREE.Group(); root.name = 'lift'; root.position.set(L.x, 0, L.z); root.rotation.y = L.yaw;
    const U = {
      t: { value: 0 }, dens: { value: 1 }, part: { value: 0 }, glow: { value: .62 }, dark: { value: 0 }, cut: { value: 0 }, body: { value: new THREE.Vector2(0, 1) },
      size: { value: new THREE.Vector2(W, H) }, colA: { value: new THREE.Color(.30, .37, .52) }, colB: { value: new THREE.Color(1.25, 1.12, .92) },
    };
    // ---- portal: dark marble + brass line, stepped like a cathedral door
    const marble = new THREE.MeshPhysicalMaterial({ color: 0x15161b, roughness: .24, metalness: .1, clearcoat: .6, clearcoatRoughness: .2, map: marbleTex() });
    const brass = new THREE.MeshStandardMaterial({ color: 0xc09a55, roughness: .28, metalness: 1 });
    const steelT = brushed();
    const steel = new THREE.MeshStandardMaterial({ color: 0xaeb4bd, roughness: .34, metalness: .95, map: steelT, roughnessMap: steelT });
    const add = (geo, mat, x, y, z, sh = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sh; m.receiveShadow = true; root.add(m); return m; };
    for (let i = 0; i < 3; i++) {                                  // three steps inwards
      const o = i * .2, dz = .62 - i * .2, t = .22;
      add(new THREE.BoxGeometry(t, H + .9 - o, dz), marble, -(W / 2 + .5 - o), (H + .9 - o) / 2, dz / 2 - .05);
      add(new THREE.BoxGeometry(t, H + .9 - o, dz), marble, (W / 2 + .5 - o), (H + .9 - o) / 2, dz / 2 - .05);
      add(new THREE.BoxGeometry(W + 1.22 - o * 2, .9 - i * .28, dz), marble, 0, H + .45 - o * .0 + (.0) + i * -.0 + (i ? .02 - i * .14 : 0) + (i ? .14 * i : 0), dz / 2 - .05);
    }
    add(new THREE.BoxGeometry(.035, H, .05), brass, -(W / 2 + .02), H / 2, .3); add(new THREE.BoxGeometry(.035, H, .05), brass, (W / 2 + .02), H / 2, .3);
    add(new THREE.BoxGeometry(W + .08, .035, .05), brass, 0, H + .01, .3);
    add(new THREE.BoxGeometry(W + 1.5, .16, .8), marble, 0, H + 1.0, .3); add(new THREE.BoxGeometry(W + 1.54, .03, .84), brass, 0, H + .91, .3);
    add(new THREE.BoxGeometry(W + .1, .02, .5), brass, 0, .011, .32, false);           // threshold
    // the cabin behind the wall: walnut, a mirror band, and a back wall that is nothing but light
    const cabU = { t: U.t, k: { value: 1 } }; const D = 2.5;
    const back = add(new THREE.PlaneGeometry(W, H), new THREE.ShaderMaterial({ uniforms: cabU, vertexShader: VERT, fragmentShader: `varying vec2 vUv;uniform float t,k;void main(){vec2 p=(vUv-vec2(.5,.52))*vec2(1.5,1.);float r=length(p);vec3 c=mix(vec3(1.0,.84,.6),vec3(.1,.13,.2),smoothstep(.0,.66,r));float s=smoothstep(.0,.012,abs(fract(vUv.x*4.+.5)-.5))*smoothstep(.0,.01,abs(vUv.y-.3));gl_FragColor=vec4(c*(.55+.45*s)*k,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }), 0, H / 2, -D, false); back.userData.cab = cabU;
    const wood = new THREE.MeshStandardMaterial({ color: 0x3a2216, roughness: .35, metalness: .1 }); const side = new THREE.PlaneGeometry(D, H);
    const sl = add(side, wood, -W / 2, H / 2, -D / 2, false), sr = add(side, wood, W / 2, H / 2, -D / 2, false); sl.rotation.y = PI2; sr.rotation.y = -PI2;
    const cf = add(new THREE.PlaneGeometry(W, D), wood, 0, .012, -D / 2, false); cf.rotation.x = -PI2; const cc = add(new THREE.PlaneGeometry(W, D), wood, 0, H, -D / 2, false); cc.rotation.x = PI2;
    for (const s of [-1, 1]) { const r = add(new THREE.CylinderGeometry(.022, .022, D - .2, 10), brass, s * (W / 2 - .07), 1.02, -D / 2, false); r.rotation.x = PI2; }
    // ---- doors
    const doorG = new THREE.Group(); root.add(doorG); const doors = [];
    for (const s of [-1, 1]) {
      const g = new THREE.Group(); const w = W / 2;
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, H, .05), steel); m.position.set(0, H / 2, 0); m.castShadow = m.receiveShadow = true; g.add(m);
      const inl = new THREE.Mesh(new THREE.BoxGeometry(.022, H * .86, .06), brass); inl.position.set(-s * (w / 2 - .2), H / 2, .004); g.add(inl);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(w * .62, .022, .06), brass); pane.position.set(0, H * .32, .004); g.add(pane);
      const pane2 = pane.clone(); pane2.position.y = H * .72; g.add(pane2);
      g.position.set(s * w / 2, 0, .2); g.userData.s = s; doorG.add(g); doors.push(g);
    }
    const seam = new THREE.Mesh(new THREE.PlaneGeometry(.03, H), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.9, 1.4), transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false })); seam.position.set(0, H / 2, .235); root.add(seam);
    // ---- fog: three sheets
    const sheets = [];
    for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), fogMat(U, i * .5)); m.position.set(0, H / 2, -.32 + i * .16); m.renderOrder = 4 + i; root.add(m); sheets.push(m); }
    // fog that crawls out over the carpet
    const spillU = { t: U.t, k: { value: 0 }, colB: U.colB };
    const spill = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 6.5), new THREE.ShaderMaterial({
      uniforms: spillU, vertexShader: VERT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      fragmentShader: `varying vec2 vUv;uniform float t,k;uniform vec3 colB;${NOISE}
void main(){vec2 p=vec2(vUv.x-.5,1.-vUv.y)*vec2(8.5,6.5);float r=length(p*vec2(.78,1.));
 vec2 w=vec2(fbm(p*.8+vec2(0.,-t*.3)),fbm(p*.8+4.));float n=fbm(p*vec2(1.1,.9)+w*1.6+vec2(0.,-t*.42));
 float a=smoothstep(6.2*(.35+.65*k),.2,r)*smoothstep(.18,.8,n)*smoothstep(.0,.04,1.-vUv.y+.03);
 float beam=smoothstep(2.0+p.y*.35,.6,abs(p.x))*exp(-p.y*.36);
 gl_FragColor=vec4(colB*(a*.3+beam*.2)*k,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}` })); spill.rotation.x = -Math.PI / 2; spill.position.set(0, .03, 6.5 / 2 + .3); spill.renderOrder = 3; root.add(spill);
    // light shafts: a stack of thin additive fans out of the door
    const shaftU = { t: U.t, k: { value: 0 }, colB: U.colB, who: { value: new THREE.Vector2(0, 99) } }; const shafts = new THREE.Group(); root.add(shafts);
    const shMat = new THREE.ShaderMaterial({
      uniforms: shaftU, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: `attribute float s;varying vec2 vUv,vP;varying float vS;void main(){vUv=uv;vS=s;vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      // the sheets part around whoever walks in them (the middle one stood exactly in the middle of every face, as a hard edge), and end at 0: a power of less than nothing is a white dash
      fragmentShader: `varying vec2 vUv,vP;varying float vS;uniform float t,k;uniform vec2 who;uniform vec3 colB;${NOISE}
void main(){float n=.45+.55*vn(vec2(vS*7.+t*.12,vUv.y*2.-t*.25));float e=smoothstep(0.,.18,vUv.x)*smoothstep(1.,.82,vUv.x)*smoothstep(.45,2.3,distance(vP,who));
 gl_FragColor=vec4(colB*k*.085*n*e*pow(max(0.,1.-vUv.y),1.7),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}` });
    { const P = [], UV = [], S = [], I = []; const N = 9, len = 8;
      for (let i = 0; i < N; i++) { const k = i / (N - 1), x = (k - .5) * W * .94, x2 = x * 2.1, b = P.length / 3;
        P.push(x, .05, .35, x, H * .97, .35, x2, .02, len, x2, H * 1.35, len); UV.push(0, 0, 1, 0, 0, 1, 1, 1); S.push(k, k, k, k); I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('s', new THREE.Float32BufferAttribute(S, 1)); g.setIndex(I);
      const m = new THREE.Mesh(g, shMat); m.renderOrder = 6; m.frustumCulled = false; shafts.add(m); }
    // motes that drift out of the light
    const NM = 90, mp = new Float32Array(NM * 3), ms = new Float32Array(NM); for (let i = 0; i < NM; i++) ms[i] = Math.random();
    const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3)); mg.setAttribute('s', new THREE.BufferAttribute(ms, 1));
    const motes = new THREE.Points(mg, new THREE.ShaderMaterial({
      uniforms: { t: U.t, k: shaftU.k, colB: U.colB, w: { value: W }, h: { value: H } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute float s;uniform float t,w,h;varying float a;float r(float n){return fract(sin(n*91.7)*4375.5);}
void main(){float l=fract(t*(.05+.07*r(s*3.1))+r(s*9.));vec3 p=vec3((r(s*5.)-.5)*w*(1.+l),h*r(s*7.)*.9+.1+l*.4+sin(t+s*40.)*.08,.3+l*6.);
 a=sin(l*3.14159)*(.4+.6*r(s*13.));vec4 m=modelViewMatrix*vec4(p,1.);gl_PointSize=(14.+22.*r(s*17.))/max(.5,-m.z);gl_Position=projectionMatrix*m;}`,
      fragmentShader: `uniform float k;uniform vec3 colB;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(colB*k*a*1.4*smoothstep(.5,.05,d),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}` })); motes.frustumCulled = false; motes.renderOrder = 7; root.add(motes);
    // one real light, always there (never changes the light count), only its strength moves
    const light = new THREE.PointLight(0xffe2b4, 0, 15, 1.6); light.position.set(0, 2.1, 1.3); root.add(light);
    // ---- indicator
    const cv = document.createElement('canvas'); cv.width = 384; cv.height = 96; const cx = cv.getContext('2d');
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    add(new THREE.BoxGeometry(1.5, .44, .1), new THREE.MeshStandardMaterial({ color: 0x08080a, roughness: .3, metalness: .5 }), 0, H + .47, .58);
    const ind = new THREE.Mesh(new THREE.PlaneGeometry(1.4, .35), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); ind.material.color.setScalar(1.7); ind.position.set(0, H + .47, .637); root.add(ind);
    let shown = '';
    const draw = (txt, arrow, col = '#ffb23e') => {
      const key = txt + arrow + col; if (key === shown) return; shown = key;
      cx.fillStyle = '#0a0705'; cx.fillRect(0, 0, 384, 96); cx.textBaseline = 'middle'; cx.textAlign = 'center';
      const fs = txt.length > 4 ? 44 : 76; cx.font = `700 ${fs}px "VT323","Courier New",monospace`; cx.fillStyle = col; cx.shadowColor = col; cx.shadowBlur = 12;
      cx.fillText(txt, arrow ? 214 : 192, 52); if (arrow) { cx.beginPath(); const y = arrow > 0 ? 0 : 1; cx.moveTo(92, y ? 74 : 22); cx.lineTo(122, y ? 26 : 70); cx.lineTo(62, y ? 26 : 70); cx.fill(); }
      cx.shadowBlur = 0; cx.fillStyle = 'rgba(0,0,0,.42)'; for (let y = 0; y < 96; y += 4) cx.fillRect(0, y, 384, 1.6); for (let x = 0; x < 384; x += 4) cx.fillRect(x, 0, 1.2, 96);
      tex.needsUpdate = true;
    };
    // ---- api
    const st = { open: 0, openTo: 0, sp: 1, part: 0, partTo: 0, floor: L.top, from: 0, to: L.top, ft: 0, fd: 0, label: null, power: 1, powerTo: 1, glow: 1, flash: 0, shaft: 1, cutTo: 0, cutV: 0, dents: 0 };
    const inv = new THREE.Vector3();
    // the lamp hangs at head height right in the doorway: whoever passes within two metres gets the light of two metres, or his face is one white spot
    const lw = new THREE.Vector3(), near = () => { const q = G.emp && G.emp.pos; if (!q) return 1; light.getWorldPosition(lw); return Math.min(1, Math.pow(Math.max(.35, Math.hypot(lw.x - q.x, lw.y - 1.6, lw.z - q.z)) / 2, 1.6)); };
    const api = G.lift = {
      root, U, st, doors, x: L.x, z: L.z, yaw: L.yaw, w: W, h: H,
      // a point in front of the lift: x to its left (seen from inside), z metres out
      at: (x = 0, z = 1, y = 0) => { const c = Math.cos(L.yaw), s = Math.sin(L.yaw); return new THREE.Vector3(L.x + x * c + z * s, y, L.z - x * s + z * c); },
      open(sec = .7) { st.openTo = 1; st.sp = 1 / Math.max(.01, sec); return api; }, close(sec = .9) { st.openTo = 0; st.sp = 1 / Math.max(.01, sec); return api; },
      snap(k) { st.open = st.openTo = k; return api; },
      // someone stands in the fog: world position, 0..1 how much it opens around them
      part(k, pos) { st.partTo = k; if (pos) { inv.copy(pos); root.worldToLocal(inv); U.body.value.set(inv.x, 1.0); } return api; },
      ride(from = 1, to = L.top, sec = 3) { st.from = from; st.to = to; st.ft = 0; st.fd = sec; st.label = null; return api; },
      label(t, col) { st.label = t ? { t, col } : null; return api; }, flash(a = 1) { st.flash = Math.max(st.flash, a); return api; },
      cut(k, now) { st.cutTo = k; if (now) U.cut.value = k; return api; }, dent(k = 1) { st.dents = Math.min(3, st.dents + k); return api; },
      power(k) { st.powerTo = k; return api; }, color(a, b) { U.colA.value.set(...a); U.colB.value.set(...b); light.color.setRGB(b[0] / 1.3, b[1] / 1.3, b[2] / 1.3); return api; },
      warm() { return api.color([.30, .37, .52], [1.25, 1.12, .92]); }, reset() { st.dents = 0; api.cut(0, true).warm().close().power(1).part(0).label(null); return api; },
    };
    draw(String(L.top), 0);
    // everything that never moves becomes one mesh per material (15 draw calls less)
    for (const mat of [marble, brass, wood]) {
      const l = root.children.filter(m => m.isMesh && m.material === mat); if (l.length < 2) continue;
      const g = mergeGeometries(l.map(m => { m.updateMatrix(); return m.geometry.clone().applyMatrix4(m.matrix); })); if (!g) continue;
      for (const m of l) { root.remove(m); m.geometry.dispose(); } const one = new THREE.Mesh(g, mat); one.castShadow = mat === marble; one.receiveShadow = true; root.add(one);
    }
    // while one is being fired the next is already on the way: the number climbs
    G.bus && G.bus.on && G.bus.on('empDead', () => api.ride(1, L.top - 1, 5));
    root.userData.tick = (dt) => {
      root.visible = !(G.boss && G.boss.phase === 2) || !!(G.sceneNow && G.sceneNow.id === 'enter'); if (!root.visible) return;      // inside the operating system there is no way out
      U.t.value += dt; const o = st.openTo - st.open; st.open += Math.sign(o) * Math.min(Math.abs(o), dt * st.sp);
      const e = st.open * st.open * (3 - 2 * st.open);
      for (const g of doors) g.position.x = g.userData.s * (W / 4 + e * W * .485);
      doors.forEach(g => { g.scale.x = 1 - e * .88; g.position.x = g.userData.s * (W / 4 * (1 - e) + e * (W / 2 - W * .03)); });
      st.part += (st.partTo - st.part) * Math.min(1, dt * 7); st.power += (st.powerTo - st.power) * Math.min(1, dt * 3); st.flash *= Math.exp(-dt * 3.2);
      U.cut.value += (st.cutTo - U.cut.value) * Math.min(1, dt * 4.5); if (st.openTo === 0 && st.open < .01) st.dents *= Math.exp(-dt * .15);
      for (const g of doors) { g.rotation.y = g.userData.s * -.07 * st.dents * (1 - e); g.position.z = .2 + .05 * st.dents * (1 - e); }
      U.part.value = st.part; const flick = 1 + .05 * Math.sin(U.t.value * 7.3) * Math.sin(U.t.value * 3.1);
      const p = st.power * flick; U.glow.value = p * (.6 + st.flash * .75); U.dark.value = 1 - Math.min(1, st.power * 1.2); U.dens.value = .25 + .75 * Math.min(1, st.power);
      if (e > .004 && G.emp && G.emp.pos) { inv.copy(G.emp.pos); root.worldToLocal(inv); shaftU.who.value.set(inv.x, inv.z); } shaftU.k.value = spillU.k.value = e * p * (.75 + st.flash * 1.1); light.intensity = e * p * (24 + st.flash * 60) * near();
      seam.material.opacity = (1 - e) * .8 * p; seam.scale.x = 1 + e * 3; const vis = e > .004; for (const s of sheets) s.visible = vis; spill.visible = shafts.visible = motes.visible = vis; back.userData.cab.k.value = Math.max(.02, p) * (.8 + st.flash * .4);
      if (st.fd > 0) { st.ft += dt; const k = Math.min(1, st.ft / st.fd); st.floor = Math.round(st.from + (st.to - st.from) * (1 - Math.pow(1 - k, 1.6))); if (k >= 1) st.fd = 0; }
      if (st.label) draw(st.label.t, 0, st.label.col); else draw(String(st.floor), st.fd > 0 ? (st.to > st.from ? 1 : -1) : 0);
      ind.material.color.setScalar(st.power > .15 ? 1.7 : .25 + st.power * 4);
    };
    return root;
  },
  update(G, dt) { G.lift && G.lift.root.userData.tick(dt); },
};

function marbleTex() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#8a8c96'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 70; i++) { x.strokeStyle = `rgba(${i % 3 ? '225,220,205' : '40,42,52'},${.05 + Math.random() * .16})`; x.lineWidth = .4 + Math.random() * 1.8; x.beginPath(); let a = Math.random() * 256, b = Math.random() * 256; x.moveTo(a, b); for (let j = 0; j < 14; j++) { a += (Math.random() - .35) * 34; b += (Math.random() - .5) * 30; x.lineTo(a, b); } x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
function brushed() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#d2d2d2'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1500; i++) { const v = 150 + Math.random() * 105 | 0; x.fillStyle = `rgba(${v},${v},${v},.22)`; x.fillRect(Math.random() * 256, Math.random() * 256, 1, 40 + Math.random() * 200); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
