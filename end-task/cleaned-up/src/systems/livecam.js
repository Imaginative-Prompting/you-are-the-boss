// THE LIVE CAMERA (s75): a broadcast director that films the fight for the big picture in the meeting.
// It picks its shots like a TV gallery: who acts, what is about to land, who is open, never the same shot twice,
// never across the axis, never through a pillar. Big hits come back as a slow-motion instant replay.
//
// G.livecam.material  MeshBasicMaterial, its .map is always the finished picture (16:9)
// G.livecam.texture   the same picture · G.livecam.label  "Copier cam" · G.livecam.mode 'live'|'replay'|'off'
// G.livecam.screens   push your wall meshes in here: nothing is rendered while nobody can see them
// G.livecam.cut(id)   force a shot · G.livecam.hint(id, sec) prefer a shot · attack files may say  cam:'top'
import * as THREE from 'three';

const W = 640, H = 360, RING = 44, FPS = 15, PLAY = 24; // the scene 15 times a second (a real call isn't smoother), a replay plays at 24 from what was filmed
const V = () => new THREE.Vector3();
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, k) => a + (b - a) * k;
const ease = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k);
const eo = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
const TAU = Math.PI * 2;

// smooth hand-held noise
const nz = (t, s) => Math.sin(t * 1.7 + s * 12.9) * .5 + Math.sin(t * 3.1 + s * 4.1) * .3 + Math.sin(t * 7.3 + s * 7.7) * .13;

// ---------------------------------------------------------------- what the gallery knows about the fight
function makeCtx() {
  return { B: V(), E: V(), M: V(), BH: V(), EH: V(), ax: V(), sd: V(), fB: V(), fE: V(), fH: V(), D: 6, side: 1, S: 1, hasE: false, phase: 1, t: 0, vB: V(), vE: V(), pB: V(), pE: V(), first: true };
}
const _v = V(), _w = V(), _u = V(), _q = new THREE.Quaternion();
const headJoint = o => { const r = o?.rig || o?.body || o; const j = r?.j || r?.joints || o?.j; return j?.head || r?.head || null; };
function readCtx(G, c, dt) {
  const b = G.boss, e = G.emp;
  c.phase = b?.phase || 1; c.S = c.phase === 2 ? 1.75 : 1;
  const bp = (G.flags?.bossRootFree && b?.root?.position) || b?.pos || b?.root?.position; if (bp) c.B.set(bp.x, 0, bp.z); else c.B.set(0, 0, 0);
  const by = b?.yaw || 0; c.fB.set(Math.sin(by), 0, Math.cos(by));
  c.BH.set(c.B.x, 2.75 * (c.phase === 2 ? 1.25 : 1), c.B.z);
  const bh = headJoint(b);
  if (bh?.getWorldPosition && bh.parent) { bh.getWorldPosition(_v); if (_v.y > .6 && _v.y < 8.6 && _v.distanceTo(c.B) < 9) c.BH.copy(_v); }
  c.fH.copy(c.fB); if (bh?.matrixWorld && bh.parent) { const m = bh.matrixWorld.elements; _v.set(m[8], 0, m[10]); if (_v.length() > .2) c.fH.copy(_v.normalize()); }
  c.hasE = !!e;
  const ep = e?.pos || e?.root?.position;
  if (ep) c.E.set(ep.x, ep.y > 0 ? Math.min(ep.y, 4) : 0, ep.z); else c.E.copy(c.B).addScaledVector(c.fB, 2.2);
  const ey = e?.yaw ?? 0; c.fE.set(Math.sin(ey), 0, Math.cos(ey));
  c.EH.set(c.E.x, c.E.y + 1.62, c.E.z);
  const eh = headJoint(e);
  if (eh?.getWorldPosition && eh.parent) { eh.getWorldPosition(_v); if (_v.y > .1 && _v.y < 7 && _v.distanceTo(c.E) < 3.5) c.EH.copy(_v); }
  c.ax.subVectors(c.E, c.B); c.ax.y = 0; c.D = c.ax.length();
  if (c.D < .3) c.ax.copy(c.fB); else c.ax.multiplyScalar(1 / c.D);
  c.sd.set(c.ax.z, 0, -c.ax.x);
  c.M.addVectors(c.B, c.E).multiplyScalar(.5); c.M.y = 1.15 * c.S;
  if (dt > 0 && !c.first) { c.vB.subVectors(c.B, c.pB).multiplyScalar(1 / dt); c.vE.subVectors(c.E, c.pE).multiplyScalar(1 / dt); if (c.vB.lengthSq() > 900) c.vB.set(0, 0, 0); if (c.vE.lengthSq() > 900) c.vE.set(0, 0, 0); }
  c.pB.copy(c.B); c.pE.copy(c.E); c.first = false;
}

