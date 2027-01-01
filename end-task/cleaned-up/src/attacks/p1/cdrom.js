// INSERT DISC (light + sideways) - S28.
// A CD drive slides out of the armrest, he swings, three discs go: one straight, two curl in from the flanks, and the last one
// is SCRATCHED: it skips in mid-air, then comes. They hit walls, ricochet, and hang behind the employee as spinning saws.
// Press again = EJECT: they all fly home to the tray, through whoever stands between them and you. The scratched one skips on the way back too.
// Every ~10th throw there's a mug on the tray. It is not a cup holder.
import * as THREE from 'three';
import { makeDisc, makeTrail, makeLaser, LASER_POINTS } from './_cdrom_disc.js';

const TAU = Math.PI * 2, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, k) => a + (b - a) * k;
const R = 0.95, PARK = 4.6, FLY_Y = 1.05, HOME_V = 19;
// beats (notes/DESIGN.md 4): T, T+.42 = where the first roll ends, T+1.1 = the panic roll. Release -> first hit .28 + the way there
const CD = { arrive: [0, 0.42, 1.1], dmg: [13, 13, 15], homeDmg: [14, 14, 16], why: ['STOOD IN THE LINE', 'ROLLED AWAY', 'PANIC ROLL'] };

// ───────── state per game (several games can run side by side in the headless sim)
const st = G => G._cdrom || (G._cdrom = { discs: [], n: 0, throws: 0, homes: 0 });
const alive = (G, S) => { const P = G.combat && G.combat.projs; if (P) for (let i = S.discs.length - 1; i >= 0; i--) if (!P.includes(S.discs[i].p) || S.discs[i].p.ended) S.discs.splice(i, 1); return S.discs; };

// ───────── paths: [x, z, length] × n. A curve to the target, then straight on, bouncing off the walls
function trace(G, out, x, z, yaw, bend, tx, tz, run) {
  const lx = G.arena.hx - 0.7, lz = G.arena.hz - 0.7, P = out.pts; let n = 0, len = 0, px = x, pz = z;
  const add = (a, b) => { len += Math.hypot(a - px, b - pz); px = a; pz = b; P[n * 3] = a; P[n * 3 + 1] = b; P[n * 3 + 2] = len; n++; };
  const d = Math.max(1.5, Math.hypot(tx - x, tz - z));
  add(clamp(x, -lx, lx), clamp(z, -lz, lz));
  let dx = (tx - x) / d, dz = (tz - z) / d; const N = bend ? 22 : 6;
  const cx = x + Math.sin(yaw + bend) * d * 0.82, cz = z + Math.cos(yaw + bend) * d * 0.82;
  for (let i = 1; i <= N; i++) { const k = i / N, a = (1 - k) * (1 - k), b = 2 * k * (1 - k), c = k * k;
    if (bend) add(clamp(a * x + b * cx + c * tx, -lx, lx), clamp(a * z + b * cz + c * tz, -lz, lz)); else add(clamp(lerp(x, tx, k), -lx, lx), clamp(lerp(z, tz, k), -lz, lz)); }
  out.cross = len; out.bounces.length = 0;
  if (bend) { dx = tx - cx; dz = tz - cz; const q = Math.hypot(dx, dz) || 1; dx /= q; dz /= q; }
  let left = run;
  while (left > 0.05 && n < LASER_POINTS - 8) {
    const sx = dx > 1e-4 ? (lx - px) / dx : dx < -1e-4 ? (-lx - px) / dx : 1e9, sz = dz > 1e-4 ? (lz - pz) / dz : dz < -1e-4 ? (-lz - pz) / dz : 1e9;
    const s = Math.max(0, Math.min(sx, sz)), go = Math.min(left, s), m = Math.max(1, Math.ceil(go / 2));
    const ox = px, oz = pz; for (let i = 1; i <= m && n < LASER_POINTS; i++) add(ox + dx * go * i / m, oz + dz * go * i / m);
    left -= go; if (go >= s - 1e-4) { if (sx < sz) dx = -dx; else dz = -dz; out.bounces.push(len); left = Math.max(left, 2.2); if (out.bounces.length > 2) break; }
  }
  out.n = n; out.len = len; out.k = 0; return out;
}
const newPath = () => ({ pts: new Float32Array(LASER_POINTS * 3), n: 0, len: 0, cross: 0, bounces: [], k: 0 });
function at(path, s, o) { const P = path.pts; let k = path.k; while (k > 0 && P[k * 3 + 2] > s) k--; while (k < path.n - 2 && P[k * 3 + 5] < s) k++; path.k = k;
  const a = P[k * 3 + 2], b = P[k * 3 + 5], f = b > a ? clamp((s - a) / (b - a), 0, 1) : 1; o.x = lerp(P[k * 3], P[k * 3 + 3], f); o.z = lerp(P[k * 3 + 1], P[k * 3 + 4], f); return o; }

