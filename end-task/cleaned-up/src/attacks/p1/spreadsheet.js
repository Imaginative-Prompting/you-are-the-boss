// PIVOT TABLE (s25). The floor IS the layoff spreadsheet.
//  1 banded ROWS erupt as a 90s 3-D bar chart, then the rows in between (catches the roll)
//  2 he pivots on the chair: rows become COLUMNS, and the sheet gets re-sorted: every row slides, with whoever stands on it
//  3 SHARE PRICE goes up, MORALE goes down: two trend lines cross on the target, the second one off the beat
//  4 the finisher is the player's: HOLD = drag the fill handle (stick = where to), let go = #REF!, that part of the floor no longer exists
import * as THREE from 'three';

const NC = 10, NR = 10, N = NC * NR;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
let V = null;
let uses = 0;

// ───────────────────────────────────────────── the sheet as numbers (also runs without a screen)
const sheet = G => {
  const hx = G.arena.hx, hz = G.arena.hz;
  return { hx, hz, cw: hx * 2 / NC, ch: hz * 2 / NR };
};
const colOf = (S, s, x) => clamp(Math.floor((x * s + S.hx) / S.cw), 0, NC - 1);
const rowOf = (S, s, z) => clamp(Math.floor((z * s + S.hz) / S.ch), 0, NR - 1);
const cx = (S, s, c) => s * (-S.hx + c * S.cw);      // c in cells (.5 = middle)
const cz = (S, s, r) => s * (-S.hz + r * S.ch);

const TXT = {
  dept: ['LEGAL', 'FACILITIES', 'I.T.', 'SALES', 'ACCOUNTS', 'Q.A.', 'SUPPORT', 'KERNEL', 'FOUNDING'],
  sev: ['1 MUG', 'TOTE BAG', 'APPLAUSE', '$0.00', 'A REFERENCE*', '1 PEN', 'EXPOSURE', 'PIZZA', '$0.00'],
  mor: ['97', '64', '41', '30', '12', '3', '1', '0', '#NUM!'],
  stap: ['RETURNED', 'MISSING', 'RETURNED', 'RED ONE', 'MISSING', 'EVIDENCE', 'RETURNED', 'RED ONE', 'ORIGINAL'],
  note: ['cc: LEGAL', 'has keys', 'has passwords', 'cries', 'knows', 'told you so', 'on hold', 'WROTE THIS', 'do not open'],
  head: ['NAME', 'DEPT', 'YEARS', 'SALARY', 'SEVERANCE', 'MORALE', 'STAPLER', 'PARKING', 'STATUS', 'NOTES'],
};

