// EMPLOYEE 8 - COLLETTE STAPLER, Copy Room, 14 years (s61)
// GAG: she hauled the office copier up the stairs and swings it like a colossal hammer. It jams. She kicks it. It works again.
// How she plays: the STRENGTH BUILD. Eats your small hits (hyperarmor) because her one hit is worth three of yours, trades gladly.
//  - HYPERARMOR: while she swings, light hits don't stop her. Heavy ones (30+) do, and they hit her right through it.
//  - PAPER JAM: every swing uses paper (the display on the machine counts it). Empty = jam. She has to kick it three times: that's your opening.
//    Catch her at it and the machine bursts.
//  - COPY THAT: she scans you and prints your LAST attack back at you, as a giant sheet. So choose what you do last.
//    The white page on the floor is where it lands: roll off it. Spinning in the chair shreds paper. A copy of a copy is only worth half.
import * as THREE from 'three';
const HL = typeof document === 'undefined';
const CP = HL ? null : await import('../emp/copier.js');
// three clips of her own: pointing the open machine at you, slamming it down to print, and the printer dance (look, kick, kick, KICK)
const KA = { hip: [-.05, -.04, -.08], rot: [-4, 0, 0], spine: [-8, 6, 0], head: [16, 0, 0], fL: [.1, .52, .22], fLr: [24, 0], L: [.5, -.2, .2], look: .2 }, KB = { hip: [-.04, -.06, .1], rot: [-16, -8, 0], spine: [16, -6, 0], head: [10, 0, 0], fL: [.05, .5, 1.02], fLr: [-34, 0], L: [.6, .05, -.1] };
const HOLDJ = { hip: [0, -.06, 0], rot: [0, -8, 0], spine: [20, 0, 0], head: [24, 0, 0], R: [.05, -.72, .5], Rw: [0, -.44, .9], look: .15, fL: [.15, 0, .1], fR: [-.15, 0, -.1] };
const J0 = .42, JK = .42, JAMT = J0 + 3 * JK;
if (!HL) try { const { CLIPS } = await import('../emp/anim.js');
  CLIPS.cp_scan = { len: .8, hold: 1, keys: [[0, null], [.2, { hip: [0, -.13, -.12], rot: [0, -24, 0], spine: [2, 6, 0], R: [.12, -.2, .5], Rw: [.02, .12, 1], two: 1, off: .42, fL: [.17, 0, .3], fR: [-.18, 0, -.24], fRr: [0, -50] }, 'out3'], [.8, { hip: [0, -.15, -.03], R: [.12, -.16, .58] }, 'lin']] };
  CLIPS.cp_print = { len: 1.0, keys: [[0, null], [.1, { hip: [0, .04, -.08], spine: [-20, 0, 0], R: [-.1, .8, .15], Rw: [.05, .95, .15], two: 1, off: -.2 }, 'out3'], [.24, { hip: [0, -.4, .16], rot: [10, 0, 0], spine: [42, 0, 0], head: [-30, 0, 0], R: [.1, -.55, .68], Rw: [0, -.38, .93], two: 1, off: -.2, fL: [.2, 0, .44], fR: [-.2, 0, -.2], fRr: [30, -20] }, 'in3'], [.78, { hip: [0, -.43, .16] }, 'out3'], [1.0, null, 'io']] };
  const kk = [[0, null], [.18, { ...HOLDJ, L: [-.38, .3, .38], Lw: [-.5, .8, .1] }, 'out3'], [J0, { head: [26, 8, 10] }, 'lin']]; for (let i = 0; i < 3; i++) { const t = J0 + i * JK; kk.push([t + .19, { ...HOLDJ, ...KA }, 'out3'], [t + .25, { ...HOLDJ, ...KB }, 'in3'], [t + .35, {}, 'lin']); } kk.push([JAMT + .12, { ...HOLDJ }, 'io']);
  CLIPS.cp_jam = { len: JAMT + .12, keys: kk };
} catch (err) { console.warn('collette clips', err); }
const MINT = 0x9dffe0, PAPER = 0xf4f1e6;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), ez = k => k * k * (3 - 2 * k);
const rnd = G => (G.rng ? G.rng() : Math.random());

