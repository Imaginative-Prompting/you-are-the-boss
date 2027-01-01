// CIRCLING BACK (Paperclypse, slam/n) - owner: S45
// He hooks himself into the floor as a pivot and his unbent tail, 12 metres of chrome wire, sweeps the hall like the hand of a clock.
// TAP while it sweeps = it stops dead and CIRCLES BACK (up to 3 times, faster every time: RE: RE: RE:).
// Do nothing = one full circle, a pause that feels like the end, and then it circles back by itself.
// HOLD while it is coming to rest = the wire stands up and falls full length on them.
import * as THREE from 'three';

const TAU = Math.PI * 2;
const L = 12.4;                 // reach of the wire
const W0 = 7.2, W_UP = 1.13;    // rad/s of the first sweep, more with every RE:
// rad/s2. A TAP stops it dead and throws it back: tapped within .2 s of their roll it is there .30-.48 s after the first blow, while they are getting up.
// Left alone it glides out, hangs, and comes back about 1.0 s after the first blow: that one is for people who mash or run in to punish.
const ACC = 36, BRAKE = [58, 125], KICK = [44, 78], HANG = [.36, .03], PAST = [1.55, 1.25];
const DMG = [24, 20, 16, 14];
const MAXBACK = 3;
const LASH = { len: 13.4, w: 1.7, dmg: 34 };

const LINES = ['Just circling back on this.', 'Circling back again.', 'Per my last sweep.'];
const CHAT = { 1: 'when he says "circle back" he means it. physically.', 2: 'RE: RE: this could have been one sweep', 3: 'RE: RE: RE: please take me off this thread' };
function gossip(G, n) {                      // somebody who is still in the call comments on it, once per run
  if (G.headless || typeof G.chat !== 'function' || !G.run || !G.run.list) return;
  const said = G.run.cbSaid || (G.run.cbSaid = {}), l = G.run.list.slice((G.run.index || 0) + 1); if (said[n] || !CHAT[n] || !l.length) return;
  said[n] = 1; try { G.chat(l[Math.floor(Math.random() * l.length)].id, CHAT[n], {}); } catch (e) { void e; }
}
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const wrap = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const ahead = (from, to, dir) => { let d = ((to - from) * dir) % TAU; if (d < 0) d += TAU; return d; };   // 0..2pi in the direction of travel

// ------------------------------------------------------------------ looks (built once, used for ever)
const K = 96, M = 10, RAD = .15;
let V = null;

function restCurve() {                       // the wire lying straight, in (radius, height, sideways): a straight shank that doubles back like a paperclip
  const p = [];
  const P = (r, y, s) => p.push(new THREE.Vector3(r, y, s));
  P(.15, 2.3, 0); P(.7, 2.35, 0); P(1.5, 1.6, 0); P(2.3, .74, 0); P(3.3, .42, 0); P(5.2, .4, 0); P(7.4, .4, 0); P(9.6, .4, 0); P(11.2, .4, 0);
  for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + i / 6 * Math.PI; P(11.75 + Math.cos(a) * .62, .4, .62 + Math.sin(a) * .62); }
  P(10.2, .4, 1.24); P(8.6, .4, 1.24);
  for (let i = 1; i <= 5; i++) { const a = Math.PI / 2 + i / 5 * Math.PI; P(8.0 + Math.cos(a) * .42, .4, .82 + Math.sin(a) * .42); }
  P(9.4, .4, .4); P(10.6, .4, .42);
  const c = new THREE.CatmullRomCurve3(p, false, 'centripetal');
  return c.getSpacedPoints(K - 1);
}

