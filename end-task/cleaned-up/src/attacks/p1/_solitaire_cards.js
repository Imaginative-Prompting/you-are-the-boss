// Shared card pool for SOLITAIRE CASCADE: one InstancedMesh draws every card (stacks, flying cards, trails, litter).
import * as THREE from 'three';

export const CW = 1.3, CH = 1.95, CD = 0.03;            // card size in metres
const COLS = 16, ROWS = 4, CELLW = 128, CELLH = 192;
const RANKS = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
const SUITS = ['spade','heart','club','diamond'];
const RED = '#c8102e', BLK = '#15161c';

function suitPath(g, s, x, y, r){
  g.beginPath();
  if (s === 'heart') {
    g.moveTo(x, y + r);
    g.bezierCurveTo(x - r*1.5, y - r*0.1, x - r*0.8, y - r*1.15, x, y - r*0.35);
    g.bezierCurveTo(x + r*0.8, y - r*1.15, x + r*1.5, y - r*0.1, x, y + r);
  } else if (s === 'diamond') {
    g.moveTo(x, y - r*1.1); g.lineTo(x + r*0.8, y); g.lineTo(x, y + r*1.1); g.lineTo(x - r*0.8, y); g.closePath();
  } else if (s === 'spade') {
    g.moveTo(x, y - r*1.1);
    g.bezierCurveTo(x + r*1.6, y + r*0.2, x + r*0.7, y + r*0.95, x + r*0.12, y + r*0.45);
    g.lineTo(x + r*0.3, y + r*1.1); g.lineTo(x - r*0.3, y + r*1.1); g.lineTo(x - r*0.12, y + r*0.45);
    g.bezierCurveTo(x - r*0.7, y + r*0.95, x - r*1.6, y + r*0.2, x, y - r*1.1);
  } else {
    g.arc(x, y - r*0.55, r*0.48, 0, 7); g.closePath();
    g.moveTo(x - r*0.1, y + r*0.15); g.arc(x - r*0.52, y + r*0.12, r*0.46, 0, 7);
    g.moveTo(x + r*0.98, y + r*0.12); g.arc(x + r*0.52, y + r*0.12, r*0.46, 0, 7);
    g.moveTo(x - r*0.12, y + r*0.2); g.lineTo(x - r*0.32, y + r*1.1); g.lineTo(x + r*0.32, y + r*1.1); g.lineTo(x + r*0.12, y + r*0.2);
  }
  g.fill();
}
const FACES = {
  K: { map: [
    '..G.GG..GG.G..','..GGGGGGGGGG..','..GrGGbbGGrG..','..HHHHHHHHHH..','.HHHHHHHHHHHH.','.HHHHSSSSSSHH.','.HSSSSSSSSSSH.',
    '.SBBBBSSBBBBS.','.SBwwBBBBwwBS.','.SBwwBSSBwwBS.','..BBBBSSBBBB..','..SSSSSSSSSS..','...SSMMMMSS...','....SSSSSS....','..TTWWRRWWTT..','.TTTTWRRWTTTT.','TTTTTTRRTTTTTT'] },
  Q: { map: [
    '...HHHHHHHH...','..HHHHHHHHHH..','.HHHSSSSSSHHH.','.HHSSSSSSSSHH.','.HSEESSSSEESH.','KHSSSSSSSSSSHK','.HSSSSSSSSSSH.',
    '.HHSSSLLSSSHH.','.HHHSSSSSSHHH.','..HH.SSSS.HH..','...JJWWWWJJ...','..JJJJWWJJJJ..','.JJJcccccJJJJ.','.JJJcddccJJJJ.','JJJJcccccJJJJJ','JJJJcddccJJJJJ'] },
  J: { map: [
    '....CCCCCC....','..CCCCCCCCCC..','..CCCCCCCCCCCC','...HSSSSSSH...','..HSEESSEESH..','..SSSSSSSSSS..','..SSSSSSSSSS..',
    '...SSSMMSSS...','....SSSSSS....','.....SSSS.....','...YYYLLYYY...','..YYYYYLYYYY..','.YYYYYLLLYYYY.','.YYYYYLWLYYYY.','YYYYYYLLLYYYYY'] }
};
const PAL = { G:'#e2b13c', r:'#b3122a', b:'#1f4fd1', H:'#7a4a24', S:'#f1c7a5', B:'#1a1a1f', w:'#cfe6f5', M:'#a8453c', T:'#2f8a86', W:'#f7f7f2', R:'#b5202f',
  E:'#23263a', L:'#c23a5a', K:'#444a55', J:'#2b2f4a', c:'#d9c29a', d:'#6b6b6b', C:'#d4452b', Y:'#e9c43b' };