// ---------- her state ----------
const TRAY = 6;
const S = e => e._cp || (e._cp = { tray: TRAY, jam: 0, kick: 0, rec: null, copies: [], last: null, gen: 0, scan: -1, armor: 0, shut: 0, lidV: 0, lidA: 0, px: 0, pz: 0, py: 0, smoke: 0, told: 0, saved: 0, nextCopy: 7, swings: 0 });
const pos = e => e.pos || e.root.position;
const alive = e => e && !e.dead && e.hp > 0;
const bark = (G, k) => { const e = G.emp; if (e?.AI?.say) e.AI.say(k, 1); else G.say?.('copyroom', def.lines[k]?.[0]); };
const fx = (G, n, p, o) => { if (!G.headless) G.fx?.spawn?.(n, p, o || {}); };
const sfx = (G, n, o) => { if (!G.headless) G.sfx?.(n, o || {}); };
function headPos(e) { const w = e.rig?.userCopier; if (!w) { const p = pos(e), y = e.yaw || 0; return { x: p.x + Math.sin(y) * 1.1, y: .6, z: p.z + Math.cos(y) * 1.1 }; } w.userData.head.updateWorldMatrix(true, false); const m = w.userData.head.matrixWorld.elements; return { x: m[12], y: m[13], z: m[14] }; }
function paper(G, x, y, z, n, sp, up, dir, spread, life) { const e = G.emp; if (HL || !e) return; (G._collettePaper ||= new CP.Paper(G.scene)).emit(x, y, z, n, sp, up, dir, spread, life); }

// ---------- the scan: she only knows what everybody could see, the shapes your last attack put on the floor ----------
function record(G, e, s) {
  const r = s.rec; if (!r) return;
  for (const th of G.threats || []) { if (th.atk !== r.atk || r.seen.has(th.uid) || r.seen.size > 40) continue; r.seen.add(th.uid); const k = th.shape; r.n[k] = (r.n[k] || 0) + 1; r.dmg = Math.max(r.dmg, th.dmg || 0); r.r = Math.max(r.r, k === 'proj' ? 0 : th.maxR || th.r || 0); r.len = Math.max(r.len, k === 'line' ? th.len : 0); r.w = Math.max(r.w, k === 'line' ? th.w : 0); }
}
function kindOf(r) {
  if (!r) return 'fall'; const n = r.n, a = (...k) => k.reduce((x, y) => x + (n[y] || 0), 0);
  if (a('proj') >= 2 || a('circle', 'rect') >= 5) return 'planes'; if (a('wave', 'ring')) return 'ring'; if (a('line', 'body')) return 'charge'; if (a('arc')) return 'sweep'; return 'fall';
}

