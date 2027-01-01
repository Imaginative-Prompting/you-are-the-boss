// CLEAN DESK POLICY (heavy + sideways) - S28.
// He hooks his own six-metre mahogany desk and ploughs it across the room on the chair (steer with the stick). It's too wide to walk
// round: roll THROUGH it. Then he flips it over (= where the roll ends), and everything that was on it comes down (= the panic roll).
// HOLD: the desk rears up on two legs and waits.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const HALF = 3.2, DEPTH = 1.5, AHEAD = 2.25, SPEED = 13.5, WIND = 0.86, FLIP = 0.36;
const N = 5;                                            // the wall is a row of blows side by side, so everybody can see WHEN it arrives where they stand

let vis = null;
export function buildDesk(G, mat) {
  if (vis) return vis;
  const M = (n, c, r, m = 0) => { try { const t = mat && mat(n, c != null ? { color: c } : {}); if (t) return t; } catch (e) { void e; } return new THREE.MeshStandardMaterial({ color: c ?? 0x5a2a16, roughness: r, metalness: m }); };
  const wood = new THREE.MeshStandardMaterial({ color: 0x5b2714, roughness: 0.28, metalness: 0.04 }), edge = new THREE.MeshStandardMaterial({ color: 0x3a170b, roughness: 0.4 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xc99a4a, roughness: 0.25, metalness: 0.9 }), green = new THREE.MeshStandardMaterial({ color: 0x0f3d2a, roughness: 0.55 });
  const beige = new THREE.MeshStandardMaterial({ color: 0xd8cfb4, roughness: 0.6 }), paper = new THREE.MeshStandardMaterial({ color: 0xf2eee2, roughness: 0.9 }), black = new THREE.MeshStandardMaterial({ color: 0x141416, roughness: 0.4 });
  const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 0.7, 2.4) }), lampM = new THREE.MeshStandardMaterial({ color: 0x0c6b45, roughness: 0.2, emissive: 0x1d8f5c, emissiveIntensity: 1.1 });
  const box = (w, h, d, x, y, z, ry = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y, z); return g; };
  const mesh = (geos, m) => { const o = new THREE.Mesh(geos.length > 1 ? mergeGeometries(geos) : geos[0], m); o.castShadow = o.receiveShadow = true; return o; };
  const root = new THREE.Group(), desk = new THREE.Group(); root.add(desk); const H = 1.36;
  const w = [box(6.4, 0.16, 1.7, 0, H, 0)], e = [box(6.56, 0.07, 1.86, 0, H - 0.11, 0), box(6.5, 0.12, 1.6, 0, 0.06, 0)], br = [], gr = [box(3.0, 0.012, 1.1, 0, H + 0.085, 0)];
  for (const s of [-1, 1]) { w.push(box(1.75, 1.1, 1.45, s * 2.2, 0.66, 0)); for (let k = 0; k < 3; k++) { const y = 0.34 + k * 0.34; for (const z of [-1, 1]) { e.push(box(1.5, 0.29, 0.05, s * 2.2, y, z * 0.735)); br.push(box(0.36, 0.045, 0.06, s * 2.2, y + 0.02, z * 0.785)); } } for (const z of [-1, 1]) br.push(box(0.09, 1.16, 0.09, s * 3.05, 0.66, z * 0.7), box(0.09, 1.16, 0.09, s * 1.34, 0.66, z * 0.7)); }
  w.push(box(2.8, 0.86, 0.09, 0, 0.8, 0.55)); for (let k = -1; k < 2; k++) e.push(box(0.78, 0.6, 0.05, k * 0.9, 0.8, 0.61));
  br.push(box(6.42, 0.035, 0.03, 0, H, 0.855), box(6.42, 0.035, 0.03, 0, H, -0.855));
  desk.add(mesh(w, wood), mesh(e, edge), mesh(br, brass), mesh(gr, green));
  // what lies on it: comes down later, one by one
  const items = [];
  const add = (x, z, ry, ...ms) => { const g = new THREE.Group(); g.add(...ms); g.position.set(x, H + 0.09, z); g.rotation.y = ry; g.userData.home = g.position.clone(); g.userData.ry = ry; desk.add(g); items.push(g); };
  add(-1.0, 0.05, 0.25, mesh([box(1.0, 0.82, 0.86, 0, 0.55, 0), box(0.62, 0.62, 0.4, 0, 0.55, 0.5), box(0.6, 0.12, 0.6, 0, 0.06, 0)], beige), mesh([box(0.8, 0.6, 0.03, 0, 0.58, -0.44)], glow));      // the CRT
  add(2.35, 0.0, -0.2, mesh([box(0.5, 0.05, 0.36, 0, 0.03, 0), box(0.05, 0.62, 0.05, 0, 0.34, 0)], brass), mesh([(() => { const g = new THREE.CylinderGeometry(0.17, 0.17, 0.85, 18, 1, false); g.rotateZ(Math.PI / 2); g.translate(0, 0.66, 0); return g; })()], lampM));   // banker's lamp
  add(1.1, -0.2, 0.5, mesh([box(0.55, 0.16, 0.5, 0, 0.09, 0), box(0.72, 0.1, 0.17, 0, 0.24, 0)], black));                                                                // telephone
  add(-2.4, 0.0, 0.15, mesh([0, 1, 2, 3, 4, 5, 6].map(k => box(0.62, 0.09, 0.82, Math.sin(k * 2.1) * 0.04, 0.05 + k * 0.095, Math.cos(k * 1.7) * 0.04, k * 0.09)), paper));   // seven years of approvals
  add(0.2, -0.45, 0, mesh([box(1.25, 0.09, 0.46, 0, 0.06, 0), box(1.12, 0.05, 0.34, 0, 0.115, 0)], beige));                                                              // keyboard
  // nameplate
  if (typeof document !== 'undefined') { const c = document.createElement('canvas'); c.width = 512; c.height = 96; const g = c.getContext('2d'); g.fillStyle = '#c99a4a'; g.fillRect(0, 0, 512, 96); g.fillStyle = '#241204'; g.font = '700 50px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('W. PORTCULLIS', 256, 50);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.25, 0.08), new THREE.MeshStandardMaterial({ map: t, roughness: 0.3, metalness: 0.6 })); m.position.set(0.1, H + 0.2, 0.62); desk.add(m); }
  root.visible = false; G.scene.add(root); void M;
  return (vis = { root, desk, items, mine: 0 });
}

