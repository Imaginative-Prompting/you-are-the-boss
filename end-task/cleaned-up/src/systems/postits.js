// STICKY NOTES (s8). In a soulslike the players leave each other messages on the floor. These are about YOU.
// Whoever you fire drops one last note about the attack that got them. The next one walks over, crouches, reads it - and knows your timing.
//   chair over it            = shredded. Nobody learns anything.
//   one of your attacks on it = AutoCorrect: the note now says the wrong thing, with a red squiggle, and the reader BELIEVES it.
//   hit somebody who reads    = they were reading.
// Up to 4 notes stay on the floor for the next run: the company's memory of you.
// G.postits = { list, drop(x,z,data), clear() }  ·  bus: noteDrop{note} noteRead{note,emp,lie} noteShred{note} noteLie{note} noteTrap{note,emp}
import * as THREE from 'three';
import { contains } from '../core/combat.js';

const MAX = 6, KEEP = 4, W = 1.5, TS = 512, clamp = (x, a, b) => x < a ? a : x > b ? b : x, hyp = Math.hypot;
// [true, autocorrected]: '*' marks the word that gets the red squiggle. {N} = the attack
const TPL = [
  [['BEWARE OF', '{N}'], ['BE *FAIR* TO', '{N}']],
  [['{N}:', 'WAIT. THEN ROLL.'], ['{N}:', '*PANIC*, THEN ROLL.']],
  [['{N}:', "DON'T ROLL EARLY"], ['{N}:', '*DO* ROLL EARLY']],
  [['ROLL THROUGH', '{N}'], ['*SCROLL* THROUGH', '{N}']],
  [['{N}', 'IS ALWAYS LATE'], ['{N}', 'IS ALWAYS *LUNCH*']],
  [['STAY AWAY FROM', '{N}'], ['*SAY YAY* TO', '{N}']],
  [['COUNT TO ONE.', '{N}'], ['COUNT TO *TEN*.', '{N}']],
];
const READ = ['Hm. Useful.', 'Thanks, {W}.', 'Noted.', '{W} wrote this? Good handwriting.', 'So THAT is the timing.', 'Finally. Documentation.', 'First documentation I ever found here.', 'Best onboarding I ever had.'];
const LIED = ['The note said NOW!', 'Who WROTE that?!', '{W}, what does this even mean?', 'I followed the documentation!', 'That is not what it said!', 'AutoCorrect. Of course.'];
const TRAP = ['I was READING!', 'Let me finish the sentence!', 'One second, I\'m on page o–'];
const SPOT = ['A red squiggle. Nice try.', 'That is AutoCorrect. I have been here since before AutoCorrect.', 'Nobody in this building writes "yay".'];
const pick = a => a[Math.random() * a.length | 0];
const first = s => String(s || 'Somebody').replace(/["“].*?["”]\s*/, '').split(' ')[0];

let G, group, pool = [], list = [], geo, ballGeo, shaft, motes, moteN = 72, plan = null, fontReady = false, trust = {}, warm = 6;

