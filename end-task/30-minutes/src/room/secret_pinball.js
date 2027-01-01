// SPACE INTERN: a pinball machine. Roll into it and it pays out: steel balls the size of a head, bouncing through the office.
import * as THREE from 'three';
import { M, fit, canvasTex, bossPos, empPos } from './secrets.js';

const N = 3, R = .42, LIFE = 9.5;
export function makePinball(X) {
  const { G } = X; const group = new THREE.Group(); const root = new THREE.Group(); group.add(root);
  const P = { x: -16.3, z: -11.7 }; root.position.set(P.x, 0, P.z); root.rotation.y = .62; root.scale.setScalar(1.28);
  const art = (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#150433'); g.addColorStop(.55, '#5a1470'); g.addColorStop(1, '#ff5a2a'); x.fillStyle = g; x.fillRect(0, 0, w, h); for (let i = 0; i < 140; i++) { x.fillStyle = `rgba(255,255,255,${Math.random()})`; x.fillRect(Math.random() * w, Math.random() * h * .8, 2, 2); } };
  const back = canvasTex(512, 512); let score = 0, blink = 0, hi = X.S.pinHi || 128000, msg = 'INSERT CHAIR';
  const paint = () => back.redraw((x, w, h) => {
    art(x, w, h); // planet, rocket mug, title
    let g = x.createRadialGradient(370, 170, 10, 400, 200, 130); g.addColorStop(0, '#ffe08a'); g.addColorStop(.6, '#e0632a'); g.addColorStop(1, '#5b1030'); x.fillStyle = g; x.beginPath(); x.arc(390, 190, 105, 0, 7); x.fill(); x.strokeStyle = '#ffd76a'; x.lineWidth = 9; x.beginPath(); x.ellipse(390, 190, 160, 30, -.35, 0, 7); x.stroke();
    x.save(); x.translate(150, 215); x.rotate(-.5); x.fillStyle = '#f4f4f8'; x.fillRect(-34, -48, 68, 96); x.fillStyle = '#4a2a14'; x.beginPath(); x.ellipse(0, -48, 34, 11, 0, 0, 7); x.fill(); x.strokeStyle = '#f4f4f8'; x.lineWidth = 12; x.beginPath(); x.arc(40, 0, 24, -1.4, 1.4); x.stroke(); x.fillStyle = '#d33'; x.font = 'bold 20px Arial'; x.textAlign = 'center'; x.fillText('INTERN', 0, 6); x.fillStyle = '#ffcf3a'; x.beginPath(); x.moveTo(-26, 50); x.lineTo(0, 130 + Math.random() * 30); x.lineTo(26, 50); x.fill(); x.fillStyle = '#ff6a1e'; x.beginPath(); x.moveTo(-14, 50); x.lineTo(0, 100 + Math.random() * 20); x.lineTo(14, 50); x.fill(); x.restore();
    x.textAlign = 'center'; x.font = 'italic 900 74px Impact,"Arial Black",sans-serif'; x.lineWidth = 12; x.strokeStyle = '#12002a'; x.strokeText('SPACE INTERN', w / 2, 82, 480); x.fillStyle = '#ffe14a'; x.fillText('SPACE INTERN', w / 2, 82, 480); x.fillStyle = '#7af0ff'; x.font = 'bold 22px Arial'; x.fillText('3 BALLS · 0 PAY · FOR THE EXPOSURE', w / 2, 116, 440);
    x.fillStyle = '#0a0a0a'; x.fillRect(36, 372, 440, 108); x.strokeStyle = '#c9a14a'; x.lineWidth = 6; x.strokeRect(36, 372, 440, 108); x.fillStyle = blink > 0 && (blink * 8 | 0) % 2 ? '#ffffff' : '#ff7a1a'; x.font = 'bold 54px "Courier New",monospace'; x.fillText(String(Math.floor(score)).padStart(8, '0'), w / 2, 432); x.font = 'bold 23px "Courier New",monospace'; x.fillText(msg, w / 2, 466);
  });
  paint();
  const side = canvasTex(512, 256, (x, w, h) => { art(x, w, h); x.save(); x.translate(w / 2, h / 2); x.rotate(-.12); x.textAlign = 'center'; x.font = 'italic 900 84px Impact,"Arial Black",sans-serif'; x.lineWidth = 14; x.strokeStyle = '#12002a'; x.strokeText('SPACE INTERN', 0, 20, 460); x.fillStyle = '#ffe14a'; x.fillText('SPACE INTERN', 0, 20, 460); x.restore(); });
  const field = canvasTex(256, 512, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0c1c5a'); g.addColorStop(1, '#3a0c4e'); x.fillStyle = g; x.fillRect(0, 0, w, h); const c = ['#ff4a4a', '#ffd23a', '#4affc8', '#ff7af0', '#7ab8ff']; for (let i = 0; i < 9; i++) { const a = 50 + (i % 3) * 78, b = 90 + (i / 3 | 0) * 74 + (i % 2) * 16; x.fillStyle = c[i % 5]; x.beginPath(); x.arc(a, b, 21, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(a, b, 11, 0, 7); x.fill(); } x.strokeStyle = '#ffe14a'; x.lineWidth = 6; x.beginPath(); x.moveTo(20, 500); x.lineTo(20, 120); x.arc(128, 120, 108, Math.PI, 0); x.lineTo(236, 500); x.stroke(); x.fillStyle = '#ffe14a'; x.save(); x.translate(84, 440); x.rotate(.45); x.fillRect(-30, -7, 66, 14); x.restore(); x.save(); x.translate(172, 440); x.rotate(-.45); x.fillRect(-36, -7, 66, 14); x.restore(); x.fillStyle = '#fff'; x.font = 'bold 20px Arial'; x.textAlign = 'center'; x.fillText('DRAIN = EXIT INTERVIEW', 128, 392, 220); });
  const add = (g, m, x, y, z, rx = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.x = rx; o.castShadow = o.receiveShadow = true; root.add(o); return o; };
  const sideM = new THREE.MeshStandardMaterial({ map: side, roughness: .35, emissive: 0xffffff, emissiveMap: side, emissiveIntensity: .18 }), steel = M('chrome'), blk = M('blackPlastic');
  add(new THREE.BoxGeometry(1.1, .62, 2), blk, 0, 1.02, 0, .06); for (const q of [1, -1]) { add(new THREE.PlaneGeometry(2, .62).rotateY(q * Math.PI / 2), sideM, q * .552, 1.02, 0, .06); add(new THREE.PlaneGeometry(.34, 1.16).rotateY(q * Math.PI / 2), sideM, q * .622, 2.02, -.86); }
  add(new THREE.PlaneGeometry(.98, 1.86), new THREE.MeshStandardMaterial({ map: field, emissive: 0xffffff, emissiveMap: field, emissiveIntensity: .75, roughness: .1 }), 0, 1.345, 0, -Math.PI / 2 + .06);
  add(new THREE.BoxGeometry(1.24, 1.16, .34), blk, 0, 2.02, -.86);
  const bg = add(new THREE.PlaneGeometry(1.16, 1.08), new THREE.MeshBasicMaterial({ map: back, toneMapped: false }), 0, 2.02, -.685); bg.castShadow = false; bg.material.color.setScalar(1.15);
  for (const [a, b] of [[-.5, .9], [.5, .9], [-.5, -.86], [.5, -.86]]) add(new THREE.CylinderGeometry(.04, .035, .76, 8), steel, a, .38, b);
  add(new THREE.CylinderGeometry(.03, .03, .22, 10), steel, .42, 1.02, 1.1, Math.PI / 2); add(new THREE.SphereGeometry(.055, 12, 10), M('gold'), .42, 1.02, 1.22);
  const lampM = new THREE.MeshStandardMaterial({ color: 0xff2a2a, emissive: 0xff2020, emissiveIntensity: 1.2 }); const lamp = add(new THREE.SphereGeometry(.11, 14, 10, 0, 6.3, 0, 1.6), lampM, 0, 2.6, -.86);

  // steel balls
  const balls = []; const bm = new THREE.InstancedMesh(new THREE.SphereGeometry(R, 24, 16), new THREE.MeshStandardMaterial({ color: 0xf2f5fa, metalness: 1, roughness: .06 }), N * 2); bm.count = 0; bm.castShadow = true; bm.frustumCulled = false; group.add(bm);
  const o = new THREE.Object3D(); const ATK = { id: 'pinball', name: 'MULTIBALL', phase: 1 };
  let used = 0, enter = 0, pf = 0;
  const points = (n, p) => { score += n; blink = .5; if (score > hi) { hi = X.S.pinHi = Math.floor(score); msg = 'NEW HIGH SCORE'; } else msg = 'HIGH SCORE ' + hi; X.emit('pinball', { score, add: n }); };
  const launch = n => { const e = empPos(G); for (let i = 0; i < n; i++) { const base = e ? Math.atan2(e.x - P.x, e.z - P.z) : root.rotation.y; const a = base + (i - (n - 1) / 2) * .38; const v = 13.5 + i; const b = { x: P.x + Math.sin(a) * 1.9, z: P.z + Math.cos(a) * 1.9, y: 1.7, vy: 3.5, vx: Math.sin(a) * v, vz: Math.cos(a) * v, t: LIFE, cd: 0, rx: 0, rz: 0, th: null }; b.th = { shape: 'proj', kind: 'proj', x: b.x, z: b.z, vx: b.vx, vz: b.vz, r: R, life: LIFE, dmg: 9, born: G.t, hitAt: G.t, endAt: G.t + LIFE, uid: 'pin' + G.t + i, atk: ATK, o: {} }; if (Array.isArray(G.threats)) G.threats.push(b.th); balls.push(b); } };
  const kill = b => { const i = balls.indexOf(b); if (i >= 0) balls.splice(i, 1); const j = (G.threats || []).indexOf(b.th); if (j >= 0) G.threats.splice(j, 1); X.fx('spark', { x: b.x, y: .5, z: b.z }, { n: 8 }); };
  X.addItem({
    id: 'pinball', pos: P, r: 1.5, cool: 1, hit(p, why) {
      root.userData.kick = 1; points(500); X.sfx('pinball_bump', { pos: { x: P.x, y: 1.5, z: P.z } });
      if (used >= enter) { msg = 'GAME OVER · NEXT INTERN PLEASE'; paint(); return; } // one multiball per employee
      used++; msg = 'M U L T I B A L L'; X.sfx('pinball_jackpot', { pos: { x: P.x, y: 2, z: P.z } }); launch(N); points(5000); const first = X.find('pinball', 'Space Intern'); X.say('boss', first ? 'I put that in for morale.' : 'Three balls. No benefits.'); try { G.shake && G.shake(.3, .4); } catch (e) { }
    }
  });
  return {
    group, blocks: [root], onEnter() { enter = used + 1; for (const b of [...balls]) kill(b); }, onPhase() { for (const b of [...balls]) kill(b); }, onState(t) { if (t !== 'fight') for (const b of [...balls]) kill(b); },
    update(dt) {
      if (blink > 0) { blink -= dt; if (((pf = (pf + 1) % 4) === 0) || blink <= 0) paint(); } if (root.userData.kick > 0) { root.userData.kick -= dt * 2.2; const k = Math.max(0, root.userData.kick); root.rotation.z = Math.sin(k * 26) * .05 * k; }
      lampM.emissiveIntensity = balls.length ? (Math.sin(performance.now() * .03) > 0 ? 9 : .4) : .8;
      const hx = (G.arena?.hx ?? 17), hz = (G.arena?.hz ?? 13); const bp = bossPos(G), ep = empPos(G);
      for (const b of [...balls]) {
        b.t -= dt; b.cd -= dt; b.x += b.vx * dt; b.z += b.vz * dt; b.vy -= 22 * dt; b.y += b.vy * dt; if (b.y < R) { b.y = R; if (b.vy < -3) X.sfx('pinball_roll', { pos: b, vol: .5 }); b.vy = Math.abs(b.vy) > 2 ? -b.vy * .42 : 0; }
        let wall = false; if (Math.abs(b.x) > hx + .6 && b.x * b.vx > 0) { b.vx *= -1; wall = true; } if (Math.abs(b.z) > hz + .4 && b.z * b.vz > 0) { b.vz *= -1; wall = true; }
        if (wall) { points(100); X.sfx('pinball_ding', { pos: b, rate: .9 + Math.random() * .4 }); X.fx('spark', { x: b.x, y: b.y, z: b.z }, { n: 6 }); if (ep) { const sp = Math.hypot(b.vx, b.vz), a = Math.atan2(b.vx, b.vz), want = Math.atan2(ep.x - b.x, ep.z - b.z); let d = ((want - a + 9.4248) % 6.2832) - 3.1416; const na = a + THREE.MathUtils.clamp(d, -.35, .35); b.vx = Math.sin(na) * sp; b.vz = Math.cos(na) * sp; } }
        { const dx = b.x - bp.x, dz = b.z - bp.z, d = Math.hypot(dx, dz), rr = 1.15 + R; if (d < rr && b.cd < 0) { const nx = dx / (d || 1), nz = dz / (d || 1); const dot = b.vx * nx + b.vz * nz; if (dot < 0) { b.vx -= 2 * dot * nx; b.vz -= 2 * dot * nz; const sp = Math.min(19, Math.hypot(b.vx, b.vz) * 1.12), m = Math.hypot(b.vx, b.vz) || 1; b.vx *= sp / m; b.vz *= sp / m; b.cd = .2; points(750); X.sfx('pinball_ding', { pos: b, rate: .7 }); X.fx('spark', { x: b.x, y: 1, z: b.z }, { n: 10 }); } } }
        if (ep && G.emp && !(G.emp.hp <= 0) && b.cd < 0 && b.y < 1.7 && Math.hypot(b.x - ep.x, b.z - ep.z) < R + .4) { b.cd = .45; let got = false; try { got = G.combat && G.combat.hurtEmp(9, { atk: ATK, from: { x: b.x - b.vx, z: b.z - b.vz }, kb: 5 }); } catch (e) { } if (got) { points(10000); msg = 'EMPLOYEE BONUS'; X.sfx('pinball_jackpot', { pos: b, vol: .7 }); b.vx *= -.9; b.vz *= -.9; } }
        const sp = Math.hypot(b.vx, b.vz); b.rx += b.vz * dt / R; b.rz -= b.vx * dt / R; Object.assign(b.th, { x: b.x, z: b.z, vx: b.vx, vz: b.vz, life: b.t, hitAt: G.t, endAt: G.t + b.t }); if (b.t <= 0) kill(b);
      }
      bm.count = balls.length; for (let i = 0; i < balls.length; i++) { const b = balls[i]; o.position.set(b.x, b.y, b.z); o.rotation.set(b.rx, 0, b.rz); const k = Math.min(1, b.t * 2); o.scale.setScalar(k); o.updateMatrix(); bm.setMatrixAt(i, o.matrix); } bm.instanceMatrix.needsUpdate = true;
    }
  };
}
