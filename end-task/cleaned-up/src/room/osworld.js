// PHASE 2 WORLD: inside the OS. The blue screen eats the office; what's left is the desktop. (s71)
// createOSWorld({hx,hz}) -> {group, update(dt,t,focus), setPhase2(k,origin), impact(x,z,r,power), pop(title,text,btns), eat(root), setCast(...), env(renderer), light}
import * as THREE from 'three';

const V3 = THREE.Vector3, C = (h) => new THREE.Color(h);
const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const lerp = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export const U = {
  uEat: { value: 0 }, uEatC: { value: new V3() }, uT: { value: 0 }, uK: { value: 0 }, uGlitch: { value: 0 }, uHeat: { value: 0 }, uDim: { value: 1 },
  uImp: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, -99, 0)) }, tBsod: { value: null },
  uBs: { value: new THREE.Vector4(0, 27.5, 124, 69.75) }, uBz: { value: -112 },
};
const GLSL = `
uniform float uEat,uT,uK,uHeat,uDim; uniform vec3 uEatC; varying vec3 vEatW;
float eatH(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float eatField(vec3 w){vec3 c=floor(w*2.2)/2.2;return length((c-uEatC)*vec3(1.,.8,1.))-uEat+eatH(c)*1.3+eatH(floor(w*.45)+3.)*3.2;}
vec3 osSky(vec3 d){float n=pow(clamp(-d.z*.9+.1-abs(d.y)*.25,0.,1.),3.);float h=exp(-abs(d.y)*5.);
 float s=pow(clamp(d.z*.85+.15-abs(d.y-.05)*.5,0.,1.),4.);
 vec3 c=mix(vec3(.0016,.005,.011),vec3(.003,.038,.046),h);c+=vec3(.006,.030,.34)*n*(.4+.6*h);c+=mix(vec3(.11,.010,.065),vec3(.36,.03,.02),uHeat)*s*h;return c;}
vec3 osFog(vec3 col,vec3 w){vec3 d=w-cameraPosition;float L=length(d);d/=max(L,.001);float a=1.-exp(-pow(L*.0082,1.55));return mix(col,osSky(d),a)*mix(.22,1.,uDim);}
`;
const VERT_W = `#include <project_vertex>
 vec4 eatw=vec4(transformed,1.);
#ifdef USE_INSTANCING
 eatw=instanceMatrix*eatw;
#endif
 vEatW=(modelMatrix*eatw).xyz;`;
const EDGE = `{float g=smoothstep(1.7,.0,abs(eatD));float bl=eatH(floor(vEatW*2.2)+floor(uT*14.));vec3 ec=mix(vec3(.02,.06,1.6),vec3(1.5,1.7,2.6),step(.86,bl))*(1.+2.*step(.6,bl));gl_FragColor.rgb=mix(gl_FragColor.rgb,ec,g*step(.02,uEat)*step(uEat,150.));}`;
const patched = new WeakSet();
// side +1: belongs to the office, is eaten. side -1: belongs to the OS, appears behind the wave.
export function patchEat(mat, side = 1, extra) {
  if (!mat || patched.has(mat) || mat.isShaderMaterial) return mat; patched.add(mat);
  const prev = mat.onBeforeCompile, prevKey = Object.prototype.hasOwnProperty.call(mat, 'customProgramCacheKey') ? mat.customProgramCacheKey : null;
  const pk = 'eat' + side + (prev ? prev.toString() : '') + (extra ? extra.key : '');
  mat.onBeforeCompile = (s, r) => {
    if (prev) prev.call(mat, s, r);
    for (const n of ['uEat', 'uEatC', 'uT', 'uK', 'uHeat', 'uDim']) s.uniforms[n] = U[n];
    s.vertexShader = 'varying vec3 vEatW;\n' + s.vertexShader.replace('#include <project_vertex>', VERT_W);
    s.fragmentShader = GLSL + s.fragmentShader
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n float eatD=99.; if(uEat>.001&&uEat<190.){eatD=eatField(vEatW); if(eatD*${side.toFixed(1)}<0.) discard;}${side > 0 ? ' else if(uEat>=190.) discard;' : ' else if(uEat<=.001) discard;'}`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>\n ${side < 0 ? 'gl_FragColor.rgb=osFog(gl_FragColor.rgb,vEatW);' : ''}\n if(eatD<90.)${EDGE}`);
    if (extra) extra.fn(s);
  };
  mat.customProgramCacheKey = () => pk + (prevKey ? prevKey.call(mat) : '');
  mat.needsUpdate = true; return mat;
}

/* ---------- 90s pixel drawing: any font, thresholded to hard pixels ---------- */
const tmpC = document.createElement('canvas'); tmpC.width = 1024; tmpC.height = 48; const tctx = tmpC.getContext('2d', { willReadFrequently: true });
function ptext(g, s, x, y, o = {}) {
  const font = o.font || '11px Arial, Helvetica, sans-serif', col = o.color || '#000';
  tctx.font = font; tctx.textBaseline = 'alphabetic'; const w = Math.min(1020, Math.ceil(tctx.measureText(s).width) + 4), h = 40;
  tctx.clearRect(0, 0, w + 2, 48); tctx.fillStyle = col; tctx.fillText(s, 1, 28);
  const im = tctx.getImageData(0, 0, w, h), d = im.data; tctx.fillStyle = col; const th = o.th || 105;
  const cc = C(col).convertLinearToSRGB(), R = Math.round(cc.r * 255), G = Math.round(cc.g * 255), B = Math.round(cc.b * 255);
  for (let i = 0; i < d.length; i += 4) { if (d[i + 3] > th) { d[i] = R; d[i + 1] = G; d[i + 2] = B; d[i + 3] = 255; } else d[i + 3] = 0; }
  tctx.putImageData(im, 0, 0);
  const dx = Math.round(o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x); g.imageSmoothingEnabled = false; g.drawImage(tmpC, 0, 0, w, h, dx, Math.round(y) - 28, w, h); return w;
}
const R_ = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
function bevel(g, x, y, w, h, inn = false, face = '#c0c0c0') {
  R_(g, inn ? '#808080' : '#fff', x, y, w, h); R_(g, inn ? '#fff' : '#000', x + 1, y + 1, w - 1, h - 1); R_(g, inn ? '#000' : '#dfdfdf', x + 1, y + 1, w - 2, h - 2); R_(g, inn ? '#dfdfdf' : '#808080', x + 2, y + 2, w - 3, h - 3); R_(g, face, x + 2, y + 2, w - 4, h - 4);
}
function btn(g, x, y, w, s, o = {}) { bevel(g, x, y, w, 19, o.in); ptext(g, s, x + w / 2 + 1, y + 13, { align: 'center' }); if (o.def) { g.strokeStyle = '#000'; g.strokeRect(x - .5, y - .5, w + 1, 20); } }
function titlebar(g, x, y, w, s, active = true) {
  const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, active ? '#000080' : '#707070'); gr.addColorStop(1, active ? '#1a6fd0' : '#a8a8a8'); g.fillStyle = gr; g.fillRect(x, y, w, 16);
  ptext(g, s, x + 3, y + 12, { color: '#fff', font: 'bold 11px Arial, Helvetica, sans-serif', th: 120 });
  bevel(g, x + w - 15, y + 2, 13, 12); ptext(g, '×', x + w - 8, y + 12, { align: 'center', font: 'bold 12px Arial' });
}
function icon(g, k, x, y) {
  if (k === 'x') { g.fillStyle = '#000'; g.beginPath(); g.arc(x + 17, y + 17, 15, 0, 7); g.fill(); g.fillStyle = '#e00000'; g.beginPath(); g.arc(x + 15, y + 15, 15, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.moveTo(x + 9, y + 9); g.lineTo(x + 21, y + 21); g.moveTo(x + 21, y + 9); g.lineTo(x + 9, y + 21); g.stroke(); g.lineWidth = 1; }
  else if (k === '!') { g.fillStyle = '#000'; g.beginPath(); g.moveTo(x + 17, y + 1); g.lineTo(x + 34, y + 32); g.lineTo(x, y + 32); g.fill(); g.fillStyle = '#ffe000'; g.beginPath(); g.moveTo(x + 16, y + 2); g.lineTo(x + 31, y + 30); g.lineTo(x + 1, y + 30); g.fill(); R_(g, '#000', x + 14, y + 11, 4, 11); R_(g, '#000', x + 14, y + 24, 4, 4); }
  else { g.fillStyle = '#000'; g.beginPath(); g.arc(x + 17, y + 17, 15, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 15, y + 15, 15, 0, 7); g.fill(); ptext(g, k === '?' ? '?' : 'i', x + 16, y + 24, { align: 'center', color: '#0000c0', font: 'bold 25px Georgia, serif' }); }
}
function dialog(g, ox, oy, d) {           // 256 x 128
  bevel(g, ox, oy, 256, 128); titlebar(g, ox + 3, oy + 3, 250, d.t);
  if (d.draw) d.draw(g, ox, oy); else {
    icon(g, d.i || 'x', ox + 14, oy + 32); const L = Array.isArray(d.m) ? d.m : [d.m]; L.forEach((s, i) => ptext(g, s, ox + 58, oy + 42 + i * 15 - (L.length > 3 ? 6 : 0)));
    const b = d.b || ['OK'], w = 62, tot = b.length * w + (b.length - 1) * 8; b.forEach((s, i) => btn(g, ox + 128 - tot / 2 + i * (w + 8), oy + 98, w, s, { def: i === 0 }));
  }
}
const tex = (cv, near = true) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; if (near) t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; return t; };
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };

const DIALOGS = [
  { t: 'Paneful Office', i: 'i', m: ['The operation completed', 'successfully.', 'You no longer work here.'], b: ['OK'] },
  { t: 'Confirm Employee Delete', i: '?', m: ['Are you sure you want to', 'send everyone home?'], b: ['Yes', 'Yes to All'] },
  { t: 'Severance.exe', i: 'x', m: ['This program has performed', 'an illegal operation.', 'Legal says it is fine.'], b: ['Close', 'Details >>'] },
  { t: 'Human Resources', i: '!', m: ['You have unsaved colleagues.', 'Save changes?'], b: ['No', 'No', 'No'] },
  { t: 'Paneful Setup', draw(g, x, y) { ptext(g, 'Removing staff...', x + 16, y + 42); bevel(g, x + 14, y + 52, 228, 20, true, '#fff'); for (let i = 0; i < 17; i++) R_(g, '#000080', x + 18 + i * 13, y + 56, 10, 12); ptext(g, 'Time remaining: 2 minutes (since 1995)', x + 16, y + 90); btn(g, x + 180, y + 100, 62, 'Cancel'); } },
  { t: 'Close Program', draw(g, x, y) { bevel(g, x + 12, y + 26, 160, 88, true, '#fff'); R_(g, '#000080', x + 14, y + 28, 156, 14);['Accounting (Not responding)', 'Marketing (Responding a lot)', 'Dave', 'Legal', 'Coffee machine'].forEach((s, i) => ptext(g, s, x + 17, y + 39 + i * 15, { color: i ? '#000' : '#fff' })); btn(g, x + 180, y + 28, 64, 'End Task', { def: 1 }); btn(g, x + 180, y + 54, 64, 'End Dave'); btn(g, x + 180, y + 80, 64, 'Cancel'); } },
  { t: 'Shut Down Paneful', draw(g, x, y) { icon(g, '?', x + 14, y + 30); ptext(g, 'What should the company do?', x + 58, y + 38);['Shut down', 'Shut down, but call it a journey', 'Stand by its people'].forEach((s, i) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 66, y + 52 + i * 15, 5, 0, 7); g.fill(); g.strokeStyle = '#555'; g.stroke(); if (i === 1) R_(g, '#000', x + 64, y + 50 + i * 15, 4, 4); ptext(g, s, x + 76, y + 56 + i * 15, { color: i === 2 ? '#8a8a8a' : '#000' }); }); btn(g, x + 110, y + 101, 60, 'OK', { def: 1 }); btn(g, x + 178, y + 101, 60, 'Help'); } },
  { t: 'Error', i: 'x', m: ['Keyboard not found.', 'Press F1 to continue', 'your career elsewhere.'], b: ['F1'] },
  { t: 'Found New Hardware', i: 'i', m: ['Employee', 'No driver installed.', 'No manager installed.'], b: ['Ignore'] },
  { t: 'Low Disk Space', i: '!', m: ['There is no room for you', 'on drive C:.', 'There is a room. It is his.'], b: ['Clean Up'] },
  { t: 'Trial Period', i: '!', m: ['Your 30-day trial of', '"working here" has expired', '(day 9,125).'], b: ['Buy', 'Bye'] },
  { t: 'Error', i: 'x', m: ['Something went wrong.', 'It was you.'], b: ['Agree'] },
  { t: 'Error', i: 'x', m: ['Error: The error occurred', 'before it could occur.'], b: ['OK', 'Not OK'] },
  { t: 'Paneful Updates', i: 'i', m: ['Installing update 1 of 4,096.', 'Do not turn off', 'your camera.'], b: ['Later'] },
  { t: 'Print Manager', i: 'x', m: ['PC LOAD LETTER', 'OF RESIGNATION'], b: ['Retry', 'Retry'] },
  { t: 'Exit', i: '?', m: ['Do you want to quit?', '(It would save us', 'the paperwork.)'], b: ['Quit', 'Be quit'] },
];

const BLUE = '#0000a8';
function drawBsod(g, W, H, st) {
  R_(g, BLUE, 0, 0, W, H); const F = '20px "VT323","Lucida Console","Courier New",monospace', FB = 'bold ' + F, w = '#f4f4ff';
  R_(g, '#b8b8c8', W / 2 - 62, 62, 124, 22); ptext(g, 'PANEFUL', W / 2, 79, { align: 'center', color: BLUE, font: FB, th: 90 });
  const L = st.lines || ['A fatal exception 0E has occurred at DESK:00000001 in', 'HR SEVERANCE(01) + 00010E36. The current employee', 'will be terminated.', '', '*  Press any key to terminate the current employee.', '*  Press CTRL+ALT+DEL again to restart your career.', '   You will lose any unsaved holidays in all departments.'];
  L.forEach((s, i) => ptext(g, s, 44, 122 + i * 24, { color: w, font: F, th: 90 })); ptext(g, st.foot || 'Press any key to continue _', W / 2, 122 + L.length * 24 + 30, { align: 'center', color: w, font: F, th: 90 });
}

const ICONS = {
  pc: ['.kkkkkkkkkkkkkk.', '.kggggggggggggk.', '.kgbbbbbbbbbbgk.', '.kgbwwbbbbbbbgk.', '.kgbbbbbbbbbbgk.', '.kgbwwwwbbbbbgk.', '.kgbbbbbbbbbbgk.', '.kgbwwbbbbbbbgk.', '.kgbbbbbbbbbbgk.', '.kggggggggggGgk.', '.kkkkkkkkkkkkkk.', '.....kggggk.....', '...kkkkkkkkkk...', '..kggggggggggk..', '..kgkgkgkgGGgk..', '..kkkkkkkkkkkk..'],
  folder: ['................', '..kkkkk.........', '.kyyyyyk........', '.kyyyyyykkkkkkk.', '.kwwwwwwwwwwwwk.', '.kwyyyyyyyyyyok.', '.kwyyyyyyyyyyok.', '.kwyyyyyyyyyyok.', '.kwyyyyyyyyyyok.', '.kwyyyyyyyyyyok.', '.kwyyyyyyyyyyok.', '.kwyyyyyyyyyyok.', '.kwoooooooooook.', '.kkkkkkkkkkkkkk.'],
  bin: ['....wwkwwkww....', '...kwwwwwwwwk...', '..kkkkkkkkkkkk..', '..kgggggggggGk..', '..kkkkkkkkkkkk..', '...kgkgkgkgGk...', '...kgkgkgkgGk...', '...kgkgkgkgGk...', '...kgkgkgkgGk...', '...kgkgkgkgGk...', '...kgkgkgkgGk...', '...kgkgkgkgGk...', '...kgkgkgkgGk...', '...kggggggGGk...', '....kkkkkkkk....'],
  doc: ['..kkkkkkkkkk....', '..kwwwwwwwwkk...', '..kwbbbbbwwkwk..', '..kwwwwwwwwkkkk.', '..kwkkkkkkkwwwk.', '..kwwwwwwwwwwwk.', '..kwkkkkkkkkkwk.', '..kwwwwwwwwwwwk.', '..kwkkkkkkkkwwk.', '..kwwwwwwwwwwwk.', '..kwkkkkkkkkkwk.', '..kwwwwwwwwwwwk.', '..kwkkkkkwwrrwk.', '..kwwwwwwwwrrwk.', '..kwwwwwwwwwwwk.', '..kkkkkkkkkkkkk.'],
  glass: ['..kkkkkkkkkkkk..', '..kggggggggggk..', '...kkkkkkkkkk...', '...kwwwwwwwwk...', '...kwyyyyyywk...', '...kwyyyyyywk...', '....kwyyyywk....', '.....kwyywk.....', '.....kwwywk.....', '....kwwywwwk....', '...kwwwywwwwk...', '...kwwyyywwwk...', '...kwyyyyyywk...', '...kkkkkkkkkk...', '..kggggggggggk..', '..kkkkkkkkkkkk..'],
  arrow: ['k', 'kk', 'kwk', 'kwwk', 'kwwwk', 'kwwwwk', 'kwwwwwk', 'kwwwwwwk', 'kwwwwwwwk', 'kwwwwwwwwk', 'kwwwwwkkkkk', 'kwwkwwk', 'kwk.kwwk', 'kk..kwwk', 'k....kwwk', '.....kwwk', '......kk'],
};
const PAL = { k: 0x05070a, w: 0xf2f4f8, g: 0xb4b8bc, G: 0x18d070, b: 0x0a2ad0, y: 0xf5c420, o: 0xb07808, r: 0xe01818 };