// ───────── what you see (built once, reused for ever)
let vis = null;
export function visuals(G) {
  if (vis) return vis;
  const discs = [makeDisc(1.05, 0), makeDisc(1.05, 1), makeDisc(1.05, 2)], trails = [makeTrail(1.8), makeTrail(1.8), makeTrail(1.8)], laser = makeLaser();
  for (const t of trails) { t.visible = false; G.scene.add(t); } G.scene.add(laser);
  // the drive: beige, 52x, a tray that comes out
  const drive = new THREE.Group(), beige = new THREE.MeshStandardMaterial({ color: 0xd8cfb4, roughness: 0.55, metalness: 0.02 }), dark = new THREE.MeshStandardMaterial({ color: 0x1b1a18, roughness: 0.5 });
  const led = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 2.6, 0.5) }), box = (w, h, d, m, x, y, z, p = drive) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
  box(0.5, 0.34, 1.5, beige, 0, 0, 0); box(0.03, 0.09, 1.36, dark, 0.245, 0.03, 0); box(0.04, 0.05, 0.16, beige, 0.26, -0.1, -0.52); const l = box(0.03, 0.045, 0.1, led, 0.262, -0.1, 0.45);
  const tray = new THREE.Group(); drive.add(tray);
  const sh = new THREE.Shape(); sh.moveTo(-0.2, -0.66); sh.lineTo(1.05, -0.66); sh.quadraticCurveTo(1.32, -0.66, 1.32, -0.4); sh.lineTo(1.32, 0.4); sh.quadraticCurveTo(1.32, 0.66, 1.05, 0.66); sh.lineTo(-0.2, 0.66); sh.closePath();
  const slot = new THREE.Path(); slot.absarc(0.62, 0, 0.17, 0, TAU, true); sh.holes.push(slot);
  const tg = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 14 }); tg.rotateX(Math.PI / 2);
  const tm = new THREE.Mesh(tg, beige); tm.castShadow = true; tray.add(tm);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.018, 6, 48), dark); ring.rotation.x = Math.PI / 2; ring.position.set(0.62, 0.012, 0); tray.add(ring);
  // the mug
  const mug = new THREE.Group(), white = new THREE.MeshStandardMaterial({ color: 0xf3efe4, roughness: 0.25 }), brown = new THREE.MeshStandardMaterial({ color: 0x2a1408, roughness: 0.08 });
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.33, 0.72, 28, 1, true), white); cup.material.side = THREE.DoubleSide; cup.position.y = 0.36; mug.add(cup);
  const cof = new THREE.Mesh(new THREE.CircleGeometry(0.345, 28), brown); cof.rotation.x = -Math.PI / 2; cof.position.y = 0.62; mug.add(cof);
  const ear = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.05, 10, 24, Math.PI), white); ear.position.set(0.35, 0.36, 0); ear.rotation.z = -Math.PI / 2; mug.add(ear);
  mug.traverse(o => { if (o.isMesh) o.castShadow = true; }); mug.visible = false; tray.add(mug); mug.position.set(0.62, 0.02, 0);
  drive.visible = false; G.scene.add(drive);
  return (vis = { discs, trails, laser, drive, tray, led: l, mug, spin: [0, 0, 0], nrm: [new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 1, 0)] });
}
const Z = new THREE.Vector3(0, 0, 1), Q = new THREE.Quaternion(), N = new THREE.Vector3(), W = { x: 0, z: 0 };
function orient(v, i, nx, ny, nz, spin, dt, quick = 9) {          // n = where the printed side looks
  N.set(nx, ny, nz).normalize(); v.nrm[i].lerp(N, clamp(dt * quick, 0, 1)); if (v.nrm[i].lengthSq() < 0.01) v.nrm[i].set(0.3, 1, 0); v.nrm[i].normalize();
  v.spin[i] = (v.spin[i] + spin * dt) % TAU; const m = v.discs[i]; m.quaternion.setFromUnitVectors(Z, v.nrm[i]).multiply(Q.setFromAxisAngle(Z, v.spin[i]));
}