function build(G) {
  const S = sheet(G), W = S.hx * 2, D = S.hz * 2;
  const root = new THREE.Group(); root.name = 'pivot-table';
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const tex = c => { const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; return t; };

  // text of the whole sheet: white on black, the shader tints it
  const tc = cv(1500, 1150), tg = tc.getContext('2d'), tt = tex(tc);
  const cwp = tc.width / NC, chp = tc.height / NR;
  let key = '';
  const drawText = () => {
    const nk = (G.run?.index ?? 0) + '|' + (G.run?.list?.length ?? 0) + '|' + (G.run?.list?.[0]?.id || ''); if (nk === key) return; key = nk;
    tg.fillStyle = '#000'; tg.fillRect(0, 0, tc.width, tc.height);
    const list = (G.run?.list?.length ? G.run.list : G.employees || []).slice(0, NR - 1), at = G.run?.index ?? 0;
    const put = (t, c, r, al = 'left', w = 600, a = 1, size = 23) => {
      tg.globalAlpha = a; tg.font = `${w} ${size}px "Segoe UI",Tahoma,Verdana,Arial,sans-serif`; tg.fillStyle = '#fff'; tg.textAlign = al; tg.textBaseline = 'middle';
      t = String(t ?? ''); while (t.length > 3 && tg.measureText(t).width > cwp - 18) t = t.slice(0, -2) + '…'.slice(0, 1);
      tg.fillText(t, al === 'left' ? c * cwp + 11 : al === 'right' ? (c + 1) * cwp - 11 : (c + .5) * cwp, (r + .5) * chp); tg.globalAlpha = 1;
    };
    TXT.head.forEach((h, c) => { tg.fillStyle = '#3c3c3c'; tg.fillRect(c * cwp + 3, 3, cwp - 6, chp - 6); put(h, c, 0, 'center', 800, 1, 22); });
    for (let i = 0; i < NR - 1; i++) {
      const e = list[i], r = i + 1, gone = i < at, now = i === at;
      put((e?.name || '—').toUpperCase(), 0, r, 'left', 800, 1, 23);
      put(e?.dept || TXT.dept[i], 1, r, 'left', 500, .8);
      put(e?.years ?? i * 3, 2, r, 'right', 600, .9, 30);
      put('TOO MUCH', 3, r, 'right', 500, .7);
      put(TXT.sev[i], 4, r, 'right', 600, .85);
      put(TXT.mor[i], 5, r, 'right', 600, .9, 30);
      put(TXT.stap[i], 6, r, 'left', 500, .7);
      put('REVOKED', 7, r, 'left', 500, .7);
      put(gone ? 'TERMINATED' : now ? 'IN PROGRESS' : 'SCHEDULED', 8, r, 'left', 800, 1, 21);
      put(TXT.note[i], 9, r, 'left', 500, .7);
      if (gone) { tg.strokeStyle = '#fff'; tg.lineWidth = 3; tg.globalAlpha = .8; tg.beginPath(); tg.moveTo(8, (r + .5) * chp); tg.lineTo(cwp * 8 - 12, (r + .5) * chp); tg.stroke(); tg.globalAlpha = 1; }
    }
    tt.needsUpdate = true;
  };
  // one cell that says #REF!
  const rc = cv(256, 192), rg = rc.getContext('2d'); rg.fillStyle = '#000'; rg.fillRect(0, 0, 256, 192);
  rg.font = '900 74px Tahoma,Verdana,Arial,sans-serif'; rg.textAlign = 'center'; rg.textBaseline = 'middle'; rg.fillStyle = '#fff'; rg.fillText('#REF!', 128, 100);
  const rt = tex(rc);

  const data = new Uint8Array(N * 4), ct = new THREE.DataTexture(data, NC, NR, THREE.RGBAFormat); ct.needsUpdate = true;
  const U = {
    uText: { value: tt }, uRef: { value: rt }, uCell: { value: ct }, uTime: { value: 0 }, uReveal: { value: 0 }, uAlpha: { value: 1 }, uShift: { value: 0 },
    uOrg: { value: new THREE.Vector2() }, uCS: { value: new THREE.Vector2(S.cw, S.ch) }, uSel: { value: new THREE.Vector4(0, 0, 0, 0) }, uSelA: { value: 0 }, uHot: { value: 0 }, uHole: { value: new THREE.Vector4(0, 0, 0, 0) },
  };
  const floorMat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    vertexShader: `varying vec2 vUv; varying vec3 vW; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `
      uniform sampler2D uText,uRef,uCell; uniform float uTime,uReveal,uAlpha,uShift,uSelA,uHot; uniform vec2 uOrg,uCS; uniform vec4 uSel,uHole; varying vec2 vUv; varying vec3 vW;
      const vec2 NCR=vec2(${NC}.,${NR}.);
      float ln(float f,float w,float px){ float d=min(f,1.-f); return 1.-smoothstep(w,w+px*1.3,d); }
      void main(){
        vec2 g=vec2(vUv.x,1.-vUv.y)*NCR; vec2 px=max(fwidth(g),vec2(.0005));
        vec2 cell=clamp(floor(g),vec2(0.),NCR-1.); vec2 f=g-cell;
        float dir=mod(cell.y,2.)<.5?1.:-1.; float gx=g.x-uShift*dir; float fx=fract(gx);
        vec4 c=texture2D(uCell,(cell+.5)/NCR);
        vec2 cw=(cell+.5-NCR*.5)*uCS;                                   // middle of the cell, metres
        float dc=length((g-NCR*.5)*uCS-uOrg); float dq=mix(length(cw-uOrg),dc,.35);
        float rev=1.-smoothstep(uReveal-1.6,uReveal,dq), front=exp(-abs(dq-uReveal+.6)*1.1)*step(uReveal,60.);
        float lx=ln(fx,.006,px.x), ly=ln(f.y,.008,px.y); float line=max(lx,ly);
        float txt=texture2D(uText,vec2(gx/NCR.x,1.-g.y/NCR.y)).r;
        float rtx=texture2D(uRef,vec2(f.x,1.-f.y)).r;
        vec3 ink=vec3(.42,.95,.72);
        vec3 col=ink*line*.62+ink*txt*.55+ink*.018;
        // coming: an amber square grows in the cell, when it fills the cell it goes off
        float m=max(abs(f.x-.5),abs(f.y-.5))*2.; float on=step(.004,c.r);
        float fill=on*(1.-smoothstep(c.r,c.r+.03,m)), rim=on*smoothstep(.86,.95,m);
        float hatch=.72+.28*step(.5,fract((f.x*uCS.x+f.y*uCS.y)*1.4-uTime*1.2));
        vec3 amber=vec3(1.,.46,.09);
        col+=amber*(fill*(.34+.62*c.r)*hatch+rim*(.9+1.3*c.r)+on*.07);
        col=mix(col,col*.35+vec3(1.,.95,.85)*txt*.9,fill*.4);
        // now
        col+=vec3(1.,.70,.34)*c.g*(.5+1.5*smoothstep(.6,1.,m));
        // it hurt: embers
        col+=vec3(1.,.20,.05)*c.b*(.10+.9*line+.5*txt);
        // #REF!
        float rf=c.a; vec3 red=vec3(1.,.07,.05);
        col=mix(col,red*(.32+.4*line+rtx*2.6)*(.8+.2*sin(uTime*34.)),rf);
        // the selection: marching ants and the little square everybody has dragged
        vec2 p=g*uCS, a=uSel.xy*uCS, b=uSel.zw*uCS; vec2 q=abs(p-(a+b)*.5)-(b-a)*.5; float sd=max(q.x,q.y);
        float ants=step(.42,fract((p.x+p.y)*.42-uTime*2.4));
        vec3 sel=mix(vec3(.75,1.,.88),vec3(1.,.25,.12),uHot);
        col+=sel*uSelA*((1.-smoothstep(.09,.15,abs(sd)))*(.5+2.1*ants)+(1.-smoothstep(-.4,0.,sd))*0.+step(sd,0.)*.10);
        vec2 h=abs(p-b); float hd=max(h.x,h.y); col+=uSelA*(1.-smoothstep(.34,.38,hd))*vec3(2.6)*(hd>.26?.25:1.);
        if(uHole.z>uHole.x&&vW.x>uHole.x&&vW.x<uHole.z&&vW.z>uHole.y&&vW.z<uHole.w) col*=.0;      // there is no floor here any more
        col=col*rev+ink*front*(.25+1.6*line+1.2*txt);
        gl_FragColor=vec4(col*uAlpha,1.);
      }` });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat); floor.rotation.x = -Math.PI / 2; floor.position.y = .03; floor.renderOrder = 3;
  const flip = new THREE.Group(); flip.add(floor); root.add(flip);

  // 3-D bars, like the chart wizard made them
  const bg = new THREE.BoxGeometry(1, 1, 1); bg.translate(0, .5, 0);
  const barMat = new THREE.ShaderMaterial({
    fog: false, transparent: false,
    vertexShader: `attribute vec3 aCol; attribute float aGlow; varying vec3 vN,vC,vV; varying float vY,vG,vH; varying vec2 vB;
      void main(){ vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vN=normal; vC=aCol; vG=aGlow; vY=position.y; vH=length(instanceMatrix[1].xyz); vV=normalize(cameraPosition-w.xyz); vB=uv; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `varying vec3 vN,vC,vV; varying float vY,vG,vH; varying vec2 vB;
      void main(){ vec3 n=normalize(vN); float l=n.y>.5?1.05:(abs(n.z)>.5?.5:.27); vec2 e=min(vB,1.-vB); float ed=1.-smoothstep(.0,.045,min(e.x,e.y));
        float gr=mix(.35,1.,vY); float bands=n.y>.5?1.:.86+.14*step(.08,fract(vY*vH*1.0)); float rim=pow(1.-max(dot(n,vV),0.),3.);
        vec3 c=vC*l*gr*bands+vC*ed*1.5+vC*rim*.6+vec3(1.,.72,.38)*vG*(pow(1.-vY,2.)*3.+ed*2.+.35);
        gl_FragColor=vec4(c,1.); }` });
  const bars = new THREE.InstancedMesh(bg, barMat, N); bars.frustumCulled = false; bars.count = 0; bars.renderOrder = 2;
  const aCol = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3), aGlow = new THREE.InstancedBufferAttribute(new Float32Array(N), 1);
  bg.setAttribute('aCol', aCol); bg.setAttribute('aGlow', aGlow); bars.instanceMatrix.setUsage(THREE.DynamicDrawUsage); root.add(bars);

  // the hole: a flat quad that looks 14 m deep (interior mapping). Under the office there is only blue.
  const HU = { uHalf: { value: new THREE.Vector2(1, 1) }, uDrop: { value: 0 }, uTime: U.uTime, uRef: { value: rt }, uCS: U.uCS, uEdge: { value: 1 }, uC: { value: new THREE.Vector2() }, uEgg: { value: 0 }, uS: { value: 1 } };
  const holeMat = new THREE.ShaderMaterial({
    uniforms: HU, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: `varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform vec2 uHalf,uCS,uC; uniform float uDrop,uTime,uEdge,uEgg,uS; uniform sampler2D uRef; varying vec3 vW;
      float gl(vec2 p,vec2 s,float w){ vec2 f=abs(fract(p/s+.5)-.5)*s; vec2 a=fwidth(p)*1.2+w; return max(1.-smoothstep(w*.4,a.x,f.x),1.-smoothstep(w*.4,a.y,f.y)); }
      void main(){
        vec2 p=vW.xz-uC; vec3 d=normalize(vW-cameraPosition); d.y=min(d.y,-.02);
        float tx=((d.x>0.?uHalf.x:-uHalf.x)-p.x)/(abs(d.x)<1e-4?1e-4:d.x), tz=((d.z>0.?uHalf.y:-uHalf.y)-p.y)/(abs(d.z)<1e-4?1e-4:d.z), ty=min(uDrop,40.)/-d.y;
        float t=min(min(tx,tz),ty); vec3 h=vec3(p.x,0.,p.y)+d*t; float dep=-h.y; float fg=1.-exp(-dep*.17);
        vec3 deep=vec3(.02,.10,.95); vec3 c;
        if(t==ty){ vec2 u=(h.xz+uHalf)/uCS; vec2 f=fract(u); if(uS<0.) f=1.-f; float r=texture2D(uRef,vec2(f.x,1.-f.y)).r; float g=gl(h.xz+uHalf,uCS,.05); c=vec3(1.,.08,.05)*(.10+r*2.2+g*1.2); }
        else { vec2 w=t==tx?vec2(h.z+uHalf.y,dep):vec2(h.x+uHalf.x,dep); vec2 s=vec2(t==tx?uCS.y:uCS.x,1.); float g=gl(w,s,.03); float lt=t==tx?.7:1.; c=vec3(.02,.035,.05)*lt+vec3(.25,.75,1.)*g*.7*exp(-dep*.10)+vec3(1.,.45,.12)*exp(-dep*2.2)*.9*uEdge; }
        c=mix(c,deep*(.75+.25*sin(uTime*2.+dep)),fg*(t==ty?.6:.92));
        if(uEgg>.5){ float k=9./-d.y; vec2 l=vW.xz+d.xz*k; l.y+=uTime*7.; float hill=sin(l.x*.7)*sin(l.y*.5)+.5*sin(l.x*1.9+l.y*1.1); float g=gl(l+hill*.35,vec2(1.3),.05); vec3 land=mix(vec3(.05,.0,.16),vec3(.55,.05,.5),smoothstep(-1.,1.3,hill))+vec3(1.,.45,.95)*g*1.5; c=mix(land*exp(-k*.02),c,t==ty?0.:.35*exp(-dep*.5)); }
        vec2 q=uHalf-abs(p); float e=min(q.x,q.y); c+=mix(vec3(.2,.6,1.),vec3(1.,.5,.15),uEdge)*(1.-smoothstep(.03,.12,e))*2.4;
        gl_FragColor=vec4(c,1.); }` });
  const hole = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), holeMat); hole.rotation.x = -Math.PI / 2; hole.position.y = .02; hole.visible = false; hole.renderOrder = 1; root.add(hole);

  // trend lines: a zigzag wall of light with an arrow head, drawn from one end to the other
  const mkTrend = (label, color, sign) => {
    const L = 46, n = 12, pts = [];
    for (let i = 0; i <= n; i++) { const k = i / n; pts.push([-L / 2 + L * k, (i % 2 ? 1 : -1) * (.5 + .35 * Math.sin(i * 2.3)) * (i && i < n ? 1 : 0)]); }
    const pos = [], uv = [], idx = []; const add = (x, y, z, u, v) => { pos.push(x, y, z); uv.push(u, v); return pos.length / 3 - 1; };
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[i + 1], ua = i / n, ub = (i + 1) / n;
      let q = [add(a[0], .06, a[1], ua, 0), add(b[0], .06, b[1], ub, 0), add(b[0], 3.0, b[1], ub, 1), add(a[0], 3.0, a[1], ua, 1)]; idx.push(q[0], q[1], q[2], q[0], q[2], q[3]);   // the wall
      const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), nx = -dz / l * .42, nz = dx / l * .42;                                                                        // the fat line on top
      q = [add(a[0] + nx, .34, a[1] + nz, ua, 2), add(b[0] + nx, .34, b[1] + nz, ub, 2), add(b[0] - nx, .34, b[1] - nz, ub, 2), add(a[0] - nx, .34, a[1] - nz, ua, 2)]; idx.push(q[0], q[1], q[2], q[0], q[2], q[3]);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const u = { uK: { value: 0 }, uA: { value: 0 }, uCol: { value: new THREE.Color(color) }, uTime: U.uTime };
    const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform float uK,uA,uTime; uniform vec3 uCol; varying vec2 vUv; void main(){ if(vUv.x>uK) discard; float head=exp(-(uK-vUv.x)*26.)*step(uK,.999); float a=vUv.y>1.5?2.6:pow(1.-vUv.y,2.4)*1.15*(.8+.2*sin(vUv.x*160.-uTime*30.)); vec3 c=mix(uCol,vec3(1.),head*.8+(vUv.y>1.5?.12:0.)); gl_FragColor=vec4(c*a*uA*(1.+head*3.),1.); }` });
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 5;
    const lc = cv(512, 96), lg = lc.getContext('2d'); lg.font = 'italic 900 66px Tahoma,Verdana,Arial,sans-serif'; lg.textAlign = 'center'; lg.textBaseline = 'middle'; lg.fillStyle = '#fff'; lg.fillText(label, 256, 50);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(lc), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, color: new THREE.Color(color).multiplyScalar(1.5) })); sp.scale.set(6.4, 1.2, 1); sp.visible = false; sp.renderOrder = 6;
    root.add(mesh, sp); return { mesh, sp, u, t: 9, on: false, dur: .9 };
  };
  const trends = [mkTrend('SHARE PRICE ▲', '#38ff8a', 1), mkTrend('MORALE ▼', '#ff2a1c', -1)];

  // the formula bar, over the target's head
  const fc = cv(1024, 104), fg = fc.getContext('2d'), ft = tex(fc); ft.colorSpace = THREE.SRGBColorSpace;
  const fbar = new THREE.Mesh(new THREE.PlaneGeometry(9.4, .955), new THREE.MeshBasicMaterial({ map: ft, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide })); fbar.renderOrder = 7; fbar.visible = false; root.add(fbar);
  const fx = { text: '', ref: 'A1', shown: -1, t: 0, a: 0, red: false };
  const drawBar = n => {
    const g = fg, w = 1024, h = 104; g.clearRect(0, 0, w, h);
    g.fillStyle = '#b9b6ae'; g.fillRect(0, 0, w, h); g.fillStyle = '#efece4'; g.fillRect(0, 0, w, 4); g.fillRect(0, 0, 4, h); g.fillStyle = '#5b5850'; g.fillRect(0, h - 4, w, 4); g.fillRect(w - 4, 0, 4, h);
    const box = (x, ww) => { g.fillStyle = '#6d6a62'; g.fillRect(x, 16, ww, h - 32); g.fillStyle = '#e9e7df'; g.fillRect(x + 3, 19, ww - 6, h - 38); };
    box(16, 150); box(262, w - 280); g.textBaseline = 'middle'; g.fillStyle = '#111'; g.font = '700 40px Tahoma,Verdana,Arial,sans-serif'; g.textAlign = 'center'; g.fillText(fx.ref, 91, 54);
    g.font = 'italic 700 44px "Times New Roman",Georgia,serif'; g.fillText('fx', 214, 52); g.textAlign = 'left'; g.font = '700 42px "Courier New",monospace'; g.fillStyle = fx.red ? '#c00000' : '#0b0b0b';
    const s = fx.text.slice(0, n); g.fillText(s, 280, 54); if (n <= fx.text.length) g.fillRect(284 + g.measureText(s).width, 28, 4, 50); ft.needsUpdate = true;
  };

  const M = new THREE.Matrix4(), q0 = new THREE.Quaternion(), P = new THREE.Vector3(), Q = new THREE.Vector3();
  const st = { cells: new Float32Array(N * 6), bars: [], s: 1, live: 0, reveal: 0, revealing: false, fade: 1, closing: false, hole: null, shiftT: 9, shiftDir: 1, sel: null };
  // cells: 0 arm start (time left), 1 arm length, 2 flash, 3 scorch, 4 ref, 5 -
  const v = {
    root, S, st, fx, trends, U, HU, drawText, floorMat, warm: 0,
    start(s, x, z) { v.warm = 0; root.position.y = 0; bars.count = 0; if (!st.hole) hole.visible = false; st.s = s; flip.rotation.y = s > 0 ? 0 : Math.PI; U.uOrg.value.set(x * s, z * s); st.cells.fill(0); st.reveal = .5; st.revealing = true; st.fade = 1; st.closing = false; root.visible = true; U.uShift.value = 0; st.shiftT = 9; U.uSelA.value = 0; st.sel = null; U.uHot.value = 0; drawText(); },
    end(fast) { st.closing = true; if (fast) st.fade = Math.min(st.fade, .6); for (let i = 0; i < N; i++) st.cells[i * 6 + 1] = 0; st.sel = null; fx.t = 99; },
    arm(c, r, t) { const i = (r * NC + c) * 6; st.cells[i] = t; st.cells[i + 1] = t; },
    fire(c, r, h, col, wait = 0, hold = .13) { const i = (r * NC + c) * 6; st.cells[i + 1] = 0; st.cells[i + 2] = 1; st.cells[i + 3] = 1; if (st.bars.length < N) st.bars.push({ c, r, h, col, t: -wait, hold }); },
    ref(c, r, on) { st.cells[(r * NC + c) * 6 + 4] = on; },
    sort(dir) { st.shiftT = 0; st.shiftDir = dir; },
    say(ref, text, red) { fx.ref = ref; fx.text = text; fx.shown = -1; fx.t = 0; fx.red = !!red; },
    trend(i, x, z, yaw, t) { const T = trends[i]; T.mesh.position.set(x, 0, z); T.mesh.rotation.y = yaw; T.t = -t; T.on = true; T.mesh.visible = true; T.sp.visible = true; T.u.uK.value = 0; T.x = x; T.z = z; },
    open(x, z, hx, hz, egg) { HU.uEgg.value = egg ? 1 : 0; st.hole = { x, z, hx, hz, t: 0 }; hole.position.set(x, .02, z); hole.scale.set(hx * 2, hz * 2, 1); HU.uHalf.value.set(hx, hz); HU.uC.value.set(x, z); HU.uS.value = st.s; U.uHole.value.set(x - hx, z - hz, x + hx, z + hz); hole.visible = true; },
    update(G2, dt) {
      if (v.warm > 0) { const on = --v.warm > 0; root.visible = on; root.position.y = on ? -60 : 0; bars.count = on ? 1 : 0; hole.visible = fbar.visible = on; for (const t of trends) t.mesh.visible = t.sp.visible = on; if (on) drawBar(0); return; }
      if (!root.visible) return; const T = U.uTime.value += dt;
      if (st.revealing) { st.reveal += dt * (20 + st.reveal * 1.6); if (st.reveal > 70) st.revealing = false; } U.uReveal.value = st.reveal;
      if (st.closing) { st.fade -= dt * 1.5; if (st.fade < 0) st.fade = 0; } U.uAlpha.value = st.fade;
      // cells
      for (let i = 0; i < N; i++) {
        const k = i * 6, a = st.cells; let r = 0;
        if (a[k + 1] > 0) { a[k] -= dt; r = clamp(1 - a[k] / a[k + 1], .03, 1); }
        a[k + 2] = Math.max(0, a[k + 2] - dt * 6.5); a[k + 3] = Math.max(0, a[k + 3] - dt * .75);
        const row = i / NC | 0, j = ((NR - 1 - row) * NC + i % NC) * 0 + i; // row 0 = top of the sheet, the shader counts the same way
        data[j * 4] = r * 255; data[j * 4 + 1] = a[k + 2] * a[k + 2] * 255; data[j * 4 + 2] = a[k + 3] * a[k + 3] * 200; data[j * 4 + 3] = clamp(a[k + 4], 0, 1) * 255;
      }
      ct.needsUpdate = true;
      // the re-sort
      if (st.shiftT < 9) { st.shiftT += dt; const k = smooth(0, .42, st.shiftT); U.uShift.value = k * st.shiftDir; if (st.shiftT > 6) st.shiftT = 9; }
      if (st.sel) { U.uSel.value.set(st.sel[0], st.sel[1], st.sel[2], st.sel[3]); U.uSelA.value = Math.min(1, U.uSelA.value + dt * 9); } else U.uSelA.value = Math.max(0, U.uSelA.value - dt * 5);
      // bars: up in .07, a breath, back into the floor
      let n = 0;
      for (let i = st.bars.length - 1; i >= 0; i--) {
        const b = st.bars[i]; b.t += dt; const t = b.t; if (t > .07 + b.hold + .34) { st.bars.splice(i, 1); continue; } if (t <= 0) continue;
        const up = t < .07 ? 1 - Math.pow(1 - t / .07, 3) : 1, over = 1 + .16 * Math.exp(-t * 16) * Math.sin(t * 52), dn = 1 - smooth(.07 + b.hold, .07 + b.hold + .34, t);
        P.set(cx(S, st.s, b.c + .5), .02, cz(S, st.s, b.r + .5)); Q.set(S.cw * .74, Math.max(.01, b.h * up * over * dn), S.ch * .72); M.compose(P, q0, Q); bars.setMatrixAt(n, M);
        aCol.setXYZ(n, b.col[0], b.col[1], b.col[2]); aGlow.setX(n, Math.exp(-t * 9) * 1.4); n++;
      }
      bars.count = n; if (n) { bars.instanceMatrix.needsUpdate = true; aCol.needsUpdate = true; aGlow.needsUpdate = true; }
      // trend lines
      for (const t of trends) if (t.on) {
        t.t += dt; const k = t.t; if (k > t.dur) { t.on = false; t.mesh.visible = t.sp.visible = false; continue; }
        t.u.uK.value = k < 0 ? 1 : Math.min(1, .1 + k / .1); t.u.uA.value = k < 0 ? .10 + .05 * Math.sin(T * 40) : Math.pow(1 - k / t.dur, 1.6) * 1.5; t.mesh.scale.y = k < 0 ? .12 : 1 + .3 * Math.exp(-k * 12);
        t.sp.position.set(t.x, k < 0 ? 1.2 : 3.6 + k, t.z); t.sp.material.opacity = k < 0 ? .5 : 1 - k / t.dur;
      }
      // formula bar: types itself, follows the target, always faces the camera
      const e = G2.emp; fx.t += dt; fx.a = clamp(fx.a + (fx.text && fx.t < 1.5 && !st.closing ? dt * 9 : -dt * 4), 0, 1); fbar.visible = fx.a > .01;
      if (fbar.visible) { const n2 = Math.min(fx.text.length + 1, Math.floor(fx.t * 58)); if (n2 !== fx.shown) { fx.shown = n2; drawBar(n2); } fbar.material.opacity = fx.a; fbar.material.color.setScalar(.8); if (e) { const cp = G2.camera.position, dx = e.pos.x - cp.x, dz = e.pos.z - cp.z, l = Math.hypot(dx, dz) || 1; P.set(e.pos.x + dx / l * 2.5, 4.5 + .1 * Math.sin(T * 2), e.pos.z + dz / l * 2.5); if (fx.t < .05) fbar.position.copy(P); else fbar.position.lerp(P, 1 - Math.exp(-dt * 5)); } fbar.quaternion.copy(G2.camera.quaternion); fbar.scale.setScalar(.6 + .4 * fx.a); }
      // the hole
      const h = st.hole; if (h) { const L = HOLE_T; let d; if (h.t < L) d = 10 * h.t + 26 * h.t * h.t; else d = 40 * Math.pow(1 - smooth(L, L + .55, h.t), 2); HU.uDrop.value = Math.max(.02, d); HU.uEdge.value = Math.exp(-h.t * 2) + (h.t > L - .7 ? .5 + .5 * Math.sin(T * 26) : 0); if (h.gone) { st.hole = null; hole.visible = false; U.uHole.value.set(0, 0, 0, 0); } }
      if (st.closing && st.fade <= 0 && !st.hole && !st.bars.length && !trends.some(t => t.on)) root.visible = false;
    },
  };
  root.visible = false; G.scene.add(root);
  return v;
}

// ───────────────────────────────────────────── the hole as a rule: nobody can stand on a reference that no longer exists
const HOLE_T = 4.2;
let hole = null;
function holeRule(G, dt) {
  const h = hole; if (!h) return; h.t += dt; if (V?.st.hole) V.st.hole.t = h.t;
  if (h.t > HOLE_T + .55) { if (V?.st.hole) V.st.hole.gone = true; hole = null; return; }
  const push = (o, r, v) => {
    if (!o?.pos || o.grabbed || o.state === 'dead') return; const dx = o.pos.x - h.x, dz = o.pos.z - h.z, ox = h.hx + r - Math.abs(dx), oz = h.hz + r - Math.abs(dz); if (ox <= 0 || oz <= 0) return;
    const ax = Math.abs(h.x + (dx < 0 ? -1 : 1) * (h.hx + r)) > G.arena.hx - .4, az = Math.abs(h.z + (dz < 0 ? -1 : 1) * (h.hz + r)) > G.arena.hz - .4;
    const s = v * dt; if ((ox < oz && !ax) || az) o.pos.x += (dx < 0 ? -1 : 1) * Math.min(ox, s); else o.pos.z += (dz < 0 ? -1 : 1) * Math.min(oz, s);
  };
  push(G.emp, .35, 16); push(G.boss, .8, 9);
}

export function ready(G) {                                                             // called by src/systems/spreadsheet_fx.js at load: no hitch at the first use
  if (G._pivot) return; G._pivot = true;
  if (!G.headless) try { V = build(G); V.warm = 5; } catch (err) { console.error('[spreadsheet]', err); V = null; }
  G.bus?.on('empEnter', () => V?.drawText());                                          // the list is redrawn while nobody is looking
  G.bus?.on('empDead', () => { V?.end(true); });
  G.bus?.on('half', () => { V?.end(true); if (hole) hole.t = Math.max(hole.t, HOLE_T); });
  // left in the middle (title, or lost and going again): the reset stops the task that would have put the sheet away
  for (const n of ['run', 'state']) G.bus?.on(n, d => { if (n === 'run' || d?.to === 'title' || d?.to === 'over') { V?.end(true); if (hole) hole.t = Math.max(hole.t, HOLE_T); } });
}
export function tick(G, dt) {
  holeRule(G, dt); if (!V) return;
  try { V.update(G, dt); } catch (err) { if (!V.err) { V.err = 1; console.error('[spreadsheet]', err); } }
}

const BLUE = [.20, .22, 1.05], MAROON = [.72, .07, .24], RED = [1.25, .06, .04], CREAM = [1.0, .82, .36];
const CELL = (c, r) => 'ABCDEFGHIJ'[c] + (r + 1);

export default {
  id: 'spreadsheet', name: 'PIVOT TABLE', phase: 1, btn: 'room', dir: 'b', cd: 16, move: .45,
  desc: 'Rows, columns, trend lines. Hold at the end: drag the range bigger, let go: #REF!',
  tip: 'Takes the floor away. The second rows catch the roll, the last line comes off the beat, HOLD the finish until they have rolled.',
  init: ready, warm: ready, prewarm: ready,

  *run(G, b, A) {
    ready(G); uses++;
    const S = sheet(G), v = G.headless ? null : V, e = () => A.target || G.emp || b;
    const camYaw = G.camYaw ?? b.yaw, s = Math.cos(camYaw) > 0 ? -1 : 1;                   // written so that YOU can read it
    const plain = !!v && G.renderer?.properties?.get?.(v.floorMat)?.currentProgram?.diagnostics?.runnable === false;   // a graphics card that can't draw the sheet gets the ordinary floor marks: never a blow without a warning
    let dealt = 0; const live = []; const dmg = d => Math.max(3, Math.min(d, 58 - dealt)), hit = d => () => { dealt += d * (A.dmgMul || 1) * (A.power || 1); for (const t of live) if (!t.fired) t.dmg = Math.min(t.dmg, Math.max(3, 58 - dealt)); };   // all of it together never more than 60 on one man
    const far = (c, r) => { const t = e().pos; return Math.hypot(cx(S, s, c + .5) - t.x, cz(S, s, r + .5) - t.z); };
    const height = (c, r) => { const db = Math.hypot(cx(S, s, c + .5) - b.pos.x, cz(S, s, r + .5) - b.pos.z); return (.55 + 3.6 * Math.exp(-far(c, r) / 5.5)) * (.55 + .45 * Math.abs(Math.sin(c * 12.9 + r * 78.2 + uses))) * clamp((db - 1.2) / 4, .12, 1); };
    const rect = (x0, z0, x1, z1, o) => {                                                   // a rectangle on the floor as a strike
      const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, lx = Math.abs(x1 - x0), lz = Math.abs(z1 - z0), ax = lx >= lz;
      const th = A.strike({ shape: 'line', at: { x: ax ? mx - lx / 2 : mx, z: ax ? mz : mz - lz / 2 }, yaw: ax ? Math.PI / 2 : 0, len: ax ? lx : lz, w: ax ? lz : lx, mark: plain, fx: false, dur: .12, ...o }); if (th) live.push(th); return th;
    };
    const show = (rows, which, t) => { if (v) for (const i of which) for (let j = 0; j < (rows ? NC : NR); j++) v.arm(rows ? j : i, rows ? i : j, t); };
    const bands = (rows, which, t, d, col, why) => {                                        // every second row or column goes off in t
      for (const i of which) {
        const n = rows ? NC : NR, o = { delay: t, dur: .07, dmg: dmg(d), kb: 3, why, onHit: hit(d), onImpact: () => { if (v) for (let j = 0; j < n; j++) { const c = rows ? j : i, r = rows ? i : j; v.fire(c, r, height(c, r), col, Math.min(.12, far(c, r) * .008)); } } };
        if (rows) rect(cx(S, s, 0), cz(S, s, i + .1), cx(S, s, NC), cz(S, s, i + .9), o); else rect(cx(S, s, i + .1), cz(S, s, 0), cx(S, s, i + .9), cz(S, s, NR), o);
      }
    };
    const every2 = i => { const l = []; for (let k = i % 2; k < 10; k += 2) l.push(k); return l; };
    const boom = (n, sfx) => { A.shake(n, .2); A.sfx(sfx, { vol: .85 }); G.hitstop?.(.03); };

    // ── he types. The sheet runs out from under the chair to every wall
    const tc = colOf(S, s, e().pos.x), tr = rowOf(S, s, e().pos.z);
    A.pose('type', .2); A.track(1.6); v?.start(s, b.pos.x, b.pos.z); v?.say(CELL(tc, tr), `=EMPLOYEE(${CELL(tc, tr)})`); A.sfx('sheet-roll'); A.sfx('typing-panic', { vol: .5 });
    A.say(G.pick(["Let's look at the numbers.", 'I made a spreadsheet about you.', "Let's pivot.", "You're a rounding error."]));

    G.cam?.frame?.({ dist: 2.2, height: 2.6, fov: 4 }, 4.2, { in: .35, out: .6 });

    // ── the calculation runs by itself, also when he is already swinging something else
    A.fork(function* () {
      const flipIt = G.rng() < .35, isRow = !flipIt, C1 = isRow ? BLUE : MAROON, C2 = isRow ? MAROON : BLUE;   // sometimes columns come first: watch the floor, not the clock
      yield .55;
      const i0 = isRow ? rowOf(S, s, e().pos.z) : colOf(S, s, e().pos.x), L0 = every2(i0), L1 = every2(i0 + 1), W = isRow ? 'ROW' : 'COLUMN';
      show(isRow, L0, .9); bands(isRow, L0, .9, 14, C1, 'EVERY SECOND ' + W); yield .9; boom(.4, 'bars-up');
      show(isRow, L1, .54); yield .09; bands(isRow, L1, .45, 13, C1, 'ROLLED INTO THE NEXT ' + W); yield .45; boom(.4, 'bars-up');   // +.54: that's where a roll away ends, and a clean second roll still gets through
      // the pivot: rows become columns, and the whole sheet is sorted again with him standing on it
      yield .1; const p1 = A.predict?.(.4) || e().pos, i1 = isRow ? colOf(S, s, p1.x) : rowOf(S, s, p1.z), L2 = every2(i1);
      v?.say(isRow ? 'A:J' : '1:10', 'SORT BY: EXPENDABLE'); const dirS = G.rng() < .5 ? 1 : -1; v?.sort(dirS); A.sfx('cards-shuffle', { vol: .7 });
      show(!isRow, L2, .95); bands(!isRow, L2, .95, 14, C2, 'SORTED');
      const m = e(), row = rowOf(S, s, m.pos.z), carry = s * dirS * (row % 2 ? -1 : 1) * S.cw; let t = 0, last = 0;
      while (t < .42) { t += (yield) || 1 / 60; const k = smooth(0, .42, t); if (m !== b && m === G.emp && m.state !== 'dead' && !m.grabbed) m.pos.x = clamp(m.pos.x + carry * (k - last), -S.hx + .5, S.hx - .5); last = k; }
      yield .53; boom(.45, 'bars-up');
      // share price up, morale down: they cross on him, and morale comes later than you think
      const q = A.predict?.(.3) || e().pos, px = q.x, pz = q.z, ang = Math.atan2(S.hz, S.hx);
      const line = (i, sign, t2, d) => {
        const yaw = Math.PI / 2 + sign * ang, L = 46; v?.trend(i, px, pz, sign * ang + (s < 0 ? Math.PI : 0), t2);
        const th = A.strike({ shape: 'line', at: { x: px - Math.sin(yaw) * L / 2, z: pz - Math.cos(yaw) * L / 2 }, yaw, len: L, w: 2.4, delay: t2, dur: .12, dmg: dmg(d), kb: 4, fx: false, color: i ? '#ff5a22' : '#ffae3b', why: i ? 'MORALE' : 'SHARE PRICE', onHit: hit(d) }); if (th) live.push(th);
      };
      v?.say('CHART 1', 'SHARE PRICE vs. MORALE'); line(0, 1, .55, 14); line(1, -1, 1.5, 14);
      yield .55; boom(.35, 'laser'); yield .95; boom(.45, 'laser'); yield .3; v?.end();
    });

    // ── meanwhile, by hand: the fill handle. HOLD = the range grows (stick = where to), let go = #REF!
    let r = [tc, tr, tc + 1, tr + 1], dragging = true, h = 0, size = 1, clicks = 0; const MAX = 5;
    if (v) v.st.sel = r;
    A.fork(function* () {
      while (dragging) {
        const dt = (yield) || 1 / 60; h += dt; if (h < .12) continue;
        const w = b.wish?.() || { x: 0, z: 0, l: 0 }, m = e().pos, mu = (m.x * s + S.hx) / S.cw, mv = (m.z * s + S.hz) / S.ch, slow = h > .58;
        const g = slow ? .4 : 2.1, k = slow ? 3.2 : 2.2, ux = w.l > .2 && slow ? w.x * s : clamp((mu - (r[0] + r[2]) / 2) * .8, -1, 1) * .8, uz = w.l > .2 && slow ? w.z * s : clamp((mv - (r[1] + r[3]) / 2) * .8, -1, 1) * .8;
        r[0] -= (g + Math.max(0, -ux) * k) * dt; r[2] += (g + Math.max(0, ux) * k) * dt; r[1] -= (g + Math.max(0, -uz) * k) * dt; r[3] += (g + Math.max(0, uz) * k) * dt;
        for (const [a, z, n, mm] of [[0, 2, NC, mu], [1, 3, NR, mv]]) {                      // too big: the side he isn't on lets go
          if (r[z] - r[a] > MAX) { if (mm > (r[a] + r[z]) / 2) r[a] = r[z] - MAX; else r[z] = r[a] + MAX; }
          r[a] = Math.max(0, r[a]); r[z] = Math.min(n, r[z]); if (r[z] - r[a] < 1) { r[a] = Math.max(0, r[z] - 1); r[z] = r[a] + 1; }
        }
        const n = Math.round(r[2] - r[0]) * Math.round(r[3] - r[1]); if (n !== size) { size = n; if (clicks++ % 2 === 0) A.sfx('click', { vol: .5, rate: .8 + n * .03 }); if (v && slow) { v.fx.ref = CELL(Math.floor(r[0]), Math.floor(r[1])); v.fx.text = `=EMPLOYEE(${v.fx.ref}:${CELL(Math.ceil(r[2]) - 1, Math.ceil(r[3]) - 1)})`; v.fx.shown = -1; v.fx.t = .7; } }
      }
    });
    yield .22; A.pose('grabR', .2);
    yield* A.windup(.34, { max: 1.25, keepTrack: true }); dragging = false;

    // ── let go: whole cells, and never the piece he is sitting on himself. One turn on the chair, then Enter
    r = [Math.floor(r[0] + .35), Math.floor(r[1] + .35), Math.ceil(r[2] - .35), Math.ceil(r[3] - .35)]; r[2] = Math.max(r[2], r[0] + 1); r[3] = Math.max(r[3], r[1] + 1);
    let X0 = Math.min(cx(S, s, r[0]), cx(S, s, r[2])), X1 = Math.max(cx(S, s, r[0]), cx(S, s, r[2])), Z0 = Math.min(cz(S, s, r[1]), cz(S, s, r[3])), Z1 = Math.max(cz(S, s, r[1]), cz(S, s, r[3]));
    const pad = 1.25, bx = b.pos.x, bz = b.pos.z;
    if (bx > X0 - pad && bx < X1 + pad && bz > Z0 - pad && bz < Z1 + pad) [[bx + pad - X0, () => { X0 = bx + pad; }], [X1 - bx + pad, () => { X1 = bx - pad; }], [bz + pad - Z0, () => { Z0 = bz + pad; }], [Z1 - bz + pad, () => { Z1 = bz - pad; }]].sort((a, z) => a[0] - z[0])[0][1]();
    if (v) { const q = [X0 * s, X1 * s].sort((a, z) => a - z), w = [Z0 * s, Z1 * s].sort((a, z) => a - z); v.st.sel = [(q[0] + S.hx) / S.cw, (w[0] + S.hz) / S.ch, (q[1] + S.hx) / S.cw, (w[1] + S.hz) / S.ch]; v.U.uHot.value = 1; }
    const inside = f => { for (let c = r[0]; c < r[2]; c++) for (let q = r[1]; q < r[3]; q++) f(c, q); };
    inside((c, q) => { v?.ref(c, q, 1); }); v?.say(CELL(tc, tr), '#REF!', true); A.sfx('err-ding');
    const egg = r[2] === NC && r[3] === NR && (A._held || 0) > .8;                          // dragged all the way into the last corner of the sheet: J10
    const D2 = .42, big = 27 + Math.min(7, Math.round((A._held || 0) * 6)); A.track(0);
    A.pose('spin', .1); A.spin(Math.PI * 2 / .32);
    if (X1 - X0 > .8 && Z1 - Z0 > .8) rect(X0, Z0, X1, Z1, { delay: D2, dmg: dmg(big), kb: 9, breaks: true, color: '#ff3322', why: '#REF!', onHit: hit(big), onImpact: () => {
      inside((c, q) => { v?.fire(c, q, 1.2 + height(c, q) * 1.5, RED, far(c, q) * .01, .1); v?.ref(c, q, 0); });
      hole = { x: (X0 + X1) / 2, z: (Z0 + Z1) / 2, hx: (X1 - X0) / 2, hz: (Z1 - Z0) / 2, t: 0 }; v?.open(hole.x, hole.z, hole.hx, hole.hz, egg);
      if (egg) { v?.say('J10', '=HIDDEN.GAME()'); G.bus.emit('secret', { id: 'hiddengame' }); G.say('boss', G.pick(['Who hid a game in the spreadsheet?', 'So THAT is what engineering did all of 1995.'])); }
      A.fx('slam', { x: hole.x, y: 0, z: hole.z }, { r: Math.max(hole.hx, hole.hz) }); A.fx('debris', { x: hole.x, y: .3, z: hole.z }, { n: 26 });
    } });
    if (G.headless) A.fork(function* () { let t = 0; while (t < D2 + HOLE_T + 1) { const dt = (yield) || 1 / 60; t += dt; holeRule(G, dt); } });   // the simulation has no systems: the hole is a rule there too
    yield .32; A.spin(0); A.pose('slam', .1); yield D2 - .32;
    A.shake(.9, .45); A.sfx('slam-huge'); A.sfx('floor-drop'); A.sfx('err-big', { vol: .6 }); G.hitstop?.(.08); if (v) v.st.sel = null; G.post?.fx?.punch?.(.7);
    A.recover?.(); yield .25; A.pose('slump', .35); yield .95;                               // spent. This is the opening: the sheet goes on without him, but he sits there
  },
};