function wrapFit(c, s, max, size) { let f = size; do { c.font = `${f}px "Permanent Marker", "Comic Sans MS", cursive`; f -= 3; } while (c.measureText(s.replace(/\*/g, '')).width > max && f > 24); return f + 3; }
// ink on paper. mix 0 = the true note, 1 = the autocorrected one, between = letters scrambling
function paint(p, n, mix = n.lie ? 1 : 0) {
  const c = p.ctx, e = p.ectx, rows = (mix > .5 ? TPL[n.tpl][1] : TPL[n.tpl][0]).map(s => s.replace('{N}', n.name));
  const g = c.createLinearGradient(0, 0, 0, TS); g.addColorStop(0, '#f2cf3a'); g.addColorStop(.16, '#ffe566'); g.addColorStop(1, '#ffdc4a'); c.fillStyle = g; c.fillRect(0, 0, TS, TS);
  c.fillStyle = 'rgba(150,95,0,.08)'; for (let i = 0; i < 90; i++) c.fillRect(Math.random() * TS, Math.random() * TS, 1 + Math.random() * 40, 1);
  e.fillStyle = '#000'; e.fillRect(0, 0, TS, TS);
  c.textBaseline = e.textBaseline = 'middle'; let y = 158; const gl = '#@%&?!ABKWZ$';
  for (const row of rows) {
    const f = wrapFit(c, row, TS - 64, 104); e.font = c.font; const parts = row.split(/(\*[^*]+\*)/).filter(Boolean), w = c.measureText(row.replace(/\*/g, '')).width; let x = (TS - w) / 2;
    for (let s of parts) {
      const bad = s[0] === '*'; s = s.replace(/\*/g, ''); const ww = c.measureText(s).width;
      if (mix > 0 && mix < 1) s = [...s].map(ch => ch !== ' ' && Math.random() < .5 ? gl[Math.random() * gl.length | 0] : ch).join('');
      c.fillStyle = bad ? '#7a1208' : '#20160a'; c.fillText(s, x, y); e.fillStyle = bad ? '#ff3a1c' : '#ff9a2e'; e.fillText(s, x, y);
      if (bad) for (const q of [c, e]) { q.strokeStyle = q === c ? '#e2210c' : '#ff2a12'; q.lineWidth = 7; q.lineJoin = 'round'; q.beginPath(); for (let k = 0; k * 9 <= ww; k++) q.lineTo(x + k * 9, y + f * .52 + (k % 2 ? 9 : 0)); q.stroke(); }
      x += ww;
    }
    y += 128;
  }
  c.font = '30px "Permanent Marker", cursive'; c.fillStyle = '#5a4310'; const sig = `– ${n.by}${n.job ? ', ' + n.job : ''}`; c.fillText(sig.length > 27 ? sig.slice(0, 26) + '…' : sig, 40, TS - 58);
  p.tex.needsUpdate = true; p.etex.needsUpdate = true;
}

function makePool() {
  geo = new THREE.PlaneGeometry(W, W, 10, 10); const a = geo.attributes.position;   // a sheet that curls up at the free end
  for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), k = clamp((-y / W + .5), 0, 1); a.setZ(i, .02 + Math.pow(k, 3) * .2 + Math.pow(Math.max(0, x / W + .5) * k, 5) * .16); }
  geo.rotateX(-Math.PI / 2); geo.computeVertexNormals();
  ballGeo = new THREE.IcosahedronGeometry(.24, 2); const b = ballGeo.attributes.position, h = {}; for (let i = 0; i < b.count; i++) { const k = b.getX(i).toFixed(2) + b.getY(i).toFixed(2) + b.getZ(i).toFixed(2), r = h[k] ??= .72 + Math.random() * .5; b.setXYZ(i, b.getX(i) * r, b.getY(i) * r, b.getZ(i) * r); } ballGeo.computeVertexNormals();
  const cv = () => { const c = document.createElement('canvas'); c.width = c.height = TS; return c; };
  for (let i = 0; i < MAX; i++) {
    const c = cv(), e = cv(), tex = new THREE.CanvasTexture(c), etex = new THREE.CanvasTexture(e); tex.colorSpace = etex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = etex.anisotropy = 8;
    const mat = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: etex, emissive: 0xffffff, emissiveIntensity: 1.6, roughness: .9, side: THREE.DoubleSide });
    const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.visible = false; group.add(m);
    // what is being read rises off the paper, so you can read it too
    const hm = new THREE.MeshBasicMaterial({ map: etex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, color: 0xffffff, fog: false });
    const holo = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.1), hm); holo.visible = false; holo.renderOrder = 8; group.add(holo);
    pool.push({ m, mat, tex, etex, ctx: c.getContext('2d'), ectx: e.getContext('2d'), holo, hm, used: null });
  }
  const sg = new THREE.CylinderGeometry(.5, .72, 1, 20, 1, true); sg.translate(0, .5, 0);
  shaft = new THREE.InstancedMesh(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 u;varying float h;void main(){u=uv;h=instanceMatrix[1][1];gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 u;varying float h;uniform float t;void main(){float s=.55+.45*sin(u.x*37.7+t*1.3);float a=pow(1.-u.y,2.4)*(.16+.12*s)*step(.01,h);gl_FragColor=vec4(vec3(1.,.55,.16)*a*1.5,a);}' }), MAX);
  shaft.frustumCulled = false; group.add(shaft);
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(moteN * 3).fill(-50), 3));
  motes = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xffa63d, size: .055, transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false })); motes.frustumCulled = false; group.add(motes);
}

