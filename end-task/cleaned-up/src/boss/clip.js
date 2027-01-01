// PAPERCLYPSE, THE HELPFUL: 21 metres of chrome wire that thinks it is a cobra and used to be a paperclip.
// The wire is never keyframed as positions. A pose is only WHERE THE WIRE BENDS (angle per metre), so going from
// one pose to another really bends and unbends it, at constant length, like the thing on your desk.
import * as THREE from 'three';

const N = 152, LEN = 14.4, DS = LEN / N;       // front: from the floor under the boss to the free tip
const M = 60, TAIL = 7.6, TS = TAIL / M;       // tail: dragged behind over the floor
const SIDES = 16, RAD = .2;
const D2R = Math.PI / 180, UP = new THREE.Vector3(0, 1, 0);
const unwind = (a, v, dt) => { if (v || !a) return a; a = Math.atan2(Math.sin(a), Math.cos(a)) * Math.exp(-dt * 13); return Math.abs(a) < .002 ? 0 : a; };   // a stopped spin eases back to upright
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const lerp = (a, b, k) => a + (b - a) * k;
const EASE = {
  io: k => k * k * (3 - 2 * k),
  out: k => 1 - Math.pow(1 - k, 3),
  in: k => k * k * k,
  snap: k => 1 - Math.pow(1 - k, 5),
  back: k => { const c = 1.9; const q = k - 1; return 1 + (c + 1) * q * q * q + c * q * q; },
  elastic: k => k <= 0 ? 0 : k >= 1 ? 1 : 1 + Math.pow(2, -9 * k) * Math.sin((k * 10 - .75) * 2.0944),
  lin: k => k,
};

