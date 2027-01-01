// SELECT ALL > DELETE  (s44)  slam / side, phase 2
// The button IS the giant cursor's mouse button. Hold: it drags a selection box over the employee. Let go: the box locks and a
// two-metre DELETE key comes down. The floor in the box is gone. Then the dialog asks once more ("the employee is in use. Retry?"):
// hold the button again = keep Retry pressed, let go = the piece of floor slams BACK up. That second beat is for everybody who rolled on the spot
// or ran in to punish. How a good one beats it: run over the anchor corner while it is being dragged, or roll twice, late.
import * as THREE from 'three';
import { kit } from './_kit.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const headless = typeof document === 'undefined';
const DROP = .42, BEAT2 = .46, HOLD1 = 1.15, HOLD2 = 1.0, HANG = 5.0;

const COMMON = /* glsl */`
float ln(float x,float w){ float f=abs(fract(x-.5)-.5); float aa=fwidth(x)*1.2; return (1.-smoothstep(w*.5,w*.5+aa,f))*clamp(.5/ (aa*3.+.001),0.,1.); }
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }`;

let V = null;
function view() {
  if (V || headless) return V;
  const root = new THREE.Group(); root.name = 'select_delete';
  const U = { uSize: { value: new THREE.Vector2(4, 4) }, uKey: { value: new THREE.Vector2() }, uT: { value: 0 }, uA: { value: 0 }, uLock: { value: 0 }, uReveal: { value: 0 }, uDepth: { value: 14 }, uGlow: { value: 0 }, uFlash: { value: 0 }, uH: { value: 1.1 }, uBit: { value: -1 }, uMode: { value: 0 }, uNow: { value: 0 } };
  // ── the selected piece of floor, and the shaft that is left of it
  const plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const floor = new THREE.Mesh(plane, new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    vertexShader: `uniform vec2 uSize; varying vec2 vL; varying vec3 vW; void main(){ vL=position.xz*uSize; vec4 w=modelMatrix*vec4(position.x*uSize.x,0.,position.z*uSize.y,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform vec2 uSize,uKey; uniform float uT,uA,uLock,uReveal,uDepth,uGlow,uFlash,uNow; varying vec2 vL; varying vec3 vW; ${COMMON}
    void main(){
      vec2 h=uSize*.5; vec2 dd=h-abs(vL); float e=min(dd.x,dd.y);
      float u=dd.x<dd.y? vL.y*sign(vL.x) : -vL.x*sign(vL.y);
      float ants=step(.5,fract(u*.8-uT*1.7));
      float edge=1.-smoothstep(.13,.15+fwidth(e),e), halo=exp(-e*2.4);
      float cell=max(ln(vW.x*.5,.035),ln(vW.z*.5,.035));
      float dith=mod(floor(vW.x*7.)+floor(vW.z*7.),2.);
      vec3 blue=mix(vec3(.004,.012,.24),vec3(1.5,.05,.20),uNow*uNow);
      vec3 hc=mix(vec3(.25,.7,1.4),vec3(2.2,.25,.55),uNow); vec3 col=blue*(.7+.6*dith)*(1.+.9*uLock)+cell*hc*.6+halo*hc*.75;
      float al=.74+.18*uLock;
      vec2 q=floor(vL/.5)*.5+.25; float dk=length(q-uKey)+hash(q)*1.3;
      if(uReveal>.01 && dk<uReveal){
        vec3 rd=normalize(vW-cameraPosition); rd.xz+=vec2(1e-5);
        vec2 tw=(sign(rd.xz)*h-vL)/rd.xz; float ty=uDepth/max(-rd.y,.02);
        float t=min(min(tw.x,tw.y),ty); vec3 p=vec3(vL.x,0.,vL.y)+rd*t; float dep=-p.y; vec3 s;
        if(ty<=min(tw.x,tw.y)){                       // the missing piece, down there, on its way back
          float g=max(ln(p.x*.5,.05),ln(p.z*.5,.05)); float ed=exp(-min(h.x-abs(p.x),h.y-abs(p.z))*1.6);
          s=vec3(.0,.20,.22)+g*vec3(.4,.9,1.)*.7+ed*vec3(.2,.7,1.)*.8; s*=.55+2.6*uGlow;
        } else {
          float along=tw.x<tw.y? p.z : p.x;
          float g=max(ln(along,.05),ln(dep,.05));
          s=vec3(.004,.012,.06)+g*vec3(.07,.30,1.)*1.1;
          s+=vec3(.05,.25,1.)*smoothstep(.75,1.,sin(dep*1.1+uT*7.))*.55;
          float ck=mod(floor(along*3.)+floor(dep*3.),2.); s=mix(s,mix(vec3(.16),vec3(.42),ck),smoothstep(1.0,.6,dep)*.85);   // the grey checkers of "nothing here"
        }
        s*=exp(-dep*.10);
        s+=cell*vec3(.2,.55,1.)*.55;                  // the wire they stand on
        s+=exp(-e*(5.-3.4*uNow))*mix(vec3(.3,.7,1.2),vec3(2.4,.2,.5),uNow)*(.8+uNow);
        col=s; al=1.;
      }
      float fr=smoothstep(1.1,0.,abs(dk-uReveal))*step(.01,uReveal)*step(uReveal,40.);
      col+=fr*vec3(1.6,2.,2.6);
      col=mix(col,ants>.5?vec3(1.7):vec3(.02,.03,.12),edge*.96); al=max(al,edge);
      col+=uFlash*vec3(.9,1.1,1.6);
      gl_FragColor=vec4(col,al*uA);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }));
  floor.position.y = .045; floor.frustumCulled = false; floor.renderOrder = 2;
  // ── marching ants, standing up
  const cg = new THREE.BoxGeometry(1, 1, 1); { const ix = cg.index.array, keep = []; for (const gr of cg.groups) if (gr.materialIndex !== 2 && gr.materialIndex !== 3) for (let i = gr.start; i < gr.start + gr.count; i++) keep.push(ix[i]); cg.setIndex(keep); cg.clearGroups(); }
  const curtain = new THREE.Mesh(cg, new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `uniform vec2 uSize; uniform float uH; varying float vU,vY; void main(){ vec3 p=vec3(position.x*uSize.x,(position.y+.5)*uH,position.z*uSize.y); vU=abs(normal.x)>.5?position.z*uSize.y*sign(normal.x):-position.x*uSize.x*sign(normal.z); vY=position.y+.5; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    fragmentShader: `uniform float uT,uA,uLock,uReveal,uNow; varying float vU,vY; void main(){ float d=step(.5,fract(vU*.8-uT*1.7)); float a=pow(clamp(1.-vY,0.,1.),1.7); vec3 c=mix(vec3(.05,.30,1.),vec3(.9,1.2,1.6),d); c=mix(c,vec3(2.4,.22,.55),uNow); gl_FragColor=vec4(c*(1.+uLock),a*(.25+.6*d)*uA); }` }));
  curtain.frustumCulled = false; curtain.renderOrder = 3;
  // ── what a deleted floor is made of
  const bg = new THREE.InstancedBufferGeometry(); { const b = new THREE.BoxGeometry(1, 1, 1); bg.index = b.index; bg.setAttribute('position', b.attributes.position); bg.setAttribute('normal', b.attributes.normal);
    const n = 340, c = new Float32Array(n * 2), s = new Float32Array(n * 4); for (let i = 0; i < n; i++) { c[i * 2] = Math.random() - .5; c[i * 2 + 1] = Math.random() - .5; for (let k = 0; k < 4; k++) s[i * 4 + k] = Math.random(); }
    bg.setAttribute('aC', new THREE.InstancedBufferAttribute(c, 2)); bg.setAttribute('aS', new THREE.InstancedBufferAttribute(s, 4)); bg.instanceCount = n; }
  const bits = new THREE.Mesh(bg, new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: `uniform vec2 uSize,uKey; uniform float uBit,uMode; attribute vec2 aC; attribute vec4 aS; varying vec3 vC; varying vec3 vN;
    void main(){ vec2 c=aC*uSize; vec2 o2=c-uKey; float dk=length(o2); float t=uBit-(uMode<.5?dk*.02:0.); float s=.14+.42*aS.x*aS.x; vec3 o=vec3(c.x,.05,c.y);
      if(uBit<0.||t<0.||(uMode<.5&&dk<2.3)) s=0.;
      if(uMode<.5){ o.y+=(4.+11.*aS.y)*t-2.6*t*t; o.xz+=o2/(dk+.3)*t*(1.+5.*aS.z); s*=1.-smoothstep(.3+.3*aS.w,.65+.6*aS.w,t); }
      else { o.y+=(5.+9.*aS.y)*t-13.*t*t; o.xz+=(aS.zw-.5)*t*7.; s*=step(-.1,o.y)*(1.-smoothstep(.5,1.,t)); }
      float a=t*(3.+9.*aS.w)+aS.z*6., b=t*(2.+6.*aS.z); mat2 r1=mat2(cos(a),-sin(a),sin(a),cos(a)), r2=mat2(cos(b),-sin(b),sin(b),cos(b));
      vec3 p=position*s, n=normal; p.xz=r1*p.xz; n.xz=r1*n.xz; p.xy=r2*p.xy; n.xy=r2*n.xy; vN=n;
      vC=aS.y>.8?vec3(1.5,1.7,2.1):(aS.y>.45?vec3(.03,.2,1.5):vec3(.0,.42,.46));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(o+p,1.); }`,
    fragmentShader: `varying vec3 vC,vN; void main(){ float l=.45+.55*max(0.,dot(normalize(vN),normalize(vec3(.3,.9,.4)))); gl_FragColor=vec4(vC*l,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }));
  bits.frustumCulled = false; bits.visible = false;
  // ── the piece of floor when it is back, a hand's breadth too high
  const slab = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.ShaderMaterial({ uniforms: U,
    vertexShader: `varying vec3 vW,vN,vP; void main(){ vP=position; vN=normal; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform float uFlash,uT; varying vec3 vW,vN,vP; ${COMMON} void main(){ vec3 c; if(vN.y>.5){ float g=max(ln(vW.x*.5,.05),ln(vW.z*.5,.05)); c=vec3(0.,.17,.19)+g*vec3(.35,.9,1.)*1.1; vec2 d=.5-abs(vP.xz); c+=exp(-min(d.x,d.y)*26.)*vec3(.3,.8,1.4);} else c=mix(vec3(.0,.03,.16),vec3(.12,.6,1.5),smoothstep(-.5,.5,vP.y)); c+=uFlash*vec3(.9,1.2,1.7); gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }));
  slab.visible = false;
  // ── the key
  const key = new THREE.Group(), KW = 4.3, KH = 2.3, KD = 3.3;
  const kg = new RoundedBoxGeometry(1, 1, 1, 5, .1); { const p = kg.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + .5, k = 1 - .23 * Math.pow(y, 1.15), x = p.getX(i), z = p.getZ(i); const dish = y > .9 ? .05 * (1 - Math.min(1, (x * x + z * z) * 3.4)) : 0; p.setXYZ(i, x * k * KW, (y - dish) * KH, z * k * KD); } kg.computeVertexNormals(); }
  const cap = new THREE.Mesh(kg, new THREE.MeshStandardMaterial({ color: 0xd9d2bd, roughness: .42, metalness: .02, emissive: 0x4a463a, emissiveIntensity: .8 })); cap.castShadow = true; key.add(cap);
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(KW * 1.06, .22, KD * 1.08), new THREE.MeshStandardMaterial({ color: 0x17161a, roughness: .7 })); skirt.position.y = .02; key.add(skirt);
  const lab = kit.text('Delete', { size: 1.25, color: '#1b1a18', font: 'Arial, Helvetica, sans-serif', weight: 700 }); lab.position.set(0, KH * .47, KD * .5 - KD * .115 * .47 + .035); lab.rotation.x = -Math.atan(KD * .115 / KH); key.add(lab);
  const lab2 = kit.text('Delete', { size: .95, color: '#1b1a18', font: 'Arial, Helvetica, sans-serif', weight: 700 }); lab2.position.set(-.45, KH + .03 - .04, -.35); lab2.rotation.x = -Math.PI / 2; key.add(lab2);
  key.visible = false;
  // ── the arrow: its tip stands on the floor
  const cursor = new THREE.Group(), arrow = kit.cursor(3.6); arrow.rotation.z = Math.PI - .42; cursor.add(arrow); cursor.visible = false;
  const tag = kit.text('1 employee selected', { size: .62, color: '#000', bg: '#ffffcc', font: 'Tahoma, Verdana, sans-serif', weight: 500 }); tag.visible = false;
  // ── the eight handles of a selection, and the dotted frame of a selected icon
  const hand = new THREE.InstancedMesh(new THREE.BoxGeometry(.34, .34, .34), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.7, 2.1) }), 8); hand.frustumCulled = false;
  const sel = new THREE.Group(), fr = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 2.5), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vP; void main(){ vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uT; varying vec2 vP; void main(){ vec2 h=vec2(.95,1.25)-abs(vP); float e=min(h.x,h.y); float u=h.x<h.y?vP.y*sign(vP.x):-vP.x*sign(vP.y); float d=step(.5,fract(u*3.-uT*2.)); float k=step(e,.055); float dt=mod(floor(gl_FragCoord.x*.5)+floor(gl_FragCoord.y*.5),2.); gl_FragColor=vec4(mix(vec3(.02,.12,1.1),vec3(1.8),k*d),k*(.35+.65*d)+(1.-k)*dt*.34); }` }));
  fr.position.y = 1.2; sel.add(fr); sel.visible = false; sel.renderOrder = 4; fr.renderOrder = 4;
  root.add(floor, curtain, bits, slab, key, cursor, tag, hand, sel);
  V = { hand, sel, fr, names: new Map(), root, U, floor, curtain, bits, slab, key, cap, cursor, arrow, tag, KH, dlg: null, KW, KD };
  return V;
}
const esc = s => String(s || 'EMPLOYEE').split(' ')[0].toUpperCase().slice(0, 14);
// the dialog knows what really happened. One is drawn per frame while the arrow is still falling, so nothing stutters
const SAYS = {
  miss: n => ({ title: 'Error Deleting Employee', body: `Cannot delete ${n}: the employee is in use by another department.`, buttons: ['Retry', 'Cancel'], icon: 'x' }),
  hit: n => ({ title: 'Confirm Employee Delete', body: `${n} has been moved to the alumni network. Undo?`, buttons: ['Undo', 'Cancel'], icon: '!' }),
  none: n => ({ title: 'Delete', body: `0 employees deleted. 1 floor deleted. Is that what you wanted?`, buttons: ['Retry', 'No'], icon: '!' }),
  heal: n => ({ title: 'Unsaved Coffee', body: `${n} was drinking. Unsaved coffee could not be recovered.`, buttons: ['Undo', 'Cancel'], icon: 'x' }),
  again: n => ({ title: 'Error Deleting Employee', body: `${n} cannot be deleted. ${n} seems to have read the documentation.`, buttons: ['Retry', 'Retry'], icon: 'x' }),
};
const dialog = (name, k) => kit.win({ w: 6.2, h: 2.5, ...SAYS[k](name) });

// (these exact texts have a recorded voice)
const L1 = ["Congratulations. You've been selected.", 'You have been selected. It is not a promotion.', 'Selecting you.'];
const L2 = ["This can't be undone.", 'Confirm employee delete.', 'This is not a layoff. This is free space.'];
const OUT = { hit: 'Document deleted.', miss: 'Error deleting employee.', none: 'Zero employees deleted. Hm.', heal: 'Unsaved coffee.', again: 'Error deleting employee.' };
let turn = 0, misses = 0;
const M4 = new THREE.Matrix4();

export default {
  id: 'select_delete', name: 'SELECT ALL, DELETE', phase: 2, btn: 'heavy', dir: 's', cd: 8, move: .35,
  desc: 'Drag a box around them, press Delete. Then put the floor back.',
  tip: 'HOLD drags a bigger box, let go = the Delete key falls. HOLD again on Retry = you decide when the floor slams back up. Catches everyone who rolled on the spot.',
  prewarm(G) { return G.headless ? null : view()?.root || null; },
  *run(G, b, A) {
    const e = A.target || G.emp, v = view(), U = v && v.U, n = turn++, me = this;
    const H = { x: G.arena.hx, z: G.arena.hz };
    const ep = () => (e && e.pos) || { x: b.pos.x + Math.sin(b.yaw) * 7, z: b.pos.z + Math.cos(b.yaw) * 7 };
    let p = ep();
    // the box is anchored behind them and pulled over them, towards the boss
    const rx = p.x - b.pos.x, rz = p.z - b.pos.z, sx = Math.abs(rx) < 1.2 ? (n & 1 ? 1 : -1) : Math.sign(rx), sz = Math.abs(rz) < 1.2 ? (n & 1 ? -1 : 1) : Math.sign(rz);
    const ax = clamp(p.x + sx * 3.6, -H.x, H.x), az = clamp(p.z + sz * 3.6, -H.z, H.z);
    let cx = ax, cz = az, x0, x1, z0, z1, w = 1, l = 1, mx = ax, mz = az, st = 0, dlg = null, D = null, by = 0, kx = 0, kz = 0, h = 0, all = false, inside = false;
    const box = min => { x0 = Math.min(ax, cx); x1 = Math.max(ax, cx); z0 = Math.min(az, cz); z1 = Math.max(az, cz);
      if (min) { const px = Math.max(0, min - (x1 - x0)) / 2, pz = Math.max(0, min - (z1 - z0)) / 2; x0 -= px; x1 += px; z0 -= pz; z1 += pz; }
      w = Math.max(.05, x1 - x0); l = Math.max(.05, z1 - z0); mx = (x0 + x1) / 2; mz = (z0 + z1) / 2; };
    const put = () => { if (!v) return; U.uSize.value.set(w, l); for (const o of [v.floor, v.curtain, v.bits]) { o.position.x = mx; o.position.z = mz; }
      let i = 0; for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) if (a || c) { M4.makeTranslation(mx + a * w / 2, .17, mz + c * l / 2); v.hand.setMatrixAt(i++, M4); } v.hand.instanceMatrix.needsUpdate = true; };
    // the key hangs BEHIND them, seen from the boss: it never hides them
    const aim = () => { p = ep(); by = Math.atan2(p.x - b.pos.x, p.z - b.pos.z); const hw = Math.max(0, w / 2 - 1.4), hl = Math.max(0, l / 2 - 1.2); kx = clamp(p.x + Math.sin(by) * 3.1 - mx, -hw, hw); kz = clamp(p.z + Math.cos(by) * 3.1 - mz, -hl, hl); };
    if (v) {
      v.bits.visible = v.slab.visible = v.tag.visible = v.sel.visible = false; v.cursor.visible = v.hand.visible = true; v.arrow.rotation.z = Math.PI - .42; v.arrow.scale.setScalar(3.6);
      v.key.visible = false; v.key.rotation.set(0, 0, 0);
      U.uA.value = 0; U.uLock.value = 0; U.uReveal.value = 0; U.uDepth.value = 14; U.uGlow.value = 0; U.uFlash.value = 0; U.uNow.value = 0; U.uBit.value = -1; U.uH.value = 1.7;
      box(); put(); A.add(v.root);
      try { const nm = esc(e && (e.name || e.def?.name)); if (!v.names.has(nm)) { const d = {}; d.label = kit.text(' ' + nm + '.EXE ', { size: .46, color: '#ffffff', bg: '#0000a8', font: 'Tahoma, Verdana, sans-serif', weight: 500 }); v.names.set(nm, d); }
        D = v.names.get(nm); D.nm = nm; for (const k in SAYS) if (D[k]) D[k].visible = false; D.label.position.set(0, -.28, .02); D.label.visible = true; v.fr.add(D.label); v.fr.children.forEach(c => { c.visible = c === D.label; }); D.label.position.y = -1.52; } catch (er) { D = null; }
    }
    const frame = () => { if (!v) return; U.uT.value += G.dt; U.uFlash.value *= Math.exp(-G.dt * 9); if (U.uBit.value >= 0) U.uBit.value += G.dt;
      const c = G.camera.position; v.cursor.rotation.y = Math.atan2(c.x - v.cursor.position.x, c.z - v.cursor.position.z);
      if (v.sel.visible) { const q = ep(); v.sel.position.set(q.x, .35, q.z); v.sel.rotation.y = Math.atan2(c.x - q.x, c.z - q.z); } };
    const hang = k => { if (!v) return; aim(); v.key.visible = true; const q = Math.min(1, k * 5), s = q * (1 + .18 * Math.sin(q * Math.PI)); v.key.scale.set(s, s, s); v.key.rotation.set(.16, by + Math.PI, Math.sin(h * 31) * .012 * (1 + h * 2)); const tx = mx + kx, tz = mz + kz, f = k < .05 ? 1 : .2; v.key.position.x += (tx - v.key.position.x) * f; v.key.position.z += (tz - v.key.position.z) * f; v.key.position.y = HANG + (1 - q) * 2.5 + Math.min(.9, h * .7); };

    // ── 1. the arrow comes down behind them. ── 2. the button is down: it drags. Hold = bigger
    A.winding = true; A.pose('point', .4); A._track = 2.2; b.trackRate = 2.2; A.say(L1[n % L1.length]); A.sfx('clip-rise', { vol: .6 });
    for (let t = 0; t < .4; t += G.dt) { const k = t / .4; if (v) { v.cursor.position.set(ax, .1 + 8 * Math.pow(1 - k, 2.2), az); U.uA.value = k * .6; if (D) for (const q in SAYS) if (!D[q]) { D[q] = dialog(D.nm, q); D[q].visible = false; break; } frame(); } yield; }
    A.sfx('select-lock', { pos: { x: ax, y: 0, z: az } }); A.sfx('select-drag', { pos: { x: ax, y: 0, z: az } }); if (v) { v.arrow.scale.setScalar(2.9); v.tag.visible = true; }
    const drag = () => {
      p = ep(); const m = 3.4 + 4.6 * h, sp = (11 + 9 * h) * G.dt;
      const gx = clamp((p.x - ax) * sx > .3 ? p.x + sx * m : p.x - sx * m, -H.x, H.x), gz = clamp((p.z - az) * sz > .3 ? p.z + sz * m : p.z - sz * m, -H.z, H.z);
      const dx = gx - cx, dz = gz - cz, d = Math.hypot(dx, dz) || 1, s = Math.min(1, sp / d); cx += dx * s; cz += dz * s; box();
      const was = inside; inside = Math.abs(p.x - mx) < w / 2 && Math.abs(p.z - mz) < l / 2; if (inside && !was) A.sfx('select-lock', { vol: .35, rate: 1.7 });
      if (v) { put(); U.uA.value = Math.min(1, U.uA.value + G.dt * 4); const q = v.arrow.scale.x; v.arrow.scale.setScalar(q + (3.6 - q) * .15); v.sel.visible = inside;
        v.cursor.position.set(cx, .1 + Math.abs(Math.sin(h * 22)) * .05, cz); v.tag.position.set(cx, 4.7, cz); v.tag.rotation.y = v.cursor.rotation.y; U.uH.value = 1.7 + h * .6; hang(h); frame(); }
      if (h > 1.35 && !all) { all = true; A.say('Select all.'); A.sfx('select-all'); }
      h += G.dt; };
    while (h < .5) { drag(); yield; }
    yield* A._holdPeak(HOLD1, drag);
    A.winding = false; A.wound = true; A._track = 0; b.trackRate = 0;
    // ── 3. let go: locked. The key is on its way
    box(6); put(); aim();
    let got = false, drank = false; const face = by + Math.PI, y0 = v ? v.key.position.y : HANG;
    A.pose('slam', DROP); A.say(L2[n % L2.length]); A.sfx('select-lock');
    A.strike({ shape: 'line', at: { x: mx, z: z0 }, yaw: 0, len: l, w, delay: DROP, dmg: 30, kb: 7, mark: false, breaks: true, fx: false, why: 'SELECTED', onHit: () => { got = true; } });
    const wasIn = inside; if (wasIn && e && e.state === 'heal') drank = true;
    if (v) { U.uLock.value = 1; U.uFlash.value = .9; v.tag.visible = false; v.arrow.scale.setScalar(2.7); }
    let rang = false;
    for (let t = 0; t < DROP - 1e-4; t += G.dt) { const k = Math.min(1, t / DROP), f = k < .4 ? -.28 * Math.sin(k / .4 * Math.PI) : Math.pow((k - .4) / .6, 2.6); if (!rang && DROP - t < .1) { rang = true; A.sfx('select-delete', { pos: { x: mx, y: 0, z: mz } }); }
      if (v) { v.key.scale.set(1, 1, 1); v.key.position.set(mx + kx, Math.max(0, y0 * (1 - f)), mz + kz); v.key.rotation.x = .16 * (1 - k); v.key.rotation.z = 0; v.cursor.position.y = .1 + 5.5 * Math.max(0, k - .3); U.uLock.value = .6 + .4 * Math.sin(t * 46); U.uNow.value = k; frame(); } yield; }
    // ── 4. DELETE
    A.shake(.8, .4); G.hitstop(.08); G.flash?.(0xbfe6ff, .25); A.fx('slam', { x: mx + kx, y: 0, z: mz + kz }, { r: 4, color: 0xbfe6ff });
    const dpos = { x: mx + kx + Math.sin(by) * 1.4, y: 4.4, z: mz + kz + Math.cos(by) * 1.4 };
    if (v) { U.uKey.value.set(kx, kz); U.uFlash.value = 1.2; U.uMode.value = 0; U.uBit.value = 0; U.uNow.value = 0; v.bits.visible = true; U.uDepth.value = 16; v.sel.visible = false; v.hand.visible = false; }
    const hole = A.zone({ at: { x: mx, z: mz }, r: Math.min(w, l) * .46, dur: BEAT2 + HOLD2, slow: .55, mark: false });
    const open = dt => { st += dt; if (!v) return; U.uReveal.value = Math.min(60, st * 40 * (1 + st * 4)); U.uH.value = 1.7 * Math.max(.2, 1 - st * 2);
      const y = st < .07 ? -1.15 * (st / .07) : st < .2 ? -1.15 + .9 * Math.sin((st - .07) / .13 * 1.57) : -.25 - Math.pow((st - .2) * 3.6, 2.4); v.key.position.y = y; if (y < -3) v.key.visible = false;
      if (D && st > .09) { if (!dlg) { const how = got ? (drank ? 'heal' : 'hit') : !wasIn ? 'none' : misses++ % 3 === 2 ? 'again' : 'miss'; dlg = D[how] || D.miss; if (!dlg) { D = null; return; } if (n % 2 || how !== 'miss') A.say(OUT[how]); A.add(dlg); dlg.visible = true; dlg.position.set(dpos.x, dpos.y, dpos.z); dlg.rotation.set(-.12, face, 0); A.sfx('ui-error', { vol: .6 }); }
        const s = Math.min(1, (st - .09) / .1); dlg.scale.setScalar(.2 + .8 * s * (1 + .14 * Math.sin(s * Math.PI))); }
      // the arrow turns over and flies to the left button of the dialog
      const k = Math.min(1, st / .28), bx = dpos.x - Math.cos(face) * 1.1 + Math.sin(face) * .4, bz = dpos.z + Math.sin(face) * 1.1 + Math.cos(face) * .4;
      v.cursor.position.x += (bx - v.cursor.position.x) * k; v.cursor.position.z += (bz - v.cursor.position.z) * k; v.cursor.position.y += (dpos.y - .86 - v.cursor.position.y) * k; v.arrow.rotation.z = (Math.PI - .42) * Math.pow(1 - k, 2);
      frame(); };
    // ── 5. "Retry?" The button of the dialog is down as long as yours is; it goes off when you let go
    A.pose('question', .2);
    const th = A.strike({ shape: 'line', at: { x: mx, z: z0 }, yaw: 0, len: l, w, delay: BEAT2, dmg: 16, kb: 6, mark: false, breaks: true, fx: false, why: 'RETRY' });
    let h2 = 0, d0 = 16, rel = -1; const SPAN = .3; rang = false;
    if (!A.holding) { A.sfx('select-restore', { pos: { x: mx, y: 0, z: mz }, rate: 1.62 }); rang = true; }
    while (G.t < th.hitAt - 1e-4) {
      if (rel < 0 && A.holding && h2 < HOLD2 && st > .08) { h2 += G.dt; th.hitAt = Math.max(th.hitAt, G.t + SPAN); th.endAt = th.hitAt + .1; A._held = h2;
        if (v) { v.arrow.scale.setScalar(1.9); U.uDepth.value += ((3 + Math.sin(h2 * 38) * .14) - U.uDepth.value) * .16; U.uGlow.value += (.45 - U.uGlow.value) * .1; d0 = U.uDepth.value; } }
      else if (h2 > 0 && rel < 0) { rel = G.t; G.bus.emit('release', { id: me.id, held: h2, atk: me }); A.pose('raise', .16); if (v) { U.uFlash.value = .5; v.arrow.scale.setScalar(2.6); } if (!rang) { rang = true; A.sfx('select-restore', { pos: { x: mx, y: 0, z: mz }, rate: 2.4 }); } }
      if (v && (rel >= 0 || h2 === 0)) { const left = clamp((th.hitAt - G.t) / (h2 ? SPAN : BEAT2), 0, 1); U.uDepth.value = Math.max(.02, d0 * (1 - Math.pow(1 - left, 2))); U.uGlow.value = .3 + (1 - left) * 1.3; U.uNow.value = (1 - left) * .8; const q = v.arrow.scale.x; v.arrow.scale.setScalar(q + (2.6 - q) * .2); }
      open(G.dt); yield;
    }
    if (hole) { hole.dead = true; }
    // ── 6. and it is back
    if (got || h2 > .15) A.say('Undo.'); A.pose('strike', .1); A.shake(.65, .35); G.hitstop(.06); A.fx('slam', { x: mx, y: 0, z: mz }, { r: Math.min(w, l) * .5, color: 0x39d0d8 });
    if (v) { U.uReveal.value = 0; U.uLock.value = 0; U.uNow.value = 0; U.uFlash.value = 1; U.uMode.value = 1; U.uBit.value = 0; v.slab.visible = true; v.slab.scale.set(w, .9, l); v.key.visible = false; }
    // ── 7. he has to put himself together again: this is the opening
    let slumped = false;
    for (let t = 0; t < 1.15; t += G.dt) {
      if (t > .16 && !slumped) { slumped = true; A.pose('slump', .35); }
      if (v) { const y = .95 * Math.exp(-t * 6.5) * Math.abs(Math.cos(t * 12)); v.slab.position.set(mx, y - .45, mz); if (t > .5) v.slab.visible = false; U.uA.value = Math.max(0, 1 - t * 2.4);
        if (dlg) { const s = Math.max(.001, 1 - Math.max(0, t - .3) * 7); dlg.scale.set(s, s * s, s); if (s < .02) dlg.visible = false; }
        v.cursor.position.y += t * t * .9; if (t > .8) v.cursor.visible = false; frame(); }
      yield;
    }
  },
};