const nameOf = a => String((a && a.name) || a && a.id || 'THE CHAIR').replace(/[_-]+/g, ' ').toUpperCase().slice(0, 18);
function add(d, fresh) {
  let p = pool.find(q => !q.used); if (!p) { const o = list.find(n => n.state === 'lie' ) || list[0]; if (!o) return null; kill(o); p = pool.find(q => !q.used); if (!p) return null; }
  const hx = (G.arena?.hx || 17) - 1.6, hz = (G.arena?.hz || 13) - 1.6;
  const n = { id: Math.random(), x: clamp(d.x, -hx, hx), z: clamp(d.z, -hz, hz), y: fresh ? 1.5 : 0, rot: d.rot ?? (G.boss ? Math.atan2(G.boss.pos.x - d.x, G.boss.pos.z - d.z) : 0) + (Math.random() - .5) * .5, atk: d.atk, name: d.name || 'THE CHAIR', by: d.by || 'Somebody', job: d.job || '', tpl: d.tpl ?? (Math.random() * TPL.length | 0), times: d.times || null, open: d.open, reach: d.reach || 0, lie: !!d.lie, state: fresh ? 'fall' : 'lie', t: 0, read: 0, born: G.rt, p };
  p.used = n; p.m.geometry = geo; p.m.visible = true; p.m.scale.setScalar(1); paint(p, n); list.push(n); return n;
}
function kill(n) { const i = list.indexOf(n); if (i >= 0) list.splice(i, 1); if (n.p) { n.p.used = null; n.p.m.visible = false; n.p.holo.visible = false; } }
const save = () => { if (!G.save || G.practice) return; G.save.notes = list.filter(n => n.state !== 'ball' && n.times).slice(-KEEP).map(n => ({ x: +n.x.toFixed(1), z: +n.z.toFixed(1), rot: n.rot, atk: n.atk, name: n.name, by: n.by, job: n.job, tpl: n.tpl, times: n.times, open: n.open, reach: n.reach, lie: n.lie })); };

function autocorrect(n) {
  if (n.lie || n.state !== 'lie' && n.state !== 'fall') return; n.lie = true; n.state = 'scramble'; n.t = 0;
  G.sfx?.('ui_error', { pos: { x: n.x, y: .2, z: n.z }, vol: .7 }); G.fx?.spawn?.('sparks', { x: n.x, y: .15, z: n.z }, { color: 0xff3a1c, n: 14, scale: .7 });
  G.bus.emit('noteLie', { note: n }); tell('lie', 'AutoCorrect fixed the note.', 'Whoever reads it now gets it wrong.'); save();
}
function shred(n) {
  if (n.state === 'ball') return; n.state = 'ball'; n.t = 0; const b = G.boss, v = b?.vel || { x: 0, z: 0 }; n.vx = v.x * 1.3 + (Math.random() - .5) * 2; n.vz = v.z * 1.3 + (Math.random() - .5) * 2; n.vy = 3.6; n.y = .3; n.p.m.geometry = ballGeo; n.p.mat.emissiveIntensity = .25;
  G.sfx?.('break_paper', { pos: { x: n.x, y: .2, z: n.z }, vol: .8 }); G.fx?.spawn?.('paper', { x: n.x, y: .3, z: n.z }, { n: 12, color: 0xffe566, scale: .6 });
  G.bus.emit('noteShred', { note: n }); tell('shred', 'Note shredded.', 'Nobody learns from it.'); if (plan?.n === n) letGo(); save();
}
// each of these is explained once, the first time it happens to you
function tell(k, title, text) { const f = (G.save.flags ||= {}), key = 'note_' + k; if (f[key]) return; f[key] = 1; try { (G.hud?.toast || (() => { }))({ title, text }); } catch { } }

