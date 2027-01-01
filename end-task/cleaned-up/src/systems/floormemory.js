// THE FLOOR REMEMBERS (s72). One picture of the whole floor that is never wiped during a run: tracks of the chair's five wheels,
// shoe prints, burns, plaster dust, spilled coffee, and a brass plaque where somebody was let go. All of it is read by the floor's own shader (no extra pass).
//   G.floormem.dust(x,z,r,k) .scorch(x,z,r,k) .coffee(x,z,r) .line(x0,z0,x1,z1,w,k) .plaque(emp) .clear()
import * as THREE from 'three';
const HX = 19, HZ = 14, W = 2048, H = 1508, MAX = 160;
const T = { wheel: 0, shoe: 1, scorch: 2, dust: 3, coffee: 4, slide: 5, wetshoe: 6 };
const EPITAPH = ['LEFT TO PURSUE OTHER FLOORS', 'ACHIEVED INBOX ZERO', 'WILL BE MISSED IN THE BUDGET', 'PLEASE RETURN THE LAPTOP', 'AVAILABLE IMMEDIATELY', 'REPLIED ALL, ONE LAST TIME', 'DID NOT CIRCLE BACK', 'LAST SEEN 17:59', 'OUT OF OFFICE', 'MET EXPECTATIONS', 'BADGE NO LONGER WORKS', 'THANK YOU FOR YOUR SERVICE LEVEL', 'POSITION FILLED WITH FLOOR', 'A VALUED LINE ITEM', 'PER MY LAST BREATH', 'THIS MEETING COULD HAVE BEEN AN EMAIL', 'PENSION PENDING'];
const vs = `attribute vec4 iA,iB;uniform vec2 uH;varying vec2 vP;varying vec4 vB;varying float vT;void main(){float c=cos(iA.z),s=sin(iA.z);vec2 p=position.xy*iB.xy;vec2 w=iA.xy+vec2(s,c)*p.x+vec2(c,-s)*p.y;vP=position.xy;vB=iB;vT=iA.w;gl_Position=vec4(w/uH,0.,1.);}`;
const fs = `precision highp float;varying vec2 vP;varying vec4 vB;varying float vT;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1)),f.x),f.y);}
void main(){vec4 o=vec4(0.);vec2 m=vP*vB.xy;float r=length(vP),a=atan(vP.y,vP.x),s=vB.w*17.;
 if(vT<.5){o.r=smoothstep(1.,.3,abs(vP.y))*(.35+.9*n(m*vec2(7.,50.)+s))*vB.z;}
 else if(vT<1.5||vT>5.5){float so=1.-smoothstep(.75,1.,length((vP-vec2(.28,0.))/vec2(.7,.92))),he=1.-smoothstep(.75,1.,length((vP-vec2(-.70,0.))/vec2(.3,.74)));float k=max(so,he)*(.45+.55*step(0.,sin(vP.x*24.)))*vB.z;if(vT>5.5)o.a=k;else o.g=k;}
 else if(vT<2.5){float e=r+.34*(n(vec2(a*2.5+9.,s))-.5)+.3*(n(vP*5.+s)-.5);o.b=smoothstep(.92,.1,e)*(.55+.6*n(vP*16.+s))*vB.z;o.g=smoothstep(.2,.0,abs(e-.84))*.4*vB.z*n(vP*22.);}
 else if(vT<3.5){float ray=n(vec2(a*7.,s))*n(vec2(a*19.,s+3.));float e=r+.25*(n(vP*4.+s)-.5);o.g=smoothstep(1.,.35,e)*smoothstep(.0,.45,r)*(.25+1.7*ray)*(.5+.7*n(vP*26.+s))*vB.z;}
 else if(vT<4.5){float d=smoothstep(.50,.44,r+.24*(n(vP*3.2+s)-.5));for(int i=0;i<9;i++){float fi=float(i);float an=h(vec2(fi,s))*6.283,di=.45+.5*h(vec2(s,fi+3.));vec2 q=vP-vec2(cos(an),sin(an))*di;float rr=.02+.075*h(vec2(fi+7.,s));d=max(d,smoothstep(rr,rr*.7,length(q)));}o.a=d*vB.z;}
 else{o.r=smoothstep(1.,.1,abs(vP.y))*smoothstep(1.,.55,abs(vP.x))*(.15+.85*n(m*vec2(2.5,34.)+s))*vB.z;}
 gl_FragColor=o;}`;
