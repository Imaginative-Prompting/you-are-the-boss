// The webcams of the call (s76). Every picture is real: the same body the employee fights with, sitting in their own little room,
// filmed by a cheap camera. One webcam is drawn per frame into an atlas (so each one runs at ~10 fps, like the real thing).
//   createTiles(G,M) -> { texture, uv(id)->{x,y,w,h} (0..1, y up), canvas(id)->2D canvas 320x180, photo(id)->128x128 headshot or null,
//                         act(id|'all', what, sec), update(G,dt), ready }
//   what: shock laugh clap nod facepalm cheer type sip lean wave hide point write phone chin stretch sleep thumbs box
import * as THREE from 'three';
import { createRig } from '../core/rig.js';
import { paintSet, chooseSets, rng } from './sets.js';

const CW = 320, CH = 180, COLS = 5, ROWS = 5, DOWN = new THREE.Vector3(0, -1, 0);
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;

// ------------------------------------------------------------------ poses: one flat list of numbers per pose, everything blends
// body: lean(+fwd) side turn x y z · head: hp(+down) hy hr · hands (metres, relative to the chin height): l/r x y z · face
const REST = { lean: .06, side: 0, turn: 0, x: 0, y: 0, z: 0, hp: .05, hy: 0, hr: 0, lx: .17, ly: -.5, lz: .3, rx: -.17, ry: -.5, rz: .3, mouth: 0, smile: .1, brow: 0, blink: 0, ex: 0, ey: 0, curl: .3 };
const KEYS = Object.keys(REST);
const s = Math.sin;
// f(t, k, p): t = seconds in the act, p = person. Returns what differs from REST
const ACTS = {
  watch: { d: 5, f: (t, p) => ({ hy: .1 * s(t * .5 + p.sd), hp: .04 + .03 * s(t * .8), ex: .3 * s(t * .7 + p.sd * 3), lean: .05 + .03 * s(t * .4), smile: p.mirth, brow: .1 }) },
  type: { d: 3.2, f: t => ({ hp: .3 + .02 * s(t * 11), ey: -.6, lean: .12, lx: .11 + .02 * s(t * 17), rx: -.11 + .02 * s(t * 19), ly: -.4 + .012 * s(t * 23), ry: -.4 + .012 * s(t * 21), brow: -.25, smile: 0 }) },
  sip: { d: 4, prop: 'mug', f: t => { const k = clamp(t * 1.6) * clamp((3.6 - t) * 1.8); return { rx: -.13 + .115 * k, ry: -.42 + .40 * k, rz: .3 - .13 * k, hp: .05 - .22 * k * clamp(t - .8), blink: t > 1.3 && t < 2.6 ? .55 : 0, mouth: .12 * k, curl: .8, hy: .08 }; } },
  chin: { d: 6, f: (t, p) => ({ rx: -.035, ry: -.045, rz: .125, lean: .16, side: -.05, hr: -.12, hp: .06, hy: -.08 + .05 * s(t * .6), curl: .85, ex: .25 * s(t * .9 + p.sd), brow: -.1, smile: -.1 }) },
  write: { d: 3.4, f: t => ({ hp: .42, ey: -.8, lean: .2, rx: -.1 + .03 * s(t * 9), ry: -.38 + .008 * s(t * 14), rz: .26, brow: -.4, curl: .8, smile: -.05, side: .03 }) },
  phone: { d: 7, prop: 'phone', f: t => ({ rx: -.105, ry: .045, rz: .045, hr: -.16, hy: .34 + .06 * s(t * .7), hp: .02, curl: .75, ex: .7, mouth: s(t * 7) * s(t * 2.3) > 0 ? .4 * Math.abs(s(t * 11)) : 0, smile: .5 }) },
  stretch: { d: 3, f: t => { const k = clamp(t * 1.4) * clamp((3 - t) * 1.4); return { lx: .17 + .05 * k, ly: -.5 + .86 * k, lz: .3 - .3 * k, rx: -.17 - .05 * k, ry: -.5 + .86 * k, rz: .3 - .3 * k, lean: .05 - .2 * k, hp: -.22 * k, mouth: .75 * k, blink: .9 * k, brow: .4 * k }; } },
  sleep: { d: 7, f: t => ({ hp: .42 + .05 * s(t * 1.3), hr: .24, blink: 1, mouth: .16 + .1 * s(t * 1.3), lean: .1 + .02 * s(t * 1.3), smile: -.2, brow: .2 }) },
  lean: { d: 2.4, f: t => ({ z: .26, lean: .24, hp: -.03, hy: .06 * s(t * 3), brow: .5, blink: -.25, ex: .5 * s(t * 5), smile: -.05 }) },
  aside: { d: 2.6, f: (t, p) => ({ hy: p.dir * .62, turn: p.dir * .18, ex: p.dir * .8, mouth: .3 * Math.abs(s(t * 9)), smile: .35, brow: .3 }) },
  ding: { d: 2.4, f: t => ({ hy: .72 * clamp(t * 6), turn: .12, ex: .9, brow: .7, blink: -.25, mouth: .12, lean: -.02 }) },
  // reactions
  shock: { d: 1.7, f: t => { const k = clamp(t * 9); return { lx: .125, ly: .0 + .02 * s(t * 30), lz: .1, rx: -.125, ry: .0, rz: .1, lean: -.12 * k, z: -.06 * k, hp: -.08, mouth: .85, brow: 1, blink: -.4, smile: -.5, curl: .2 }; } },
  wince: { d: 1.1, f: t => ({ hy: .28, hr: .16, hp: .1, lean: -.08, blink: .85, brow: -.7, mouth: .35, smile: -.9, side: .06 }) },
  laugh: { d: 2.2, f: t => ({ lean: .02 + .05 * s(t * 14), hp: -.2 + .1 * s(t * 14), hr: .06 * s(t * 3), mouth: .6 + .3 * s(t * 14), smile: 1, blink: .6, brow: .5, y: .012 * s(t * 14) }) },
  clap: { d: 2, f: t => { const a = .05 + .055 * Math.abs(s(t * 11)); return { lx: a, rx: -a, ly: -.13, ry: -.13, lz: .26, rz: .26, smile: .9, mouth: .2, brow: .35, curl: .06, hp: .02 + .03 * s(t * 11) }; } },
  cheer: { d: 2.2, f: t => { const b = .05 * Math.abs(s(t * 9)); return { lx: .3, rx: -.3, ly: .15 + b, ry: .17 + b, lz: .08, rz: .08, y: b * .7, mouth: .8, smile: 1, brow: .7, blink: .1, curl: 1, hp: -.12, hr: .05 * s(t * 6) }; } },
  nod: { d: 1.4, f: t => ({ hp: .08 + .13 * s(t * 9), smile: .35, brow: .2 }) },
  shake: { d: 1.5, f: t => ({ hy: .22 * s(t * 9), smile: -.5, brow: -.4, blink: .3 }) },
  facepalm: { d: 2.3, f: t => ({ rx: -.02, ry: .105, rz: .155, hp: .3, hr: -.06, hy: .05 * s(t * 5), blink: 1, brow: -.5, smile: -.7, lean: .14, curl: .15 }) },
  wave: { d: 1.8, f: t => ({ rx: -.26 + .05 * s(t * 13), ry: .06, rz: .16, smile: .95, mouth: .25, brow: .5, curl: .04 }) },
  thumbs: { d: 1.8, f: t => ({ rx: -.15, ry: -.09, rz: .3, smile: .7, brow: .35, curl: 1, hr: .06 }) },
  point: { d: 1.8, f: t => ({ rx: -.1, ry: -.05 + .02 * s(t * 14), rz: .42, lean: .2, z: .06, brow: -.8, mouth: .5 * Math.abs(s(t * 11)), curl: .55, smile: -.3 }) },
  hide: { d: 2.4, f: t => ({ y: -.21 + .01 * s(t * 26), z: -.02, lean: .1, hp: -.1, brow: 1, blink: -.35, lx: .11, ly: .1, lz: .14, rx: -.11, ry: .1, rz: .14, curl: .75, ex: .4 * s(t * 6) }) },
  gulp: { d: 2.2, f: t => ({ hp: t > .8 && t < 1.2 ? .16 : .0, brow: .9, blink: -.2, smile: -.6, mouth: .06, ex: .6 * s(t * 4), rx: -.03, ry: -.14, rz: .11, curl: .7 }) },
  hand: { d: 3, f: t => ({ rx: -.24, ry: .2 + .015 * s(t * 4), rz: .04, smile: .1, brow: .3, curl: .05, side: .05 }) },
  box: { d: 5, prop: 'box', f: t => ({ hp: .5, ey: -.8, lean: .1, lx: .16, rx: -.16 + .05 * s(t * 3), ly: -.26 + .05 * s(t * 3), ry: -.24, lz: .22, rz: .22, smile: -.45, brow: .5 }) },
};
const LOOPS = [['watch', 5], ['type', 2.2], ['sip', 1.5], ['chin', 1.6], ['write', 1.2], ['aside', .8], ['stretch', .4], ['lean', .8], ['sleep', .25]];
// what somebody in that job does all day long
const HABIT = [[/intern/i, { wave: 2, write: 2, lean: 2 }], [/sales|deal/i, { phone: 5, thumbs: 1 }], [/account|audit|financ/i, { type: 4, write: 3, sleep: 0, shake: 1 }], [/legal|counsel|hr|human|people/i, { write: 4, chin: 3, shake: 1.5 }],
  [/market|social|brand/i, { phone: 2, laugh: 1.5, thumbs: 2, aside: 2 }], [/guard|secur|janitor|facil/i, { sip: 4, sleep: 2, watch: 6 }], [/admin|dev|engineer|desk|support/i, { type: 6, sip: 3, facepalm: .8 }]];

