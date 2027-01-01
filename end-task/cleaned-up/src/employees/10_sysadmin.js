// GAG: the only one who knows the passwords. Nineteen years, not one thank-you. She never panics: she restores from backup. Her beam is called REPLY ALL. She ends your favourite attack like a task: END TASK.
// 10 · CORA DUMP, Systems Administrator, 19 years (owner s63). The MAGE BUILD player: keeps seven metres away, soul-mass over her head, turrets, one huge beam on every big opening.
//  1 PACKETS      three homing envelopes                                2 PACKET STORM  five envelopes hover over her and go off when you come close or when you've just missed
//  3 HOTSPOT      a router on the floor that shoots (any blow breaks it) 4 REPLY ALL     the beam: she's rooted, turns slowly, hit her or get out of the line
//  5 TRIP HAZARD  a cable across the floor: roll over it and the chair stops dead (blows cut it)
//  6 BACKUP       the box with the tape reels. Once per box she restores to it: health AND place. So: smash the box, or wait for her there.
//  7 END TASK     opens the task list and kills the attack you use most for a while. Hit her before the bar is full and it's cancelled.
// How she loses: glass cannon, rooted while she casts, rolls TOWARDS her backup when you're close, and after every restore she's so angry that she always answers with REPLY ALL.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const HEADLESS = typeof document === 'undefined';
const TAU = Math.PI * 2;
const cl = (x, a, b) => x < a ? a : x > b ? b : x;
const lerp = (a, b, k) => a + (b - a) * k;
const wrap = a => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
const CYAN = 0x35e6ff, GREEN = 0x4dff88, AMBER = 0xffb02e, RED = 0xff3b3b, BEIGE = 0xcfc6ae;

const lines = {
  enter: ["I've read all your e-mails. All of them.", 'Nineteen years. Not one thank you. Not one outage.', 'You fired me. I still have your password.'],
  hit: ["That's going in the log.", 'Known issue.', 'Ow. Works on my machine.'],
  dodge: ['Request timed out.', 'Packet lost.', 'Access denied.'],
  heal: ['Restoring from backup.', 'Rolling back. Nice try.', 'This is why we have backups.'],
  taunt: ["It's not the network. It's you.", 'Have you tried turning it off and on again?', 'Reply all.', 'End task.', 'Mind the cable.', "Saving. Don't touch that box."],
  broken: ['That was the only copy!'],
  land: ['Permission granted.', 'Ticket closed.'],
  exhausted: ['Low bandwidth.'],
  lowhp: ['Disk almost full.'],
  phase2: ['Oh good. I speak fluent error message.'],
  die: ['Nobody else knows how any of this works.', 'The root password is... is...'],
  win: ['Hi all. Everyone changes their password. Now.', 'Effective immediately, the printer is somebody else\'s problem.'],
};