// ── poses ────────────────────────────────────────────────────────────────────────────────────────────────────
// seg: [metres, a, p, y, z] = over that length the wire turns by so many degrees:
//   a in its own plane (the loops of a paperclip, + is to the boss's right) · p up (+) / down (-) · y around the vertical · z around the forward axis
// it starts on the floor under the boss, pointing forward. ox/oz/h move that start. face = metres along the wire where the glasses sit (they slide!)
const HOOD = (lean = 0, bend = 0) => [[.75, 0, 90 + lean], [2.5, 0, bend], [2.98, 180, 0], [1.85, 0, 0], [2.45, 180, 0], [1.45, 0, 0], [1.88, 180, 0], [.5, 0, 0]], HF = { ox: .95, face: 4.75, tie: 12.95 };
export const POSES = {
  idle: { seg: HOOD(-3, -6), ...HF, sway: 1 },
  clip: { seg: HOOD(0), ...HF, sway: .4 },
  rear: { seg: HOOD(24, -6), ...HF, oz: -.5, sway: .3 },
  curtsy: { seg: HOOD(-8, -54), ...HF, sway: .3 },
  strike:  { seg: [[.75, 0, 62], [2.3, 0, -84], [2.98, 180, 0], [1.6, 0, 0], [2.45, 180, 0], [1.2, 0, 0], [1.88, 180, 0], [.95, 0, 0]], ox: .95, oz: .5, face: 4.5, tie: 11.75, ease: 'snap' },     // the whole hood slaps the floor in front, about 5 m
  slam:    { seg: [[.6, 0, 40], [2.6, 0, -40], [2.98, 180, 0], [1.6, 0, 0], [2.45, 180, 0], [1.2, 0, 0], [1.88, 180, 0], [.95, 0, 0]], ox: .95, oz: .8, face: 4.6, tie: 11.75, ease: 'snap' },
  tower:   { seg: [[1.1, 0, 90], [13.3, 0, 0]], face: 13.6, sway: .5, lag: .35 },                                                                                                               // dead straight up, 14 m. then 'spear' = the longest slam in the game
  spear:   { seg: [[.5, 0, 14], [1.6, 0, -14], [12.3, 0, 0]], h: .1, face: 13.6, ease: 'snap', lag: .18 },                                                                                          // dead straight forward along the floor, 14 m
  spearHi: { seg: [[.9, 0, 50], [1.6, 0, -50], [11.9, 0, 0]], h: .1, face: 13.6, ease: 'snap' },
  drawn:   { seg: [[.75, 0, 95], [1.2, 0, 20], [1.6, 0, -160], [1.8, 0, 60], [1.8, 0, 100], [1.6, 0, -170], [5.6, 0, 62]], oz: -.6, face: 13.7, sway: .3 },                                              // folded back like an S: a snake about to bite
  bite:    { seg: [[1.2, 0, 34], [3.2, 0, -46], [5, 0, 14], [5, 0, -4]], face: 13.8, ease: 'snap', lag: .1 },
  whipL:   { seg: [[1, 0, 38], [2.6, 0, -8, 78], [4, 0, -14, 62], [6.8, 0, -8, 40]], face: 13.7, sway: .3, lag: .2 },                                                                               // wire flung to the boss's left, ready to sweep
  whipR:   { seg: [[1, 0, 38], [2.6, 0, -8, -78], [4, 0, -14, -62], [6.8, 0, -8, -40]], face: 13.7, sway: .3, lag: .2 },
  sweepL:  { seg: [[.7, 0, 18, 30], [2, 0, -18, 34], [11.7, 0, 0, 46]], h: .15, face: 13.8, ease: 'snap', lag: .3 },                                                                                 // end of a sweep, on the left. whipR -> sweepL = lash across the whole front
  sweepR:  { seg: [[.7, 0, 18, -30], [2, 0, -18, -34], [11.7, 0, 0, -46]], h: .15, face: 13.8, ease: 'snap', lag: .3 },
  coil:    { seg: [[.5, 0, 5], [13.9, 0, 0, 640]], ox: -1.15, face: 13.7, sway: .15 },                                                                                                                // a spring, flat on the floor. windup for jumps, rings, launches
  spring:  { seg: [[.5, 0, 24], [13.9, 0, 0, 900]], ox: -.85, face: 13.7, ease: 'elastic' },                                                                                                          // the same spring, let go
  wheel:   { seg: [[14.4, 0, 712]], h: .1, face: 5.2, sway: 0, rollV: 9 },                    // a hoop, standing up. set clip.roll(rad/s) and it rolls
  ring:    { seg: [[.6, 0, 4, -90], [13.8, 0, -4, 352]], ox: 0, oz: 2.2, face: 13.7, sway: .1, lag: .3 },                                                                                               // one big circle around the boss, 2.2 m
  bigring: { seg: [[14.4, 0, 0, 330]], ox: -2.5, oz: 0, yaw: 0, face: 13.7, sway: .1, lag: .35 },
  drill:   { seg: [[.8, 0, 30], [1, 0, 6], [12.6, 0, 0, 0, 1500]], h: .5, face: 14, ease: 'out', twV: 16 },                                                                                                   // corkscrew forward. clip.twist(rad/s) turns it
  hook:    { seg: [[.7, 0, 30], [1.5, 0, -30], [7.4, 0, 0, 6], [3.6, 0, 0, -196], [1.2, 0, 0, 0]], h: .1, face: 10.8, ease: 'snap', lag: .15 },                                                         // reaches out and closes behind them: the grab
  question: { seg: [[6.9, 0, 2, 720], [.7, 0, 88], [1.15, 0, 0], [.5, 58, 0], [4.7, -258, 0], [.4, 0, 0]], ox: -.65, face: 11.6, sway: .6, ease: 'back' },
  arch:    { seg: [[.9, 0, 90], [2.6, 0, 0], [3.4, 0, -180], [2.8, 0, 0], [4.7, 0, 90]], face: 5.2, oz: -.6, sway: .2 },                                                                                // over the top and nailed into the floor in front
  bars: { seg: [[.6, 0, 90], [2.9, 0, 0], [1.1, 180, 0], [2.6, 0, 0], [1.1, -180, 0], [2.6, 0, 0], [1.1, 180, 0], [2.4, 0, 0]], ox: 1.2, face: 4, sway: .2 },
  spread:  { seg: [[.75, 0, 90], [1.5, -62, 0], [6.2, 236, 0], [2, 60, 0], [3.9, 210, 0]], ox: .2, face: 5.2, tie: 6.2, sway: .8 },                                                                      // hood wide open: threat display, storms, summoning
  crown:   { seg: [[.75, 0, 90], [2.4, 0, 0], [11.2, 0, 0, 0, 0]].slice(0, 2).concat([[1.2, 0, -78], [10, 0, 0, 640]]), face: 4.2, sway: .8 },                                                          // a halo turning over his own head: missiles from above
  stun: { seg: [[.75, 0, 78], [2.5, 0, -52, 10], [2.98, 190, -20], [1.85, 0, -14], [2.45, 170, 20], [1.45, 20, 0], [1.88, 150, 0], [.5, 0, 0]], ...HF, sway: 1.7, ease: 'out' },
  hurt: { seg: [[.75, 0, 116], [2.5, 14, 10], [2.98, 160, 20], [1.85, -8, 0], [2.45, 196, 0], [1.45, 0, 0], [1.88, 180, 0], [.5, 0, 0]], ...HF, oz: -.4, ease: 'snap' },
  dive:    { seg: [[.7, 0, 80], [2, 0, 0], [2.2, 0, -170], [9.5, 0, 0]], face: 13.7, under: true, h: .1, ease: 'in' },                                                                                  // head first through the floor. move the boss, then:
  under:   { seg: [[14.4, 0, 0, 60]], h: -2.4, under: true, face: 13.7 },
  burst:   { seg: [[1, 0, 90], [6.4, 0, 0], [3, 0, -80], [4, 0, -40]], under: true, face: 13.7, ease: 'back' },                                                                                         // out of the floor again
  line:    { seg: [[14.4, 0, 0]], h: 0, oz: -5, face: 13.7, sway: 0 },
  dead:    { seg: [[1, 0, 6, 50], [3, 0, -4, 130], [2.4, 0, 0, -220], [3, 0, 0, 160], [2, 0, 0, -120], [3, 0, 0, 190]], face: 7, sway: 0, ease: 'out' },

  // the helper fidgets: he bends himself into things (drawn for the player, who sees him from behind)
  check:   { seg: [[.7, 0, 88], [.3, -52, 0], [1.5, 0, 0], [.6, 180, 0], [1.6, 0, 0], [.4, -96, 0], [3.3, 0, 0], [.6, 180, 0], [3.2, 0, 0]], ox: -.3, face: 8.6, sway: .5, ease: 'back' },
  heart:   { seg: [[.7, 0, 90], [.2, -42, 0], [1.9, 0, 0], [2.7, 214, 0], [.25, -168, 0], [2.7, 214, 0], [1.9, 0, 0], [.6, 40, 0], [2, 0, -80]], face: 7.4, tie: 6.6, sway: .8, ease: 'back' },
  // names the attack makers use
  raise: { seg: [[.75, 0, 106], [4.1, 0, -18], [2.98, 180, 0], [2.6, 0, 0], [2.45, 180, 0], [1.5, 0, 0]], ox: .95, oz: -.5, face: 6.35, tie: 5.2, sway: .25 },
  loom:    { seg: [[.75, 0, 98], [3, 0, -42], [2.98, 180, 0], [2.2, 0, 0], [2.45, 180, 0], [1.4, 0, 0], [1.4, 150, 0]], ox: .95, oz: -.2, face: 5.2, tie: 11.6, sway: .5 },
  roar:    { seg: [[.75, 0, 96], [1.7, -58, -16], [6.4, 236, 0], [2, 56, 0], [3.5, 210, 0]], ox: .2, face: 5.3, tie: 6.4, sway: 1.6, ease: 'back' },
  proud: { seg: HOOD(8, -2), ...HF, sway: .7, ease: 'back' },
  point:   { seg: [[7.4, 0, 2, 720], [.8, 0, 88], [1.9, 0, 0], [.8, 0, -86], [3.5, 0, 0]], ox: -.66, face: 10.9, sway: .5, ease: 'back' },
  pivot:   { seg: [[8.2, 0, 2, 720], [.8, 0, 84], [2.6, 0, -14], [.9, 0, -66], [1.9, 0, 0]], ox: -.65, face: 13.95, sway: .4 },
  rise:    { seg: [[6.6, 0, 2, 720], [.9, 0, 88], [4.5, 0, 6], [1.3, 0, -84], [1, 0, 0]], ox: -.66, face: 13.7, sway: .5, lag: .2 },
  slump:   { seg: [[4.6, 0, 2, 360], [.9, 0, 72], [2.6, 0, -24], [1.7, 0, -118], [1.4, 0, -14], [3.2, 0, 84, 50]], ox: -.66, face: 9.8, sway: 1.1, ease: 'out' },
  bowdraw: { seg: HOOD(14, 26), ...HF, oz: -.9, sway: .15 },
  dart:    { seg: [[.25, 0, 0], [2.7, 0, 0], [2.98, 180, 0], [2, 0, 0], [2.45, 180, 0], [1.5, 0, 0], [1.88, 180, 0], [.6, 0, 0]], ox: .95, oz: -1.6, h: 1.05, face: 4.45, tie: 11.8, sway: 0, ease: 'out' },
  stuck:   { seg: [[.9, 0, 90], [3.1, 0, 4], [3, 0, -184], [7.4, 0, 0]], face: 5.6, tie: 7.4, oz: -.4, sway: .3, ease: 'out', quiver: 1.4 },
  grab:    { seg: [[.6, 0, 26], [1.2, 0, -26], [.5, 0, 0, -78], [8.6, 0, 0, 262], [3.5, 0, 0, 20]], h: .35, face: 13.7, sway: .3, ease: 'back' },
  clasp:   { seg: [[.6, 0, 30], [1.5, 0, -26], [.6, 0, 0, -92], [10.4, 0, 2, 860], [1.3, 0, 0, 40]], h: .3, face: 13.6, sway: .2, ease: 'snap', lag: .2 },
  whirl:   { seg: [[.6, 0, 16, 62], [2.4, 0, -16, 30], [11.4, 0, 0, 58]], h: .25, face: 13.8, sway: 0 },
};
const ALIAS = { lance: 'spear', stab: 'drawn', spin: 'whirl', hidden: 'under', emerge: 'burst', bow: 'bowdraw', grabready: 'drawn', lunge: 'bite', throw: 'sweepL', dizzy: 'stun', cast: 'spread', open: 'spread', tired: 'slump', winded: 'slump', hold: 'rear', hung: 'stun', off: 'dead', whip: 'pivot', lash: 'spear', windL: 'whipL', windR: 'whipR', stagger: 'stun', laugh: 'proud', jump: 'spring', land: 'coil', crouch: 'coil', type: 'loom', glasses: 'proud' };
for (const k in ALIAS) if (!POSES[k]) POSES[k] = POSES[ALIAS[k]];
export const POSE_NAMES = Object.keys(POSES).filter((k, i, a) => a.findIndex(q => POSES[q] === POSES[k]) === i);

const compiled = new Map();
function compile(def) {
  if (compiled.has(def)) return compiled.get(def);
  const seg = def.seg || POSES.idle.seg, sum = seg.reduce((s, q) => s + q[0], 0), k = sum > LEN ? LEN / sum : 1;
  const c = [0, 1, 2, 3].map(() => new Float32Array(N));
  let s0 = 0;
  const cum = [0, 0, 0, 0], at = (s, ch) => { let acc = 0, x = 0; for (const q of seg) { const L = q[0] * k; if (s >= x + L) acc += (q[ch + 1] || 0); else { acc += (q[ch + 1] || 0) * clamp((s - x) / L); break; } x += L; } return acc; };
  for (let ch = 0; ch < 4; ch++) { let prev = 0; for (let i = 0; i < N; i++) { const v = at((i + 1) * DS, ch); c[ch][i] = (v - prev) * D2R; prev = v; } }
  for (let ch = 0; ch < 4; ch++) for (let n = 0; n < 2; n++) { const q = c[ch].slice(); for (let i = 1; i < N - 1; i++) c[ch][i] = (q[i - 1] + q[i] * 2 + q[i + 1]) / 4; }
  const out = { c, ox: def.ox || 0, oz: def.oz || 0, h: def.h || 0, yaw: (def.yaw || 0) * D2R, pitch: (def.pitch || 0) * D2R, face: def.face ?? 13.7, sway: def.sway ?? .4, under: def.under ? 1 : 0 };
  out.tie = def.tie ?? Math.max(.6, out.face - 1.25);
  compiled.set(def, out); return out;
}
const SCAL = ['ox', 'oz', 'h', 'yaw', 'pitch', 'face', 'tie', 'sway', 'under'];