// ---------------------------------------------------------------- the shots
// at(c, s, t, k, o): write o.p (camera) o.l (look at) o.fov o.roll. t seconds in the shot, k 0..1 of its length, s = the shot's own memory
const out = { p: V(), l: V(), fov: 40, roll: 0, up: null };
const P = (o, base, ax, sd, a, s, y) => o.p.copy(base).addScaledVector(ax, a).addScaledVector(sd, s).setY(y);
const SHOTS = {
  crane: { cam: 'Facilities · Cam 1', dur: [4.2, 6.5], fov: 38, stiff: 3.2, dof: .15,
    at(c, s, t, k, o) { const a = Math.atan2(c.sd.x * s.side, c.sd.z * s.side) + s.v * .5 + k * .35; const r = clamp(c.D * .85 + 5.5 * c.S, 7, 13.5);
      o.p.set(c.M.x + Math.sin(a) * r, lerp(7.4, 2.5, ease(k)), c.M.z + Math.cos(a) * r); o.l.copy(c.M); o.fov = 42; } },
  profile: { cam: 'Sales floor · Cam 4', dur: [2.8, 4.6], stiff: 5, dof: .8,
    at(c, s, t, k, o) { const r = clamp(c.D * 1.05 + 4.2 * c.S, 5.5, 14); P(o, c.M, c.ax, c.sd, lerp(-1.4, 1.4, k) * s.v, r * s.side, 1.05); o.l.copy(c.M).setY(1.35 * c.S); o.fov = clamp(2 * Math.atan((c.D * .5 + 2.4 * c.S) / r / 1.5) * 57.3, 20, 50); } },
  hero: { cam: 'Under-desk cam (HR approved)', dur: [2, 3.2], stiff: 6, dof: .7,
    at(c, s, t, k, o) { const r = lerp(3.7, 2.7, eo(k)) * c.S; P(o, c.B, c.ax, c.sd, r, 1.35 * s.side * c.S, .24); o.l.copy(c.BH).lerp(c.B, .22); o.l.y = Math.max(o.l.y, c.BH.y * .72); o.fov = 54; o.roll = -.07 * s.side; } },
  face: { cam: 'CEO webcam', dur: [1.4, 2.4], stiff: 9, dof: 1,
    at(c, s, t, k, o) { const r = lerp(1.75, 1.3, ease(k)) * c.S; o.p.copy(c.BH).addScaledVector(c.fH, r).addScaledVector(_w.set(c.fH.z, 0, -c.fH.x), .5 * s.side * c.S); o.p.y = c.BH.y - .12; o.l.copy(c.BH); o.l.y -= .02; o.fov = 34; o.roll = .1 * s.side; } },
  keynote: { cam: 'Will Portcullis (you)', dur: [8, 12], stiff: 2.6, dof: .55, // alone at the top: a very large face over a very small man
    at(c, s, t, k, o) { const r = lerp(2.5, 1.9, k); o.p.copy(c.BH).addScaledVector(c.fH, r).addScaledVector(_w.set(c.fH.z, 0, -c.fH.x), .18 * s.side + Math.sin(t * .35) * .1); o.p.y = c.BH.y - .16; o.l.copy(c.BH); o.l.y -= .06; o.fov = 29; } },
  shoulder: { cam: 'Visitor badge cam', dur: [2.6, 4.2], stiff: 7, dof: .55,
    at(c, s, t, k, o) { P(o, c.E, c.ax, c.sd, 1.75 - k * .25, .72 * s.side, c.E.y + 1.62); o.l.copy(c.BH).lerp(c.M, .3); o.fov = 44; } },
  // what the other side of the screen sees: a lock-on camera with a boss bar at the bottom
  player: { cam: 'Player 2', dur: [3.6, 5.6], stiff: 9, dof: 0, hud: true,
    at(c, s, t, k, o) { P(o, c.E, c.ax, c.sd, 3.5, .35 * s.side, c.E.y + 2.35); o.l.copy(c.E).lerp(c.B, clamp(2.6 / Math.max(c.D, 2.6), .25, .8)); o.l.y = 1.35 * c.S; o.fov = 56; } },
  bossview: { cam: 'Presenter', dur: [1.8, 3], stiff: 8, dof: .5,
    at(c, s, t, k, o) { P(o, c.B, c.ax, c.sd, -2.3 * c.S, 1.7 * s.side * c.S, 3.5 * c.S); o.l.copy(c.EH).lerp(c.B, .15); o.fov = 44; } },
  wheel: { cam: 'Chair cam (why?)', dur: [1.8, 3], stiff: 14, dof: .3,
    at(c, s, t, k, o) { const v = clamp(c.vB.length() * .012, 0, .05); P(o, c.B, c.ax, c.sd, .95 * c.S, .75 * s.side * c.S, .2 + nz(t * 9, 1) * v); o.l.copy(c.E).setY(c.E.y + .95); o.l.y += nz(t * 11, 2) * v * 4; o.fov = 66; o.roll = .09 * s.side + nz(t * 8, 3) * v; } },
  top: { cam: 'Ceiling tile 14-C', dur: [2.6, 4.2], stiff: 4, dof: 0, cctv: true,
    at(c, s, t, k, o) { o.p.copy(c.M).setY(8.55); o.l.copy(c.M).setY(0); o.p.addScaledVector(c.sd, .05); o.up = c.sd; o.fov = clamp(2 * Math.atan((c.D * .5 + 4.4) / 8.5 / 1.35) * 57.3, 52, 86); o.roll = s.side * (.12 + k * .14); } },
  sweat: { cam: 'Wellness check', dur: [1.4, 2.4], stiff: 8, dof: 1,
    at(c, s, t, k, o) { const r = lerp(1.75, 1.15, ease(k)); o.p.copy(c.EH).addScaledVector(c.fE, r).addScaledVector(_w.set(c.fE.z, 0, -c.fE.x), .55 * s.side); o.p.y = c.EH.y - .1; o.l.copy(c.EH); o.l.y -= .05; o.fov = 34; o.roll = -.06 * s.side; } },
  impact: { cam: 'Floor cam', dur: [.9, 1.5], stiff: 12, dof: .5,
    at(c, s, t, k, o) { P(o, c.E, c.ax, c.sd, 1.5, 2.5 * s.side, .28); o.l.copy(c.E).lerp(c.B, .22).setY(c.E.y + 1.05); o.fov = lerp(66, 50, eo(t * 2.4)); o.roll = .12 * s.side * (1 - k); } },
  orbit: { cam: 'Steadicam (expensed)', dur: [3.2, 5], stiff: 9, dof: .5,
    at(c, s, t, k, o) { const a = s.a0 + s.side * t * .55, r = clamp(c.D * .62 + 3.4 * c.S, 4.6, 11); o.p.set(c.M.x + Math.sin(a) * r, 1.2 + k * 1.1, c.M.z + Math.cos(a) * r); o.l.copy(c.M); o.fov = 50; } },
  phone: { cam: "Gary's phone", dur: [3.4, 5], stiff: 3.4, dof: .25, phone: true,
    at(c, s, t, k, o) { o.p.copy(s.spot); o.p.x += nz(t * 1.3, 1) * .12; o.p.y = 1.35 + nz(t * 1.6, 2) * .1; const w = ease(.5 + .9 * Math.sin(t * .9 + s.v)); o.l.copy(c.B).lerp(c.E, w); o.l.y = lerp(1.7 * c.S, 1.1, w) + nz(t * 2.2, 5) * .3; o.l.x += nz(t * 1.9, 6) * .4; const d = o.p.distanceTo(o.l); o.fov = clamp(2 * Math.atan(3.3 * c.S / d) * 57.3, 18, 70) * (1 + .12 * Math.sin(Math.floor(t * .8) * 2.1)); o.roll = nz(t * .9, 9) * .06; } },
  missile: { cam: 'Drone (not approved)', dur: [1.2, 2.6], stiff: 11, dof: .2,
    at(c, s, t, k, o) { const m = s.m; if (m && !m.dead) { const p = m.pos || m.position || m.mesh?.position; if (p) { _u.copy(s.mp.lengthSq() ? s.mp : p); _v.subVectors(p, _u); if (_v.lengthSq() > 1e-5) s.dir.lerp(_v.normalize(), .35).normalize(); s.mp.copy(p); } }
      o.p.copy(s.mp).addScaledVector(s.dir, -2.3).setY(Math.max(s.mp.y + .55, .35)); o.l.copy(s.mp).addScaledVector(s.dir, 4); if (!m || m.dead) o.l.lerp(c.E, .7); o.fov = 64; } },
  arrival: { cam: 'Elevator lobby', dur: [2.2, 3.4], stiff: 6, dof: .8,
    at(c, s, t, k, o) { const f = c.fE.lengthSq() ? c.fE : c.ax; o.p.copy(c.E).addScaledVector(f, 2.7 - k * .5).addScaledVector(_w.set(f.z, 0, -f.x), .8 * s.side).setY(lerp(.25, 1.15, ease(k))); o.l.copy(c.E).setY(c.E.y + lerp(.4, 1.5, ease(k))); o.fov = 42; } },
  alone: { cam: 'You', dur: [30, 40], stiff: 3, dof: 0, // the last picture of the call: one man, one chair, a very large room
    at(c, s, t, k, o) { o.p.set(s.side * 13.5, 6.4 + Math.min(t, 14) * .12, 11.6); o.l.copy(c.B).setY(1.5); o.fov = lerp(26, 52, ease(t / 14)); } },
  boardroom: { cam: 'Boardroom (empty)', dur: [3, 4.4], stiff: 3, dof: .2,
    at(c, s, t, k, o) { o.p.set(s.side * 15.8, 1.9 + k * .5, clamp(c.M.z - 3 + k * 2, -11, 11)); o.l.copy(c.M); const d = o.p.distanceTo(c.M); o.fov = clamp(2 * Math.atan((c.D * .5 + 2.5 * c.S) / d / 1.6) * 57.3, 18, 58); } },
};
for (const k in SHOTS) SHOTS[k].id = k;
const ALIAS = { low: 'hero', close: 'face', wide: 'crane', ots: 'shoulder', cctv: 'top', side: 'profile', pov: 'player', chair: 'wheel', heal: 'sweat', drone: 'missile' };

// which camera tells each attack best: [windup shot, seconds until the cut, landing shot]
const CAMS = {
  chairjump: ['hero', .9, 'impact'], ctrlaltdel: ['face', .5, 'crane'], embrace: ['shoulder'], extinguish: ['face', .6, 'profile'], hourglass: ['hero', .5, 'missile'], qwerty: ['profile'], mouseflail: ['wheel', .6, 'profile'],
  launchparty: ['hero', 1.6, 'top'], minesweeper: ['face', .6, 'top'], pipes: ['crane', 2, 'player'], popups: ['face', .7, 'player'], popups_ok: ['face'], progressbar: ['profile'], solitaire: ['hero', .7, 'crane'], pivot: ['face', .7, 'top'],
  tidalmemo: ['hero', .9, 'player'], update: ['face', 1.1, 'top'], cdrom: ['hero', .5, 'missile'],
  cursor: ['top'], attach: ['shoulder', .8, 'sweat'], circleback: ['crane'], defrag: ['top'], dialup: ['face', .6, 'crane'], fatal: ['top'], helpballoon: ['player'], linkedlist: ['hero', .6, 'missile'], minimize: ['crane', .9, 'impact'], notresponding: ['profile'],
  recyclebin: ['orbit'], restore: ['sweat', .8, 'crane'], rubberband: ['hero', .9, 'profile'], select_delete: ['top'], shutdown: ['crane'], unbend: ['profile'], wordart: ['player'], spreadsheet: ['face', .7, 'top'] };