// one printed attack. The page on the floor (mint, then white) is exactly where the sheet comes down.
function printCopy(G, e, s) {
  const b = G.boss; if (!b) return; const p = pos(e), r = s.rec, kind = kindOf(r), again = !!(r && s.last === r.atk?.id); s.gen = again ? s.gen + 1 : 0; s.last = r?.atk?.id || null;
  const q = Math.pow(.55, s.gen), dx = b.pos.x - p.x, dz = b.pos.z - p.z, d = Math.hypot(dx, dz) || 1, yaw = Math.atan2(dx, dz), base = { t: 0, kind, q, yaw, hit: false, name: r?.atk?.name || 'ATTACK' };
  if (again) bark(G, 'copyofcopy'); G.bus?.emit('copied', { emp: e, atk: r?.atk || null, kind, gen: s.gen });
  const mk = (o, delay, dmg) => { const th = { x: p.x, z: p.z, yaw, r: 2, r0: 0, angle: 2, len: 4, w: 2.9, delay, hitAt: (G.t || 0) + delay, born: G.t || 0, dmg, kind: 'copy', ...o }; const c = { ...base, th, delay, dmg, mark: G.combat?.tele?.add(th, MINT, { alpha: 1 }) }; s.copies.push(c); if (!HL && !G.headless) dressCopy(G, e, c); return c; };
  if (kind === 'planes') { for (let i = 0; i < 7; i++) s.copies.push({ ...base, kind: 'plane', delay: .25 + i * .13, i, dmg: 6 * q }); }
  else if (kind === 'ring') { mk({ shape: 'circle', x: p.x, z: p.z, r: 6.2 }, 1.25, 22 * q); }
  else if (kind === 'charge') { mk({ shape: 'line', len: 15, w: 2.6 }, 1.05, 28 * q); }
  else if (kind === 'sweep') { mk({ shape: 'arc', r: 5.4, angle: 2.7 }, 1.0, 24 * q); }
  else { const L = 4.6; mk({ shape: 'line', x: b.pos.x - Math.sin(yaw) * L * .5, z: b.pos.z - Math.cos(yaw) * L * .5, len: L, w: 3.7 }, 1.15, 30 * q); }
}
function dressCopy(G, e, c) {
  const k = c.kind === 'fall' ? 1.28 : c.kind === 'charge' ? .9 : c.kind === 'sweep' ? 1.1 : .92, m = CP.makeCutout(k); c.m = m; const mt = m.userData.mesh.material; mt.opacity = 1; const f = .55 + .45 * c.q; mt.color.setRGB(1, 1, 1); mt.emissiveIntensity = .32 * f; mt.alphaTest = .35; if (c.q < 1) mt.color.setRGB(1.25, 1.25, 1.22);
  m.position.set(c.th.x, .02, c.th.z); m.rotation.y = c.yaw; m.userData.shape(.7, .01); G.scene.add(m);
  if (c.kind === 'ring') { c.more = []; for (let i = 1; i < 6; i++) { const x = CP.makeCutout(k); x.position.set(c.th.x, .02, c.th.z); x.rotation.y = c.yaw + i * Math.PI / 3; x.userData.shape(.7, .01); G.scene.add(x); c.more.push(x); } }
}
const endCopy = (G, c) => { if (c.mark && !c.fired) G.combat?.tele?.fire(c.mark, true); for (const m of [c.m, ...(c.more || [])]) if (m) { m.removeFromParent(); m.userData.mesh.geometry.dispose(); m.userData.mesh.material.dispose(); } c.m = null; c.more = null; };
function strikeBoss(G, e, c) {
  const b = G.boss, r = (b.radius || .95) * .5, spin = Math.abs(b.spinRate || 0) > 3;
  if (!G.combat.contains(c.th, b.pos.x, b.pos.z, r)) { G.bus?.emit('copyMiss', { emp: e }); return; }
  if (spin) { c.shred = true; paper(G, b.pos.x, 1.6, b.pos.z, 26, 8, 5); sfx(G, 'paper_tear', { pos: b.pos }); G.bus?.emit('shred', { emp: e }); G.shake?.(.2, .2); return; }
  G.combat.hurtBoss(c.dmg, { move: { id: 'copy', name: 'COPY THAT', poise: 26 }, emp: e, pos: { x: b.pos.x, y: 1.5, z: b.pos.z }, heavy: true }); c.hit = true; G.hitstop?.(.09); G.shake?.(.5, .3);
}
function updateCopies(G, e, s, dt) {
  for (let i = s.copies.length - 1; i >= 0; i--) {
    const c = s.copies[i]; c.t += dt; const k = clamp(c.t / c.delay, 0, 1);
    if (c.kind === 'plane') {
      if (c.t >= c.delay) { s.copies.splice(i, 1); if (!alive(e)) continue; const h = headPos(e), b = G.boss, a = c.yaw + (c.i - 3) * .3, o = { from: { x: h.x, y: Math.max(1.1, h.y + .3), z: h.z }, vel: { x: Math.sin(a) * 11, y: 1.6, z: Math.cos(a) * 11 }, r: .32, dmg: c.dmg, homing: 1.35, homeTime: 1.5, life: 3.2, move: { id: 'planes', name: 'COPY THAT', poise: 5 }, color: PAPER, mesh: HL ? undefined : CP.makePlane, onHit: () => paper(G, b.pos.x, 1.5, b.pos.z, 3, 3, 2), onStep: q => { if (Math.abs(b.spinRate || 0) > 3 && (q.pos.x - b.pos.x) ** 2 + (q.pos.z - b.pos.z) ** 2 < 6) { q.life = -1; paper(G, q.pos.x, q.pos.y, q.pos.z, 4, 5, 3); } } }; G.combat?.shootBoss?.(e, o); sfx(G, 'paper_whip', { pos: h, vol: .5, rate: 1 + c.i * .05 }); }
      continue;
    }
    if (c.m) animCopy(G, c, k, dt);
    if (!c.fired && c.t >= c.delay) { c.fired = true; if (c.mark) G.combat.tele.fire(c.mark, false); if (alive(e)) strikeBoss(G, e, c); if (!c.shred) { const th = c.th, f = c.kind === 'fall' ? th.len * .5 : c.kind === 'charge' ? th.len * .8 : 0, x = th.x + Math.sin(th.yaw) * f, z = th.z + Math.cos(th.yaw) * f; paper(G, x, .3, z, c.kind === 'ring' ? 40 : 16, 7, 4); fx(G, 'dust', { x, y: .05, z }, { r: 2.4, color: PAPER }); sfx(G, 'paper_slap', { pos: { x, y: 0, z } }); G.shake?.(.3, .22); } }
    if (c.t > c.delay + (c.shred ? .12 : 1.5)) { endCopy(G, c); s.copies.splice(i, 1); }
  }
}
function animCopy(G, c, k, dt) {
  const m = c.m, H = m.userData.H, up = clamp(k / .5, 0, 1), sh = m.userData.shape, after = c.fired ? clamp((c.t - c.delay) / 1.5, 0, 1) : 0, fade = after > .75 ? 1 - (after - .75) * 4 : 1;
  const wob = Math.sin(c.t * 16) * .12 * (1 - k);
  if (c.kind === 'fall') { const f = clamp((k - .68) / .32, 0, 1), a = f * f * f; m.rotation.set(0, c.yaw, 0, 'YXZ'); m.rotation.x = -.16 * ez(clamp((k - .35) / .3, 0, 1)) * (1 - f) + a * Math.PI / 2; sh(c.fired ? .03 : (1 - up) * 1.2 + wob - .55 * Math.sin(f * Math.PI), Math.max(.01, ez(up))); m.position.y = .03; }
  else if (c.kind === 'charge') { const f = clamp((k - .72) / .28, 0, 1), d = f * f * c.th.len * .86; m.position.x = c.th.x + Math.sin(c.yaw) * (.7 + d); m.position.z = c.th.z + Math.cos(c.yaw) * (.7 + d); m.rotation.set(-.3 * Math.sin(clamp((k - .4) / .32, 0, 1) * Math.PI) + (f > 0 ? .28 : 0) + after * 1.28, c.yaw, 0, 'YXZ'); sh((1 - up) * 1.2 + wob - f * .9 * (1 - after), Math.max(.01, ez(up))); if (f > 0 && !c.fired) paper(G, m.position.x, .8, m.position.z, 1, 3, 2); }
  else if (c.kind === 'sweep') { const f = clamp((k - .7) / .3, 0, 1), a = c.yaw + 1.35 - ez(f) * 2.7; m.rotation.set(1.32, a, 0, 'YXZ'); m.position.y = .55; sh(-.5 + wob + f * .9, Math.max(.01, ez(up)) * 1.05); }
  else { const all = [m, ...(c.more || [])], f = clamp((k - .7) / .3, 0, 1); all.forEach((x, i) => { x.rotation.set(-.12 * up * (1 - f) + f * f * Math.PI / 2, c.yaw + i * Math.PI / 3 + (1 - up) * 1.4, 0, 'YXZ'); x.position.y = .03 + i * .006; x.userData.shape((1 - up) * 1.3 + wob - .5 * Math.sin(f * Math.PI), Math.max(.01, ez(up))); }); }
  if (fade < 1) for (const x of [m, ...(c.more || [])]) { x.userData.mesh.material.alphaTest = .02; x.userData.mesh.material.opacity = fade; }
}