// ── textures and materials, all drawn here ───────────────────────────────────────────────────────────────────
function canvasTex(w, h, draw, srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function chromeEnv() {   // what the chrome sees: a dark operating system with very big windows
  const t = canvasTex(1024, 512, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#0a1648'); sky.addColorStop(.36, '#1f49c9'); sky.addColorStop(.49, '#cfe2ff'); sky.addColorStop(.51, '#070b1c'); sky.addColorStop(.75, '#0b1a55'); sky.addColorStop(1, '#02030a');
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    const box = (x, y, ww, hh, c, b = 0) => { g.shadowColor = c; g.shadowBlur = b; g.fillStyle = c; g.fillRect(x, y, ww, hh); g.shadowBlur = 0; };
    box(80, 40, 150, 130, '#ffffff', 30); box(330, 70, 60, 150, '#ffd9a0', 20); box(560, 30, 210, 90, '#ffffff', 40); box(850, 80, 90, 130, '#7fd0ff', 25);
    box(0, 236, w, 5, '#ffffff', 10); box(120, 320, 200, 16, '#2ad0ff', 20); box(640, 345, 180, 12, '#ff4d7a', 20); box(420, 400, 120, 40, '#1a49ff', 30);
    g.fillStyle = '#0008'; for (let x = 96; x < 230; x += 48) g.fillRect(x, 36, 5, 140); g.fillRect(560, 72, 210, 5); g.fillRect(660, 26, 5, 98);
  });
  t.mapping = THREE.EquirectangularReflectionMapping; return t;
}