const timeOf = (id, e) => { for (const M of [e?.mem, G.memory?.shared || G.memory]) { const x = M?.expect?.(id); if (x && x.n && x.t > .1) return x.t; } return 0; };

// ---- somebody reads -------------------------------------------------------------------------------------------------
function choosePlan(e) {
  plan = null; if (!e || !list.length || e.noNotes || e.human || e.def?.guest || e.def?.secret) return; const s = e.skill || {}, will = .3 + .55 * (s.learn ?? .4) + (s.dodge > .6 ? .15 : 0) - (s.aggression > .75 ? .25 : 0);
  if (Math.random() > will && G.save.flags?.note_seen) return;
  const c = list.filter(n => n.state !== 'ball' && n.atk).sort((a, b) => hyp(a.x - e.pos.x, a.z - e.pos.z) - hyp(b.x - e.pos.x, b.z - e.pos.z)); if (!c[0]) return;
  plan = { n: c[0], e, at: G.t + .5 + Math.random() * 1.4, phase: 'wait', tries: 0, t: 0, react: (s.react || .28) + .06 };
}
const danger = e => { const b = G.boss; for (const th of G.threats || []) if (!th.done && !th.dead && contains(th, e.pos.x, e.pos.z, 1.4)) return true; return !!b?.atk && hyp(b.pos.x - e.pos.x, b.pos.z - e.pos.z) < 5.5; };
function letGo() { const P = plan; if (!P) return; if (P.own) { P.e.human = false; P.own = false; } if (P.n?.p) P.n.p.holo.visible = false; plan = null; }
function stepPlan(dt) {
  const P = plan, e = P.e, n = P.n; if (G.emp !== e || e.dead || n.state === 'ball' || !list.includes(n)) return letGo();
  if (P.phase === 'wait') { if (G.t < P.at) return; const near = hyp(G.boss.pos.x - n.x, G.boss.pos.z - n.z); if (e.human) return letGo(); if (e.state !== 'free' || danger(e) || near < 2.6 || e.hp < e.maxHp * .4) { P.at = G.t + .5; if (++P.tries > 16) letGo(); return; } e.human = true; P.own = true; P.phase = 'go'; P.t = 0; P.scare = 0; }
  P.t += dt; if (e.state !== 'free' && e.state !== 'block') { // hit, grabbed or rolled away: that was the end of reading
    e.human = false; P.own = false; P.phase = 'wait'; P.at = G.t + 2.5; P.n.p.holo.visible = false; if (++P.tries > 3) letGo(); return; }
  if (danger(e)) { P.scare += dt; if (P.scare > P.react) { e.human = false; P.own = false; n.p.holo.visible = false; P.phase = 'wait'; P.at = G.t + 1.6; if (++P.tries > 3) letGo(); return; } } else P.scare = 0;
  const pad = e.pad, dx = n.x - e.pos.x, dz = n.z - e.pos.z, d = hyp(dx, dz) || 1; pad.block = false; pad.sprint = false;
  if (P.phase === 'go') { if (P.t > 3.5) { letGo(); return; } if (d > .75) { pad.mx = dx / d; pad.mz = dz / d; return; } P.phase = 'read'; P.t = 0; pad.mx = pad.mz = 0; try { e.play?.('bow', 1.5); } catch { } G.bus.emit('noteReading', { note: n, emp: e }); G.save.flags && (G.save.flags.note_seen = 1); tell('read', 'They leave notes about you.', 'Roll over a note: shredded. Hit it with an attack: AutoCorrect turns it into a lie.'); }
  pad.mx = pad.mz = 0; const need = 1.25; n.read = clamp(P.t / need, 0, 1); if (P.t < need) return;
  // the old hands have seen AutoCorrect before
  if (n.lie && (e.skill?.dodge ?? 0) > .8 && Math.random() < .4) { G.say?.(e.id, pick(SPOT), { emp: e }); G.bus.emit('noteSpotted', { note: n, emp: e }); n.read = 0; letGo(); return; }
  // now they know. Or think they do.
  const m = e.mem, T = n.times?.[0]?.mean || timeOf(n.atk, null); if (m?.see && n.atk && T) { if (n.lie) delete m.book[n.atk]; for (let k = 0; k < 5; k++) m.see(n.atk, T * (n.lie ? .58 : 1), { weight: .85 }); if (n.open && !n.lie) m.seeOpening?.(n.atk, n.open, 2); }
  trust[n.atk] = { lie: n.lie, by: n.by, t: G.t }; G.bus.emit('noteRead', { note: n, emp: e, lie: n.lie });
  G.say?.(e.id, pick(READ).replace('{W}', first(n.by)), { emp: e }); n.read = 0; n.rated = (n.rated || 0) + 1; n.p.holo.visible = false; letGo(); choose2(e);
}
function choose2(e) { if (Math.random() < .3 && list.length > 1) { const P0 = plan; choosePlan(e); if (plan) plan.at = G.t + 7 + Math.random() * 6; else plan = P0; } }