const polarVS = `varying vec2 vP; varying float vH; void main(){ vP = position.xz; vH = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`;
const common = `
  varying vec2 vP; varying float vH; uniform float uA,uDir,uW,uI,uT,uL,uCharge,uHot;
  const float TAU=6.2831853;
  float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
  float beh(float a){ return mod((uA-a)*uDir, TAU); }      // how far this point lies behind the wire
`;
const fanFS = common + `
  void main(){
    float r=length(vP), a=atan(vP.x,vP.y); float d=beh(a);
    float w=uW*(.55+.45*smoothstep(1.,uL,r)); float k=1.-d/max(w,.001); if(k<=0.||r>uL) discard;
    float lane=floor(r*9.), s=h1(lane), streak=smoothstep(.0,.9,k-s*.75)*(.35+1.1*h1(lane+7.));
    float ghost=pow(clamp(1.-abs(fract(d/.105)-.5)*2.,0.,1.),6.)*k*k;                      // the old window-trail: the wire stamped again and again
    float edge=exp(-d*r*1.6);
    vec3 cold=vec3(.10,.42,1.25), ice=vec3(.75,1.0,1.35), hot=vec3(2.2,.22,.55);
    vec3 c=mix(cold,ice,k*k)*(k*k*.55+streak*.55*k)+ice*ghost*.55+mix(ice,hot,uHot)*edge*2.2;
    float al=smoothstep(uL,uL-.5,r)*smoothstep(.6,2.4,r);
    gl_FragColor=vec4(c*al*uI,1.);
  }`;
const curtainFS = common + `
  void main(){
    float a=atan(vP.x,vP.y), d=beh(a); float k=1.-d/max(uW,.001); if(k<=0.) discard;
    float y=vH; float s=h1(floor(y*26.)); float f=k*k*exp(-y*2.1)*(.35+.9*smoothstep(0.,1.,k-s*.6));
    gl_FragColor=vec4(mix(vec3(.12,.45,1.3),vec3(1.2,1.2,1.3),k*k)*f*uI,1.);
  }`;
// the floor says it all: how far it reaches, which way it goes, where the wire is
const floorFS = common + `
  uniform float uAhead,uShow,uBand;
  float seg(float x,float w){ return smoothstep(w,w*.35,abs(x)); }
  void main(){
    float r=length(vP), a=atan(vP.x,vP.y); if(r>uL+.6) discard;
    vec3 amber=vec3(.70,1.05,1.35), white=vec3(2.4,.30,.62); vec3 c=vec3(0.);
    float f=mod((a-uA)*uDir,TAU);                                             // how far ahead of the wire
    float rim=seg(r-uL,.09)+.35*seg(r-uL+.34,.05);
    float tick=0.; { float q=a/TAU*60.; float m=abs(fract(q)-.5)*2.; float big=step(abs(mod(floor(q+.5),5.)),.1);
      float len=mix(.35,.95,big); tick=smoothstep(1.-.10*(1.+big),1.,m)*step(uL-len,r)*step(r,uL-.05); }
    float grown=smoothstep(uShow*TAU+.02,uShow*TAU-.05,f);
    c+=amber*(rim*.75+tick*.5)*grown;
    float sector=smoothstep(uAhead,0.,f)*step(f,uAhead);                       // what it reaches next
    c+=mix(amber,white,sector*sector*uCharge)*sector*sector*(.20+.10*sin(r*5.-uT*14.*uDir))*smoothstep(.5,2.,r)*smoothstep(uL,uL-.3,r)*(.35+uCharge);
    // the arrow: a fat curved one, like the button in every toolbar
    float R=uL*.70, tw=.62; float head=.36; float body=step(.16,f)*step(f,uAhead-head)*smoothstep(tw,tw-.1,abs(r-R));
    float hk=(uAhead-f)/head; float tri=step(0.,hk)*step(hk,1.)*smoothstep(0.,.12,hk*1.75-abs(r-R));
    float flow=.62+.38*step(.5,fract((f*R)*.42-uT*2.6));
    c+=amber*(body*flow+tri*1.25)*uBand;
    gl_FragColor=vec4(c*uI,1.);
  }`;

function mats() {
  const u = () => ({ uA: { value: 0 }, uDir: { value: 1 }, uW: { value: 0 }, uI: { value: 0 }, uT: { value: 0 }, uL: { value: L }, uCharge: { value: 0 }, uHot: { value: 0 }, uAhead: { value: 1.5 }, uShow: { value: 0 }, uBand: { value: 0 } });
  const mk = (fs) => new THREE.ShaderMaterial({ uniforms: u(), vertexShader: polarVS, fragmentShader: fs, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: true });
  return { fan: mk(fanFS), curtain: mk(curtainFS), floor: mk(floorFS) };
}

