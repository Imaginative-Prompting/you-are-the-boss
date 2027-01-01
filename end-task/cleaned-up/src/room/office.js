// The top-floor executive office of PANEFUL: shell, windows, ceiling, light. Everything static is merged per material.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createFloor } from './floor.js';

export const HX = 19, HZ = 14, H = 9;
const C = (h, k = 1) => new THREE.Color(h).multiplyScalar(k);

// time of day: the light IS the progress bar. t, sun colour, sun strength, sun height, sun azimuth, sky fill, ground fill, fill strength, ceiling lamps, env
const DAY = [
  { t: 0,    sun: '#ffa95c', si: 8.5, h: .47, az: .34, sky: '#6d86b8', gr: '#4a2c18', fi: .62, lamp: .55, env: .62 },
  { t: .16,  sun: '#ff8a42', si: 8.0, h: .38, az: .16, sky: '#5d6fa8', gr: '#4a2413', fi: .52, lamp: .7, env: .55 },
  { t: .30,  sun: '#ff5a2c', si: 6.5, h: .30, az: .06, sky: '#4c5a9c', gr: '#33180f', fi: .46, lamp: .85, env: .48 },
  { t: .42,  sun: '#7c86d8', si: 1.5, h: .55, az: -.1, sky: '#3a56a4', gr: '#1c1620', fi: .5,  lamp: 1, env: .42 },
  { t: .60,  sun: '#7fa2e8', si: 1.7, h: .75, az: -.3, sky: '#2a4076', gr: '#15121a', fi: .42, lamp: 1, env: .36 },
  { t: .85,  sun: '#9db8ff', si: 2.3, h: .72, az: .25, sky: '#253a70', gr: '#120f16', fi: .38, lamp: .8, env: .32 },
  { t: 1,    sun: '#ffb886', si: 8.0, h: .36, az: .10, sky: '#7f8fc4', gr: '#4a2a22', fi: .55, lamp: .35, env: .55 },
];
const cA = new THREE.Color(), cB = new THREE.Color();
export function daylight(t) {
  let i = 0; while (i < DAY.length - 2 && DAY[i + 1].t < t) i++; const a = DAY[i], b = DAY[i + 1], k = Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))), o = {};
  for (const n of ['si', 'h', 'az', 'fi', 'lamp', 'env']) o[n] = a[n] + (b[n] - a[n]) * k;
  for (const n of ['sun', 'sky', 'gr']) o[n] = cA.set(a[n]).lerp(cB.set(b[n]), k).clone(); return o;
}