// queen uses own hair/lip colours, jack own lanyard
const PALQ = Object.assign({}, PAL, { H:'#2a1b16', L:'#b0152d' }), PALJ = Object.assign({}, PAL, { H:'#3b2a1c', L:'#1f6fd1' });

function drawFace(g, x0, y0, rank, suit){
  const red = suit === 'heart' || suit === 'diamond', col = red ? RED : BLK, w = CELLW, h = CELLH;
  g.save(); g.translate(x0, y0);
  g.fillStyle = '#fbfaf4'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#9a978c'; g.lineWidth = 3; g.strokeRect(2, 2, w - 4, h - 4);
  const corner = () => {
    g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.font = `bold ${rank === '10' ? 24 : 28}px Georgia, "Times New Roman", serif`; g.fillText(rank, 18, 32);
    suitPath(g, suit, 18, 48, 9);
  };
  corner(); g.save(); g.translate(w, h); g.rotate(Math.PI); corner(); g.restore();
  if (FACES[rank]) {
    const m = FACES[rank].map, pal = rank === 'Q' ? PALQ : rank === 'J' ? PALJ : PAL, px = 4.4, ox = w/2 - 7*px, oy = h/2 - m.length*px;
    const half = () => { for (let r = 0; r < m.length; r++) for (let c = 0; c < 14; c++) { const k = m[r][c]; if (k !== '.' && k) { g.fillStyle = pal[k] || col; g.fillRect(ox + c*px, oy + r*px, px + 0.6, px + 0.6); } } };
    g.fillStyle = red ? '#fbe9e4' : '#e9ecf4'; g.fillRect(28, 20, w - 56, h - 40);
    g.strokeStyle = col; g.lineWidth = 2; g.strokeRect(28, 20, w - 56, h - 40);
    g.save(); g.beginPath(); g.rect(29, 21, w - 58, h/2 - 21); g.clip(); half(); g.restore();
    g.save(); g.translate(w, h); g.rotate(Math.PI); g.beginPath(); g.rect(29, 21, w - 58, h/2 - 21); g.clip(); half(); g.restore();
    g.strokeStyle = col; g.beginPath(); g.moveTo(29, h/2); g.lineTo(w - 29, h/2); g.stroke();
    g.fillStyle = col; suitPath(g, suit, 42, 38, 8); g.save(); g.translate(w, h); g.rotate(Math.PI); suitPath(g, suit, 42, 38, 8); g.restore();
  } else {
    const n = rank === 'A' ? 1 : +rank, X = [w*0.3, w*0.5, w*0.7], T = h*0.2, B = h*0.8, M = h/2;
    const P = { 1:[[1,M,26]], 2:[[1,T],[1,B]], 3:[[1,T],[1,M],[1,B]], 4:[[0,T],[2,T],[0,B],[2,B]], 5:[[0,T],[2,T],[1,M],[0,B],[2,B]],
      6:[[0,T],[2,T],[0,M],[2,M],[0,B],[2,B]], 7:[[0,T],[2,T],[1,(T+M)/2],[0,M],[2,M],[0,B],[2,B]],
      8:[[0,T],[2,T],[1,(T+M)/2],[0,M],[2,M],[1,(B+M)/2],[0,B],[2,B]],
      9:[[0,T],[2,T],[0,T+(B-T)/3],[2,T+(B-T)/3],[1,M],[0,T+(B-T)*2/3],[2,T+(B-T)*2/3],[0,B],[2,B]],
      10:[[0,T],[2,T],[1,T+(B-T)/6],[0,T+(B-T)/3],[2,T+(B-T)/3],[0,T+(B-T)*2/3],[2,T+(B-T)*2/3],[1,B-(B-T)/6],[0,B],[2,B]] }[n];
    g.fillStyle = col;
    if (n === 1 && suit === 'spade') { g.font = 'bold 9px Verdana, sans-serif'; g.textAlign = 'center'; g.fillText('PANEFUL CARD CO.', w/2, M + 44); g.fillText('FOR BUSINESS USE ONLY', w/2, M + 56); }
    for (const [c, y, r] of P) { g.save(); g.translate(X[c], y); if (y > M + 2) g.rotate(Math.PI); suitPath(g, suit, 0, 0, r || 11); g.restore(); }
  }
  g.restore();
}
function drawBack(g, x0, y0){
  const w = CELLW, h = CELLH;
  g.save(); g.translate(x0, y0);
  g.fillStyle = '#fbfaf4'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#0a3f8f'; g.fillRect(8, 8, w - 16, h - 16);
  g.save(); g.beginPath(); g.rect(8, 8, w - 16, h - 16); g.clip();
  g.strokeStyle = '#4c8ee6'; g.lineWidth = 2;
  for (let i = -h; i < w + h; i += 12) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); g.beginPath(); g.moveTo(i, h); g.lineTo(i + h, 0); g.stroke(); }
  g.fillStyle = '#0a3f8f'; g.beginPath(); g.ellipse(w/2, h/2, 26, 34, 0, 0, 7); g.fill(); g.strokeStyle = '#cfe0ff'; g.lineWidth = 3; g.stroke();
  g.fillStyle = '#e8f1ff'; g.font = 'bold 40px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('P', w/2, h/2 + 2);
  g.restore(); g.restore();
}
let _tex;
export function cardTexture(){
  if (_tex) return _tex;
  const c = document.createElement('canvas'); c.width = COLS*CELLW; c.height = ROWS*CELLH;
  const g = c.getContext('2d');
  SUITS.forEach((s, r) => RANKS.forEach((k, i) => drawFace(g, i*CELLW, r*CELLH, k, s)));
  for (let r = 0; r < ROWS; r++) drawBack(g, 13*CELLW, r*CELLH);
  _tex = new THREE.CanvasTexture(c); _tex.colorSpace = THREE.SRGBColorSpace; _tex.anisotropy = 8; _tex.generateMipmaps = true;
  return _tex;
}
export const suitColor = s => (s === 1 || s === 3) ? 0xff3347 : 0xbfe3ff;

