// DIAL-UP (s50): he coils up on a rotary dial seven metres wide and calls. Every digit leaves as a ring of screaming modem noise.
//   TAP   he dials by himself: 5 - 1 - ...... 0. Two beats everybody can count to, and then one nobody can. Hold: the 0 waits for you.
//   HOLD  YOU dial. The longer you hold, the higher the digit: 1 is small, close and quick, 0 is the whole room. Let go and it rings.
//         Press again right after for the next digit, up to five. A number that ends in 0 gets the operator, and the operator CALLS BACK:
//         the ring returns from the walls, just when they have come in to punish you. Some numbers know somebody.
//   JOB   OUT OF STAMINA (a roll per ring, and the last one waits) and, when you dialed it yourself, GREEDY (the call back).
//   WAY OUT  roll THROUGH the rings, towards him. Leave the small ones behind (> 9 m). Or hit him hard while he dials: somebody picked up
//         the phone, NO CARRIER.
import * as THREE from 'three';

const NB = 144, NR = 7, TAU = Math.PI * 2, RET = .30, WALL = 15.5;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k;
const eBack = k => 1 + 2.4 * Math.pow(k - 1, 3) + 1.4 * Math.pow(k - 1, 2), eOut = k => 1 - Math.pow(1 - k, 3);
const phi = d => (60 + (d - 1) * 26.7) * Math.PI / 180, wound = d => (80 + (d - 1) * 26.7) * Math.PI / 180;   // d: 1..10, 10 is the 0
const CY = [.55, 1.5, 2.5], RED = [2.7, .28, .72];
// what a digit is worth
const digit = d => { const k = (d - 1) / 9; return { d, k, speed: lerp(14, 13.5, k), width: lerp(.75, 1.4, k), maxR: d === 1 ? 9 : lerp(10, 27, k), dmg: Math.round(lerp(9, 21, k)), h: lerp(.75, 3.3, k * k * .6 + k * .4), kb: lerp(3, 8, k) }; };
const NUMBERS = {
  '911': ['HR IS ON THE LINE', 'HR? Yes. All of it. Now.', 3], '404': ['EMPLOYEE NOT FOUND', 'Employee not found.', 2], '411': ['INFORMATION', 'Information? You are fired.', 1],
  '123': ['PASSWORD ACCEPTED', 'That is also my password.', 2], '555': ['NOBODY HOME', 'It just rings and rings.', 2], '101': ['BINARY', 'Now you are speaking my language.', 2],
};