// ───────── one disc in the air. The engine moves it, this decides where
function step(G, D, dt) {
  const p = D.p, S = D.S, b = G.boss, v = vis; if (!(dt > 0)) return; D.t += dt; let hot = 0, skip = 0, y = FLY_Y;
  if (!b || b.phase !== 1 || b.state === 'dead' || b.state === 'transform') { p.kill(); burst(G, D); return; }
  if (D.mode === 'wait') { if ((D.wait -= dt) > 0) { p.life = 9; return; } D.mode = 'fly'; D.t = 0; if (!G.headless) { v.trails[D.i].userData.reset(); v.trails[D.i].visible = true; v.discs[D.i].visible = true; } G.sfx?.('cd-fly', { pos: p.pos, rate: 0.94 + D.i * 0.07, vol: 0.9 }); }
  let tx = p.pos.x, tz = p.pos.z;
  if (D.mode === 'fly') {
    if (D.skipAt && D.s >= D.skipAt && D.sk < D.skT) {             // s-s-s-scratched
      if (!D.sk) G.sfx?.('cd-skip', { pos: p.pos }); D.sk += dt; skip = 1; const beat = (D.sk / 0.105) % 1; at(D.path, D.skipAt + beat * 0.62 - 0.2, W); tx = W.x; tz = W.z; hot = 0.5;
    } else {
      const over = D.s > D.path.cross ? 1 : 0, left = D.path.len - D.s, v0 = D.speed * (D.sk ? 1.5 : 1);
      D.s += (over ? Math.min(v0, 3 + left * 4.5) : v0) * dt; at(D.path, D.s, W); tx = W.x; tz = W.z; hot = over ? 0.25 : 0.7;
      while (D.b < D.path.bounces.length && D.s >= D.path.bounces[D.b]) { D.b++; bounce(G, D, tx, tz); }
      if (left < 0.08) { D.mode = 'park'; D.t = 0; p.hit = false; p.dmg = 10; D.park = { x: tx, z: tz }; G.sfx?.('cd-hover', { pos: p.pos, vol: 0.4 }); if (S.eject) recallOne(G, D, 0); }
    }
  } else if (D.mode === 'park') {                                    // a saw that waits
    tx = D.park.x + Math.sin(D.t * 2.1 + D.i * 2) * 0.12; tz = D.park.z + Math.cos(D.t * 1.7 + D.i) * 0.12; y = 1.25 + Math.sin(D.t * 2.6 + D.i) * 0.1;
    if (p.hit && (D.cool = (D.cool || 0) + dt) > 0.9) { p.hit = false; D.cool = 0; }
    hot = 0.15 + 0.12 * Math.sin(D.t * 9); if (D.t > PARK + D.i * 0.32) recallOne(G, D, 0);
  } else if (D.mode === 'tug') {                                     // the tray calls. Whoever stands in between sees the line
    D.wait -= dt; hot = 1; tx += (G.rng() - 0.5) * 0.12; tz += (G.rng() - 0.5) * 0.12; y = 1.3; line(G, D);
    if (D.wait <= 0) { D.mode = 'home'; D.t = 0; p.hit = false; p.dmg = CD.homeDmg[D.i]; p.o.why = 'GREEDY'; D.sk = 0; D.d0 = Math.hypot(b.pos.x - p.pos.x, b.pos.z - p.pos.z); G.sfx?.('cd-recall', { pos: p.pos, rate: 0.95 + D.i * 0.08 }); if (!G.headless) { v.trails[D.i].userData.reset(); } }
  } else if (D.mode === 'home') {
    const dx = b.pos.x - p.pos.x, dz = b.pos.z - p.pos.z, d = Math.hypot(dx, dz) || 1; hot = 1; line(G, D);
    if (D.i === 2 && d < D.d0 * 0.6 && D.sk < 0.42) { if (!D.sk) { G.sfx?.('cd-skip', { pos: p.pos }); D.hx = p.pos.x; D.hz = p.pos.z; } D.sk += dt; skip = 1; const q = ((D.sk / 0.105) % 1) * 0.6 - 0.2; tx = D.hx + dx / d * q; tz = D.hz + dz / d * q; }
    else { const sp = HOME_V * Math.min(1, 0.35 + D.t * 4) * (D.sk ? 1.35 : 1) * dt; tx += dx / d * sp; tz += dz / d * sp; }
    if (d < 1.35) { caught(G, D); return; }
  }
  const inv = 1 / dt; p.vel.set((tx - p.pos.x) * inv, clamp((y - p.pos.y) * inv, -5, 5), (tz - p.pos.z) * inv); p.life = 9;
  if (D.th) D.th.hitAt = Math.max(D.th.hitAt, G.t);
  if (D.mode !== 'fly' || D.s > D.path.cross + 0.6) unthreat(G, D);
  if (G.headless) return;
  const m = v.discs[D.i], u = m.userData.u, tr = v.trails[D.i]; u.uHot.value = lerp(u.uHot.value, hot, 0.3); u.uSkip.value = skip; u.uTime.value = G.t; tr.material.uniforms.uSkip.value = skip;
  const vl = Math.hypot(p.vel.x, p.vel.z) || 1, fx = p.vel.x / vl, fz = p.vel.z / vl;
  if (D.mode === 'park' || D.mode === 'tug') { const a = D.t * 1.3 + D.i * 2.1; orient(v, D.i, Math.sin(a), 0.25, Math.cos(a), 34, dt, 6); tr.visible = D.mode === 'park' && D.t < 0.35; }
  else { const home = D.mode === 'home', bank = home ? 0.3 : [0.15, 0.7, -0.7][D.i], lean = home ? -0.75 : 0.6; orient(v, D.i, fz * bank + fx * lean, -1, -fx * bank + fz * lean, 26, dt); tr.visible = true; }   // the shiny side looks at the player
  if (skip) m.quaternion.multiply(Q.setFromAxisAngle(Z, (G.frame % 5) * 0.9));
  if (tr.visible) { const s = v.nrm[D.i], sx = -fz, sz = fx, k = sx * s.x + sz * s.z; N.set(sx - s.x * k, -s.y * k, sz - s.z * k).normalize(); tr.userData.push(p.pos.x, p.pos.y, p.pos.z, N.x, N.y, N.z); tr.material.uniforms.uK.value = D.mode === 'park' ? Math.max(0, 1 - D.t * 3) : 1; }
}
function bounce(G, D, x, z) {
  D.p.hit = false; const at = { x, y: FLY_Y, z };
  G.sfx?.('cd-ricochet', { pos: at, rate: 0.9 + G.rng() * 0.3 }); G.shake?.(0.12, 0.12);
  if (!G.headless) { G.fx?.spawn?.('disc', at, { dir: { x: -Math.sign(x) * (Math.abs(x) > G.arena.hx - 1.5 ? 1 : 0), z: -Math.sign(z) * (Math.abs(z) > G.arena.hz - 1.5 ? 1 : 0) } }); }
  G.bus?.emit('impact', { x, z, r: 1.3, breaks: true, dmg: 14, atk: D.def, th: { shape: 'circle', x, z, r: 1.3 } });
}
function recallOne(G, D, delay) {
  if (D.mode === 'tug' || D.mode === 'home') return; if (D.mode !== 'park') return; const b = G.boss;
  D.mode = 'tug'; D.wait = 0.42 + delay; D.t = 0; const d = Math.hypot(b.pos.x - D.p.pos.x, b.pos.z - D.p.pos.z), e = G.emp;
  const back = e ? Math.hypot(e.pos.x - D.p.pos.x, e.pos.z - D.p.pos.z) : d;
  threat(G, D, { shape: 'line', x: D.p.pos.x, z: D.p.pos.z, yaw: Math.atan2(b.pos.x - D.p.pos.x, b.pos.z - D.p.pos.z), len: d, w: R * 2 }, D.wait + 0.08 + Math.min(back, d) / HOME_V + (D.i === 2 && back > d * 0.4 ? 0.45 : 0), CD.homeDmg[D.i]);
}
// DISC GOLF: any other blow of yours that lands on a waiting disc bats it straight at him
function golf(G, S) {
  if (S.golf || !G.bus) return; S.golf = true;
  G.bus.on('impact', d => {
    if (!d || !S.discs.length || d.atk?.id === 'cdrom' || d.atk?.phase === 2 || !G.emp || G.emp.hp <= 0 || !G.boss) return;
    for (const D of alive(G, S)) {
      if (D.mode !== 'park') continue; const p = D.p.pos, th = d.th;
      const near = th && th.shape && th.shape !== 'wave' && G.combat.contains ? G.combat.contains(th, p.x, p.z, 1) : Math.hypot(p.x - d.x, p.z - d.z) < (d.r || 2) + 1; if (!near) continue;
      const e = G.emp, vx = e.vel?.x || 0, vz = e.vel?.z || 0, tx = clamp(e.pos.x + vx * 0.3, -G.arena.hx + 1, G.arena.hx - 1), tz = clamp(e.pos.z + vz * 0.3, -G.arena.hz + 1, G.arena.hz - 1);
      trace(G, D.path, p.x, p.z, Math.atan2(tx - p.x, tz - p.z), 0, tx, tz, 6);
      Object.assign(D, { mode: 'wait', wait: 0.3, s: 0, b: 0, t: 0, sk: 0, skT: 0, skipAt: 0, speed: 24, batted: true }); D.p.hit = false; D.p.dmg = 18; D.p.o.why = 'DISC GOLF';
      threat(G, D, { shape: 'line', x: p.x, z: p.z, yaw: Math.atan2(tx - p.x, tz - p.z), len: D.path.len, w: R * 2 }, 0.3 + D.path.cross / 24, 18);
      if (!G.headless) { const L = vis.laser; L.userData.lane(D.i, D.path.pts, D.path.n, 0.5); L.userData.u.uHead.value = 99; L.visible = true; L.userData.u.uK.value = 2.2; G.fx?.spawn?.('disc', p, { dir: { x: tx - p.x, z: tz - p.z } }); }
      G.sfx?.('clang', { pos: p, rate: 1.3 }); G.hitstop?.(0.05); S.batted = (S.batted || 0) + 1; G.bus.emit('secret', { id: 'discgolf', name: 'DISC GOLF' });
    }
  });
}
// what an attentive employee can see before it moves: the red line on the floor
function threat(G, D, g, inSec, dmg) { unthreat(G, D); D.th = { ...g, r: R, born: G.t, hitAt: G.t + inSec, endAt: G.t + inSec + 0.1, delay: inSec, dmg, atk: D.def, kind: 'strike', o: {}, uid: 'cd' + D.i + G.t }; G.threats.push(D.th); }
function unthreat(G, D) { if (D.th) { const i = G.threats.indexOf(D.th); if (i >= 0) G.threats.splice(i, 1); D.th = null; } }
const lp = new Float32Array(6);
function line(G, D) { if (G.headless) return; const b = G.boss, L = vis.laser, p = D.p.pos, d = Math.hypot(b.pos.x - p.x, b.pos.z - p.z); lp[0] = p.x; lp[1] = p.z; lp[2] = 0; lp[3] = b.pos.x; lp[4] = b.pos.z; lp[5] = d; L.userData.lane(D.i, lp, 2, 0.6); L.userData.u.uHead.value = 99; L.userData.u.uTail.value.set(0, 0, 0, 1e5); L.userData.u.uK.value = 1; L.visible = true; L.userData.keep = G.t; }
function caught(G, D) {
  unthreat(G, D); D.p.kill(); const S = D.S; S.homes++; const at = { x: G.boss.pos.x, y: 1.2, z: G.boss.pos.z };
  if (!G.headless) { vis.trails[D.i].visible = false; vis.laser.userData.clear(D.i); G.fx?.spawn?.('sparks', at, { n: 10, color: 0xffd9a0 }); vis.drive.userData.until = G.t + 0.5; }
  G.shake?.(0.16, 0.12); G.boss.flinchDir = 0; if (G.boss.seatHV != null) G.boss.seatHV -= 0.35;
  G.sfx?.('cd-tray', { pos: at, rate: 1.25, vol: 0.8 });
  if (S.homes === 3) { S.eject = false; G.boss.synergy = Math.min(1, (G.boss.synergy || 0) + 0.05); }
}
function burst(G, D) { unthreat(G, D); if (G.headless) return; vis.trails[D.i].visible = false; vis.laser.userData.clear(D.i); G.fx?.spawn?.('glass', D.p.pos, { n: 24, color: 0xd8f0ff }); }