// ---------------------------------------------------------------- the analysts: whoever is still in the call draws on the replay
const HAND = '"Bradley Hand","Segoe Print","Marker Felt","Comic Sans MS",cursive';
const NOTES = {
  hit: ['stood in it', 'HERE. roll HERE.', 'greedy', 'one more hit, they said', 'second beat!!', 'could have been a dodge', 'wrong half of the floor', 'billable', 'rolled into it', 'we talked about this', 'watch the chair', 'that floor was red'],
  'CAUGHT DRINKING': ['coffee can wait', 'never drink HERE', 'break is at 3', 'finish it outside'], 'OUT OF STAMINA': ['no PTO left', 'breathe. THEN roll', 'running on empty'], 'PANIC ROLL': ['stop. rolling.', '3 rolls, 0 reasons', 'ok calm down'],
  'ROLLED AWAY': ['roll IN, not away', 'wrong direction', 'away is where it lands'], 'ROLLED EARLY': ['too early!!', 'wait... wait... NOW', 'he holds it. HE HOLDS IT'], GREEDY: ['greedy', 'one more hit, they said', 'two hits. then leave.', 'this is why we take turns'], 'NEVER SEEN THAT': ['what even is that', 'new one, write it down', 'was that in the onboarding?'],
  hurt: ['free damage', 'stand HERE', 'slow to turn', 'do this again', 'open for a full second', 'he hates this', 'put it on the roadmap'],
  dodge: ['nice. do that more', 'best quarter yet', 'this is the timing', 'send this to everyone'],
  kill: ['great attitude though', 'exit interview', 'who gets the plant', 'laptop back by 5', 'was a 5 out of 5', 'moment of silence (muted)', 'not in the handbook', 'so close to vesting'],
  alone: ['me', 'good meeting', 'agreed', 'no further questions'] };