const M4 = new THREE.Matrix4(), Q0 = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3();
export default {
  id: 'postits', order: 63,
  init(g) {
    G = g; group = new THREE.Group(); group.name = 'postits'; G.scene.add(group); makePool();
    G.postits = { list, drop: (x, z, d) => add({ x, z, ...d }, true), clear() { for (const n of [...list]) kill(n); }, send: e => choosePlan(e || G.emp), get plan() { return plan; } };
    try { const f = new FontFace('Permanent Marker', `url(${new URL('../../lib/fonts/marker/permanent-marker-latin-400-normal.woff2', import.meta.url)})`); f.load().then(ff => { document.fonts.add(ff); fontReady = true; for (const n of list) paint(n.p, n); }, () => { }); } catch { }
    const on = (k, fn) => G.bus.on(k, d => { try { fn(d || {}); } catch (e) { console.warn('postits ' + k, e); } });
    on('run', () => { letGo(); G.postits.clear(); trust = {}; if (!G.practice) for (const d of (G.save.notes || []).slice(-KEEP)) add(d, false); });
    on('empDead', d => { // the last thing they do for the company: documentation
      const e = d.emp; if (!e) return; letGo(); const a = d.atk && (d.atk.id ? d.atk : G.attackById?.(d.atk)) || null; if (!a) return;
      const old = list.find(n => n.atk === a.id && n.state !== 'ball' && !n.lie); if (old && list.length > 3) kill(old);
      const T = timeOf(a.id, e), times = T ? [{ mean: +T.toFixed(3) }] : null, page = e.mem?.book?.[a.id];
      const n = add({ x: e.pos.x, z: e.pos.z, atk: a.id, name: nameOf(a), by: e.name, job: e.def?.short || String(e.def?.title || '').split(/[,(–-]/)[0].trim(), times, open: page?.openN ? +page.open.toFixed(2) : 0 }, true); if (n) { G.bus.emit('noteDrop', { note: n }); save(); }
    });
    on('fight', d => { trust = {}; letGo(); choosePlan(d.emp || G.emp); });
    on('state', d => { if (d.to !== 'fight') letGo(); });
    on('impact', d => { if (G.state !== 'fight') return; for (const n of list) if (n.state === 'lie' && !n.lie && hyp(d.x - n.x, d.z - n.z) < 1.8 /* aimed at it: a wide blow passing over does not count */) autocorrect(n); });
    on('hit', d => {
      const id = d.atk && (d.atk.id || d.atk), T = trust[id];
      if (plan?.own && d.emp === plan.e) { G.bus.emit('noteTrap', { note: plan.n, emp: d.emp }); G.say?.(d.emp.id, pick(TRAP), { emp: d.emp }); G.hud?.float?.('CAUGHT READING', { pos: d.emp.pos, cls: 'reason' }); letGo(); }
      else if (T?.lie && !T.told) { T.told = true; G.say?.(d.emp.id, pick(LIED).replace('{W}', first(T.by)), { emp: d.emp }); G.bus.emit('noteFooled', { atk: id, emp: d.emp }); const q = d.emp.mem?.book?.[id]; if (q) { q.n = .6; q.tapN = .4; } }
    });
  },
  update(_, dt, raw) {
    if (!group) return; if (warm > 0) { const p = pool[0]; if (!p.used) { const on = --warm > 0; for (const o of [p.m, p.holo]) { o.visible = on; o.frustumCulled = !on; o.position.y = on ? -40 : 0; } } else warm = 0; } const b = G.boss, cam = G.camera, t = G.rt; if (plan && G.state === 'fight' && dt > 0) stepPlan(dt);
    const bs = b ? hyp(b.vel.x, b.vel.z) : 0, pa = motes.geometry.attributes.position; let i = 0; shaft.material.uniforms.t.value = t;
    for (const n of [...list]) {
      n.t += raw; const { m, mat, holo, hm } = n.p; let glow = 1.1 + .5 * Math.sin(t * 2.2 + n.x * 3);
      if (n.state === 'fall') { // drifts down like paper does: side to side, then flat
        n.y = Math.max(0, 1.5 - n.t * .8 - n.t * n.t * .12); const k = clamp(n.y / 1.5, 0, 1); m.position.set(n.x + Math.sin(n.t * 4.2) * .5 * k, n.y + .01, n.z + Math.cos(n.t * 2.7) * .25 * k); m.rotation.set(Math.sin(n.t * 4.2 + 1) * .7 * k, n.rot + k * 2.4, Math.cos(n.t * 4.2) * .6 * k); if (n.y <= 0) { n.state = 'lie'; n.t = 0; G.sfx?.('page', { pos: m.position, vol: .4 }); } }
      else if (n.state === 'ball') { n.vy -= 14 * raw; n.x += n.vx * raw; n.z += n.vz * raw; n.y += n.vy * raw; if (n.y < .2 && n.vy < 0) { n.y = .2; n.vy *= -.42; n.vx *= .7; n.vz *= .7; } m.position.set(n.x, n.y, n.z); m.rotation.x += n.vz * raw * 4; m.rotation.z -= n.vx * raw * 4; m.scale.setScalar(clamp(3 - n.t, 0, 1)); if (n.t > 3) { kill(n); continue; } }
      else { m.position.set(n.x, .012, n.z); m.rotation.set(0, n.rot, 0);
        if (n.state === 'scramble') { glow = 3.4; n.step = (n.step || 0) + 1; if (n.step % 4 === 0) paint(n.p, n, n.t > .55 ? 1 : .2 + n.t); m.rotation.y += Math.sin(n.t * 70) * .05; if (n.t > .6) { n.state = 'lie'; paint(n.p, n, 1); } }
        if (b && G.state === 'fight' && bs > .5 && hyp(b.pos.x - n.x, b.pos.z - n.z) < (b.radius || 1) * .75 + .45) shred(n); }
      if (n.state !== 'ball') { mat.emissiveIntensity = glow + n.read * 2; const reading = plan?.n === n && plan.phase === 'read'; holo.visible = reading; if (reading) { const k = n.read; holo.position.set(n.x, 1.7 + k * .9, n.z); holo.quaternion.copy(cam.quaternion); hm.opacity = Math.min(1, k * 5) * 1.0; } }
      const sh = n.state === 'ball' ? 0 : 1 + .9 * n.read; M4.compose(V.set(n.x, .02, n.z), Q0, S.set(1, Math.max(.0001, sh * 1.5), 1)); shaft.setMatrixAt(i++, M4);
    }
    for (; i < MAX; i++) { M4.makeScale(0, 0, 0); shaft.setMatrixAt(i, M4); } shaft.instanceMatrix.needsUpdate = true;
    for (let k = 0; k < moteN; k++) { const n = list[k % MAX]; if (!n || n.state === 'ball') { pa.setXYZ(k, 0, -50, 0); continue; } const s = k * 7.13, u = (t * (.16 + (k % 5) * .03) + s) % 1, a = s * 2.4 + t * .5; pa.setXYZ(k, n.x + Math.cos(a) * (.25 + (k % 7) * .08), u * 2.1, n.z + Math.sin(a) * (.25 + (k % 7) * .08)); } pa.needsUpdate = true;
  },
};
