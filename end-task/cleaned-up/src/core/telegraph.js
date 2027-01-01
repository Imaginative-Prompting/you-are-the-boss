// telegraph.js: every danger area on the floor, drawn like a selection box of an old desktop: marching ants + dithered fill
// that closes in until the blow lands. One instanced draw call for all of them.
import * as THREE from 'three';
const MAX = 420, TYPE = { circle: 0, zone: 0, body: 0, ring: 1, arc: 2, grab: 2, line: 3, rect: 3, wave: 1 };
export function createTelegraphs(G) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1]), 3)); g.setIndex([0, 2, 1, 0, 3, 2]);
  const mk = n => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; };
  const aA = mk(4), aB = mk(4), aC = mk(4), aD = mk(4);           // A: x z yaw type | B: sx sz p0 p1 | C: rgb alpha | D: progress flash seed kind
  g.setAttribute('aA', aA); g.setAttribute('aB', aB); g.setAttribute('aC', aC); g.setAttribute('aD', aD); g.instanceCount = 0;
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    uniforms: { uT: { value: 0 } },
    vertexShader: `attribute vec4 aA,aB,aC,aD; varying vec2 vP; varying vec4 vB,vC,vD; varying float vType;
      void main(){ vec2 h=aB.xy+.35; vec2 p=position.xz*h; vP=p; vB=aB; vC=aC; vD=aD; vType=aA.w;
        float s=sin(aA.z), c=cos(aA.z); vec2 w=vec2(p.x*c+p.y*s, -p.x*s+p.y*c)+aA.xy;
        gl_Position=projectionMatrix*viewMatrix*vec4(w.x,.035,w.y,1.); }`,
    fragmentShader: `precision highp float; varying vec2 vP; varying vec4 vB,vC,vD; varying float vType; uniform float uT;
      void main(){ float d=length(vP), sd, k, s; float R=vB.x;
        if(vType<.5){ sd=d-R; k=d/R; s=atan(vP.x,vP.y)*R; }
        else if(vType<1.5){ float r0=vB.z; sd=abs(d-(R+r0)*.5)-(R-r0)*.5; k=(d-r0)/max(.01,R-r0); s=atan(vP.x,vP.y)*R; }
        else if(vType<2.5){ float a=atan(vP.x,vP.y), ha=vB.w*.5, e=abs(a)-ha; float side=e>1.57?d:sin(e)*d; if(e<0.) side=-sin(min(-e,1.57))*d; sd=max(max(d-R, vB.z-d), side); k=d/R; s=(abs(d-R)<abs(side))?a*R:d; }
        else { vec2 q=abs(vP)-vB.xy; sd=max(q.x,q.y); k=(vP.y+vB.y)/(2.*vB.y); s=q.x>q.y?vP.y:vP.x; if(vD.w>2.5) k=1.-min(1.,-sd/min(vB.x,vB.y)); }
        float prog=vD.x, fl=vD.y; float px=max(fwidth(sd),.004);
        float inside=1.-smoothstep(-px,px,sd); 
        float line=1.-smoothstep(.045,.045+px*1.5,abs(sd+.045));
        float ants=step(.42,fract(s*1.35-uT*2.2)); 
        float glow=exp(-max(0.,abs(sd)-.02)*5.)*.35;
        vec2 cell=floor(vP/.085); float dith=step(.5,fract((cell.x+cell.y)*.5));
        float front=smoothstep(prog-.012,prog+.004,k); float swept=1.-front; float lead=exp(-abs(k-prog)*24.)*step(.001,prog);
        float urgent=smoothstep(.72,1.,prog);
        vec3 col=vC.rgb; float a=0.; vec3 o=vec3(0.);
        float fill=inside*(.10+swept*(.20+.22*urgent)*mix(.45,1.,dith)+lead*.55);
        float edge=line*mix(.35,1.,ants)+glow*(.6+urgent*.8);
        o=col*(fill*1.15+edge*(1.7+urgent*1.6)); a=clamp(fill*1.1+edge*.75,0.,.85);
        // the blow falls: a white pop. A big area pops in its own colour and thinner inside (else half the screen goes blind at every swing), its rim as white as ever
        float ext=vType<.5?vB.x:vType<1.5?vB.x-vB.z:vType<2.5?vB.x:max(vB.x,vB.y), pop=mix(clamp(pow(2.5/max(ext,.01),1.7),.12,1.),1.,exp(-abs(sd)*5.));
        o=mix(o,mix(col*1.3,col*.6+.9,pop)*inside*2.6*pop+col*glow*4.,fl); a=mix(a,inside*.8*pop,fl);
        float f=vC.a; if(o.r+o.g+o.b<.004) discard; gl_FragColor=vec4(o*f,a*f); }`,
  });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 5; mesh.name = 'telegraphs';
  const items = []; let T = 0; const col = new THREE.Color();
  const DEF = { strike: 0xff5a1f, unblockable: 0xff2bd6, grab: 0xff2bd6, wave: 0xff8a2a, zone: 0xff7a30 };
  const api = {
    mesh,
    add(th, color, o = {}) {
      if (!mesh.parent) G.scene.add(mesh);
      if (items.length >= MAX) items.shift();
      const hc = G.save?.settings?.cbTelegraph; // Settings: high-contrast warnings: yellow, and light blue for what you grab
      col.set(hc ? (th.kind === 'grab' || th.kind === 'unblockable' ? 0x39d0ff : 0xfff23a) : color ?? DEF[th.kind] ?? 0xff5a1f); const it = { th, r: col.r, g: col.g, b: col.b, fire: -1, fade: 1, age: 0, zone: !!o.zone, alpha: (o.alpha ?? 1) * (hc ? 1.15 : 1), seed: Math.random() }; items.push(it); return it;
    },
    fire(it, silent) { it.fire = silent ? 9 : 0; }, remove(it) { it.fire = 9; }, clear() { items.length = 0; g.instanceCount = 0; },
    update(dt) {
      T += dt; m.uniforms.uT.value = T; const t = G.t || 0; let n = 0;
      for (let i = items.length - 1; i >= 0; i--) { const it = items[i]; it.age += dt; if (it.fire >= 0) { it.fire += dt; if (it.fire > .26 || it.fire >= 9) { items.splice(i, 1); } } }
      for (const it of items) {
        if (n >= MAX) break; const th = it.th, ty = TYPE[th.shape] ?? 0; let x = th.x, z = th.z, sx = th.r, sz = th.r, p0 = th.r0 || 0, p1 = th.angle || 0;
        if (th.shape === 'line') { sx = th.w / 2; sz = th.len / 2; x += Math.sin(th.yaw) * sz; z += Math.cos(th.yaw) * sz; } else if (th.shape === 'rect') { sx = th.w / 2; sz = th.len / 2; }
        else if (th.shape === 'wave') { sx = sz = th.r + th.width / 2; p0 = Math.max(0, th.r - th.width / 2); }
        let prog = it.zone || th.shape === 'wave' ? .5 : th.delay > 0 ? 1 - Math.max(0, th.hitAt - t) / th.delay : 1; const fl = it.fire >= 0 ? Math.max(0, 1 - it.fire / .26) : 0;
        let al = it.alpha * Math.min(1, it.age / .07); if (it.fire >= 0) al *= fl; else if (th.fired && !it.zone && th.shape !== 'wave') al *= .9; if (it.zone) al *= .6 * Math.min(1, Math.max(0, (th.until - t) / .4));
        aA.setXYZW(n, x, z, th.yaw || 0, ty); aB.setXYZW(n, sx, sz, p0, p1); aC.setXYZW(n, it.r, it.g, it.b, al); aD.setXYZW(n, prog, fl, it.seed, th.shape === 'rect' ? 3 : ty); n++;
      }
      g.instanceCount = n; mesh.visible = n > 0; if (n) { aA.needsUpdate = aB.needsUpdate = aC.needsUpdate = aD.needsUpdate = true; }
    },
  };
  return api;
}
