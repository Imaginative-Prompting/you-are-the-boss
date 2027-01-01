// NIGHT WATCH (s66): everything you SEE of the night guard's fight that isn't the man himself.
// Four watchman's stations (they hang in the corners from the first minute of the run, nobody ever asks what they are for),
// LIGHTS OUT (one row after the other, down to his torch), the blinded lens, the cap that comes off, and his cloth/light after the bones have moved.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dress } from '../employees/13_nightguard.js';
const POSTS = [[-15.2, -11.2], [15.2, -11.2], [15.2, 11.2], [-15.2, 11.2]];
const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let S = null;

function plate(n) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 320; const g = c.getContext('2d'); g.fillStyle = '#caa24a'; g.fillRect(0, 0, 256, 320); g.strokeStyle = '#3a2a0c'; g.lineWidth = 8; g.strokeRect(12, 12, 232, 296);
  g.fillStyle = '#2a1c06'; g.textAlign = 'center'; g.font = '700 28px Georgia, serif'; g.fillText('WATCHMAN', 128, 60); g.fillText('STATION', 128, 92); g.font = '900 170px Georgia, serif'; g.fillText(n, 128, 246); g.font = '700 20px Georgia, serif'; g.fillText('TURN KEY EVERY ROUND', 128, 290);
  for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(40,25,0,${Math.random() * .1})`; g.fillRect(Math.random() * 256, Math.random() * 320, 2 + Math.random() * 14, 1); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function station(i, M) {
  const g = new THREE.Group(), geo = [], add = (q, x, y, z, rx = 0) => { q = q.index ? q.toNonIndexed() : q; q.rotateX(rx); q.translate(x, y, z); geo.push(q); };
  add(new THREE.CylinderGeometry(.24, .28, .05, 32), 0, .025, 0); add(new THREE.CylinderGeometry(.2, .24, .03, 32), 0, .06, 0); add(new THREE.CylinderGeometry(.045, .052, 1.1, 24), 0, .6, 0); add(new THREE.SphereGeometry(.07, 24, 16), 0, 1.13, 0);
  add(new THREE.BoxGeometry(.34, .42, .16), 0, 1.36, 0); add(new THREE.BoxGeometry(.38, .03, .2), 0, 1.585, 0); add(new THREE.BoxGeometry(.38, .03, .2), 0, 1.135, 0); add(new THREE.CylinderGeometry(.035, .06, .06, 24), 0, 1.63, 0);
  for (const x of [-.15, .15]) for (const y of [1.2, 1.52]) add(new THREE.SphereGeometry(.012, 10, 8), x, y, .082);
  add(new THREE.TorusGeometry(.03, .008, 8, 20), .19, 1.36, .03);
  for (let k = 0; k < 9; k++) { const q = new THREE.TorusGeometry(.011, .003, 6, 10); if (k % 2) q.rotateY(Math.PI / 2); add(q, .19, 1.32 - k * .018, .03); }
  add(new THREE.BoxGeometry(.012, .075, .008), .19, 1.115, .03); add(new THREE.TorusGeometry(.016, .005, 6, 14), .19, 1.16, .03);
  const body = new THREE.Mesh(mergeGeometries(geo.map(q => { for (const n of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(n)) q.deleteAttribute(n); return q; })), M.iron); body.castShadow = true; body.receiveShadow = true; g.add(body);
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(.26, .325), new THREE.MeshStandardMaterial({ map: plate(i + 1), metalness: .75, roughness: .34 })); pl.position.set(0, 1.36, .0815); g.add(pl);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(.055, 24, 16), new THREE.MeshBasicMaterial({ color: '#111' })); lamp.position.y = 1.7; g.add(lamp);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: M.glow, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 })); halo.position.y = 1.7; g.add(halo);
  // the column of light that tells you, across the whole room, where he will be
  const beam = new THREE.Mesh(M.beamGeo, M.beam.clone()); beam.position.y = 1.7; beam.visible = false; g.add(beam);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(1.7, 40), M.pool.clone()); pool.rotation.x = -Math.PI / 2; pool.position.y = .022; pool.visible = false; g.add(pool);
  const p = POSTS[i]; g.position.set(p[0], 0, p[1]); g.rotation.y = Math.atan2(-p[0], -p[1]);
  return { g, body, lamp, halo, beam, pool, plate: pl, state: 'idle', k: 0, t: 0, fall: 0, vy: 0, broken: false, dir: 0 };
}

export default {
  id: 'nightwatch', order: 92,
  init(G) {
    G.roomDim = G.roomDim ?? 1;
    const gc = document.createElement('canvas'); gc.width = gc.height = 128; const q = gc.getContext('2d'), gr = q.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.2, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = gr; q.fillRect(0, 0, 128, 128);
    const bc = document.createElement('canvas'); bc.width = 64; bc.height = 256; const w = bc.getContext('2d'); for (let y = 0; y < 256; y++) { const v = Math.pow(y / 255, 1.8), l = w.createLinearGradient(0, 0, 64, 0); l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(.5, `rgba(255,255,255,${v})`); l.addColorStop(1, 'rgba(255,255,255,0)'); w.fillStyle = l; w.fillRect(0, y, 64, 1); }
    const M = { iron: new THREE.MeshStandardMaterial({ color: '#23262b', roughness: .42, metalness: .85 }), glow: new THREE.CanvasTexture(gc), beamGeo: new THREE.PlaneGeometry(.9, 7).translate(0, 3.5, 0),
      beam: new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(bc), color: '#ffae3b', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }), pool: new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(gc), color: '#ffae3b', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }) };
    S = { G, st: [], dim: 1, goal: 1, row: 0, emp: null, caps: [], ghost: 0 };
    S.root = new THREE.Group(); S.root.name = 'nightwatch'; G.scene.add(S.root);
    for (let i = 0; i < 4; i++) { const s = station(i, M); S.st.push(s); S.root.add(s.g); }
    G.nightwatch = {
      POSTS, stations: S.st,
      begin(e) { S.emp = e; if (S.pre) { G.scene.remove(S.pre, S.pre.target); S.pre = null; } for (const s of S.st) reset(s); },
      end(e) { if (S.emp === e || !e) { S.emp = null; S.goal = 1; for (const s of S.st) if (!s.broken) s.state = 'idle'; } },
      post(i, state) { const s = S.st[i]; if (!s) return; if (state === 'broken') smash(G, s, i); else if (!s.broken) { s.state = state; s.t = 0; } else if (state === 'next') { s.state = 'gone'; s.t = 0; } },
      dark(on) { S.goal = on ? .05 : 1; S.t = 0; if (!on) S.flick = .7; },
      blind() { S.blind = 1; },
      capOff(e) { const c = e.rig?.night?.cap; if (!c) return; const p = c.getWorldPosition(new THREE.Vector3()), qn = c.getWorldQuaternion(new THREE.Quaternion()); G.scene.add(c); c.position.copy(p); c.quaternion.copy(qn); S.caps.push({ c, v: new THREE.Vector3(Math.sin(e.yaw + 1) * 3, 4.4, Math.cos(e.yaw + 1) * 3), e }); },
    };
    G.bus.on('empEnter', () => { S.goal = 1; });
    // whatever comes now is a scene: the lights are on for it
    for (const n of ['half', 'bossDead', 'empDead']) G.bus.on(n, () => { const g = G.emp?.ng; if (g) { g.dark = 0; g.torch = 1; } if (S.goal < 1) { S.goal = 1; S.flick = .5; } });
    // his torch is one light more than the room is compiled for. Everybody is looking at 'You're the only one here.' while the shaders get ready.
    G.bus.on('fakeWin', () => { if (S.pre || G.emp?.def?.id === 'nightguard') return; const l = S.pre = new THREE.SpotLight('#ffe9bd', 0, 30, .36, .55, 1.25); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.camera.near = .4; l.shadow.camera.far = 26; l.position.set(0, 3, 0); G.scene.add(l, l.target); });
    G.bus.on('state', ({ to }) => { if (to === 'title' || to === 'over' || to === 'ending') { if (S.dim < 1 && S.envBase !== undefined) G.scene.environmentIntensity = S.envBase; S.goal = 1; S.dim = 1; G.roomDim = 1; } if (to === 'title') { for (const s of S.st) reset(s); if (S.pre) { G.scene.remove(S.pre, S.pre.target); S.pre = null; } } });
  },
  update(G, dt, raw) {
    if (!S) return; S.t = (S.t || 0) + dt;
    // row by row: the light dies in four steps, and comes back flickering
    if (S.goal < S.dim) { const step = Math.min(4, Math.floor(S.t / .13) + 1); const want = [1, .62, .34, .15, S.goal][step]; S.dim += (want - S.dim) * (1 - Math.exp(-raw * 40)); }
    else if (S.dim < 1) { S.flick = Math.max(0, (S.flick || 0) - dt); S.dim += (S.goal - S.dim) * (1 - Math.exp(-raw * 5)); if (S.dim > .995) { S.dim = 1; if (S.envBase !== undefined) G.scene.environmentIntensity = S.envBase; } }
    G.roomDim = S.flick > 0 && S.goal === 1 ? S.dim * (Math.random() < .35 ? .25 : 1) : S.dim;
    G.scene.environmentIntensity = S.envBase !== undefined && S.dim < 1 ? S.envBase * (.08 + .92 * G.roomDim) : G.scene.environmentIntensity; if (S.dim >= 1) S.envBase = G.scene.environmentIntensity;
    for (let i = 0; i < 4; i++) {
      const s = S.st[i]; s.t += dt; const col = s.state === 'next' ? [1, .62, .16] : s.state === 'done' ? [.25, 1, .42] : [.5, .5, .5]; const on = s.state === 'next' ? (.55 + .45 * Math.sign(Math.sin(s.t * 13))) : s.state === 'done' ? Math.max(.25, 1 - s.t * .12) : .12;
      s.k += ((s.broken ? 0 : on) - s.k) * Math.min(1, raw * 22); s.lamp.material.color.setRGB(col[0], col[1], col[2]).multiplyScalar(.08 + s.k * 3.4); s.halo.material.color.setRGB(...col); s.halo.material.opacity = s.k * .75; s.halo.scale.setScalar(.5 + s.k * .9);
      const call = s.state === 'next' ? Math.min(1, s.t * 3) : s.state === 'done' ? Math.max(0, 1 - s.t * 1.6) : 0; s.beam.visible = s.pool.visible = call > .01;
      if (call > .01) { s.beam.material.color.setRGB(...col); s.beam.material.opacity = call * (.4 + .12 * Math.sin(s.t * 9)); s.beam.rotation.y = Math.atan2(G.camera.position.x - s.g.position.x, G.camera.position.z - s.g.position.z) - s.g.rotation.y; s.pool.material.color.setRGB(...col); s.pool.material.opacity = call * .5; s.pool.scale.setScalar(1 + .1 * Math.sin(s.t * 7)); }
      if (s.broken && s.fall < 1.52) { s.vy += dt * 7; s.fall = Math.min(1.52, s.fall + s.vy * dt); s.g.rotation.set(0, s.dir, 0); s.g.rotateX(s.fall); if (s.fall >= 1.52) { G.shake?.(.18, .2); G.fx?.spawn?.('dust', { x: s.g.position.x, y: 0, z: s.g.position.z }, { r: 1 }); } }
    }
    for (let i = S.caps.length - 1; i >= 0; i--) { const c = S.caps[i]; if (c.done) { if (!S.emp || S.emp !== c.e) { c.c.parent?.remove(c.c); S.caps.splice(i, 1); } continue; } c.v.y -= 12 * dt; c.c.position.addScaledVector(c.v, dt); c.c.rotation.x += dt * 9; c.c.rotation.z += dt * 4; if (c.c.position.y < .07) { c.c.position.y = .07; c.c.rotation.set(0, c.c.rotation.y, 0); c.done = true; } }
  },
  late(G, dt) { const e = G.emp; if (e?.rig?.night) dress(G, e, G.paused ? 0 : dt); },
};
function reset(s) { s.broken = false; s.state = 'idle'; s.fall = 0; s.vy = 0; s.t = 0; const p = POSTS[S.st.indexOf(s)] || [s.g.position.x, s.g.position.z]; s.g.position.set(p[0], 0, p[1]); s.g.rotation.set(0, Math.atan2(-p[0], -p[1]), 0); }
function smash(G, s, i) { if (s.broken) return; s.broken = true; s.state = 'broken'; const b = G.boss?.pos || { x: 0, z: 0 }; s.dir = Math.atan2(s.g.position.x - b.x, s.g.position.z - b.z); s.vy = 1.6; for (let k = 0; k < 3; k++) G.fx?.spawn?.('sparks', { x: s.g.position.x, y: 1.4, z: s.g.position.z }, { n: 14 }); }