// ───────── the drive on his right armrest
function placeDrive(G, k) { const v = vis, b = G.boss, c = Math.cos(b.yaw), s = Math.sin(b.yaw), d = v.drive; d.visible = true; d.position.set(b.pos.x - c * 1.02 + s * 0.1, 1.16, b.pos.z + s * 1.02 + c * 0.1); d.rotation.y = b.yaw + Math.PI; v.tray.position.x = lerp(-1.1, 0.28, k); v.tray.visible = k > 0.02; }

function* deal(G, b, A, S) {
  const v = G.headless ? null : visuals(G), def = A.def, mug = S.throws > 1 && G.rng() < 0.11; S.throws++; S.homes = 0; S.eject = false;
  const paths = S.paths || (S.paths = [newPath(), newPath(), newPath()]), side = S.throws % 2 ? 1 : -1;
  A.track(2.6); A.pose('windR', 0.4); A.sfx('cd-tray'); A.say(mug ? 'It is not a cup holder.' : G.pick(['Insert disc one.', 'Please insert disc one of thirty-seven.', 'Have you tried our free trial?', 'This one runs by itself.']));
  if (v) { v.mug.visible = mug; for (let i = 0; i < 3; i++) { v.discs[i].visible = !mug; if (!v.discs[i].parent) G.scene.add(v.discs[i]); v.discs[i].userData.u.uSkip.value = 0; v.nrm[i].set(0, 1, 0); } }
  const D = [0, 1, 2].map(i => ({ i, S, def, th: null }));
  let t = 0, lock = 0, held = 0; const T = { x: 0, z: 0 }, WIND = 0.36, LOCK = 0.18, hang = A.windup ? A.windup(WIND, { max: 1.15, keepTrack: true }) : null; let w = hang ? hang.next() : { done: true };
  try {
    while (lock < LOCK) {                                              // tap: .54 s. Hold: the lasers follow until you let go
      const dt = (yield) || 1 / 60; t += dt; if (!w.done) { w = hang.next(dt); held = Math.max(0, t - WIND); } if (w.done) { if (!lock) A.track(0.4); lock += dt; }
      if (!lock || lock <= dt) { const q = A.predict(0.3), m = A.fwd(1.1); T.x = q.x; T.z = q.z; const d = Math.hypot(T.x - b.pos.x, T.z - b.pos.z);
        const yaw = Math.atan2(T.x - b.pos.x, T.z - b.pos.z), bend = clamp(1.15 - d * 0.03, 0.6, 1.1) * side;
        trace(G, paths[0], m.x, m.z, yaw, 0, T.x, T.z, 5.5); trace(G, paths[1], m.x, m.z, yaw, bend, T.x, T.z, 6.5); trace(G, paths[2], m.x, m.z, yaw, -bend, T.x, T.z, 7.5); }
      const rest = Math.max(WIND + LOCK - t, lock ? LOCK - lock : LOCK), far = Math.max(0.1, paths[0].cross / 18);
      if (!mug) for (let i = 0; i < 3; i++) { const h = G.t + rest + far + CD.arrive[i] - 0.05, q = paths[i];
        if (!D[i].th) threat(G, D[i], i ? { shape: 'circle', x: T.x, z: T.z, r: R } : { shape: 'line', x: b.pos.x, z: b.pos.z, yaw: b.yaw, len: q.len, w: R * 2 }, h - G.t, CD.dmg[i]);
        const th = D[i].th; th.hitAt = h; th.endAt = h + 0.1; if (i) { th.x = T.x; th.z = T.z; th.r = R; } else { th.x = b.pos.x; th.z = b.pos.z; th.yaw = Math.atan2(T.x - b.pos.x, T.z - b.pos.z); th.len = q.len; } }
      if (v) { const k = clamp(t / 0.26, 0, 1), e = 1 - (1 - k) ** 3; placeDrive(G, e); v.drive.updateMatrixWorld(); const U = v.laser.userData.u;
        if (!mug) { for (let i = 0; i < 3; i++) { v.laser.userData.lane(i, paths[i].pts, paths[i].n, 0.42); N.set(0.62, 0.07 + i * (0.12 + 0.1 * k), 0).applyMatrix4(v.tray.matrixWorld); v.discs[i].position.copy(N); orient(v, i, 0, 1, 0, 6 + t * 60 + i * 4, dt); v.discs[i].userData.u.uHot.value = lock ? 1 : k * 0.35; }
          U.uHead.value = clamp((t - 0.06) / 0.3, 0, 1) * 40; U.uTail.value.set(0, 0, 0, 1e5); U.uTime.value = G.t; U.uK.value = lock ? 2.1 : 0.85; v.laser.visible = true; v.laser.userData.keep = G.t; }
        if (lock && !v.led.userData.r) v.led.userData.r = 1; }
      if (held > 0.02 && !S.spun) { S.spun = 1; A.sfx('cd-hover', { vol: 0.5 }); }
    }
    S.spun = 0; A.pose('swingR', 0.13); A.track(0); A.shake(0.22, 0.16); if (b.push) b.push(b.yaw, -1.1);
    if (mug) { yield* coffee(G, b, A, v); return; }
    for (let i = 0; i < 3; i++) {
      const q = paths[i], far = Math.max(0.1, paths[0].cross / 18), wait = i * 0.09, arrive = far + CD.arrive[i], X = D[i]; const skT = i === 2 ? 0.42 : 0;
      const P0 = v && v.discs[i].position; Object.assign(X, { path: q, s: 0, b: 0, t: 0, sk: 0, skT, mode: 'wait', wait, skipAt: i === 2 ? q.cross * 0.52 : 0 });
      const air = Math.max(0.09, arrive - wait - skT); X.speed = clamp(i === 2 ? q.cross * (0.52 + 0.48 / 1.5) / air : q.cross / air, 9, 26);
      X.p = A.shoot({ from: { x: q.pts[0], y: P0 ? Math.min(1.5, P0.y) : FLY_Y, z: q.pts[1] }, vel: { x: 0, y: 0, z: 0 }, r: R, dmg: CD.dmg[i], life: 9, pierce: true, align: false, kb: i === 2 ? 6 : 2.5, group: 'cd', gap: 0.34, color: 0xbfe6ff, dispose: false, hitSfx: 'card-hit', why: CD.why[i], mesh: v ? v.discs[i] : undefined, onStep: (p, dt) => step(G, X, dt), onEnd: () => unthreat(G, X) });
      S.discs.push(X); if (X.th) X.th.keep = 1;
    }
    A.strikes++;
    if (v) { v.laser.userData.cut = { S, t: G.t }; }
    yield 0.2; A.pose('shrug', 0.2); A.recover(); yield 0.5; A.pose('idle', 0.25);
  } finally {
    for (const X of D) if (!X.p) unthreat(G, X);
    if (v) { v.drive.userData.until = G.t + 0.15; v.led.userData.r = 0; if (!S.discs.length) { for (const m of v.discs) m.visible = false; v.laser.visible = false; } v.mug.visible = false; }
  }
}