// the light that goes over you when she scans: a sheet of mint light, floor to ceiling
let beamGeo = null, beamMat = null;
function beam(G, e, s, k) {
  if (HL || G.headless) return; if (!s.beam) { beamGeo ||= new THREE.PlaneGeometry(1, 4.6).translate(0, 2.3, 0); beamMat ||= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uA: { value: 1 } }, vertexShader: 'varying vec2 v; void main(){v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v; uniform float uA; void main(){ float e=exp(-abs(v.x-.5)*9.); float c=exp(-abs(v.x-.5)*70.); float y=smoothstep(1.,.55,v.y)*(.55+.45*step(.5,fract(v.y*46.))); gl_FragColor=vec4((vec3(.35,1.,.8)*e*.5+vec3(.9,1.6,1.4)*c*1.6)*y*uA,1.); }' }); s.beam = new THREE.Mesh(beamGeo, beamMat); s.beam.frustumCulled = false; G.scene.add(s.beam); }
  const b = G.boss, m = s.beam; if (k < 0 || !b) { m.visible = false; return; } m.visible = true; const p = pos(e), a = Math.atan2(b.pos.x - p.x, b.pos.z - p.z), o = (ez(k) * 2 - 1) * 1.9; m.position.set(b.pos.x + Math.cos(a) * o, 0, b.pos.z - Math.sin(a) * o); m.rotation.y = a; m.scale.set(1.5, 1, 1); beamMat.uniforms.uA.value = Math.sin(clamp(k, 0, 1) * Math.PI) ** .4 * 1.3;
}