const INK = ['#ffc83d', '#ff5fb0', '#3fd6e0', '#a5d63a', '#ff9a3d', '#b9a6ff'];
const hash = t => { let h = 7; for (const c of String(t)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
function analyst(G, kind) { const all = (G.meeting?.people || []).filter(p => p.status === 'in'), A = all.filter(p => p.id !== 'boss'); const p = A.length ? A[Math.floor(Math.random() * A.length)] : { id: 'boss', name: 'Will Portcullis' }; const set = NOTES[A.length || !all.length ? kind : 'alone'] || NOTES.hit; return { name: p.name, color: INK[hash(p.id) % INK.length], text: set[Math.floor(Math.random() * set.length)], seed: Math.random() * 6 }; }
function telestrate(g, x, y, r, p, N) {
  if (p <= 0) return; const q = clamp(p, 0, 1), end = -2.3 + TAU * 1.14 * ease(q); g.save(); g.lineCap = g.lineJoin = 'round';
  const path = () => { g.beginPath(); for (let a = -2.3; a <= end; a += .12) { const w = r * (1 + .05 * Math.sin(a * 2.3 + N.seed) + (a + 2.3) * .012); g.lineTo(x + Math.cos(a) * w * .86, y + Math.sin(a) * w * 1.12); } g.stroke(); };
  g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 13; path(); g.strokeStyle = N.color; g.lineWidth = 7; path();
  let hx = x + Math.cos(end) * r * .86, hy = y + Math.sin(end) * r * 1.12;
  if (p > 1.05) { const k = ease((p - 1.05) / .3), left = x > 640, d = left ? -1 : 1; g.font = '700 46px ' + HAND; const tw = g.measureText(N.text).width; let tx = x + d * (r + 74), ty = clamp(y - r * .7, 150, 560); tx = left ? Math.max(tx, tw + 40) : Math.min(tx, 1240 - tw);
    const ax = x + d * r * .9, ay = y - r * .35, bx = tx - d * 10, by = ty + 8; const line = (w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo((ax + bx) / 2, by + 6, lerp(bx, ax, k), lerp(by, ay, k)); if (k > .95) { g.moveTo(ax + d * 24, ay - 15); g.lineTo(ax, ay); g.lineTo(ax + d * 20, ay + 18); } g.stroke(); }; line(12, 'rgba(0,0,0,.45)'); line(6, N.color);
    g.textAlign = left ? 'right' : 'left'; const n = Math.ceil(N.text.length * clamp((p - 1.2) / .55, 0, 1)), txt = N.text.slice(0, n); if (left) { g.textAlign = 'left'; tx -= tw; } g.save(); g.translate(tx, ty); g.rotate(-.035); g.lineWidth = 9; g.strokeStyle = 'rgba(0,0,0,.6)'; g.strokeText(txt, 0, 0); g.fillStyle = N.color; g.fillText(txt, 0, 0); g.restore(); hx = tx + g.measureText(txt).width + 6; hy = ty + 10; }
  g.fillStyle = N.color; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + 7, hy + 26); g.lineTo(hx + 13, hy + 16); g.lineTo(hx + 25, hy + 15); g.closePath(); g.fill(); g.stroke();
  g.font = '600 20px MeetUI,"Segoe UI",sans-serif'; g.textAlign = 'left'; const nw = g.measureText(N.name).width; let nx = hx + 20, ny = hy + 26; if (nx + nw + 20 > 1270) nx = 1270 - nw - 20; g.beginPath(); g.roundRect?.(nx, ny, nw + 18, 30, 6); g.fill(); g.fillStyle = '#101216'; g.fillText(N.name, nx + 9, ny + 16); g.restore();
}

// ---------------------------------------------------------------- the picture: grade, mix, gate wipe, tv marks
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const FS_GRADE = `precision highp float;varying vec2 u;uniform sampler2D t,tD;uniform float near,far,focus,dof,expo,hasD,time;
float lin(float d){float z=d*2.-1.;return 2.*near*far/(far+near-z*(far-near));}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec3 c=textureLod(t,u,0.).rgb;
 if(hasD>.5&&dof>.01){float z=lin(texture2D(tD,u).r);float coc=clamp(max(z-focus-min(.5+focus*.12,1.4),0.)/max(z,.5)*2.1,0.,1.)*dof;
  if(coc>.03){vec3 a=vec3(0.);float w=0.;for(int i=0;i<12;i++){float fi=float(i);float r=sqrt((fi+.5)/12.);float an=fi*2.39996;vec2 o=vec2(cos(an),sin(an)*1.777)*r*coc*.0095;
    vec3 s=textureLod(t,u+o,coc*1.6).rgb;s=min(s,vec3(12.));float k=1.+dot(s,vec3(.33))*.6;a+=s*k;w+=k;}c=mix(c,a/w,smoothstep(.03,.2,coc));}}
 vec3 b=(textureLod(t,u,3.).rgb+textureLod(t,u,4.).rgb+textureLod(t,u,5.).rgb)*.3333;b=max(min(b,vec3(6.))-1.,0.);c+=b*.32;
 c=aces(c*expo*.66);gl_FragColor=vec4(c,1.);}`;
const FS_MIX = `precision highp float;varying vec2 u;uniform sampler2D a,b,ov;uniform float f,gate,time,sat,vig,cctv,phone,glitch,dead,pal,kick,flash;uniform vec2 px;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 samp(vec2 q){return mix(texture2D(a,q).rgb,texture2D(b,q).rgb,f);}
void main(){vec2 q=u;
 float g=glitch;if(g>.001){float row=floor(q.y*24.);float n=h(vec2(row,floor(time*18.)));q.x+=(n-.5)*g*.35*step(.55,n);q.y=fract(q.y+g*.12*step(.93,h(vec2(floor(time*9.),2.))));}
 q=(q-.5)*(1.-kick*.06)+.5;
 vec2 d=(q-.5);float ca=.0012+g*.012+kick*.006;vec3 c;
 if(pal>.5){vec2 gr=px/3.;q=(floor(q*gr)+.5)/gr;}
 if(phone>.5){float asp=.5625*.5625;float x=(q.x-.5)/asp;if(abs(x)<.5){c=samp(vec2(.5+(q.x-.5),q.y));}else{vec2 z=vec2(.5+(q.x-.5)*.33,.5+(q.y-.5)*.33);c=vec3(0.);for(int i=0;i<8;i++){float an=float(i)*.785;c+=samp(z+vec2(cos(an),sin(an))*.03);}c*=.045;}}
 else c=vec3(samp(q+d*ca).r,samp(q).g,samp(q-d*ca).b);
 float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,sat);
 if(cctv>.5){c=mix(vec3(l)*vec3(.82,1.,.9),c,.35);c*=.9+.1*sin(u.y*px.y*3.14159);c+=(h(u*px+time)-.5)*.05;}
 if(pal>.5){float by=h(floor(u*px/3.));vec2 gp=mod(floor(u*px/3.),2.);float bd=(gp.x+gp.y*2.-gp.x*gp.y*2.)/4.-.35;c=floor(sqrt(c)*5.+.5+bd*.9)/5.;c*=c;}
 c*=1.-vig*dot(d,d)*1.5;
 if(g>.3)c=mix(c,vec3(.02,.09,.75),step(h(vec2(floor(u.y*9.),floor(time*11.))),(g-.3)*.9));
 c+=flash*vec3(1.,.97,.9);
 if(gate>.001&&gate<.999){float y=gate<.5?1.-smoothstep(0.,.42,gate)*1.06:-.06+smoothstep(.58,1.,gate)*1.12;if(u.y>y){vec2 c2=vec2(u.x*16.,(u.y-y)*9.);vec2 r=abs(fract(c2)-.5);float bar=max(step(.36,r.x),step(.4,r.y));float tip=step(u.y-y,.05)*step(abs(fract(c2.x)-.5)*2.+ (.05-(u.y-y))*0.,1.);
   float sh=.55+.45*smoothstep(.5,.36,max(r.x*.98,r.y*.9));vec3 m=mix(vec3(.03,.045,.09),vec3(.42,.5,.66)*sh,bar);c=mix(m,c,(1.-bar)*(gate<.5?smoothstep(.45,.2,gate):smoothstep(.55,.8,gate))*.75);}
   c*=1.-.6*smoothstep(.03,0.,abs(u.y-y));}
 vec4 o=texture2D(ov,u);c=mix(c,o.rgb,o.a);
 c*=1.-dead;gl_FragColor=vec4(c,1.);}`;

// ---------------------------------------------------------------- overlay: the few words the picture itself carries
const SERIF = '"Cormorant","EB Garamond","Palatino Linotype",Palatino,Georgia,serif';
function drawOverlay(L, G) {
  const g = L.octx, w = L.ocv.width, h = L.ocv.height, sh = L.shot, c = L.c; g.clearRect(0, 0, w, h); g.textBaseline = 'middle';
  const s = w / 1280; g.save(); g.scale(s, s);
  if (L.mode === 'replay') {
    const on = Math.floor(L.rt * 2.4) % 2;
    g.fillStyle = 'rgba(8,10,20,.72)'; g.fillRect(44, 36, 268, 58); g.fillStyle = '#e4354a'; g.fillRect(44, 36, 7, 58);
    g.fillStyle = '#fff'; g.font = '700 32px MeetUI,"Segoe UI",sans-serif'; g.textAlign = 'left'; g.fillText('REPLAY', 72, 67);
    g.globalAlpha = on ? 1 : .35; for (let i = 0; i < 2; i++) { g.beginPath(); g.moveTo(238 + i * 24, 51); g.lineTo(259 + i * 24, 66); g.lineTo(238 + i * 24, 81); g.fill(); } g.globalAlpha = 1;
    if (L.rep?.note && !L.card) { const R = L.rep, T = L.track, q = (R.cur || 0) * 6 + (R.on === 'boss' ? 0 : 3); if (T[q + 2] > .01) { const x = (T[q] * .5 + .5) * 1280, y = (-T[q + 1] * .5 + .5) * 720, r = clamp(T[q + 2] * 400, 52, 190); R.sx = lerp(R.sx ?? x, x, .3); R.sy = lerp(R.sy ?? y, y, .3); R.sr = lerp(R.sr ?? r, r, .3); if (R.sx > 20 && R.sx < 1260 && R.sy > 30 && R.sy < 690) telestrate(g, R.sx, R.sy, R.sr, (R.age - .5) / .55, R.note); } }
    if (L.rep?.title) { g.font = '600 30px MeetUI,"Segoe UI",sans-serif'; const tw = g.measureText(L.rep.title).width; g.fillStyle = 'rgba(8,10,20,.72)'; g.fillRect(44, 602, tw + 56, 62); g.fillStyle = '#fff'; g.fillText(L.rep.title, 72, 634); }
  } else if (L.mode === 'reel') {
    const R = L.reel[L.reelI % L.reel.length], y = 590; g.fillStyle = 'rgba(8,10,20,.74)'; g.fillRect(44, y, 560, 84); g.fillStyle = '#ffc83d'; g.fillRect(44, y, 7, 84); g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = '700 32px MeetUI,"Segoe UI",sans-serif'; g.fillText(R.name, 72, y + 30); g.font = '400 23px MeetUI,"Segoe UI",sans-serif'; g.fillStyle = '#c9ccd6'; g.fillText(R.title + (R.years != null ? '  ·  ' + R.years + ' years' : ''), 72, y + 62);
    g.textAlign = 'right'; g.fillStyle = '#fff'; g.font = '700 28px MeetUI,"Segoe UI",sans-serif'; g.fillText('Q4 HIGHLIGHTS  ' + (L.reelI % L.reel.length + 1) + ' / ' + L.reel.length, 1232, 62);
  } else if (L.guest) {
    // the guest picture brings its own marks
  } else if (sh?.def.cctv) {
    g.fillStyle = 'rgba(210,255,220,.85)'; g.font = '600 26px ui-monospace,Menlo,Consolas,monospace'; g.textAlign = 'left'; const T = Math.floor(L.rt), z = n => String(n).padStart(2, '0');
    g.fillText('CEILING TILE 14-C   ' + z(16 + Math.floor(T / 3600)) + ':' + z(Math.floor(T / 60) % 60) + ':' + z(T % 60), 48, 56); g.textAlign = 'right'; g.fillText('MOTION: SEVERANCE', 1232, 56);
    g.strokeStyle = 'rgba(210,255,220,.5)'; g.lineWidth = 2; for (const [x, y, a, b] of [[30, 30, 1, 1], [1250, 30, -1, 1], [30, 690, 1, -1], [1250, 690, -1, -1]]) { g.beginPath(); g.moveTo(x + 44 * a, y); g.lineTo(x, y); g.lineTo(x, y + 44 * b); g.stroke(); }
  } else if (sh?.def.phone) {
    g.fillStyle = '#ff3b30'; g.beginPath(); g.arc(560, 52, 9, 0, TAU); g.globalAlpha = Math.floor(L.rt * 1.6) % 2 ? 1 : .25; g.fill(); g.globalAlpha = 1; g.fillStyle = '#fff'; g.font = '600 24px MeetUI,sans-serif'; g.textAlign = 'left'; g.fillText('3% battery', 582, 53);
  } else if (sh?.def.hud && c.hasE) soulsHud(g, L, G);
  if (L.card) {                       // the souls banner: a black band, a serif line, letters drifting apart
    const k = L.cardT / L.card.dur, a = Math.min(1, L.cardT * 1.6) * Math.min(1, (1 - k) * 5); g.globalAlpha = a; const gr = g.createLinearGradient(0, 250, 0, 470); gr.addColorStop?.(0, 'rgba(0,0,0,0)'); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.25, 'rgba(0,0,0,.86)'); gr.addColorStop(.75, 'rgba(0,0,0,.86)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 250, 1280, 220);
    g.fillStyle = L.card.color; g.textAlign = 'center'; const sp = 6 + k * 10; if ('letterSpacing' in g) g.letterSpacing = sp + 'px'; g.font = '500 ' + (92 + k * 6) + 'px ' + SERIF; g.shadowColor = L.card.color; g.shadowBlur = 26; g.fillText(L.card.text, 640, 362); g.shadowBlur = 0; if ('letterSpacing' in g) g.letterSpacing = '0px'; g.globalAlpha = 1;
  }
  g.restore();
}
function soulsHud(g, L, G) {
  const e = G.emp, b = G.boss, hp = clamp((e.hp ?? 1) / (e.maxHp || e.def?.hp || 100), 0, 1), st = clamp((e.st ?? 1) / (e.maxSt || 100), 0, 1), bh = clamp((b.hp ?? 1) / (b.maxHp || 1000), 0, 1);
  L.hp = lerp(L.hp ?? hp, hp, .12); L.bh = lerp(L.bh ?? bh, bh, .08);
  const bar = (x, y, w, h, k, lag, c1, c2) => { g.fillStyle = 'rgba(0,0,0,.72)'; g.fillRect(x - 3, y - 3, w + 6, h + 6); g.strokeStyle = 'rgba(214,190,130,.75)'; g.lineWidth = 1.5; g.strokeRect(x - 3, y - 3, w + 6, h + 6); g.fillStyle = '#d9b44a'; g.fillRect(x, y, w * lag, h); const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.fillRect(x, y, w * k, h); };
  bar(104, 46, 430, 17, hp, L.hp, '#c2323a', '#6d1318'); bar(104, 74, 340, 11, st, st, '#5fae4e', '#2b6424');
  g.strokeStyle = 'rgba(214,190,130,.9)'; g.fillStyle = 'rgba(0,0,0,.7)'; g.lineWidth = 2; g.beginPath(); g.arc(66, 64, 29, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#e8dcc0'; g.textAlign = 'center'; g.font = '500 28px ' + SERIF; g.fillText(String(Math.max(1, Math.round(e.def?.years ?? 1))), 66, 66);
  const nm = b.phase === 2 ? 'Paperclypse, the Helpful' : 'Will Portcullis, Lord of Panes';
  g.textAlign = 'left'; g.font = '500 31px ' + SERIF; g.shadowColor = '#000'; g.shadowBlur = 8; g.fillStyle = '#efe6d0'; g.fillText(nm, 242, 606); g.shadowBlur = 0; bar(242, 634, 796, 14, bh, L.bh, '#b3242e', '#5d0f15');
  const n = e.heals ?? e.healsLeft ?? 0; g.fillStyle = 'rgba(0,0,0,.6)'; g.strokeStyle = 'rgba(214,190,130,.6)'; g.fillRect(58, 566, 72, 92); g.strokeRect(58, 566, 72, 92); g.strokeStyle = '#e8dcc0'; g.lineWidth = 3; g.strokeRect(78, 594, 26, 30); g.beginPath(); g.arc(107, 608, 9, -1.4, 1.4); g.stroke(); g.fillStyle = '#efe6d0'; g.font = '500 24px ' + SERIF; g.textAlign = 'right'; g.fillText(n, 124, 642);
  if (L.c.BH) { _v.copy(L.c.BH).project(L.cam); if (_v.z < 1) { const x = (_v.x * .5 + .5) * 1280, y = (-_v.y * .5 + .5) * 720 + 46; g.fillStyle = 'rgba(255,255,255,.95)'; g.shadowColor = '#fff'; g.shadowBlur = 12; g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill(); g.shadowBlur = 0; } }
}

// ---------------------------------------------------------------- the gallery
class LiveCam {
  constructor(G) {
    this.G = G; this.mode = 'live'; this.label = 'Facilities · Cam 1'; this.screens = []; this.shotDefs = SHOTS; this.pip = null; this.enabled = true; this.fps = FPS;
    this.cam = new THREE.PerspectiveCamera(40, 16 / 9, .1, 5000); this.cam.position.set(0, 3, 10);
    this.c = makeCtx(); this.p = V(); this.l = V(); this.fov = 40; this.roll = 0; this.shot = null; this.last = []; this.rt = 0; this.acc = 0; this.pics = 9; this.n = 0; this.head = 0; this.heat = 0; this.shake = 0; this.kick = 0; this.glitch = 0; this.flash = 0; this.gate = 0; this.lastRep = -20; this.queue = []; this.sinceCut = 9; this.hintId = null; this.hintT = 0; this.card = null; this.cardT = 0; this.stamps = new Float64Array(RING).fill(-1); this.track = new Float32Array(RING * 6); this.wind = 0; this.dead = 0; this.ovT = 0; this.side = 1; this.stats = { frames: 0, cuts: 0, replays: 0, ms: 0 };
    this.material = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }); this.material.name = 'livecam';
    if (!G.headless && G.renderer) this.gpu(G.renderer);
    this.listen(G.bus);
  }
  gpu(r) {
    if (this.ready) return; const o = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: false };
    this.rtScene = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, depthBuffer: true, samples: 0 });
    this.rtScene.depthTexture = new THREE.DepthTexture(W, H); this.rtScene.depthTexture.type = THREE.UnsignedIntType;
    this.ring = []; for (let i = 0; i < RING; i++) { const t = new THREE.WebGLRenderTarget(W, H, o); t.texture.colorSpace = THREE.SRGBColorSpace; this.ring.push(t); }
    this.outs = [0, 1].map(() => { const t = new THREE.WebGLRenderTarget(W * 1.5, H * 1.5, { ...o, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true }); t.texture.colorSpace = THREE.SRGBColorSpace; t.texture.anisotropy = 4; return t; });
    this.ocv = document.createElement('canvas'); this.ocv.width = 960; this.ocv.height = 540; this.octx = this.ocv.getContext('2d'); this.otex = new THREE.CanvasTexture(this.ocv); this.otex.colorSpace = THREE.SRGBColorSpace; this.otex.premultiplyAlpha = false; this.otex.generateMipmaps = false; this.otex.minFilter = THREE.LinearFilter;
    const M = (fs, un) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: Object.fromEntries(Object.entries(un).map(([k, v]) => [k, { value: v }])), depthTest: false, depthWrite: false, toneMapped: false });
    this.mGrade = M(FS_GRADE, { t: this.rtScene.texture, tD: this.rtScene.depthTexture, near: .1, far: 5000, focus: 6, dof: 0, expo: 1, hasD: 1, time: 0 });
    this.mMix = M(FS_MIX, { a: this.ring[0].texture, b: this.ring[0].texture, ov: this.otex, f: 0, gate: 0, time: 0, sat: 1.08, vig: .8, cctv: 0, phone: 0, glitch: 0, dead: 0, pal: 0, kick: 0, flash: 0, px: new THREE.Vector2(W, H) });
    this.mCopy = M('precision highp float;varying vec2 u;uniform sampler2D t;void main(){gl_FragColor=vec4(texture2D(t,u).rgb,1.);}', { t: null }); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mGrade); this.quad.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.quad); this.qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    // the replay's shaders are drawn once while the game loads: built at the first farewell they held it up for half a second
    this.G.warmup?.film?.(() => { const t = new THREE.WebGLRenderTarget(4, 4, { ...o }); t.texture.colorSpace = THREE.SRGBColorSpace; const old = r.getRenderTarget(); try { for (const m of [this.mGrade, this.mMix, this.mCopy]) this.pass(m, t); } finally { r.setRenderTarget(old); t.dispose(); } });
    this.material.map = this.outs[0].texture; this.texture = this.outs[0].texture; this.oi = 0; this.ready = true;
  }
  // ---- things that happen in the fight
  listen(bus) {
    const G = this.G, on = (n, f) => bus.on(n, d => { try { f(d || {}); } catch (e) { G.err?.('livecam ' + n, e); } });
    on('attack', d => { const a = d.atk || G.attackById?.(d.id); this.atk = a; this.wind = 1.4; this.heat = Math.min(1, this.heat + .25);
      const hint = a?.cam && (SHOTS[a.cam] ? a.cam : ALIAS[a.cam]);
      if (hint) return this.want(hint, .05, 2);
      const m = a && (CAMS[a.id] || CAMS[(a._file || '').split('/').pop().replace('.js', '')]); if (m && Math.random() < .85) { this.want(m[0], .02, 2); if (m[2]) this.want(m[2], m[1], 2); return; }
      const btn = a?.btn; if (btn === 'room') { this.want(Math.random() < .5 ? 'hero' : 'face', .02, 2); this.want(Math.random() < .55 ? 'top' : 'crane', 1.05, 2); }
      else if (btn === 'range') { this.want('missile', .5, 2); if (Math.random() < .4) this.want('crane', 1.2, 1); }
      else if (btn === 'heavy') { if (Math.random() < .65) this.want(Math.random() < .6 ? 'hero' : 'shoulder', .05, 1); }
      else if (Math.random() < .25) this.want('profile', .05, 1); });
    on('hit', d => { const dmg = +d.dmg || 10; this.shake = Math.min(1, this.shake + dmg / 45); this.kick = Math.min(1, .35 + dmg / 60); this.heat = Math.min(1, this.heat + .3); if (this.mode === 'live' && dmg >= 18 && this.sinceCut > .7) this.want('impact', 0, 3); this.offer(dmg / 26 + (d.atk?.btn === 'room' ? .5 : 0), { title: this.titleFor(d), reason: d.reason }); });
    on('bossHurt', d => { this.shake = Math.min(1, this.shake + .15); this.kick = Math.max(this.kick, .3); if ((d.dmg || 0) >= 24) this.want('shoulder', .05, 2); else if (Math.random() < .2) this.want('player', .1, 1); if ((d.dmg || 0) >= 38) this.offer(1.1, { title: 'Feedback received', kind: 'hurt', on: 'boss' }); });
    on('dodge', d => { if (d.perfect) { this.heat = Math.min(1, this.heat + .2); if (Math.random() < .35) this.want('profile', .05, 1); if (Math.random() < .3) this.offer(.9, { title: 'Declined with style', kind: 'dodge' }); } });
    on('heal', () => this.want('sweat', .05, 2)); on('exhausted', () => this.want('sweat', .05, 2));
    on('empEnter', d => { this.queue.length = 0; if (this.rep?.kind !== 'kill' && this.pend?.kind !== 'kill') this.endReplay(true); this.want('arrival', .02, 5); this.hp = 1; this.bh = 1; });
    on('empDead', d => { this.want('impact', 0, 5); this.banner('YOU WERE LET GO', '#b3131b', 3.4, 2.7); this.offer(9, { title: (d.emp?.def?.name || 'Employee') + ' · offboarding', kind: 'kill', who: d.emp?.def, pre: 1.15, post: .5, rate: .5, hold: 1.7, delay: .5, force: true }); });
    on('half', () => { this.queue.length = 0; this.endReplay(true); this.glitch = 1; this.want('face', 0, 6); }); on('phase', d => { if (d.n === 2) { this.glitch = .8; this.want('crane', .1, 6); } });
    on('bossDead', d => { this.endReplay(true); this.want('hero', 0, 6); this.banner('EXECUTIVE FELLED', '#d8b45a', 5.5, .8); });
    on('win', () => this.playReel()); on('win:alone', () => { this.endReplay(true); this.mode = 'live'; this.queue.length = 0; this.want('alone', 0, 9); }); on('runStart', () => { this.endReplay(true); if (this.reel?.length) { for (const r of this.reel) this.reelPool.push(...r.F); this.reel.length = 0; } });
    on('camdown', d => { this.down = (d.t || 20); }); on('camup', () => { this.down = 0; this.glitch = 1; });
    on('break', () => { this.shake = Math.min(1, this.shake + .12); }); on('state', d => { if (d.to === 'title') { this.card = null; this.want('keynote', 0, 4); } }); on('scene', d => { if (d.id === 'intro') this.want('keynote', 0, 5); });
  }
  titleFor(d) { const a = d.atk; return (a?.name ? a.name + '  ·  ' : '') + '-' + Math.round(d.dmg || 0) + ' ' + ['morale', 'headcount', 'PTO', 'equity', 'goodwill', 'synergy'][(this.stats.replays + Math.round(d.dmg || 0)) % 6]; }
  banner(text, color, dur, delay = 0) { this.nextCard = { text, color, dur, delay }; }
  want(id, delay = 0, pri = 1) { if (!SHOTS[id]) id = ALIAS[id]; if (!id) return; this.queue.push({ id, at: this.rt + delay, pri }); if (this.queue.length > 6) this.queue.shift(); }
  hint(id, sec = 2) { this.hintId = SHOTS[id] ? id : ALIAS[id]; this.hintT = sec; }
  // ---- replay: only the best ones, not too often, and never while something bigger is about to happen
  offer(score, o) { if (this.mode !== 'live' && !o.force) return; if (!o.force && (this.rt - this.lastRep < 14 || score < 1)) return; const t = this.rt; this.pend = { at: t + (o.delay ?? .75), t0: t - (o.pre ?? .8), t1: t + (o.post ?? .4), rate: o.rate ?? .33, title: o.title, kind: o.kind, on: o.on, hold: o.hold, reason: o.reason, who: o.who }; }
  startReplay(r) { let a = -1, b = -1, ta = 1e9, tb = -1; for (let i = 0; i < RING; i++) { const s = this.stamps[i]; if (s < 0) continue; if (s >= r.t0 && s < ta) { ta = s; a = i; } if (s <= r.t1 && s > tb) { tb = s; b = i; } } if (a < 0 || b < 0 || tb - ta < .35) return; this.rep = { ...r, a, n: (b - a + RING) % RING, t: ta, ta, tb, hold: r.hold ?? .9, note: analyst(this.G, r.reason && NOTES[r.reason] && r.kind !== 'kill' ? r.reason : r.kind || 'hit'), on: r.on || 'emp' }; this.mode = 'replay'; this.gate = .001; this.gateTo = 'in'; if (r.kind === 'kill') this.keep(r, a, this.rep.n); this.lastRep = this.rt; this.stats.replays++; this.label = 'Instant replay'; }
  // every goodbye is kept (10 small frames): after the last one the wall plays the highlights to an empty room
  keep(r, a, n) { try { const o = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false }, F = []; this.reelPool = this.reelPool || []; for (let k = 0; k < 10; k++) { const t = this.reelPool.pop() || new THREE.WebGLRenderTarget(320, 180, o); t.texture.colorSpace = THREE.SRGBColorSpace; F.push(t); this.mCopy.uniforms.t.value = this.ring[(a + Math.round(n * k / 9)) % RING].texture; const pr = this.G.renderer.getRenderTarget(); this.pass(this.mCopy, t); this.G.renderer.setRenderTarget(pr); } this.reel = this.reel || []; this.reel.push({ F, name: r.who?.name || 'Employee', title: r.who?.title || '', years: r.who?.years }); if (this.reel.length > 14) this.reelPool.push(...this.reel.shift().F); } catch (e) { this.G.err?.('livecam keep', e); } }
  playReel() { if (!this.reel?.length) return false; this.endReplay(true); this.card = this.nextCard = null; this.mode = 'reel'; this.reelT = 0; this.reelI = 0; this.label = 'Q4 highlights'; this.gate = .001; return true; }
  endReplay(now) { if (this.mode === 'reel') { this.mode = 'live'; this.shot = null; } if (this.mode !== 'replay') { this.pend = null; return; } this.rep = null; this.mode = 'live'; this.gate = now ? 0 : .5; this.pend = null; this.sinceCut = 9; this.pick(!now && this.G.sceneNow?.id === 'enter' ? 'arrival' : undefined); }
  // ---- choosing the next shot
  free(c, p, l) { // 0..1: is there something solid between the lens and the subject?
    const S = this.G.props; if (!S?.length) return 1; let bad = 0; const dx = l.x - p.x, dz = l.z - p.z, L2 = dx * dx + dz * dz || 1;
    for (const s of S) { if (!s.solid || s.broken || s.gone) continue; const r = (s.r || .5) + .15, sx = s.x, sz = s.z; const k = clamp(((sx - p.x) * dx + (sz - p.z) * dz) / L2, 0, .92); const ex = p.x + dx * k - sx, ez = p.z + dz * k - sz; if (ex * ex + ez * ez < r * r && p.y < (s.h || 2.2)) bad++; } return bad ? 1 / (1 + bad * 2) : 1; }
  pick(force) {
    const c = this.c, G = this.G; let best = null, bs = -1; const fight = G.state === 'fight';
    const solo = !c.hasE && (G.state === 'title' || G.sceneNow?.id === 'intro'), W = force ? { [force]: 1 } : solo ? { keynote: 6, hero: .7, orbit: .5 } : { crane: 1, profile: c.hasE ? 1.25 : .3, player: fight ? 1.25 : 0, shoulder: c.hasE ? 1 : 0, orbit: .9 + this.heat * .5, bossview: c.hasE ? .3 : 0, wheel: c.vB.length() > 1.5 && c.phase === 1 ? .9 : .15, top: this.wind > 0 ? .9 : c.hasE ? .35 : .1, hero: this.wind > 0 ? 1.1 : .5, face: c.hasE ? .35 : 1.3, sweat: c.hasE && (G.emp?.st ?? 99) < 18 ? 1.2 : .1, phone: .42, boardroom: .45 };
    if (!force && this.hintT > 0 && this.hintId) W[this.hintId] = 4;
    for (const id in W) { if (!W[id]) continue; const d = SHOTS[id];
      for (const flip of [1, -1]) { const s = this.fresh(d, this.side * flip); out.up = null; out.roll = 0; d.at(c, s, 0, 0, out); this.fit(out); let k = W[id] * (flip > 0 ? 1 : .55); const ix = this.last.lastIndexOf(id); if (ix >= 0) k *= .08 + .22 * (this.last.length - 1 - ix); k *= this.free(c, out.p, out.l); const near = out.p.distanceTo(out.l); if (near < 1.1) k *= .3; if (this.shot && out.p.distanceTo(this.p) < 1.6 && !force) k *= .4; k *= .75 + Math.random() * .5; if (k > bs) { bs = k; best = s; } } }
    this.go(best || this.fresh(SHOTS.crane, 1));
  }
  fresh(d, side) { const a = Math.atan2(this.p.x - this.c.M.x, this.p.z - this.c.M.z); return { def: d, id: d.id, side, v: Math.random() < .5 ? 1 : -1, t: 0, dur: lerp(d.dur[0], d.dur[1], Math.random()) * (1 - this.heat * .35), a0: a + (Math.random() - .5), m: null, mp: V(), dir: V().copy(this.c.ax), spot: V().set((Math.random() < .5 ? -1 : 1) * 14.5, 1.4, (Math.random() - .5) * 18) }; }
  go(s) { if (s.id === 'missile') { const m = this.proj(); if (!m) { if (this.sinceCut > 1) return this.pick('crane'); return; } s.m = m; const p = m.pos || m.position || m.mesh?.position; s.mp.copy(p); const v = m.vel || m.v; if (v && v.x !== undefined) s.dir.set(v.x, v.y || 0, v.z).normalize(); }
    this.shot = s; this.side = s.side; this.last.push(s.id); if (this.last.length > 5) this.last.shift(); this.sinceCut = 0; this.snap = true; this.label = s.def.cam; this.stats.cuts++; this.G.bus.emit('livecut', { id: s.id, label: this.label }); }
  proj() { const G = this.G, L = G.combat?.projs || G.projectiles || []; let b = null; for (const m of L) { if (m.dead || m.enemy || m.by === 'emp') continue; const p = m.pos || m.position || m.mesh?.position; if (p && p.y < 7) b = m; } return b; }
  fit(o) { const A = this.G.arena, hx = A.hx - .15, hz = A.hz - .1; o.p.x = clamp(o.p.x, -hx, hx); o.p.z = clamp(o.p.z, -hz, hz); o.p.y = clamp(o.p.y, .16, 8.6); const d = Math.hypot(o.p.x - this.c.B.x, o.p.z - this.c.B.z), m = .8 * this.c.S; if (d < m && o.p.y < this.c.BH.y + .3 && d > .001) { const k = m / d; o.p.x = this.c.B.x + (o.p.x - this.c.B.x) * k; o.p.z = this.c.B.z + (o.p.z - this.c.B.z) * k; } }
  // ---- every frame: cheap. The picture itself only at 24 fps, and only when somebody can see it
  update(dt, raw) {
    const G = this.G; this.rt += raw; if (G.gfx?.live) { if (this.pip?.w) { G.gfx.live.rect = this.pip; this._pip = true; } else if (this._pip) { G.gfx.live.rect = null; this._pip = false; } } if (!this.ready) { if (G.renderer && !G.headless) this.gpu(G.renderer); else return; }
    const c = this.c; readCtx(G, c, dt); this.sinceCut += raw; this.wind -= raw; this.heat = Math.max(0, this.heat - raw * .12); this.hintT -= raw; this.shake = Math.max(0, this.shake - raw * 2.2); this.kick = Math.max(0, this.kick - raw * 3.2); this.glitch = Math.max(0, this.glitch - raw * .7); this.flash = Math.max(0, this.flash - raw * 6);
    if (this.nextCard) { this.nextCard.delay -= raw; if (this.nextCard.delay <= 0) { this.card = this.nextCard; this.cardT = 0; this.nextCard = null; } } if (this.card) { this.cardT += raw; if (this.cardT > this.card.dur) this.card = null; }
    if (this.down > 0) { this.down -= raw; this.dead = Math.min(1, this.dead + raw * 5); this.glitch = Math.max(this.glitch, .5 * (1 - this.dead)); } else this.dead = Math.max(0, this.dead - raw * 3);
    if (this.gate > 0) { this.gate += raw * 2.1; if (this.gate >= 1) this.gate = 0; }
    if (this.pend && this.rt >= this.pend.at) { const r = this.pend; this.pend = null; this.startReplay(r); }
    // queue of wishes: the most important one that is due
    let q = null; for (let i = this.queue.length - 1; i >= 0; i--) { const w = this.queue[i]; if (this.rt < w.at) continue; this.queue.splice(i, 1); if (!q || w.pri > q.pri) q = w; }
    if (this.mode === 'live') {
      const s = this.shot; if (!s) this.pick(q?.id); else if (q && (q.pri >= 3 || this.sinceCut > .9 / q.pri + .35)) { const sameOk = q.id !== s.id || q.pri >= 4; if (sameOk) this.pick(q.id); }
      else if (s.t > s.dur || (s.id === 'missile' && s.m?.dead && s.t > .6)) this.pick();
    }
    const s = this.shot; if (s) { s.t += raw; out.up = null; out.roll = 0; s.def.at(c, s, s.t, clamp(s.t / s.dur, 0, 1), out); this.fit(out);
      const k = this.snap ? 1 : 1 - Math.exp(-s.def.stiff * raw), kl = this.snap ? 1 : 1 - Math.exp(-(s.def.stiff + 3) * raw); this.p.lerp(out.p, k); this.l.lerp(out.l, kl); for (const [h, r] of [[c.BH, 1.1 * c.S], [c.EH, c.hasE ? .95 : 0]]) { const d = this.p.distanceTo(h); if (d < r) { if (d < .05) this.p.copy(out.p); else this.p.sub(h).multiplyScalar(r / d).add(h); } } this.fov = this.snap ? out.fov : lerp(this.fov, out.fov, k); this.roll = this.snap ? out.roll : lerp(this.roll, out.roll, k); this.snap = false;
      const cam = this.cam, sh = this.shake * this.shake * .22, t = this.rt * 24; cam.up.copy(out.up || THREE.Object3D.DEFAULT_UP); cam.position.copy(this.p); cam.position.x += nz(t, 1) * sh + nz(this.rt * .6, 4) * .012; cam.position.y += nz(t, 2) * sh + nz(this.rt * .7, 5) * .01; cam.position.z += nz(t, 3) * sh; cam.lookAt(this.l); if (this.roll) cam.rotateZ(this.roll + nz(t, 7) * sh * .15); cam.fov = this.fov; const dn = Math.min(this.p.distanceTo(c.B) - 1.3 * c.S, this.p.distanceTo(c.BH) - .75 * c.S, c.hasE ? Math.min(this.p.distanceTo(c.E) - .9, this.p.distanceTo(c.EH) - .5) : 99); const ha = this.fov * .00873 + Math.abs(this.roll) * .8, pit = Math.asin(clamp((this.l.y - this.p.y) / Math.max(this.p.distanceTo(this.l), .1), -1, 1)), dnA = ha - pit, upA = ha + pit, fl = dnA > .02 ? this.p.y / Math.sin(Math.min(dnA, 1.57)) * Math.cos(this.fov * .00873) : 99, cl = upA > .02 ? (8.4 - this.p.y) / Math.sin(Math.min(upA, 1.57)) * Math.cos(this.fov * .00873) : 99; cam.near = clamp(Math.min(dn * .72, fl * .82, cl * .82), .1, 9); if (s.id === 'top') cam.near = 1; cam.updateProjectionMatrix(); }
    this.avg = lerp(this.avg ?? raw, Math.min(raw, .06), .02); if (!navigator.webdriver) this.rate = this.avg < .0215 ? FPS : this.avg < .028 ? 12 : 8; this.fps = this.mode === 'live' ? this.rate ?? FPS : PLAY; this.acc += raw; this.pics++; const step = 1 / this.fps; if (this.acc < step || this.pics < this.every()) return; this.pics = 0; this.acc = Math.min(this.acc - step, step); if (!this.enabled || !this.seen()) return; this.now = true;
  }
  /** will the live picture be drawn at the end of this frame? Then a tile's face waits for the next one. */
  due(raw) { return this.enabled && this.ready && this.acc + raw >= 1 / this.fps && this.pics + 1 >= this.every(); }
  /** a slow computer doesn't draw the scene twice in every picture: at most in every 4th (a replay only plays what was filmed, that costs nothing) */
  every() { return this.mode === 'live' ? 4 : 1; }
  /** after the main picture: the scene's matrices and the sun's shadow are fresh, nothing has to be worked out twice */
  overlay() { if (!this.now) return; this.now = false; this.draw(); }
  seen() { if (this.pip || !this.screens.length) return true; const cam = this.G.camera; if (!cam) return true; _m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _f.setFromProjectionMatrix(_m); for (const m of this.screens) { if (!m.visible || !m.geometry) continue; if (_f.intersectsObject(m)) return true; } if ((this.n++ & 1) === 0) return false; return this.n % 4 === 1; } // off screen: a few fps, so a replay always has footage
  // small loose parts nobody can make out at 640x360 stay out of the live picture (the characters always keep all of theirs)
  diet() { const G = this.G, L = this.skip || (this.skip = []); L.length = 0; const boss = G.boss?.root || G.boss?.body?.root || G.boss?.view?.root, emp = G.emp?.root; const walk = o => { if (!o.visible || o === boss || o === emp || o.userData.live === true) return; if (o.userData.live === false) { L.push(o); return; } if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !o.children.length && o.geometry) { const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const m = o.matrixWorld.elements, sc = Math.sqrt(Math.max(m[0] * m[0] + m[1] * m[1] + m[2] * m[2], m[4] * m[4] + m[5] * m[5] + m[6] * m[6])); if (g.boundingSphere.radius * sc < .13) L.push(o); } for (const k of o.children) walk(k); }; walk(G.scene); this.dietAt = this.rt + 1.5; this.stats.skip = L.length; }
  mark(i) { const c = this.c, T = this.track, put = (p, y, h, k) => { _v.copy(p).setY(p.y + y).project(this.cam); const ok = _v.z < 1; T[k] = _v.x; T[k + 1] = _v.y; const y0 = _v.y; _v.copy(p).setY(p.y + y + h).project(this.cam); T[k + 2] = ok ? Math.abs(_v.y - y0) : 0; }; put(c.B, 1.7 * c.S, 1.6 * c.S, i * 6); put(c.E, .95, 1.05, i * 6 + 3); }
  pass(mat, target) { const r = this.G.renderer; this.quad.material = mat; r.setRenderTarget(target); r.render(this.qs, this.qc); }
  draw() {
    const G = this.G, r = G.renderer, t0 = performance.now(), prev = r.getRenderTarget(), au = r.shadowMap.autoUpdate, ac = r.autoClear, tm = r.toneMapping, xr = r.xr.enabled; const c = this.c, s = this.shot;
    r.shadowMap.autoUpdate = false; r.autoClear = true; r.toneMapping = THREE.NoToneMapping; r.xr.enabled = false;
    try {
      let a, b, f = 0;
      if ((this.mode === 'live' && !(this.guest && G.parking?.live)) || (this.gate > 0 && this.gate < .42 && this.rep)) {
        G.bus.emit('livecamBefore', this.cam); if (!(this.rt < this.dietAt)) this.diet(); const sk = this.skip, c0 = r.info.render.calls, t1 = r.info.render.triangles; for (const o of sk) o.visible = false; r.setRenderTarget(this.rtScene); const mw = G.scene.matrixWorldAutoUpdate; G.scene.matrixWorldAutoUpdate = mw && !!(G.gfx?.frozen || G.paused); try { r.render(G.scene, this.cam); } finally { G.scene.matrixWorldAutoUpdate = mw; for (const o of sk) o.visible = true; } this.stats.calls = r.info.render.calls - c0; this.stats.tris = r.info.render.triangles - t1; G.bus.emit('livecamAfter', this.cam);
        const u = this.mGrade.uniforms; const foc = s?.def.dof ? s.def.dof : 0; u.dof.value = foc; u.near.value = this.cam.near; u.far.value = this.cam.far; u.focus.value = _v.copy(this.l).applyMatrix4(this.cam.matrixWorldInverse).z * -1; const gr = G.post?.grade; u.expo.value = gr ? (gr.exposure ?? 1) * (gr.feedExposure ?? 1) : (r.toneMappingExposure || 1); this.head = (this.head + 1) % RING; this.pass(this.mGrade, this.ring[this.head]); this.stamps[this.head] = this.rt; this.mark(this.head); a = b = this.ring[this.head];
      }
      if (this.mode === 'replay' && this.rep && !(this.gate > 0 && this.gate < .42)) {
        const R = this.rep; R.age = (R.age || 0) + 1 / this.fps; R.t += (1 / this.fps) * R.rate; let i = 0; while (i < R.n && this.stamps[(R.a + i + 1) % RING] <= R.t) i++; R.cur = (R.a + i) % RING; const ia = R.cur, ib = (R.a + Math.min(i + 1, R.n)) % RING; a = this.ring[ia]; b = this.ring[ib]; const ta = this.stamps[ia], tb = this.stamps[ib]; f = tb > ta ? clamp((R.t - ta) / (tb - ta), 0, 1) : 0;
        if (R.t >= R.tb) { R.hold -= 1 / this.fps; if (R.hold <= 0) this.endReplay(false); }
      }
      const guest = this.mode === 'live' && !this.card && G.parking?.live && G.parking.texture ? G.parking : null; if (guest) { a = b = { texture: guest.texture }; f = 0; if (!this.guest) { this.label = 'Parking · Cam 7'; this.glitch = .35; } } else if (this.guest && this.shot) this.label = this.shot.def.cam; this.guest = guest; if (this.mode === 'reel' && !(this.gate > 0 && this.gate < .42)) { const R = this.reel[this.reelI % this.reel.length]; this.reelT += 1 / this.fps; const x = Math.min(this.reelT / 2.1, 1) * 9; a = R.F[Math.floor(x)]; b = R.F[Math.min(9, Math.floor(x) + 1)]; f = x % 1; if (this.reelT > 3) { this.reelT = 0; this.reelI++; this.kick = .5; } }
      if (!a) a = b = this.ring[this.head];
      const need = this.mode !== 'live' || this.card || (s && !this.guest && (s.def.cctv || s.def.phone || s.def.hud)); if (need || this.ovOn !== false) { drawOverlay(this, G); this.otex.needsUpdate = true; } this.ovOn = !!need;
      const m = this.mMix.uniforms, live = this.mode !== 'replay'; m.a.value = a.texture; m.b.value = b.texture; m.f.value = f; m.gate.value = this.gate; m.time.value = this.rt % 100; m.glitch.value = this.glitch; m.dead.value = this.dead; m.kick.value = live ? this.kick : 0; m.flash.value = this.flash; m.cctv.value = live && s?.def.cctv && !this.guest ? 1 : 0; m.phone.value = live && s?.def.phone && !this.guest ? 1 : 0; m.pal.value = this.retro ? 1 : 0; m.sat.value = live ? 1.08 : .92; m.vig.value = live ? .8 : 1.5;
      this.oi ^= 1; this.pass(this.mMix, this.outs[this.oi]); this.texture = this.outs[this.oi].texture; if (this.material.map !== this.texture) this.material.map = this.texture; if (G.gfx?.live) G.gfx.live.show = this.texture;
      this.onFrame?.(this.texture); this.stats.frames++;
    } finally { r.setRenderTarget(prev); r.shadowMap.autoUpdate = au; r.autoClear = ac; r.toneMapping = tm; r.xr.enabled = xr; }
    this.stats.ms = lerp(this.stats.ms, performance.now() - t0, .1);
  }
}
const _m = new THREE.Matrix4(), _f = new THREE.Frustum();

export default {
  id: 'livecam', order: 60,
  init(G) { if (G.headless) return; G.livecam = new LiveCam(G); },
  update(G, dt, raw) { G.livecam?.update(dt, raw); },
  overlay(G) { G.livecam?.overlay(); },
};
export { LiveCam, SHOTS };