// a mug of coffee on the tray. It lands, it's hot, and it stays on the carpet
function* coffee(G, b, A, v) {
  const T = A.predict(0.45), d = Math.hypot(T.x - b.pos.x, T.z - b.pos.z), sec = clamp(d / 13, 0.5, 0.95); let m = null;
  if (v) { m = v.mug.clone(); m.visible = true; m.scale.setScalar(1.25); v.mug.visible = false; }
  A.shoot({ from: { x: b.pos.x + Math.sin(b.yaw), y: 1.7, z: b.pos.z + Math.cos(b.yaw) }, to: { x: T.x, y: 0.1, z: T.z }, time: sec, gravity: 18, blast: { r: 2.4, dmg: 22, fx: 'splash', sfx: 'glass-wall' }, color: 0xd98a3d, mesh: m || undefined, align: false, spin: { x: 9, y: 2, z: 5 }, dispose: false,
    onEnd: p => { const c = G.combat; let pud = null; if (!G.headless) { pud = new THREE.Mesh(puddleGeo(), puddleMat()); pud.position.y = 0.025; pud.renderOrder = 2; } c && c.zone({ at: { x: p.pos.x, z: p.pos.z }, r: 2.5, dur: 6.5, slow: 0.55, dps: 3, color: 0xd98a3d, mesh: pud, mark: false, fade: true, atk: A.def }); } });
  A.say('...and now it is.'); G.bus?.emit('secret', { id: 'cupholder', name: 'NOT A CUP HOLDER' });
  yield 0.45; A.recover(); A.pose('shrug', 0.3); yield 0.3;
}
let pg = null, pm = null;
const puddleGeo = () => { if (pg) return pg; const s = new THREE.Shape(); for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, r = 2.3 * (1 + 0.1 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 7) + 0.05 * Math.sin(a * 11 + 2)); i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } pg = new THREE.ShapeGeometry(s, 8); pg.rotateX(-Math.PI / 2); return pg; };
const puddleMat = () => pm || (pm = new THREE.MeshStandardMaterial({ color: 0x2b1206, roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.86, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }));