export function createClip(G = {}) {
  const outer = new THREE.Group(); outer.name = 'paperclypse'; const root = new THREE.Group(); root.name = 'paperclypse-world'; root.matrixAutoUpdate = false; outer.add(root);   // everything below is computed in world space; 'outer' is the handle the game moves
  const env = chromeEnv();
  const uni = { uT: { value: 0 }, uCharge: { value: 0 }, uHot: { value: new THREE.Color('#35c8ff') }, uGlitch: { value: 0 }, uHurt: { value: 0 }, uReveal: { value: 1 }, uLen: { value: LEN + TAIL }, uSee: { value: new THREE.Vector4(0, 0, 0, 0) } };   // uSee: whoever stands behind the wire stays visible through it
  const chrome = new THREE.MeshPhysicalMaterial({ color: '#e8eefc', metalness: 1, roughness: .1, envMap: env, envMapIntensity: 1.55, clearcoat: .6, clearcoatRoughness: .05 });
  chrome.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aS; varying float vS; varying vec3 vWN; varying vec3 vWP; uniform float uGlitch,uT;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=aS; vWN=normal; float gb=floor(aS*1.7)+floor(uT*18.); float gr=fract(sin(gb*127.1)*43758.5); transformed.x+=step(1.-uGlitch*.35,gr)*(gr-.8)*3.*uGlitch; ');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vS; varying vec3 vWN; varying vec3 vWP; uniform float uT,uCharge,uGlitch,uHurt,uReveal,uLen; uniform vec3 uHot; uniform vec4 uSee;')
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if(vS>uReveal*uLen) discard;\n if(uSee.w>0.){ vec3 ab=uSee.xyz-cameraPosition, ap=vWP-cameraPosition; float tt=dot(ap,ab)/dot(ab,ab); vec3 dd=ap-ab*tt; dd.y*=.55; float hole=(1.-smoothstep(.45,1.,length(dd)/(.95*max(tt,.05))))*step(tt,.94)*uSee.w; if(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))<hole) discard; }')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { vec3 V=normalize(vViewPosition); float fr=pow(1.-clamp(dot(V,normal),0.,1.),3.);
          float w=fract(vS*.16-uT*(1.1+uCharge*2.2)); float pulse=smoothstep(.82,.97,w)*smoothstep(1.,.97,w);
          float edge=(1.-smoothstep(0.,.5,uReveal*uLen-vS))*step(uReveal,.999);
          totalEmissiveRadiance+=uHot*(fr*(.35+uCharge*1.6)+pulse*(.18+uCharge*5.)+uCharge*uCharge*.35+edge*6.);
          totalEmissiveRadiance+=vec3(1.,.22,.16)*uHurt*(fr*2.5+.25);
          totalEmissiveRadiance+=vec3(.2,.4,1.)*uGlitch*step(.8,fract(sin(floor(vS*6.)*12.9+floor(uT*20.))*43758.5))*3.; }`);
  };
  // the wire
  const RINGS = M + N + 1, geo = new THREE.BufferGeometry(), VN = RINGS * (SIDES + 1);
  const pos = new Float32Array(VN * 3), nor = new Float32Array(VN * 3), aS = new Float32Array(VN), idx = [];
  for (let i = 0; i < RINGS; i++) for (let j = 0; j <= SIDES; j++) aS[i * (SIDES + 1) + j] = i < M ? i * TS : TAIL + (i - M) * DS;
  for (let i = 0; i < RINGS - 1; i++) for (let j = 0; j < SIDES; j++) { const a = i * (SIDES + 1) + j, b = a + SIDES + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('aS', new THREE.BufferAttribute(aS, 1)); geo.setIndex(idx);
  const wire = new THREE.Mesh(geo, chrome); wire.frustumCulled = false; wire.castShadow = wire.receiveShadow = true; root.add(wire);
  const cosT = [], sinT = []; for (let j = 0; j <= SIDES; j++) { cosT.push(Math.cos(j / SIDES * Math.PI * 2)); sinT.push(Math.sin(j / SIDES * Math.PI * 2)); }

  // ── the face: the glasses, two very helpful eyes, the parting ──
  const face = new THREE.Group(); root.add(face);
  const horn = new THREE.MeshPhysicalMaterial({ color: '#2a1208', roughness: .22, metalness: 0, clearcoat: 1, clearcoatRoughness: .08, envMap: env, envMapIntensity: 1.1 });
  const lensMat = new THREE.MeshPhysicalMaterial({ color: '#7fb4ff', roughness: .03, metalness: .1, transparent: true, opacity: .2, envMap: env, envMapIntensity: 2.4, depthWrite: false, side: THREE.DoubleSide });
  const super2 = (r, e = 3.4, n = 56) => { const p = []; for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); const d = Math.pow(Math.pow(Math.abs(c), e) + Math.pow(Math.abs(s), e), -1 / e); p.push(new THREE.Vector3(c * d * r * 1.08, s * d * r * .96, -.06 * c * c)); } return p; };
  const rimG = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(super2(.5), true), 72, .062, 10, true), lensG = new THREE.ShapeGeometry(new THREE.Shape(super2(.5).map(v => new THREE.Vector2(v.x, v.y))));
  const eyeWhite = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .16, emissive: '#c9dcff', emissiveIntensity: .55, envMap: env, envMapIntensity: .5 });
  const irisMat = new THREE.MeshStandardMaterial({ color: '#04060c', emissive: '#1b62ff', emissiveIntensity: .7, roughness: .1 }), pupilMat = new THREE.MeshBasicMaterial({ color: '#000005' }), glint = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const browMat = new THREE.MeshStandardMaterial({ color: '#7a4d22', roughness: .7 });
  const eyes = [];
  for (const sx of [1, -1]) {
    const g = new THREE.Group(); g.position.set(.6 * sx, 0, 0); face.add(g);
    const rim = new THREE.Mesh(rimG, horn); rim.position.z = .34; rim.userData.shadow = true; g.add(rim);
    const lens = new THREE.Mesh(lensG, lensMat); lens.position.z = .35; lens.renderOrder = 5; g.add(lens);
    const ball = new THREE.Group(); g.add(ball);
    ball.add(new THREE.Mesh(new THREE.SphereGeometry(.36, 28, 20), eyeWhite));
    const iris = new THREE.Mesh(new THREE.SphereGeometry(.366, 24, 10, 0, 6.2832, 0, .52), irisMat); iris.rotation.x = Math.PI / 2; ball.add(iris);
    const pup = new THREE.Mesh(new THREE.SphereGeometry(.37, 20, 8, 0, 6.2832, 0, .3), pupilMat); pup.rotation.x = Math.PI / 2; ball.add(pup);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(.045, 8, 6), glint); gl.position.set(.09, .13, .345); g.add(gl);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(.385, 24, 12, 0, 6.2832, 0, Math.PI / 2), chrome2()); lid.rotation.x = -.5; g.add(lid);
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(.075, .62, 4, 10), browMat); brow.rotation.z = Math.PI / 2; const bg = new THREE.Group(); bg.position.set(0, .68, .3); bg.add(brow); g.add(bg); brow.scale.set(1, 1, .7);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(.075, .13, 1.5), horn); arm.position.set(.56 * sx, .1, -.42); arm.rotation.y = .07 * sx; arm.castShadow = true; g.add(arm);
    const tipA = new THREE.Mesh(new THREE.BoxGeometry(.075, .34, .13), horn); tipA.position.set(.51 * sx, -.04, -1.16); tipA.rotation.x = .4; g.add(tipA);
    eyes.push({ g, ball, lid, brow: bg, sx });
  }
  const bridge = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-.12, .1, .33), new THREE.Vector3(0, .22, .4), new THREE.Vector3(.12, .1, .33)), 12, .055, 8), horn); face.add(bridge);
  function chrome2() { return new THREE.MeshStandardMaterial({ color: '#cfdcf5', metalness: 1, roughness: .22, envMap: env, envMapIntensity: 1.2 }); }
  // hair: a boyish side parting, on a paperclip
  { const P = [], NN = [], C = [], I = []; const seed = i => { const x = Math.sin(i * 91.7 + 3.1) * 43758.5; return x - Math.floor(x); }; let v = 0;
    const c0 = new THREE.Color('#5a3515'), c1 = new THREE.Color('#b98243'), q = new THREE.Vector3(), t = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3(), cc = new THREE.Color();
    for (let k = 0; k < 150; k++) {
      const r1 = seed(k), r2 = seed(k + 200), r3 = seed(k + 400), part = -.34, fr = r2 * 2 - 1;   // parting on one side, everything falls away from it
      const x0 = part + (r1 - .5) * .24, side = r3 < .7 ? 1 : -1, z0 = -.45 + r2 * .85, L = (side > 0 ? 1.15 + r1 * .5 : .55 + r1 * .3), w = .085 + r3 * .06;
      const pts = []; for (let s = 0; s <= 7; s++) { const u = s / 7, ang = u * (side > 0 ? 1.9 : 1.75), rr = side > 0 ? .82 : .5; pts.push(new THREE.Vector3(x0 + side * Math.sin(ang) * rr * L * .78, .34 + (Math.cos(ang) - 1) * (side > 0 ? .4 : .42) * L + Math.sin(u * 3.1) * .2 + r3 * .07, z0 + u * (r2 - .3) * .5 + Math.sin(u * 5 + k) * .035 + (z0 > .2 ? u * .16 : 0))); }
      for (let s = 0; s <= 7; s++) { const u = s / 7; t.subVectors(pts[Math.min(7, s + 1)], pts[Math.max(0, s - 1)]).normalize(); b.set(0, 0, 1).cross(t).normalize(); n.crossVectors(t, b); const wr = w * Math.sin(Math.PI * Math.min(1, .16 + u * .82)) * 1.25;
        for (let j = 0; j < 5; j++) { const a = j / 5 * 6.2832; q.copy(b).multiplyScalar(Math.cos(a) * .55).addScaledVector(n, Math.sin(a)); P.push(pts[s].x + q.x * wr, pts[s].y + q.y * wr, pts[s].z + q.z * wr); q.normalize(); NN.push(q.x, q.y, q.z); cc.copy(c0).lerp(c1, clamp(.25 + r1 * .5 + Math.sin(u * 3.1) * .35)); C.push(cc.r, cc.g, cc.b); }
        if (s < 7) for (let j = 0; j < 5; j++) { const a = v + s * 5 + j, a2 = v + s * 5 + (j + 1) % 5; I.push(a, a2, a + 5, a2, a2 + 5, a + 5); } }
      v += 40;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(NN, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
    const hair = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .05, side: THREE.DoubleSide, envMap: env, envMapIntensity: .5 })); hair.position.set(0, .5, -.16); hair.castShadow = true; face.add(hair); face.userData.hair = hair;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14, 0, 6.2832, 0, 1.75), new THREE.MeshStandardMaterial({ color: '#4a2c12', roughness: .75, envMap: env, envMapIntensity: .3 })); cap.scale.set(.86, .4, .5); cap.position.set(.02, .42, -.2); face.add(cap); }

  // ── the tie: real cloth, sort of ──
  const TN = 13, tieP = [], tieV = []; for (let i = 0; i < TN; i++) { tieP.push(new THREE.Vector3(0, 3 - i * .15, 0)); tieV.push(new THREE.Vector3(0, 3 - i * .15, 0)); }
  const tieTex = canvasTex(128, 512, (g, w, h) => { g.fillStyle = '#0c1c66'; g.fillRect(0, 0, w, h); const col = ['#e8412c', '#2fa84f', '#2f7bea', '#f7b916']; g.lineWidth = 20; for (let i = -4, n = 0; i < 16; i++, n++) { g.strokeStyle = col[n & 3]; g.beginPath(); g.moveTo(-10, i * 46); g.lineTo(w + 10, i * 46 + 80); g.stroke(); } g.globalAlpha = .12; g.fillStyle = '#fff'; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1); });
  const tieG = new THREE.BufferGeometry(), tp = new Float32Array(TN * 2 * 3), tuv = [], ti = []; for (let i = 0; i < TN; i++) { tuv.push(0, 1 - i / (TN - 1), 1, 1 - i / (TN - 1)); if (i < TN - 1) { const a = i * 2; ti.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
  tieG.setAttribute('position', new THREE.BufferAttribute(tp, 3)); tieG.setAttribute('uv', new THREE.Float32BufferAttribute(tuv, 2)); tieG.setIndex(ti);
  const tie = new THREE.Mesh(tieG, new THREE.MeshStandardMaterial({ map: tieTex, side: THREE.DoubleSide, roughness: .45, envMap: env, envMapIntensity: .35, emissive: '#ffffff', emissiveMap: tieTex, emissiveIntensity: .16 })); tie.frustumCulled = false; tie.castShadow = true; root.add(tie);
  const knot = new THREE.Group(); root.add(knot);
  { const k = new THREE.Mesh(new THREE.CylinderGeometry(.24, .15, .3, 5), new THREE.MeshStandardMaterial({ map: tieTex, roughness: .45, emissive: '#ffffff', emissiveMap: tieTex, emissiveIntensity: .16 })); k.scale.z = .6; k.position.set(0, -.12, .16); knot.add(k);
    const cm = new THREE.MeshStandardMaterial({ color: '#f4f7ff', roughness: .6, side: THREE.DoubleSide, emissive: '#8fa8e0', emissiveIntensity: .15 });
    for (const sx of [1, -1]) { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(.62 * sx, .1); sh.lineTo(.5 * sx, -.42); sh.closePath(); const f = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .04, bevelSize: .015, bevelThickness: .015, bevelSegments: 1 }), cm); f.position.set(0, .06, .14); f.rotation.y = .3 * sx; f.castShadow = true; knot.add(f); }
    const band = new THREE.Mesh(new THREE.TorusGeometry(.24, .1, 8, 20), cm); band.rotation.x = Math.PI / 2; band.scale.set(1.25, .8, 1.5); knot.add(band); }

  // ── the tail: a pointer when he means it, an hourglass when he is busy (= wide open) ──
  const tailG = new THREE.Group(); root.add(tailG);
  const curMat = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#dfe9ff', emissiveIntensity: .8, roughness: .4 }), curEdge = new THREE.MeshStandardMaterial({ color: '#05070f', roughness: .5 });
  const arrow = new THREE.Group(), hour = new THREE.Group(); tailG.add(arrow, hour);
  { const pts = [[0, 0], [0, -1.62], [.37, -1.27], [.62, -1.86], [.87, -1.75], [.63, -1.18], [1.14, -1.14]]; const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
    const a = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .12, bevelEnabled: false }), curMat), b = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .08, bevelSize: .085, bevelThickness: .01, bevelSegments: 1 }), curEdge); a.position.z = -.06; b.position.z = -.04; a.userData.shadow = true; arrow.add(a, b); arrow.rotation.z = -.36; arrow.position.set(-.15, .35, 0); }
  { const glass = new THREE.MeshPhysicalMaterial({ color: '#bfe0ff', transparent: true, opacity: .35, roughness: .05, envMap: env, envMapIntensity: 2, depthWrite: false }); const prof = [[.02, 0], [.42, .52], [.44, .62]].map(p => new THREE.Vector2(p[0], p[1])); const g = new THREE.LatheGeometry(prof, 20);
    const u = new THREE.Mesh(g, glass), d = new THREE.Mesh(g, glass); d.rotation.x = Math.PI; const pl = new THREE.CylinderGeometry(.52, .52, .1, 20), p1 = new THREE.Mesh(pl, curEdge), p2 = new THREE.Mesh(pl, curEdge); p1.position.y = .67; p2.position.y = -.67; const sand = new THREE.Mesh(new THREE.ConeGeometry(.34, .4, 16), new THREE.MeshBasicMaterial({ color: '#ffd35a' })); sand.position.y = -.42; hour.add(u, d, p1, p2, sand); hour.visible = false; }

  // pointer trails, like in 1995 · and the glint on the glasses that means: now
  const GH = 9, ghG = new THREE.ShapeGeometry(new THREE.Shape([[0, 0], [0, -1.62], [.37, -1.27], [.62, -1.86], [.87, -1.75], [.63, -1.18], [1.14, -1.14]].map(p => new THREE.Vector2(p[0], p[1]))));
  const ghosts = new THREE.InstancedMesh(ghG, new THREE.MeshBasicMaterial({ color: '#9cc6ff', transparent: true, opacity: .34, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), GH); ghosts.frustumCulled = false; ghosts.count = 0; root.add(ghosts); const ghM = Array.from({ length: GH }, () => new THREE.Matrix4()), ghP = new THREE.Vector3(1e9, 0, 0); let ghN = 0, ghT = 0;
  const starTex = canvasTex(256, 256, (g, w) => { const c = w / 2; g.globalCompositeOperation = 'lighter'; for (const [a, L, W] of [[0, 1, 5], [Math.PI / 2, 1, 5], [Math.PI / 4, .5, 4], [-Math.PI / 4, .5, 4]]) { g.save(); g.translate(c, c); g.rotate(a); const q = g.createRadialGradient(0, 0, 0, 0, 0, c * L); q.addColorStop(0, '#fff'); q.addColorStop(.25, 'rgba(170,210,255,.7)'); q.addColorStop(1, 'rgba(60,120,255,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(-c * L, 0); g.lineTo(0, -W); g.lineTo(c * L, 0); g.lineTo(0, W); g.fill(); g.restore(); } const q = g.createRadialGradient(c, c, 0, c, c, c * .4); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(1, 'rgba(80,140,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, w); });
  const star = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending })); star.visible = false; star.renderOrder = 9; root.add(star); let starT = 9;
  // ── the smear: light left behind by fast wire ──
  const TH = 12, TK = 26, trP = new Float32Array(TH * TK * 3), trA = new Float32Array(TH * TK), trI = []; for (let h = 0; h < TH - 1; h++) for (let k = 0; k < TK - 1; k++) { const a = h * TK + k; trI.push(a, a + 1, a + TK, a + 1, a + TK + 1, a + TK); }
  const trG = new THREE.BufferGeometry(); trG.setAttribute('position', new THREE.BufferAttribute(trP, 3)); trG.setAttribute('aA', new THREE.BufferAttribute(trA, 1)); trG.setIndex(trI);
  const trM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: uni.uHot }, vertexShader: 'attribute float aA; varying float a; void main(){ a=aA; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: 'varying float a; uniform vec3 c; void main(){ gl_FragColor=vec4(mix(c,vec3(1.),a*a*.7)*a*1.6,a); }' });
  const trail = new THREE.Mesh(trG, trM); trail.frustumCulled = false; root.add(trail); const trS = new Float32Array(TK); let trT = 1;

  outer.traverse(q => { q.userData.noCrash = q.userData.noEat = true; if (q.isMesh) { for (const m of [].concat(q.material)) m.userData.noFlash = true; if (q !== wire && q !== tie && q !== face.userData.hair && !q.userData.shadow) q.userData.noShadow = true; } });
  // ── state ──
  const cur = { c: [0, 1, 2, 3].map(() => new Float32Array(N)) }, from = { c: [0, 1, 2, 3].map(() => new Float32Array(N)) }; let to = compile(POSES.idle), bt = 1, bd = 1, ease = EASE.io, lag = 0, poseName = 'idle';
  for (let ch = 0; ch < 4; ch++) cur.c[ch].set(to.c[ch]); for (const k of SCAL) cur[k] = from[k] = to[k];
  const NP = Array.from({ length: N + 1 }, () => new THREE.Vector3()), NF = Array.from({ length: N + 1 }, () => new THREE.Vector3()), NT = Array.from({ length: N + 1 }, () => new THREE.Vector3());
  const TP = Array.from({ length: M + 1 }, (_, i) => new THREE.Vector3(0, RAD, -i * TS)), TQ = Array.from({ length: M + 1 }, () => new THREE.Vector3());
  let time = 0, phase = 0, rip = 0, ripT = 9, lastPos = new THREE.Vector3(1e9, 0, 0), vel = new THREE.Vector3(), yawRate = 0, lastYaw = 0, rollA = 0, rollV = 0, twA = 0, twV = 0, spA = 0, spV = 0, charge = 0, chargeTo = 0, hurtV = 0, glitch = 0, glitchTo = 0, busy = false, blink = 2, lidA = 0, mood = 0, moodTo = .35, faceRoll = 0, faceRollTo = 0, scale = 1, talk = 0, first = true;
  const v = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), T = new THREE.Vector3(), F = new THREE.Vector3(), Rv = new THREE.Vector3(), ZA = new THREE.Vector3(0, 0, 1), m4 = new THREE.Matrix4(), qF = new THREE.Quaternion(), qE = new THREE.Quaternion(), prev = Array.from({ length: TK }, () => new THREE.Vector3()), lookAt = new THREE.Vector3(0, 1, 6);
  const rot = (x, ax, a) => x.applyAxisAngle(ax, a);
  let limp = 0, tailK = 1, tailTo = 1, eyesOpen = 1, frozen = false, path = null, pw = 0, pTo = 0, pRate = 5; const limpC = (ch, i) => ch === 2 ? Math.sin(i * .09) * .035 : ch === 1 && i < 6 ? .01 : 0, pv = new THREE.Vector3();

  function pose(p, sec = .35, o = {}) {
    const def = typeof p === 'string' ? (POSES[p] || (console.warn('[clip] no pose', p), POSES.idle)) : p;
    poseName = typeof p === 'string' ? p : (p.name || 'custom'); to = compile(def);
    for (let ch = 0; ch < 4; ch++) from.c[ch].set(cur.c[ch]); for (const k of SCAL) from[k] = cur[k];
    bt = 0; bd = Math.max(.001, sec); const e = o.ease || def.ease || (sec > .3 ? 'io' : 'out'); ease = typeof e === 'function' ? e : EASE[e] || EASE.io; lag = o.lag ?? def.lag ?? 0; rollV = def.rollV || 0; twV = def.twV || 0; spV = 0; if (def.quiver) { rip = def.quiver; ripT = 0; } return api;
  }
  function update(dt, b = {}) {
    const real = Math.min(dt, .1); dt = Math.min(dt, .05); if (frozen) dt = 0; time += dt; outer.updateWorldMatrix(true, false); if (b.anchored) root.matrix.makeRotationY(b.yaw || 0).setPosition(b.pos).invert(); else root.matrix.copy(outer.matrixWorld).invert(); root.matrixWorldNeedsUpdate = true; tailK = lerp(tailK, tailTo, 1 - Math.exp(-dt * 12)); uni.uT.value = time;
    const bp = b.pos || v.set(0, 0, 0), yaw = b.yaw || 0; const cy = Math.cos(yaw), sy = Math.sin(yaw);
    if (first) { lastPos.copy(bp); lastYaw = yaw; }
    v2.subVectors(bp, lastPos); const step = v2.length(); if (step < 4 && dt > 0) vel.lerp(v2.multiplyScalar(1 / dt), 1 - Math.exp(-dt * 9)); lastPos.copy(bp);
    let dy = yaw - lastYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); lastYaw = yaw; if (dt > 0) yawRate = lerp(yawRate, dy / dt, 1 - Math.exp(-dt * 8));
    const fwd = vel.x * sy + vel.z * cy, lat = vel.x * cy - vel.z * sy, sp = Math.hypot(vel.x, vel.z);
    phase += step * 1.5 + dt * .7; ripT += dt; rollA = unwind(rollA + rollV * dt, rollV, dt); twA = unwind(twA + twV * dt, twV, dt); spA = unwind(spA + spV * dt, spV, dt);
    // blend the bends
    if (bt < bd) { bt = Math.min(bd, bt + dt); const g = lag * bd; const kAll = ease(clamp(bt / bd));
      for (let ch = 0; ch < 4; ch++) { const A = from.c[ch], B = to.c[ch], C = cur.c[ch]; for (let i = 0; i < N; i++) { const k = lag ? ease(clamp((bt - g * i / N) / (bd - g))) : kAll; C[i] = A[i] + (B[i] - A[i]) * k; } }
      for (const k of SCAL) cur[k] = from[k] + (to[k] - from[k]) * kAll; }
    if (limp > 0) for (let ch = 0; ch < 4; ch++) for (let i = 0; i < N; i++) cur.c[ch][i] = lerp(to.c[ch][i], limpC(ch, i), limp);
    // walk along the wire
    const sw = cur.sway, R0 = rip * Math.exp(-ripT * 3.2);
    T.set(0, 0, 1); F.set(0, -1, 0); if (cur.pitch) { v3.set(1, 0, 0); rot(T, v3, -cur.pitch); rot(F, v3, -cur.pitch); } if (cur.yaw) { rot(T, UP, cur.yaw); rot(F, UP, cur.yaw); }
    let x = cur.ox, y = RAD + cur.h, z = cur.oz; const leanF = clamp(fwd * .035, -.3, .34) * Math.min(1, sw + .2), leanS = clamp(-lat * .03 - yawRate * .07, -.32, .32) * Math.min(1, sw + .2);
    let tx = T.x, ty = T.y, tz = T.z, fx = F.x, ffy = F.y, fz = F.z, q0; const h = DS * scale;
    for (let i = 0; i <= N; i++) {
      NP[i].set(x, y, z); NT[i].set(tx, ty, tz); NF[i].set(fx, ffy, fz); if (i === N) break;
      const s = i * DS, u = i / N; let a = cur.c[0][i], p = cur.c[1][i], yw = cur.c[2][i], zz = cur.c[3][i];
      const early = s < 3 ? (1 - s / 3) * DS : 0;
      p += (Math.sin(time * 1.35 + s * .5) * .035 * sw - leanF * (s > .7 && s < 3 ? .62 : 0)) * DS; zz += leanS * early * 1.1 + Math.sin(time * .9) * .03 * sw * early;
      if (R0 > .001) { const w = Math.sin(s * 2.6 - ripT * 26) * R0 * (.3 + u); a += w * DS; p += w * .7 * DS; }
      if (a) { const c = Math.cos(a), k = Math.sin(a), rx = ty * fz - tz * ffy, ry = tz * fx - tx * fz, rz = tx * ffy - ty * fx; tx = tx * c - rx * k; ty = ty * c - ry * k; tz = tz * c - rz * k; }
      { const c = Math.cos(p), k = Math.sin(p); q0 = tx; tx = tx * c - fx * k; fx = fx * c + q0 * k; q0 = ty; ty = ty * c - ffy * k; ffy = ffy * c + q0 * k; q0 = tz; tz = tz * c - fz * k; fz = fz * c + q0 * k; }
      if (yw) { const c = Math.cos(yw), k = Math.sin(yw); q0 = tx; tx = tx * c + tz * k; tz = tz * c - q0 * k; q0 = fx; fx = fx * c + fz * k; fz = fz * c - q0 * k; }
      if (zz) { const c = Math.cos(zz), k = Math.sin(zz); q0 = tx; tx = tx * c - ty * k; ty = ty * c + q0 * k; q0 = fx; fx = fx * c - ffy * k; ffy = ffy * c + q0 * k; }
      let n = 1 / Math.hypot(tx, ty, tz); tx *= n; ty *= n; tz *= n; const d = fx * tx + ffy * ty + fz * tz; fx -= tx * d; ffy -= ty * d; fz -= tz * d; n = 1 / Math.hypot(fx, ffy, fz); fx *= n; ffy *= n; fz *= n;
      x += tx * h; y += ty * h; z += tz * h;
    }
    // whole-body spins (hoop, corkscrew, whirl), then into the world
    if (rollA || twA || spA) {
      let hx = 0, hy = 0, hz = 0; for (let i = 0; i <= N; i++) { hx += NP[i].x; hy += NP[i].y; hz += NP[i].z; } hx /= N + 1; hy /= N + 1; hz /= N + 1;
      const c = Math.cos(rollA), s = Math.sin(rollA), c2 = Math.cos(twA), s2 = Math.sin(twA), c3 = Math.cos(spA), s3 = Math.sin(spA);
      for (let i = 0; i <= N; i++) for (const q of [NP[i], NT[i], NF[i]]) { const isP = q === NP[i];
        if (rollA) { const yy = q.y - (isP ? hy : 0), zz = q.z - (isP ? hz : 0); q.y = yy * c - zz * s + (isP ? hy : 0); q.z = yy * s + zz * c + (isP ? hz : 0); }
        if (twA) { const xx = q.x - (isP ? hx : 0), yy = q.y - (isP ? hy : 0); q.x = xx * c2 - yy * s2 + (isP ? hx : 0); q.y = xx * s2 + yy * c2 + (isP ? hy : 0); }
        if (spA) { const xx = q.x, zz = q.z; q.x = xx * c3 + zz * s3; q.z = -xx * s3 + zz * c3; } } }
    const gy = bp.y || 0; for (let i = 0; i <= N; i++) { const q = NP[i]; if (q.z < -2.6 && cur.oz > -3 && !(pw > 0)) q.z = -2.6 + (q.z + 2.6) * .14; const qx = q.x, qz = q.z; q.x = bp.x + qx * cy + qz * sy; q.z = bp.z - qx * sy + qz * cy; q.y += gy; if (cur.under < .5 && q.y < RAD + gy) q.y = RAD + gy; for (const w of [NT[i], NF[i]]) { const wx = w.x, wz = w.z; w.x = wx * cy + wz * sy; w.z = -wx * sy + wz * cy; } }
    // somebody else may lend the wire a path (wrapping round a victim, writing a word)
    pw += clamp(pTo - pw, -dt * pRate, dt * pRate); if (pw > .001 && path) { const w = EASE.io(pw); for (let i = 0; i <= N; i++) { path(i / N, pv, NP[0]); NP[i].lerp(pv, w * clamp(i / 5)); }
      for (let i = 0; i <= N; i++) { const a = NP[Math.max(0, i - 1)], c = NP[Math.min(N, i + 1)]; NT[i].subVectors(c, a).normalize(); NF[i].set(0, -1, 0).addScaledVector(NT[i], NT[i].y); if (NF[i].lengthSq() < .02) NF[i].set(sy, 0, cy); NF[i].normalize(); } } else if (!pTo) path = null;
    // the tail is dragged
    TP[0].copy(NP[0]); if (first || step > 4) for (let i = 1; i <= M; i++) TP[i].set(NP[0].x - sy * TS * i, NP[0].y, NP[0].z - cy * TS * i);
    const fy = cur.under > .5 ? NP[0].y : gy + RAD;
    for (let i = 1; i <= M; i++) { v.subVectors(TP[i], TP[i - 1]); v.y = 0; if (i < 9) { const k = 1 - i / 9; v.x += -sy * TS * k * 1.4; v.z += -cy * TS * k * 1.4; } const d = v.length() || 1e-4; TP[i].set(TP[i - 1].x + v.x / d * TS, lerp(NP[0].y, fy, clamp(i / 6)), TP[i - 1].z + v.z / d * TS); }
    for (let i = 0; i <= M; i++) { const a = TP[Math.max(0, i - 1)], c = TP[Math.min(M, i + 1)]; v.subVectors(a, c).normalize(); const w = Math.sin(i * .27 - phase) * (.24 + Math.min(.5, sp * .075)) * Math.pow(i / M, .8); TQ[i].set(TP[i].x + v.z * w, TP[i].y + (i > M - 12 ? Math.pow((i - M + 12) / 12, 2) * .75 : 0), TP[i].z - v.x * w); }
    // skin the wire
    let o = 0, ao = 0; for (let r = 0; r < RINGS; r++) {
      let P, Fx, Fy, Fz, Tx, Ty, Tz; if (r < M) { const i = M - r; P = TQ[i]; v.subVectors(TQ[Math.max(0, i - 1)], TQ[Math.min(M, i + 1)]).normalize(); Tx = v.x; Ty = v.y; Tz = v.z; Fx = 0; Fy = -1; Fz = 0; } else { const i = r - M; P = NP[i]; Tx = NT[i].x; Ty = NT[i].y; Tz = NT[i].z; Fx = NF[i].x; Fy = NF[i].y; Fz = NF[i].z; }
      let Rx = Ty * Fz - Tz * Fy, Ry = Tz * Fx - Tx * Fz, Rz = Tx * Fy - Ty * Fx; const L = Math.hypot(Rx, Ry, Rz) || 1; Rx /= L; Ry /= L; Rz /= L; Fx = Ry * Tz - Rz * Ty; Fy = Rz * Tx - Rx * Tz; Fz = Rx * Ty - Ry * Tx;
      let rad = RAD * scale; const e = RINGS - 1 - r; if (e < 3) rad *= [0, .9, 1][e]; if (r < 14) rad *= .35 + r / 14 * .65; if (r === 0) rad = 0; if (r < M) rad *= tailK;
      for (let j = 0; j <= SIDES; j++) { const c = cosT[j], s = sinT[j], nx = Rx * c + Fx * s, ny = Ry * c + Fy * s, nz = Rz * c + Fz * s; pos[o] = P.x + nx * rad; pos[o + 1] = P.y + ny * rad; pos[o + 2] = P.z + nz * rad; nor[o] = nx; nor[o + 1] = ny; nor[o + 2] = nz; o += 3; } }
    geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true;
    // face: always looking at whoever is about to need help
    if (b.target) uni.uSee.value.set(b.target.x, (b.target.y || 0) + .95, b.target.z, b.seeThrough ?? .72); else uni.uSee.value.w = 0;
    if (b.target) lookAt.lerp(v.set(b.target.x, (b.target.y || 0) + 1.2, b.target.z), first ? 1 : 1 - Math.exp(-dt * 10)); const fi = clamp(cur.face / DS, 0, N) | 0, fp = NP[fi];
    const open = to.face < 13 ? 1 : 0; v.set(lookAt.x - fp.x, clamp((lookAt.y - fp.y), -9, 3) * .55, lookAt.z - fp.z); if (v.lengthSq() < .5) v.set(sy, 0, cy); v.normalize(); v3.set(sy, 0, cy); if (v.dot(v3) < -.2) v.lerp(v3, .75).normalize();
    m4.lookAt(v, v2.set(0, 0, 0), UP); qF.setFromRotationMatrix(m4); faceRoll = lerp(faceRoll, faceRollTo + leanS * .8 + Math.sin(time * .8) * .04 * sw, 1 - Math.exp(-dt * 9)); qE.setFromAxisAngle(ZA, faceRoll); qF.multiply(qE); if (first) face.quaternion.copy(qF); else face.quaternion.slerp(qF, 1 - Math.exp(-dt * 16));
    face.position.copy(fp).addScaledVector(v, .2 * scale); face.position.y += -.34 * open * scale; face.scale.setScalar(scale * 1.0); if (cur.under < .5 && face.position.y < .7 + gy) face.position.y = .7 + gy;
    talk = Math.max(0, talk - dt); if (talk > 0) face.position.y += Math.abs(Math.sin(time * 17)) * .06;
    blink -= dt; if (blink < 0) { lidA = 1; blink = 1.6 + Math.random() * 3.4; } lidA = Math.max(0, lidA - dt * 7); mood = lerp(mood, moodTo + charge * .5, 1 - Math.exp(-dt * 10));
    for (const e of eyes) { e.lid.rotation.x = lerp(-.95, 1.05, clamp(Math.max(lidA > .5 ? 1 : lidA * 2, mood * .36, 1 - eyesOpen))) - .1; e.lid.rotation.z = -e.sx * mood * .38; e.brow.rotation.z = e.sx * lerp(.12, -.0, clamp(mood)) + e.sx * mood * .42; e.brow.position.y = .72 - mood * .16 + (talk > 0 ? Math.sin(time * 13 + e.sx) * .05 : 0);
      v2.copy(lookAt); face.worldToLocal(v2); e.ball.rotation.y = clamp(Math.atan2(v2.x - e.g.position.x, Math.max(.6, v2.z)), -.5, .5) + (Math.random() < .02 ? (Math.random() - .5) * .1 : 0); e.ball.rotation.x = clamp(-Math.atan2(v2.y, Math.hypot(v2.x, v2.z)), -.45, .5); }
    // tie
    const ti2 = clamp(cur.tie / DS, 0, N) | 0; const kp = NP[ti2]; knot.position.copy(kp); knot.quaternion.slerp(face.quaternion, first ? 1 : .3); knot.scale.setScalar(scale); v3.set(0, -.2, .16).applyQuaternion(knot.quaternion).multiplyScalar(scale); tieP[0].copy(kp).add(v3); const g2 = 13 * dt * dt;
    if (first || step > 4) for (let i = 1; i < TN; i++) { tieP[i].copy(tieP[0]); tieP[i].y -= i * .16; tieV[i].copy(tieP[i]); }
    for (let i = 1; i < TN; i++) { v.subVectors(tieP[i], tieV[i]).multiplyScalar(.965); if (v.length() > 1) v.setLength(1); tieV[i].copy(tieP[i]); tieP[i].add(v); tieP[i].y -= g2; tieP[i].x += Math.sin(time * 3 + i * .5) * .0012; }
    for (let n = 0; n < 3; n++) for (let i = 1; i < TN; i++) { v.subVectors(tieP[i], tieP[i - 1]); const d = v.length() || 1e-4; tieP[i].copy(tieP[i - 1]).addScaledVector(v, .16 * scale / d); if (tieP[i].y < .05 + gy) tieP[i].y = .05 + gy; }
    v3.set(1, 0, 0).applyQuaternion(knot.quaternion); for (let i = 0; i < TN; i++) { const w = (i === TN - 1 ? .015 : i === TN - 2 ? .2 : .09 + i / TN * .17) * scale, q = tieP[i]; tp[i * 6] = q.x - v3.x * w; tp[i * 6 + 1] = q.y - v3.y * w; tp[i * 6 + 2] = q.z - v3.z * w; tp[i * 6 + 3] = q.x + v3.x * w; tp[i * 6 + 4] = q.y + v3.y * w; tp[i * 6 + 5] = q.z + v3.z * w; } tieG.attributes.position.needsUpdate = true; tieG.computeVertexNormals();
    // tail tip
    tailG.position.copy(TQ[M]); tailG.position.y += .15; v.subVectors(TQ[M], TQ[M - 6]); tailG.rotation.set(0, Math.atan2(v.x, v.z) + Math.PI, 0); tailG.scale.setScalar(Math.max(.001, tailK)); arrow.visible = !busy; hour.visible = busy; if (busy) { hour.rotation.z = Math.floor(time * 1.4) * Math.PI + EASE.io(clamp((time * 1.4 % 1) * 2.4)) * Math.PI; hour.position.y = .75 + Math.sin(time * 5) * .05; } else arrow.position.y = 1.75 + Math.sin(time * 2.2) * .08;
    ghT -= dt; if (arrow.visible && tailK > .5 && ghT < 0) { ghT = .045; arrow.updateWorldMatrix(true, false); v.setFromMatrixPosition(arrow.matrixWorld); if (v.distanceTo(ghP) > .22) { ghP.copy(v); for (let i = GH - 1; i > 0; i--) ghM[i].copy(ghM[i - 1]); ghM[0].copy(arrow.matrixWorld); ghN = Math.min(GH, ghN + 1); } else if (ghN > 0) ghN--; for (let i = 0; i < ghN; i++) { m4.copy(ghM[i]); const k = 1 - i / GH; m4.elements[0] *= k; m4.elements[1] *= k; m4.elements[2] *= k; m4.elements[4] *= k; m4.elements[5] *= k; m4.elements[6] *= k; ghosts.setMatrixAt(i, m4); } ghosts.count = ghN; ghosts.instanceMatrix.needsUpdate = true; }
    starT += dt; star.visible = starT < .42 && face.visible; if (star.visible) { const k = starT / .42; v3.set(.62, .2, .42).applyQuaternion(face.quaternion); star.position.copy(face.position).add(v3); star.scale.setScalar((.3 + Math.sin(Math.min(1, k * 1.25) * Math.PI) * 5.2) * scale); star.material.rotation = k * 1.3; }
    // smear: a new row every 1/60 s of game time, whatever the frame rate (one per PICTURE made it metres wide on a slow computer, and half as long at 120 Hz)
    let fast = 0; if (first || dt <= 0 || step > 4) trT = 1; else trT = Math.min(6, trT + real * 60); const rows = Math.floor(trT + 1e-3); trT -= rows;
    for (let k = 0; k < TK; k++) { const q = NP[Math.round((.3 + .7 * k / (TK - 1)) * N)], d = first || dt <= 0 ? 0 : q.distanceTo(prev[k]) / dt; trS[k] = step > 4 ? 0 : clamp((d - 13) / 34) * (.2 + .8 * k / TK) * (k === 0 ? 0 : 1); fast = Math.max(fast, trS[k]); }
    for (let r = 1; r <= Math.max(1, rows); r++) {
      if (rows) for (let h = TH - 1; h > 0; h--) { trP.copyWithin(h * TK * 3, (h - 1) * TK * 3, h * TK * 3); for (let k = 0; k < TK; k++) trA[h * TK + k] = trA[(h - 1) * TK + k] * .84; }
      const f = first ? 1 : r / Math.max(1, rows); for (let k = 0; k < TK; k++) { const q = NP[Math.round((.3 + .7 * k / (TK - 1)) * N)], o = prev[k]; trP[k * 3] = o.x + (q.x - o.x) * f; trP[k * 3 + 1] = o.y + (q.y - o.y) * f; trP[k * 3 + 2] = o.z + (q.z - o.z) * f; trA[k] = trS[k]; }
    }
    for (let k = 0; k < TK; k++) prev[k].copy(NP[Math.round((.3 + .7 * k / (TK - 1)) * N)]);
    trG.attributes.position.needsUpdate = trG.attributes.aA.needsUpdate = true; api.tipSpeed = fast;
    charge = lerp(charge, chargeTo, 1 - Math.exp(-dt * 7)); uni.uCharge.value = charge; hurtV = Math.max(0, hurtV - dt * 3.4); uni.uHurt.value = hurtV; glitch = lerp(glitch, glitchTo, 1 - Math.exp(-dt * 12)); uni.uGlitch.value = glitch; irisMat.emissiveIntensity = .7 + charge * 5 + hurtV * 2; eyeWhite.emissiveIntensity = .55 + charge * .5; first = false;
  }
  const api = {
    root: outer, world: root, wire, face, tie, knot, POSES, material: chrome, len: LEN, tipSpeed: 0, uniforms: uni,
    pose, update, get poseName() { return poseName; }, get done() { return bt >= bd; },
    at: (u, out = new THREE.Vector3()) => out.copy(NP[Math.round(clamp(u) * N)]),              // a point on the wire: 0 = floor under him, 1 = the tip
    tip: (out = new THREE.Vector3()) => out.copy(NP[N]), eyes: (out = new THREE.Vector3()) => out.copy(face.position), tailTip: (out = new THREE.Vector3()) => out.copy(tailG.position),
    roll: s => { rollV = s; return api; }, twist: s => { twV = s; return api; }, spin: s => { spV = s; return api; },
    charge: (k, color) => { chargeTo = k; if (color) uni.uHot.value.set(color); return api; },        // 0..1: light runs up the wire. every windup should use it
    hurt: (k = 1) => { hurtV = Math.min(1, .55 + k * .5); rip = 1.1 * k; ripT = 0; lidA = 1; return api; }, ring: (k = 1) => { rip = k; ripT = 0; return api; },
    glint: () => { starT = 0; return api; }, glitch: k => { glitchTo = k; return api; }, busy: on => { busy = !!on; return api; }, mood: k => { moodTo = k; return api; }, tilt: r => { faceRollTo = r; return api; }, say: (sec = 1.2) => { talk = sec; return api; },
    reveal: k => { uni.uReveal.value = k; const f = k > (TAIL + cur.face) / (LEN + TAIL); face.visible = knot.visible = tie.visible = f; tailG.visible = k > .02; return api; }, scale: s => { scale = s; return api; },
    form: k => api.reveal(k), eyesOpen: k => { eyesOpen = k; return api; }, faceOn: on => { face.visible = on; return api; }, tieOn: on => { tie.visible = knot.visible = on; return api; },
    defeat: k => { limp = k; return api; }, tail: k => { tailTo = k; return api; }, freeze: on => { frozen = !!on; return api; },
    follow: (fn, sec = .25) => { if (fn) { path = fn; pTo = 1; } else pTo = 0; pRate = 1 / Math.max(.02, sec); return api; },   // fn(u 0..1, out, base) -> world point
    coilAt: (p, r = .7, turns = 3, sec = .25) => api.follow(p ? (u, out, b0) => { const px = p.x, pz = p.z, a0 = Math.atan2(b0.x - px, b0.z - pz), k = clamp(u / .3), w = clamp((u - .3) / .7), a = a0 + w * turns * 6.2832, rr = r + (1 - EASE.io(k)) * Math.max(0, Math.hypot(b0.x - px, b0.z - pz) - r); return out.set(px + Math.sin(a) * rr, (p.y || 0) + .25 + w * 1.6 + Math.sin(k * 3.14) * .7 * (w ? 0 : 1), pz + Math.cos(a) * rr); } : null, sec),
    show: on => { root.visible = on; if (on) first = true; return api; }, reset: () => { first = true; pose('idle', .001); rollA = rollV = twA = twV = spA = spV = 0; chargeTo = 0; glitchTo = 0; busy = false; moodTo = .35; faceRollTo = 0; limp = 0; tailTo = tailK = 1; eyesOpen = 1; frozen = false; path = null; pw = pTo = 0; api.reveal(1); return api; },
  };
  return api;
}
export default createClip;