export function create(G) {
  const T = G.room.textures, group = new THREE.Group(); group.name = 'office';
  const M = (name, o, fb) => { try { if (T?.mat) return T.mat(name, o || {}); } catch (e) { console.warn('[office] mat', name, e.message); } return new THREE.MeshStandardMaterial({ ...fb, ...(o || {}) }); };
  const mats = {
    wood: M('walnut', { color: 0xc9b29c }, { color: '#2e180f', roughness: .38 }), wood2: M('walnut', { color: 0x8f7c6c }, { color: '#1c100a', roughness: .4 }),
    brass: M('brass', null, { color: '#c08a3e', roughness: .28, metalness: 1 }), black: M('blackPlastic', null, { color: '#0a0b0d', roughness: .35, metalness: .4 }),
    frame: new THREE.MeshStandardMaterial({ color: '#0d0e11', roughness: .32, metalness: .85 }), marble: M('marbleBlack', { color: 0x77716c }, { color: '#0c0e14', roughness: .2 }),
    ceil: M('ceilingTile', null, { color: '#1a1a1c', roughness: .9 }), leather: M('leather', null, { color: '#3c0f12', roughness: .45 }),
    sconce: new THREE.MeshBasicMaterial({ color: C('#ffb765', 2.4) }), sign: new THREE.MeshStandardMaterial({ color: '#c98f3f', metalness: .8, roughness: .3, emissive: '#ff9a3c', emissiveIntensity: .85 }), book: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72 }),
  };
  for (const k in mats) if (mats[k].userData?.crash) mats[k] = mats[k].clone(); // the shell gets its own copies: only they are eaten by the blue screen, not the brass on somebody's belt
  const bins = {}, add = (m, g) => { (bins[m] ||= []).push(g.index ? g.toNonIndexed() : g); return g; };
  const fitted = new Set(['wood', 'wood2', 'brass', 'marble', 'ceil', 'leather', 'black']);
  const box = (m, w, h, d, x, y, z, ry = 0, bev = 0) => { let g = bev ? new RoundedBoxGeometry(w, h, d, 1, bev) : new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y, z); return add(m, g); };
  const cyl = (m, r0, r1, h, x, y, z, s = 20) => { const g = new THREE.CylinderGeometry(r0, r1, h, s); g.translate(x, y, z); return add(m, g); };

  // ---------- floor
  const floor = createFloor(G, HX, HZ); floor.enabled = false; group.add(floor.mesh);

  // ---------- north wall: mahogany panelling around the meeting screen
  const panel = (x, w, z, face) => { // one bay, full height, facing +z (face 1) or -z (-1)
    const f = face; box('wood', w, H, .3, x, H / 2, z + f * -.15);
    for (const [y, h] of [[1.55, 2.3], [4.9, 3.6], [7.75, 1.4]]) {
      box('wood2', w - .5, h, .06, x, y, z + f * .02, 0, .025); box('wood', w - .86, h - .36, .1, x, y, z + f * .05, 0, .04);
      const bw = .035; for (const s of [-1, 1]) { box('brass', w - .5, bw, .07, x, y + s * (h / 2), z + f * .035); box('brass', bw, h, .07, x + s * (w - .5) / 2, y, z + f * .035); }
    }
    box('marble', w, .42, .42, x, .21, z + f * .02, 0, .03); box('brass', w, .03, .44, x, .43, z + f * .02); box('wood2', w, .16, .3, x, 2.95, z + f * .05, 0, .04);
  };
  const pilaster = (x, z, f) => { box('marble', .72, H, .5, x, H / 2, z + f * .1, 0, .05); box('brass', .1, H - 1.4, .04, x, H / 2, z + f * .36, 0, .015); box('brass', .84, .22, .62, x, .6, z + f * .1, 0, .03); box('brass', .84, .3, .62, x, H - .55, z + f * .1, 0, .04); box('marble', .9, .5, .7, x, .25, z + f * .1, 0, .04); };
  panel(0, 21.6, -HZ, 1);
  for (const s of [-1, 1]) { panel(s * 14.9, 8, -HZ, 1); for (const x of [10.98, 18.75]) pilaster(s * x, -HZ, 1); }

  // ---------- south wall: solid middle for the lift, brass letters
  for (const s of [-1, 1]) panel(s * 3.4, 2.4, HZ, -1); pilaster(-4.6, HZ, -1); pilaster(4.6, HZ, -1); // the lift cabin stands in the gap (|x|<2.2, y<3.7)
  box('wood', 4.4, H - 3.7, .3, 0, (H + 3.7) / 2, HZ + .15); box('wood', .55, 3.7, .3, 1.93, 1.85, HZ + .15); box('wood', .55, 3.7, .3, -1.93, 1.85, HZ + .15);
  box('black', 8.1, 2.5, .3, 0, 6.42, HZ - .06, 0, .05); for (const s of [-1, 1]) { box('brass', 8.2, .07, .34, 0, 6.42 + s * 1.25, HZ - .07, 0, .02); box('brass', .07, 2.5, .34, s * 4.07, 6.42, HZ - .07, 0, .02); }
  const LET = { P: [[0,0,0,5],[0,5,3,5],[3,5,3,2.5],[3,2.5,0,2.5]], A: [[0,0,1.6,5],[1.6,5,3.2,0],[.62,1.6,2.58,1.6]], N: [[0,0,0,5],[0,5,3,0],[3,0,3,5]], E: [[0,0,0,5],[0,5,2.7,5],[0,2.6,2.2,2.6],[0,0,2.7,0]], F: [[0,0,0,5],[0,5,2.7,5],[0,2.6,2.2,2.6]], U: [[0,5,0,0],[0,0,3,0],[3,0,3,5]], L: [[0,5,0,0],[0,0,2.6,0]] };
  { let x = 0; const sc = .27, word = 'PANEFUL', adv = { P: 4.2, A: 4.2, N: 4.2, E: 3.8, F: 3.6, U: 4.2, L: 3 }; let W = 0; for (const c of word) W += adv[c]; W -= .6;
    for (const c of word) { for (const [a, b, u, v] of LET[c]) { const dx = u - a, dy = v - b, l = Math.hypot(dx, dy); const g = new RoundedBoxGeometry(l * sc + .2, .2, .22, 1, .04); g.rotateZ(Math.atan2(dy, dx)); g.translate(((a + u) / 2 + x - W / 2) * sc, ((b + v) / 2) * sc, 0); g.rotateY(Math.PI); g.translate(0, 5.76, HZ - .3); add('sign', g); } x += adv[c]; } }

  // ---------- glass walls: mullions + transoms (south both sides, east)
  const panes = [], bay = 3.6;
  const glassWall = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / bay), dx = (x1 - x0) / n, dz = (z1 - z0) / n, al = Math.abs(dx) > Math.abs(dz), ry = al ? 0 : Math.PI / 2, w = L / n;
    for (let i = 0; i <= n; i++) { const x = x0 + dx * i, z = z0 + dz * i; box('frame', .16, H, .34, x, H / 2, z, ry, .03); box('brass', .05, H, .05, x + (al ? 0 : (x > 0 ? -.19 : .19)), H / 2, z + (al ? (z > 0 ? -.19 : .19) : 0)); }
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; for (const [y, h] of [[.12, .24], [2.95, .12], [6.1, .12], [H - .15, .3]]) box('frame', L, h, .26, mx, y, mz, ry, .02); box('brass', L, .03, .3, mx, .26, mz, ry);
    for (let i = 0; i < n; i++) for (const [y0, y1] of [[.24, 2.9], [3.0, 6.05], [6.15, H - .3]]) panes.push({ x: x0 + dx * (i + .5), z: z0 + dz * (i + .5), y: (y0 + y1) / 2, w: w - .12, h: y1 - y0, yaw: ry, alive: true }); };
  glassWall(4.98, HZ, HX, HZ); glassWall(-4.98, HZ, -HX, HZ); glassWall(HX, -HZ, HX, HZ);
  const glassMat = new THREE.MeshStandardMaterial({ color: '#8fb4e8', metalness: .9, roughness: .06, transparent: true, opacity: .1, depthWrite: false, envMapIntensity: 1.6, side: THREE.DoubleSide });
  const pg = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), glassMat, panes.length), m4 = new THREE.Matrix4(), qu = new THREE.Quaternion(), YA = new THREE.Vector3(0, 1, 0);
  const setPane = (i, on) => { const p = panes[i]; m4.compose(new THREE.Vector3(p.x, p.y, p.z), qu.setFromAxisAngle(YA, p.yaw), new THREE.Vector3(on ? p.w : 0, on ? p.h : 0, 1)); pg.setMatrixAt(i, m4); pg.instanceMatrix.needsUpdate = true; p.alive = on; };
  panes.forEach((p, i) => setPane(i, true)); pg.frustumCulled = false; pg.renderOrder = 3; pg.name = 'panes'; group.add(pg);

  // ---------- ceiling: walnut coffers, 5 rows of lamps
  const slab = new THREE.PlaneGeometry(HX * 2 + 1, HZ * 2 + 1).rotateX(Math.PI / 2); slab.translate(0, H + .5, 0); add('ceil', slab);
  const NX = 7, NZ = 5, cw = HX * 2 / NX, cd = HZ * 2 / NZ;
  for (let i = 0; i <= NX; i++) box('wood2', .42, .55, HZ * 2, -HX + i * cw, H + .2, 0, 0, .05);
  for (let j = 0; j <= NZ; j++) box('wood2', HX * 2, .5, .42, 0, H + .21, -HZ + j * cd, 0, .05);
  const lampG = new RoundedBoxGeometry(2.1, .08, 1.1, 1, .03), lamps = new THREE.InstancedMesh(lampG, new THREE.MeshBasicMaterial({ color: '#ffffff' }), NX * NZ), lampC = new THREE.Color(), rows = Array(NZ).fill(1), lampNow = new Float32Array(NZ).fill(1);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = -HX + (i + .5) * cw, z = -HZ + (j + .5) * cd; lamps.setMatrixAt(j * NX + i, m4.makeTranslation(x, H + .02, z)); lamps.setColorAt(j * NX + i, lampC.set('#fff')); for (const s of [-1, 1]) box('brass', 2.24, .1, .06, x, H + .02, z + s * .58); for (const s of [-1, 1]) box('brass', .06, .1, 1.2, x + s * 1.09, H + .02, z); }
  lamps.frustumCulled = false; group.add(lamps);

  // ---------- wall sconces + shelves of unread business books beside the screen
  const sc = []; for (const s of [-1, 1]) sc.push([s * 10.98, -HZ + .5, 1]); for (const s of [-1, 1]) sc.push([s * 4.6, HZ - .5, -1]);
  for (const [x, z, f] of sc) { cyl('brass', .16, .09, .3, x, 3.35, z + f * .02); cyl('sconce', .1, .1, .5, x, 3.75, z + f * .02, 14); cyl('brass', .13, .16, .07, x, 4.03, z + f * .02); }

  // ---------- merge
  for (const k in bins) { for (const g of bins[k]) { if (k !== 'book') g.deleteAttribute('color'); if (fitted.has(k) && T?.fit) try { T.fit(g, { wood: 'walnut', wood2: 'walnut', brass: 'brass', marble: 'marbleBlack', ceil: 'ceilingTile', leather: 'leather', black: 'blackPlastic' }[k]); } catch {} }
    const g = mergeGeometries(bins[k], false); if (!g) { console.warn('[office] merge failed', k); continue; } const me = new THREE.Mesh(g, mats[k]); me.name = 'office_' + k; me.castShadow = k === 'frame' || k === 'wood' || k === 'marble'; me.receiveShadow = k !== 'sconce'; me.matrixAutoUpdate = false; group.add(me); }

  // ---------- light
  const L = {}; L.sun = new THREE.DirectionalLight('#ffb066', 5); L.sun.castShadow = true; const sh = L.sun.shadow; sh.mapSize.set(2048, 2048); Object.assign(sh.camera, { left: -21, right: 21, top: 12, bottom: -12, near: 5, far: 90 }); sh.bias = -.0005; sh.normalBias = .035; sh.radius = 3;
  L.hemi = new THREE.HemisphereLight('#6d86b8', '#4a2c18', .6);
  L.key = new THREE.SpotLight('#ffd9a8', 240, 24, .95, .9, 1.6); L.key.position.set(0, 8.7, 2.5);
  L.screen = new THREE.SpotLight('#7f9fe8', 52, 34, 1.25, 1, 1.5); L.screen.position.set(0, 5.4, -13.2); L.screen.target.position.set(0, 0, 3);
  L.rim = new THREE.DirectionalLight('#7fa8ff', .8); L.rim.position.set(-16, 11, -4);
  group.add(L.sun, L.sun.target, L.hemi, L.key, L.key.target, L.screen, L.screen.target, L.rim, L.rim.target);

  // light shafts through the east glass: additive slabs that follow the sun
  const shaftMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color('#ffb066') }, k: { value: .1 }, t: { value: 0 } },
    vertexShader: 'varying vec2 vU; varying vec3 vP; void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: 'varying vec2 vU; varying vec3 vP; uniform vec3 c; uniform float k,t; void main(){ float d=.65+.35*sin(vP.x*1.7+vP.y*2.1+t*.35)*sin(vP.z*2.3-t*.22+vP.y); float e=smoothstep(0.,.25,vU.y)*smoothstep(1.,.75,vU.y); float a=pow(max(0.,1.-vU.x),1.5)*e*d*smoothstep(.6,3.,distance(vP,cameraPosition)); gl_FragColor=vec4(c*a*k,1.); }' });
  const shafts = new THREE.Mesh(new THREE.BufferGeometry(), shaftMat); shafts.frustumCulled = false; shafts.renderOrder = 4; shafts.userData.noReflect = true; group.add(shafts);
  const buildShafts = dir => { const P = [], U = [], I = []; let n = 0; const reach = 26; for (let i = 0; i < 8; i++) { const z = -HZ + (i + .5) * (HZ * 2 / 8); for (const off of [-1.1, 0, 1.1]) { // three thin sheets per bay
        const a = [HX, 8.6, z + off], b = [HX, .4, z + off]; for (const q of [a, b]) { P.push(...q); } for (const q of [a, b]) { P.push(q[0] - dir.x * reach, q[1] - dir.y * reach, q[2] - dir.z * reach); } U.push(0, 1, 0, 0, 1, 1, 1, 0); I.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); n += 4; } }
    const g = shafts.geometry, op = g.attributes.position; if (op) { op.array.set(P); op.needsUpdate = true; return; } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); };

  // dust in the light
  const DN = 420, dp = new Float32Array(DN * 3); for (let i = 0; i < DN; i++) dp.set([(Math.random() - .5) * 36, Math.random() * 8, (Math.random() - .5) * 26], i * 3);
  const dustG = new THREE.BufferGeometry(); dustG.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  const dustM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, c: { value: new THREE.Color('#ffcf9a') } },
    vertexShader: 'uniform float t; varying float a; void main(){ vec3 p=position; p.x+=sin(t*.13+position.z*3.)*1.2; p.y=mod(p.y+t*.05+sin(t*.2+p.x)*.2,8.); p.z+=cos(t*.11+position.x*2.)*1.1; vec4 m=viewMatrix*vec4(p,1.); a=(.35+.65*fract(position.x*7.3))*smoothstep(1.,4.,-m.z)*smoothstep(26.,10.,-m.z)*(.5+.5*sin(t*.9+position.y*20.)); gl_Position=projectionMatrix*m; gl_PointSize=clamp(34./-m.z,1.,6.); }',
    fragmentShader: 'uniform vec3 c; varying float a; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(c*a*smoothstep(.5,.0,d)*.55,1.); }' });
  const dust = new THREE.Points(dustG, dustM); dust.frustumCulled = false; dust.userData.noReflect = true; group.add(dust);

  // ---------- state
  const api = { group, floor, lights: L, panes, HX, HZ, H, day: null, p2: 0, dim: 1, lampK: 1 };
  const sunDir = new THREE.Vector3(); let wait = 0, dimWas = 1, shownT = -1, envRT = null, envAt = -9, storm = 0, flick = 0;
  api.setTime = (t, force) => { G.room.time = t; if (!force && Math.abs(t - shownT) < .002) return; shownT = t; const d = api.day = daylight(t); storm = Math.max(0, 1 - Math.abs(t - .62) / .16);
    const sk = G.room.skyline?.light; sunDir.set(Math.cos(d.az), Math.tan(d.h), Math.sin(d.az)).normalize(); L.sun.position.copy(sunDir).multiplyScalar(46); L.sun.color.copy(d.sun); L.hemi.color.copy(d.sky); L.hemi.groundColor.copy(d.gr); shaftMat.uniforms.c.value.copy(d.sun); dustM.uniforms.c.value.copy(d.sun).lerp(cA.set('#ffffff'), .3); buildShafts(sunDir); G.sun = L.sun; G.sunDir = sunDir; apply(); envAt = -9; wait = 0; };
  const apply = () => { const d = api.day, dm = G.roomDim ?? 1, k = (1 - api.p2) * dm; if (!d) return; dimWas = dm; L.sun.intensity = d.si * k; L.hemi.intensity = d.fi * .7 * (k * .85 + .15) * api.dim; shaftMat.uniforms.k.value = .0026 * d.si * k; shafts.visible = k > .02; let on = 0; for (const r of lampNow) on += r / NZ; L.key.intensity = 240 * (.45 + .55 * d.lamp) * on * k * api.lampK; L.screen.intensity = 52 * (1.15 - .35 * d.lamp) * k; L.rim.intensity = .8 * k; for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const fl = (i === 5 && j === 3) ? (flick > .5 ? .08 : 1) : 1; lampC.set('#ffd6a0').multiplyScalar((.06 + 1.55 * d.lamp * lampNow[j] * fl) * k); lamps.setColorAt(j * NX + i, lampC); } lamps.instanceColor.needsUpdate = true; if (G.scene) G.scene.environmentIntensity = d.env * (api.p2 > .5 ? 1.4 : 1) * (.12 + .88 * dm); };
  api.apply = apply;
  let pm = null; const envPos = new THREE.Vector3(0, 2.2, 0); // one generator for good: its shaders are compiled once, a bake is 6 tiny views of the bare shell
  api.bakeEnv = () => { const R = G.renderer; if (!R || !G.scene || api.p2 > .5 || G.state === 'boot' || (G.boot && !G.ready)) return; envAt = G.rt || 0; const hid = [], hide = o => { if (o.visible) { o.visible = false; hid.push(o); } };
    let top = G.room.group; while (top?.parent && top.parent !== G.scene) top = top.parent; for (const o of G.scene.children) if (o !== top && !o.isLight && !/meet|wall|screen/i.test(o.name)) hide(o); for (const o of G.room.group?.children || []) if (o !== group && o !== G.room.skyline?.group && !o.isLight) hide(o); hide(shafts); hide(dust);
    const ob = R.shadowMap.autoUpdate, ex = R.toneMapping; R.shadowMap.autoUpdate = false;
    try { pm ||= new THREE.PMREMGenerator(R); const rt = pm.fromScene(G.scene, .03, .1, 400, { size: 128, position: envPos }); G.scene.environment = rt.texture; envRT?.dispose(); envRT = rt; } catch (e) { console.warn('[office] env', e.message); }
    R.toneMapping = ex; R.shadowMap.autoUpdate = ob; for (const o of hid) o.visible = true; };
  api.lightRow = (i, on) => { rows[i] = on ? 1 : 0; }; api.lightRows = NZ; G.room.lightRow = api.lightRow; G.room.lightRows = NZ;
  api.breakPane = i => { if (panes[i]?.alive) { setPane(i, false); return panes[i]; } }; api.restorePanes = () => panes.forEach((p, i) => p.alive || setPane(i, true));
  G.room.window = { center: [HX, 4.5, 0], w: 7.2, h: 9, normal: [-1, 0, 0], panes: () => panes.map((p, i) => [p, i]).filter(([p]) => p.x > HX - 1 && Math.abs(p.z) < 3.7).map(a => a[1]), break() { for (const i of this.panes()) api.breakPane(i); } };
  // the blue screen takes the furniture too: whatever its front has passed is gone (and nobody bumps into it any more), and stands there again for the next fight
  let eaten = null; const wp = new THREE.Vector3();
  const loose = () => { const l = []; for (const n of ['furniture', 'secrets', 'destruction']) for (const o of G.room[n]?.group?.children || []) l.push(o); if (G.room.empties?.group) l.push(G.room.empties.group); for (const p of G.props || []) if (p.obj && !l.includes(p.obj)) l.push(p.obj); return l; };
  const eat = k => {
    if (k <= .001) { if (eaten) { for (const o of eaten.hid) o.visible = true; for (const s of G.arena?.solids || []) if (s._os) { s._os = 0; s.gone = false; } eaten = null; } return; }
    if (!eaten) { const c = G.room.osworld?.U?.uEatC?.value || G.boss?.pos || wp.set(0, 0, 0); eaten = { x: c.x, z: c.z, hid: [], todo: loose().filter(o => o.visible).map(o => { o.getWorldPosition(wp); return [o, Math.hypot(wp.x - c.x, wp.z - c.z)]; }) }; }
    const R = k >= .98 ? 1e9 : Math.pow(k, 1.35) * 46 + k * 4; eaten.todo = eaten.todo.filter(([o, d]) => { if (d > R) return true; if (o.visible) { o.visible = false; eaten.hid.push(o); } return false; });
    for (const s of G.arena?.solids || []) if (!s.gone && Math.hypot(s.x - eaten.x, s.z - eaten.z) < R) { s.gone = true; s._os = 1; } };
  api.setPhase2 = k => { api.p2 = k; const vis = k < .98; for (const o of group.children) if (o.isMesh || o.isPoints) o.visible = vis; try { eat(k); } catch (e) { console.warn('[office] eat', e.message); } apply(); };
  api.reset = () => { rows.fill(1); api.setPhase2(0); api.restorePanes(); };
  api.setTime(G.room.time || 0, true);

  const timeFor = () => { const n = G.run?.lineup?.length || G.run?.total || 9, i = G.run?.index ?? 0; return n > 1 ? Math.min(1, i / (n - 1)) : 0; };
  let goal = null; G.bus?.on('empEnter', () => { if (!G.look) goal = timeFor(); }); G.bus?.on('state', s => { if (s?.to === 'title') { if (!G.look) goal = 0; api.reset(); } });
  let dirty = 0, flashed = false;
  api.update = (G, dt, raw) => { const r = raw ?? dt; shaftMat.uniforms.t.value += r; dustM.uniforms.t.value += r;
    if (goal != null) { const c = G.room.time, d = goal - c; if (Math.abs(d) < .003) { api.setTime(goal, true); goal = null; envAt = -9; } else api.setTime(c + Math.sign(d) * Math.min(Math.abs(d), r * .07)); }
    for (let j = 0; j < NZ; j++) if (lampNow[j] !== rows[j]) { lampNow[j] += Math.sign(rows[j] - lampNow[j]) * Math.min(Math.abs(rows[j] - lampNow[j]), r * 9); dirty = 1; }
    if (Math.random() < r * (flick ? 9 : .12)) { flick = flick ? 0 : 1; dirty = 1; }
    if (dirty || (G.roomDim ?? 1) !== dimWas) { dirty = 0; apply(); }
    const fl = G.room.skyline?.light?.flash || 0; if (fl > .01 || flashed) { flashed = fl > .01; if (api.day) { L.rim.intensity = (.8 + fl * 5) * (1 - api.p2) * (G.roomDim ?? 1); L.hemi.intensity = (api.day.fi * .7 + fl * 1.1) * ((1 - api.p2) * .85 + .15) * api.dim; } }
    if (envAt < 0 && goal == null && G.state !== 'boot' && (G.ready || !G.boot) && (wait += r) > 1.2) { wait = 0; api.bakeEnv(); } };
  api.late = () => { if (floor.enabled) floor.render(); };
  return api;
}