// ---------- look ----------
function look(G, rig) {
  rig.dress({
    height: 1.84, build: .72, fem: .75, age: .5, skin: '#b9805e', hair: { style: 'bun', color: '#4a3b36' }, brows: '#3a2d29', eyes: '#5b6b4a', glasses: { style: 'square', color: '#20242a' },
    top: { type: 'shirt', color: '#e9e4d4', inner: '#ffffff', pattern: 'plain', sleeves: 'rolled', tie: '#1c6b5a' }, bottom: { type: 'trousers', color: '#2c3038' }, shoes: { type: 'boots', color: '#1b1a1a' }, lanyard: '#1c9c7c', badge: { name: 'COLLETTE', title: 'COPY ROOM' },
  });
  rig.curl?.('R', .92);
  if (HL || G.headless) return;
  if (rig.userCopier) rig.userCopier.removeFromParent();
  const w = CP.makeCopier(); rig.gripR.add(w); rig.userCopier = w;
  apron(rig);
}
let apronTex = null;
function apron(rig) { // work apron, toner on it, pens and a staple gun
  if (rig.apron) { for (const m of rig.apron) m.removeFromParent(); } const s = rig.scale || 1;
  if (!apronTex) { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#1d3f4a'; g.fillRect(0, 0, 256, 256); g.globalAlpha = .12; for (let i = 0; i < 256; i += 3) { g.fillStyle = i % 2 ? '#000' : '#7fb0b8'; g.fillRect(0, i, 256, 1); g.fillRect(i, 0, 1, 256); } g.globalAlpha = 1; for (let i = 0; i < 26; i++) { const x = Math.random() * 256, y = 40 + Math.random() * 216, r = 6 + Math.random() * 34, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(8,8,12,.55)'); q.addColorStop(1, 'rgba(8,8,12,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); } g.strokeStyle = '#d8c9a0'; g.setLineDash([5, 4]); g.lineWidth = 1.6; g.strokeRect(7, 7, 242, 242); g.strokeRect(60, 150, 136, 74); apronTex = new THREE.CanvasTexture(c); apronTex.colorSpace = THREE.SRGBColorSpace; }
  const mat = new THREE.MeshStandardMaterial({ map: apronTex, roughness: .82, side: THREE.DoubleSide }), mk = (rt, rb, h, th) => { const g = new THREE.CylinderGeometry(rt * s, rb * s, h * s, 18, 1, true, -th / 2, th); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.scale.z = .74; return m; };
  const bib = mk(.182, .196, .30, 1.7), skirt = mk(.2, .245, .50, 2.5); bib.position.set(0, .02 * s, .018 * s); skirt.position.set(0, -.15 * s, .012 * s); rig.j.chest.add(bib); rig.j.hips.add(skirt); rig.apron = [bib, skirt];
}

// ---------- every frame ----------
function onUpdate(G, e, dt) {
  const s = S(e), rig = e.rig; record(G, e, s); updateCopies(G, e, s, dt); 
  if (e.cur && e.cur !== s.cur) { s.cur = e.cur; const ty = e.cur.m.type; if (ty === 'heavy' || ty === 'jump') { s.tray = Math.max(0, s.tray - 1); s.swings++; } }
  if (s.busy && e.state !== 'script') { s.busy = null; s.scan = -1; beam(G, e, s, -1); }                                   // somebody knocked it out of her hands
  if (s.burst) { s.burst = 0; e.stagger?.(1.5, { anim: 'guardbreak' }); }
  const w = rig?.userCopier; if (!w) return; const u = w.userData, h = headPos(e), vx = (h.x - s.px) / Math.max(dt, .004), vy = (h.y - s.py) / Math.max(dt, .004), vz = (h.z - s.pz) / Math.max(dt, .004), sp = Math.min(40, Math.hypot(vx, vy, vz)); s.px = h.x; s.py = h.y; s.pz = h.z;
  if (!u.cord.parent && e.root?.parent) { G.scene.add(u.cord, u.plug); } u.tick(dt);
  // lid flaps with the swing, wide open while scanning, chattering in a jam
  const want = s.scan >= 0 ? 1.55 : s.jam ? .35 + Math.sin((G.rt || G.t || 0) * 38) * .12 : clamp(sp * .045, 0, .9); s.lidV += ((want - s.lidA) * 160 - s.lidV * 13) * Math.min(dt, .03); s.lidA = clamp(s.lidA + s.lidV * Math.min(dt, .03), 0, 1.9); u.lid.rotation.x = -s.lidA;
  const sk = s.scan >= 0 ? s.scan : ((G.t || 0) * .5) % 1; u.bar.position.z = -.33 + .66 * (s.scan >= 0 ? ez(sk) : .5 - .5 * Math.cos(sk * 6.283)); const hot = s.scan >= 0 ? 1 : s.jam ? .08 : .3; u.bar.material.opacity = hot; u.glass.material.emissiveIntensity = s.scan >= 0 ? 2.6 : .12;
  u.tray.position.z += ((s.jam ? .24 : .02) - u.tray.position.z) * Math.min(1, dt * 12);
  const bl = ((G.t || 0) * 3 | 0) % 2; u.lcd(s.jam ? (bl ? 'PAPER\nJAM' : ' ') : s.scan >= 0 ? 'COPYING' : s.tray <= 1 ? 'LOW\nPAPER' : 'TRAY 2\n' + '|'.repeat(s.tray), s.jam ? '#ffd9d2' : s.tray <= 1 ? '#ffd36b' : '#9dffcf', s.jam ? '#a3170d' : s.tray <= 1 ? '#3a2a06' : '#0b2a20');
  if (sp > 9 && rnd(G) < dt * 16) paper(G, h.x, h.y, h.z, 1, 2.5, 1.5, [vx * .03, vz * .03]);
  if (s.jam) { s.smoke -= dt; if (s.smoke <= 0) { s.smoke = .16; fx(G, 'smoke', { x: h.x, y: h.y + .3, z: h.z }, { color: 0x15161a, r: .4 }); if (rnd(G) < .4) fx(G, 'sparks', { x: h.x, y: h.y, z: h.z }, { n: 4, color: 0xffc46b }); } }
}

// ---------- what she does with her hands (moves with run(): the body plays them, one yield = one tick, a real hit ends them) ----------
const turn = (G, e, dt, r) => { const b = G.boss.pos, p = e.pos; e.yaw += clamp(wrap(Math.atan2(b.x - p.x, b.z - p.z) - e.yaw), -r * dt, r * dt); };
// COPY THAT: .75 s of scanning (you see the light go over you), she slams the machine down, and out comes your own attack.
function* copyThat(G, e) {
  const s = S(e); s.busy = 'copy'; bark(G, 'copy'); e.play('cp_scan', .8); sfx(G, 'copier_scan', { pos: e.pos }); G.bus?.emit('scan', { emp: e, atk: s.rec?.atk });
  for (let t = 0; t < .75;) { const dt = (yield) || 1 / 60; t += dt; turn(G, e, dt, 6); s.scan = clamp(t / .75, 0, 1); beam(G, e, s, s.scan); }
  s.scan = -1; beam(G, e, s, -1); e.play('cp_print', 1.0); for (let t = 0; t < .24;) t += (yield) || 1 / 60;
  const h = headPos(e); fx(G, 'slam', { x: h.x, y: 0, z: h.z }, { r: 1.3, color: MINT }); G.shake?.(.28, .2); sfx(G, 'copier_slam', { pos: h }); paper(G, h.x, .5, h.z, 10, 4, 4); printCopy(G, e, s); s.tray = Math.max(0, s.tray - 2); s.nextCopy = (G.t || 0) + 9 + rnd(G) * 5;
  for (let t = 0; t < .62;) t += (yield) || 1 / 60; s.busy = null;
}
// PAPER JAM: she looks at it. She kicks it. One. Two. Three. Everybody who ever worked anywhere knows this dance.
function* unjam(G, e) {
  const s = S(e); s.busy = 'jam'; e.play('cp_jam', JAMT + .12); let t = 0, k = 0;
  while (t < JAMT) { const dt = (yield) || 1 / 60; t += dt; if (k < 3 && t > J0 + k * JK + .25) { k++; s.kick = k; const h = headPos(e); fx(G, 'sparks', h, { n: 7, color: 0xffc46b }); sfx(G, 'copier_kick', { pos: h, rate: .94 + k * .08 }); s.lidV += 26; paper(G, h.x, h.y + .2, h.z, 1 + k * 2, 2, 3); G.shake?.(.08, .1); } }
  s.jam = 0; s.tray = TRAY; s.busy = null; bark(G, 'clear'); sfx(G, 'copier_ding', { pos: e.pos }); const h = headPos(e); paper(G, h.x, h.y + .3, h.z, 8, 3, 5); G.bus?.emit('unjam', { emp: e });
}
// one decision of hers. The reflexes (seeing, dodging) run underneath, see ai.js
function* brain(G, e, AI) {
  const s = S(e), t = G.t || 0, g = AI.gap();
  if (s.tray <= 0 && !s.jam) { s.jam = 1; s.jamAt = t; bark(G, 'jam'); G.bus?.emit('jam', { emp: e }); sfx(G, 'copier_jam', { pos: e.pos }); }
  if (s.jam) { // get away first if he's close, that's what a good player does. But not for ever: a jammed machine is no weapon
    if (g < 6 && t - s.jamAt < 2.4 || AI.untilBlow() < 1.1 && t - s.jamAt < 5) { yield* AI.retreat(9, { max: .45 }); return; }
    yield* AI.move('unjam'); return;
  }
  if (s.tray === 1 && g > 8 && !G.boss.atk && rnd(G) < .4) { s.jam = 1; s.jamAt = t - 3; return; }      // one sheet left and nobody near: she clears it now
  if (t > s.nextCopy && s.rec && s.tray >= 2 && g > 1.8 && g < 10 && e.st > 34 && (AI.opening() > .5 || AI.untilBlow() > 1.1)) { yield* AI.move('copythat'); return; }
  yield* AI.default();
}

const def = {
  id: 'copyroom', order: 8, name: 'COLLETTE STAPLER', title: 'Copy Room', years: 14, dept: 'Reprographics',
  hp: 100, stamina: 110, heals: 4, forces2: true, voice: 'matilda', how: 'deadpan, tired, dry',
  blurb: 'Hyperarmor. Trades. Paper jams.', hint: 'Small hits do not stop her swing. Wait for the paper jam. She copies your LAST attack: end on a harmless one.',
  colors: { main: 0x1d3f4a, accent: MINT, cloth: 0x1d3f4a },
  skill: { react: .25, dodge: .72, greed: .42, spacing: 3.4, aggression: .74, whiff: .1, learn: .5 },
  moves: [
    { id: 'staple', name: 'STAPLE', type: 'light', range: 1.8, windup: .3, active: .1, recover: .32, dmg: 11, stamina: 14, chain: 'landscape', anim: 'thrust', lunge: 1.1, w: .8 },
    { id: 'landscape', name: 'LANDSCAPE', type: 'heavy', starter: true, range: 2.3, windup: .52, active: .14, recover: .46, dmg: 20, stamina: 20, chain: 'portrait', anim: 'heavy', lunge: 1.4, armor: true, w: 1 },
    { id: 'portrait', name: 'PORTRAIT', type: 'heavy', starter: true, range: 2.2, windup: .6, active: .13, recover: .66, dmg: 25, stamina: 24, anim: 'slam', lunge: 1.2, armor: true, w: .7 },
    { id: 'collate', name: 'COLLATE', type: 'heavy', range: 2.3, windup: .46, active: .42, recover: .6, dmg: 13, hits: 2, stamina: 26, chain: 'portrait', anim: 'spin', lunge: 2.2, armor: true, w: .7 },
    { id: 'enlarge', name: 'ENLARGE', type: 'jump', min: 3, range: 2.2, windup: .56, active: .14, recover: .72, dmg: 27, stamina: 28, anim: 'jump', lunge: 5.6, armor: true, w: .9, cd: 5 },
    { id: 'copythat', name: 'COPY THAT', type: 'special', min: 1.5, range: 11, windup: .75, active: .1, recover: .6, dmg: 30, stamina: 22, w: 0, when: () => 0, *run(G, e) { yield* copyThat(G, e); } },
    { id: 'unjam', name: 'PAPER JAM', type: 'util', range: 1, windup: 1.6, active: .1, recover: .1, dmg: 0, stamina: 0, w: 0, when: () => 0, *run(G, e) { yield* unjam(G, e); } },
  ],
  anim: { stance: 'heavy', slouch: .3, energy: .7 },
  look, brain, update: onUpdate,
  viewUpdate(G, e, dt) { onUpdate(G, e, dt); },
  onBossAttack(G, e, d) { const s = S(e), a = d?.atk; if (!a) return; s.rec = { atk: a, seen: new Set(), n: {}, dmg: 0, r: 0, len: 0, w: 0, t: G.t || 0 }; },
  // small hits don't stop a swing or a scan, everything from 30 up does. Catch her at the jam and the machine blows up in her hands.
  onHurt(G, e, dmg, o) {
    const s = S(e), p = e.pos;
    if (s.busy === 'jam') { s.jam = 0; s.tray = 3; s.busy = null; s.burst = 1; bark(G, 'jamhit'); const h = headPos(e); paper(G, h.x, h.y + .2, h.z, 46, 8, 7); fx(G, 'explosion', h, { r: 1.6, color: 0x22242a }); sfx(G, 'copier_burst', { pos: h }); G.bus?.emit('jamBurst', { emp: e }); G.shake?.(.5, .35); return dmg * 1.35; }
    if (dmg < 30 && (s.busy === 'copy' || e.state === 'attack' && e.cur?.m.armor)) { o.noStagger = s.busy === 'copy' || o.noStagger; s.saved++; G.bus?.emit('armor', { emp: e }); fx(G, 'sparks', { x: p.x, y: 1.3, z: p.z }, { n: 10, color: 0xffb347 }); sfx(G, 'armor_clank', { pos: p }); e.rig?.flash?.('#ffb347', .9); }
    return dmg;
  },
  onDeath(G, e) { const s = S(e), h = headPos(e); s.scan = -1; beam(G, e, s, -1); for (const c of s.copies) endCopy(G, c); s.copies.length = 0; G._colletteDead = { t: 0, e }; paper(G, h.x, h.y + .2, h.z, 40, 7, 8, null, 1, 16); },
  end(G, e) { cleanup(G, e); },
  lines: {
    enter: ['I printed the layoff list. Double-sided. I am on both sides.', 'The lift was full. I took the stairs. With the copier.', 'You wanted one copy of the layoffs. I kept the original.'],
    hit: ['That leaves a toner stain.', 'I have moved heavier filing cabinets.', 'Noted. In triplicate.'],
    land: ['Collated.', 'Stapled.', 'Filed.'],
    dodge: ['Wrong tray.', 'Not on letterhead.', 'Try landscape.'],
    heal: ['Adding toner.', 'Warming up. Please wait.', 'Refilling tray two.'],
    exhausted: ['Low on toner.', 'Entering power save.'],
    lowhp: ['Replace unit soon. I am the unit.'],
    taunt: ['It was never broken. You just never read the display.', 'Somebody kicked this machine in ninety six. I know who.', 'Nobody thanks the copy room.', 'I have read everything you ever printed. Twice.'],
    phase2: ['That is a paperclip. I have a drawer full of you.'],
    die: ['Out of paper.', 'Please call service.'],
    win: ['Good morning. Everyone take one and pass it on.', 'My first act as chief executive. Colour printing is back.'],
    copy: ['Copy that.', 'I will need one of those.', 'Nice original.'],
    copyofcopy: ['Copy of a copy. The quality suffers.'],
    jam: ['Paper jam. Tray two.', 'Not now. Not now.', 'It says there is no paper. There is paper.'],
    clear: ['There. Fixed.'],
    jamhit: ['Not the rollers!'],
  },
};
function cleanup(G, e) { const s = e._cp; if (s) { for (const c of s.copies) endCopy(G, c); s.copies.length = 0; if (s.beam) { s.beam.removeFromParent(); s.beam = null; } } const u = e.rig?.userCopier?.userData; if (u) { u.cord.removeFromParent(); u.plug.removeFromParent(); } }
export default def;