const FLOOR = `
 { vec4 fm=texture2D(uFMem,vW.xz/(2.*uFMemH)+.5); float rb=1.-exp(-fm.r*2.6), ds=1.-exp(-fm.g*2.0), sc=clamp(fm.b,0.,1.), cf=smoothstep(.12,.5,fm.a);
   float lum=dot(diffuseColor.rgb,vec3(.3,.6,.1)); vec3 rubC=mix(vec3(.066,.067,.074),vec3(.012),smoothstep(.03,.09,lum));
   diffuseColor.rgb=mix(diffuseColor.rgb,rubC,rb*.72); roughnessFactor=mix(roughnessFactor,.72,rb*.85);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.235,.215,.19),ds*.42); roughnessFactor=mix(roughnessFactor,.95,ds*.8); 
   diffuseColor.rgb*=1.-.93*sc; roughnessFactor=mix(roughnessFactor,.9,sc);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.022,.007),cf*.88); roughnessFactor=mix(roughnessFactor,.045,cf); fShine*=(1.-.75*rb)*(1.-.7*ds)*(1.-.85*sc); fShine=mix(fShine,1.25,cf); fMetal*=1.-max(sc,cf)*.8; }`;

function drawPlaque(g, x, y, w, h, p, old) {
  const k = h / 192, R = (a, b, c, d, r) => { g.beginPath(); g.roundRect(x + a, y + b, c, d, r); };
  const gr = g.createLinearGradient(x, y, x + w, y + h); (old ? ['#6d5126', '#8a6a35', '#5a431f'] : ['#c9953f', '#f0c878', '#b07c2c']).forEach((c, i) => gr.addColorStop(i / 2, c));
  g.fillStyle = gr; R(2 * k, 2 * k, w - 4 * k, h - 4 * k, 16 * k); g.fill();
  g.globalAlpha = .1; for (let i = 0; i < 90; i++) { g.fillStyle = i % 2 ? '#fff' : '#3a2408'; g.fillRect(x + 4 * k, y + (i * 2.1 + 3) * k, w - 8 * k, k); } g.globalAlpha = 1;
  const ink = old ? '#1c1205' : '#2b1a06'; g.strokeStyle = ink; g.lineWidth = 3 * k; R(12 * k, 12 * k, w - 24 * k, h - 24 * k, 9 * k); g.stroke();
  for (const [a, b] of [[24, 24], [w / k - 24, 24], [24, 168], [w / k - 24, 168]]) { g.fillStyle = ink; g.beginPath(); g.arc(x + a * k, y + b * k, 6 * k, 0, 7); g.fill(); g.strokeStyle = '#d9b06a'; g.lineWidth = 2 * k; g.beginPath(); g.moveTo(x + (a - 4) * k, y + (b - 2) * k); g.lineTo(x + (a + 4) * k, y + (b + 2) * k); g.stroke(); }
  g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
  const line = (s, yy, px, f = '600') => { let z = px * k; do { g.font = `${f} ${z}px Cinzel, Georgia, "Times New Roman", serif`; z *= .94; } while (g.measureText(s).width > w - 74 * k && z > 6 * k); g.fillText(s, x + w / 2, y + yy * k); };
  line(p.n.toUpperCase(), 58, 46, '700'); line(p.t.toUpperCase(), 102, 25); line(p.e, 143, 23, 'italic 600');
}

