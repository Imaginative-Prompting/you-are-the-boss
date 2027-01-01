// IDLE TIMEOUT  (s44)  phase 2. "You seem to be idle." The oldest screensaver there is: white dots in the dark. Then they stretch.
// Three jumps to warp: every other lane, then the lanes between them (for whoever rolled into the gap), a breath, then all of them meet in ONE point: where you'll be.
// HOLD = the stars hang. How a good one beats it: stand still in the gap of the first, step (don't roll) into the gap of the second, roll the third late.
import * as THREE from 'three';
const headless = typeof document === 'undefined', MAX = 48, GAP = 3.3;
let V = null;
function view() {
  if (V || headless) return V;
  const root = new THREE.Group(), U = { uT: { value: 0 }, uYaw: { value: 0 }, uC: { value: new THREE.Vector2() }, uWarp: { value: 0 }, uA: { value: 0 }, uPh: { value: 0 } };
  const iA = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), iB = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); iA.setUsage(THREE.DynamicDrawUsage); iB.setUsage(THREE.DynamicDrawUsage);
  const inst = g => { const o = new THREE.InstancedBufferGeometry(); o.index = g.index; o.setAttribute('position', g.attributes.position); o.setAttribute('iA', iA); o.setAttribute('iB', iB); o.instanceCount = MAX; return o; };
  const HEAD = `uniform float uT; attribute vec4 iA,iB; varying vec2 vU; varying vec4 vB; varying float vL;`;
  // the lane on the floor: thin rails, dashes that already run the way the star will fly, white-hot when it does
  const lane = new THREE.Mesh(inst(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    vertexShader: `${HEAD} void main(){ float k=position.z+.5; vec2 d=vec2(sin(iA.z),cos(iA.z)), r=vec2(d.y,-d.x); vec2 p=iA.xy+d*iA.w*k+r*position.x*iB.x; vU=vec2(position.x*2.,k); vB=iB; vL=iA.w; float on=step(iB.y,uT)*step(uT,iB.z+.4)*step(.01,iA.w); gl_Position=on<.5?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p.x,.07,p.y,1.); }`,
    fragmentShader: `uniform float uT; varying vec2 vU; varying vec4 vB; varying float vL; void main(){ float k=clamp((uT-vB.y)/max(.01,vB.z-vB.y),0.,1.), a=uT-vB.z; float e=abs(vU.x); float rail=smoothstep(.86,.93,e); float dash=step(.55,fract(vU.y*vL*.5-uT*5.))*smoothstep(.34,.2,e); float fill=smoothstep(1.,.2,e)*k*k*.35;
      vec3 c=mix(vec3(.35,.75,1.4),vec3(2.2,.2,.5),smoothstep(.55,1.,k)); float al=(rail*.9+dash*.5+fill)*min(1.,k*4.);
      if(a>0.){ float f=exp(-a*11.); c=vec3(1.7,2.0,2.6); al=f*smoothstep(1.,.0,e)*1.2; } gl_FragColor=vec4(c*al,al); }` }));
  // the star: a dot that hangs at the far end, then the whole lane at once
  const star = new THREE.Mesh(inst(new THREE.OctahedronGeometry(.5, 0).toNonIndexed()), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `${HEAD} void main(){ float a=uT-iB.z, k=clamp((uT-iB.y)/max(.01,iB.z-iB.y),0.,1.); vec2 d=vec2(sin(iA.z),cos(iA.z)), r=vec2(d.y,-d.x); float head=a<0.?.02:min(1.,.02+a/.07), tail=a<.09?0.:min(1.,(a-.09)/.2); float s=(.25+.5*k)*(a<0.?1.+.35*sin(uT*30.+iB.w*20.):max(0.,1.-a*3.4));
      float len=max(s,(head-tail)*iA.w), mid=(head+tail)*.5*iA.w; vec2 p=iA.xy+d*(mid+position.z*len)+r*position.x*s; vU=vec2(position.x,position.z); vB=iB; vL=a; float on=step(iB.y,uT)*step(uT,iB.z+.32)*step(.01,iA.w); gl_Position=on<.5?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p.x,1.15+position.y*s,p.y,1.); }`,
    fragmentShader: `varying float vL; varying vec2 vU; void main(){ gl_FragColor=vec4(mix(vec3(1.2,1.6,2.4),vec3(2.4),step(0.,vL)),1.); }` }));
  // the thousand others, around the fight, never through it
  const sg = new THREE.InstancedBufferGeometry(), b0 = new THREE.BoxGeometry(1, 1, 1); sg.index = b0.index; sg.setAttribute('position', b0.attributes.position); { const n = 900, s = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) s[i] = Math.random(); sg.setAttribute('aS', new THREE.InstancedBufferAttribute(s, 4)); sg.instanceCount = n; }
  const sky = new THREE.Mesh(sg, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uPh,uYaw,uWarp,uA; uniform vec2 uC; attribute vec4 aS; varying float vA; void main(){ float an=aS.x*6.2832, R=6.5+26.*aS.y; vec3 o=vec3(cos(an)*R,2.+abs(sin(an))*R*.8,0.); float L=90.; float z=mod(aS.z*L+uPh*(9.+aS.w*8.),L)-L*.55; float s=.035+.07*aS.w; vec3 p=position*vec3(s,s,s+uWarp*(4.+9.*aS.w)); p+=o; p.z+=z;
      vec2 d=vec2(-sin(uYaw),-cos(uYaw)), r=vec2(d.y,-d.x); vec2 w=uC+d*p.z+r*p.x; vA=uA*smoothstep(-L*.55,-L*.3,z)*smoothstep(L*.45,L*.2,z); gl_Position=projectionMatrix*viewMatrix*vec4(w.x,p.y,w.y,1.); }`,
    fragmentShader: `varying float vA; void main(){ gl_FragColor=vec4(vec3(1.3,1.6,2.1)*vA,vA); }` }));
  for (const m of [lane, star, sky]) { m.frustumCulled = false; m.renderOrder = 5; root.add(m); }
  return V = { root, U, iA, iB, i: 0 };
}
const SAY = ['You seem to be idle.', 'You seem idle. Let me start something.', 'Are you still there?'];
let n = 0;
export default {
  id: 'starfield', name: 'IDLE TIMEOUT', phase: 2, btn: 'light', dir: 's', cd: 12, move: .3,
  desc: 'The screensaver starts. White dots in the dark, then they stretch.',
  tip: 'HOLD = the stars hang. First every other lane, then the lanes between, then all of them meet where they will be. Best against people who roll too early.',
  prewarm(G) { if (G.headless) return null;
    import('../../ui/icons.js').then(m => { if (m.ICONS && !m.ICONS.starfield) m.ICONS.starfield = p => { p(1, 2, 30, 24, '#000'); p(2, 3, 28, 22, '#c3c3c3'); p(4, 5, 24, 18, '#000'); for (const [x, y, w, h] of [[15, 13, 2, 2], [10, 10, 2, 1], [6, 8, 4, 1], [20, 11, 2, 1], [22, 9, 4, 1], [19, 16, 1, 2], [21, 19, 2, 2], [11, 16, 1, 1], [8, 19, 2, 2], [14, 7, 1, 2], [25, 14, 2, 1], [6, 14, 1, 1], [17, 20, 1, 1]]) p(x, y, w, h, '#fff'); p(12, 26, 8, 2, '#808080'); p(8, 28, 16, 2, '#000'); }; }).catch(() => {});
    return view()?.root || null; },
  *run(G, b, A) {
    const v = view(), U = v && v.U, T = () => (U ? U.uT.value : 0), H = G.arena; let warp = 0, want = .05, on = 1, fr = null;
    const yaw = A.angleTo(), say = SAY[n++ % SAY.length];
    if (v) { v.iA.array.fill(0); v.iA.needsUpdate = true; v.i = 0; U.uYaw.value = yaw; U.uC.value.set(b.pos.x, b.pos.z); U.uA.value = 0; U.uWarp.value = 0; A.add(v.root); }
    // the stars run on their own clock until everything has flown
    let over = 0; if (v) A.fork(function* () { for (;;) { const dt = (yield) || G.dt; if (!v.root.parent) return; U.uT.value += dt; warp += (want - warp) * Math.min(1, dt * 9); U.uWarp.value = warp; U.uPh.value += dt * (1 + warp * 5); U.uA.value += ((on ? 1 : 0) - U.uA.value) * Math.min(1, dt * 5); if (!on && (over += dt) > 1.2) return; } });
    // a lane through (x,z) along `y`: from wall to wall
    const line = (x, z, y, delay, dmg, grp, w = 1.75) => {
      const dx = Math.sin(y), dz = Math.cos(y), lim = (o, d, h) => Math.abs(d) < 1e-4 ? [-99, 99] : [(-h - o) / d, (h - o) / d].sort((p, q) => p - q);
      const a = lim(x, dx, H.hx + .5), c = lim(z, dz, H.hz + .5), t0 = Math.max(a[0], c[0]), t1 = Math.min(a[1], c[1]); if (t1 - t0 < 2) return;
      const sx = x + dx * t0, sz = z + dz * t0, len = t1 - t0;
      A.strike({ shape: 'line', at: { x: sx, z: sz }, yaw: y, len, w, delay, dmg, kb: 5, dur: .06, mark: false, fx: false, sfx: null, breaks: true, group: grp, gap: .3, why: grp });
      if (v) { const i = v.i++ % MAX; v.iA.setXYZW(i, sx, sz, y, len); v.iB.setXYZW(i, w, T(), T() + delay, Math.random()); v.iA.needsUpdate = v.iB.needsUpdate = true; }
    };
    A.pose('spread', .45); A.say(say); A.sfx('star-warp', { vol: .9 }); A.track(2.6); fr = G.cam?.frame?.({ dist: 3, height: 1.6, fov: 7 }, 3, { in: .5, out: .6 });
    yield* A.windup(.65, { max: 1.2, onHold: k => { want = .05 + k * .25; } });
    A.track(0);
    const aim = A.angleTo(), e = A.target || G.emp, p = (e && e.pos) || A.fwd(7), px = p.x, pz = p.z, rx = Math.cos(aim), rz = -Math.sin(aim), back = aim + Math.PI;   // they fly at the camera: out of the depth, from behind them
    if (v) U.uYaw.value = aim;
    const fan = (off, delay, dmg, grp) => { for (let i = -5; i <= 5; i++) { const o = (i + off) * GAP; line(px + rx * o, pz + rz * o, back, delay, dmg, grp); } };
    const boom = (k = .45) => { warp = 1.5; want = .15; A.shake(k, .25); G.cam?.punch?.(-4); A.sfx('clip-whip', { vol: .9, rate: 1.25 }); };
    // 1: every other lane   2: the lanes between   3: a breath, then all of them in one point. Never more than half of the floor at a time
    fan(0, .36, 15, 'WARP'); A.pose('crown', .3); yield* A.wait(.36); boom();
    fan(.5, .44, 15, 'THE GAP'); yield* A.wait(.44); boom();
    A.pose('coil', .25); yield* A.wait(.16);
    const q = A.predict(.3), a0 = A.rand(0, Math.PI); for (let i = 0; i < 7; i++) line(q.x, q.z, a0 + i * Math.PI / 7 + (i & 1 ? Math.PI : 0), .58, 24, 'ONE POINT', 1.6);
    want = .02; yield* A.wait(.5); A.pose('burst', .12); yield* A.wait(.08);
    boom(.8); G.hitstop(.06); G.flash?.(0xbfe6ff, .2); A.fx('slam', { x: q.x, y: 0, z: q.z }, { r: 3.5, color: 0xbfe6ff }); on = 0;
    yield* A.wait(.12); A.recover(); A.pose('slump', .4); yield* A.wait(.85);
  },
};