// ------------------------------------------------------------------ the camera's own look
const VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const FS = `precision highp float;varying vec2 vUv;
uniform sampler2D tSrc,tBack,tCard;uniform float uT,uSeed,uGl,uDark,uPix,uVirt,uBlue,uExp,uGrain,uLed;uniform vec3 uTint;uniform vec4 uBg;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
  vec2 c=vUv-.5,uv=.5+c*(.975+.06*dot(c,c));float f9=floor(uT*9.);
  if(uGl>0.){vec2 b=floor(uv*vec2(16.,9.));float n=h(b+f9*.37+uSeed);if(n<uGl*.7)uv.x+=(h(b.yx+f9)-.5)*.4*uGl;if(n<uGl*.5){vec2 g=vec2(48.,27.);uv=(floor(uv*g)+.5)/g;}
    float q=h(vec2(floor(uv.y*26.),floor(uT*13.)));if(q<uGl*.3)uv.x+=(q-.12)*.7;}
  if(uPix>0.){vec2 g=mix(vec2(200.,112.),vec2(24.,14.),uPix);uv=(floor(uv*g)+.5)/g;}
  vec2 px=vec2(1./320.,1./180.);
  vec4 sc=texture2D(tSrc,uv);vec4 sb=(texture2D(tSrc,uv+px*vec2(1.,.4))+texture2D(tSrc,uv-px*vec2(1.,.4))+texture2D(tSrc,uv+px*vec2(-.4,1.))+texture2D(tSrc,uv-px*vec2(-.4,1.)))*.25;
  sc=mix(sc,sb,.35)+(sc-sb)*.3;sc=max(sc,0.);
  vec3 bg=texture2D(tBack,(uv-.5)*uBg.z+.5+uBg.xy).rgb;
  if(uLed>.5){float l=dot(bg,vec3(.3,.6,.1));bg*=1.+step(.25,l)*(.7*step(.5,h(floor(uv*vec2(40.,24.))+floor(uT*3.)))-.2);}
  float a=clamp(sc.a,0.,1.);vec3 fg=aces(sc.rgb/max(a,.02)*uExp);vec3 col;
  if(uVirt>.5){float m=0.;for(int i=0;i<10;i++){float t=float(i)*2.4,r=.012+.0032*float(i);m+=texture2D(tSrc,uv+vec2(cos(t)*.62,sin(t))*r).a;}m=m*.1;
    float e=(h(floor(uv*vec2(80.,45.))+f9)-.5)*.34+.1*sin(uv.y*40.+uT*2.);float k=smoothstep(.34,.52,m+e*(1.-abs(m*2.-1.)));
    vec3 room=vec3(.30,.26,.22)*(.6+.5*uv.y);col=mix(bg,mix(room,fg,a),k);}
  else col=mix(bg*uBg.w,fg,a);
  col*=uTint;float l=dot(col,vec3(.3,.59,.11));
  col=mix(col,vec3(.05,.16,1.)*(l*1.5+.05)+vec3(.0,.02,.12),uBlue);
  vec2 q8=floor(vUv*vec2(320.,180.)/8.);col+=(h(q8+f9)-.5)*.012;
  col+=(vec3(h(vUv*311.+uT),h(vUv*297.+uT+3.),h(vUv*283.+uT+7.))-.5)*uGrain;
  col*=1.-.42*pow(length(c*vec2(1.,.9))*1.35,2.6);
  if(uGl>0.){float n=h(floor(vUv*vec2(16.,9.))+f9*.7+uSeed*3.);if(n<uGl*.22)col=mix(col,vec3(h(vec2(n,1.)),h(vec2(n,2.)),h(vec2(n,3.)))*vec3(.5,.9,.7),.55);col*=1.-.3*uGl*step(.5,fract(vUv.y*90.));}
  vec3 card=texture2D(tCard,vUv).rgb;
  float d=clamp(uDark*1.25-h(floor(vUv*vec2(16.,9.))+uSeed)*.25,0.,1.);
  gl_FragColor=vec4(mix(max(col,0.),card,d),1.);
}`;