export default {
  id: 'floormemory', order: 61,
  init(G) {
    const R = G.renderer, fl = G.room?.office?.floor; if (!R || !fl?.mat || typeof document === 'undefined') return;
    const S = this.S = {}, rt = S.rt = new THREE.WebGLRenderTarget(W, H, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, colorSpace: THREE.NoColorSpace });
    rt.texture.anisotropy = 8;
    // the floor's own material reads it
    const m = fl.mat, old = m.onBeforeCompile, oldKey = m.customProgramCacheKey?.bind(m);
    m.onBeforeCompile = function (s, r) { old?.call(this, s, r); s.uniforms.uFMem = { value: rt.texture }; s.uniforms.uFMemH = { value: new THREE.Vector2(HX, HZ) };
      const a = s.fragmentShader; s.fragmentShader = a.replace(/float metalnessFactor\s*=\s*fMetal/, x => FLOOR + '\n ' + x).replace('#include <common>', '#include <common>\nuniform sampler2D uFMem;uniform vec2 uFMemH;');
      if (a.length + 90 > s.fragmentShader.length) console.warn('[floormemory] the floor shader has changed, marks are off'); };
    m.customProgramCacheKey = () => 'floormem' + (oldKey ? String(oldKey()).length : ''); m.needsUpdate = true;
    // stamps
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const A = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), B = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); A.setUsage(THREE.DynamicDrawUsage); B.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', A); g.setAttribute('iB', B); g.instanceCount = 0;
    const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: { uH: { value: new THREE.Vector2(HX, HZ) } }, depthTest: false, depthWrite: false, side: THREE.DoubleSide, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor }));
    mesh.frustumCulled = false; const sc = new THREE.Scene(), cam = new THREE.Camera(); sc.add(mesh);
    let n = 0; const put = (type, x, z, yaw, hl, hw, k) => { if (n >= MAX) return; A.setXYZW(n, x, z, yaw, type); B.setXYZW(n, hl, hw, k, Math.random()); n++; };
    const cc = new THREE.Color();
    const target = f => { const o = R.getRenderTarget(), ac = R.autoClear; R.autoClear = false; R.setRenderTarget(rt); f(); R.setRenderTarget(o); R.autoClear = ac; };
    S.flush = () => { if (!n) return; g.instanceCount = n; A.needsUpdate = B.needsUpdate = true; n = 0; target(() => R.render(sc, cam)); };
    const api = G.floormem = { texture: rt.texture,
      clear() { R.getClearColor(cc); const a = R.getClearAlpha(); R.setClearColor(0, 0); target(() => R.clear(true, false, false)); R.setClearColor(cc, a); n = 0; },
      dust: (x, z, r = 2, k = .5) => put(T.dust, x, z, Math.random() * 6.28, r, r, k), scorch: (x, z, r = 1.5, k = .7) => put(T.scorch, x, z, Math.random() * 6.28, r, r, k),
      coffee: (x, z, r = .5) => { put(T.coffee, x, z, Math.random() * 6.28, r, r, 1); S.pools.push([x, z, r * .5]); if (S.pools.length > 12) S.pools.shift(); },
      line: (x0, z0, x1, z1, w = .3, k = .4) => put(T.slide, (x0 + x1) / 2, (z0 + z1) / 2, Math.atan2(x1 - x0, z1 - z0), Math.hypot(x1 - x0, z1 - z0) / 2, w / 2, k),
      plaque: e => S.plaque(e) };
    S.pools = []; S.wheel = Array.from({ length: 5 }, () => ({ x: 0, z: 0, on: false })); S.foot = { x: 0, z: 0, s: 1, wet: 0 }; S.put = put;
    // ───── plaques
    const PW = 1.36, PH = .51, group = S.group = new THREE.Group(); group.name = 'plaques'; (G.room.office.group || G.scene).add(group); S.fresh = []; S.now = [];
    const matOf = (cv, old) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const b = new THREE.CanvasTexture(cv); b.anisotropy = 8; return new THREE.MeshStandardMaterial({ map: t, bumpMap: b, bumpScale: 3, metalness: old ? .75 : .9, roughness: old ? .55 : .34, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); };
    const spot = (x, z) => { x = Math.max(-16, Math.min(16, x)); z = Math.max(-11.6, Math.min(11.6, z)); for (let i = 0; i < 14; i++) { const o = [...S.now, ...(S.old || [])].find(p => Math.hypot(p.x - x, p.z - z) < 1.25); if (!o) break; const a = Math.atan2(x - o.x, z - o.z) + .6; x = Math.max(-16, Math.min(16, o.x + Math.sin(a) * 1.35)); z = Math.max(-11.6, Math.min(11.6, o.z + Math.cos(a) * 1.35)); } return [x, z]; };
    S.plaque = e => { const d = e.def || e, p = e.pos || e; if (!p || !Number.isFinite(p.x)) return; const [x, z] = spot(p.x, p.z), y = d.years; let ep = d.epitaph; if (!ep) { S.ep = S.ep ?? Math.random() * EPITAPH.length | 0; ep = EPITAPH[S.ep++ % EPITAPH.length]; }
      const rec = { n: String(d.name || 'Employee'), t: (d.title || 'STAFF') + (y != null ? ' · ' + (y < 1 ? Math.max(1, Math.round(y * 52)) + ' WEEKS' : Math.round(y) + (Math.round(y) === 1 ? ' YEAR' : ' YEARS')) : ''), e: ep, x: +x.toFixed(2), z: +z.toFixed(2), r: +(e.plaqueYaw ?? (G.camYaw ?? G.boss?.yaw ?? 0)).toFixed(2) };
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 192; drawPlaque(cv.getContext('2d'), 0, 0, 512, 192, rec, false);
      const o = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH).rotateX(-Math.PI / 2), matOf(cv)); o.rotation.y = rec.r + Math.PI; o.position.set(x, .7, z); o.scale.setScalar(.001); o.receiveShadow = true; group.add(o); G.gfx?.prewarm?.(o); S.now.push(rec); S.fresh.push({ o, t: -1.5 });
      const F = G.save?.flags; if (F) { (F.plaques ||= []).push(rec); if (F.plaques.length > 10) F.plaques.splice(0, F.plaques.length - 10); } };
    S.history = () => { S.oldMesh?.removeFromParent(); S.oldMesh?.geometry.dispose(); S.oldMesh?.material.map.dispose(); S.oldMesh?.material.bumpMap.dispose(); S.oldMesh = null; S.now = []; for (const c of [...group.children]) { c.removeFromParent(); c.geometry.dispose(); c.material.map?.dispose(); c.material.bumpMap?.dispose(); c.material.dispose(); } S.fresh = [];
      const L = S.old = (G.save?.flags?.plaques || []).filter(p => p && Number.isFinite(p.x)).slice(-10).map(p => ({ ...p })); if (!L.length) return;
      const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 960; const c = cv.getContext('2d'), P = [], U = [], N = [], I = [];
      L.forEach((p, i) => { const cx = i % 2 * 512, cy = (i / 2 | 0) * 192; drawPlaque(c, cx, cy, 512, 192, p, true); const a = p.r + Math.PI, co = Math.cos(a), si = Math.sin(a), b = i * 4; for (const [u, v] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) { const lx = u * PW / 2, lz = v * PH / 2; P.push(p.x + lx * co + lz * si, .004, p.z - lx * si + lz * co); N.push(0, 1, 0); U.push((cx + (u + 1) * 256) / 1024, 1 - (cy + (v + 1) * 96) / 960); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); });
      const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.setIndex(I); S.oldMesh = new THREE.Mesh(q, matOf(cv, true)); S.oldMesh.receiveShadow = true; group.add(S.oldMesh); };
    // ───── what leaves a mark
    const on = (e, f) => G.bus.on(e, d => { try { f(d || {}); } catch (x) { if (!S.err) console.warn('[floormemory] ' + e, x); S.err = 1; } }), p1 = () => (G.boss?.phase ?? 1) === 1;
    on('runStart', () => { api.clear(); S.pools.length = 0; S.history(); });
    on('impact', ({ x, z, r, dmg = 0, breaks, th = {} }) => { if (!p1() || !Number.isFinite(x) || dmg < 10) return; r = Math.min(5, r || 1.2);
      if (th.shape === 'line' && th.len) { const y = th.yaw || 0, x0 = th.x ?? x, z0 = th.z ?? z; api.line(x0, z0, x0 + Math.sin(y) * th.len, z0 + Math.cos(y) * th.len, (th.w || 1) * .8, .35); return; }
      api.dust(x, z, r * 1.25, Math.min(.6, dmg / 60)); if (breaks || dmg >= 34) api.scorch(x, z, r * .7, .55); });
    on('crash', ({ pos, speed = 4 }) => pos && p1() && api.dust(pos.x, pos.z, 1.4, Math.min(.7, speed / 10)));
    on('heal', ({ emp }) => { S.drink = emp; S.drinkT = .7; });
    on('healed', () => { S.drink = null; });
    on('hit', ({ emp }) => { if (emp?.pos && p1()) { if (S.drink === emp && S.drinkT < .7) { api.coffee(emp.pos.x, emp.pos.z, 1.5); S.drink = null; } } });
    on('empDead', ({ emp }) => { if (emp && !G.practice?.on) S.plaque(emp); });
    on('bossDead', () => { const b = G.boss; if (b && !G.practice?.on) S.plaque({ name: 'Will Portcullis', title: 'Chief Executive', epitaph: 'STEPPED DOWN. ON THIS SPOT.', years: 40, pos: b.pos, plaqueYaw: (b.yaw || 0) + Math.PI }); });
    // drawn once while loading (nofreeze.js): the first track of the first fight and the first plaque stood still for a second each
    G.warmup?.film?.(() => { put(0, 900, 900, 0, .001, .001, 0); S.flush(); });
    G.warmup?.kit?.(() => { const cv = document.createElement('canvas'); cv.width = 16; cv.height = 8; const o = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH).rotateX(-Math.PI / 2), matOf(cv)); o.receiveShadow = true; return o; });
    api.clear(); S.history(); S.ready = true;
  },
  update(G, dt) {
    const S = this.S; if (!S?.ready) return; const b = G.boss, e = G.emp;
    for (let i = S.fresh.length - 1; i >= 0; i--) { const f = S.fresh[i]; f.t += dt; if (f.t < 0) continue; const k = Math.min(1, f.t / .32); f.o.scale.setScalar(.3 + .7 * Math.min(1, k * 1.6)); f.o.position.y = .004 + .9 * (1 - k * k); if (k >= 1) { G.sfx?.('clang', { pos: f.o.position, vol: .55, rate: .62 }); G.sfx?.('stamp', { pos: f.o.position, vol: .6 }); G.fx?.spawn?.('spark', f.o.position, { n: 10 }); G.floormem.dust(f.o.position.x, f.o.position.z, 1.1, .5); S.fresh.splice(i, 1); } }
    if (!(dt > 0)) return;
    if (b && b.pos && (b.phase ?? 1) === 1 && b.state !== 'dead') {
      const rad = .40 * (b.rig?.scale || 1.75), up = (b.pos.y || 0) + (b.seatH > .5 ? 0 : 0) > .12, skid = b.skid || 0, base = b.baseYaw || 0;
      for (let i = 0; i < 5; i++) { const a = i / 5 * 6.2832 + base, x = b.pos.x + Math.cos(a) * rad, z = b.pos.z + Math.sin(a) * rad, w = S.wheel[i], d = Math.hypot(x - w.x, z - w.z);
        if (!w.on || d > 2.5 || up) { w.x = x; w.z = z; w.on = !up; continue; } if (d < .14) continue;
        S.put(0, (x + w.x) / 2, (z + w.z) / 2, Math.atan2(x - w.x, z - w.z), d / 2 + .012, skid > .2 ? .062 : .034, .13 + .6 * skid); w.x = x; w.z = z; }
    } else for (const w of S.wheel) w.on = false;
    if (e && e.pos && (b?.phase ?? 1) === 1) {
      const f = S.foot, dx = e.pos.x - f.x, dz = e.pos.z - f.z, d = Math.hypot(dx, dz);
      if (e !== S.who || d > 3) { S.who = e; f.x = e.pos.x; f.z = e.pos.z; f.wet = 0; }
      else if (e.state === 'roll' ? d > .5 : d > .82) { const y = Math.atan2(dx, dz); if (e.state === 'roll') S.put(5, (e.pos.x + f.x) / 2, (e.pos.z + f.z) / 2, y, d / 2 + .1, .3, .22); else { for (const p of S.pools) if (Math.hypot(p[0] - e.pos.x, p[1] - e.pos.z) < p[2]) f.wet = 9; const s = f.s *= -1; S.put(f.wet > 0 ? 6 : 1, e.pos.x + Math.cos(y) * .12 * s, e.pos.z - Math.sin(y) * .12 * s, y, .17, .06, f.wet > 0 ? Math.min(1, f.wet / 7) : .2); if (f.wet > 0) f.wet--; } f.x = e.pos.x; f.z = e.pos.z; }
      if (S.drink === e && (S.drinkT -= dt) < 0) { G.floormem.coffee(e.pos.x + (Math.random() - .5) * .5, e.pos.z + (Math.random() - .5) * .5, .42); S.drink = null; }
    }
    S.flush();
  }
};