function mailTexture(n) {                    // the message header that gets longer with every sweep
  const c = document.createElement('canvas'); c.width = 1024; c.height = 320; const g = c.getContext('2d');
  const bev = (x, y, w, h, up) => { g.fillStyle = up ? '#fff' : '#6f6f6f'; g.fillRect(x, y, w, 4); g.fillRect(x, y, 4, h); g.fillStyle = up ? '#4a4a4a' : '#fff'; g.fillRect(x, y + h - 4, w, 4); g.fillRect(x + w - 4, y, 4, h); };
  g.fillStyle = '#c3c3c3'; g.fillRect(0, 0, 1024, 320); bev(0, 0, 1024, 320, true);
  const gr = g.createLinearGradient(0, 0, 1024, 0); gr.addColorStop(0, '#08107c'); gr.addColorStop(1, '#2f86d6'); g.fillStyle = gr; g.fillRect(12, 12, 1000, 62);
  g.fillStyle = '#fff'; g.font = '700 38px Tahoma, Verdana, Arial, sans-serif'; g.textBaseline = 'middle'; g.fillText('RE: '.repeat(n) + 'Circling back', 74, 45);
  g.strokeStyle = '#fff'; g.lineWidth = 4; g.strokeRect(26, 29, 34, 26); g.beginPath(); g.moveTo(26, 29); g.lineTo(43, 45); g.lineTo(60, 29); g.stroke();
  g.fillStyle = '#c3c3c3'; g.fillRect(952, 22, 48, 42); bev(952, 22, 48, 42, true); g.strokeStyle = '#000'; g.lineWidth = 6; g.beginPath(); g.moveTo(965, 32); g.lineTo(987, 54); g.moveTo(987, 32); g.lineTo(965, 54); g.stroke();
  g.fillStyle = '#111'; g.font = '32px Tahoma, Verdana, Arial, sans-serif'; g.fillText('To:', 30, 112); g.fillText('Subject:', 30, 172);
  g.fillStyle = '#fff'; g.fillRect(170, 90, 826, 46); bev(170, 90, 826, 46, false); g.fillRect(170, 150, 826, 46); bev(170, 150, 826, 46, false);
  g.fillStyle = '#111'; g.fillText('you', 188, 114); g.font = '700 34px Tahoma, Verdana, Arial, sans-serif'; g.fillText('RE: '.repeat(n) + 'Circling back', 188, 174);
  g.fillStyle = '#fff'; g.fillRect(20, 212, 976, 90); bev(20, 212, 976, 90, false); g.fillStyle = '#222'; g.font = '34px Tahoma, Verdana, Arial, sans-serif';
  g.fillText(['Hope this finds you well.', 'Hope this finds you.', 'Did this find you?', 'It will find you.'][n], 40, 258);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

function view(G) {
  if (G.headless || typeof document === 'undefined') return null;
  if (V) return V;
  const root = new THREE.Group(); root.name = 'circleback';
  const rest = restCurve();
  // the wire: a tube whose points move every frame
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(K * M * 3), nor = new Float32Array(K * M * 3), idx = [];
  for (let i = 0; i < K - 1; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M, c = a + M, d = b + M; idx.push(a, b, c, b, d, c); }
  geo.setIndex(idx); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage));
  const wireMat = new THREE.MeshStandardMaterial({ color: 0xdfe8f5, metalness: 1, roughness: .13, envMapIntensity: 1.6, emissive: 0x3f8cff, emissiveIntensity: .12 });
  const wire = new THREE.Mesh(geo, wireMat); wire.frustumCulled = false; wire.castShadow = true;
  const m = mats();
  const disc = new THREE.RingGeometry(.4, L + .6, 96, 1); disc.rotateX(-Math.PI / 2);
  const floor = new THREE.Mesh(disc, m.floor); floor.position.y = .035; floor.renderOrder = 3;
  const fan = new THREE.Mesh(disc, m.fan); fan.position.y = .42; fan.renderOrder = 6;
  const cyl = new THREE.CylinderGeometry(L - .05, L - .05, 1.5, 96, 1, true); cyl.translate(0, .75, 0);
  const curtain = new THREE.Mesh(cyl, m.curtain); curtain.position.y = .05; curtain.renderOrder = 6;
  for (const o of [floor, fan, curtain]) { o.frustumCulled = false; o.castShadow = o.receiveShadow = false; }
  const mails = [0, 1, 2, 3].map(mailTexture);
  const mail = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 1.41), new THREE.MeshBasicMaterial({ map: mails[0], transparent: true, side: THREE.DoubleSide, toneMapped: false })); mail.renderOrder = 7;
  root.add(floor, fan, curtain, wire, mail);
  const q = Array.from({ length: K }, () => new THREE.Vector3());
  const T = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3(), Np = new THREE.Vector3();
  const tip = new THREE.Vector3(), mid = new THREE.Vector3();
  V = { root, wire, wireMat, floor, fan, curtain, mail, mails, m, tip, mid,
    // s: {th, bend, ext, lift, side, sag, wob, t}
    shape(s) {
      const st = Math.sin(s.th), ct = Math.cos(s.th);
      for (let i = 0; i < K; i++) {
        const p = rest[i]; let r = p.x * (p.x > 1 ? (1 + (p.x - 1) * s.ext) / p.x : 1);
        const f = Math.max(0, r / L), la = s.lift * Math.pow(Math.min(1, f * 1.6), .35) - s.sag * f * f;      // elevation: the end always comes later
        const low = p.y * (1 - Math.min(1, s.lift * 1.4)) + .5 * Math.min(1, s.lift * 1.4) + Math.sin(s.t * 46 - f * 9) * s.wob * f;
        const rr = r * Math.cos(la), y = Math.max(RAD, low + r * Math.sin(la));
        const an = -s.bend * Math.pow(f, 1.7), side = -p.z * s.side * Math.min(1, s.ext * 1.2);
        const sa = Math.sin(s.th + an), ca = Math.cos(s.th + an);
        q[i].set(sa * rr + ca * side, y, ca * rr - sa * side);
      }
      N.set(ct, 0, -st);
      for (let i = 0; i < K; i++) {
        T.subVectors(q[Math.min(K - 1, i + 1)], q[Math.max(0, i - 1)]).normalize();
        N.addScaledVector(T, -N.dot(T)); if (N.lengthSq() < 1e-5) N.set(0, 1, 0).addScaledVector(T, -T.y); N.normalize(); B.crossVectors(T, N);
        const rad = RAD * (i < 6 ? .6 + i * .08 : i > K - 4 ? .55 + (K - 1 - i) * .15 : 1);
        for (let j = 0; j < M; j++) { const a = j / M * TAU, c = Math.cos(a), d = Math.sin(a), o = (i * M + j) * 3; Np.set(N.x * c + B.x * d, N.y * c + B.y * d, N.z * c + B.z * d); nor[o] = Np.x; nor[o + 1] = Np.y; nor[o + 2] = Np.z; pos[o] = q[i].x + Np.x * rad; pos[o + 1] = q[i].y + Np.y * rad; pos[o + 2] = q[i].z + Np.z * rad; }
      }
      geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true;
      tip.copy(q[Math.round(K * .62)]); mid.copy(q[Math.round(K * .4)]);
    },
    set(k, v) { for (const n in m) if (m[n].uniforms[k]) m[n].uniforms[k].value = v; } };
  return V;
}