export function createTiles(G, M) {
  const R = G.renderer, T = { ready: false };
  const mk = (w, h, o) => { const r = new THREE.WebGLRenderTarget(w, h, o); r.texture.generateMipmaps = false; return r; };
  const cell = mk(CW, CH, { type: THREE.HalfFloatType, samples: 4, depthBuffer: true });
  const atlas = mk(CW * COLS, CH * ROWS, { type: THREE.UnsignedByteType, depthBuffer: false, colorSpace: THREE.SRGBColorSpace });
  atlas.texture.colorSpace = THREE.SRGBColorSpace; atlas.scissorTest = true;
  T.texture = atlas.texture; T.target = atlas;

  // studio: one stage, four lamps, everybody takes turns
  const stage = new THREE.Scene(), cam = new THREE.PerspectiveCamera(33, CW / CH, .05, 12);
  const hemi = new THREE.HemisphereLight('#ffffff', '#554433', 1), key = new THREE.DirectionalLight('#fff', 2), rim = new THREE.DirectionalLight('#fff', 1.5), scr = new THREE.DirectionalLight('#8fb8ff', .7);
  key.position.set(1.1, 2.6, 1.7); rim.position.set(-1.3, 2.5, -1.6); scr.position.set(-.1, 1.2, 1.4);
  for (const l of [key, rim, scr]) { l.target.position.set(0, 1.5, 0); stage.add(l, l.target); } stage.add(hemi);
  const U = { tSrc: { value: cell.texture }, tBack: { value: null }, tCard: { value: null }, uT: { value: 0 }, uSeed: { value: 0 }, uGl: { value: 0 }, uDark: { value: 0 }, uPix: { value: 0 }, uVirt: { value: 0 }, uBlue: { value: 0 }, uExp: { value: 1 }, uGrain: { value: .03 }, uLed: { value: 0 }, uTint: { value: new THREE.Color(1, 1, 1) }, uBg: { value: new THREE.Vector4(0, 0, .94, 1) } };
  const fsq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS, depthTest: false, depthWrite: false, toneMapped: false })); fsq.frustumCulled = false;
  const fscene = new THREE.Scene(), fcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); fscene.add(fsq);

  // shared bits on the desk
  const std = (c, r = .6, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const chairMat = std('#20242b', .75), chairMat2 = std('#31363f', .85), mugGeo = new THREE.CylinderGeometry(.038, .034, .092, 20), earGeo = new THREE.TorusGeometry(.024, .0065, 8, 16), phoneGeo = new THREE.BoxGeometry(.012, .145, .07), phoneMat = std('#101216', .25, .3);
  const boxGeo = new THREE.BoxGeometry(.42, .2, .3), boxMat = std('#b98a54', .9), coffeeGeo = new THREE.CircleGeometry(.034, 20), coffee = std('#2a1408', .3);
  const backGeo = (() => { const sh = new THREE.Shape(), w = .23, h = .3, r = .1; sh.moveTo(-w + r, -h); sh.lineTo(w - r, -h); sh.quadraticCurveTo(w, -h, w, -h + r); sh.lineTo(w * .9, h - r); sh.quadraticCurveTo(w * .86, h, w * .7, h); sh.lineTo(-w * .7, h); sh.quadraticCurveTo(-w * .86, h, -w * .9, h - r); sh.lineTo(-w, -h + r); sh.quadraticCurveTo(-w, -h, -w + r, -h); const g = new THREE.ExtrudeGeometry(sh, { depth: .05, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 4, curveSegments: 10 }); g.translate(0, 0, -.025); return g; })();

  const P = new Map(); let order = [], turn = 0, blue = 0, phase2 = false, sets = {}, slot = 0, compiled = 0;

  function card(p, photo) {
    const c = cv(CW, CH), x = c.getContext('2d'); x.fillStyle = '#1b1b1d'; x.fillRect(0, 0, CW, CH);
    x.fillStyle = p.color || '#5b5fc7'; x.beginPath(); x.arc(CW / 2, CH / 2 - 4, 37, 0, 7); x.globalAlpha = .55; x.fill(); x.globalAlpha = 1;
    x.fillStyle = 'rgba(255,255,255,.82)'; x.font = '600 29px MeetUI,"Segoe UI",system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(p.initials || '?', CW / 2, CH / 2 - 2);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t;
  }

  function add(m, i) {                                          // the entry; the body is built one per frame
    if (P.has(m.id)) { const p = P.get(m.id); p.m = m; return p; }
    const sd = i * 1.7 + 1, r = rng(i * 97 + 11), def = m.def || {};
    const p = { id: m.id, m, def, sd, slot: slot++ % (COLS * ROWS), r, dir: r() < .5 ? -1 : 1, mirth: r() * .4 - .1, net: r(), t: r() * 20, act: 'watch', at: 0, dur: 1 + r() * 4, queue: [], cur: { ...REST }, last: 0, dark: 0, gl: 0, lag: 0, pix: 0, away: 0, spin: 0, spinV: 0, view: null, viewT: -9, photo: null, group: null, rig: null, state: m.status, card: null, big: 0 };
    p.loops = LOOPS.map(q => q.slice()); const w = `${def.id} ${def.title || ''} ${def.dept || ''}`; for (const [q, h] of HABIT) if (q.test(w)) for (const k in h) { const e = p.loops.find(z => z[0] === k); if (e) e[1] = h[k]; else p.loops.push([k, h[k]]); }
    p.card = card(m); P.set(m.id, p); return p;
  }
  function sync() { const list = M.people.filter(Boolean); if (!Object.keys(sets).length || list.some(m => !sets[m.id])) sets = { ...chooseSets(list.filter(m => m.id !== 'boss').map(m => m.def || m)), ...sets, boss: 'dusk' }; list.forEach(add); order = list.map(m => P.get(m.id)); }

  function furnish(p) {
    const g = p.group = new THREE.Group(); g.visible = false; stage.add(g);
    const S = paintSet(sets[p.id] || 'openplan', p.sd * 7 | 0); p.set = S; p.kind = sets[p.id];
    p.back = new THREE.CanvasTexture(S.canvas); p.back.colorSpace = THREE.SRGBColorSpace; p.back.generateMipmaps = false; p.back.minFilter = THREE.LinearFilter;
    const ch = p.chair = new THREE.Group(), b = new THREE.Mesh(backGeo, chairMat); b.position.set(0, 1.2, -.17); b.rotation.x = -.08; ch.add(b);
    if (p.r() < .55) { const h = new THREE.Mesh(backGeo, chairMat2); h.scale.set(.56, .26, .9); h.position.set(0, 1.585, -.2); ch.add(h); } if (p.kind !== 'car') g.add(ch);
    const mug = p.mug = new THREE.Group(), mm = std(['#f4f4f0', '#c94f3d', '#2a9d8f', '#264653', '#e9c46a', '#8f5ff5', '#e8e8ee'][p.r() * 7 | 0], .3); mug.add(new THREE.Mesh(mugGeo, mm)); const ear = new THREE.Mesh(earGeo, mm); ear.position.x = -.043; mug.add(ear); const cf = new THREE.Mesh(coffeeGeo, coffee); cf.rotation.x = -Math.PI / 2; cf.position.y = .043; mug.add(cf); mug.visible = false; g.add(mug);
    p.phone = new THREE.Mesh(phoneGeo, phoneMat); p.phone.visible = false; g.add(p.phone);
    p.box = new THREE.Mesh(boxGeo, boxMat); p.box.visible = false; p.box.position.set(0, 1.18, .3); g.add(p.box);
  }
  // at half health the blue-screen front eats every shared material by its place in the room: from then on the webcam bodies wear plain copies, out of its reach
  const plainM = new Map();
  function plain(root) { root.traverse(o => { const m = o.material; if (!o.isMesh || !m || Array.isArray(m) || m.isShaderMaterial || !Object.hasOwn(m, 'onBeforeCompile')) return; let c = plainM.get(m); if (!c) { c = new THREE.MeshStandardMaterial({ color: m.color ? m.color.clone() : 0xffffff, map: m.map || null, roughness: Math.max(.45, m.roughness ?? .6), metalness: m.metalness || 0, vertexColors: !!m.vertexColors, side: m.side, transparent: !!m.transparent, opacity: m.opacity ?? 1 }); plainM.set(m, c); } o.material = c; }); }
  function build(p) {
    furnish(p); p.built = true;
    if (p.id === 'boss') return buildBoss(p);
    try {
      const rig = p.rig = createRig(G, p.def.rigOpts || {}); if (p.def.look) p.def.look(G, rig); else rig.dress?.({});
      p.group.add(rig.root); rig.update(0); hold(p, false);
      p.H = rig.j.head.getWorldPosition(new THREE.Vector3()).y + .09 * (rig.scale || 1); p.sc = rig.scale || 1;
    } catch (e) { console.warn('[tiles] ' + p.id, e.message); p.rig = null; }
    p.H ||= 1.63; p.sc ||= 1; frame(p);
  }
  // weapons stay under the desk until it is their turn
  function hold(p, on) { for (const n of ['gripR', 'gripL', 'back', 'belt']) p.rig?.[n]?.children.forEach(c => { if (!c.isBone) c.visible = on || n === 'belt'; }); }
  function frame(p) {                                           // everybody has set up their camera differently
    const k = p.kind, r = p.r; let y = p.H - .055, z = .98, look = p.H - .055, x = (r() - .5) * .07, f = 32;
    if (k === 'cubicle') { y = p.H + .12; look = p.H + .045; }                               // the intern: mostly forehead
    if (k === 'car') { y = p.H - .24; look = p.H - .02; z = .84; f = 37; x = .16; }           // phone in the holder
    if (k === 'garage') { y = p.H - .2; look = p.H + .0; z = .9; f = 36; }                    // the laptop is on the bench
    if (k === 'server') { z = 1.08; } if (k === 'brick') { y = p.H + .12; z = .86; f = 35; }  // from above, she knows her angle
    if (k === 'watch') { z = 1.2; y = p.H + .22; }
    p.cam = { x, y, z, look, f, roll: k === 'closet' ? .06 : k === 'car' ? -.03 : 0 };
  }

  // the boss: his own face in his own call
  function buildBoss(p) {
    p.H = 1.63; p.sc = 1; p.cam = { x: 0, y: 1.6, z: 1, look: 1.58, f: 32, roll: 0 }; p.chair.visible = false;
    import('./selfview.js').then(m => { p.boss = m.createSelfview(G, p.group, { stage, cam, cell }); p.cam = { ...p.cam, ...(p.boss.cam || {}) }; }).catch(e => { p.noBody = true; console.warn('[tiles] no self view:', e.message); });
  }

  // ---------------------------------------------------------------- moving
  const vS = new THREE.Vector3(), vE = new THREE.Vector3(), vT = new THREE.Vector3(), vD = new THREE.Vector3(), vP = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();
  function arm(rig, S, x, y, z, out) {
    const sh = rig.j['sh' + S], el = rig.j['el' + S], ha = rig.j['hand' + S], d = S === 'L' ? 1 : -1; if (!sh || !el || !ha) return;
    sh.getWorldPosition(vS); vT.set(x, y, z); const L1 = Math.abs(el.position.y) || .27, L2 = (Math.abs(ha.position.y) || .24) + .03; vD.subVectors(vT, vS); let D = vD.length(); vD.divideScalar(D || 1); D = clamp(D, .06, (L1 + L2) * .995);
    const a = (L1 * L1 + D * D - L2 * L2) / (2 * D), h = Math.sqrt(Math.max(0, L1 * L1 - a * a)); vP.set(d * out, -1, -.25); vP.addScaledVector(vD, -vP.dot(vD)).normalize();
    vE.copy(vS).addScaledVector(vD, a).addScaledVector(vP, h); vT.copy(vS).addScaledVector(vD, D);
    sh.parent.getWorldQuaternion(q1); q2.copy(q1).invert(); vP.subVectors(vE, vS).normalize().applyQuaternion(q2); sh.quaternion.setFromUnitVectors(DOWN, vP);
    q1.multiply(sh.quaternion); q2.copy(q1).invert(); vP.subVectors(vT, vE).normalize().applyQuaternion(q2); el.quaternion.setFromUnitVectors(DOWN, vP);
  }
  function choose(p) { let w = 0; for (const l of p.loops) w += l[1]; let k = p.r() * w; for (const l of p.loops) if ((k -= l[1]) <= 0) return l[0]; return 'watch'; }
  function start(p, name, sec) { const A = ACTS[name]; if (!A) return; p.act = name; p.at = 0; p.dur = sec || A.d * (.8 + p.r() * .5); p.hot = 1; }

  function animate(p, dt) {
    p.t += dt; p.at += dt;
    for (let i = p.queue.length - 1; i >= 0; i--) { const q = p.queue[i]; q.w -= dt; if (q.w <= 0) { p.queue.splice(i, 1); start(p, q.a, q.s); } }
    if (p.at > p.dur) { const n = p.m.status === 'lobby' ? (p.r() < .5 ? 'box' : 'gulp') : p.m.hand ? 'hand' : choose(p); start(p, n); p.hot = 0; }
    const A = ACTS[p.act], v = A.f(p.at, p), c = p.cur, k = 1 - Math.exp(-dt * (p.hot ? 15 : 6));
    for (const n of KEYS) c[n] += ((v[n] ?? REST[n]) - c[n]) * k;
    // standing up and walking off, the chair keeps turning
    const gone = p.m.status === 'live' && p.id !== 'boss'; if (gone && !p.was) { p.was = 1; p.spinV = 7 * p.dir; hold(p, true); }
    if (!gone && p.was) { p.was = 0; hold(p, false); }
    p.away = clamp(p.away + (gone ? dt / 1.15 : -dt / .5)); p.spinV *= Math.exp(-dt * .55); p.spin += p.spinV * dt * clamp(p.away * 2);
    p.chair.rotation.y = p.spin + .06 * s(p.t * .5); p.chair.position.x = .05 * p.away * p.dir;
    const rig = p.rig, w = p.away * p.away * (3 - 2 * p.away);
    if (rig) {
      const j = rig.j, H = p.H; rig.root.visible = p.away < .98;
      if (rig.root.visible) {
        rig.root.position.set(c.x + w * 1.1 * p.dir, c.y * p.sc + w * .42, c.z - w * .1); rig.root.rotation.y = c.turn + w * 1.2 * p.dir;
        rig.setFace?.({ mouth: clamp(c.mouth), smile: c.smile, brow: c.brow, blink: c.blink, lookX: c.ex, lookY: c.ey });
        rig.curl?.('R', c.curl); rig.curl?.('L', p.act === 'sip' || p.act === 'phone' ? .3 : c.curl);
        rig.update(dt);
        const br = .008 * s(p.t * 1.5 + p.sd);
        j.hips.position.x = 0; j.hips.position.z = 0; j.hips.position.y = rig.rest?.hipsY ?? j.hips.position.y; j.hips.rotation.set(0, 0, 0);
        j.spine.rotation.set(c.lean * .5 + br, 0, c.side * .5); j.chest.rotation.set(c.lean * .5 - br, 0, c.side * .5);
        j.neck.rotation.set(c.hp * .4 - c.lean * .5, c.hy * .4, c.hr * .4); j.head.rotation.set(c.hp * .6 - c.lean * .4, c.hy * .6, c.hr * .6);
        rig.root.updateMatrixWorld(true);
        const ox = rig.root.position.x, oy = H - .1 + c.y, oz = rig.root.position.z, q = p.sc;
        arm(rig, 'L', ox + c.lx * q, oy + c.ly * q, oz + c.lz, .9); arm(rig, 'R', ox + c.rx * q, oy + c.ry * q, oz + c.rz, .9);
        rig.root.updateMatrixWorld(true);
      }
      const hr = j.handR; p.mug.visible = p.act === 'sip' && p.away < .1 && c.ry > -.4; if (p.mug.visible) { hr.getWorldPosition(vT); p.mug.position.set(vT.x + .03, vT.y + .035, vT.z + .045); p.mug.rotation.set(-clamp((p.at - .9) * 1.4) * clamp((3.1 - p.at) * 2) * .75, .5, 0); }
      p.phone.visible = p.act === 'phone' && p.away < .1 && c.ry > -.12; if (p.phone.visible) { hr.getWorldPosition(vT); p.phone.position.set(vT.x + .022, vT.y + .03, vT.z + .01); p.phone.rotation.set(-.25, 0, -.14); }
      p.box.visible = p.act === 'box' && p.away < .1;
    } else if (p.boss) { p.boss.update(dt, c, p); }
    // the line: now and then somebody freezes for a second
    if (p.lag > 0) p.lag -= dt; else if (p.r() < dt * (.012 + .03 * p.net * p.net)) p.lag = .5 + p.r() * 1.3;
  }

  // ---------------------------------------------------------------- drawing
  const oldC = new THREE.Color();
  function draw(p, dt, time, snap = false) {
    const left = p.m.status === 'left';
    p.dark = clamp(p.dark + (left ? (p.leftT = (p.leftT || 0) + dt) > 1.5 ? dt / .8 : 0 : -dt / .4)); if (!left) p.leftT = 0;
    const glT = left ? clamp(p.leftT * 1.1) * (p.dark < 1 ? 1 : 0) : phase2 ? .1 + .16 * Math.max(0, s(time * .7 + p.sd * 3)) : 0; p.gl += (glT - p.gl) * Math.min(1, dt * 7);
    const frozen = left || p.lag > 0; if (!frozen) animate(p, Math.min(dt, .25)); p.pix += ((p.lag > 0 ? .3 : 0) - p.pix) * .5;
    const L = p.set.light, bl = blue * (p.id === 'boss' ? .5 : 1), rt = R.getRenderTarget(), ac = R.autoClear, tm = R.toneMapping, sa = R.shadowMap.autoUpdate, al = R.getClearAlpha(); R.getClearColor(oldC); const xr = R.xr.enabled; R.xr.enabled = false; R.shadowMap.autoUpdate = false;
    if (p.dark < 1 && !p.noBody) {
      for (const q of P.values()) if (q.group) q.group.visible = q === p;   // P, not order: whoever isn't in this run mustn't stay in the picture
      const e = .5 + .5 * Math.max(0, s(time * 2.1 + p.sd)) * Math.abs(s(time * 5.7)); key.color.set(L.key); key.intensity = L.k; hemi.color.set(L.fill); hemi.groundColor.set('#4a3a30'); hemi.intensity = 1.05; rim.color.set(L.rim); rim.intensity = L.r; scr.intensity = .35 + .55 * e + bl * 3; scr.color.set(bl > .1 ? '#2a55ff' : '#9cc0ff');
      if (!stage.environment && G.scene.environment) { stage.environment = G.scene.environment; stage.environmentIntensity = .35; }
      const c = p.cam, w = .004; cam.fov = c.f; cam.position.set(c.x + w * s(time * .9 + p.sd), c.y + w * s(time * 1.3), c.z); cam.up.set(Math.sin(c.roll), Math.cos(c.roll), 0); cam.lookAt(c.x * .3, c.look, 0); cam.updateProjectionMatrix();
      // only the one who is in the picture (and the lamps) needs its matrices: everybody else in the stage is hidden anyway
      stage.matrixWorldAutoUpdate = false; for (const ch of stage.children) if (ch === p.group || ch.isLight || !ch.isGroup) ch.updateMatrixWorld(true);
      R.autoClear = true; R.setClearColor(0, 0); R.setRenderTarget(cell); R.clear(); G.bus.emit('tileBefore', { cam, root: p.group, h: CH }); try { R.render(stage, cam); } finally { G.bus.emit('tileAfter', cam); }
    }
    U.tBack.value = p.back; U.tCard.value = p.card; U.uT.value = time % 60; U.uSeed.value = p.sd; U.uGl.value = p.gl; U.uDark.value = p.noBody && p.m.status !== 'left' ? 1 : p.dark; U.uPix.value = p.pix; U.uVirt.value = p.set.virtual ? 1 : 0; U.uBlue.value = bl * .85; U.uLed.value = p.set.leds ? 1 : 0;
    U.uExp.value = .82 + .05 * s(time * .4 + p.sd); U.uGrain.value = p.set.light.k < 2 ? .06 : .032; U.uBg.value.set(p.cur.x * -.03, .0, .93, p.away > .5 ? 1 : .96);
    const x = p.slot % COLS * CW, y = (p.slot / COLS | 0) * CH; atlas.viewport.set(x, y, CW, CH); atlas.scissor.set(x, y, CW, CH); R.autoClear = false; R.setRenderTarget(atlas); R.render(fscene, fcam);
    if (snap || !p.reading && p.rendered > 2 && (time - p.want < 1.5 || !p.rig && !p.photo && calm() && time - (p.asked ?? -9) > 1)) { p.asked = time; read(p, x, y, snap); }
    R.setRenderTarget(rt); R.setClearColor(oldC, al); R.autoClear = ac; R.toneMapping = tm; R.shadowMap.autoUpdate = sa; R.xr.enabled = xr; p.last = time; p.rendered = (p.rendered || 0) + 1;
  }
  // A picture is only fetched from the graphics chip while the loading has nothing on its way there: otherwise the page stands still until the
  // chip is through (3 s on a first start). Whoever needs one asks the loading to pause (G.warmup.hold); after 4 s it is fetched anyway.
  let since = 0; const calm = () => !G.warmup?.busy || since > 0 && performance.now() - since > 4000;
  // everybody's headshot: once, sitting straight and looking into the camera, in a corner of the atlas nobody sees. (Taken from the running
  // picture it caught them leaning into the lens: Kevin's was the edge of his hat. And whoever was already up and fighting never got one.)
  function portrait(p) {
    const used = new Set([...P.values()].map(q => q.slot)); let f = 0; while (used.has(f)) f++; if (f >= COLS * ROWS) return;
    const keep = {}; for (const k of ['m', 'away', 'spin', 'spinV', 'was', 'act', 'at', 'dur', 'slot', 'dark', 'gl', 'lag', 'pix', 'leftT', 'queue', 'cur', 'last', 'rendered']) keep[k] = p[k];
    Object.assign(p, { m: { ...p.m, status: 'in', speaking: 0, hand: 0 }, away: 0, spin: 0, spinV: 0, act: 'watch', at: 1, dur: 9, slot: f, dark: 0, gl: 0, lag: 0, pix: 0, leftT: 0, queue: [], cur: { ...REST } });
    if (keep.was) { p.was = 0; hold(p, false); }
    draw(p, 0, T.time, true); Object.assign(p, keep); if (keep.was) hold(p, true);
  }
  function read(p, x, y, snap = false) {
    p.reading = true; const buf = p.buf ||= new Uint8Array(CW * CH * 4);
    R.readRenderTargetPixelsAsync(atlas, x, y, CW, CH, buf).then(() => {
      p.reading = false; const c = p.view ||= cv(CW, CH), g = c.getContext('2d', { willReadFrequently: true }), im = p.im ||= g.createImageData(CW, CH), row = CW * 4; for (let i = 0; i < CH; i++) im.data.set(buf.subarray((CH - 1 - i) * row, (CH - i) * row), i * row); g.putImageData(im, 0, 0);
      if (!p.photo && !p.noBody && (p.rig?.meshes?.length || p.boss) && (snap || !p.rig && p.m.status !== 'left' && p.away < .02 && Math.abs(p.cur.x) < .05 && p.cur.y > -.05 && Math.abs(p.cur.hp) < .2)) { const f = cv(128, 128); const z = f.getContext('2d', { willReadFrequently: true }); z.imageSmoothingQuality = 'high'; z.drawImage(c, CW / 2 - 66, 14, 132, 132, 0, 0, 128, 128); p.photo = f; p.m.photo = f; M.emit?.('photo', { id: p.id }); }
    }).catch(() => { p.reading = false; });
  }

  // ---------------------------------------------------------------- what they make of it
  T.act = (id, a, sec, wait = 0) => { if (id === 'all') { for (const p of order) if (p.m.status === 'in') p.queue.push({ a, s: sec, w: wait + p.r() * .35 }); } else { const p = P.get(id); if (p && p.m.status !== 'left') p.queue.push({ a, s: sec, w: wait }); } };
  T.react = T.act;
  const some = (k, a, wait = .1) => { for (const p of order) if (p.id !== 'boss' && p.m.status === 'in' && p.r() < k) p.queue.push({ a: Array.isArray(a) ? a[p.r() * a.length | 0] : a, w: wait + p.r() * .45 }); };
  const next = () => order.find(p => p.id !== 'boss' && p.m.status === 'in');
  const B = G.bus;
  B.on('hit', d => { const n = d.dmg || 10; if (n >= 30) some(.75, ['shock', 'shock', 'wince', 'hide', 'facepalm']); else if (n >= 15) some(.35, ['wince', 'shock', 'laugh']); T.act('boss', 'laugh', 1); });
  B.on('bossHurt', d => { some((d.dmg || 5) > 14 ? .5 : .16, ['cheer', 'clap', 'thumbs', 'laugh', 'nod']); T.act('boss', 'wince', .5); });
  B.on('dodge', d => { if (d.perfect) some(.35, ['clap', 'nod', 'thumbs']); });
  B.on('heal', () => some(.2, ['nod', 'sip', 'chin'])); B.on('exhausted', () => some(.4, ['lean', 'facepalm', 'shake']));
  B.on('empDead', () => { some(.9, ['hide', 'shock', 'box', 'shake']); const n = next(); if (n) n.queue.push({ a: 'gulp', w: 1.4 }); T.act('boss', 'nod'); });
  B.on('empEnter', () => some(.6, ['wave', 'thumbs', 'clap', 'lean'], .5));
  B.on('half', () => { blue = 1; T.act('all', 'shock', 3); }); B.on('phase', d => { phase2 = d.n === 2; if (phase2) T.act('all', 'hide', 2.5); }); B.on('run', () => { phase2 = false; blue = 0; sync(); for (const p of order) { p.dark = 0; p.gl = 0; p.queue.length = 0; } });
  B.on('fight', () => { phase2 = G.boss?.phase === 2; }); B.on('bossDead', () => { blue = 0; T.act('all', 'cheer', 6); for (const p of order) if (p.m.status === 'left') { p.m.back = true; } });
  const replain = () => { for (const p of order) if (p.rig) plain(p.rig.root); }; B.on('half', replain); B.on('phase', replain);
  B.on('intro', d => { const b = d.beat; if (b === 'mute') T.act('all', 'lean', 2); else if (b === 'hear') T.act('all', 'thumbs', 2.4); else if (b === 'good') some(.85, ['nod', 'clap', 'wave', 'laugh'], 0); else if (b === 'laidoff') T.act('all', 'shock', 3.4); else if (b === 'ding' || b === 'door') T.act('all', 'ding', 2.6); });
  B.on('callout', d => { T.act(d.by, 'point', 1.8); }); B.on('note', d => { T.act(d.by, d.strike ? 'facepalm' : 'write', 2.2); }); B.on('baited', () => some(.9, ['facepalm', 'shake']));
  M.on?.('react', d => T.act(d.id, { like: 'thumbs', heart: 'nod', laugh: 'laugh', wow: 'shock', clap: 'clap', sad: 'facepalm' }[d.kind] || 'nod')); M.on?.('chat', d => T.act(d.id, 'type', 1.2)); M.on?.('hand', d => d.on && T.act(d.id, 'hand', 3));
  M.on?.('speak', d => { const p = P.get(d.id); if (p) { p.rig?.talk?.(d.sec); p.boss?.talk?.(d.sec); } }); M.on?.('people', sync); M.on?.('lobby', d => T.act(d.id, 'gulp', 2.4));

  T.uv = id => { const p = P.get(id); if (!p) return { x: 0, y: 0, w: 1 / COLS, h: 1 / ROWS }; return { x: p.slot % COLS / COLS, y: (p.slot / COLS | 0) / ROWS, w: 1 / COLS, h: 1 / ROWS }; };
  T.canvas = id => { const p = P.get(id); if (!p) return null; p.want = T.time; return p.view; };
  T.photo = id => P.get(id)?.photo || null;
  T.people = P; T.time = 0;
  let pace = 1, pics = 9;                                                 // one face now and then, never in the same frame as the live picture; the wall in sight gets three times as many
  T.update = (g, dt, raw = dt) => {
    const time = T.time += Math.min(dt, .1); blue = Math.max(0, blue - dt / 3.2); if (!order.length) sync(); if (!order.length) return;
    const nb = order.find(p => !p.built && (!G.people || G.people.ready(p.id))); if (nb) { build(nb); draw(nb, .03, time); return; } T.ready = order.every(p => p.built); // bodies come from the background (people.js): nobody waits for them
    const wants = order.some(p => p.built && p.rig && !p.photo && !p.noBody && p.m.status !== 'left' && ((p.shots || 0) < 3 || p.reading)), W = G.warmup;
    if (wants) { since ||= performance.now(); if (W) W.hold = performance.now(); } else if (since) { since = 0; if (W) W.hold = 0; }
    const up = calm() && order.find(p => p.built && !p.photo && !p.noBody && !p.reading && p.rig && p.m.status !== 'left' && (p.shots || 0) < 3); if (up) { up.shots = (up.shots || 0) + 1; portrait(up); return; }
    const fresh = order.some(p => p.built && !p.noBody && (p.rendered || 0) < 3), wall = (M.wallSeen ?? 1) > 0, gap = 1 / (wall ? 30 : 10), every = G.state !== 'fight' ? 2 : wall ? 4 : 8; pace += raw; pics++;   // per second AND per picture: a slow computer pays for a face in every 4th picture at most
    if (!fresh) { if (pace < gap || pics < every) return; if (pics < every + 2 && G.livecam?.due?.(raw)) return; } pace = Math.min(pace - gap, gap); pics = 0;
    // whoever is speaking, leaving or getting up is drawn more often
    let best = null, bs = -1; for (const p of order) { if (!p.built) continue; if (p.dark >= 1 && p.m.status === 'left' && p.rendered > 3 && time - p.last < 3) continue; let w = time - p.last; if (p.m.speaking || (p.m.status === 'left' && p.dark < 1) || (p.away > 0 && p.away < 1) || p.m.status === 'lobby') w *= 3; if (p.away >= 1 && Math.abs(p.spinV) < .3) w *= .3; if (w > bs) { bs = w; best = p; } }
    if (best) draw(best, Math.min(.4, time - best.last), time);
  };
  /** while loading: one body built and drawn per call, false when everybody whose body is ready has a face */
  T._parts = { build, draw, stage, cam, cell, order: () => order };
  T._draw = p => draw(p, .03, T.time);                          // for measuring (notes/s6/weigh.mjs)
  T.warm = () => { if (!order.length) sync(); const p = order.find(q => !q.built && (!G.people || G.people.ready(q.id))) || order.find(q => q.built && (q.rendered || 0) < 3); if (!p) return false; if (!p.built) build(p); draw(p, .03, T.time += .03); return true; };
  T.dispose = () => { cell.dispose(); atlas.dispose(); };
  sync(); return T;
}
