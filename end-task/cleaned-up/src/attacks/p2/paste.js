// PASTE (s49). Ctrl+V. Everything you do is on the clipboard: this puts the LAST attack you really used into the room again,
// as see-through copies of yourself that stand on the other sides of the employee and do exactly that, one after the other, the last one late.
//   HOLD = the copies hang. PRESS AGAIN while they appear = one more copy (up to 5), but every copy costs you time afterwards ("Not enough memory").
// So its danger is whatever YOU did before it: paste a sweep, a swarm, a slam. The recording is made by hook() below: no attack has to do anything for it.
import * as THREE from 'three';
const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const SIDES = [Math.PI / 2, -Math.PI / 2, Math.PI, Math.PI * .25, -Math.PI * .25];
const FIRST = { id: 'none', name: 'A BLANK PAGE', bx: 0, bz: -7, yaw: 0, tx: 0, tz: 0, ev: [{ t: 0, m: 'strike', x: 0, z: -7, yaw: 0, o: { shape: 'line', len: 13, w: 2.4, delay: .7, dmg: 26 } }] };

export function hook(G) {
  if (G.clipboard) return; const C = G.clipboard = { last: null, cur: null };
  G.bus.on('attack', d => {
    const A = d && d.A, a = d && d.atk; if (!A || !a || a.internal || a.id === 'paste' || a.btn === 'ult' || a.btn === 'ultimate' || a.phase !== 2 || !G.boss) return;
    const b = G.boss, e = G.emp, r = { id: a.id, name: a.name, bx: b.pos.x, bz: b.pos.z, yaw: b.yaw, tx: e ? e.pos.x : b.pos.x + Math.sin(b.yaw) * 6, tz: e ? e.pos.z : b.pos.z + Math.cos(b.yaw) * 6, ev: [] }, t0 = G.t;
    for (const m of ['strike', 'wave', 'shoot']) { const f = A[m]; A[m] = o => { const t = G.t - t0; if (o && o.dmg !== 0 && r.ev.length < 40 && t < 5) { r.ev.push({ t: t - (A._held || 0), m, o: { ...o }, x: b.pos.x, z: b.pos.z, yaw: b.yaw }); C.last = r; } return f(o); }; }
  });
}

let L = null;
function look(G) {
  if (L) { if (L.root.parent !== G.scene) G.scene.add(L.root); return L; }
  const root = new THREE.Group(); root.name = 'paste'; root.visible = false; const N = 5, U = { uT: { value: 0 } }, P = [];
  const arc = (cy, cx, r, a0, a1) => { for (let i = 0; i <= 10; i++) { const a = a0 + (a1 - a0) * i / 10; P.push(new THREE.Vector3(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0)); } };
  P.push(new THREE.Vector3(-.5, 1.5, 0)); arc(3.9, 0, .5, Math.PI, 0); arc(.75, -.13, .63, 0, -Math.PI); arc(4.4, .04, .8, Math.PI, 0); P.push(new THREE.Vector3(.84, 1.3, 0));
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P, false, 'centripetal'), 130, .13, 9), f = new THREE.PlaneGeometry(3.1, 6), o = { transparent: true, depthWrite: false, toneMapped: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: U };
  const vs = 'attribute float aA; varying float a; varying vec2 u; varying vec3 n; varying vec3 e; varying float y; void main(){a=aA;u=uv;y=position.y;vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);n=normalize((modelViewMatrix*instanceMatrix*vec4(normal,0.)).xyz);e=-p.xyz;gl_Position=projectionMatrix*p;}';
  const clip = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ ...o, vertexShader: vs, fragmentShader: 'varying float a; varying vec3 n; varying vec3 e; varying float y; uniform float uT; void main(){float f=clamp(1.-abs(dot(normalize(n),normalize(e))),0.,1.); float l=.72+.28*step(.5,fract(y*7.-uT*3.)); gl_FragColor=vec4((vec3(.16,.42,1.)*.7+vec3(.8,.95,1.)*f*f*1.7)*l*a,1.);}' }), N);
  const frame = new THREE.InstancedMesh(f, new THREE.ShaderMaterial({ ...o, vertexShader: vs, fragmentShader: 'varying float a; varying vec2 u; uniform float uT; void main(){vec2 p=(u-.5)*vec2(3.1,6.), h=vec2(1.55,3.)-.14, q=abs(p)-h; float d=abs(max(q.x,q.y)); float s=q.x>q.y?p.y:p.x; float ants=step(.45,fract(s*2.2-uT*1.6)); float ln=(1.-smoothstep(.02,.045,d))*ants; vec2 k=min(abs(abs(p)-h),abs(abs(p)-h*vec2(1.,0.))); float hd=step(max(abs(abs(p.x)-h.x),min(abs(abs(p.y)-h.y),abs(p.y))),.1)+step(max(abs(p.x),abs(abs(p.y)-h.y)),.1); gl_FragColor=vec4((vec3(.75,.9,1.)*(ln*1.3+min(hd,1.)*1.5)+vec3(.05,.16,.5)*step(max(q.x,q.y),0.)*.35)*a,1.);}' }), N);
  for (const m of [clip, frame]) { m.frustumCulled = false; m.renderOrder = 7; m.geometry.setAttribute('aA', new THREE.InstancedBufferAttribute(new Float32Array(N), 1)); root.add(m); }
  G.scene.add(root); const d = new THREE.Object3D();
  L = { root, U, set(i, x, z, yaw, pitch, y, s, a) { d.position.set(x, y, z); d.rotation.set(pitch, yaw, 0, 'YXZ'); d.scale.set(s, s, s); d.updateMatrix(); clip.setMatrixAt(i, d.matrix); d.position.y = y + 2.75; d.rotation.set(0, yaw, 0); d.updateMatrix(); frame.setMatrixAt(i, d.matrix); clip.geometry.attributes.aA.array[i] = a; frame.geometry.attributes.aA.array[i] = a * (1 - Math.min(1, Math.abs(pitch) * 1.6)); for (const m of [clip, frame]) { m.instanceMatrix.needsUpdate = true; m.geometry.attributes.aA.needsUpdate = true; } },
    clear() { for (let i = 0; i < N; i++) this.set(i, 0, 0, 0, 0, -50, .001, 0); } };
  L.clear(); return L;
}