// ------------------------------------------------------------------ the picture: drawn once per frame from the state S, also after the attack (the wire rolls itself up)
const S = { on: false, ending: 0, x: 0, z: 0, th: 0, w: 0, dir: 1, bend: 0, bv: 0, ext: .02, lift: 0, side: 1, sag: 0, wob: 0, t: 0, mailN: 0, mailK: 0, charge: 0, band: 0, show: 0, trail: 0, hot: 0, fade: 1, mailShown: 0 };
const FXP = new THREE.Vector3(), CR = new THREE.Vector3();
export const circlebackFx = {
  id: 'circleback_fx', order: 60,
  init(G) { const v = view(G); if (v) { v.root.visible = false; G.scene.add(v.root); } },
  late(G, dt) {
    const v = V; if (!v || !v.root.visible && !S.on) return;
    if (!S.on) {                              // the attack is over (or was cut off): roll up and fade
      S.ending += dt; const k = clamp(S.ending / .42, 0, 1); S.w *= Math.exp(-dt * 9); S.th += S.w * dt; S.ext = Math.min(S.ext, 1 - k * k * .985); S.fade = Math.min(S.fade, 1 - k); S.show = Math.min(S.show, 1 - k); S.lift *= Math.exp(-dt * 12); S.sag *= Math.exp(-dt * 12); S.mailN = 0; S.band *= Math.exp(-dt * 14);
      if (k >= 1) { v.root.visible = false; return; }
    }
    if (dt > 0) {
      S.t += dt; const want = clamp(S.w * .085, -.8, .8), n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
      for (let i = 0; i < n; i++) { S.bv += ((want - S.bend) * 210 - S.bv * 11) * h; S.bend += S.bv * h; } S.wob *= Math.exp(-dt * 5);
      S.trail += (Math.min(2.6, Math.abs(S.w) * .34) - S.trail) * Math.min(1, dt * 12);
      S.mailK += ((S.mailN ? 1 : 0) - S.mailK) * Math.min(1, dt * 14);
    }
    v.root.visible = true; v.root.position.set(S.x, 0, S.z); v.shape(S);
    const d = Math.abs(S.w) > .2 ? Math.sign(S.w) : S.dir;
    v.set('uA', S.th - S.bend * .55); v.set('uDir', d); v.set('uT', S.t); v.set('uCharge', S.charge); v.set('uHot', clamp(S.hot, 0, 1));
    const f = v.m.floor.uniforms, glow = S.fade * clamp(Math.abs(S.w) * .3, 0, 1.1);
    for (const k of ['fan', 'curtain']) { v.m[k].uniforms.uW.value = Math.max(.001, S.trail); v.m[k].uniforms.uI.value = glow; v[k].visible = glow > .01; }
    f.uDir.value = S.dir; f.uA.value = S.th; f.uI.value = S.fade; f.uShow.value = S.show; f.uBand.value = S.band; f.uAhead.value = 1.75;
    v.wireMat.emissiveIntensity = .1 + S.charge * .45 + clamp(S.hot, 0, 1.4) * .6;
    const mk = S.mailK * S.fade; v.mail.visible = mk > .02;
    if (v.mail.visible) {
      if (S.mailShown !== S.mailN && S.mailN) { S.mailShown = S.mailN; v.mail.material.map = v.mails[Math.min(3, S.mailN)]; }
      CR.set(1, 0, 0).applyQuaternion(G.camera.quaternion); v.mail.position.set(CR.x * -4.6, 5.2 + Math.sin(S.t * 2) * .06, CR.z * -4.6); v.mail.quaternion.copy(G.camera.quaternion); v.mail.scale.set(.6 + .4 * mk, Math.max(.02, mk), 1);
    }
  },
};

