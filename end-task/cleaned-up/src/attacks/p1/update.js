// FORCED UPDATE. The ultimate. (s29)
// The whole floor becomes one giant chunky progress bar. It climbs in the well-known dishonest way (fast, stuck, fast) and hangs at 99 %
// for as long as YOU hold the button. Safe spots: the big grey buttons 'Remind me later'. They turn with your chair (stick left/right).
// Three updates, 3 -> 2 -> 1 buttons. Hit him hard enough while it installs and it all runs backwards: 'Undoing changes'.
import * as THREE from 'three';

const NX = 24, NZ = 18, BX = 2.55, BZ = 1.55;            // cells of the bar · half size of a button
const STAGES = [
  { n: 3, T: 1.65, dmg: 26, label: ['Remind me later', 'Not now', 'Later'] },
  { n: 2, T: 1.8, dmg: 18, label: ['Remind me later', 'Not now', 'Later'] },
  { n: 1, T: 1.8, dmg: 16, label: ['Remind me later', 'Not now', 'Later'] },
];
// the percent, as everybody remembers it: [share of the time, percent]
const CURVE = [[0, 0], [.16, .27], [.3, .31], [.44, .62], [.62, .64], [.8, .93], [.94, .98], [1, .99]];
const curve = k => { for (let i = 1; i < CURVE.length; i++) if (k <= CURVE[i][0]) { const [a, p] = CURVE[i - 1], [c, q] = CURVE[i]; return p + (q - p) * (k - a) / (c - a); } return .99; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

let K = null;
function kit(G) {
  if (K) return K;
  const hx = G.arena.hx, hz = G.arena.hz, sx = 2 * hx / NX, sz = 2 * hz / NZ;
  K = {};
  // ---- the floor: 432 blocks in one draw call, everything that moves happens in the shader
  const box = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), g = new THREE.InstancedBufferGeometry();
  g.index = box.index; for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, box.attributes[k]);
  const a = new Float32Array(NX * NZ * 3); let i = 0;
  for (let x = 0; x < NX; x++) for (let z = 0; z < NZ; z++) { a[i++] = -hx + (x + .5) * sx; a[i++] = -hz + (z + .5) * sz; const r = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; a[i++] = r - Math.floor(r); }
  g.setAttribute('aCell', new THREE.InstancedBufferAttribute(a, 3)); g.instanceCount = NX * NZ;
  const btn = [0, 1, 2].map(() => new THREE.Vector4(0, 0, -9, -9));
  const U = K.U = { uOrg: { value: new THREE.Vector2() }, uDir: { value: new THREE.Vector2(0, 1) }, uMin: { value: 0 }, uRng: { value: 1 }, uProg: { value: 0 }, uBlast: { value: -1 }, uHeat: { value: 0 }, uT: { value: 0 }, uUndo: { value: 0 }, uSize: { value: new THREE.Vector2(sx, sz) }, uBtn: { value: btn }, uYaw: { value: new THREE.Vector3() } };
  K.floorMat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, toneMapped: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec3 aCell; uniform vec2 uOrg,uDir,uSize; uniform float uMin,uRng,uProg,uBlast; uniform vec4 uBtn[3]; uniform vec3 uYaw;
      varying vec3 vN; varying vec2 vUv2; varying float vH,vF,vOrd,vCol,vPop,vRnd;
      float inBtn(vec2 p){ float m=0.; for(int i=0;i<3;i++){ vec2 d=p-uBtn[i].xy; float y=i==0?uYaw.x:i==1?uYaw.y:uYaw.z; float c=cos(y),s=sin(y); vec2 q=vec2(d.x*c-d.y*s,d.x*s+d.y*c); m=max(m,step(abs(q.x),uBtn[i].z+.55)*step(abs(q.y),uBtn[i].w+.55)); } return m; }
      void main(){
        vec2 c=aCell.xy; float ord=(dot(c-uOrg,uDir)-uMin)/uRng, f=clamp((uProg-ord)*20.,0.,1.), pop=f*(1.-f)*4., safe=inBtn(c);
        float tb=uBlast-length(c-uOrg)*.006, on=step(0.,tb)*step(0.,uBlast);
        float col=on*(1.-exp(-tb*30.))*exp(-tb*5.);
        float h=(.05*f+.42*pop+col*(1.4+aCell.z*aCell.z*6.))*(1.-safe), sc=.9*f*(1.-safe)*(1.-on*smoothstep(.35,.7,tb));
        vec3 p=position; p.xz*=uSize*sc; vH=p.y; p.y=p.y*h+.035; p.xz+=c;
        vN=normal; vUv2=uv; vF=f; vOrd=ord; vCol=col; vPop=pop; vRnd=aCell.z;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    fragmentShader: `uniform float uProg,uHeat,uT,uBlast,uUndo; varying vec3 vN; varying vec2 vUv2; varying float vH,vF,vOrd,vCol,vPop,vRnd;
      void main(){
        float top=step(.5,vN.y); vec2 q=vUv2; float lt=smoothstep(.1,.05,min(q.x,1.-q.y)), rb=smoothstep(.1,.05,min(1.-q.x,q.y));
        vec3 blue=vec3(.004,.045,.42), amber=vec3(.62,.17,.006), grey=vec3(.07,.08,.1);
        vec3 b=mix(mix(blue,amber,clamp(uHeat,0.,1.)*(.72+.28*sin(uT*11.-vOrd*9.))),grey,uUndo);
        vec3 c=b*mix(.4,.55+.35*vRnd,top)+b*top*(lt*1.7-rb*.4);
        float sheen=smoothstep(.07,0.,abs(fract(uT*.55)*1.5-.2-vOrd)); c+=b*top*sheen*1.5;
        float front=exp(-abs(uProg-vOrd)*34.); c+=mix(vec3(.12,.3,.95),vec3(.95,.42,.08),clamp(uHeat,0.,1.))*(1.-uUndo*.8)*front*.8*(1.-step(0.,uBlast)); c+=vec3(.3,.45,.9)*vPop*.8;
        float a=mix(.7,.9,top)*vF;
        float fire=clamp(vCol*1.7,0.,1.), side=1.-top; float grad=mix(1.,pow(max(1.-vH,0.),1.6),side);
        vec3 hot=mix(vec3(.02,.1,.9),vec3(1.5,1.25,.8),fire*fire)*grad*fire;
        float on=step(0.,uBlast);
        c=mix(c*a,hot,on); a=mix(a,fire*.3*grad,on);
        gl_FragColor=vec4(c,a); }`,
  });
  K.floor = new THREE.Mesh(g, K.floorMat); K.floor.frustumCulled = false; K.floor.renderOrder = 3;

  // ---- the buttons
  const face = (label, down) => {
    const c = document.createElement('canvas'); c.width = 768; c.height = 466; const x = c.getContext('2d'), W = c.width, H = c.height;
    x.fillStyle = '#c3c3c3'; x.fillRect(0, 0, W, H);
    const bev = (o, w, l, d) => { x.fillStyle = l; x.fillRect(o, o, W - 2 * o, w); x.fillRect(o, o, w, H - 2 * o); x.fillStyle = d; x.fillRect(o, H - o - w, W - 2 * o, w); x.fillRect(W - o - w, o, w, H - 2 * o); };
    bev(0, 12, '#050505', '#050505'); bev(12, 16, down ? '#6f6f6f' : '#ffffff', down ? '#ffffff' : '#202020'); bev(28, 14, down ? '#8c8c8c' : '#e6e6e6', down ? '#e6e6e6' : '#7d7d7d');
    x.strokeStyle = '#111'; x.lineWidth = 5; x.setLineDash([5, 9]); x.strokeRect(66, 66, W - 132, H - 132);
    const s = down ? 8 : 0; x.fillStyle = '#080808'; x.textAlign = 'center'; x.textBaseline = 'middle';
    let px = 132; do { px -= 4; x.font = `600 ${px}px Tahoma, Verdana, "Segoe UI", sans-serif`; } while (x.measureText(label).width > W - 190);
    const words = label.split(' ');
    if (words.length > 2) { px = 118; x.font = `600 ${px}px Tahoma, Verdana, "Segoe UI", sans-serif`; x.fillText(words.slice(0, 2).join(' '), W / 2 + s, H / 2 - 66 + s); x.fillText(words.slice(2).join(' '), W / 2 + s, H / 2 + 66 + s); } else x.fillText(label, W / 2 + s, H / 2 + 4 + s);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  };
  const slab = new THREE.BoxGeometry(BX * 2, .3, BZ * 2), side = new THREE.MeshStandardMaterial({ color: 0x3c3c3c, roughness: .8, emissive: 0x2a2b2e, envMapIntensity: .2 });
  const veil = new THREE.CylinderGeometry(1, 1, 1, 4, 1, true).rotateY(Math.PI / 4).scale(Math.SQRT1_2 * 2 * (BX + .12), 1, Math.SQRT1_2 * 2 * (BZ + .12)).translate(0, .5, 0);
  K.buttons = [0, 1, 2].map(i => {
    const up = face(STAGES[0].label[i], false), dn = face(STAGES[0].label[i], true);
    const topM = new THREE.MeshStandardMaterial({ map: up, emissiveMap: up, color: 0x4c4c4c, emissive: 0xffffff, emissiveIntensity: .3, roughness: .75, envMapIntensity: .2 });
    const m = new THREE.Mesh(slab, [side, side, topM, side, side, side]); m.position.y = .15;
    const vm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { uT: U.uT, uOn: { value: 0 }, uIn: { value: 0 } },
      vertexShader: 'varying float y; varying vec3 w; void main(){ y=position.y; w=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform float uT,uOn,uIn; varying float y; varying vec3 w; void main(){ float l=.5+.5*sin(y*26.-uT*9.); float a=pow(max(1.-y,0.),2.4)*(.5+.5*l)+smoothstep(.05,0.,y)*1.4; gl_FragColor=vec4(mix(vec3(.05,.5,.36),vec3(.4,.85,.5),uIn)*a*uOn*.55,1.); }' });
    const v = new THREE.Mesh(veil, vm); v.scale.y = 1.7; v.renderOrder = 5;
    const o = new THREE.Group(); o.add(m, v); o.userData = { m, v, vm, topM, up, dn, down: false };
    return o;
  });

  K.now = face('IT IS LATER', false);

  // ---- the ring of dots that chases its own tail round the chair
  K.dots = new THREE.InstancedMesh(new THREE.SphereGeometry(.16, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(.75, .95, 1.5), toneMapped: false }), 6); K.dots.frustumCulled = false;

  // ---- the sign over his head
  const c = document.createElement('canvas'); c.width = 1024; c.height = 300; K.cx = c.getContext('2d'); K.tex = new THREE.CanvasTexture(c); K.tex.colorSpace = THREE.SRGBColorSpace;
  K.sign = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.64), new THREE.MeshBasicMaterial({ map: K.tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false })); K.sign.renderOrder = 20; K.sign.frustumCulled = false;
  K.last = '';
  return K;
}
function sign(k, l1, l2, pct, tone = 0) {
  const key = l1 + l2 + pct + tone; if (key === k.last) return; k.last = key; const x = k.cx, W = 1024, H = 300;
  x.clearRect(0, 0, W, H); x.fillStyle = tone === 1 ? 'rgba(70,74,84,.86)' : 'rgba(6,34,190,.86)'; x.fillRect(0, 0, W, H); x.fillStyle = 'rgba(255,255,255,.9)'; x.fillRect(0, 0, W, 4); x.fillRect(0, H - 4, W, 4);
  x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.textAlign = 'left'; x.font = '300 62px "Segoe UI", "Helvetica Neue", Arial, sans-serif'; x.fillText(l1, 44, 66);
  x.font = '300 44px "Segoe UI", "Helvetica Neue", Arial, sans-serif'; x.fillText(l2, 44, 134);
  x.textAlign = 'right'; x.font = '600 92px "Segoe UI", "Helvetica Neue", Arial, sans-serif'; x.fillStyle = pct >= 99 && tone !== 1 ? '#ffc15a' : '#fff'; x.fillText(pct + '%', W - 40, 92);
  const n = 32, w = (W - 88) / n; x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(40, 186, W - 80, 74); for (let i = 0; i < n; i++) if ((i + .5) / n * 100 <= pct) { x.fillStyle = pct >= 99 && tone !== 1 ? '#ffb13c' : '#8fd0ff'; x.fillRect(44 + i * w + 3, 193, w - 6, 60); }
  k.tex.needsUpdate = true;
}