// ------------------------------------------------------------------------------------------------ built once, kept for ever
let V = null;
function view(G) {
  if (G.headless || typeof document === 'undefined') return null;
  if (V === null) try { V = build(G); } catch (e) { V = false; console.error('dialup view', e); }
  return V || null;
}
function build(G) {
  const root = new THREE.Group(); root.name = 'dialup'; root.visible = false; const V = { root };
  // --- the rings: one draw call for all of them. A round oscilloscope made of LED blocks.
  const g = new THREE.InstancedBufferGeometry(), bx = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0); g.index = bx.index; g.setAttribute('position', bx.attributes.position); g.setAttribute('normal', bx.attributes.normal);
  const ai = new Float32Array(NB * NR * 2); for (let r = 0; r < NR; r++) for (let i = 0; i < NB; i++) { ai[(r * NB + i) * 2] = i / NB; ai[(r * NB + i) * 2 + 1] = r; } g.setAttribute('aI', new THREE.InstancedBufferAttribute(ai, 2)); g.instanceCount = NB * NR;
  const v4 = n => Array.from({ length: n }, () => new THREE.Vector4()), v3 = n => Array.from({ length: n }, () => new THREE.Vector3());
  const U = V.U = { uRing: { value: v4(NR) }, uCen: { value: v4(NR) }, uCol: { value: v3(NR) }, uT: { value: 0 }, uCam: { value: new THREE.Vector2() } };
  const bars = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: `uniform vec4 uRing[${NR}]; uniform vec4 uCen[${NR}]; uniform vec3 uCol[${NR}]; uniform float uT; uniform vec2 uCam; attribute vec2 aI;
      varying float vY; varying float vH; varying vec3 vC; varying vec3 vN;
      float hs(float n){ return fract(sin(n*127.1)*43758.5453); }
      void main(){ int i=int(aI.y+.5); vec4 q=uRing[i]; float a=aI.x*6.2831853, b=floor(aI.x*${NB}.+.5);
        float n=abs(sin(a*7.+uT*29.+q.z)*sin(a*12.-uT*21.+q.z*2.)), m=hs(b+floor(uT*22.)*17.+q.z*31.);
        vec2 dir=vec2(sin(a),cos(a)), c=uCen[i].xy+dir*q.x;
        float h=q.y*(.34+.48*n+.40*m*m)*q.w; h*=smoothstep(3.,9.,distance(c,uCam))*step(abs(c.x),18.4)*step(abs(c.y),14.); h=ceil(h/.17)*.17*step(.01,q.w);
        float w=min(.46,6.2831853*q.x/${NB}.*.74); vec3 p=vec3(position.x*w,position.y*h,position.z*.30);
        vec3 P=vec3(c.x+p.x*dir.y+p.z*dir.x,p.y+.015,c.y-p.x*dir.x+p.z*dir.y);
        vY=p.y; vH=h; vC=uCol[i]; vN=normal; gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); if(h<.01) gl_Position=vec4(2.,2.,2.,1.); }`,
    fragmentShader: `varying float vY; varying float vH; varying vec3 vC; varying vec3 vN;
      void main(){ float s=fract(vY/.17+.001), on=max(step(.15,s)*step(s,.97),step(.5,vN.y)), top=step(vH-.18,vY), k=vY/max(vH,.2);
        vec3 c=vC*(.30+.85*k*k)*(.62+.38*abs(vN.z)+.5*max(vN.y,0.)); c=mix(vC*.07,c,on); c+=top*on*(vC*.55+vec3(.75)); gl_FragColor=vec4(c,1.); }`,
  })); bars.frustumCulled = false; bars.renderOrder = 2; root.add(bars);
  // --- their light on the floor
  const flo = new THREE.Mesh(new THREE.PlaneGeometry(46, 36).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    vertexShader: `varying vec2 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `varying vec2 vW; uniform vec4 uRing[${NR}]; uniform vec4 uCen[${NR}]; uniform vec3 uCol[${NR}]; uniform float uT;
      void main(){ vec3 s=vec3(0.); for(int i=0;i<${NR};i++){ vec4 q=uRing[i]; if(q.w<.01) continue; float dir=uCen[i].z, w=uCen[i].w, d=(distance(vW,uCen[i].xy)-q.x)*dir;
          float edge=1.-smoothstep(.02,.11,abs(d-w*.5)), band=step(abs(d),w*.5), tail=exp(min(d,0.)*1.05)*step(d,w*.5), ln=.55+.45*step(.5,fract(d*3.2));
          s+=uCol[i]*q.w*(edge*1.1+band*.34+tail*.30*ln); }
        s*=step(abs(vW.x),18.4)*step(abs(vW.y),14.); gl_FragColor=vec4(s,1.); }`,
  })); flo.position.y = .03; flo.frustumCulled = false; flo.renderOrder = 1; root.add(flo);
  // --- the dial
  const dial = V.dial = new THREE.Group(); root.add(dial);
  const flat = geo => geo.rotateX(-Math.PI / 2).rotateY(Math.PI);
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'), S = 1024 / 7.6; x.fillStyle = '#04091c'; x.fillRect(0, 0, 1024, 1024); x.translate(512, 512);
  x.strokeStyle = '#3d7bff'; x.lineWidth = 7; for (const r of [3.62, 3.46]) { x.beginPath(); x.arc(0, 0, r * S, 0, TAU); x.stroke(); } x.lineWidth = 4; for (let i = 0; i < 120; i++) { const a = i / 120 * TAU, l = i % 10 ? .06 : .14; x.beginPath(); x.moveTo(Math.cos(a) * 3.44 * S, Math.sin(a) * 3.44 * S); x.lineTo(Math.cos(a) * (3.44 - l) * S, Math.sin(a) * (3.44 - l) * S); x.stroke(); }
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; const ABC = ['', 'ABC', 'DEF', 'GHI', 'JKL', 'MNO', 'PRS', 'TUV', 'WXY', 'FIRED'];
  for (let d = 1; d <= 10; d++) { const px = Math.cos(phi(d)) * 2.55 * S, py = -Math.sin(phi(d)) * 2.55 * S; x.fillStyle = d === 10 ? '#ff2d55' : '#fff'; x.font = "700 74px 'VT323','Courier New',monospace"; x.fillText(String(d % 10), px, py + (ABC[d - 1] ? 10 : 2)); if (ABC[d - 1]) { x.font = '700 21px Arial'; x.fillText(ABC[d - 1], px, py - 33); } }
  x.fillStyle = '#e9e2cb'; x.beginPath(); x.arc(0, 0, 1.42 * S, 0, TAU); x.fill(); x.fillStyle = '#10142a'; x.font = '700 40px Arial'; x.fillText('PLEASE HOLD', 0, 118); x.font = '22px Arial'; x.fillText('your call is not important to us', 0, 150);
  const T = new THREE.CanvasTexture(c); T.colorSpace = THREE.SRGBColorSpace; T.anisotropy = 8;
  const plate = new THREE.Mesh(flat(new THREE.CircleGeometry(3.8, 72)), new THREE.MeshStandardMaterial({ map: T, emissiveMap: T, emissive: 0xffffff, emissiveIntensity: .85, roughness: .3, metalness: .1 })); plate.position.y = .045; plate.receiveShadow = true; dial.add(plate);
  const sh = new THREE.Shape().absarc(0, 0, 3.3, 0, TAU, false), hole = (px, py, r) => { const p = new THREE.Path(); p.absarc(px, py, r, 0, TAU, true); sh.holes.push(p); }; hole(0, 0, 1.5); for (let d = 1; d <= 10; d++) hole(Math.cos(phi(d)) * 2.55, Math.sin(phi(d)) * 2.55, .47);
  const disc = V.disc = new THREE.Group(); dial.add(disc);
  const dm = new THREE.Mesh(flat(new THREE.ExtrudeGeometry(sh, { depth: .09, bevelEnabled: true, bevelSize: .045, bevelThickness: .045, bevelSegments: 3, curveSegments: 28 })), new THREE.MeshStandardMaterial({ color: 0xc9d6f2, metalness: .92, roughness: .16, envMapIntensity: 1.4, emissive: 0x0a2cc0, emissiveIntensity: .22 })); dm.position.y = .13; dm.castShadow = dm.receiveShadow = true; disc.add(dm);
  const lit = V.lit = new THREE.Mesh(new THREE.TorusGeometry(.5, .06, 10, 36).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff })); lit.position.y = .29; disc.add(lit);
  const sa = -20 * Math.PI / 180, at = (r, y) => new THREE.Vector3(-Math.cos(sa) * r, y, Math.sin(sa) * r);
  const stop = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([at(3.75, .02), at(3.72, .42), at(3.45, .56), at(2.85, .5), at(2.35, .4)]), 28, .1, 12), new THREE.MeshStandardMaterial({ color: 0xe8eefc, metalness: 1, roughness: .08, envMapIntensity: 1.6 })); stop.castShadow = true; dial.add(stop);
  // --- what the modem says, on the far rim of the dial, leaning towards the camera
  const tc = document.createElement('canvas'); tc.width = 1024; tc.height = 128; const tx = tc.getContext('2d'), tt = new THREE.CanvasTexture(tc); tt.colorSpace = THREE.SRGBColorSpace; tt.anisotropy = 8;
  const tm = V.text = new THREE.Mesh(flat(new THREE.PlaneGeometry(7.6, .95)), new THREE.MeshBasicMaterial({ map: tt, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })); tm.position.set(0, .34, 4.5); tm.rotation.x = -.62; tm.scale.setScalar(.74); tm.renderOrder = 6; dial.add(tm);
  let was = ''; V.write = (s, red) => { const k = s + (red ? '!' : ''); if (k === was) return; was = k; tx.clearRect(0, 0, 1024, 128); tx.font = "700 108px 'VT323','Courier New',monospace"; tx.textAlign = 'center'; tx.textBaseline = 'middle'; tx.lineWidth = 14; tx.strokeStyle = 'rgba(0,6,40,.85)'; tx.strokeText(s, 512, 66, 1000); tx.fillStyle = red ? '#ff4d74' : '#eaf6ff'; tx.fillText(s, 512, 66, 1000); tt.needsUpdate = true; };
  V.write('ATDT');
  V.slots = Array.from({ length: NR }, () => ({ on: 0, live: false, r: 1, fn: null }));
  G.scene.add(root); return V;
}

export default {
  id: 'dialup', name: 'DIAL-UP', phase: 2, btn: 'light', dir: 'b', cd: 3.5, hold: false,
  desc: 'Tap: he dials 5-1 ... 0, a ring for every digit (hold: the 0 waits). Hold from the start: YOU dial, longer = bigger, press again for the next digit. A 0 at the end calls back.',
  tip: 'A roll per ring: this empties their stamina. Then wait with the 0 until they have none left.',
  prewarm(G) { const v = view(G); return v ? v.root : null; },
  *run(G, b, A) {
    const v = view(G), at = { x: b.pos.x, z: b.pos.z }, yaw = b.yaw, D = { num: '', turn: 0, up: 0, open: true, dropped: false, busy: false };
    const hurt = d => { if (D.busy && (d?.dmg || 0) >= 17) D.dropped = true; }; G.bus.on('bossHurt', hurt);
    const say = (s, red) => v && v.write(s, red), dash = () => 'ATDT ' + D.num.split('').join('-');
    const slot = o => { if (!v) return null; const s = v.slots.find(q => !q.live) || v.slots[0], i = v.slots.indexOf(s); Object.assign(s, { live: true, on: 0, t: 0, end: false, th: null, fn: null, x: at.x, z: at.z, dir: 1, h: 1, w: 1, col: CY, seed: Math.random() * 9, r: 1.4 }, o); s.i = i; return s; };
    // everything you see lives on when the attack is over: rings are still under way
    if (v) A.fork(function* () {
      const my = v.my = {}; try {
        for (;;) {
          const dt = Math.min((yield) || 1 / 60, .05); if (v.my !== my) return; v.root.visible = true; v.U.uT.value += dt; v.U.uCam.value.set(G.camera.position.x, G.camera.position.z);
          D.up = clamp(D.up + (D.open ? dt / .22 : -dt / .3), 0, 1); v.dial.visible = D.up > .01; v.dial.position.set(at.x, (1 - eOut(D.up)) * -.35, at.z); v.dial.rotation.y = yaw; v.dial.scale.setScalar(Math.max(.01, eBack(D.up))); v.disc.rotation.y = -D.turn;
          let any = false;
          for (const s of v.slots) {
            const q = v.U.uRing.value[s.i ?? v.slots.indexOf(s)]; if (!s.live) { q.w = 0; continue; } any = true; s.t += dt;
            if (s.fn) { const r = s.fn(s.t); if (r == null) s.end = true; else if (r < 0) { q.w = 0; continue; } else s.r = r; } else if (s.th) { s.r = s.th.r; if (s.th.gone || s.th.dead) s.end = true; if (s.th.startAt > G.t) { s.on = 0; q.w = 0; continue; } }
            s.on = clamp(s.on + (s.end ? -dt / .22 : dt / .07), 0, 1); if (s.end && s.on <= 0) { s.live = false; q.w = 0; continue; }
            q.set(s.r, s.h, s.seed, s.on); v.U.uCen.value[s.i].set(s.x, s.z, s.dir, s.w); v.U.uCol.value[s.i].set(...s.col);
          }
          if (!any && !D.open && D.up <= 0) return;
        }
      } finally { if (v.my === my) { v.root.visible = false; for (const s of v.slots) s.live = false; } }
    });
    const lit = d => { if (!v) return; v.lit.visible = d > 0; v.lit.position.x = -Math.cos(phi(d || 1)) * 2.55; v.lit.position.z = Math.sin(phi(d || 1)) * 2.55; v.lit.material.color.setRGB(...(d > 9 ? RED : [1.1, 2, 2.8])); };
    let n = 0;
    // a digit is on its way as soon as the dial moves: they can see it, and so can you
    const ring = (o, delay) => { const th = A.wave({ at, r0: 1.4, speed: o.speed, width: o.width, maxR: o.maxR, dmg: o.dmg, kb: o.kb, delay, mark: !v, color: o.d > 9 ? 0xff2d55 : 0xbfe6ff, why: o.d > 9 ? 'OUT OF STAMINA' : 'ROLLED AWAY' }); const s = slot({ th, h: o.h, w: o.width, col: o.d > 9 ? RED : CY }); return { th, s }; };
    const shape = (w, o) => { Object.assign(w.th, { speed: o.speed, width: o.width, maxR: o.maxR, dmg: o.dmg, kb: o.kb }); if (w.s) Object.assign(w.s, { h: o.h, w: o.width, col: o.d > 9 ? RED : CY }); };
    const leave = o => { n++; A.pose('spring', o.d > 5 ? .16 : .1); A.shake(.12 + o.k * .45, .18 + o.k * .2); A.sfx(o.d > 9 ? 'dialup-connect' : 'dialup-ring' + clamp(n, 1, 4), { vol: 1, rate: o.d > 9 ? 1 : 1.06 - o.k * .2 }); A.fx('shock', { x: at.x, y: .1, z: at.z }, { r: 2 + o.k * 3, color: o.d > 9 ? 0xff2d55 : 0x7fc8ff }); };
    // wind to d in `w` s (or as long as `held` says), let it whirr back in RET, and it rings
    const dial = function* (o, w, held, max) {
      D.busy = true; A.winding = true; A.pose('coil', Math.max(.12, w * .8)); A.sfx('dialup-dial', { rate: 1.15 - o.k * .3, vol: .8 }); lit(o.d); const r = D.cur = ring(o, w + RET), t0 = A.t, full = wound(o.d); let told = false;
      while (A.t - t0 < w || (held && held() && A.t - t0 < w + max)) {
        const t = A.t - t0, k = clamp(t / w, 0, 1); D.turn = full * (1 - Math.pow(1 - k, 2)) + (t > w ? Math.sin(t * 55) * .02 : 0);
        if (t > w) { if (!told) { told = true; b.rig?.hold?.(true); G.bus.emit('hold', { id: 'dialup', atk: A.def }); A.sfx('dialup-shake', { vol: .8 }); say(dash() + '-' + '.'.repeat(1 + ((t * 4) | 0) % 6), true); } r.th.startAt = G.t + RET; if (v) v.lit.visible = ((t * 14) | 0) % 2 === 0; }
        if (D.dropped) { r.th.cancel(); if (r.s) r.s.end = true; return false; } yield;
      }
      if (told) { b.rig?.hold?.(false); G.bus.emit('release', { id: 'dialup', held: A.t - t0 - w, atk: A.def }); } r.th.startAt = G.t + RET; if (v) v.lit.visible = true;
      yield* back(o, full); return true;
    };
    const back = function* (o, from) { const t0 = A.t; D.num += o.d % 10; say(dash(), o.d > 9); while (A.t - t0 < RET) { D.turn = from * (1 - (A.t - t0) / RET); yield; } D.turn = 0; D.cur = null; A.winding = false; A.wound = true; leave(o); D.busy = false; };
    // the operator calls back: the ring comes home from the walls
    const callback = (times, dmg = 9) => { for (let i = 0; i < times; i++) { const d0 = 1.06 + i * .66, T = .95, R1 = WALL, R0 = 1.6; const m = 11; for (let j = 0; j <= m; j++) { const k = j / m, r = lerp(R1, R0, k); A.strike({ shape: 'ring', at, r: r + .75, r0: Math.max(0, r - .75), delay: d0 + k * T, dur: .06, dmg, kb: 4, mark: false, fx: false, group: 'cb' + i, gap: 3, why: 'GREEDY', color: 0xff2d55 }); }
      slot({ dir: -1, h: 2, w: 1.5, col: RED, fn: t => t < d0 ? -1 : t > d0 + T ? null : lerp(R1, R0, (t - d0) / T) }); } A.sfx('dialup-shake', { rate: 1.3, vol: .7 }); };
    try {
      A.pose('coil', .2); A.track(0); say('ATDT _'); if (v) lit(5);
      const t0 = A.t, first = () => A.holding; while (A.t - t0 < .2) yield;
      let ended = true;
      if (!first()) {
        // ---- he dials: 5 - 1 - ...... 0
        D.auto = true;
        A.say(['Hold the line. All of you.', 'Please stay on the line.', 'Nobody pick up the phone!'][(Math.random() * 3) | 0]);
        ended = (yield* dial(digit(5), .30)) && (yield* dial(digit(1), .34)) && (yield* dial(digit(10), .74, () => G.input?.held?.('light') ?? A.holding, 1.3));
      } else {
        // ---- YOU dial
        A.say('Let me dial that for you.'); let held = first;
        for (let i = 0; i < 5; i++) {
          D.busy = true; A.winding = true; A.pose('coil', .15); A.sfx('dialup-dial', { rate: .9 }); let o = digit(1), last = 0; const w = D.cur = ring(o, RET + .1), s0 = A.t - (i ? 0 : .2), cap = 1.05;
          G.bus.emit('hold', { id: 'dialup', atk: A.def }); b.rig?.hold?.(true);
          for (;;) {
            const t = A.t - s0, d = clamp(1 + ((t - .12) / .088 | 0), 1, 10); D.turn = lerp(D.turn, wound(d), .4); w.th.startAt = G.t + RET;
            if (d !== last) { last = d; o = digit(d); shape(w, o); lit(d); say((D.num ? dash() + '-' : 'ATDT ') + d % 10, d > 9); if (d > 1) A.sfx('defrag-tick', { rate: .8 + d * .07, vol: .5 }); }
            if (D.dropped) { w.th.cancel(); if (w.s) w.s.end = true; ended = false; break; }
            if (!held() || t > cap + 1.1) break; yield;
          }
          b.rig?.hold?.(false); G.bus.emit('release', { id: 'dialup', held: A.t - s0, atk: A.def }); if (!ended) break; w.th.startAt = G.t + RET; yield* back(o, D.turn);
          // the next digit: press again before the line goes quiet
          let q = null; const t1 = A.t; while (A.t - t1 < .34 && !q) { const Q = b.queue; if (Q && (Q.act || Q.btn) === 'light') { q = Q; b.queue = null; } else yield; } if (!q) break; held = () => !!q.press?.holding?.();
        }
      }
      if (!ended) {
        // somebody picked up the phone downstairs
        D.busy = false; lit(0); D.turn = 0; say('NO CARRIER', true); A.sfx('dialup-nocarrier'); A.pose('stun', .2); A.say(['Who picked up the phone?!', 'I was DOWNLOADING something!'][(Math.random() * 2) | 0]); A.winding = false; A.recover(); yield 1.15; return;
      }
      const know = NUMBERS[D.num]; if (know) { say(know[0], true); A.say(know[1]); callback(know[2]); G.bus.emit('secret', { id: 'dial' + D.num, name: know[0] }); } else if (D.num.endsWith('0') && !D.auto) { say('CALLING BACK...', true); callback(1); } else say('CONNECT 2400');
      // the opening: he hangs his head and listens to the tone
      A.recover(); lit(0); yield .14; A.pose('slump', .4); yield D.num.length > 1 || D.num === '0' ? .8 : .45;
    } finally { if (D.cur) { D.cur.th.cancel(); if (D.cur.s) D.cur.s.end = true; } D.open = false; D.busy = false; b.rig?.hold?.(false); G.bus.off?.('bossHurt', hurt); }
  },
};