// ------------------------------------------------------------------ materials and textures (made once)
let C = null;
function tex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  return t;
}
function kit() {
  if (C) return C; C = {};
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .5, metalness: .1, ...o });
  C.steel = std(0x39414c, { metalness: .9, roughness: .32 });
  C.beige = std(BEIGE, { roughness: .6 });
  C.beige2 = std(0xa79d84, { roughness: .7 });
  C.black = std(0x14171c, { roughness: .38, metalness: .4 });
  C.cable = std(0x1fb7ff, { roughness: .35, emissive: 0x0f7ab8, emissiveIntensity: 1.1 });
  C.hazard = std(0xffc21a, { roughness: .5 });
  C.gold = std(0xe8c15a, { metalness: 1, roughness: .25 });
  const led = c => new THREE.MeshStandardMaterial({ color: 0x050607, emissive: c, emissiveIntensity: 3.2, roughness: .4 });
  C.cyan = led(CYAN); C.green = led(GREEN); C.amber = led(AMBER); C.red = led(RED);
  for (const k of ['cyan', 'green', 'amber', 'red']) C[k].userData.noFlash = true;
  C.glowT = tex(128, 128, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.18, 'rgba(255,255,255,.72)'); r.addColorStop(.45, 'rgba(255,255,255,.17)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
  const add = (map, color, opacity = 1) => new THREE.MeshBasicMaterial({ map, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  C.add = add;
  C.spr = (color, o = 1) => new THREE.SpriteMaterial({ map: C.glowT, color, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  // the beam is written: nineteen years of mail threads
  const subj = ['RE: RE: RE: FWD: lunch in the kitchen', 'RE: please remove me from this list', 'FWD: RE: who took my mug', 'RE: RE: RE: RE: printer is on fire', 'RE: ALL STAFF: do not reply all', 'FWD: FWD: password expires today'];
  C.mailT = tex(1024, 256, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.font = 'bold 34px "Courier New",monospace'; g.textBaseline = 'middle';
    for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#9ff4ff' : '#e9fdff'; const s = '@ ' + subj[i] + '   '; let x = -i * 90; while (x < w) { g.fillText(s, x, 21 + i * 42.6); x += g.measureText(s).width; } } }, true);
  C.mailT.repeat.set(3, 1);
  C.envT = tex(128, 88, (g, w, h) => { g.fillStyle = '#dffcff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#0a7fb0'; g.lineWidth = 7; g.strokeRect(3, 3, w - 6, h - 6); g.beginPath(); g.moveTo(4, 6); g.lineTo(w / 2, h * .58); g.lineTo(w - 4, 6); g.stroke(); });
  C.env = new THREE.MeshBasicMaterial({ map: C.envT, color: new THREE.Color(1.7, 2.1, 2.3), side: THREE.DoubleSide, fog: false });
  C.envRed = new THREE.MeshBasicMaterial({ map: C.envT, color: new THREE.Color(2.6, .9, .8), side: THREE.DoubleSide, fog: false });
  C.label = std(0xffffff, { map: tex(512, 256, (g, w, h) => { g.fillStyle = '#f3c318'; g.fillRect(0, 0, w, h); g.fillStyle = '#15171b'; for (let i = -4; i < 20; i++) { g.save(); g.translate(i * 44, 0); g.transform(1, 0, -.6, 1, 0, 0); g.fillRect(0, 0, 22, 34); g.fillRect(0, h - 34, 22, 34); g.restore(); } g.font = '900 86px Arial'; g.textAlign = 'center'; g.fillText('BACKUP', w / 2, 128); g.font = 'bold 34px Arial'; g.fillText('DO NOT TOUCH. EVER. - CORA', w / 2, 188); }) });
  C.box = new THREE.BoxGeometry(1, 1, 1); C.cyl = new THREE.CylinderGeometry(1, 1, 1, 18); C.disc = new THREE.CylinderGeometry(1, 1, 1, 28); C.pipe = new THREE.CylinderGeometry(1, 1, 1, 28, 1, true); C.quad = new THREE.PlaneGeometry(1, 1);
  C.seg = new THREE.CylinderGeometry(.021, .021, 1, 6); C.seg.rotateX(Math.PI / 2);
  C.ball = new THREE.SphereGeometry(1, 16, 12);
  return C;
}
const mesh = (g, m, sx = 1, sy = 1, sz = 1, x = 0, y = 0, z = 0, p) => { const o = new THREE.Mesh(g, m); o.scale.set(sx, sy, sz); o.position.set(x, y, z); if (p) p.add(o); return o; };
const glow = (color, s, x, y, z, p, o) => { const q = new THREE.Sprite(C.spr(color, o)); q.scale.set(s, s, 1); q.position.set(x, y, z); if (p) p.add(q); return q; };

// one draw call per material: everything below g that doesn't move by itself (userData.dyn) is melted together
function bake(g, shadow = true) {
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), by = new Map(), gone = [];
  (function walk(o) { for (const c of o.children) { if (c.userData.dyn) continue; if (c.isMesh && !c.isInstancedMesh && !c.material.transparent) { const q = c.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, c.matrixWorld)); for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); if (!by.has(c.material)) by.set(c.material, []); by.get(c.material).push(q); gone.push(c); } walk(c); } })(g);
  for (const c of gone) c.parent.remove(c);
  for (const [m, l] of by) { const q = l.length > 1 ? mergeGeometries(l, false) : l[0]; if (!q) continue; const o = new THREE.Mesh(q, m); o.castShadow = shadow; o.receiveShadow = shadow; g.add(o); }
  return g;
}

// ------------------------------------------------------------------ what she carries
function router(p, s = 1) { // flat black box, four antennas like a crown
  const g = new THREE.Group(), K = kit(); p.add(g); g.scale.setScalar(s);
  mesh(K.box, K.black, .46, .1, .3, 0, 0, 0, g); mesh(K.box, K.steel, .48, .025, .32, 0, -.045, 0, g);
  for (let i = 0; i < 6; i++) mesh(K.box, i === 4 ? K.amber : i === 5 ? K.red : K.green, .028, .018, .012, -.15 + i * .06, .0, .155, g);
  for (let i = 0; i < 4; i++) { const a = new THREE.Group(); a.position.set(-.19 + i * .1267, .05, -.12); a.rotation.set(-.12, 0, (1.5 - i) * .26); g.add(a); mesh(K.cyl, K.black, .017, .44, .017, 0, .22, 0, a); mesh(K.cyl, K.cyan, .021, .035, .021, 0, .44, 0, a); }
  return g;
}
function buildStaff() {
  const K = kit(), g = new THREE.Group();
  // a rail out of a server rack: U-profile with square holes
  mesh(K.box, K.steel, .045, 2.15, .012, 0, .33, -.02, g); mesh(K.box, K.steel, .01, 2.15, .045, -.024, .33, 0, g); mesh(K.box, K.steel, .01, 2.15, .045, .024, .33, 0, g);
  for (let i = 0; i < 22; i++) mesh(K.box, K.cyan, .018, .018, .006, 0, -.62 + i * .088, -.012, g);
  mesh(K.cyl, K.black, .036, .34, .036, 0, .02, 0, g); // grip: gaffer tape
  const head = new THREE.Group(); head.position.y = 1.46; g.add(head); const r = router(head); r.rotation.x = -.25;
  // patch cable coiled below the router
  const t = new THREE.TorusGeometry(.115, .017, 8, 26); for (let i = 0; i < 4; i++) { const o = mesh(t, K.cable, 1 + i * .06, 1 + i * .06, 1, .0, 1.24 - i * .012, .035 + i * .022, g); o.rotation.y = .2; o.rotation.x = .1 * i; }
  // the wifi sign over it: three arcs, they light up one by one while she casts
  const arcs = []; for (let i = 0; i < 3; i++) { const a = new THREE.Mesh(new THREE.TorusGeometry(.12 + i * .1, .018, 8, 22, Math.PI * .56), C.add(null, CYAN, .9)); a.rotation.z = Math.PI * .22; a.position.y = .3; head.add(a); arcs.push(a); }
  const orb = glow(CYAN, .9, 0, .3, 0, head, .55);
  bake(g); g.userData = { head, arcs, orb };
  return g;
}
function buildPack() { // a beige tower on her back, tape reels turning: the silhouette
  const K = kit(), g = new THREE.Group();
  mesh(K.box, K.beige, .4, .58, .2, 0, .02, 0, g); mesh(K.box, K.beige2, .36, .02, .205, 0, .2, 0, g); mesh(K.box, K.black, .3, .035, .01, 0, .245, -.102, g);
  const reels = []; for (const x of [-.09, .09]) { const r = new THREE.Group(); r.position.set(x, .07, -.108); r.userData.dyn = true; g.add(r); const d = mesh(K.disc, K.black, .083, .02, .083, 0, 0, 0, r); d.rotation.x = Math.PI / 2; for (let i = 0; i < 3; i++) { const h = mesh(K.box, K.beige, .022, .05, .006, 0, 0, -.012, r); h.position.set(Math.sin(i * TAU / 3) * .045, Math.cos(i * TAU / 3) * .045, -.012); h.rotation.z = -i * TAU / 3; } reels.push(r); }
  const leds = [0, 1, 2].map(() => { const q = new THREE.Group(); q.userData.dyn = true; g.add(q); return q; }); for (let i = 0; i < 12; i++) mesh(K.box, [K.green, K.cyan, K.amber][i % 3], .02, .02, .012, -.12 + (i % 4) * .08, -.08 - (i >> 2) * .045, -.104, leds[i % 3]); leds.forEach(q => bake(q, false)); reels.forEach(r => bake(r, false));
  mesh(K.box, K.black, .26, .07, .02, 0, -.215, -.1, g);
  const ant = mesh(K.cyl, K.steel, .008, .62, .008, .17, .58, .02, g); ant.rotation.z = -.12; const tip = mesh(K.ball, K.red, .02, .02, .02, .21, .89, .02, g); tip.userData.dyn = true;
  // cables from the tower over the shoulder and down
  for (const s of [-1, 1]) { const cv = new THREE.CatmullRomCurve3([new THREE.Vector3(s * .12, .28, 0), new THREE.Vector3(s * .2, .44, .08), new THREE.Vector3(s * .24, .3, .22), new THREE.Vector3(s * .22, .0, .2)]); mesh(new THREE.TubeGeometry(cv, 18, .016, 6), K.cable, 1, 1, 1, 0, 0, 0, g); }
  bake(g); g.position.z = -.12;
  g.userData = { reels, leds, tip };
  return g;
}
function buildBackup() {
  const K = kit(), g = new THREE.Group(), b = new THREE.Group(); g.add(b);
  mesh(K.box, K.black, .86, .72, .56, 0, .44, 0, b); mesh(K.box, K.steel, .92, .05, .62, 0, .08, 0, b); mesh(K.box, K.steel, .92, .05, .62, 0, .8, 0, b);
  for (const x of [-.44, .44]) for (const z of [-.29, .29]) mesh(K.box, K.hazard, .05, .74, .05, x, .44, z, b);
  mesh(K.quad, K.label, .74, .3, 1, 0, .26, .283, b); const l2 = mesh(K.quad, K.label, .74, .3, 1, 0, .26, -.283, b); l2.rotation.y = Math.PI;
  const reels = []; for (const f of [1, -1]) for (const x of [-.18, .18]) { const r = new THREE.Group(); r.position.set(x, .58, .29 * f); r.userData.dyn = true; b.add(r); const d = mesh(K.disc, K.beige2, .14, .02, .14, 0, 0, 0, r); d.rotation.x = Math.PI / 2; for (let i = 0; i < 3; i++) { const h = mesh(K.box, K.black, .04, .08, .012, Math.sin(i * TAU / 3) * .075, Math.cos(i * TAU / 3) * .075, .008 * f, r); h.rotation.z = -i * TAU / 3; } reels.push(r); }
  mesh(K.box, K.green, .7, .03, .02, 0, .43, .285, b); mesh(K.box, K.green, .7, .03, .02, 0, .43, -.285, b);
  // hologram: a floppy disk with the health she has saved in it
  const holo = new THREE.Group(); holo.position.y = 1.62; g.add(holo);
  const hm = C.add(null, GREEN, .34); mesh(K.box, hm, .5, .5, .03, 0, 0, 0, holo); mesh(K.box, C.add(null, GREEN, .5), .26, .17, .04, .02, .16, 0, holo); mesh(K.box, C.add(null, 0xffffff, .4), .36, .2, .036, 0, -.12, 0, holo);
  const cone = mesh(new THREE.CylinderGeometry(.42, .16, .6, 24, 1, true), C.add(null, GREEN, .1), 1, 1, 1, 0, 1.12, 0, g);
  const ring = mesh(new THREE.RingGeometry(.92, 1, 48), C.add(null, GREEN, .75), 1.3, 1.3, 1, 0, .03, 0, g); ring.rotation.x = -Math.PI / 2;
  const gl = glow(GREEN, 2.6, 0, .7, 0, g, .3);
  reels.forEach(r => bake(r, false)); bake(b);
  g.userData = { reels, holo, ring, cone, gl, body: b };
  return g;
}
function buildHotspot() {
  const K = kit(), g = new THREE.Group(); mesh(K.cyl, K.steel, .05, .5, .05, 0, .3, 0, g); for (let i = 0; i < 3; i++) { const l = mesh(K.box, K.steel, .05, .04, .5, 0, .06, 0, g); l.rotation.y = i * TAU / 3; l.position.set(Math.sin(i * TAU / 3) * .2, .05, Math.cos(i * TAU / 3) * .2); }
  const head = new THREE.Group(); head.position.y = .66; g.add(head); router(head, 1.35);
  const waves = []; for (let i = 0; i < 3; i++) { const r = mesh(new THREE.RingGeometry(.94, 1, 40), C.add(null, CYAN, .5), 1, 1, 1, 0, .04, 0, g); r.rotation.x = -Math.PI / 2; waves.push(r); }
  const gl = glow(CYAN, 1.7, 0, .75, 0, g, .35); head.userData.dyn = true; bake(head); bake(g); g.userData = { head, waves, gl };
  return g;
}
function buildBeam() {
  const g = new THREE.Group(), K = kit(), P = new THREE.Group(); P.rotation.x = Math.PI / 2; g.add(P);
  const core = mesh(K.pipe, C.add(null, new THREE.Color(2.4, 2.8, 3), 1), .2, 1, .2, 0, .5, 0, P);
  const mail = C.mailT.clone(); mail.needsUpdate = true; mail.rotation = Math.PI / 2; mail.repeat.set(2.4, 2);
  const skin = mesh(K.pipe, C.add(mail, new THREE.Color(.7, 1.9, 2.3), .95), .52, 1, .52, 0, .5, 0, P), veil = mesh(K.pipe, C.add(null, CYAN, .16), .74, 1, .74, 0, .5, 0, P);
  const a = glow(CYAN, 3.4, 0, 0, .1, g, .9), z = glow(0xffffff, 3.2, 0, 0, 1, g, .8); g.visible = false; g.userData = { core, skin, veil, mail, a, z, P };
  // the warning line on the floor before it fires
  return g;
}
// a little window like on the old desktop, hanging in the air: restoring, end task
function buildWindow(w = 2.5, h = 1.25) {
  const c = document.createElement('canvas'); c.width = 640; c.height = 320; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(C.quad || kit().quad, new THREE.MeshBasicMaterial({ map: t, transparent: true, fog: false, toneMapped: false })); m.scale.set(w, h, 1); m.renderOrder = 8; m.visible = false; m.frustumCulled = false; m.onBeforeRender = (r, sc, cam) => { m.quaternion.setFromRotationMatrix(cam.matrixWorld); m.updateMatrixWorld(); }; m.userData = { c, g: c.getContext('2d'), t, key: '' };
  return m;
}
function drawWindow(m, title, rows, k, color = '#0b2a9c') {
  const u = m.userData, key = title + rows.join('|') + Math.round(k * 24) + color; if (u.key === key) return; u.key = key; const g = u.g, W = 640, H = 320;
  g.clearRect(0, 0, W, H); g.fillStyle = '#c3c3c3'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.fillRect(0, 0, W, 5); g.fillRect(0, 0, 5, H); g.fillStyle = '#4a4a4a'; g.fillRect(0, H - 5, W, 5); g.fillRect(W - 5, 0, 5, H);
  g.fillStyle = color; g.fillRect(9, 9, W - 18, 46); g.fillStyle = '#fff'; g.font = 'bold 29px Arial'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(title, 20, 33); g.fillStyle = '#c3c3c3'; g.fillRect(W - 54, 15, 38, 34); g.fillStyle = '#111'; g.font = 'bold 27px Arial'; g.fillText('x', W - 42, 31);
  g.font = 'bold 31px Arial'; rows.forEach((r, i) => { const sel = r[0] === '>'; if (sel) { g.fillStyle = '#0b2a9c'; g.fillRect(22, 74 + i * 42, W - 44, 40); } g.fillStyle = sel ? '#fff' : '#111'; g.fillText(sel ? r.slice(1) : r, 32, 95 + i * 42); });
  g.fillStyle = '#fff'; g.fillRect(24, 246, W - 48, 44); g.fillStyle = '#777'; g.fillRect(24, 246, W - 48, 4); g.fillRect(24, 246, 4, 44); g.fillStyle = color; const n = Math.floor(k * 24 + .01); for (let i = 0; i < n; i++) g.fillRect(32 + i * 24.1, 254, 19, 29);
  u.t.needsUpdate = true;
}

// ------------------------------------------------------------------ the numbers
const N = {
  packet: { dmg: 5.5, speed: 10.5, homing: 2.1, homeTime: 1.25 },
  storm: { n: 5, dmg: 5.5, life: 11, range: 5.6 },
  spot: { life: 15, every: 2.2, dmg: 4, max: 2 },
  beam: { warn: .95, dur: 1.75, tick: .1, dmg: 4.6, turn: .5, len: 26, r: .75, rec: .9 },
  trip: { life: 16, dmg: 10, len: 5.5 },
  backup: { place: 1.1, max: 2, channel: .85, below: .56, floor: .75 },
  kill: { time: 1.7, lock: 14, every: 24 },
};

// ------------------------------------------------------------------ her rack: everything she has standing around in your office
function openRack(G, e) {
  const vis = !G.headless && !HEADLESS, Kt = vis ? kit() : null, cb = G.combat, off = [], root = new THREE.Group(); root.name = 'sysadmin-gear';
  const S = { G, e, storm: [], spots: [], trip: null, backup: null, saved: 0, backups: 0, beam: null, kill: null, killAt: 0, envs: [], casting: null, angry: false, t: 0, root, dead: false };
  if (vis) { G.scene.add(root); warm(); }
  const boss = () => G.boss, dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const clampA = (x, z, m = 1.4) => ({ x: cl(x, -G.arena.hx + m, G.arena.hx - m), z: cl(z, -G.arena.hz + m, G.arena.hz - m) });
  const fx = (n, p, o) => { if (vis) G.fx?.spawn?.(n, p, o || {}); };
  const sfx = (n, o) => G.sfx?.(n, { pos: e.pos, ...(o || {}) });
  const say = (t, kind) => { try { G.say?.('sysadmin', t, { emp: e, kind: kind || 'taunt' }); } catch (x) { void x; } };
  const bark = k => { try { if (G.empVoice?.bark) G.empVoice.bark(k); else { const l = lines[k]; if (l) say(l[Math.floor(G.rng() * l.length)], k); } } catch (x) { void x; } };
  S.bark = bark; S.say = say;

  function warm() { // build everything once, invisible, so that the first use never hitches
    S.beamV = buildBeam(); root.add(S.beamV); S.win = buildWindow(); root.add(S.win); S.win2 = buildWindow(1.9, .95); root.add(S.win2);
    S.staff = e.rig?.sysStaff || null; S.pack = e.rig?.sysPack || null;
    S.warnLine = mesh(Kt.quad, C.add(null, CYAN, .5), .1, 1, 1, 0, .035, 0); S.warnLine.rotation.order = 'YXZ'; S.warnLine.rotation.x = -Math.PI / 2; S.warnLine.visible = false; root.add(S.warnLine);
    for (let i = 0; i < 14; i++) S.envs.push(newEnv());
    S.whip = new THREE.InstancedMesh(Kt.seg, C.cable, 26); S.whip.frustumCulled = false; S.whip.castShadow = true; S.whip.visible = false; root.add(S.whip);
    S.whipTip = new THREE.Group(); mesh(Kt.box, C.gold, .09, .07, .12, 0, 0, 0, S.whipTip); S.whipTip.userData.g = glow(CYAN, 1.3, 0, 0, 0, S.whipTip, .5); S.whipTip.visible = false; root.add(S.whipTip);
  }
  function newEnv() { const g = new THREE.Group(), v = new THREE.Group(); g.add(v); mesh(Kt.quad, C.env, .5, .34, 1, 0, 0, 0, v); glow(CYAN, 1.05, 0, 0, 0, g, .5); const s = mesh(Kt.cyl, C.add(null, CYAN, .4), .05, 1.2, .012, 0, 0, -.65, g); s.rotation.x = Math.PI / 2; g.userData.v = v; g.userData.streak = s; return g; }
  function env() { if (!vis) return null; for (const m of S.envs) if (!m.parent && !m.userData.busy) { m.userData.busy = true; return m; } const m = newEnv(); m.userData.busy = true; S.envs.push(m); return m; }
  const freeEnv = m => { if (m) { m.userData.busy = false; m.parent?.remove(m); } };
  const headPos = (out = new THREE.Vector3()) => { if (vis && S.staff) { S.staff.userData.head.getWorldPosition(out); return out; } return out.set(e.pos.x + Math.sin(e.yaw) * .5, 2.1, e.pos.z + Math.cos(e.yaw) * .5); };
  const hp = new THREE.Vector3(); S.headPos = () => headPos(hp);

  // --- envelopes
  S.shoot = (from, o = {}) => {
    const b = boss(); if (!b) return; const m = o.mesh || env(); if (m) m.scale.setScalar(o.size || 1);
    const a = Math.atan2(b.pos.x - from.x, b.pos.z - from.z) + (o.spread || 0), s = o.speed || N.packet.speed;
    const p = cb.shootBoss(e, { from: { x: from.x, y: from.y, z: from.z }, vel: { x: Math.sin(a) * s, y: o.vy || 0, z: Math.cos(a) * s }, r: .3, dmg: o.dmg || N.packet.dmg, homing: o.homing ?? N.packet.homing, homeTime: N.packet.homeTime, life: 3.2, mesh: m, dispose: false, move: { id: 'packet', poise: 5 }, 
      onStep: (q) => { if (m) m.userData.v.rotation.z = Math.sin(q.age * 16) * .5; },
      onHit: () => { fx('spark', { x: from.x && p ? p.pos.x : b.pos.x, y: 1.4, z: p ? p.pos.z : b.pos.z }, { color: CYAN }); sfx('packet_hit', { vol: .5 }); }, onEnd: () => freeEnv(m) });
    if (p) p.sys = m; return p;
  };
  S.packets = (n = 3) => { const from = headPos().clone(); for (let i = 0; i < n; i++) S.shoot(from, { spread: (i - (n - 1) / 2) * .62, vy: 1.6 }); sfx('packet', { vol: .7 }); fx('muzzle', from, { color: CYAN }); };

  // --- packet storm: they hover over her like halos, and wait
  S.raise = () => { for (let i = S.storm.length; i < N.storm.n; i++) { const m = env(); if (m) { root.add(m); m.scale.setScalar(.01); } S.storm.push({ m, i, t: 0, go: -1 }); } S.stormT = N.storm.life; sfx('storm_up', { vol: .7 }); };
  S.release = () => { S.storm.forEach((s, k) => { if (s.go < 0) s.go = k * .11; }); };
  const orb = (s, out) => { const n = N.storm.n, a = e.yaw + Math.PI / 2 + (s.i - (n - 1) / 2) * .62; const sx = Math.cos(e.yaw), sz = -Math.sin(e.yaw), k = (s.i - (n - 1) / 2) * .62; void a; return out.set(e.pos.x + sx * Math.sin(k) * 1.25 - Math.sin(e.yaw) * .35, 1.75 + Math.cos(k) * .95 + Math.sin(S.t * 2.4 + s.i) * .06, e.pos.z + sz * Math.sin(k) * 1.25 - Math.cos(e.yaw) * .35); };

  // --- hotspot
  S.hotspot = (x, z) => {
    if (S.spots.length >= N.spot.max) killSpot(S.spots[0], true); const p = clampA(x, z), g = vis ? (S.spotPool ||= [buildHotspot(), buildHotspot(), buildHotspot()]).find(q => !q.parent) || buildHotspot() : null; if (g) { g.position.set(p.x, 0, p.z); g.scale.setScalar(.01); root.add(g); }
    S.spots.push({ ...p, g, t: 0, next: 1.1 }); sfx('gear_down', { vol: .7 });
  };
  function killSpot(s, quiet) { const i = S.spots.indexOf(s); if (i < 0) return; S.spots.splice(i, 1); if (s.g) root.remove(s.g); if (!quiet) { fx('sparks', { x: s.x, y: .7, z: s.z }, { color: CYAN, n: 18 }); fx('debris', { x: s.x, y: .5, z: s.z }, { color: 0x14171c, n: 8 }); sfx('gear_break', { pos: s }); G.bus.emit('break', { prop: { id: 'hotspot', x: s.x, z: s.z } }); } }

  // --- cable across the floor
  S.lay = (x, z, yaw) => {
    if (S.trip) cut(true); const h = N.trip.len / 2, a = clampA(x + Math.cos(yaw) * h, z - Math.sin(yaw) * h, .6), b = clampA(x - Math.cos(yaw) * h, z + Math.sin(yaw) * h, .6); let g = null;
    if (vis) { g = new THREE.Group(); const pts = []; for (let i = 0; i <= 14; i++) { const k = i / 14; pts.push(new THREE.Vector3(lerp(a.x, b.x, k) + Math.sin(k * 9) * .1, .07 + Math.sin(k * Math.PI) * .16, lerp(a.z, b.z, k) + Math.cos(k * 8) * .1)); }
      const cv = new THREE.CatmullRomCurve3(pts); g.add(new THREE.Mesh(new THREE.TubeGeometry(cv, 40, .035, 6), C.cable)); for (const p of [a, b]) { mesh(Kt.box, C.black, .3, .16, .2, p.x, .09, p.z, g); mesh(Kt.box, C.green, .05, .03, .21, p.x, .13, p.z, g); }
      const pulse = glow(CYAN, .9, 0, .15, 0, g, .9); g.userData = { cv, pulse }; const line = mesh(Kt.quad, C.add(null, CYAN, .22), .55, 1, 1, (a.x + b.x) / 2, .03, (a.z + b.z) / 2, g); line.rotation.order = 'YXZ'; line.rotation.set(-Math.PI / 2, Math.atan2(b.x - a.x, b.z - a.z), 0); line.scale.y = dist(a, b); root.add(g); }
    S.trip = { a, b, g, t: 0 }; sfx('cable', { vol: .6 });
  };
  function cut(quiet) { const c = S.trip; if (!c) return; S.trip = null; if (c.g) { root.remove(c.g); c.g.children.forEach(m => m.geometry && !Object.values(C).includes(m.geometry) && m.geometry.dispose()); } if (!quiet) { fx('sparks', { x: (c.a.x + c.b.x) / 2, y: .2, z: (c.a.z + c.b.z) / 2 }, { color: CYAN, n: 14 }); sfx('gear_break', { vol: .5 }); } }
  const segDist = (p, a, b) => { const dx = b.x - a.x, dz = b.z - a.z, k = cl(((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(p.x - a.x - dx * k, p.z - a.z - dz * k); };

  // --- the backup
  S.plant = (x, z) => { S.dropBackup(true); const p = clampA(x, z); let g = null; if (vis) { g = S.boxV ||= buildBackup(); g.position.set(p.x, 0, p.z); g.rotation.y = e.yaw; root.add(g); } S.backup = { ...p, g, t: 0, hp: Math.max(e.hp, (e.maxHp || 100) * N.backup.floor) }; S.backups++; sfx('backup_on', { vol: .8 }); fx('ring', { x: p.x, y: .05, z: p.z }, { color: GREEN, r: 2 }); G.bus.emit('backup', { on: true, pos: p }); };
  S.dropBackup = quiet => { const b = S.backup; if (!b) return; S.backup = null; if (b.g) root.remove(b.g); G.bus.emit('backup', { on: false, broken: !quiet }); if (!quiet) { fx('explosion', { x: b.x, y: .5, z: b.z }, { r: 1.6, color: GREEN }); fx('debris', { x: b.x, y: .6, z: b.z }, { color: BEIGE, n: 16 }); fx('sparks', { x: b.x, y: .7, z: b.z }, { color: GREEN, n: 30 }); sfx('backup_break', { pos: b, vol: 1 }); G.shake?.(.25, .25); G.bus.emit('break', { prop: { id: 'backup', x: b.x, z: b.z } }); bark('broken'); S.nextBackup = S.t + 9; } };
  S.restore = () => { const b = S.backup; if (!b) return false; const from = { x: e.pos.x, y: 1, z: e.pos.z }; fx('teleport', from, { color: GREEN, r: 1.4 }); fx('sparks', from, { color: GREEN, n: 24 }); e.pos.x = b.x + Math.sin(e.yaw) * .1; e.pos.z = b.z; e.vel?.set?.(0, 0, 0); const was = e.hp; e.hp = Math.min(e.maxHp || 100, Math.max(e.hp, b.hp)); e.st = e.maxSt || 100; e.tilt = 0; S.dropBackup(true); fx('teleport', { x: e.pos.x, y: 1, z: e.pos.z }, { color: GREEN, r: 1.6 }); fx('ring', { x: e.pos.x, y: .05, z: e.pos.z }, { color: GREEN, r: 3 }); sfx('restore', { vol: 1 }); G.bus.emit('heal', { emp: e, amount: e.hp - was, restore: true }); S.angry = true; S.nextBackup = S.t + 14; return true; };

  // --- blows that land on her gear break it, envelopes in the way are swatted
  off.push(G.bus.on('impact', d => { const th = d.th; if (!th || S.dead) return; for (const s of [...S.spots]) if (cb.contains(th, s.x, s.z, .45)) killSpot(s); const b = S.backup; if (b && b.t > .25 && cb.contains(th, b.x, b.z, .5)) S.dropBackup(); const c = S.trip; if (c && c.t > .5) for (let i = 0; i <= 4; i++) if (cb.contains(th, lerp(c.a.x, c.b.x, i / 4), lerp(c.a.z, c.b.z, i / 4), .1)) { cut(); break; }
    for (const p of cb.projs) if (p.enemy && p.sys && cb.contains(th, p.pos.x, p.pos.z, .3)) { p.life = -1; fx('sparks', p.pos, { color: CYAN, n: 6 }); } }));
  off.push(G.bus.on('sweep', d => { const th = d.th; if (!th || S.dead) return; for (const s of [...S.spots]) if (Math.abs(Math.hypot(s.x - d.x, s.z - d.z) - d.r) < .5) killSpot(s); const b = S.backup; if (b && b.t > .25 && th.dmg >= 20 && Math.abs(Math.hypot(b.x - d.x, b.z - d.z) - d.r) < .4) S.dropBackup(); }));

  // --- REPLY ALL
  S.beamStart = () => { S.beam = { t: 0, tick: 0, yaw: e.yaw, on: false }; sfx('beam_charge', { vol: .9 }); };
  S.beamStop = () => { if (!S.beam) return; S.beam = null; if (vis) { S.beamV.visible = false; S.warnLine.visible = false; } };
  function stepBeam(dt) {
    const B = S.beam, b = boss(); if (!B || !b) return; B.t += dt; const want = Math.atan2(b.pos.x - e.pos.x, b.pos.z - e.pos.z), live = B.t >= N.beam.warn;
    B.yaw = wrap(B.yaw + cl(wrap(want - B.yaw), -1, 1) * Math.min(1, Math.abs(wrap(want - B.yaw)) / .06) * (live ? N.beam.turn : B.t < N.beam.warn - .28 ? 3 : .25) * dt); e.yaw = B.yaw; const sx = Math.sin(B.yaw), sz = Math.cos(B.yaw), dx = b.pos.x - e.pos.x, dz = b.pos.z - e.pos.z, along = dx * sx + dz * sz, side = Math.abs(dx * sz - dz * sx), hit = along > 0 && side < N.beam.r * .6 + (b.radius || .95);
    if (live && !B.on) { B.on = true; sfx('beam_fire', { vol: 1 }); G.shake?.(.35, .4); say('Reply all.'); }
    if (live && hit) { B.tick -= dt; if (B.tick <= 0) { B.tick = N.beam.tick; cb.hurtBoss(N.beam.dmg, { move: { id: 'replyall', poise: 3 }, emp: e, ranged: true }); } if (b.vel) { b.vel.x += sx * 5.5 * dt; b.vel.z += sz * 5.5 * dt; } }
    if (vis) { const h = headPos(hp), L = live ? (hit ? Math.max(1, along - .6) : N.beam.len) : 0, wl = S.warnLine; wl.visible = !live; if (!live) { const k = B.t / N.beam.warn; wl.position.set(e.pos.x + sx * 11, .04, e.pos.z + sz * 11); wl.rotation.y = B.yaw; wl.scale.set(lerp(1.5, .12, k), 22, 1); wl.material.opacity = .18 + .5 * k * (.7 + .3 * Math.sin(B.t * 40)); }
      const V = S.beamV, u = V.userData; V.visible = true; V.position.copy(h); const ty = 1.35; V.rotation.order = 'YXZ'; V.rotation.y = B.yaw; V.rotation.x = live ? Math.atan2(h.y - ty, Math.max(2, L)) : 0; const f = live ? 1 + .12 * Math.sin(B.t * 70) : 0, end = live ? cl((N.beam.warn + N.beam.dur - B.t) / .2, 0, 1) * cl((B.t - N.beam.warn) / .06, 0, 1) : 0;
      u.P.scale.set(end * f || .001, Math.max(.01, L), end * f || .001); u.mail.offset.x = -B.t * 2.6; u.mail.offset.y = B.t * .35; u.a.scale.setScalar(live ? 3.2 * f * end + .4 : .3 + 2.2 * (B.t / N.beam.warn)); u.z.visible = live; u.z.position.z = L; u.z.scale.setScalar((hit ? 4.4 : 1.5) * f * end + .01);
      if (live && hit && (B.sp = (B.sp || 0) - dt) <= 0) { B.sp = .06; fx('sparks', { x: b.pos.x - sx * .9, y: 1.4, z: b.pos.z - sz * .9 }, { color: CYAN, n: 5 }); } }
    if (B.t >= N.beam.warn + N.beam.dur) S.beamStop();
  }

  // --- the patch cable: a real whip, it follows the staff with a lag and cracks at the end
  const WN = 26, wp = Array.from({ length: WN + 1 }, () => new THREE.Vector3()), wm = new THREE.Matrix4(), wq = new THREE.Quaternion(), ws = new THREE.Vector3(1, 1, 1), wd = new THREE.Vector3(), wz = new THREE.Vector3(0, 0, 1), wc = new THREE.Vector3();
  function stepWhip() {
    const c = e.cur, on = e.state === 'attack' && c && c.m.whip, W = S.whip; if (!W) return; W.visible = !!on; S.whipTip.visible = !!on; if (!on) return;
    const m = c.m, w = m.windup, A1 = w + m.active, t = e.t, h = headPos(hp), L = (m.range + 1.35) * (t < w * .55 ? .22 : t < A1 ? lerp(.22, 1, cl((t - w * .55) / (w * .45 + m.active * .3), 0, 1)) : lerp(1, .1, cl((t - A1) / (m.recover * .7), 0, 1))), dir = m.whip, sw = q => { const k = cl((q - w * .5) / (w * .5 + m.active * 1.5), 0, 1); return k * k * (3 - 2 * k); };
    for (let i = 0; i <= WN; i++) { const s = i / WN, k = sw(t - s * .085), r = s * L; if (dir === 'over') { const el = lerp(2.5, -.16, k) + (1 - k) * s * .8; wp[i].set(h.x + Math.sin(e.yaw) * Math.cos(el) * r, Math.max(.06, h.y + Math.sin(el) * r), h.z + Math.cos(e.yaw) * Math.cos(el) * r); } else { const a = e.yaw + dir * lerp(2.1, -1.5, k) + dir * (1 - k) * s * .9; wp[i].set(h.x + Math.sin(a) * r, lerp(h.y, 1.15, Math.min(1, s * 1.4)) + Math.sin(s * 9 - t * 26) * .06 * s, h.z + Math.cos(a) * r); } }
    for (let i = 0; i < WN; i++) { wd.subVectors(wp[i + 1], wp[i]); const l = wd.length() || .001; wq.setFromUnitVectors(wz, wd.divideScalar(l)); wc.addVectors(wp[i], wp[i + 1]).multiplyScalar(.5); ws.set(1.25 - i / WN * .55, 1.25 - i / WN * .55, l * 1.06); wm.compose(wc, wq, ws); W.setMatrixAt(i, wm); } W.instanceMatrix.needsUpdate = true; S.whipTip.position.copy(wp[WN]); S.whipTip.userData.g.material.opacity = t > w && t < A1 + .1 ? 1 : .35;
  }

  // --- END TASK: the attack you like best
  S.favourite = () => { const b = boss(), u = b?.stats?.used || {}; let best = null, n = 2; const all = Object.keys(u).sort((x, y) => u[y] - u[x]); for (const id of all) { const a = b.find?.(id); if (!a || a.internal || a.btn === 'ult') continue; if (u[id] > n) { best = a; n = u[id]; } } return best; };
  S.listOf = fav => { const b = boss(), u = b?.stats?.used || {}; const l = Object.keys(u).map(id => b.find?.(id)).filter(a => a && !a.internal && a !== fav).slice(0, 2); return [fav, ...l]; };
  S.killStart = fav => { S.kill = { t: 0, fav, rows: S.listOf(fav).map((a, i) => (i ? '' : '>') + String(a.name || a.id).slice(0, 19) + (i ? '' : '   [End]')) }; sfx('window_open', { vol: .7 }); };
  S.killStop = done => { const k = S.kill; S.kill = null; if (vis) S.win.visible = false; if (!k || !done) return; const b = boss(); if (b?.cds) b.cds[k.fav.id] = G.t + N.kill.lock; S.killAt = S.t + N.kill.every; S.killed = { id: k.fav.id, until: G.t + N.kill.lock }; G.bus.emit('endtask', { id: k.fav.id, atk: k.fav, time: N.kill.lock }); G.bus.emit('toast', { text: 'TASK ENDED: ' + (k.fav.name || k.fav.id), time: 2.5, kind: 'bad' }); sfx('error', { vol: .9 }); fx('glitch', { x: b.pos.x, y: 1.6, z: b.pos.z }, { color: RED }); G.flash?.(0x3058ff, .12); };

  S.interrupt = () => { S.beamStop(); S.killStop(false); S.placing = 0; S.restoring = 0; if (vis) S.win2.visible = false; };

  // --- every frame
  S.update = dt => {
    if (S.dead) return; S.t += dt; const b = boss(); if (!b) return; const v = new Float32Array(0); void v;
    // storm
    if (S.storm.length) { S.stormT -= dt; if (S.stormT < 0 || dist(e.pos, b.pos) < N.storm.range || (b.recovering?.() && S.stormT < N.storm.life - 1.2)) S.release();
      for (const s of [...S.storm]) { s.t += dt; const p = orb(s, hp); if (s.m) { s.m.position.lerp(p, s.t < .1 ? 1 : 1 - Math.exp(-14 * dt)); s.m.rotation.set(0, e.yaw, 0); s.m.scale.setScalar(Math.min(1, s.t * 3) * 1.05); s.m.userData.streak.visible = false; } if (s.go >= 0 && (s.go -= dt) <= 0) { S.storm.splice(S.storm.indexOf(s), 1); const from = s.m ? s.m.position.clone() : p.clone(); if (s.m) { root.remove(s.m); s.m.userData.streak.visible = true; } S.shoot(from, { mesh: s.m || undefined, dmg: N.storm.dmg, speed: 12.5, homing: 2.6, spread: (G.rng() - .5) * .5 }); sfx('packet', { vol: .5 }); } } }
    // hotspots
    for (const s of [...S.spots]) { s.t += dt; if (s.t > N.spot.life) { killSpot(s, true); continue; } if (dist(s, b.pos) < (b.radius || 1) + .35) { killSpot(s); continue; } s.next -= dt; if (s.next <= 0) { s.next = N.spot.every; S.shoot({ x: s.x, y: .95, z: s.z }, { dmg: N.spot.dmg, speed: 9, size: .8 }); }
      if (s.g) { const k = Math.min(1, s.t * 4), u = s.g.userData; s.g.scale.setScalar(k < 1 ? 1.25 * k * (1.4 - .6 * k) : 1); u.head.rotation.y = Math.atan2(b.pos.x - s.x, b.pos.z - s.z); u.head.rotation.x = -.15 + (s.next < .3 ? -.2 * (1 - s.next / .3) : 0); u.waves.forEach((w, i) => { const q = (S.t * .7 + i / 3) % 1; w.scale.set(.3 + q * 2, .3 + q * 2, 1); w.material.opacity = .5 * (1 - q); }); u.gl.material.opacity = .25 + (s.next < .35 ? .7 : .1 * Math.sin(S.t * 9)); } }
    // cable
    const c = S.trip; if (c) { c.t += dt; if (c.g) { const u = c.g.userData, q = (S.t * .55) % 1; u.cv.getPoint(q, u.pulse.position); } if (c.t > .35) { const sp = Math.hypot(b.vel?.x || 0, b.vel?.z || 0); if (b.phase === 1 && sp > 1.1 && segDist(b.pos, c.a, c.b) < .75) { b.vel.x *= -.25; b.vel.z *= -.25; if (b.tilt) { b.tilt.vx = (b.tilt.vx || 0) + 5; } b.dizzy = Math.max(b.dizzy || 0, .75); cb.hurtBoss(N.trip.dmg, { move: { id: 'trip', poise: 38 }, emp: e }); say('Mind the cable.'); sfx('trip', { pos: b.pos, vol: .9 }); G.shake?.(.35, .3); cut(); } else if (b.phase === 2 && segDist(b.pos, c.a, c.b) < 1) cut(); else if (c.t > N.trip.life) cut(true); } }
    // backup box
    const k = S.backup; if (k) { k.t += dt; if (k.g) { const u = k.g.userData, pop = Math.min(1, k.t * 5); u.body.scale.setScalar(pop < 1 ? pop * (1.5 - .5 * pop) : 1); u.reels.forEach((r, i) => { r.rotation.z += dt * (i % 2 ? 2.2 : 3); }); u.holo.rotation.y += dt * 1.6; u.holo.position.y = 1.62 + Math.sin(S.t * 2) * .06; const q = (S.t * .8) % 1; u.ring.scale.set(.9 + q * .7, .9 + q * .7, 1); u.ring.material.opacity = .8 * (1 - q); u.gl.material.opacity = .24 + .1 * Math.sin(S.t * 5) + (S.restoring ? .5 : 0); } if (dist(k, b.pos) < (b.radius || 1) + .5 && k.t > .4) S.dropBackup(); }
    if (S.beam) stepBeam(dt);
    if (vis) stepWhip();
    if (S.kill) { S.kill.t += dt; if (vis) { const W = S.win, q = cl(S.kill.t / N.kill.time, 0, 1); W.visible = true; W.position.set(e.pos.x, 3.05, e.pos.z); drawWindow(W, 'Task List', S.kill.rows, q, '#a81420'); const o = Math.min(1, S.kill.t * 8); W.scale.set(2.7 * o, 1.35 * o, 1); } }
    if (vis) { const W = S.win2; if (S.restoring || S.placing) { const r = S.restoring, q = r || S.placing; W.visible = true; W.position.set(e.pos.x, 2.75, e.pos.z); drawWindow(W, r ? 'Restore' : 'Backup', r ? ['Restoring Cora...', 'Please do not turn off'] : ['Saving Cora...', 'Copying 1 of 1'], q, r ? '#0b7a35' : '#0b2a9c'); } else W.visible = false;
      const st = S.staff; if (st) { const hot = S.beam ? cl(S.beam.t / N.beam.warn, 0, 1) : S.casting ? .7 : .2; st.userData.arcs.forEach((a, i) => { a.material.opacity = .25 + .75 * cl(hot * 3 - i, 0, 1) * (S.beam ? .8 + .2 * Math.sin(S.t * 50 + i) : 1) + (S.t * 1.2 % 1 > i / 3 && S.t * 1.2 % 1 < (i + 1) / 3 ? .35 : 0); }); st.userData.orb.scale.setScalar(.7 + 1.1 * hot); }
      if (S.pack) { const u = S.pack.userData; u.reels.forEach((r, i) => { r.rotation.z += dt * (2 + 8 * (S.casting ? 1 : 0)) * (i ? 1 : .8); }); u.tip.visible = S.t % 1 < .5; u.leds.forEach((l, i) => { l.visible = Math.sin(S.t * (5 + i * 1.7) + i * 2) > -.3; }); } }
  };
  S.dispose = () => { if (S.dead) return; S.dead = true; for (const f of off) f(); for (const m of S.envs) m.parent?.remove(m); for (const p of cb?.projs || []) if (p.sys || p.o?.move?.id === 'packet') p.kill?.(); G.scene.remove(root); };
  return S;
}

// ------------------------------------------------------------------ her spells: each one a generator (one `yield` = one tick, gives dt)
const cast = (e, name, dur, o) => { try { e.play(name, dur, o); } catch (x) { void x; } };
const turn = (G, e, rate, dt) => { const w = wrap(Math.atan2(G.boss.pos.x - e.pos.x, G.boss.pos.z - e.pos.z) - e.yaw); e.yaw = wrap(e.yaw + cl(w, -rate * dt, rate * dt)); };
function* hold(G, e, sec, rate = 6, f) { for (let t = 0; t < sec;) { const dt = (yield) || 1 / 60; t += dt; turn(G, e, rate, dt); f && f(cl(t / sec, 0, 1), dt); } }
const never = () => 0;

const moves = [
  { id: 'whip', type: 'light', range: 3.5, windup: .36, active: .12, recover: .36, dmg: 10, stamina: 13, chain: 'whip2', anim: 'whip', whip: 1, sfx: 'whip' },
  { id: 'whip2', type: 'chain', range: 3.5, windup: .27, active: .12, recover: .42, dmg: 11, stamina: 13, chain: 'whip3', anim: 'slashL', whip: -1, sfx: 'whip' },
  { id: 'whip3', type: 'chain', range: 4.3, windup: .52, active: .12, recover: .62, dmg: 22, stamina: 20, anim: 'overhead', whip: 'over', sfx: 'whip_crack' },
  { id: 'packets', type: 'special', range: 16, stamina: 15, cd: 1.7, when: never, windup: .4, recover: .3,
    *run(G, e) { const S = e.sys; S.casting = 'packets'; cast(e, 'cast', .78, { windup: .4, active: .08, recover: .3 }); yield* hold(G, e, .4, 8); S.packets(3); yield* hold(G, e, .32, 3); S.casting = null; } },
  { id: 'burst', type: 'special', range: 16, stamina: 26, cd: 7, when: never, windup: .7, recover: .45,
    *run(G, e) { const S = e.sys; S.casting = 'packets'; cast(e, 'cast', 1.5, { windup: .6, active: .5, recover: .4 }); yield* hold(G, e, .62, 8); for (let i = 0; i < 3; i++) { S.packets(2); yield* hold(G, e, .2, 5); } yield* hold(G, e, .4, 2); S.casting = null; } },
  { id: 'storm', type: 'special', range: 20, stamina: 20, cd: 12, when: never, windup: .7, recover: .25,
    *run(G, e) { const S = e.sys; S.casting = 'storm'; cast(e, 'cast', .95, { windup: .65, active: .1, recover: .2 }); yield* hold(G, e, .62, 6); S.raise(); yield* hold(G, e, .28, 6); S.casting = null; } },
  { id: 'hotspot', type: 'special', range: 20, stamina: 14, cd: 8.5, when: never, windup: .55, recover: .3,
    *run(G, e, AI) { const S = e.sys; S.casting = 'spot'; cast(e, 'plunge', .85, { windup: .5, active: .08, recover: .27 }); yield* hold(G, e, .5, 5); const y = e.yaw + (AI.rnd() < .5 ? 1.3 : -1.3); S.hotspot(e.pos.x + Math.sin(y) * 1.5, e.pos.z + Math.cos(y) * 1.5); yield* hold(G, e, .32, 6); S.casting = null; } },
  { id: 'cable', type: 'special', range: 14, stamina: 14, cd: 11, when: never, windup: .5, recover: .3,
    *run(G, e) { const S = e.sys, b = G.boss; S.casting = 'cable'; cast(e, 'throw', .85, { windup: .45, active: .08, recover: .32 }); yield* hold(G, e, .46, 8); const d = Math.hypot(b.pos.x - e.pos.x, b.pos.z - e.pos.z), k = cl((d - 2.6) / d, .3, .75); S.lay(lerp(e.pos.x, b.pos.x, k), lerp(e.pos.z, b.pos.z, k), e.yaw); yield* hold(G, e, .34, 6); S.casting = null; } },
  { id: 'plant', type: 'special', range: 30, stamina: 8, when: never, windup: 1.1, recover: .25,
    *run(G, e, AI) { const S = e.sys; S.casting = 'plant'; AI.say('taunt', 0); S.say("Saving. Don't touch that box."); cast(e, 'plunge', 1.5, { windup: 1.05, active: .1, recover: .35 }); yield* hold(G, e, N.backup.place, 3, k => { S.placing = Math.max(.01, k); }); S.placing = 0; S.plant(e.pos.x + Math.sin(e.yaw) * .95, e.pos.z + Math.cos(e.yaw) * .95); yield* hold(G, e, .25, 6); S.casting = null; } },
  { id: 'restore', type: 'special', range: 40, stamina: 0, when: never, windup: .95, recover: .3,
    *run(G, e, AI) { const S = e.sys; S.casting = 'restore'; cast(e, 'cast', 1.3, { windup: .9, active: .1, recover: .3 }); yield* hold(G, e, N.backup.channel, 4, k => { S.restoring = Math.max(.01, k); }); S.restoring = 0; if (S.restore()) AI.say('heal'); yield* hold(G, e, .2, 12); S.casting = null; } },
  { id: 'replyall', type: 'special', range: 24, stamina: 38, cd: 9, when: never, windup: .95, recover: .9,
    *run(G, e) { const S = e.sys; S.casting = 'beam'; const T = N.beam.warn + N.beam.dur; cast(e, 'cast', T + N.beam.rec, { windup: N.beam.warn, active: N.beam.dur, recover: N.beam.rec, hold: true }); S.beamStart(); while (S.beam) yield; S.casting = null; yield* hold(G, e, N.beam.rec, 2.5); } },
  { id: 'endtask', type: 'special', range: 24, stamina: 16, when: never, windup: 1.7, recover: .3,
    *run(G, e, AI) { const S = e.sys, fav = S.favourite(); if (!fav) return; S.casting = 'kill'; S.killStart(fav); cast(e, 'cast', 2, { windup: 1.6, active: .1, recover: .3 }); yield* hold(G, e, N.kill.time, 5); S.killStop(true); S.say('End task.'); yield* hold(G, e, .3, 5); S.casting = null; void AI; } },
];

// she breaks off a spell in its first part when she sees that a blow would land on her. Not the beam and not the restore: those two are your chance
const CUT = { packets: .3, burst: .45, storm: .45, hotspot: .4, cable: .35, plant: .85, endtask: 1.1 };
for (const m of moves) if (CUT[m.id]) { const run0 = m.run; m.run = function* (G, e, AI) {
  const g = run0.call(m, G, e, AI); let t = 0, v; for (;;) { const r = g.next(v); if (r.done) return; v = yield; t += v || 1 / 60;
    if (t < CUT[m.id]) { const d = G.combat?.danger?.(e.pos.x, e.pos.z, e.skill.react, .25, .4); if (d && d.th.kind !== 'zone') { g.return(); e.sys.interrupt(); e.sys.casting = null; e.cds[m.id] = G.t + .7; return; } } }
}; }

export default {
  id: 'sysadmin', order: 10, hint: 'The box with the tape reels is her backup: once, she gets her health back out of it. Smash it first. And while she casts, she can\'t move.', name: 'Cora Dump', title: 'Systems Administrator', years: 19,
  hp: 100, stamina: 105, heals: 2, forces2: true, voice: 'sarah', how: 'dry, tired',
  skill: { react: .245, dodge: .87, greed: .16, spacing: 7.4, aggression: .5, whiff: .06, learn: .62, healAt: .4, healDist: 9, reserve: 30, through: .28, hold: .55 },
  moves, lines: { ...lines, hurt: lines.hit },
  look(G, rig) {
    rig.dress?.({ height: 1.72, build: .42, fem: 1, age: .62, skin: '#d9a786', hair: { style: 'pony', color: '#c3c9d1' }, brows: '#8e949c', eyes: '#3bd6ff', glasses: { style: 'round', color: '#15181d' }, hat: 'headset',
      top: { type: 'hoodie', color: '#1b2431', sleeves: 'rolled' }, bottom: { type: 'jeans', color: '#3c3f36' }, shoes: { type: 'boots', color: '#23252a' }, lanyard: '#22d3ff', badge: { name: 'Cora Dump', title: 'Systems Administrator' } });
    if (G.headless || HEADLESS) return;
    kit(); rig.sysStaff = buildStaff(); (rig.gripR || rig.root).add(rig.sysStaff); rig.sysPack = buildPack(); (rig.back || rig.root).add(rig.sysPack); rig.curl?.('R', 1);
  },
  start(G, e) { e.sys = openRack(G, e); },
  update(G, e, dt) { e.sys?.update(dt); },
  viewUpdate(G, e, dt) { void G; void e; void dt; },
  end(G, e) { e.sys?.dispose(); e.sys = null; },
  onHurt(G, e, dmg) { const S = e.sys; if (S) { S.interrupt(); S.casting = null; if (S.storm.length && dmg > 8) S.release(); } },
  onHeal(G, e) { const S = e.sys; if (S && S.backup && !S.dead) { e.pad.move = 'restore'; return true; } },   // the box first, the energy drink only when there's no box
  onDodge(G, e) { if (e.sys) e.sys.lastDodge = G.t; },
  onDeath(G, e) {
    const S = e.sys; if (!S) return; S.interrupt(); S.storm.forEach(s => s.m?.parent?.remove(s.m)); S.storm.length = 0;
    if (S.win) { drawWindow(S.win, 'Cora Dump', ['Cora Dump is not', 'responding.'], 0, '#0b2a9c'); S.win.visible = true; S.win.scale.set(2.3, 1.15, 1); S.win.position.set(e.pos.x, 2.5, e.pos.z); }
  },
  onPhase2(G, e) { const S = e.sys; if (S) { S.nextBackup = S.t + 1; S.backups = Math.min(S.backups, N.backup.max - 1); } },

  // ---- how she plays. A caster with nineteen years of practice: distance, pressure from three sides, one safety net.
  *brain(G, e, AI) {
    const S = e.sys, b = G.boss; if (!S || !b) { yield* AI.default(); return; }
    const g = AI.gap(), op = AI.opening(), r = AI.rnd(), hpK = e.hp / e.maxHp, ready = id => (e.cds[id] || 0) <= G.t, st = e.st;
    // hurt badly and the box still stands: go back to when everything was fine
    if (S.backup && hpK < N.backup.below) { if (g < 3.5 && st > 26) yield* AI.dodge(); yield* AI.move('restore'); return; }
    // and then she's angry. It's always the same answer, and that's her one bad habit
    if (S.angry && g > 2 && st > 30) { S.angry = false; if (ready('replyall')) { yield* AI.move('replyall'); return; } }
    // a really big opening: the big one. A small one: what fits into it
    if (op > 1.05 && g > 2.2 && st > 42 && ready('replyall')) { yield* AI.move('replyall'); return; }
    if (op > .34 && g > 2.6 && st > 30 && ready('packets')) { yield* AI.move(op > .9 && ready('burst') ? 'burst' : 'packets'); return; }
    // you're in her face: lash out if you're open, otherwise leave - and she always leaves TOWARDS her backup
    if (g < 3.3) {
      if ((op > .45 || r < .3) && st > 44) { if (!(yield* AI.combo(op > 1 ? 3 : r < .5 ? 2 : 1, 'whip'))) return; }
      const box = S.backup, away = Math.atan2(e.pos.x - b.pos.x, e.pos.z - b.pos.z); let a = box && Math.hypot(box.x - e.pos.x, box.z - e.pos.z) > 3 ? Math.atan2(box.x - e.pos.x, box.z - e.pos.z) : away + (r - .5) * 1.6;
      if (Math.abs(e.pos.x + Math.sin(a) * 4) > G.arena.hx - .8 || Math.abs(e.pos.z + Math.cos(a) * 4) > G.arena.hz - .8) a = Math.atan2(-e.pos.x, -e.pos.z) + (r < .5 ? .7 : -.7);
      if (st > 34) yield* AI.dodge(Math.sin(a), Math.cos(a)); yield* AI.retreat(6.5, { max: 1.1 }); return;
    }
    // you're winding up: nobody with nineteen years starts to type now. Watch it, keep the distance, answer in the opening
    const busy = (b.state === 'attack' && !b.recovering?.() && (b.A?.t ?? 9) < 6) || G.threats.some(t => t.kind !== 'zone' && !t.fired && (t.hitAt ?? 0) > G.t);
    if (busy) { if (ready('packets') && g > 8.5 && st > 50 && r < .3 && !AI.danger()) { yield* AI.move('packets'); return; } yield* AI.strafe(.22 + r * .2, undefined, { dist: 8.4 }); return; }
    // the safety net first
    if (!S.backup && S.backups < N.backup.max && S.t > (S.nextBackup ?? 3.2) && g > 5.5 && hpK > .5) { yield* AI.move('plant'); return; }
    // your favourite attack: end task
    if (S.t > S.killAt && g > 6 && st > 40 && S.favourite() && r < .6) { yield* AI.move('endtask'); return; }
    if (!S.storm.length && ready('storm') && g > 4.5 && st > 48) { yield* AI.move('storm'); return; }
    if (S.spots.length < N.spot.max && ready('hotspot') && g > 6 && st > 46 && r < .55) { yield* AI.move('hotspot'); return; }
    if (!S.trip && ready('cable') && b.phase === 1 && g > 4.5 && g < 10 && st > 46 && r > .5) { yield* AI.move('cable'); return; }
    if (ready('packets') && g > 3.4 && st > 40 && r < .62 && !(AI.danger())) { yield* AI.move('packets'); return; }
    // nobody comes near her for a while: she turns the volume up
    if (ready('replyall') && g > 9 && st > 80 && r < .12) { yield* AI.move('replyall'); return; }
    yield* AI.strafe(.35 + AI.rnd() * .5, undefined, { dist: 7.4 + Math.sin(S.t * .35) * 1.6 });
  },
};