// ------------------------------------------------------------------ the attack
const WIND = .82, HOLD = 1.15, GOAL = TAU * .97, UP = .58, FALL = .42;
export default {
  id: 'circleback', name: 'CIRCLING BACK', phase: 2, btn: 'heavy', dir: 'n', cd: 7, move: 0,
  desc: 'Twelve metres of wire sweep the hall. TAP: it circles back, up to three times. HOLD at the end: it stands up and falls on them.',
  tip: 'Catches ROLLERS: tap right after their roll. Left and right choose the way round. Do nothing and it comes back by itself, late.',

  *run(G, b, A) {
    const def = this, px = b.pos.x, pz = b.pos.z;
    A.winding = true; b.armor = .55;                                                              // while the wire moves nothing else may flow in: a tap belongs to the wire
    const tap = () => { const q = b.queue; if (q && q.btn === 'heavy') { b.queue = null; return true; } return false; };
    const polar = e => { const x = e.pos.x - px, z = e.pos.z - pz; return { r: Math.hypot(x, z), a: Math.atan2(x, z) }; };
    // it starts against the way they're running: running away means running into it. The stick overrules that.
    let dir = this._last = -(this._last || 1);
    { const e = A.target; if (e && e.vel) { const q = polar(e), t = e.vel.x * Math.cos(q.a) - e.vel.z * Math.sin(q.a); if (Math.abs(t) > 1.5) dir = t > 0 ? -1 : 1; } }
    const back0 = b.yaw + Math.PI;
    let th = back0, w = 0, back = 0, dealt = 0, thr = null;
    Object.assign(S, { on: true, ending: 0, x: px, z: pz, th, w: 0, dir, bend: 0, bv: 0, ext: .02, lift: 0, side: dir, sag: 0, wob: 0, mailN: 0, mailK: 0, mailShown: 0, charge: 0, band: 0, show: 0, trail: 0, hot: 0, fade: 1 });
    const put = () => { S.th = th; S.w = w; S.dir = dir; };
    const fx = (n, r, a, o) => { if (!G.headless && G.fx && G.fx.spawn) G.fx.spawn(n, FXP.set(px + Math.sin(a) * r, .12, pz + Math.cos(a) * r), o); };

    // one blow per pass. Its time is always the moment the wire will get to where they stand NOW, so what the AI sees is what everybody sees.
    const arm = delay => { thr = A.strike({ shape: 'circle', at: { x: px, z: pz }, r: L + .1, delay, dur: .04, dmg: Math.max(6, Math.min(DMG[back], 60 - dealt)), kb: 7, mark: false, fx: false, breaks: true, onHit: () => { dealt += DMG[back]; S.wob = .25; }, group: 'pass' + back, gap: .1 }); return thr; };
    const aim = sec => { if (thr && !thr.fired) { thr.hitAt = G.t + sec; thr.endAt = thr.hitAt + .04; } };
    const now = () => { if (thr && !thr.fired) { const e = A.target, q = e && polar(e); if (q) { thr.kb = 7; } thr.hitAt = G.t; thr.endAt = G.t + .02; } thr = null; };
    const drop = () => { if (thr && !thr.fired) thr.dead = true; thr = null; };
    let acc = ACC; const eta = (d, top) => { const s0 = Math.abs(w), ta = Math.max(0, (top - s0) / acc), da = s0 * ta + .5 * acc * ta * ta; return d <= da ? (Math.sqrt(s0 * s0 + 2 * acc * d) - s0) / acc : ta + (d - da) / top; };

    try {
      // ---- WINDUP: the tail comes out of him and lies down behind his back; the clock face lights up with an arrow: this way round
      A.pose('pivot', .5); b.tailHidden = true; A.sfx('cb_wind', { vol: .9 }); A.track(1.1);
      if (G.rng() < .45) A.say(G.pick(["Let's circle back.", 'Let me loop everybody in.', 'I would like to go round the room.']));
      let t = 0, held = 0, released = false, first = W0; arm(WIND + .6);
      while (t < WIND || (A.holding && held < HOLD)) {
        const dt = G.dt; t += dt; if (t >= WIND) { if (!held) { G.bus.emit('hold', { id: def.id, atk: def }); b.rig?.hold?.(true); } held += dt; A._held = held; }
        const mx = G.input && G.input.move ? G.input.move.x : 0; if (Math.abs(mx) > .5) { const nd = mx > 0 ? -1 : 1; if (nd !== dir) { dir = nd; S.wob = .15; } }
        const k = clamp(t / .6, 0, 1), e = 1 - Math.pow(1 - k, 3), draw = clamp((t - .5) / .32, 0, 1);
        S.ext = .02 + .98 * e; S.side += (dir - S.side) * Math.min(1, dt * 12); S.wob = Math.max(S.wob, held > 0 ? .04 + held * .07 : .1 * (1 - k)); S.show = clamp((t - .08) / .5, 0, 1); S.band = clamp((t - .2) / .3, 0, 1); S.charge = clamp(t / WIND, 0, 1) * .55 + held * .4; b.coil = e;
        const goal = back0 - dir * (.35 + .1 * held) * draw; th += clamp(goal - th, -dt * 3, dt * 3); put();
        const tg = A.target; if (tg) { first = W0 * (1 + .5 * clamp(held / .4, 0, 1)); acc = ACC * (1 + clamp(held / .4, 0, 1)); aim(Math.max(0, WIND - t) + eta(ahead(th, polar(tg).a, dir), first)); }   // wound tighter: it comes faster
        yield;
      }
      if (held) b.rig?.hold?.(false);
      if (held > .1) { released = true; G.bus.emit('release', { atk: def, id: def.id, held }); }
      A.track(2.2); A.sfx('cb_sweep', { vol: 1 }); A.shake(.25, .3); b.queue = null;

      // ---- SWEEP
      let st = 'go', gone = 0, wait = 0, auto = false, over = false, sp = 0, stop = GOAL;
      const brake = au => { st = 'brake'; auto = au; A.sfx('cb_brake', { vol: au ? .55 : 1 }); A.shake(au ? .12 : .38, .2); S.wob = .3; for (let i = 0; i < 4; i++) fx('sparks', L * (.4 + i * .17), th, { n: 10, dir: { x: Math.cos(th) * dir, y: .6, z: -Math.sin(th) * dir }, power: 1.5, color: 0xbfe6ff }); if (!au && G.input.rumble) G.input.rumble(.7, .4, 120); };
      while (!over) {
        const dt = G.dt, top = back ? W0 * Math.pow(W_UP, back) : first, tg = A.target, q = tg ? polar(tg) : null, tp = tap();
        if (st === 'go') {
          w += clamp(dir * top - w, -acc * dt, acc * dt);
          if (tp && back < MAXBACK && gone > .45) brake(false);
          else if (gone > stop) { if (back === 0) brake(true); else over = true; }
        } else if (st === 'brake') { const s = Math.sign(w); w -= s * BRAKE[auto ? 0 : 1] * dt; if (w * s <= 0) { w = 0; st = 'hang'; wait = HANG[auto ? 0 : 1]; } }
        else {
          wait -= dt; if (tp) { wait = Math.min(wait, .03); auto = false; }
          if (wait <= 0) {                                                        // ... and back again, faster
            back++; dir = -dir; gone = 0; stop = GOAL; acc = KICK[auto ? 0 : 1]; st = 'go'; S.mailN = back; S.mailK = .1; S.charge = .55 + back * .12; drop(); arm(.5);
            A.say(LINES[back - 1]); A.sfx('cb_sweep', { vol: 1, rate: 1 + back * .08 }); A.shake(.3, .25); G.bus.emit('circleback', { n: back }); gossip(G, back);
          }
        }
        // did it go through the place where they stand?
        const step = w * dt;
        if (q && thr && Math.abs(w) > 1.2) {
          const lag = -S.bend * Math.pow(Math.min(1, q.r / L), 1.7), half = .62 / Math.max(1.2, q.r), d = wrap(q.a - th - lag) * Math.sign(w);
          if (d > -half * .4 && d <= Math.abs(step) + half * .35) { now(); stop = Math.min(GOAL, gone + PAST[back ? 1 : 0]); }
          else if (st === 'go') aim(Math.max(.02, eta(ahead(th + lag, q.a, dir), top))); else aim(9);
        } else if (q && thr && st !== 'go') aim(wait + .06 + eta(ahead(th, q.a, -dir), top));
        th += step; gone += Math.abs(step); put();
        S.band += ((st === 'go' ? 1 : .3) - S.band) * Math.min(1, dt * 14); S.hot += ((st === 'go' ? .2 + back * .2 : 1) - S.hot) * Math.min(1, dt * 16);
        if (Math.abs(w) > 3 && ++sp % 4 === 0) { const r = 3 + A.rand() * (L - 3.4), a = th - S.bend * Math.pow(r / L, 1.7); fx('sparks', r, a, { n: 4, dir: { x: -Math.cos(a) * dir, y: .5, z: Math.sin(a) * dir }, power: .8, color: 0x9fd0ff }); }
        yield;
      }
      drop(); S.band = 0;

      // ---- HOLD: the wire stands up and falls full length on them. Otherwise it's over, and that's their chance.
      const lash = A.holding || (b.queue && b.queue.btn === 'heavy');
      if (lash) {
        b.queue = null; A.pose('rise', .45); A.sfx('clip-rise', { vol: .9 }); S.mailN = 0;
        const e0 = A.target, mark = A.strike({ shape: 'line', at: { x: px, z: pz }, yaw: e0 ? polar(e0).a : th, len: LASH.len, w: LASH.w, delay: UP + FALL, dur: .1, dmg: Math.max(12, Math.min(LASH.dmg, 60 - dealt)), kb: 8, color: 0xbfe6ff, fx: 'slam', sfx: 'clip-slam', breaks: true });
        let k = 0, hk = 0;
        while (k < UP || (A.holding && hk < 1.0)) {
          const dt = G.dt; k += dt; if (k >= UP) { if (!hk) G.bus.emit('hold', { id: def.id, atk: def }); hk += dt; } const e = A.target, f = clamp(k / UP, 0, 1), ez = f * f * (3 - 2 * f); w *= Math.exp(-dt * 9);
          if (e) { const da = wrap(polar(e).a - th); th = wrap(th + clamp(da, -1, 1) * Math.min(1, dt * (f < .3 ? 3 : 11))); }
          mark.yaw = th; mark.hitAt = G.t + Math.max(0, UP - k) + FALL; mark.endAt = mark.hitAt + .1;
          S.lift = ez * 1.72; S.sag = (1 - f) * .9; S.wob = Math.max(S.wob, hk * .05); S.show = 1 - f; S.charge = .6 + hk * .5; S.hot = f; put(); yield;
        }
        if (hk > .1) G.bus.emit('release', { atk: def, id: def.id, held: hk });
        A.pose('slam', .3); A.sfx('clip-whip', { vol: 1 }); mark.hitAt = G.t + FALL; mark.endAt = mark.hitAt + .1; let q = 0;
        while (q < FALL) { const dt = G.dt; q += dt; w *= Math.exp(-dt * 20); const f = clamp(q / FALL, 0, 1); S.lift = f < .38 ? 1.72 + .12 * Math.sin(f / .38 * Math.PI) : 1.72 * (1 - Math.pow((f - .38) / .62, 2.2)); S.sag = -.55 * Math.sin(f * Math.PI); put(); yield; }
        S.lift = 0; S.sag = 0; S.wob = .5; S.hot = 1.4; A.shake(.75, .5); G.hitstop(.06);
        for (let i = 1; i < 7; i++) fx('sparks', i * 2, th, { n: 9, power: 1.4, color: 0xbfe6ff });
        if (G.rng() < .6) A.say(G.pick(['And that is the last item.', 'Noted. Actioned. Closed.', 'Happy to discuss offline.']));
      } else A.sfx('cb_brake', { vol: .6 });

      // ---- RECOVERY: twelve metres of wire don't roll themselves up
      A.winding = false; b.armor = 1; A.track(0); A.pose('slump', .3); S.mailN = 0; b.queue = null;
      const REC = (lash ? 1.35 : 1.0) + back * .08; let r = 0;
      while (r < REC) { const dt = G.dt; r += dt; if (r > .25 && !A.recovering) A.recover(); w *= Math.exp(-dt * 7); th += w * dt; const k = clamp((r - REC * .4) / (REC * .6), 0, 1); S.ext = 1 - k * k * .985; S.fade = 1 - clamp((r - REC * .6) / (REC * .4), 0, 1); S.show = Math.min(S.show, 1 - clamp(r / .4, 0, 1)); S.charge *= Math.exp(-dt * 5); S.hot *= Math.exp(-dt * 3); b.coil = 1 - k; put(); yield; }
    } finally { drop(); S.on = false; S.ending = 0; b.coil = 0; b.tailHidden = false; b.armor = 1; }
  },
};