export default {
  id: 'paste', name: 'PASTE', phase: 2, btn: 'light', dir: 's', cd: 9, move: .35,
  desc: 'Ctrl+V. See-through copies of you repeat the LAST attack you used, from the other sides, one after another. Press again: one more copy, longer recovery.',
  tip: 'ROLLED AWAY and OUT OF STAMINA: they know how to dodge you. They do not know how to dodge you from behind. Use something big first.',
  when(G) { hook(G); return true; },
  warm(G) { hook(G); if (!G.headless) look(G); }, prewarm(G) { return G.headless || typeof document === 'undefined' ? null : look(G).root; },
  *run(G, b, A) {
    hook(G); const rec = G.clipboard.last || FIRST, vis = !G.headless && typeof document !== 'undefined' ? look(G) : null;
    A.pose('crown', .3); A.track(2); A.say(rec === FIRST ? 'Copy that.' : 'As per my last attack.'); A.sfx('os-click'); A.sfx('clip-rise', { vol: .5 });
    yield* A.windup(.5);
    let n = 3; const wants = () => { const q = b.queue; if (q && q.btn === 'light' && n < 5) { b.queue = null; n++; A.sfx('os-pop', { rate: 1 + n * .06 }); if (n === 5) A.say('And paste. And paste. And paste.'); } };
    const st = { hits: 0, live: true }; A.pose('spread', .2); A.shake(.25, .2); A.say('And paste.');
    A.fork(function* () {
      const G0 = []; let t = 0, done = false; if (vis) { vis.clear(); vis.root.visible = true; }
      try {
        while (!done && t < 11) {
          const dt = (yield) || G.dt || 1 / 60; t += dt; if (vis) vis.U.uT.value += dt; done = true;
          for (let i = 0; i < n; i++) {
            const at = i * .62 + (i === n - 1 ? .4 : 0); if (t < at) { done = false; continue; }
            let g = G0[i]; if (!g) {
              const T = A.predict(.15), th = SIDES[i], c = Math.cos(th), s = Math.sin(th), map = (x, z) => { const dx = x - rec.tx, dz = z - rec.tz; return { x: T.x + dx * c + dz * s, z: T.z - dx * s + dz * c }; };
              const h = map(rec.bx, rec.bz); g = G0[i] = { t0: t, k: 0, map, th, x: clamp(h.x, -(G.arena.hx - .8), G.arena.hx - .8), z: clamp(h.z, -(G.arena.hz - .8), G.arena.hz - .8), hit: [], yaw: 0, end: 1.2 }; g.yaw = Math.atan2(T.x - g.x, T.z - g.z);
              g.ev = rec.ev.filter(e => e.t < 3.4).slice(0, 12); const e0 = g.ev.length ? g.ev[0].t : 0; g.off = Math.max(0, e0 - .12); A.sfx('paste-pop', { pos: g, rate: 1 - i * .05 });
            }
            const u = t - g.t0;
            while (g.k < g.ev.length && u >= g.ev[g.k].t - g.off) {
              const e = g.ev[g.k++], o = { ...e.o }, w = o.at || { x: e.x, z: e.z }; for (const k of ['onHit', 'onImpact', 'onEnd', 'onStep', 'onWall', 'follow', 'safe', 'ahead', 'why', 'mark', 'group', 'landing']) delete o[k];
              let q = w; if (e.o.ahead) { const y = e.o.yaw ?? e.yaw; q = { x: w.x + Math.sin(y) * e.o.ahead, z: w.z + Math.cos(y) * e.o.ahead }; }
              o.dmg = Math.max(3, Math.round(Math.min(18, (e.o.dmg || 10) * .55) * (st.hits > 1 ? .3 : 1))); o.color = 0x9fd0ff; o.group = 'paste' + i; o.gap = .6; o.onHit = () => { st.hits++; };
              if (e.m === 'strike') { o.at = g.map(q.x, q.z); o.yaw = (e.o.yaw ?? e.yaw) + g.th; o.delay = Math.max(.5, o.delay || 0); o.breaks = false; A.strike(o); g.hit.push(u + o.delay); g.end = Math.max(g.end, u + o.delay + .5); }
              else if (e.m === 'wave') { o.at = g.map(q.x, q.z); o.maxR = Math.min(o.maxR || 9, 9); o.delay = Math.max(.35, o.delay || 0); A.wave(o); g.hit.push(u + o.delay); g.end = Math.max(g.end, u + o.delay + .7); }
              else { if (typeof o.mesh !== 'function') delete o.mesh; if (o.from) { const p = g.map(o.from.x, o.from.z); o.from = { x: p.x, y: o.from.y ?? 1.4, z: p.z }; } else o.from = { x: g.x, y: 1.6, z: g.z }; if (o.to) { const p = g.map(o.to.x, o.to.z); o.to = { x: p.x, y: o.to.y, z: p.z }; } if (o.vel) { const c = Math.cos(g.th), s = Math.sin(g.th); o.vel = { x: o.vel.x * c + o.vel.z * s, y: o.vel.y || 0, z: -o.vel.x * s + o.vel.z * c }; } if (o.blast) o.blast = { r: o.blast.r, dmg: o.dmg, breaks: false, fx: o.blast.fx }; A.shoot(o); g.hit.push(u + .15); g.end = Math.max(g.end, u + 1); }
            }
            if (g.k < g.ev.length || u < g.end) done = false;
            if (vis) { let p = -.12; for (const h of g.hit) { const d = h - u; if (d > 0 && d < .34) p = -.35 * Math.min(1, (.34 - d) / .16) + (d < .12 ? 1.9 * (1 - d / .12) : 0); else if (d <= 0 && d > -.42) p = 1.5 * (1 + d / .42) ** .6; } const inn = clamp(u / .22, 0, 1), out = clamp((g.end - u) / .3, 0, 1); vis.set(i, g.x, g.z, g.yaw, p, (1 - inn) * -1.2, .75 + .25 * (1 - (1 - inn) ** 3), inn * out * (u < .12 ? 2.2 : 1)); }
          }
        }
      } finally { st.live = false; if (vis) { vis.root.visible = false; vis.clear(); } }
    });
    for (let t = 0; t < .7;) { const dt = (yield) || 1 / 60; t += dt; wants(); }
    A.recover(); A.pose('slump', .4); if (n > 3) A.say('Not enough memory. Please close some employees.'); A.sfx(n > 3 ? 'os-error' : 'os-tick');
    yield .75 + (n - 3) * .55;
  },
};