function* eject(G, b, A, S) {
  if (b.stale && b.stale.cdrom) b.stale.cdrom = Math.max(0, b.stale.cdrom - 0.34);      // it's the second half of the same attack
  const v = G.headless ? null : visuals(G); S.eject = true; S.homes = 3 - S.discs.length;
  G.cam?.frame?.({ dist: 1.6, height: 1.3, fov: 4 }, 1.7, { in: 0.3, out: 0.5 }); A.track(2.2); A.pose('open', 0.3); A.sfx('cd-tray'); A.say(G.pick(['Eject.', 'Everything comes back to me.', 'Returning your free trial.', 'It is now safe to remove the employee.']));
  const list = S.discs.slice().sort((x, y) => x.i - y.i); list.forEach((D, k) => recallOne(G, D, k * 0.26)); A.strikes++;
  let t = 0; const T = 0.42 + list.length * 0.26;
  try {
    while (t < T) { const dt = (yield) || 1 / 60; t += dt; if (v) { placeDrive(G, 1 - (1 - clamp(t / 0.2, 0, 1)) ** 3); v.laser.userData.u.uTime.value = G.t; } }
    A.pose('gripR', 0.12); A.recover(); let w = 0;
    while (alive(G, S).length && w < 0.55) { const dt = (yield) || 1 / 60; w += dt; if (v) placeDrive(G, 1); }
    yield 0.12;
  } finally { if (v) v.drive.userData.until = G.t + 0.45; }
}