export function createOSWorld(ctx = {}) {
  const hx = ctx.hx || 18, hz = ctx.hz || 13, group = new THREE.Group(); group.name = 'osworld'; group.visible = false;
  const own = (m, extra) => { m.fog = false; return patchEat(m, -1, extra); };
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new V3(), S = new V3(), E = new THREE.Euler();
  const add = (o, sh) => { o.frustumCulled = false; o.receiveShadow = !!sh; group.add(o); return o; };

  /* ---- the blue screen: sun of this world ---- */
  const [bsC, bsG] = canvas(640, 360), bsT = tex(bsC, false); bsT.magFilter = THREE.NearestFilter; const bs = {}; drawBsod(bsG, 640, 360, bs); U.tBsod.value = bsT;
  const bsM = own(new THREE.MeshBasicMaterial({ map: bsT, color: new THREE.Color(1.08, 1.14, 2.15) }), { key: 'bsod', fn(s) { s.fragmentShader = s.fragmentShader.replace('gl_FragColor.rgb=osFog(gl_FragColor.rgb,vEatW);', 'float sl=.88+.12*sin(vMapUv.y*360.*6.2832);vec2 vg=vMapUv-.5;gl_FragColor.rgb*=sl*(.97+.03*sin(uT*37.))*(1.12-1.1*dot(vg,vg))*mix(.3,1.,uDim);'); } });
  const bsod = add(new THREE.Mesh(new THREE.PlaneGeometry(U.uBs.value.z, U.uBs.value.w), bsM)); bsod.position.set(U.uBs.value.x, U.uBs.value.y, U.uBz.value);

  /* ---- sky: screen-saver night, stars rushing by ---- */
  const sky = add(new THREE.Mesh(new THREE.SphereGeometry(420, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { uEat: U.uEat, uEatC: U.uEatC, uT: U.uT, uK: U.uK, uHeat: U.uHeat, uDim: U.uDim },
    vertexShader: 'varying vec3 vEatW;void main(){vEatW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vEatW,1.);}',
    fragmentShader: GLSL + `void main(){ if(uEat<=.001) discard; vec3 d=normalize(vEatW-cameraPosition); if(uEat<190.&&eatField(cameraPosition+d*26.)>0.) discard; vec3 c=osSky(d);
      float st=0.; for(int i=0;i<3;i++){ float fi=float(i); vec2 p=d.xy/(abs(d.z)+.25)*(7.+fi*5.); float a=atan(d.x,d.y)*(26.+fi*9.); float id=floor(a); float h=eatH(vec3(id,fi*7.,sign(d.z))); float r=acos(clamp(abs(d.z),0.,1.)); float ph=fract(h*13.+uT*(.03+.05*h)); float rr=ph*1.6; float w=.003+.022*ph*ph; st+=smoothstep(w,0.,abs(r-rr))*smoothstep(.05,.0,abs(fract(a)-.5)*(.25+r))*ph*step(.45,h); }
      c+=vec3(.55,.75,1.)*st*1.1; gl_FragColor=vec4(c*mix(.22,1.,uDim),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }))); sky.renderOrder = -50;

  /* ---- floor: 1 m pixels of a dithered 16-colour wallpaper; blows run through them ---- */
  const PX = 8, fw = hx * 2 * PX, fh = hz * 2 * PX, [fC, fG] = canvas(fw, fh);
  { const im = fG.createImageData(fw, fh), B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], cols = [[0, 26, 34], [0, 48, 56], [0, 78, 84], [0, 122, 124], [34, 164, 160]];
    const gl = ICONS.glass; for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
      const u = (x - fw / 2) / PX, v = (y - fh / 2) / PX, r = Math.hypot(u, v); let k = 2.55 - Math.max(0, r - 5) * .115 + .25 * Math.sin(u * .5 + v * .3) * Math.cos(v * .45);
      const ring = Math.abs(r - 9.2); if (ring < .22) k += 1.0; if (Math.abs(r - 9.9) < .08) k += .7; const ang = Math.atan2(v, u) / Math.PI * 6, tick = Math.abs(ang - Math.round(ang)); if (r > 8.1 && r < 9 && tick < .022 * 9 / r) k += 1.1;
      const ix = Math.floor((u + 5.6) / .7), iy = Math.floor((v + 5.6) / .7); if (ix >= 0 && ix < 16 && iy >= 0 && iy < 16) { const c = gl[iy] && gl[iy][ix]; if (c === 'k') k -= 1.1; else if (c === 'y') k += .95; else if (c === 'w') k += .35; else if (c === 'g') k += .5; }
      const edge = Math.min(hx - Math.abs(u), hz - Math.abs(v)); if (edge < .5) k = 3.2; k = clamp(k, 0, 4 - .001);
      const lo = Math.floor(k), f = k - lo, c = cols[Math.min(4, lo + (f > (B[(y % 4) * 4 + x % 4] + .5) / 16 ? 1 : 0))], i = (y * fw + x) * 4; im.data[i] = c[0]; im.data[i + 1] = c[1]; im.data[i + 2] = c[2]; im.data[i + 3] = 255; }
    fG.putImageData(im, 0, 0); }
  const fT = tex(fC); fT.wrapS = fT.wrapT = THREE.ClampToEdgeWrapping;
  const tileG = (() => { // chamfered tile, top at y=0
    const a = .488, b = .455, h = -.028, d = -.75, pos = [], q = (p0, p1, p2, p3) => pos.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3);
    q([-b, 0, b], [b, 0, b], [b, 0, -b], [-b, 0, -b]); const r = [[a, a], [a, -a], [-a, -a], [-a, a]], t = [[b, b], [b, -b], [-b, -b], [-b, b]];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; q([r[i][0], h, r[i][1]], [r[j][0], h, r[j][1]], [t[j][0], 0, t[j][1]], [t[i][0], 0, t[i][1]]); q([r[i][0], d, r[i][1]], [r[j][0], d, r[j][1]], [r[j][0], h, r[j][1]], [r[i][0], h, r[i][1]]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); return g; })();
  const NX = Math.round(hx * 2), NZ = Math.round(hz * 2), nT = NX * NZ, dead = new Float32Array(nT), dAttr = new THREE.InstancedBufferAttribute(dead, 1); tileG.setAttribute('aDead', dAttr);
  const REFL = `
   vec3 bsRefl(vec3 w,vec3 n,float blur){vec3 I=normalize(w-cameraPosition);vec3 R=reflect(I,n);if(R.z>-.02)return vec3(0.);float t=(uBz-w.z)/R.z;vec3 h=w+R*t;vec2 uv=(h.xy-uBs.xy)/uBs.zw+.5;
    vec2 e=smoothstep(-.06*blur,.05*blur,uv)*smoothstep(-.06*blur,.05*blur,1.-uv);float F=.05+.95*pow(1.-clamp(dot(-I,n),0.,1.),4.);return textureLod(tBsod,uv,blur).rgb*vec3(1.4,1.5,2.4)*e.x*e.y*F;}`;
  const floorM = own(new THREE.MeshStandardMaterial({ map: fT, roughness: .34, metalness: .25, envMapIntensity: .55 }), { key: 'tiles', fn(s) {
    for (const n of ['uImp', 'tBsod', 'uBs', 'uBz']) s.uniforms[n] = U[n];
    s.vertexShader = `attribute float aDead; uniform vec4 uImp[8]; uniform float uT; varying float vDead; varying float vSink; varying vec3 vTile;\n` + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec2 cc=vec2(instanceMatrix[3][0],instanceMatrix[3][2]); float sk=0.; for(int i=0;i<8;i++){vec4 m=uImp[i];float a=uT-m.z;if(a>0.&&a<1.5){float d=length(cc-m.xy);float f=(d-a*17.)/1.5;sk+=exp(-f*f)*m.w*exp(-d*.09)*(1.-a/1.5);}}
      float hh=fract(sin(dot(cc,vec2(12.98,78.23)))*43758.5); sk=min(sk*.42*(.6+.8*hh),.6); sk+=aDead*(.05+.10*hh); transformed.y-=sk; vSink=sk; vDead=aDead; vTile=vec3(cc.x,hh,cc.y);`)
      .replace('#include <uv_vertex>', `#include <uv_vertex>\n vMapUv=vec2((instanceMatrix[3][0]+position.x)/${(hx * 2).toFixed(1)}+.5,.5-(instanceMatrix[3][2]+position.z)/${(hz * 2).toFixed(1)});`);
    s.fragmentShader = `uniform sampler2D tBsod; uniform vec4 uBs; uniform float uBz; varying float vDead; varying float vSink; varying vec3 vTile;\n` + s.fragmentShader.replace('void main() {', REFL + '\nvoid main() {')
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n roughnessFactor=mix(.3,.6,fract(vTile.y*7.3));`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n reflectedLight.directSpecular*=.10;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
       vec3 nn=normalize(vec3((fract(vTile.y*31.7)-.5)*.022,1.,(fract(vTile.y*57.1)-.5)*.022)); 
       totalEmissiveRadiance+=bsRefl(vEatW,nn,1.4+2.6*fract(vTile.y*7.3))*1.15*(1.-vSink);
       totalEmissiveRadiance+=diffuseColor.rgb*.10; totalEmissiveRadiance+=vec3(.05,.35,1.5)*smoothstep(-.02,-.6,vEatW.y)*1.6;
       if(vDead>.01){vec2 px=floor(vEatW.xz*8.);float n=eatH(vec3(px,floor(uT*(2.+6.*vTile.y))));vec3 dc=n>.93?vec3(1.2):n>.6?vec3(.02,.04,1.1):vec3(.0,.0,.12);diffuseColor.rgb*=mix(1.,.25,vDead);totalEmissiveRadiance+=dc*vDead*.55;}`); } });
  const floor = add(new THREE.InstancedMesh(tileG, floorM, nT), true);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { M.makeTranslation(i - hx + .5, 0, j - hz + .5); floor.setMatrixAt(j * NX + i, M); } floor.renderOrder = -10;
  const under = add(new THREE.Mesh(new THREE.PlaneGeometry(hx * 2, hz * 2).rotateX(-Math.PI / 2), own(new THREE.MeshBasicMaterial({ color: new THREE.Color(.03, .16, .9) })))); under.position.y = -.78;

  /* ---- grey bevelled slabs: the arena is a window ---- */
  const soft = { key: 'soft', fn(s) { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.directSpecular*=.25;'); } };
  const grey = own(new THREE.MeshStandardMaterial({ color: 0xa4a9ae, roughness: .42, metalness: .3, envMapIntensity: .7 }), soft);
  const slabG = (w, h, d, b = .12) => { const s = new THREE.Shape(), x = w / 2 - b, y = h / 2 - b; s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: d - b * 2, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 1, steps: 1 }); g.translate(0, 0, -d / 2 + b); return g; };
  const slab = (w, h, d, x, y, z, b, m = grey) => { const o = add(new THREE.Mesh(slabG(w, h, d, b), m), true); o.position.set(x, y, z); return o; };
  const W = hx * 2 + 3.2, D = hz * 2;
  slab(W, 1.5, 1.5, 0, -.45, hz + .85, .14); slab(1.5, 1.5, D + 3.2, -hx - .85, -.45, 0, .14); slab(W + 2.2, 1.5, 4.6, 1.1, -.45, -hz - 2.4, .14); slab(3.7, 1.5, D + 3.2, hx + 1.95, -.45, 0, .14); slab(W + 2.4, 1.6, D + 7, 1, -1.9, -.9, .3);
  const flat = (cv, w, h, x, y, z, o = {}) => { const t = tex(cv), m = own(new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: new THREE.Color(1, 1, 1), emissiveIntensity: o.e ?? .35, roughness: .4, metalness: .1, envMapIntensity: .5, transparent: !!o.tr, alphaTest: o.tr ? .5 : 0 }), soft); const q = add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), m), true); if (o.flat !== false) q.rotation.x = -Math.PI / 2; q.position.set(x, y, z); q.userData.t = t; return q; };
  const [tbC, tbG] = canvas(720, 72); const drawTitle = (s) => { R_(tbG, '#c0c0c0', 0, 0, 720, 72); const gr = tbG.createLinearGradient(0, 0, 720, 0); gr.addColorStop(0, '#000080'); gr.addColorStop(1, '#1a7fe0'); tbG.fillStyle = gr; tbG.fillRect(3, 3, 714, 34); ptext(tbG, s, 12, 29, { color: '#fff', font: 'bold 24px Arial, Helvetica, sans-serif', th: 120 });[0, 1, 2].forEach((i) => bevel(tbG, 612 + i * 34 + (i === 2 ? 4 : 0), 7, 30, 26)); R_(tbG, '#000', 619, 26, 12, 3); tbG.strokeStyle = '#000'; tbG.lineWidth = 2; tbG.strokeRect(653, 12, 16, 14); ptext(tbG, '×', 699, 29, { align: 'center', font: 'bold 28px Arial' }); let x = 14;['File', 'Edit', 'View', 'Employees', 'Fire', 'Fire All', 'Help (no)'].forEach((w) => { x += ptext(tbG, w, x, 61, { font: '20px Arial, Helvetica, sans-serif' }) + 22; }); };
  drawTitle('Layoffs.exe'); const title = flat(tbC, W + 1.4, 4, 1.1, .312, -hz - 2.4);
  const [stC, stG] = canvas(640, 24); const drawStatus = (a, b) => { R_(stG, '#c0c0c0', 0, 0, 640, 24); bevel(stG, 2, 3, 430, 19, true, '#c0c0c0'); bevel(stG, 436, 3, 202, 19, true, '#c0c0c0'); ptext(stG, a, 8, 17, { font: '13px Arial, Helvetica, sans-serif' }); ptext(stG, b, 442, 17, { font: '13px Arial, Helvetica, sans-serif' }); };
  drawStatus('1 employee(s) selected', 'Morale: 0 bytes free'); const status = flat(stC, W - .5, 1.25, 0, .312, hz + .85, { e: .25 }); status.rotation.z = 0;
  const thumb = slab(2.6, .8, 5.5, hx + 1.95, .35, 0, .14); slab(2.6, .7, 2.4, hx + 1.95, .3, -hz + .4, .14); slab(2.6, .7, 2.4, hx + 1.95, .3, hz - .4, .14);

  /* ---- the endless desktop below ---- */
  const deskM = own(new THREE.MeshStandardMaterial({ color: 0x0a7f80, roughness: .5, metalness: .1, envMapIntensity: .3 }), { key: 'desk', fn(s) { for (const n of ['tBsod', 'uBs', 'uBz']) s.uniforms[n] = U[n];
    s.fragmentShader = 'uniform sampler2D tBsod; uniform vec4 uBs; uniform float uBz;\n' + s.fragmentShader.replace('void main() {', REFL + '\nvoid main() {').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      vec2 c=floor(vEatW.xz*1.25);float ch=mod(c.x+c.y,2.);float far=smoothstep(160.,20.,length(vEatW-cameraPosition));diffuseColor.rgb*=.24+.24*ch*far;float sh=smoothstep(1.,.0,max(abs(vEatW.x)/36.,abs(vEatW.z)/28.));diffuseColor.rgb*=1.-.8*sh;
      totalEmissiveRadiance+=diffuseColor.rgb*.16*(1.-sh)+bsRefl(vEatW,vec3(0.,1.,0.),2.5+ch)*.7;`); } });
  const desk = add(new THREE.Mesh(new THREE.CircleGeometry(330, 48).rotateX(-Math.PI / 2), deskM)); desk.position.y = -13;

  /* ---- 3D pipes: they never stop growing ---- */
  const NP = 1500, pipeM = own(new THREE.MeshStandardMaterial({ roughness: .2, metalness: .45, envMapIntensity: 1.5 }));
  const pipes = add(new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 12, 1, true), pipeM, NP)), near = add(new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 9), pipeM, 330)), far = add(new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 7), pipeM, 600));   // the balls beyond 62 m are small in the picture: half the triangles do
  const pcols = [0xc9d2da, 0x1c50ff, 0x00a39a, 0xe0283c, 0xf0a010, 0xc9d2da, 0x18b060, 0x9a30d8].map(C), G_ = 5.2, DIR = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map((a) => new V3(...a)), UP = new V3(0, 1, 0), occ = new Map(); let pi = 0;
  M.makeScale(0, 0, 0); for (let i = 0; i < NP; i++) { pipes.setMatrixAt(i, M); pipes.setColorAt(i, pcols[0]); } for (const q of [near, far]) { q.at = 0; q.n = q.count; for (let i = 0; i < q.n; i++) { q.setMatrixAt(i, M); q.setColorAt(i, pcols[0]); } q.count = 0; } pipes.count = 0;   // only what has grown so far gets drawn
  const okCell = (p) => { const x = p.x * G_, y = p.y * G_, z = p.z * G_, r = Math.hypot(x, z); if (y < -11 || y > 74 || r > 112) return false; if (r < 40 + Math.max(0, 22 - y) * .15 && y < 40) return false; if (r < 26) return false; if (z < -24 && Math.abs(x) < 52 && y < 58) return false; return !occ.has(p.x + ',' + p.y + ',' + p.z); };
  const heads = []; const spawnHead = (h) => { let n = 0; do { const a = rnd() * 6.283, r = 44 + rnd() * 60; h.p = new V3(Math.round(Math.cos(a) * r / G_), Math.round((rnd() * 60 - 8) / G_), Math.round(Math.sin(a) * r / G_)); } while (!okCell(h.p) && n++ < 30); h.d = null; h.r = .55 + rnd() * .45; h.c = pcols[Math.floor(rnd() * pcols.length)]; h.k = 1; h.left = 26 + rnd() * 60; joint(h, h.r * 1.6); };
  function joint(h, r) { P.copy(h.p).multiplyScalar(G_); const q = Math.hypot(P.x, P.z) > 62 ? far : near; M.compose(P, Q.identity(), S.set(r, r, r)); q.setMatrixAt(q.at, M); q.setColorAt(q.at, h.c); if (q.count <= q.at) q.count = q.at + 1; q.at = (q.at + 1) % q.n; q.instanceMatrix.needsUpdate = q.instanceColor.needsUpdate = true; }
  function setSeg(h) { P.copy(h.p).addScaledVector(h.d, h.k / 2).multiplyScalar(G_); Q.setFromUnitVectors(UP, h.d); M.compose(P, Q, S.set(h.r, G_ * h.k + .02, h.r)); pipes.setMatrixAt(h.i, M); pipes.instanceMatrix.needsUpdate = true; }
  function stepHead(h, dk) { if (h.d) { h.k = Math.min(1, h.k + dk); setSeg(h); if (h.k < 1) return; h.p.add(h.d); occ.set(h.p.x + ',' + h.p.y + ',' + h.p.z, h.i); if (occ.size > NP) occ.delete(occ.keys().next().value); }
    if (--h.left < 0) { joint(h, h.r * 1.6); return spawnHead(h); } let nd = h.d && rnd() < .62 && okCell(P.copy(h.p).add(h.d).clone()) ? h.d : null; if (!nd) { const o = DIR.filter((d) => okCell(h.p.clone().add(d)) && !(h.d && d.dot(h.d) < -.5)); if (!o.length) { joint(h, h.r * 1.6); return spawnHead(h); } nd = o[Math.floor(rnd() * o.length)]; if (h.d) joint(h, h.r * (rnd() < .6 ? 1.55 : 1.02)); }
    h.d = nd; h.k = 0; h.i = pi; if (pipes.count <= pi) pipes.count = pi + 1; pipes.setColorAt(pi, h.c); pipes.instanceColor.needsUpdate = true; pi = (pi + 1) % NP; setSeg(h); }
  for (let i = 0; i < 9; i++) { const h = {}; spawnHead(h); heads.push(h); } for (let n = 0; n < 125; n++) for (const h of heads) stepHead(h, 1);

  /* ---- windows: towers, cascades, and a frozen one somebody keeps dragging ---- */
  const winG = new THREE.BoxGeometry(1, .5, .045); { const uv = winG.attributes.uv; for (let i = 0; i < 24; i++) if (i < 16 || i > 19) uv.setXY(i, .03, .3); }
  const [atC, atG] = canvas(1024, 512); DIALOGS.forEach((d, i) => dialog(atG, (i % 4) * 256, Math.floor(i / 4) * 128, d)); const atT = tex(atC);
  const winMat = (t, e) => own(new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: new THREE.Color(1, 1, 1), emissiveIntensity: e, roughness: .3, metalness: .1, envMapIntensity: .6 }), { key: 'win', fn(s) { s.vertexShader = 'attribute vec4 aCell;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vMapUv=uv*aCell.zw+aCell.xy; vEmissiveMapUv=vMapUv;'); } });
  const mkWins = (n, t, e, rows) => { const g = winG.clone(), a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); g.setAttribute('aCell', a); const m = add(new THREE.InstancedMesh(g, winMat(t, e), n)); m.userData = { a, rows }; M.makeScale(0, 0, 0); for (let i = 0; i < n; i++) m.setMatrixAt(i, M); return m; };
  const cell = (m, i, k) => m.userData.a.setXYZW(i, (k % 4) / 4, 1 - (Math.floor(k / 4) + 1) / m.userData.rows, .25, 1 / m.userData.rows);
  const wins = mkWins(260, atT, .17, 4); let wi = 0; const O = new THREE.Object3D();
  const putWin = (x, y, z, w, k, yaw, pit = 0, rol = 0) => { if (wi >= 260) return; O.position.set(x, y, z); O.rotation.set(pit, yaw ?? Math.atan2(-x, -z), rol, 'YXZ'); O.scale.set(w, w, w * .5); O.updateMatrix(); wins.setMatrixAt(wi, O.matrix); cell(wins, wi, k); wi++; };
  for (let c = 0; c < 9; c++) { const a = [.62, 1.15, 1.75, 2.35, 2.9, 3.6, 4.15, 4.75, 5.55][c], r = 58 + (c * 37 % 30), w = 17 + (c * 13 % 9), k = c * 3 % 16, yaw = a + Math.PI, n = 7 + c % 4, x0 = Math.sin(a) * r, z0 = Math.cos(a) * r, rx = Math.cos(yaw), rz = -Math.sin(yaw); if (Math.cos(a) < -.72) continue; for (let i = 0; i < n; i++) putWin(x0 + rx * i * 1.5 + Math.sin(yaw) * i * 1.1, -8 + i * w * .2 + w * .1, z0 + rz * i * 1.5 + Math.cos(yaw) * i * 1.1, w, i === n - 1 ? k : (k + i) % 16, yaw); }
  for (let s = 0; s < 3; s++) { const k = [11, 2, 5][s], a0 = [1.0, 3.3, 4.6][s]; for (let i = 0; i < 44; i++) { const u = i / 43, a = a0 + u * .9, r = 74 + Math.sin(u * 5 + s) * 9, y = 8 + Math.sin(u * Math.PI) * 26 + s * 4 + Math.sin(u * 9) * 2.5; if (Math.cos(a) < -.75 && y < 50) continue; putWin(Math.sin(a) * r, y, Math.cos(a) * r, 13, k, a0 + .45 + Math.PI, .02); } }
  for (let i = 0; i < 16; i++) { const a = .75 + i * .31 + rnd() * .1, r = 46 + rnd() * 46; if (Math.cos(a) < -.7) continue; putWin(Math.sin(a) * r, 6 + rnd() * 34, Math.cos(a) * r, 8 + rnd() * 9, i % 16, a + Math.PI + (rnd() - .5) * .5, (rnd() - .5) * .3, (rnd() - .5) * .22); }
  /* pop-ups: what happens in the fight is an error message in the sky */
  const [poC, poG] = canvas(1024, 256), poT = tex(poC), NPO = 8, pops = mkWins(NPO, poT, .8, 2), pst = Array.from({ length: NPO }, () => ({ t: -99, p: new V3(), yaw: 0, w: 12, rol: 0 })); let pn = 0;
  for (let i = 0; i < NPO; i++) cell(pops, i, i);
  /* the drag trail, live */
  const NT = 90, trail = mkWins(NT, atT, .26, 4); let ti = 0, tt = 0; for (let i = 0; i < NT; i++) cell(trail, i, 7);

  /* ---- desktop icons, voxel by voxel, as big as houses ---- */
  const vox = []; const put = (name, x, y, z, s, yaw) => { const A = ICONS[name]; A.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') vox.push([(i - 7.5) * s, (A.length - 1 - j) * s, x, y, z, s, yaw, ch]); })); };
  const labels = [['pc', 'My Company', -48, -12.6, -26, .95, .95], ['folder', 'My Layoffs', -56, -12.6, -2, .95, 1.5], ['bin', 'Careers', -50, -12.6, 21, .95, 1.95], ['doc', 'Sorry (final) (2).doc', 50, -12.6, -22, .95, -1.0], ['glass', 'Notice Period', 54, -12.6, 14, .95, -1.75], ['folder', 'Values (empty)', 22, -12.6, 52, .9, 3.5], ['bin', 'Exit Interviews', -20, -12.6, 54, .9, 2.8]];
  labels.forEach(([n, s, x, y, z, sc, yaw]) => { put(n, x, y + 3.4, z, sc, yaw); const [lc, lg] = canvas(128, 20); lg.font = '12px Arial'; const w = Math.min(126, lg.measureText(s).width + 8); R_(lg, '#000080', 64 - w / 2, 1, w, 17); ptext(lg, s, 64, 14, { align: 'center', color: '#fff', font: '12px Arial, Helvetica, sans-serif' }); const q = flat(lc, 19, 2.97, x + Math.sin(yaw) * 1.2, y + 1.7, z + Math.cos(yaw) * 1.2, { flat: false, tr: true, e: .8 }); q.rotation.y = yaw; });
  const voxM = own(new THREE.MeshStandardMaterial({ roughness: .3, metalness: .2, envMapIntensity: 1 })), cube = slabG(1, 1, 1, .07), icons = add(new THREE.InstancedMesh(cube, voxM, vox.length));
  vox.forEach(([vx, vy, x, y, z, s, yaw, ch], i) => { O.position.set(x + Math.cos(yaw) * vx, y + vy, z - Math.sin(yaw) * vx); O.rotation.set(0, yaw, 0); O.scale.set(s, s, s * 2.2); O.updateMatrix(); icons.setMatrixAt(i, O.matrix); icons.setColorAt(i, C(PAL[ch])); });
  /* the pointer: somebody is still working here */
  const cv = []; ICONS.arrow.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') cv.push([i, -j, ch]); })); const curM = own(new THREE.MeshStandardMaterial({ roughness: .25, metalness: .1, emissive: 0xffffff, emissiveIntensity: .12 })), cur = add(new THREE.InstancedMesh(cube, curM, cv.length)); cv.forEach(([x, y, ch], i) => { M.makeTranslation(x, y, 0); cur.setMatrixAt(i, M); cur.setColorAt(i, C(PAL[ch])); }); const cp = new V3(-30, 26, -50), cg = new V3().copy(cp); cur.scale.setScalar(.42); let clickT = -9;

  /* ---- taskbar, south: everybody still employed is a task ---- */
  const [tkC, tkG] = canvas(1024, 34); let cast = [], castI = 0; const drawTask = (clock) => { R_(tkG, '#c0c0c0', 0, 0, 1024, 34); R_(tkG, '#fff', 0, 1, 1024, 1); bevel(tkG, 4, 5, 74, 25); ptext(tkG, 'Finish', 47, 23, { align: 'center', font: 'bold 15px Arial, Helvetica, sans-serif' });R_(tkG, '#000', 10, 9, 13, 17); R_(tkG, '#8a5a2a', 11, 10, 11, 15); R_(tkG, '#ffe060', 19, 17, 2, 2); const n = Math.max(1, Math.min(cast.length || 6, 9)), w = Math.floor(830 / n) - 5, off = Math.max(0, Math.min(castI, (cast.length || 0) - n)); for (let i = 0; i < n; i++) { const e = cast[off + i], x = 86 + i * (w + 5), on = off + i === castI; bevel(tkG, x, 5, w, 25, on, on ? '#dcdcdc' : '#c0c0c0'); const s = e ? (off + i < castI ? e + ' (ended)' : e) : 'Employee ' + (i + 1); tkG.save(); tkG.beginPath(); tkG.rect(x + 3, 5, w - 6, 25); tkG.clip(); ptext(tkG, s, x + 7, 22, { font: (on ? 'bold ' : '') + '12px Arial, Helvetica, sans-serif', color: off + i < castI ? '#7a7a7a' : '#000' }); tkG.restore(); } bevel(tkG, 924, 5, 96, 25, true, '#c0c0c0'); ptext(tkG, clock, 1010, 22, { align: 'right', font: '13px Arial, Helvetica, sans-serif' }); };
  drawTask('4:59 PM'); const task = flat(tkC, 150, 5, 0, -2.6, hz + 25, { flat: false, e: .55 }); task.rotation.y = Math.PI; task.rotation.x = 0; slab(152, 5.6, 2.4, 0, -2.6, hz + 26.35, .25);

  /* ---- voxels thrown up by the wave that eats the room ---- */
  const NW = 700, wvM = own(new THREE.MeshBasicMaterial({ color: new THREE.Color(.5, .7, 3.2) })), wv = add(new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), wvM, NW)); wv.visible = false; wvM.fog = false; const wr = Array.from({ length: NW }, () => ({ a: rnd() * 6.283, y: rnd(), d: rnd(), s: .1 + rnd() * rnd() * .7, v: rnd() }));
  patched.add(wvM); wvM.onBeforeCompile = () => { }; wvM.customProgramCacheKey = () => 'wv'; wvM.needsUpdate = true;

  /* ---- light of this world; intensities follow k ---- */
  const light = { key: { color: 0xdfeaff, int: 2.6, dir: [-.35, 1, .55] }, rim: { color: 0x2a4cff, int: 3.2, dir: [0, .35, -1] }, warm: { color: 0xff4a8c, int: .9, dir: [.5, .25, 1] }, hemi: { sky: 0x2f6a8c, ground: 0x04343a, int: .9 }, fog: { color: 0x03141a, density: .012 } };

  let k = 0, T = 0, lastClock = '', heat = 0;
  const api = {
    group, light, U,
    small: [[near, new THREE.SphereGeometry(1, 8, 5)], [far, new THREE.SphereGeometry(1, 6, 4)], [pipes, new THREE.CylinderGeometry(1, 1, 1, 7, 1, true)], [icons, new THREE.BoxGeometry(1, 1, 1)]],   // the same shapes for the call's little live picture (systems/lod.js puts them in and takes them out again)
    // k 0..1: how much of the room is gone. origin = where the wave starts
    setPhase2(v, origin) { k = clamp(v); if (origin) U.uEatC.value.copy(origin); U.uK.value = k; U.uEat.value = k <= 0 ? 0 : k >= 1 ? 200 : Math.pow(k, 1.35) * 46 + k * 4; group.visible = k > 0; wv.visible = k > 0 && k < 1; floor.position.y = wv.visible ? .012 : 0; },
    get k() { return k; },
    eat(root) { root.traverse((o) => { if (o.material && !o.userData.noEat) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => patchEat(m, 1)); }); },
    // a blow lands: the pixels jump, some die
    impact(x, z, r = 3, power = .7) { const a = U.uImp.value; let o = 0; for (let i = 1; i < 8; i++) if (a[i].z < a[o].z) o = i; a[o].set(x, z, T, power); let n = 0; for (let j = Math.max(0, Math.floor(z - r + hz)); j < Math.min(NZ, z + r + hz); j++) for (let i = Math.max(0, Math.floor(x - r + hx)); i < Math.min(NX, x + r + hx); i++) { const d = Math.hypot(i - hx + .5 - x, j - hz + .5 - z); if (d < r && rnd() < (1 - d / r) * .55 * power) { dead[j * NX + i] = Math.min(1, dead[j * NX + i] + .45 + rnd() * .5); n++; } } if (n) dAttr.needsUpdate = true; heat = Math.min(1, heat + power * .08); for (const h of heads) h.boost = 1.2; },
    heal() { dead.fill(0); dAttr.needsUpdate = true; for (const s of pst) s.t = -99; heat = 0; },
    pop(t, m, b, i = 'x', yaw) { const n = pn++ % NPO, s = pst[n]; dialog(poG, (n % 4) * 256, Math.floor(n / 4) * 128, { t, m, b, i }); poT.needsUpdate = true; const a = yaw ?? rnd() * 6.283, r = 33 + rnd() * 10; s.t = T; s.w = 12 + rnd() * 4; s.p.set(Math.sin(a) * r, 7 + rnd() * 9, Math.cos(a) * r); s.yaw = a + Math.PI + (rnd() - .5) * .3; s.rol = (rnd() - .5) * .12; cg.set(s.p.x * .97, s.p.y - s.w * .13, s.p.z * .97); clickT = T + 1.1; return s; },
    bsod(lines, foot) { bs.lines = lines; bs.foot = foot; drawBsod(bsG, 640, 360, bs); bsT.needsUpdate = true; },
    title(s) { drawTitle(s); title.userData.t.needsUpdate = true; }, status(a, b) { drawStatus(a, b); status.userData.t.needsUpdate = true; },
    setCast(names, i) { cast = names; castI = i; lastClock = ''; },
    env(renderer) { const sc = new THREE.Scene(), box = (w, h, x, y, z, c, ry = 0, rx = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); sc.add(m); }; const c3 = (r, g, b) => new THREE.Color(r, g, b); sc.background = c3(.01, .035, .05);
      box(60, 60, 0, -5, 0, c3(.0, .10, .105), 0, Math.PI / 2); box(24, 13, 0, 5, -16, c3(.05, .12, 3.4)); for (let i = 0; i < 5; i++) box(14, .35, -2 + i % 2, 9 - i * 1.7, -15.8, c3(5, 5, 6)); box(7, 3.4, -14, 5, 3, c3(2.2, 2.2, 2.3), Math.PI / 2); box(7, 3.4, 15, 7, -2, c3(2.4, 2.4, 2.5), Math.PI / 2); box(9, 4, 5, 6, 15, c3(1.9, 1.9, 2)); box(22, .8, 0, .2, 16, c3(2.4, .5, 1.1)); box(9, 9, 0, 15, 2, c3(3.4, 3.8, 4.4), 0, Math.PI / 2); box(1.2, 20, -10, 6, 12, c3(2.6, .3, .3)); box(1.2, 20, 11, 6, 11, c3(.2, 1.9, 1.5)); box(20, 1.2, 0, 13, 12, c3(2.2, 1.4, .2));
      const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromScene(sc, .015, .1, 100, { size: 128 }); pm.dispose(); api.envMap = rt.texture; /* 128 like the office's: another size = another shader for every material in the room, seconds of standstill at half health */ return rt.texture; },
    update(dt, t, focus) {
      T += dt; U.uT.value = T; if (k <= 0) return; heat *= Math.exp(-dt * .05); U.uHeat.value = heat;
      const step = Math.min(dt, .05); for (const h of heads) { h.boost = Math.max(0, (h.boost || 0) - dt); stepHead(h, step * (2.2 + h.boost * 9)); }
      tt += dt; while (tt > .045) { tt -= .045; const s = T * .32, a = 3.9 + Math.sin(s * .9) * 1.9 - 2.2, r = 66 + Math.sin(s * 1.7) * 9; O.position.set(Math.sin(a) * r, 26 + Math.sin(s * 2.3) * 13, Math.cos(a) * r); O.rotation.set(0, Math.atan2(-O.position.x, -O.position.z), 0); O.scale.set(12, 12, 6); O.updateMatrix(); trail.setMatrixAt(ti, O.matrix); ti = (ti + 1) % NT; trail.instanceMatrix.needsUpdate = true; }
      for (let i = 0; i < NPO; i++) { const s = pst[i], a = T - s.t; let q = a < 0 ? 0 : a < .16 ? a / .16 : a < 14 ? 1 : a < 14.15 ? 1 - (a - 14) / .15 : 0; const jol = a < .5 ? 1 + .12 * Math.exp(-a * 9) * Math.sin(a * 40) : 1; O.position.copy(s.p); O.position.y += Math.sin(T * .7 + i) * .3; O.rotation.set(0, s.yaw, s.rol, 'YXZ'); O.scale.set(s.w * q * jol, s.w * Math.max(.02, q * q) * (q > 0 ? 1 : 0), 5 * (q > 0 ? 1 : 0)); O.updateMatrix(); pops.setMatrixAt(i, O.matrix); } pops.instanceMatrix.needsUpdate = true;
      cp.lerp(cg, 1 - Math.exp(-dt * 4.2)); cur.position.copy(cp); cur.position.y += Math.sin(T * 1.3) * .25; cur.rotation.y = Math.atan2(-cp.x, -cp.z); const ck = clamp(1 - Math.abs(T - clickT) / .12); cur.scale.setScalar(.42 * (1 - .22 * ck)); if (T > clickT + 3.5) { const a = T * .13; cg.set(Math.sin(a) * 40, 15 + Math.sin(T * .4) * 6, Math.cos(a) * 40); }
      if (focus) { thumb.position.z = lerp(thumb.position.z, clamp(focus.z / hz, -1, 1) * (hz - 5), 1 - Math.exp(-dt * 6)); }
      const s = Math.floor(T), ck2 = '4:59:' + String(s % 60).padStart(2, '0') + ' PM'; if (ck2 !== lastClock) { lastClock = ck2; drawTask(ck2); task.userData.t.needsUpdate = true; }
      if (wv.visible) { const R = U.uEat.value, c = U.uEatC.value; for (let i = 0; i < NW; i++) { const w = wr[i], el = w.y * 1.35, cr = Math.cos(el), rr = Math.max(0, R - w.d * 5 - 1.5); const x = c.x + Math.sin(w.a + w.d * .3) * cr * rr, z = c.z + Math.cos(w.a + w.d * .3) * cr * rr, y = Math.max(.1, Math.sin(el) * rr * .9 + w.v * 1.5); const s2 = w.s * (1 - w.d) * 2.2; O.position.set(Math.round(x * 2) / 2, Math.round(y * 2) / 2, Math.round(z * 2) / 2); O.rotation.set(0, 0, 0); O.scale.set(s2, s2, s2); O.updateMatrix(); wv.setMatrixAt(i, O.matrix); } wv.instanceMatrix.needsUpdate = true; }
    },
  };
  return api;
}
export default createOSWorld;

/* ---------- plugs into the game: G.room.osworld ---------- */
export function create(G) {
  const w = createOSWorld({ hx: G.arena?.hx || 18, hz: G.arena?.hz || 13 }); let tgt = -1, inited = false, lastPop = -9;
  const base = { fog: null };
  w.set = (k, origin) => { tgt = -1; w.setPhase2(k, origin); try { G.room?.office?.setPhase2?.(k); } catch (e) { } };
  w.start = (o) => { w.setPhase2(Math.max(w.k, .001), o || (G.boss?.pos ? { x: G.boss.pos.x, y: 1, z: G.boss.pos.z } : undefined)); tgt = 1; };
  const nm = () => G.emp?.def?.name || G.emp?.name || 'Employee', first = () => String(nm()).split(' ')[0], up = () => first().toUpperCase().slice(0, 8), pick = (a) => a[Math.floor(Math.random() * a.length)];
  const relYaw = () => { const b = G.boss?.pos, e = G.emp?.pos; return b && e ? Math.atan2(e.x - b.x, e.z - b.z) + (Math.random() < .5 ? -1 : 1) * (.35 + Math.random() * .4) : undefined; };
  const pop = (t, m, b, i, force) => { if (w.k < 1 || (!force && w.U.uT.value - lastPop < 1.1)) return; lastPop = w.U.uT.value; w.pop(t, m, b, i, relYaw()); };
  const on = (n, f) => G.bus?.on?.(n, (d) => { try { f(d || {}); } catch (e) { console.warn('osworld', n, e); } });
  let base0 = null; const removing = () => { const e = G.emp; if (!e || w.k < 1 || !(e.maxHp > 0)) return; const f = first(), pc = Math.round(100 * (1 - Math.max(0, e.hp) / e.maxHp)), n = Math.round(pc / 5); w.bsod(base0, 'Removing ' + f + ': ' + '#'.repeat(n) + '-'.repeat(20 - n) + ' ' + pc + '%'); };
  on('heal', () => setTimeout(() => { try { removing(); } catch (e) { } }, 1600));
  on('hit', (d) => { const p = d.emp?.pos || G.emp?.pos; if (w.k < 1 || !p) return; if (!d.killed) setTimeout(() => { try { removing(); } catch (e) { } }, 60); w.impact(p.x, p.z, 2.6, Math.min(1, .4 + (d.dmg || 20) / 60)); const f = first();
    pop(...pick([[f + '.exe', [f + ' has stopped', 'responding.'], ['End Now', 'Wait'], 'x'], ['Paneful Office', ['Changes to ' + f, 'have been saved.'], ['OK'], 'i'], [f + '.exe', [f + ' caused a general', 'protection fault', 'in own career.'], ['Close'], 'x'], ['Confirm', ['Move ' + f + ' to', 'the Recycling?'], ['Yes', 'Yes'], '?'], ['Low Resources', [f + ' is running low', 'on HP. Close some', 'employees and try again.'], ['OK'], '!']])); });
  on('miss', () => pop(...pick([['Error', ['The blow could not', 'find the employee.'], ['Retry', 'Abort'], 'x'], ['Find: Employee', ['Search complete.', '0 employees were hit.'], ['Find Next'], 'i'], ['Error 404', [first() + ' not found', 'at this location.'], ['Retry'], 'x']])));
  on('bossHurt', () => pop(...pick([['Paperclypse', ['It looks like you', 'are being hit.', 'Would you like help?'], ['No', 'Hide'], '?'], ['Security Alert', [first() + ' is making changes', 'to your boss. Allow?'], ['Deny', 'Deny'], '!'], ['Error', ['Boss.sys is damaged.', 'It was before, too.'], ['Ignore'], 'x']])));
  on('heal', () => pop('Paneful Updates', [first() + ' is installing', 'updates. Now would be', 'a good time.'], ['Interrupt'], '!', true));
  on('exhausted', () => pop('Power Options', [first() + ' is running on', 'reserve battery.'], ['Shut Down'], '!', true));
  on('empDead', () => { if (w.k < 1) return; pop('Paneful Office', [nm(), 'has been uninstalled.', 'Restart the company?'], ['Later'], 'i', true); w.bsod(['A resignation 0E has been accepted at DESK:0000' + String((G.run?.index ?? 0) + 1).padStart(2, '0') + ' in', up() + '(01) + 00010E36.', '', '*  Their badge stops working in 3, 2, 1.', '*  Their unsaved holidays have been discarded.', '*  Their mug is now yours.'], 'Press any employee to continue _'); });
  on('empEnter', () => name()); on('break', (d) => { const p = d.pos || d.prop?.position || d; if (w.k >= 1 && p && isFinite(p.x)) w.impact(p.x, p.z, 3, .7); });
  on('impact', (d) => { if (w.k >= 1 && isFinite(d.x ?? d.pos?.x)) w.impact(d.x ?? d.pos.x, d.z ?? d.pos.z, Math.min(5, d.r || 2.5), d.power ?? Math.min(1, .3 + (d.dmg || 20) / 55)); });
  on('phase', (d) => { if (d.n === 2) { if (w.k < 1 && tgt < 0) w.start(); } else { tgt = -1; w.set(0); w.heal(); } });
  function name() { const n = nm(); w.title('Layoffs.exe - [' + n + ']'); w.status('1 employee(s) selected: ' + n, 'Severance: 0 bytes free'); w.bsod(base0 = ['A fatal exception 0E has occurred at DESK:0000' + String((G.run?.index ?? 0) + 1).padStart(2, '0') + ' in', 'HR ' + up() + '(01) + 00010E36. ' + first() + ' will be terminated.', '', '*  Press any key to terminate ' + first() + '.', '*  Press CTRL+ALT+DEL again to restart your career.', '   You will lose any unsaved holidays in all departments.']); const L = (Array.isArray(G.run?.list) ? G.run.list : Array.isArray(G.run?.lineup) ? G.run.lineup : []).map((e) => String(e?.def?.name || e?.name || e?.id || e).split(' ')[0]); if (L.length) w.setCast(L, G.run?.index ?? 0); }
  const upd = w.update; let shown = '';
  w.update = (a, b) => { const dt = typeof a === 'number' ? a : (b || 0); if (tgt > 0) { const k = Math.min(1, w.k + dt / 2.4); w.setPhase2(k); try { G.room?.office?.setPhase2?.(k); } catch (e) { } if (k >= 1) tgt = -1; } if (w.k > 0 && nm() !== shown) { shown = nm(); try { name(); } catch (e) { console.warn('osworld name', e); } } upd(dt, w.U.uT.value, G.boss?.pos || G.boss?.root?.position); };
  // the light of this world: borrows the office's lamps (a new light would recompile every material mid-fight) and hands them back
  let lit = false, env0 = null, ei0 = 1, hidSky = false, sh0 = null, was = -1, dmWas = 1; const mine = { p: new V3(), c: new THREE.Color(), r: new THREE.Color() };
  on('scene', (d) => { if (d.id === 'win' || d.id === 'fakewin' || d.id === 'intro' || (d.id === 'enter' && (G.boss?.phase || 1) === 1)) { if (w.k > 0) { w.set(0); w.heal(); } } });
  on('state', (d) => { if (d.to === 'title' && w.k > 0) { w.set(0); w.heal(); } });
  w.late = () => {
    const ph = G.boss?.phase || 1; const ent = G.state === 'scene' && G.sceneNow?.id === 'enter'; if (G.state === 'fight' || ent) { if (ph === 2 && w.k < 1 && tgt < 0) w.set(1); else if (ph === 1 && w.k > 0) { w.set(0); w.heal(); } }
    const O = G.room?.office, L = O?.lights, k = w.k, q = clamp((k - .35) / .5), sk = G.room?.skyline?.group;
    if (sk) { if (k >= 1 && sk.visible) { sk.visible = false; hidSky = true; } else if (k < 1 && hidSky) { sk.visible = true; hidSky = false; } }
    U.uDim.value = lit ? clamp(G.scene.environmentIntensity ?? 1) : 1; if (k <= 0) { if (!lit) return; lit = false; was = -1; if (env0) G.scene.environment = env0; env0 = null; if ('environmentIntensity' in G.scene) G.scene.environmentIntensity = ei0;
      if (L) { if (sh0) { Object.assign(L.sun.shadow.camera, sh0); L.sun.shadow.camera.updateProjectionMatrix(); } L.rim.position.set(-16, 11, -4); L.rim.color.set('#7fa8ff'); L.key.color.set('#ffd9a8'); L.screen.color.set('#6f9bff'); try { O.setTime(G.room.time || 0, true); } catch (e) { } } return; }
    if (!lit) { lit = true; env0 = G.scene.environment; ei0 = G.scene.environmentIntensity ?? 1; if (L) { const c = L.sun.shadow.camera; sh0 = { left: c.left, right: c.right, top: c.top, bottom: c.bottom, near: c.near, far: c.far }; } }
    if (q > .5 && w.envMap && G.scene.environment !== w.envMap) { G.scene.environment = w.envMap; G.scene.environmentIntensity = 1; }
    if (!L || q <= 0) return; const D = w.light, sc = L.sun.shadow.camera; if (sc.top !== 21) { Object.assign(sc, { left: -24, right: 24, top: 21, bottom: -21, near: 5, far: 90 }); sc.updateProjectionMatrix(); }
    const dm = G.roomDim ?? 1, same = q === was && dm === dmWas && L.sun.position.equals(mine.p) && !(L.sun.intensity === 0 && L.sun.color.equals(mine.c)) && !(L.rim.intensity === 0 && L.rim.color.equals(mine.r)); if (same) return; was = q; dmWas = dm; // an attack may turn the lights down: then hands off
    L.sun.color.set(D.key.color); L.sun.position.set(...D.key.dir).multiplyScalar(40); L.sun.intensity = D.key.int * q; L.hemi.color.set(D.hemi.sky); L.hemi.groundColor.set(D.hemi.ground); L.hemi.intensity = D.hemi.int * q;
    L.rim.color.set(D.warm.color); L.rim.position.set(11, 6, 22); L.rim.intensity = D.warm.int * q; L.screen.color.set(D.rim.color); L.screen.intensity = 170 * q; L.key.color.set('#a8dcff'); L.key.intensity = 90 * q; for (const n of ['sun', 'hemi', 'rim', 'screen', 'key']) L[n].intensity *= dm; mine.p.copy(L.sun.position); mine.c.copy(L.sun.color); mine.r.copy(L.rim.color);
  };
  if (G.renderer) { try { w.env(G.renderer); } catch (e) { console.warn('osworld env', e); } }
  return w;
}