// Pure trajectory (also used headless): bouncing card. Returns segments and floor contacts [{t,x,z,dur,start}].
export function path(x0, y0, z0, dx, dz, speed, { bounces = 5, e = 0.74, g = 18, vy0 = 1, scale = 1 } = {}){
  const hc = CH*scale/2, segs = [], contacts = []; let t = 0, y = y0, vy = vy0, x = x0, z = z0;
  for (let k = 0; k < bounces; k++) {
    const d = (vy + Math.sqrt(Math.max(0, vy*vy + 2*g*(y - hc))))/g;
    segs.push({ t0: t, dur: d, y0: y, vy });
    x += dx*speed*d; z += dz*speed*d; t += d;
    contacts.push({ t, x, z, dur: d, start: t - d });
    vy = -(vy - g*d)*e; y = hc;
  }
  return { segs, contacts, end: t, hc, g };
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
const FREE = 0, STACK = 1, FLY = 2, TRAIL = 3, LITTER = 4, FALL = 5;
export { FREE, STACK, FLY, TRAIL, LITTER, FALL };

export class CardPool {
  constructor(G){
    this.G = G; this.N = 1000;
    const geo = new THREE.BoxGeometry(CW, CH, CD);
    const n = geo.attributes.position.count, face = new Float32Array(n);
    for (let i = 0; i < n; i++) { const f = Math.floor(i/4); face[i] = f === 4 ? 1 : f === 5 ? 2 : 0; }   // +z front, -z back
    geo.setAttribute('aFace', new THREE.BufferAttribute(face, 1));
    this.cell = new THREE.InstancedBufferAttribute(new Float32Array(this.N*2), 2); this.cell.setUsage(THREE.DynamicDrawUsage);
    this.fade = new THREE.InstancedBufferAttribute(new Float32Array(this.N).fill(1), 1); this.fade.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aCell', this.cell); geo.setAttribute('aFade', this.fade);
    const mat = new THREE.MeshStandardMaterial({ map: cardTexture(), emissiveMap: cardTexture(), emissive: 0xffffff, emissiveIntensity: 0.32, roughness: 0.55, metalness: 0 });
    mat.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aCell; attribute float aFace; attribute float aFade; varying float vFade;')
        .replace('#include <uv_vertex>', `#include <uv_vertex>
          { vec2 cu = uv; vec2 cc = aCell; if (aFace > 1.5) { cc = vec2(13., aCell.y); } else if (aFace < 0.5) { cu = vec2(0.03, 0.5); }
            vec2 cuv = (cc + cu) / vec2(16., 4.);
            vMapUv = cuv;
            #ifdef USE_EMISSIVEMAP
              vEmissiveMapUv = cuv;
            #endif
            vFade = aFade; }`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFade;')
        .replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= mix(0.35, 1.0, clamp(vFade, 0.0, 1.0));')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= vFade;')
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n { float nk=1.-smoothstep(2.6,4.6,length(vViewPosition)); if(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))<nk) discard; }');   // a card right in front of the lens doesn't hide the fight
    };
    this.mesh = new THREE.InstancedMesh(geo, mat, this.N);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.name = 'solitaire-cards';
    this.slots = []; for (let i = 0; i < this.N; i++) { this.slots.push({ i, state: FREE }); this.hide(i); }
    this.cur = 0; this.active = 0; this.dirtyAttr = true;
    this.trailGap = 0.42;
    G.scene.add(this.mesh);
    // loose cards on the floor jump up when anything slams near them
    G.bus?.on('impact', o => { if (!o || o.r == null || (o.atk && o.atk.id === 'solitaire')) return; this.gust(o.x, o.z, (o.r || 1) + 1.3); });
  }
  hide(i){ _m.makeScale(0, 0, 0); this.mesh.setMatrixAt(i, _m); }
  alloc(state){
    for (let k = 0; k < this.N; k++) { const s = this.slots[this.cur]; this.cur = (this.cur + 1) % this.N; if (s.state === FREE) { s.state = state; s.t = 0; s.fade = 1; s.scale = 1; return s; } }
    // full: steal the oldest trail copy
    let old = null; for (const s of this.slots) if (s.state === TRAIL && (!old || s.t > old.t)) old = s;
    if (old) { old.state = state; old.t = 0; old.fade = 1; old.scale = 1; return old; }
    return null;
  }
  setCard(s, rank, suit){ s.rank = rank; s.suit = suit; this.cell.setXY(s.i, rank, 3 - suit); this.cell.needsUpdate = true; }
  put(s, x, y, z, rx, ry, rz, sc){
    _e.set(rx, ry, rz, 'YXZ'); _q.setFromEuler(_e); _v.set(x, y, z); _s.set(sc, sc, sc); _m.compose(_v, _q, _s); this.mesh.setMatrixAt(s.i, _m);
  }
  free(s){ s.state = FREE; this.hide(s.i); }
  // the room is tidied: every card is gone at once (the title, a new meeting)
  clear(){ for (const s of this.slots) if (s.state !== FREE) this.free(s); for (const h of this.extras || []) { this.G.scene.remove(h.obj); h.obj.material.dispose(); } this.extras = []; this.mesh.instanceMatrix.needsUpdate = true; this.mesh.visible = false; }
  // a card lying in a stack in the air
  stackCard(rank, suit, x, y, z, ry, sc = 1){
    const s = this.alloc(STACK); if (!s) return null; s.keep = this.G.t + .9; s.shake = false;
    this.setCard(s, rank, suit); s.x = x; s.y = y; s.z = z; s.ry = ry; s.scale = sc; s.baseY = y; s.glow = 0;
    this.put(s, x, y, z, 0, ry, 0, sc); return s;
  }
  // fly along a precomputed path (see path())
  launch(s, P, dirX, dirZ, speed, { scale = 1, face = 0, trail = true, last = false } = {}){
    Object.assign(s, { state: FLY, t: 0, x0: s.x, z0: s.z, dx: dirX, dz: dirZ, speed, segs: P.segs, g: P.g, hc: P.hc, end: P.end, face, trail, trailAcc: 0, px: s.x, py: s.y, pz: s.z, scale, last, onEnd: null });
    s.fade = 1; this.fade.setX(s.i, 1); this.dirtyAttr = true; return s;
  }
  gust(x, z, r){
    let n = 0;
    for (const s of this.slots) { if (s.state !== LITTER || n > 14) continue; const dx = s.x - x, dz = s.z - z, d = Math.hypot(dx, dz); if (d > r) continue; n++;
      const k = 1 - d/r, a = Math.atan2(dx, dz) + (Math.random() - .5), v = 1 + 3.5*k, vy = 2.5 + 5*k, ux = Math.sin(a), uz = Math.cos(a);
      s.y = CH*s.scale/2; const P = path(s.x, s.y, s.z, ux, uz, v, { bounces: 1 + (k > .5), e: .3, vy0: vy, g: 12 });
      this.launch(s, P, ux, uz, v, { face: s.ry + (Math.random() - .5)*3, trail: false, scale: s.scale }); }
  }
  toLitter(s, spin = 0){ s.state = LITTER; s.t = 0; s.life = 12 + Math.random()*8; let nl = 0, old = null; for (const q of this.slots) if (q.state === LITTER) { nl++; if (!old || q.t > old.t) old = q; } if (nl > 70 && old) this.free(old); s.x = Math.max(-17.6, Math.min(17.6, s.x)); s.z = Math.max(-12.6, Math.min(12.6, s.z)); s.y = 0.03 + Math.random()*0.02; s.ry2 = s.ry + (Math.random() - 0.5)*1.2; this.put(s, s.x, s.y, s.z, -Math.PI/2, s.ry2, 0, s.scale); }
  // stand on the bottom edge, teeter, then topple flat (front ends up facing the ceiling)
  topple(s, yaw, teeter, dur){ s.state = FALL; s.t = 0; s.fallYaw = yaw; s.teeter = teeter; s.fallDur = dur; s.fallen = false; s.hold = 2.6; s.fade = 1; this.fade.setX(s.i, 1); this.dirtyAttr = true; }
  // the rest of a stack loses its grip and rains down
  // floor felt, stack outlines…: fade in while somebody refreshes h.keep, fade out and remove themselves otherwise
  extra(obj, max = .5, inT = .5){ const h = { obj, max, inT, keep: this.G.t + 1, o: 0 }; obj.material.transparent = true; obj.material.opacity = 0; this.G.scene.add(obj); (this.extras ||= []).push(h); return h; }
  scatter(slots, rnd){
    for (const s of slots) { if (!s || s.state !== STACK) continue; const a = rnd()*6.283, v = 0.6 + rnd()*2.2, dx = Math.sin(a), dz = Math.cos(a);
      this.launch(s, path(s.x, s.y, s.z, dx, dz, v, { bounces: 1 + (rnd()*2|0), e: 0.35, vy0: rnd()*3 }), dx, dz, v, { face: s.ry + (rnd() - 0.5)*2, trail: false, scale: s.scale }); }
  }
  update(dt){
    if (dt <= 0) return;
    if (this.extras) for (let i = this.extras.length - 1; i >= 0; i--) { const h = this.extras[i], on = this.G.t - h.keep < .25;
      h.o = Math.max(0, Math.min(h.max, h.o + (on ? dt/h.inT : -dt/.7)*h.max)); h.obj.material.opacity = h.o;
      if (!on && h.o <= 0) { this.G.scene.remove(h.obj); h.obj.material.dispose(); this.extras.splice(i, 1); } }
    const M = this.mesh; let any = false;
    for (const s of this.slots) {
      if (s.state === FREE) continue; any = true; s.t += dt;
      if (s.state === STACK) {
        if (s.keep !== undefined && this.G.t - s.keep > .6) { this.launch(s, path(s.x, s.y, s.z, 0, 1, .5, { bounces: 1 }), 0, 1, .5, { face: s.ry, trail: false, scale: s.scale }); continue; }
        const j = s.shake ? Math.sin(s.t*40 + s.i)*0.02 : 0;
        this.put(s, s.x + j, s.y, s.z, 0, s.ry, 0, s.scale);
        const f = 0.7 + 0.3*Math.min(1, (s.glow || 0)); if (Math.abs(f - s.fade) > 0.01) { s.fade = f; this.fade.setX(s.i, f); this.dirtyAttr = true; }
      } else if (s.state === FLY) {
        let k = 0; while (k < s.segs.length - 1 && s.t > s.segs[k].t0 + s.segs[k].dur) k++;
        const g = s.segs[k], tau = Math.min(s.t - g.t0, g.dur);
        s.x = s.x0 + s.dx*s.speed*s.t; s.z = s.z0 + s.dz*s.speed*s.t; s.y = g.y0 + g.vy*tau - 0.5*s.g*tau*tau;
        const squash = tau < 0.06 && k > 0 ? 1 - (0.06 - tau)*4 : 1;
        this.put(s, s.x, s.y, s.z, 0, s.face, 0, s.scale);
        if (squash < 1) { _s.set(s.scale*(2 - squash), s.scale*squash, s.scale); _q.setFromEuler(_e.set(0, s.face, 0, 'YXZ')); _m.compose(_v.set(s.x, s.y - s.hc*(1 - squash), s.z), _q, _s); M.setMatrixAt(s.i, _m); }
        if (s.trail) {
          const d = Math.hypot(s.x - s.px, s.y - s.py, s.z - s.pz); s.trailAcc += d;
          while (s.trailAcc > this.trailGap) { s.trailAcc -= this.trailGap; const f = d > 0 ? 1 - s.trailAcc/d : 1; const c = this.alloc(TRAIL); if (!c) break;
            this.setCard(c, s.rank, s.suit); c.life = 1.25 + (s.last ? 0.6 : 0); c.scale = s.scale; c.x = s.px + (s.x - s.px)*f; c.y = s.py + (s.y - s.py)*f; c.z = s.pz + (s.z - s.pz)*f; c.face = s.face;
            this.put(c, c.x, c.y, c.z, 0, c.face, 0, c.scale); c.fade = 0.55; this.fade.setX(c.i, 0.55); this.dirtyAttr = true; }
          s.px = s.x; s.py = s.y; s.pz = s.z;
        }
        if (s.t >= s.end) { if (s.onEnd) { const f = s.onEnd; s.onEnd = null; f(s); } else this.toLitter(s); }
        if (Math.abs(s.x) > 24 || Math.abs(s.z) > 20) this.free(s);
      } else if (s.state === TRAIL) {
        const k = s.t/s.life;
        if (k >= 1) { this.free(s); continue; }
        const f = 0.55*(1 - k*0.55); this.fade.setX(s.i, f); this.dirtyAttr = true;
        if (k > 0.75) { const q = 1 - (k - 0.75)*4; this.put(s, s.x, s.y - (1 - q)*0.35, s.z, 0, s.face, 0, s.scale*(0.3 + 0.7*q)); }
      } else if (s.state === LITTER) {
        const k = s.t/s.life; if (k >= 1) { this.free(s); continue; }
        if (k > 0.85) this.put(s, s.x, s.y, s.z, -Math.PI/2, s.ry2, 0, s.scale*(1 - k)/0.15);
        const f = 0.45*(1 - k*0.5); this.fade.setX(s.i, f); this.dirtyAttr = true;
      } else if (s.state === FALL) {
        const h = CH*s.scale/2, fx = Math.sin(s.fallYaw), fz = Math.cos(s.fallYaw), tt = s.t - s.teeter;
        if (!s.fallen || s.t < s.teeter + s.fallDur + s.hold) {
          const k = Math.min(1, Math.max(0, tt/s.fallDur)), ang = tt < 0 ? Math.sin(s.t*9)*0.05*(1 - s.t/s.teeter) - 0.06*Math.max(0, s.t/s.teeter - 0.5) : k*k*Math.PI/2;
          _q.setFromAxisAngle(_v.set(fz, 0, -fx), ang); _q2.setFromEuler(_e.set(0, s.fallYaw + Math.PI, 0, 'YXZ')); _q.multiply(_q2);
          _v.set(s.x + fx*Math.sin(ang)*h, Math.cos(ang)*h + 0.03, s.z + fz*Math.sin(ang)*h); _s.setScalar(s.scale); _m.compose(_v, _q, _s); M.setMatrixAt(s.i, _m);
          if (k >= 1 && !s.fallen) { s.fallen = true; s.fx = s.x + fx*h; s.fz = s.z + fz*h; }
          if (s.fallen) { const g = Math.max(0.35, 1 - (tt - s.fallDur)*0.4); this.fade.setX(s.i, g); this.dirtyAttr = true; }
        } else { const q = 1 - (tt - s.fallDur - s.hold)/0.4; if (q <= 0) { this.free(s); continue; }
          _q.setFromAxisAngle(_v.set(fz, 0, -fx), Math.PI/2); _q2.setFromEuler(_e.set(0, s.fallYaw + Math.PI, 0, 'YXZ')); _q.multiply(_q2); _v.set(s.fx, 0.03, s.fz); _s.set(s.scale*q, s.scale, s.scale); _m.compose(_v, _q, _s); M.setMatrixAt(s.i, _m); }
      }
    }
    this.mesh.visible = any; M.instanceMatrix.needsUpdate = true; if (this.dirtyAttr) { this.fade.needsUpdate = true; this.dirtyAttr = false; }
  }
}
export function pool(G){ return G._cardPool || (G._cardPool = new CardPool(G)); }