export default {
  id: 'update', name: 'FORCED UPDATE', phase: 1, btn: 'ult', dir: 'n', cd: 18, move: 0, ultimate: true,
  desc: 'The whole floor is a progress bar and goes off at 100 %. Only "Remind me later" is safe, until it is later. Two more install while you fight on.',
  tip: 'HOLD keeps it at 99 %: let go when they roll. LEFT/RIGHT turns their safe buttons away. You know where they have to stand: hit them there.',
  // built and compiled while the title is up: the first ultimate must not stutter
  prewarm(G) { if (G.headless || typeof document === 'undefined') return null; const k = kit(G), g = new THREE.Group(); g.add(k.floor, ...k.buttons, k.dots, k.sign); return g; },

  *run(G, b, A) {
    const vis = !G.headless && typeof document !== 'undefined', k = vis ? kit(G) : null, hx = G.arena.hx, hz = G.arena.hz;
    const org = { x: b.pos.x, z: b.pos.z }, aim = A.angleTo(); let lay = 0, pct = 0, rt = 0, cur = null, shown = 0, undone = false;
    const safe = [];                                                         // live: {x,z,r,yaw,a,d,inside()}
    const spin = dt => { const m = G.input?.move?.x || 0; if (Math.abs(m) > .15) { lay -= m * .85 * dt; b.yaw -= m * .85 * dt; } };
    const put = s => { const a = s.a + lay; s.x = clamp(org.x + Math.sin(a) * s.d, -hx + BX + .3, hx - BX - .3); s.z = clamp(org.z + Math.cos(a) * s.d, -hz + BZ + .3, hz - BZ - .3); s.yaw = aim + Math.PI + lay * .35; };
    const place = (n, st) => {
      safe.length = 0; const e = G.emp, at = A.angleTo() - lay, sets = st === 0 ? [1.15, -1.2, Math.PI] : st === 1 ? [2.2, -.9] : [Math.PI + A.rand(-.45, .45)], sw = A.rand() < .5 ? -1 : 1;
      for (let i = 0; i < n; i++) {
        let best = null, bv = -1e9;
        for (let t = 0; t < 14; t++) {                                        // never on top of each other or of him, never a gift, never out of reach
          const s = { a: at + sets[i] * sw + (t ? A.rand(-.7, .7) : 0), d: st === 2 ? A.rand(6, 8) : A.rand(5.2, 7.6), r: 1.35 }; put(s);
          let v = Math.min(3.4, Math.hypot(s.x - org.x, s.z - org.z)) * 2; for (const o of safe) v += Math.min(6.5, Math.hypot(s.x - o.x, s.z - o.z));
          if (e) { const d = Math.hypot(s.x - e.pos.x, s.z - e.pos.z); v += Math.min(d, 4.5) - Math.max(0, d - (st === 2 ? 11.5 : 9)) * 2; }
          if (v > bv) { bv = v; best = s; }
        }
        put(best); best.inside = (x, z, grow = 0) => { const dx = x - best.x, dz = z - best.z, c = Math.cos(best.yaw), s = Math.sin(best.yaw); return Math.abs(dx * c - dz * s) < BX + .15 + grow && Math.abs(dx * s + dz * c) < BZ + .15 + grow; };
        safe.push(best);
      }
    };
    // ---- pictures
    let blast = -1, heat = 0, undo = 0, later = 0, eject = 0, l1 = '', l2 = 'Do not get up.', prog = 0;
    const M = vis ? new THREE.Matrix4() : null, mv = vis ? new THREE.Vector3() : null;
    const draw = dt => {
      if (!vis) return; rt += dt; const U = k.U; U.uT.value = rt; U.uProg.value = prog; U.uHeat.value = heat; U.uUndo.value = undo; if (blast >= 0) blast += dt; U.uBlast.value = blast;
      shown = Math.min(1, shown + dt * 4);
      for (let i = 0; i < 3; i++) {
        const s = safe[i], o = k.buttons[i], d = o.userData; if (!s) { o.visible = false; U.uBtn.value[i].set(0, 0, -9, -9); continue; }
        o.visible = true; s.up = Math.min(1, (s.up || 0) + dt * 5); const e = G.emp, inn = e && s.inside(e.pos.x, e.pos.z);
        s.press = (s.press || 0) + ((inn ? 1 : 0) - (s.press || 0)) * Math.min(1, dt * 18);
        if (later > 0) { if (d.topM.map !== k.now) { d.topM.map = d.topM.emissiveMap = k.now; d.topM.emissive.set(0xff7a2a); d.topM.emissiveIntensity = .9; } } else if (!!inn !== d.down) { d.down = !!inn; d.topM.map = d.topM.emissiveMap = inn ? d.dn : d.up; if (inn) A.sfx('click', { pos: s, vol: .7 }); }
        const bk = 1 + .7 * Math.sin(s.up * Math.PI) * (1 - s.up); const ej = eject > 0 ? eject : 0; o.position.set(s.x, -.32 * (1 - s.up) - .16 * s.press * (1 - later) + later * .05 * Math.sin(rt * 60 + i) + ej * 9 - ej * ej * 7, s.z); o.rotation.set(ej * 1.7, s.yaw, ej * .8); const sh = Math.max(.001, 1 - Math.max(0, ej - .35) * 2.6); o.scale.set(bk * s.up * sh, sh, bk * s.up * sh);
        d.vm.uniforms.uOn.value = later > 0 ? 0 : s.up; d.vm.uniforms.uIn.value = s.press; const y = s.yaw; if (i === 0) U.uYaw.value.x = y; else if (i === 1) U.uYaw.value.y = y; else U.uYaw.value.z = y;
        U.uBtn.value[i].set(s.x, s.z, BX * s.up, BZ * s.up);
      }
      for (let i = 0; i < 6; i++) { const p = ((rt * .62 - i * .055) % 1 + 1) % 1, a = (p + .16 * Math.sin(p * Math.PI * 2)) * Math.PI * 2; M.makeTranslation(b.pos.x + Math.sin(a) * 2.1, .55 + .12 * Math.sin(a * 2), b.pos.z + Math.cos(a) * 2.1); k.dots.setMatrixAt(i, M); } k.dots.instanceMatrix.needsUpdate = true;
      sign(k, l1, l2, Math.round(pct * 100), undo > .5 ? 1 : 0);
      const cam = G.camera; mv.set(b.pos.x, 5.1, b.pos.z); k.sign.position.copy(mv); k.sign.quaternion.copy(cam.quaternion); k.sign.scale.setScalar(.001 + small * shown);
    };
    const step = function* () { const dt = (yield) || G.dt || 1 / 60; draw(dt); return dt; };
    const wait = function* (s, f) { let t = 0; while (t < s) { const dt = yield* step(); t += dt; f?.(t / s, dt); } };
    const objs = []; let off = null, at99 = false, go = false, fired = false, casting = true, small = 1;
    const wobble = () => undone || (!casting && (b.state === 'stagger' || b.state === 'dead'));

    if (vis) {
      const U = k.U, d = [Math.sin(aim), Math.cos(aim)]; let lo = 1e9, hi = -1e9; for (const x of [-hx, hx]) for (const z of [-hz, hz]) { const p = (x - org.x) * d[0] + (z - org.z) * d[1]; lo = Math.min(lo, p); hi = Math.max(hi, p); }
      U.uOrg.value.set(org.x, org.z); U.uDir.value.set(d[0], d[1]); U.uMin.value = lo; U.uRng.value = hi - lo; k.last = '';
      for (const o of k.buttons) { o.visible = false; o.userData.down = false; o.userData.topM.map = o.userData.topM.emissiveMap = o.userData.up; }
      objs.push(k.floor, ...k.buttons, k.dots, k.sign); for (const o of objs) G.scene.add(o); k.dots.visible = true;
      off = G.bus.on('state', e => { if (e.to !== 'fight') for (const o of objs) G.scene.remove(o); });       // no sign hanging in somebody's death scene
    }

    // ---- the installer: runs on its own. The first one keeps him in the chair, the other two install in the background while he fights on.
    A.fork(function* () {
      try {
        l1 = 'Paneful Update'; l2 = 'Your work was not saved.'; yield* wait(.45);
        for (let s = 0; s < 3; s++) {
          const S = STAGES[s]; l1 = `Installing update ${s + 1} of 3`; l2 = s ? 'Installing in the background.' : 'Do not get up.'; pct = prog = heat = later = eject = 0; blast = -1; place(S.n, s); if (vis) for (const o of k.buttons) { const d = o.userData; d.down = false; d.topM.map = d.topM.emissiveMap = d.up; d.topM.emissive.set(0xffffff); d.topM.emissiveIntensity = .3; }
          const th = cur = A.strike({ shape: 'field', safe, at: { x: org.x, z: org.z }, r: 30, delay: S.T + .3, dmg: S.dmg, kb: 8, mark: false, fx: false, color: 0x5fa0ff, breaks: s === 2, why: s ? 'UPDATE ' + (s + 1) + ' OF 3' : 'NOT ON A BUTTON', onHit: e => A.fx('slam', e.pos, { r: 1.6, color: 0x6fb0ff }) }); th.safe = safe;
          let tick = 0, t = 0, h = 0;
          while (t < S.T && !wobble()) {
            const dt = yield* step(); t += dt; if (casting) { spin(dt); for (const q of safe) put(q); } pct = curve(t / S.T); prog = pct * 1.02; heat = Math.max(0, (t / S.T - .55) / .45) * .8;
            if (pct * 16 > tick) { tick++; A.sfx('update-tick', { rate: .8 + pct * .7, vol: .35 + pct * .3 }); }
          }
          // 99 %. Everybody knows this moment. (hold = it stays there; for 2 and 3 the same button, while you fight)
          if (!wobble()) { at99 = true; A.sfx('update-stall'); l2 = 'This may take a while.'; }
          while (!wobble() && (h < .28 || (s === 0 ? !go : h < 2.2 && G.input?.held?.('ult')))) {
            const dt = yield* step(); h += dt; if (casting) { spin(dt); for (const q of safe) put(q); } heat = .85 + .15 * Math.sin(h * 24); pct = .99; prog = 1.005 - .012 * Math.max(0, Math.sin(h * 9));
            th.hitAt = G.t + .26; th.endAt = th.hitAt + .1; if (h > .3) A.shake(.05 + h * .05, .1);
          }
          if (wobble()) { undone = true; th.cancel?.(); cur = null; break; }
          th.hitAt = G.t + .24; th.endAt = th.hitAt + .1; prog = 1.06; pct = 1; heat = 1;                // 100 %: from here it is .24 s, always
          while (G.t < th.hitAt - 1e-4) yield* step();
          blast = 0; A.sfx('update-blast'); A.shake(.75 - s * .08, .55); G.flash?.(0x9fc4ff, .3); G.hitstop?.(.06); G.bus.emit('updateBlast', { n: s + 1 }); cur = null; fired = true;
          if (vis) k.dots.visible = false;
          // 'Remind me later.' It is later. The safe place goes off too: +.5 s catches the roll, +1.15 s the second one.
          later = 1; A.sfx('err-ding'); l2 = 'You asked to be reminded.'; const D = [.5, 1.15, .5][s];
          for (const q of safe) A.strike({ shape: 'circle', at: { x: q.x, z: q.z }, r: 2.75, delay: D, dmg: 16, kb: 9, group: 'later', gap: .5, color: 0xff7a2a, fx: 'slam', sfx: 'key-slam', why: 'IT IS LATER NOW' });
          yield* wait(D); yield* wait(.55, q => { eject = q * .75; small = Math.max(.6, small - .03); }); safe.length = 0; later = eject = 0; if (!wobble()) yield* wait(.12);
        }
        if (undone) {                                                        // the most honest sentence in software
          l1 = "Couldn't complete the updates"; l2 = 'Undoing changes. Do not get up.'; A.sfx('update-undo'); G.bus.emit('updateUndo', {}); safe.length = 0; heat = 0; blast = -1;
          const p0 = pct; yield* wait(1.5, q => { undo = Math.min(1, q * 5); pct = p0 * (1 - q); prog = pct * 1.02; });
        } else { l1 = 'Restarting'; l2 = 'You can keep working. Elsewhere.'; prog = 0; pct = 1; yield* wait(1); }
        yield* wait(.4, () => { shown = Math.max(0, shown - .14); });
      } finally { off?.(); cur?.cancel?.(); for (const o of objs) G.scene.remove(o); if (vis) { k.dots.visible = true; for (const o of k.buttons) { o.userData.topM.emissive.set(0xffffff); o.userData.topM.emissiveIntensity = .3; o.rotation.set(0, 0, 0); } for (let i = 0; i < 3; i++) k.U.uBtn.value[i].set(0, 0, -9, -9); } }
    });

    // ---- the man: leans back while it installs, holds it at 99 %, puts one finger on ENTER
    try {
      const hp0 = b.hp, hurt = () => hp0 - b.hp > 60; A.track(0); b.trackRate = 0; b.armor = .5;
      A.pose('summonR', .4); A.sfx('update-start'); A.say('Now is a good time to install updates.', { voice: 'update_open' });
      let t = 0; while (t < .45) t += (yield) || G.dt; A.pose('recline', .45);
      while (!at99 && !hurt()) yield;
      if (!hurt()) { A.pose('point', .2); A.winding = true; yield* (A._holdPeak ? A._holdPeak(2.2) : A.charge(2.2)); A.winding = false; A.wound = true; }
      if (hurt()) { undone = true; casting = false; A.pose('stuck', .2); A.recover?.(); A.say('No. No, no. It was at ninety-nine.', { voice: 'update_undo' }); t = 0; while (t < 1.7) t += (yield) || G.dt; return; }
      go = true; A.pose('press', .1); while (!fired && !undone) yield;
      casting = false; A.recover?.(); A.pose('slump', .3); t = 0; while (t < .95) t += (yield) || G.dt;
    } finally { if (casting) { undone = true; casting = false; } b.armor = 1; b.trackRate = null; }
  },
};