function place(v, x, y, z, yaw, pitch, side = 0) { v.root.position.set(x + Math.cos(yaw) * side, 0, z - Math.sin(yaw) * side); v.root.rotation.y = yaw; v.desk.position.set(0, y, 0); v.desk.rotation.set(pitch, 0, 0); }

export default {
  id: 'deskplow', name: 'CLEAN DESK POLICY', phase: 1, btn: 'heavy', dir: 's', cd: 7, move: 0,
  desc: 'He ploughs his desk through the room, flips it, and everything on it comes down. Steer with the stick, hold to keep it reared up.',
  tip: 'Catches ROLLERS: the desk is too wide to get round, the flip lands where the roll ends, the monitor lands on the panic roll.',
  *run(G, b, A) {
    const v = G.headless ? null : buildDesk(G), my = v ? ++v.mine : 0, from = G.rng() < 0.5 ? 1 : -1;
    let d = clamp(A.dist, 3, 14), th = null, walls = [];
    A.track(2.1); A.pose('charge', 0.5); A.sfx('blade-drag'); A.say(G.pick(['Clean desk policy.', 'I am clearing my desk. And yours.', 'Let me just make some room.', 'We are moving to hot-desking.']));
    if (v) { v.root.visible = true; v.desk.visible = true; for (const o of v.items) { o.visible = true; o.position.copy(o.userData.home); o.rotation.set(0, o.userData.ry, 0); } }
    G.cam?.frame?.({ dist: 2.2, height: 1.9, fov: 5 }, 3.1, { in: 0.35, out: 0.6 });            // the desk is big: look over it
    // the lane, as wide as the desk
    th = A.strike({ shape: 'line', at: { x: b.pos.x, z: b.pos.z }, yaw: b.yaw, len: d + 4, w: HALF * 2 + 0.3, delay: WIND + 0.3 + Math.max(0.05, (d - AHEAD) / SPEED), dmg: 0, fx: false, color: 0xffa030 });
    const hang = A.windup ? A.windup(WIND, { max: 1.2, keepTrack: true }) : null; let w = hang ? hang.next() : { done: true }, t = 0, held = 0;
    try {
      let rel = 0; const REL = 0.26;
      while (rel < REL) {                                               // it scrapes in from the side, he takes it by the edge
        const dt = (yield) || 1 / 60; t += dt; if (!w.done) { w = hang.next(dt); held = Math.max(0, t - WIND); if (w.done) { A.track(0.5); A.sfx('chair-skid'); A.pose('shove', 0.16); } } if (w.done) rel += dt;
        d = clamp(A.dist, 3, 14); th.x = b.pos.x; th.z = b.pos.z; th.yaw = b.yaw; th.len = d + 4; th.hitAt = th.endAt = G.t + Math.max(WIND + REL - t, REL - rel) + Math.max(0.05, (d - AHEAD) / SPEED);
        if (v) { const k = clamp(t / 0.42, 0, 1), e = 1 - (1 - k) ** 3, up = clamp(held / 0.25, 0, 1) * (1 - clamp(rel / 0.12, 0, 1));
          const s = Math.sin(b.yaw), c = Math.cos(b.yaw); place(v, b.pos.x + s * AHEAD, up * 0.42 + (up > 0 ? Math.sin(t * 38) * 0.02 : 0), b.pos.z + c * AHEAD, b.yaw, -up * 0.42, from * 11 * (1 - e));
          if (k < 1 && G.frame % 3 === 0) G.fx?.spawn?.('caster', { x: v.root.position.x - c * from * HALF, y: 0.05, z: v.root.position.z + s * from * HALF }, { dir: { x: c * from, z: -s * from } }); }
        if (t - dt < 0.42 && t >= 0.42) { A.shake(0.3, 0.2); A.sfx('thud'); }
      }
      th.cancel(); th = null; A.track(0);
      // ── the plough
      const dist = clamp(d - AHEAD + 1.7, 3, 11.5), time = dist / SPEED; let x0 = b.pos.x, z0 = b.pos.z, gone = 0, spark = 0;
      A.lunge(dist, time, { ease: 'lin' }); A.sfx('whoosh-heavy'); A.sfx('chair-roll'); A.shake(0.35, time);
      for (let i = 0; i < N; i++) { const off = (i / (N - 1) - 0.5) * (HALF * 2 - 1.1), P = { off };
        P.p = A.shoot({ from: { x: b.pos.x + Math.sin(b.yaw) * AHEAD + Math.cos(b.yaw) * off, y: 1, z: b.pos.z + Math.cos(b.yaw) * AHEAD - Math.sin(b.yaw) * off }, vel: { x: Math.sin(b.yaw) * SPEED, y: 0, z: Math.cos(b.yaw) * SPEED }, r: 0.8, dmg: 26, kb: 7, life: time + 0.05, pierce: true, align: false, group: 'desk', gap: 9, dispose: false, hitSfx: 'desk-break', why: 'STOOD IN THE LINE', mesh: v ? new THREE.Object3D() : undefined });
        walls.push(P); }
      let k = 0; while (k < time) {
        const dt = (yield) || 1 / 60; k += dt; const wish = b.wish ? b.wish() : null;
        if (wish && wish.l > 0.2) b.yaw += clamp(wrap(Math.atan2(wish.x, wish.z) - b.yaw), -1, 1) * 1.15 * dt;       // you steer
        const s = Math.sin(b.yaw), c = Math.cos(b.yaw), x = b.pos.x + s * AHEAD, z = b.pos.z + c * AHEAD;
        for (const P of walls) { P.p.vel.set((x + s * SPEED * dt + c * P.off - P.p.pos.x) / dt, 0, (z + c * SPEED * dt - s * P.off - P.p.pos.z) / dt); const l = Math.hypot(P.p.vel.x, P.p.vel.z); if (l > 22) P.p.vel.multiplyScalar(22 / l); }
        gone += Math.hypot(b.pos.x - x0, b.pos.z - z0); x0 = b.pos.x; z0 = b.pos.z;
        if (v) { place(v, x, Math.abs(Math.sin(k * 40)) * 0.05, z, b.yaw, 0.05 + Math.sin(k * 33) * 0.02); if ((spark -= dt) <= 0) { spark = 0.045; for (const q of [-1, 1]) G.fx?.spawn?.('sparks', { x: x + c * q * HALF, y: 0.08, z: z - s * q * HALF }, { dir: { x: -s, z: -c }, scale: 0.6 }); } }
        if (gone > 1.6) { gone = 0; G.bus?.emit('impact', { x, z, r: HALF, breaks: true, dmg: 10, atk: A.def, th: { shape: 'rect', x, z, yaw: b.yaw, len: 2, w: HALF * 2, r: HALF } }); }
      }
      for (const P of walls) P.p.kill(); walls = [];
      // ── and over it goes
      const yaw = b.yaw, s = Math.sin(yaw), c = Math.cos(yaw), px = b.pos.x + s * (AHEAD + DEPTH / 2), pz = b.pos.z + c * (AHEAD + DEPTH / 2);
      A.pose('uppercut', 0.18); A.sfx('whoosh-rise'); A.say(held > 0.4 ? 'Sorry. I was tidying.' : 'Done.');
      A.strike({ shape: 'rect', at: { x: px + s * 1.9, z: pz + c * 1.9 }, yaw, len: 3.4, w: HALF * 2, delay: FLIP, dmg: 20, kb: 6, fx: 'slam', sfx: 'desk-break', breaks: true, why: 'ROLLED AWAY' });
      // what was on it: monitor, lamp, phone, files, keyboard
      const T = A.target ? A.target.pos : { x: px + s * 4, z: pz + c * 4 }, hx = G.arena.hx - 0.8, hz = G.arena.hz - 0.8;
      for (let i = 0; i < 5; i++) {
        const a = i === 0 ? A.predict(0.3) : i === 1 ? { x: T.x + s * 4.4, z: T.z + c * 4.4 } : { x: T.x + s * (1.4 + (i % 3) * 2.2) + c * (i - 3) * 2.9, z: T.z + c * (1.4 + (i % 3) * 2.2) - s * (i - 3) * 2.9 }, it = v && v.items[i];
        let m = null; if (it) { it.visible = false; m = it.clone(); m.visible = true; m.position.set(0, 0, 0); const g = new THREE.Group(); g.add(m); m.position.y = -0.4; m = g; }
        const o = it ? { x: v.root.position.x + c * it.userData.home.x, z: v.root.position.z - s * it.userData.home.x } : { x: px, z: pz };
        A.shoot({ from: { x: o.x, y: 1.7, z: o.z }, to: { x: clamp(a.x, -hx, hx), y: 0.2, z: clamp(a.z, -hz, hz) }, time: 0.92 + i * 0.075, gravity: 21, spin: { x: 5 + i, y: 3, z: 4 - i }, align: false, dispose: false, mesh: m || undefined, group: 'stuff', gap: 0.6, why: 'PANIC ROLL',
          blast: { r: i ? 1.35 : 1.9, dmg: 14, kb: 4, fx: ['glass', 'disc', 'keys', 'paper', 'keys'][i], sfx: ['crt-implode', 'glass-wall', 'plastic-smash', 'paper-burst', 'keytap'][i] } });
      }
      let f = 0; while (f < FLIP) { const dt = (yield) || 1 / 60; f += dt; if (v) { const q = clamp(f / FLIP, 0, 1), e = q * q * (1.6 - 0.6 * q), an = e * Math.PI; v.root.position.set(px, 0, pz); v.root.rotation.y = yaw; v.desk.rotation.set(an, 0, 0);
        const ly = Math.cos(an) * 0 + Math.sin(an) * DEPTH / 2, lz = -Math.cos(an) * DEPTH / 2; v.desk.position.set(0, ly + Math.max(0, -Math.cos(an)) * 1.46 + Math.sin(an) * 0.7, lz + Math.sin(an) * 0.6 + e * 0.5); } }
      A.shake(0.8, 0.4); G.cam?.kick?.(s, c, 1); G.hitstop?.(0.06); A.sfx('slam-huge'); A.sfx('cabinet-crash', { vol: 0.7 }); if (b.push) b.push(yaw, -2.2);
      if (v) { G.fx?.spawn?.('paper', { x: px + s * 1.5, y: 0.8, z: pz + c * 1.5 }, { scale: 1.6 }); G.fx?.spawn?.('dust', { x: px + s * 1.5, y: 0.1, z: pz + c * 1.5 }, { scale: 2 }); v.until = G.t + 4.2; }
      A.pose('slump', 0.25); yield 0.35; A.recover(); A.pose('dust', 0.4); yield 0.85; A.pose('idle', 0.3);
    } finally {
      if (th) th.cancel(); for (const P of walls) P.p.kill();
      if (v && v.mine === my) { if (!v.until || v.until < G.t) v.until = G.t + 0.25; const at = v.until; const fade = () => { if (v.mine !== my) return; if (G.t >= at) { v.root.visible = false; v.until = 0; } }; v.fade = fade; }
    }
  },
};

// the wreck lies there for a moment, then the carpet swallows it (src/systems/deskplow_fx.js)
export function tidyDesk(G) {
  const v = vis; if (!v || !v.root.visible || G.boss?.atk?.id === 'deskplow') return;
  const left = (v.until || 0) - G.t; if (left <= 0 || G.boss?.phase === 2) { v.root.visible = false; v.until = 0; v.root.position.y = 0; return; }
  v.root.position.y = left < 0.8 ? -(1 - left / 0.8) * 1.7 : 0;
}
