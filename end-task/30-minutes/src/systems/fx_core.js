// fx_core: the heavy layer under fx.js: glowing cracks in the marble, chunks that fly out of it, shock rings, ground smoke, pixel bursts.
// It wraps G.fx.spawn: fx.js does its sprites first, then a heavy blow (slam, explosion, impact ...) also breaks the floor here. 4 draw calls.
// G.fx.crack(P,r,color,life) · G.fx.chunks(P,n,speed,size,r) · G.fx.ring(P,r,color,life) · G.fx.def(name, fn(P,o,api)) adds a name
import * as THREE from 'three';
const N = 3200, NR = 40, NC = 56, ND = 180, R = Math.random, TAU = Math.PI * 2;
const rr = (a, b) => a + (b - a) * R();
const C = new THREE.Color();
export default {
  id: 'fx_core', order: 45,
  init(G) {
    if (G.headless || typeof document === 'undefined') return;
    this.G = G; const S = this;
    // ---- particles: 0 glow · 1 spark (stretched) · 2 smoke · 3 pixel square · 4 paper · 5 star flash · 6 little window frame
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const at = (n, c = N) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(c * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; };
    S.aP = at(4); S.aV = at(4); S.aC = at(4); g.setAttribute('aP', S.aP); g.setAttribute('aV', S.aV); g.setAttribute('aC', S.aC); g.instanceCount = 0;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide,
      vertexShader: `attribute vec4 aP,aV,aC; varying vec2 vU; varying vec4 vC; varying float vT; varying float vS;
        void main(){ vU=position.xy; vC=aC; vT=floor(aV.w); vS=fract(aV.w)*10.; vec4 c=viewMatrix*vec4(aP.xyz,1.); float s=aP.w; vec2 q=position.xy;
          if(vT>.5&&vT<1.5){ vec3 v=mat3(viewMatrix)*aV.xyz; float l=length(v.xy); vec2 d=l>.01?v.xy/l:vec2(0.,1.); q=d*q.y*(s*1.2+l*.028)+vec2(-d.y,d.x)*q.x*s*.32; c.xy+=q; }
          else { float a=aV.x; float k=(vT>2.5&&vT<4.5||vT>5.5)?abs(cos(aV.y))*.85+.15:1.; q=vec2(q.x*k,q.y)*s; float sn=sin(a),cs=cos(a); c.xy+=vec2(q.x*cs-q.y*sn,q.x*sn+q.y*cs); }
          gl_Position=projectionMatrix*c; }`,
      fragmentShader: `precision highp float; varying vec2 vU; varying vec4 vC; varying float vT,vS;
        float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        void main(){ float d=length(vU), a, cover=0.; vec3 c=vC.rgb;
          if(vT<.5){ a=pow(max(0.,1.-d),2.2); c*=1.+2.5*pow(max(0.,1.-d*2.2),2.); }
          else if(vT<1.5){ a=pow(max(0.,1.-abs(vU.x)),1.5)*smoothstep(1.,.2,abs(vU.y)); c=mix(c,vec3(3.),pow(max(0.,1.-abs(vU.x)*2.),2.)*.5); }
          else if(vT<2.5){ float k=n(vU*2.1+vS*7.)*.6+n(vU*4.7-vS*3.)*.4; a=smoothstep(1.,.15,d+k*.55-.15)*.75; cover=1.; c*=.55+.6*k+.25*vU.y; }
          else if(vT<3.5){ vec2 q=abs(vU); a=step(max(q.x,q.y),.8); cover=.55; }
          else if(vT<4.5){ vec2 q=abs(vU); a=step(q.x,.72)*step(q.y,.95); cover=1.; c*=.75+.25*step(.12,fract(vU.y*3.4)); }
          else if(vT<5.5){ float s=max(0.,1.-abs(vU.x)*8.*(.3+d))*max(0.,1.-d)+max(0.,1.-abs(vU.y)*8.*(.3+d))*max(0.,1.-d); a=clamp(s+pow(max(0.,1.-d),4.),0.,1.); c*=1.5; }
          else { vec2 q=abs(vU); float e=step(max(q.x,q.y),.9), in_=step(q.x,.8)*step(vU.y,.52)*step(-.8,vU.y); a=e*(1.-in_*.65); cover=.6; }
          a*=vC.a; if(a<.004) discard; gl_FragColor=vec4(c*a,a*cover); }` });
    S.mesh = new THREE.Mesh(g, m); S.mesh.frustumCulled = false; S.mesh.renderOrder = 20; S.g = g; S.n = 0;
    S.x = new Float32Array(N * 3); S.v = new Float32Array(N * 3); S.c = new Float32Array(N * 3);
    S.d = new Float32Array(N * 9); // life, max, size, growth, gravity, drag, type, rot, rotv
    S.al = new Float32Array(N); S.i = 0; S.floor = new Uint8Array(N);
    // ---- rings on the floor / in the air
    const rg = new THREE.InstancedBufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1]), 3)); rg.setIndex([0, 2, 1, 0, 3, 2]);
    S.rA = at(4, NR); S.rB = at(4, NR); S.rD = at(2, NR); rg.setAttribute('aP', S.rA); rg.setAttribute('aC', S.rB); rg.setAttribute('aD', S.rD);
    const rm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      vertexShader: `attribute vec4 aP,aC; attribute vec2 aD; varying vec2 vU; varying vec4 vC; varying vec2 vD; void main(){ vU=position.xz; vC=aC; vD=aD; gl_Position=projectionMatrix*viewMatrix*vec4(aP.xyz+vec3(position.x,0.,position.z)*aP.w,1.); }`,
      fragmentShader: `precision highp float; varying vec2 vU,vD; varying vec4 vC; void main(){ float d=length(vU), k=vD.x, r=.18+.8*(1.-pow(1.-k,3.)), w=mix(.16,.015,k); float a=smoothstep(w,0.,abs(d-r))+.35*smoothstep(r,r*.4,d)*(1.-k)*(1.-k); float rays=.7+.3*sin(atan(vU.x,vU.y)*22.+vD.y*40.); a*=pow(1.-k,1.4)*rays*vC.a; if(a<.003) discard; gl_FragColor=vec4(vC.rgb*a*2.4,1.); }` });
    S.rings = new THREE.Mesh(rg, rm); S.rings.frustumCulled = false; S.rings.renderOrder = 6; S.rl = []; S.rg = rg;
    // ---- cracks & scorch that stay for a while
    const cg = rg.clone(); S.cA = at(4, NC); S.cB = at(4, NC); S.cD = at(4, NC); cg.setAttribute('aP', S.cA); cg.setAttribute('aC', S.cB); cg.setAttribute('aD', S.cD);
    const cm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      vertexShader: `attribute vec4 aP,aC,aD; varying vec2 vU; varying vec4 vC,vD; void main(){ vU=position.xz; vC=aC; vD=aD; float s=sin(aD.z),c=cos(aD.z); vec2 p=vec2(position.x*c+position.z*s,-position.x*s+position.z*c)*vec2(aP.w,aP.w); gl_Position=projectionMatrix*viewMatrix*vec4(aP.x+p.x,.018,aP.z+p.y,1.); }`,
      fragmentShader: `precision highp float; varying vec2 vU; varying vec4 vC,vD; float h(float p){return fract(sin(p*127.1)*43758.5);} float h2(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
        float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
        void main(){ float d=length(vU); if(d>1.) discard; float a=atan(vU.x,vU.y)/6.2831853+.5, sd=vD.y*17.; float cr=0.;
          for(int i=0;i<11;i++){ float fi=float(i); float t=h(fi+sd), len=.45+.55*h(fi*3.1+sd); float w=(n(vec2(d*9.+fi*7.,sd))-.5)*.16*d+(n(vec2(d*31.,fi+sd))-.5)*.03; float da=abs(fract(a-t+w+.5)-.5)*6.2831*d; cr=max(cr,smoothstep(.022*(1.-d/len)+.004,.0,da)*step(d,len)); }
          float ring=smoothstep(.012,0.,abs(d-.33-n(vec2(a*14.,sd))*.1))*step(.35,n(vec2(a*20.,sd+3.)));
          cr=max(cr,ring*.8); float burn=smoothstep(.75,.0,d+n(vU*5.+sd)*.35)*.55; float hot=vD.x; vec3 glow=vC.rgb*cr*hot*5.+vC.rgb*burn*hot*.7;
          float al=clamp(max(cr*.85,burn*vD.w),0.,1.)*vC.a; gl_FragColor=vec4(glow*vC.a,al); }` });
    S.cracks = new THREE.Mesh(cg, cm); S.cracks.frustumCulled = false; S.cracks.renderOrder = 3; S.cl = []; S.cg = cg;
    // ---- debris: chunks of the marble floor
    S.deb = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x6d7488, roughness: .55, metalness: .05, flatShading: true }), ND);
    S.deb.frustumCulled = false; S.deb.castShadow = true; S.deb.count = 0; S.dl = [];
    G.scene.add(S.mesh, S.rings, S.cracks, S.deb);
    S.col = (c, k = 1) => { C.set(c); return [C.r * k, C.g * k, C.b * k]; };
    const api = S.api = {
      // p(x,y,z,vx,vy,vz,{type,size,grow,life,g,drag,color[r,g,b],a,rot,rv,floor})
      p(x, y, z, vx, vy, vz, o) { const i = S.i; S.i = (i + 1) % N; S.n = Math.min(N, S.n + 1); const a = i * 3, b = i * 9; S.x[a] = x; S.x[a + 1] = y; S.x[a + 2] = z; S.v[a] = vx; S.v[a + 1] = vy; S.v[a + 2] = vz; const c = o.color; S.c[a] = c[0]; S.c[a + 1] = c[1]; S.c[a + 2] = c[2]; const L = o.life || .5; S.d[b] = L; S.d[b + 1] = L; S.d[b + 2] = o.size || .1; S.d[b + 3] = o.grow || 0; S.d[b + 4] = o.g || 0; S.d[b + 5] = o.drag || 0; S.d[b + 6] = o.type || 0; S.d[b + 7] = o.rot ?? R() * TAU; S.d[b + 8] = o.rv ?? rr(-6, 6); S.al[i] = o.a ?? 1; S.floor[i] = o.floor ? 1 : 0; },
      burst(P, n, sp, o, dir) { for (let i = 0; i < n; i++) { const a = R() * TAU, e = Math.acos(rr(-.15, 1)), s = sp * rr(.35, 1), sx = Math.sin(e); let vx = Math.cos(a) * sx * s, vy = Math.cos(e) * s * (o.up ?? 1), vz = Math.sin(a) * sx * s; if (dir) { vx += dir.x * sp * .8; vz += dir.z * sp * .8; } api.p(P.x + vx * .02, (P.y || 0) + .05 + vy * .02, P.z + vz * .02, vx, vy, vz, { ...o, size: (o.size || .1) * rr(.6, 1.3), life: (o.life || .5) * rr(.6, 1.25) }); } },
      ring(P, r, color, life = .45, a = 1, y) { S.rl.push({ x: P.x, y: y ?? Math.max(.05, P.y || 0), z: P.z, r, t: 0, life, c: S.col(color), a, s: R() }); if (S.rl.length > NR) S.rl.shift(); },
      crack(P, r, color = 0xff8a3a, life = 11, burn = .75) { S.cl.push({ x: P.x, z: P.z, r, t: 0, life, c: S.col(color), s: R() * 5, y: R() * TAU, b: burn }); if (S.cl.length > NC) S.cl.shift(); },
      chunks(P, n, sp, size = .13, r = .5) { for (let i = 0; i < n; i++) { const a = R() * TAU, s = sp * rr(.3, 1); S.dl.push({ p: new THREE.Vector3(P.x + Math.cos(a) * r * R(), .1, P.z + Math.sin(a) * r * R()), v: new THREE.Vector3(Math.cos(a) * s * .7, sp * rr(.5, 1.15), Math.sin(a) * s * .7), q: new THREE.Euler(R() * 6, R() * 6, 0), w: new THREE.Vector3(rr(-9, 9), rr(-9, 9), rr(-9, 9)), s: size * rr(.4, 1.3), sy: rr(.35, .9), t: 0, life: rr(1.6, 3.2) }); if (S.dl.length > ND) S.dl.shift(); } },
      flash(P, color, power = 30, d = .22) { G.fx.light?.(P, color, power, d); },
      smoke(P, n, r, color = 0x7b8090, o = {}) { const c = S.col(color, .55); for (let i = 0; i < n; i++) { const a = R() * TAU, q = r * Math.sqrt(R()); api.p(P.x + Math.cos(a) * q, .15 + R() * .3 + (P.y || 0), P.z + Math.sin(a) * q, Math.cos(a) * rr(.6, 2.2) * (o.sp ?? 1), rr(.4, 1.5), Math.sin(a) * rr(.6, 2.2) * (o.sp ?? 1), { type: 2, size: rr(.35, .8) * (o.size ?? 1), grow: rr(.7, 1.5), life: rr(.7, 1.5) * (o.life ?? 1), drag: 1.7, color: c, a: (o.a ?? .5) * rr(.5, 1), rv: rr(-.7, .7) }); } },
      col: S.col, G,
    };
    const F = S.F = {}; const def = (n, f) => n.split(' ').forEach(k => F[k] = f);
    const O = o => o.color ?? 0xffa24a;
    def('spark sparks', (P, o) => { const c = S.col(O(o), 2.4); api.burst(P, o.n || 14, o.sp || 7, { type: 1, size: .07, life: .38, g: 14, drag: .6, color: c }, o.dir); api.p(P.x, P.y || 1, P.z, 0, 0, 0, { type: 5, size: .55, life: .12, grow: 3, color: c, a: .9 }); });
    def('hit', (P, o) => { const big = o.big ? 1.6 : 1, w = S.col(0xffffff, 3), c = S.col(o.color ?? 0xffb35c, 2.6), b = S.col(0x58b7ff, 2);
      api.p(P.x, P.y, P.z, 0, 0, 0, { type: 5, size: 1.1 * big, life: .13, grow: 5, color: w }); api.p(P.x, P.y, P.z, 0, 0, 0, { type: 0, size: 1.3 * big, life: .18, grow: 2, color: c, a: .8 });
      api.burst(P, 18 * big, 9 * big, { type: 1, size: .085, life: .42, g: 13, drag: .8, color: c }, o.dir); api.burst(P, 16 * big, 6 * big, { type: 3, size: .055, life: .75, g: 11, drag: .8, color: b, floor: 1 }, o.dir); api.burst(P, 4 * big, 4, { type: 6, size: .17, life: .8, g: 7, drag: .8, color: S.col(0xd8e6ff, 1.2) }, o.dir);
      api.ring({ x: P.x, y: P.y, z: P.z }, 1.5 * big, 0xffffff, .22, .7); api.flash(P, o.color ?? 0xffc080, 26 * big, .16); });
    def('crit', (P, o) => { F.hit(P, { ...o, big: true }, api); api.ring(P, 3.4, 0xffd36a, .4, 1); api.burst(P, 26, 11, { type: 1, size: .1, life: .55, g: 8, drag: .5, color: S.col(0xffd36a, 3) }); });
    def('impact', (P, o) => { const r = o.r || 1.5, n = Math.min(30, 6 + r * 6); api.ring(P, r * 1.25, O(o), .38, .8); api.burst(P, n, 4 + r * 1.2, { type: 1, size: .07, life: .4, g: 14, color: S.col(O(o), 2.2) }); api.smoke(P, Math.min(9, 3 + r * 2), r * .6, 0x8b90a0, { a: .32 }); if (r > 1.3) api.crack(P, r * .8, O(o), 7, .5); });
    def('slam', (P, o) => { const r = Math.min(8, o.r || 2.4), c = O(o), k = Math.min(2, r / 2.4); if (o.shape === 'line') { const len = o.len || 5, s = Math.sin(o.yaw || 0), q = Math.cos(o.yaw || 0), n = Math.ceil(len / 1.7); for (let i = 0; i < n; i++) { const f = (i + .5) / n * len - len / 2, X = { x: P.x + s * f, y: 0, z: P.z + q * f }; api.crack(X, 1.1 + R() * .5, c, 9, .6); api.chunks(X, 4, 5, .11, .5); api.smoke(X, 3, .7, 0x8b90a0, { a: .4 }); api.burst(X, 7, 7, { type: 1, size: .08, life: .45, g: 15, color: S.col(c, 2.3) }); } api.flash(P, c, 34, .22); return; }
      api.ring(P, r * 1.5, c, .5, 1); api.ring(P, r * .9, 0xffffff, .24, .8); api.crack(P, r * 1.05, c, 13, .8); api.chunks(P, Math.min(26, 9 + r * 5), 6 + k * 2.2, .13 + .05 * k, r * .7); api.smoke(P, Math.min(20, 7 + r * 3.4), r * .85, 0x8b90a0, { size: 1.1 * k, a: .5, sp: 1.6 * k }); api.burst(P, 24 + r * 6, 9 + r, { type: 1, size: .1, life: .6, g: 15, color: S.col(c, 2.6) }); api.burst(P, 16, 6, { type: 3, size: .06, life: 1, g: 10, color: S.col(0x6cc4ff, 1.9), floor: 1 }); api.flash(P, c, 46 * k, .28); });
    def('explosion', (P, o) => { const r = Math.min(7, o.r || 2), c = O(o), k = r / 2; api.p(P.x, .8, P.z, 0, 0, 0, { type: 0, size: r * 1.3, life: .2, grow: 6, color: S.col(0xfff0d0, 3) }); api.p(P.x, .8, P.z, 0, 0, 0, { type: 5, size: r * 1.4, life: .16, grow: 7, color: S.col(0xffffff, 3) }); for (let i = 0; i < 10 + r * 4; i++) { const a = R() * TAU, s = rr(1, 4) * k; api.p(P.x + Math.cos(a) * .3, .4 + R() * .8, P.z + Math.sin(a) * .3, Math.cos(a) * s, rr(1, 4.5), Math.sin(a) * s, { type: 0, size: rr(.35, .8) * k, life: rr(.25, .55), grow: 1.4, drag: 2.6, color: S.col(i % 3 ? c : 0xffd890, 2.1), a: .85 }); } api.smoke({ x: P.x, y: .4, z: P.z }, 8 + r * 3, r * .55, 0x3a3f4c, { size: 1.25 * k, a: .62, life: 1.35 }); api.burst(P, 26 + r * 6, 11 + r, { type: 1, size: .09, life: .65, g: 12, drag: .5, color: S.col(c, 3) }); api.ring(P, r * 1.6, c, .42, 1); api.crack(P, r, c, 11, 1); api.chunks(P, 8 + r * 3, 7, .12, r * .5); api.flash({ x: P.x, y: 1.6, z: P.z }, c, 60 * k, .3); });
    def('shock ring', (P, o) => { api.ring(P, (o.r || 3) * 1.1, O(o), o.life || .55, 1); api.ring(P, (o.r || 3) * .7, 0xffffff, .28, .6); });
    def('dust', (P, o) => api.smoke(P, o.n || 6, o.r || .6, o.color ?? 0x9a9aa6, { size: .8, a: .35 }));
    def('smoke', (P, o) => api.smoke(P, o.n || 8, o.r || .8, o.color ?? 0x4a4e5a, { a: .55 }));
    def('debris', (P, o) => { api.chunks(P, o.n || 12, o.sp || 6, o.size || .13, o.r || .8); api.smoke(P, 6, o.r || .8); });
    def('burst', (P, o) => { api.burst(P, o.n || 22, o.sp || 8, { type: 3, size: .07, life: .8, g: 9, color: S.col(O(o), 2.2), floor: 1 }, o.dir); api.ring(P, o.r || 2, O(o), .4, .8); });
    def('pixels', (P, o) => api.burst(P, o.n || 40, o.sp || 6, { type: 3, size: o.size || .07, life: 1.2, g: o.g ?? 6, drag: .5, color: S.col(O(o), 2.2), floor: 1 }, o.dir));
    def('glass', (P, o) => { api.burst(P, o.n || 34, o.sp || 7, { type: 3, size: .05, life: 1.1, g: 12, color: S.col(0xcfe8ff, 1.8), floor: 1 }, o.dir); api.burst(P, 10, 6, { type: 1, size: .06, life: .4, g: 10, color: S.col(0xffffff, 2.4) }); });
    def('paper', (P, o) => api.burst(P, o.n || 12, o.sp || 4, { type: 4, size: .14, life: 2.6, g: 2.2, drag: 1.4, color: S.col(o.color ?? 0xf4f1e6, .95), floor: 1 }, o.dir));
    def('flash', (P, o) => { api.p(P.x, P.y || 1.2, P.z, 0, 0, 0, { type: 5, size: o.r || 1.4, life: .16, grow: 6, color: S.col(o.color ?? 0xffffff, 3) }); api.flash(P, o.color ?? 0xffffff, 40, .2); });
    def('splash tea', (P, o) => { const c = S.col(o.color ?? 0x9a5a24, 1.1); api.burst(P, o.n || 22, 5, { type: 0, size: .09, life: .6, g: 13, color: c, floor: 1 }, o.dir); api.smoke(P, 4, .5, 0xffffff, { a: .22 }); });
    def('progress_block', (P, o) => { const c = S.col(o.color ?? 0x2f7bff, 2); api.burst(P, 10, 5, { type: 3, size: .11, life: .7, g: 10, color: c, floor: 1 }, o.dir); api.ring(P, o.r || 1.2, 0x2f7bff, .3, .8); });
    def('balloon_pop', (P, o) => { api.burst(P, 20, 6, { type: 3, size: .08, life: .6, g: 6, color: S.col(o.color ?? 0xfff0a0, 1.5), floor: 1 }); F.flash(P, { ...o, r: 1.2 }); });
    def('trail', (P, o) => api.p(P.x + rr(-.05, .05), P.y + rr(-.05, .05), P.z + rr(-.05, .05), rr(-.3, .3), rr(-.1, .5), rr(-.3, .3), { type: 0, size: (o.r || .3) * .95, grow: -.5, life: .34, color: S.col(O(o), 1.7), a: .7 }));
    def('heal', (P, o) => { for (let i = 0; i < 16; i++) { const a = R() * TAU; api.p(P.x + Math.cos(a) * .5, R() * 1.4, P.z + Math.sin(a) * .5, 0, rr(.8, 2.2), 0, { type: i % 3 ? 0 : 3, size: rr(.05, .1), life: rr(.5, 1.1), color: S.col(o.color ?? 0x7dffb0, 2.2) }); } });
    def('embers', (P, o) => { for (let i = 0; i < (o.n || 8); i++) api.p(P.x + rr(-1, 1), rr(0, .6), P.z + rr(-1, 1), rr(-.5, .5), rr(.6, 2), rr(-.5, .5), { type: 0, size: .045, life: rr(.8, 1.8), color: S.col(O(o), 2.8) }); });
    const HEAVY = {
      slam: F.slam, stamp: F.slam, explosion: F.explosion, mine: F.explosion, bsod: F.explosion, impact: (P, o) => { const r = o.r || 1.5; api.ring(P, r * 1.25, O(o), .38, .8); if (r > 1.1) api.crack(P, r * .8, O(o), 7, .5); if (r > 1.6) api.chunks(P, 5, 5, .11, r * .5); },
      shock: F.shock, ring: F.ring, debris: F.debris, crit: P => api.ring(P, 3, 0xffd36a, .4, 1), burst: (P, o) => api.ring(P, o.r || 2, O(o), .4, .8),
    };
    S.wrap = () => { // fx.js puts its real spawn in a little later: always stay wrapped around the newest one
      const f = G.fx ||= {}; if (f.spawn === S.sp) return; const inner = f.spawn; Object.assign(f, { crack: api.crack, chunks: api.chunks, ring: api.ring, smokeAt: api.smoke, core: api, def: (n, g) => def(n, g) });
      S.sp = f.spawn = (name, P, o = {}) => { if (!P) return; let r; try { r = inner?.(name, P, o); } catch (e) { console.error('[fx]', name, e); }
        const h = name && (HEAVY[name] || (/slam|crash|smash/.test(name) ? HEAVY.slam : /explo|blast|boom/.test(name) ? HEAVY.explosion : null)); if (h && o.heavy !== false) try { h({ x: P.x, y: P.y || 0, z: P.z }, o || {}, api); } catch (e) { console.error('[fx_core]', name, e); } return r; };
    };
    S.wrap();
    // ---- things nobody has to call
    const on = (n, f) => G.bus?.on(n, d => { try { f(d || {}); } catch (e) { console.error('[fx]', n, e); } });
    on('empDead', d => { const e = d.emp; if (e) { api.ring({ x: e.pos.x, y: .06, z: e.pos.z }, 4.5, 0x63b4ff, .8, 1); api.crack(e.pos, 1.6, 0x63b4ff, 9, .4); } });
    on('break', d => { const p = d.prop, P = d.pos || p?.position || p?.root?.position || (p && p.x != null ? p : null); if (P) { F.debris(P, { n: 10 }); F.spark(P, { n: 10 }); } });
    on('crash', d => d.pos && (F.spark({ ...d.pos, y: .5 }, { n: 16 }), api.smoke(d.pos, 5, .6)));
    on('skid', d => d.pos && api.smoke(d.pos, 4, .5, 0xb8bcc8, { size: .6, a: .35 }));
    on('kick', d => d.pos && api.smoke(d.pos, 1, .4, 0xb8bcc8, { size: .45, a: .22 }));
    if (G.gfx?.prewarm) for (const o of [S.mesh, S.rings, S.cracks, S.deb]) try { G.gfx.prewarm(o); } catch { }
  },
  update(G, dt) {
    const S = this; if (!S.mesh) return; if (!(dt >= 0)) dt = 0; S.wrap();
    if (S.mesh.parent !== G.scene && G.scene) G.scene.add(S.mesh, S.rings, S.cracks, S.deb);
    // particles
    let k = 0; const { x, v, c, d, al, aP, aV, aC } = S; const P = aP.array, V = aV.array, K = aC.array;
    for (let i = 0; i < N; i++) {
      const b = i * 9; if (d[b] <= 0) continue; const a = i * 3; d[b] -= dt; if (d[b] <= 0) continue;
      const dr = Math.max(0, 1 - d[b + 5] * dt); v[a] *= dr; v[a + 1] = v[a + 1] * dr - d[b + 4] * dt; v[a + 2] *= dr; x[a] += v[a] * dt; x[a + 1] += v[a + 1] * dt; x[a + 2] += v[a + 2] * dt;
      if (x[a + 1] < .03 && v[a + 1] < 0) { x[a + 1] = .03; if (S.floor[i]) { v[a + 1] *= -.35; v[a] *= .5; v[a + 2] *= .5; if (Math.abs(v[a + 1]) < .4) { v[a + 1] = 0; d[b + 8] = 0; } } else if (d[b + 6] === 1) v[a + 1] *= -.3; }
      d[b + 2] = Math.max(.001, d[b + 2] + d[b + 3] * dt); d[b + 7] += d[b + 8] * dt; const life = d[b] / d[b + 1], ty = d[b + 6], q = k * 4;
      P[q] = x[a]; P[q + 1] = x[a + 1]; P[q + 2] = x[a + 2]; P[q + 3] = d[b + 2];
      if (ty === 1) { V[q] = v[a]; V[q + 1] = v[a + 1]; V[q + 2] = v[a + 2]; } else { V[q] = d[b + 7]; V[q + 1] = d[b + 7] * 1.7; V[q + 2] = 0; } V[q + 3] = ty + ((i % 97) / 1000);
      const f = ty === 2 ? Math.min(1, (1 - life) * 7) * life : ty === 4 ? Math.min(1, life * 4) : Math.min(1, life * 1.8);
      K[q] = c[a]; K[q + 1] = c[a + 1]; K[q + 2] = c[a + 2]; K[q + 3] = al[i] * f; k++;
    }
    S.g.instanceCount = k; S.mesh.visible = k > 0; if (k) { aP.needsUpdate = aV.needsUpdate = aC.needsUpdate = true; }
    // rings
    let n = 0; for (let i = S.rl.length - 1; i >= 0; i--) { const o = S.rl[i]; o.t += dt; if (o.t >= o.life) { S.rl.splice(i, 1); continue; } if (n < NR) { S.rA.setXYZW(n, o.x, o.y, o.z, o.r); S.rB.setXYZW(n, o.c[0], o.c[1], o.c[2], o.a); S.rD.setXY(n, o.t / o.life, o.s); n++; } }
    S.rg.instanceCount = n; S.rings.visible = n > 0; if (n) S.rA.needsUpdate = S.rB.needsUpdate = S.rD.needsUpdate = true;
    n = 0; for (let i = S.cl.length - 1; i >= 0; i--) { const o = S.cl[i]; o.t += dt; if (o.t >= o.life) { S.cl.splice(i, 1); continue; } S.cA.setXYZW(n, o.x, 0, o.z, o.r); S.cB.setXYZW(n, o.c[0], o.c[1], o.c[2], Math.min(1, (o.life - o.t) / 2) * Math.min(1, o.t * 30 + .3)); S.cD.setXYZW(n, Math.pow(Math.max(0, 1 - o.t / 2.2), 2), o.s, o.y, o.b); n++; }
    S.cg.instanceCount = n; S.cracks.visible = n > 0; if (n) S.cA.needsUpdate = S.cB.needsUpdate = S.cD.needsUpdate = true;
    // debris
    const M = S.M ||= new THREE.Matrix4(), Q = S.Q ||= new THREE.Quaternion(), Z = S.Z ||= new THREE.Vector3(); n = 0;
    for (let i = S.dl.length - 1; i >= 0; i--) { const o = S.dl[i]; o.t += dt; if (o.t >= o.life) { S.dl.splice(i, 1); continue; } o.v.y -= 17 * dt; o.p.addScaledVector(o.v, dt); const h = o.s * .5; if (o.p.y < h) { o.p.y = h; o.v.y = o.v.y < -1.2 ? -o.v.y * .33 : 0; o.v.x *= .6; o.v.z *= .6; o.w.multiplyScalar(.5); } o.q.x += o.w.x * dt; o.q.y += o.w.y * dt; o.q.z += o.w.z * dt; const f = Math.min(1, (o.life - o.t) * 2.5) * o.s; Q.setFromEuler(o.q); Z.set(f, f * o.sy, f); M.compose(o.p, Q, Z); S.deb.setMatrixAt(n++, M); }
    S.deb.count = n; S.deb.visible = n > 0; if (n) S.deb.instanceMatrix.needsUpdate = true;
  },
};