export default {
  id: 'cdrom', phase: 1, btn: 'light', dir: 's', cd: 0.35, move: 0.45,
  get name() { return this._out ? 'EJECT' : 'INSERT DISC'; }, set name(v) { },
  desc: 'Three discs: one straight, two from the flanks, the scratched one skips. They hang behind him. Press again: they all come home.',
  tip: 'Catches ROLLERS (three beats, the last one late) and GREED: get him between the discs and yourself, then press again. Or slam a waiting disc: it flies at him.',
  when(G) { const S = st(G), l = alive(G, S); this._out = l.length > 0; return !l.length || l.some(D => D.mode === 'park'); },
  *run(G, b, A) { const S = st(G); alive(G, S); golf(G, S); if (S.discs.length) yield* eject(G, b, A, S); else yield* deal(G, b, A, S); },
};

// called by src/systems/cdrom_fx.js every frame: things that outlive the attack
export function tidy(G, dt) {
  const v = vis; if (!v) return; const S = st(G), l = alive(G, S), here = [0, 0, 0]; for (const D of l) here[D.i] = 1;
  const busy = G.boss?.atk?.id === 'cdrom';
  for (let i = 0; i < 3; i++) if (!here[i]) { v.trails[i].visible = false; if (!busy) v.discs[i].visible = false; }
  if (v.laser.visible) { const U = v.laser.userData.u; U.uTime.value = G.t; if (l.length) { const c = [0, 0, 0]; for (const D of l) c[D.i] = D.mode === 'fly' ? D.s : D.mode === 'wait' ? 0 : D.mode === 'park' ? 1e5 : 0; U.uTail.value.set(here[0] ? c[0] : 1e5, here[1] ? c[1] : 1e5, here[2] ? c[2] : 1e5, 1e5); U.uK.value = lerp(U.uK.value, 0.9, 0.08); } else if (!busy) v.laser.visible = false; }
  if (v.drive.visible && !busy) { const left = (v.drive.userData.until || 0) - G.t; const k = clamp(left / 0.22, 0, 1); if (l.some(D => D.mode === 'home' || D.mode === 'tug')) placeDrive(G, 1); else if (k > 0) placeDrive(G, k); else v.drive.visible = false; }
}
