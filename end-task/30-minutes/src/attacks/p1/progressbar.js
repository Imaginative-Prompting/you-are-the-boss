// 99%: a copy dialog as a colossal greatsword. The title bar is the crossguard, the Cancel button the pommel, the bar the blade.
// Hold: it fills in jerks and then stalls at 99% for as long as you like. Release: the last block pops in and it comes down.
// Then the blocks burst out of the blade and rain down left and right of it: whoever rolled sideways has to roll again.
import * as THREE from 'three';

const N = 20;                                   // 20 blocks, 5 % each
const BLUE = 0x0a58ff, ICE = 0x9fd0ff;
const FONT = 'Tahoma, Verdana, "DejaVu Sans", sans-serif';
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const _e = new THREE.Euler(0, 0, 0, 'YXZ'), _c = new THREE.Color(), _x = new THREE.Vector3();
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, k) => a + (b - a) * k;

// ---- the dialog, drawn from scratch ----
function bevel(g, x, y, w, h, sunk) {
  g.fillStyle = '#c3c3c3'; g.fillRect(x, y, w, h);
  g.fillStyle = sunk ? '#7a7a7a' : '#ffffff'; g.fillRect(x, y, w, 4); g.fillRect(x, y, 4, h);
  g.fillStyle = sunk ? '#ffffff' : '#5a5a5a'; g.fillRect(x, y + h - 4, w, 4); g.fillRect(x + w - 4, y, 4, h);
}
function titleBar(g, x, y, w, h, text, dead) {
  const gr = g.createLinearGradient(x, 0, x + w, 0);
  gr.addColorStop(0, dead ? '#7d7d7d' : '#05107a'); gr.addColorStop(1, dead ? '#b5b5b5' : '#2f86d6');
  g.fillStyle = gr; g.fillRect(x, y, w, h);
  g.fillStyle = '#fff'; g.font = `bold ${h * .62 | 0}px ${FONT}`; g.textBaseline = 'middle'; g.textAlign = 'left';
  g.fillText(text, x + h * .3, y + h * .54);
  for (let i = 0; i < 3; i++) {
    const s = h * .74, bx = x + w - (3 - i) * (s + 3) - 3, by = y + h * .13;
    bevel(g, bx, by, s, s); g.strokeStyle = '#111'; g.lineWidth = Math.max(2, s * .1); g.beginPath();
    if (i === 0) { g.moveTo(bx + s * .25, by + s * .72); g.lineTo(bx + s * .7, by + s * .72); }
    if (i === 1) g.rect(bx + s * .24, by + s * .24, s * .5, s * .46);
    if (i === 2) { g.moveTo(bx + s * .28, by + s * .27); g.lineTo(bx + s * .72, by + s * .7); g.moveTo(bx + s * .72, by + s * .27); g.lineTo(bx + s * .28, by + s * .7); }
    g.stroke();
  }
}
const folder = (g, x, y, open) => {
  g.fillStyle = '#b8860b'; g.fillRect(x, y, 34, 12); g.fillRect(x, y + 8, 84, 52);
  g.fillStyle = '#ffd75e'; g.beginPath(); g.moveTo(x, y + 62); g.lineTo(x + (open ? 18 : 4), y + 22); g.lineTo(x + (open ? 102 : 88), y + 22); g.lineTo(x + 84, y + 62); g.fill();
};
let L = null;                                   // everything is built once and used again: no hitch on the second swing
export function build() {
  if (L) return L;
  const root = new THREE.Group(), blade = new THREE.Group(); root.add(blade);
  const grey = new THREE.MeshStandardMaterial({ color: 0xb4b4b4, roughness: .5, metalness: .1, emissive: 0x444444, emissiveIntensity: .22 });
  const light = new THREE.MeshStandardMaterial({ color: 0xd6d6d6, roughness: .5, emissive: 0x888888, emissiveIntensity: .2 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x3a3a40, roughness: .8 });
  const box = new THREE.BoxGeometry(1, 1, 1);
  const bar = (m, x, y, z, sx, sy, sz, to = blade) => { const o = new THREE.Mesh(box, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; to.add(o); return o; };
  // blade: unit length along +Y, scaled as it grows. x = width, z = thickness
  bar(dark, 0, .5, 0, .98, 1, .3);
  for (const z of [-.2, .2]) { bar(light, -.56, .5, z, .12, 1.0, .12); bar(grey, .56, .5, z, .12, 1.0, .12); }
  bar(grey, -.56, .5, 0, .14, 1, .3); bar(grey, .56, .5, 0, .14, 1, .3);
  const tip = bar(light, 0, 1, 0, 1.24, .012, .52);
  const blockMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1, roughness: .35 });
  // the glow follows the instance colour
  blockMat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef USE_INSTANCING_COLOR\n totalEmissiveRadiance *= vColor.rgb;\n#endif\n#ifdef USE_COLOR\n totalEmissiveRadiance *= vColor.rgb;\n#endif'); };
  const blocks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), blockMat, N);
  blocks.frustumCulled = false; blocks.castShadow = true;
  for (let i = 0; i < N; i++) blocks.setColorAt(i, _c.set(BLUE));
  const wrap = new THREE.Group(); wrap.add(root);
  const blocks2 = new THREE.InstancedMesh(blocks.geometry, blockMat, N); blocks2.frustumCulled = false; blocks2.castShadow = true; for (let i = 0; i < N; i++) blocks2.setColorAt(i, _c.set(BLUE));
  // crossguard = title bar
  const tc = document.createElement('canvas'); tc.width = 768; tc.height = 96;
  const tg = tc.getContext('2d'); bevel(tg, 0, 0, 768, 96); titleBar(tg, 8, 8, 752, 80, 'Copying…');
  const tt = new THREE.CanvasTexture(tc); tt.colorSpace = THREE.SRGBColorSpace; tt.anisotropy = 4;
  const tm = new THREE.MeshStandardMaterial({ map: tt, emissiveMap: tt, emissive: 0xffffff, emissiveIntensity: .4, roughness: .55 });
  const guard = new THREE.Mesh(new THREE.BoxGeometry(2.7, .36, .5), [grey, grey, light, grey, tm, tm]); guard.castShadow = true; root.add(guard);
  // grip + pommel = Cancel button
  bar(dark, 0, -.42, 0, .13, .6, .13, root);
  const cc = document.createElement('canvas'); cc.width = 256; cc.height = 96;
  const cg = cc.getContext('2d'); bevel(cg, 0, 0, 256, 96); cg.fillStyle = '#111'; cg.font = `40px ${FONT}`; cg.textAlign = 'center'; cg.textBaseline = 'middle'; cg.fillText('Cancel', 128, 48);
  const ct = new THREE.CanvasTexture(cc); ct.colorSpace = THREE.SRGBColorSpace;
  const cm = new THREE.MeshStandardMaterial({ map: ct, emissiveMap: ct, emissive: 0xffffff, emissiveIntensity: .3, roughness: .6 });
  const pom = new THREE.Mesh(new THREE.BoxGeometry(.7, .28, .3), [grey, grey, light, grey, cm, cm]); pom.position.y = -.82; root.add(pom);
  // the dialog that floats beside it
  const pc = document.createElement('canvas'); pc.width = 640; pc.height = 288; const pg = pc.getContext('2d');
  const pt = new THREE.CanvasTexture(pc); pt.colorSpace = THREE.SRGBColorSpace; pt.anisotropy = 4;
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(2.2, .99), new THREE.MeshBasicMaterial({ map: pt, transparent: true, toneMapped: false, depthWrite: false }));
  panel.renderOrder = 6; wrap.add(panel);
  // the fan of light behind the swing
  const F = 22, fp = new Float32Array((F + 1) * 6), fa = new Float32Array((F + 1) * 2), ix = [];
  for (let i = 0; i < F; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3)); fg.setAttribute('al', new THREE.BufferAttribute(fa, 1)); fg.setIndex(ix);
  const fm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { o: { value: 0 } },
    vertexShader: 'attribute float al; varying float a; void main(){ a = al; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'uniform float o; varying float a; void main(){ gl_FragColor = vec4(mix(vec3(.05,.2,1.6), vec3(1.,1.7,3.), a*a), a*o); }' });
  const fan = new THREE.Mesh(fg, fm); fan.frustumCulled = false; fan.visible = false; wrap.add(fan);
  const am = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, o: { value: 0 }, s: { value: new THREE.Vector2(2.5, 13) } },
    vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'uniform float t,o; uniform vec2 s; varying vec2 u; void main(){ vec2 p = u*s, e = min(p, s-p); float b = step(min(e.x,e.y), .09), d = step(.5, fract((p.x+p.y)*1.4 - t*2.2)); gl_FragColor = vec4(mix(vec3(.15,.45,2.2), vec3(2.2), d)*b + vec3(.03,.16,.9)*(1.-b), (b*.95 + .16*(1.-b))*o); }' });
  const ants = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), am); ants.renderOrder = 3; ants.visible = false; wrap.add(ants);
  // what it leaves on the floor: the number it got to, stretched like a road marking so that it reads from the chair
  const nc = document.createElement('canvas'); nc.width = 256; nc.height = 1024; const nt = new THREE.CanvasTexture(nc); nt.colorSpace = THREE.SRGBColorSpace; nt.anisotropy = 8;
  const stamp = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: nt, color: new THREE.Color(.12, .5, 2.4), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); stamp.renderOrder = 2;
  const number = txt => { const g = nc.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 256, 1024); g.fillStyle = '#fff'; g.font = `900 100px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.setTransform(Math.min(1, 236 / g.measureText(txt).width), 0, 0, 9.6, 128, 540); g.fillText(txt, 0, 0); nt.needsUpdate = true; };
  L = { stamp, number, blocks2, ants, am, wrap, root, blade, blocks, panel, pg, pt, fan, fp, fa, fg, fm, F, tip, key: '' };
  return L;
}
function paint(o, pct, left, file, dead) {
  if (!o) return;
  const key = pct + left + file + dead; if (key === o.key) return; o.key = key;
  const g = o.pg; g.clearRect(0, 0, 640, 288);
  bevel(g, 0, 0, 640, 288); titleBar(g, 8, 8, 624, 44, dead ? 'Copying… (Not Responding)' : 'Copying… ' + pct + '%', dead);
  folder(g, 40, 82); folder(g, 500, 82, true);
  const k = (pct * 7 % 100) / 100, sx = 140 + k * 320, sy = 100 - Math.sin(k * Math.PI) * 34;
  g.fillStyle = '#fff'; g.fillRect(sx, sy, 34, 42); g.strokeStyle = '#333'; g.lineWidth = 2; g.strokeRect(sx, sy, 34, 42); g.fillStyle = '#456'; for (let i = 0; i < 4; i++) g.fillRect(sx + 6, sy + 9 + i * 8, 22, 2);
  g.fillStyle = '#111'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `25px ${FONT}`; g.fillText(file, 30, 180);
  g.font = `bold 34px ${FONT}`; g.fillStyle = dead ? '#666' : left[0] === '-' || /year|Fail/.test(left) ? '#b00000' : '#111'; g.fillText(left, 30, 236);
  if (dead) { g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(0, 0, 640, 288); }
  o.pt.needsUpdate = true;
}

// it fills the way they always filled: in jerks, and never the last one
const FILL = [[0, 0], [.16, .35], [.34, .35], [.48, .7], [.64, .7], [.8, .99]];
function fillAt(t) { for (let i = 1; i < FILL.length; i++) if (t < FILL[i][0]) { const a = FILL[i - 1], b = FILL[i]; return lerp(a[1], b[1], (t - a[0]) / (b[0] - a[0])); } return .99; }
const FILES = ['staff.xls  →  outside', 'loyalty.doc  →  bin', 'pension.txt  (0 KB)', 'severance.zip  →  me', 'goodbye_final_FINAL2.doc', 'teamspirit.exe  →  bin'];
const STALL = [[0, '1 second left'], [.42, '14 years left'], [1.0, 'Calculating…'], [1.55, '-3 seconds left'], [2.1, '1 second left']];
const HOLDMAX = 2.6;
let uses = 0;

export default {
  id: 'progressbar', name: '99%', phase: 1, btn: 'heavy', dir: 'b', cd: 7,
  desc: 'Hold: the bar hangs at 99%. Let go: 100%, across the whole room. Press again: VERIFY, all the way round.',
  tip: 'For people who roll at the wind-up. Let go when they land.',
  *run(G, b, A) {
    const o = G.headless ? null : build(), n = uses++, file = FILES[n % FILES.length], pos = b.pos, rnd = () => (G.rng ? G.rng() : Math.random());
    const hx = (G.arena?.hx ?? 17) - .8, hz = (G.arena?.hz ?? 13) - .8;
    if (o) { o.blocks.removeFromParent(); o.blocks.visible = true; A.add(o.wrap); A.add(o.blocks); o.fan.visible = o.ants.visible = false; o.fm.uniforms.o.value = 0; o.key = ''; o.root.scale.setScalar(1); }
    let th = -.1, roll = -.5, len = .4, py = 3.05, p = 0, shakeA = 0, white = 0, tipOn = 0, own = o && o.blocks;

    // everything that moves is put in place here, once a frame
    let bad = false; const safe = f => () => { if (!o || bad) return; try { f(); } catch (e) { bad = true; console.error('[progressbar] picture', e); } };   // the blow never depends on the picture
    const place = safe(() => {
      const y = b.yaw, t = G.t, jx = shakeA ? Math.sin(t * 91) * shakeA : 0;
      _e.set(th, y, roll + jx); o.root.quaternion.setFromEuler(_e);
      o.root.position.set(pos.x + Math.sin(y) * .35, py, pos.z + Math.cos(y) * .35);
      o.blade.position.y = .2; o.blade.scale.set(1, Math.max(.01, len), 1); o.tip.scale.y = .1 / Math.max(.3, len);
      o.root.updateMatrixWorld(true);
      if (own) {
        for (let i = 0; i < N; i++) {
          const f = clamp(p * N - i, 0, 1), last = i === N - 1, on = last ? tipOn : f, h = len / N;
          _p.set(0, .2 + h * (i + .5), 0).applyMatrix4(o.root.matrixWorld);
          if (on > 0) _s.set(.92 * on, h * .8, .44 * on); else _s.setScalar(.0001);
          _m.compose(_p, o.root.quaternion, _s); own.setMatrixAt(i, _m);
          const run = Math.max(0, 1 - Math.abs(i / N - (t * 1.6 % 1.3)) * 7), g = .85 + run * 1.1 + white * 3.5;
          _c.set(BLUE).lerp(WHITE, clamp(white * .8 + run * .12, 0, 1)).multiplyScalar(g); own.setColorAt(i, _c);
        }
        own.instanceMatrix.needsUpdate = own.instanceColor.needsUpdate = true;
      }
      const rx = Math.cos(y), rz = -Math.sin(y);
      o.panel.position.set(pos.x - rx * 2.6 + Math.sin(y) * .6, 3.95 + Math.sin(t * 2) * .05, pos.z - rz * 2.6 + Math.cos(y) * .6);
      o.panel.quaternion.copy(G.camera.quaternion);
      if (o.ants.visible) { o.am.uniforms.t.value = t; o.ants.position.set(pos.x + Math.sin(y) * 6.5, .035, pos.z + Math.cos(y) * 6.5); o.ants.rotation.y = y; o.ants.scale.set(2.5, 1, 13); }
    });

    // ---- 1. it comes out of nowhere, title bar first, and fills the way they always filled ----
    A.winding = true; A.pose('raise', .3); A.track(1.8); A.sfx('progress_open', { vol: .8 });
    if (n % 2 === 0) A.say(['Copying. Two minutes.', 'This will only take a second.', 'Don’t turn anything off.', 'It’s nearly there.'][(n / 2) % 4]);
    paint(o, 0, '3 seconds left', file);
    yield* A.tween(.28, k => { const e = 1 - (1 - k) ** 3; len = lerp(.4, 6.2, e); th = lerp(.5, -.12, e); if (o) o.panel.scale.setScalar(Math.max(.01, e)); place(); });
    A.sfx('progress_fill', { vol: .9 });
    let t = 0, hurt = b.lastHurt, knocked = -9, full = false;
    while (!full) {
      t += (yield) || 1 / 60;
      if (b.lastHurt !== hurt) { hurt = b.lastHurt; t = Math.max(0, t - .16); knocked = G.t; }   // hit him now and it slips back
      p = fillAt(t * 1.12); full = p >= .989; shakeA = .004; th = -.12 - .1 * p;
      paint(o, Math.round(p * 100), G.t - knocked < .4 ? 'Failed. Retrying…' : p < .3 ? '3 seconds left' : p < .69 ? '2 minutes left' : '11 minutes left', file); place();
      if (t > .3 && !A.holding) break;                                                        // let go early: a short bar, a small blow
    }

    // ---- 2. ninety-nine. It hangs for as long as he likes ----
    const t99 = G.t; let said = false;
    if (full) { A.sfx('progress_stall', { vol: .8 }); A.track(1.15); if (o) { o.ants.visible = true; o.am.uniforms.o.value = 1; } }
    yield* A._holdPeak(full ? HOLDMAX : .001, () => {
      const h = G.t - t99; shakeA = .012 + .03 * clamp(h / HOLDMAX, 0, 1); tipOn = Math.sin(G.t * 38) > .55 ? .55 : 0;   // the last block tries, and tries
      let left = STALL[0][1]; for (const s of STALL) if (h >= s[0]) left = s[1];
      paint(o, 99, left, file, h > 2.05); if (h > .85 && !said) { said = true; A.say(['It’s thinking.', 'It always does this.', 'Don’t touch it.', 'One percent. That’s nothing.'][n % 4]); }
      place();
    });
    A.winding = false; A.wound = true; A.track(0);
    const held = G.t - t99, perfect = full && held > .02 && held < .2, D = perfect ? .32 : full ? .4 : .36;
    const L1 = full ? 13 : 6.5 + 5 * p, W = full ? 2.5 : 1.9, y0 = b.yaw, fx = Math.sin(y0), fz = Math.cos(y0);

    // ---- 3. one hundred. From here it's honest: white flash, line and landing spots lie on the floor ----
    tipOn = full ? 1 : 0; paint(o, full ? 100 : Math.round(p * 100), full ? (perfect ? 'Done. Early, even.' : 'Done.') : 'Cancelled.', file); if (o) o.ants.visible = false;
    A.sfx(full ? 'progress_done' : 'progress_cancel', { vol: 1 });
    A.strike({ shape: 'line', len: L1, w: W, delay: D, dmg: full ? 36 : 18 + 12 * p, kb: full ? 10 : 6, fx: 'slam', breaks: true, color: BLUE, why: held > .2 ? 'ROLLED EARLY' : undefined, onHit: e => { if (e && e.hp <= 0) A.say('Original deleted.'); } });
    const spots = [], put = (x, z, T, why) => spots.push({ x: clamp(x, -hx, hx), z: clamp(z, -hz, hz), T, why });
    { // where a roll ends: behind him and to both sides of him. Then up and down the blade. Then around me, for the greedy
      const e = A.target?.pos || { x: pos.x + fx * 6, z: pos.z + fz * 6 }, dx = e.x - pos.x, dz = e.z - pos.z, dl = Math.hypot(dx, dz) || 1, ux = dx / dl, uz = dz / dl, j = () => (rnd() - .5) * .7;
      const rel = (f, s, T, why) => put(e.x + ux * f + uz * s + j(), e.z + uz * f - ux * s + j(), T, why);
      if (full) {
        rel(4.6, 0, .34, 'ROLLED AWAY'); rel(3.2, 3.2, .4, 'ROLLED AWAY'); rel(3.2, -3.2, .44, 'ROLLED AWAY'); rel(.2, 4.5, .36, 'ROLLED AWAY'); rel(.2, -4.5, .42, 'ROLLED AWAY');
        for (let i = 0; i < 6; i++) { const d = 3 + i * 1.75, s = (i % 2 ? 1 : -1) * (2.6 + (i % 3) * 1.1); put(pos.x + fx * d + fz * s, pos.z + fz * d - fx * s, .62 + i * .07); }
        rel(7, 1.2, 1.0, 'PANIC ROLL'); rel(1.6, 7, 1.05, 'PANIC ROLL'); rel(1.6, -7, 1.1, 'PANIC ROLL');
        for (const s of [-1, 1]) put(pos.x + fx * 1.6 + fz * 2.5 * s, pos.z + fz * 1.6 - fx * 2.5 * s, 1.15 + s * .05, 'GREEDY');
      } else { rel(3.8, 0, .36, 'ROLLED AWAY'); rel(.2, 4.2, .42, 'ROLLED AWAY'); rel(.2, -4.2, .48, 'ROLLED AWAY'); }
    }
    for (const q of spots) A.strike({ shape: 'circle', at: q, r: 1.2, delay: D + q.T, dmg: 11, kb: 3, fx: 'spark', color: BLUE, sfx: 'progress_block', group: 'blocks', gap: .7, why: q.why, onImpact: () => G.floormem?.scorch?.(q.x, q.z, .7, .5) });
    yield* A.tween(D * .5, k => { const e = Math.sin(k * Math.PI * .5); white = e; shakeA = 0; th = lerp(-.22, -.44, e); roll = lerp(-.5, -.3, e); len = lerp(6.2, 7, e); place(); });
    A.pose('slam', D * .4); if (o) { o.fan.visible = true; o.fm.uniforms.o.value = .9; }
    yield* A.tween(D * .5, k => {
      const e = k * k * k; th = lerp(-.44, Math.PI / 2 + .015, e); roll = lerp(-.3, 0, Math.min(1, k * 1.6)); len = lerp(7, L1 - .6, k * k); py = lerp(3.05, .42, e); white = 1 - k * .4; place();
      if (!o) return;
      const a0 = lerp(-.44, th, .12), ox = o.root.position.x, oz = o.root.position.z;
      for (let i = 0; i <= o.F; i++) {
        const u = i / o.F, a = lerp(a0, th, u), sa = Math.sin(a), ca = Math.cos(a), c = i * 6;
        o.fp[c] = ox + fx * sa * 1.4; o.fp[c + 1] = py + ca * 1.4; o.fp[c + 2] = oz + fz * sa * 1.4; o.fp[c + 3] = ox + fx * sa * len; o.fp[c + 4] = Math.max(.05, py + ca * len); o.fp[c + 5] = oz + fz * sa * len;
        o.fa[i * 2] = u * u * .25; o.fa[i * 2 + 1] = u * u;
      }
      o.fg.attributes.position.needsUpdate = o.fg.attributes.al.needsUpdate = true;
    });

    // ---- 4. impact: the blocks burst out of the blade and rain down. That goes on by itself, he's already somewhere else ----
    A.shake(full ? 1 : .6, full ? .5 : .3); A.sfx('progress_slam', { vol: 1 }); G.flash?.(BLUE, full ? .3 : .12);
    if (perfect) A.wave({ at: { x: pos.x + fx * L1 * .62, z: pos.z + fz * L1 * .62 }, speed: 13, width: 1, maxR: 8, dmg: 12, color: ICE });
    own = null;
    safe(() => {
      const bl = o.blocks, st = o.stamp; A.remove(bl); G.scene.add(bl, st); G.floormem?.line?.(pos.x + fx * 1.2, pos.z + fz * 1.2, pos.x + fx * L1, pos.z + fz * L1, W * .5, .9);
      o.number(Math.round(full ? 100 : p * 100) + '%'); st.position.set(pos.x + fx * (L1 * .5 + .6), .03, pos.z + fz * (L1 * .5 + .6)); st.rotation.y = y0 + Math.PI; st.scale.set(W * .95, 1, L1 - 1.6);
      const fly = []; const cnt = Math.max(spots.length, Math.round(p * N));
      for (let i = 0; i < N; i++) {
        const d = .9 + (L1 - .6) * (i + .5) / N, q = spots[i], s = i % 2 ? 1 : -1, f = { x0: pos.x + fx * d, z0: pos.z + fz * d, on: i < cnt, spin: (Math.random() - .5) * 14, tilt: Math.random() * 6, h: 2.4 + Math.random() * 2.4 };
        f.x1 = q ? q.x : f.x0 + fz * s * (1 + Math.random() * 1.4); f.z1 = q ? q.z : f.z0 - fx * s * (1 + Math.random() * 1.4); f.T = q ? q.T : .4 + Math.random() * .3; f.r = q ? .66 : .34; if (q) f.h += q.T * 2; fly.push(f);
      }
      A.fork(function* () {
        const T0 = G.t;
        try {
          while (G.t - T0 < 2.9) {
            const s = G.t - T0; st.material.opacity = Math.min(1, s * 12) * clamp((2.9 - s) / 1.7, 0, 1);
            if (s > 1.95) { bl.visible = false; yield; continue; }
            for (let i = 0; i < N; i++) {
              const f = fly[i]; if (!f.on) { _s.setScalar(.0001); _m.compose(_p.set(0, -5, 0), _q.identity(), _s); bl.setMatrixAt(i, _m); continue; }
              const k = s / f.T, kk = Math.min(1, k), down = Math.max(0, s - f.T), sh = Math.max(.0001, 1 - Math.max(0, down - .12) * 2.6);
              _p.set(lerp(f.x0, f.x1, kk), .45 + Math.sin(kk * Math.PI) * f.h, lerp(f.z0, f.z1, kk)); if (k >= 1) _p.y = .3 * sh;
              _q.setFromEuler(_e.set(f.tilt + f.spin * kk, i, f.spin * .7 * kk)); _s.setScalar(f.r * sh); if (k >= 1) _s.y *= .7;
              _m.compose(_p, _q, _s); bl.setMatrixAt(i, _m);
              _c.set(BLUE).lerp(WHITE, .12 * (1 - kk)).multiplyScalar(1.1 + (k >= 1 ? 2.4 * Math.max(0, 1 - down * 6) : 0)); bl.setColorAt(i, _c);
            }
            bl.instanceMatrix.needsUpdate = true; bl.instanceColor.needsUpdate = true; yield;
          }
        } finally { bl.removeFromParent(); bl.visible = true; st.removeFromParent(); }
      });
    })();
    // ---- 5. the blade is stuck in the floor: his arms are down, that's the opening. Unless you press the same thing again:
    //         VERIFY. It never comes out of the floor, it goes round with the chair, towards the side he rolled to ----
    let REC = full ? 1.75 : 1.3, T1 = G.t, open = false, again = false, keep = L1 - .6;
    const rest = () => {
      const s = G.t - T1, k = clamp((s - REC * .45) / (REC * .5), 0, 1); len = lerp(keep, .3, k * k); white = Math.max(0, .6 - s * 2); shakeA = Math.max(0, .02 - s * .06);
      if (o) { o.fm.uniforms.o.value = Math.max(0, .9 - s * 3.6); o.fan.visible = o.fm.uniforms.o.value > 0; o.panel.scale.setScalar(Math.max(.01, 1 - clamp((s - .35) * 3, 0, 1))); o.root.scale.setScalar(Math.max(.01, 1 - k * k * k)); place(); }
      if (s > .42 && !open) { open = true; A.recover(); A.pose('slump', .4); if (full && A.landed && n % 3 === 0) A.say('Transfer complete.'); }
      return s < REC;
    };
    while (rest()) {
      const q = b.queue; if (full && q && G.t - T1 < .6 && q.btn === 'heavy' && q.dir === 'b') { b.queue = null; again = true; break; }
      yield;
    }
    if (again) {
      A.recovering = false; const e = A.target?.pos, ang = e ? Math.atan2(e.x - pos.x, e.z - pos.z) - y0 : 1, side = Math.sin(ang) >= 0 ? 1 : -1, WU = .4, DUR = .46, TURN = 4.3;
      if (o) { own = o.blocks2; A.add(own); o.panel.scale.setScalar(1); o.fan.visible = false; } p = 0; tipOn = 0; keep = 8.6;
      A.sfx('progress_fill', { vol: .8, rate: 1.7 }); A.pose(side > 0 ? 'windR' : 'windL', WU * .8); A.say(['Verifying.', 'Just checking.', 'Replace all? Yes.'][uses % 3]);
      for (let i = 0; i < 4; i++) A.strike({ shape: 'arc', yaw: y0 + side * (.45 + i * 1.05), r: 9, r0: 1.1, angle: 1.12, delay: WU + .04 + i * DUR / 4, dmg: 13, kb: 9, fx: false, color: BLUE, breaks: true, group: 'sweep', gap: 1.4, why: i < 2 ? 'GREEDY' : 'ROLLED AWAY' });
      const l0 = len; yield* A.tween(WU, k => { p = k; tipOn = k > .95 ? 1 : 0; paint(o, Math.round(k * 100), 'Verifying…', file); len = lerp(l0, 8.6, k); py = lerp(.42, .62, k); white = k * k * .7; shakeA = .012 * k; place(); });
      A.sfx('blade-drag', { vol: 1 }); A.pose(side > 0 ? 'swingR' : 'swingL', .16); A.shake(.5, DUR); A.spin(side * TURN / DUR); let sp = 0; const yS = b.yaw;
      yield* A.tween(DUR, k => {
        white = .5; shakeA = 0; place(); const x = pos.x + Math.sin(b.yaw) * 8.2, z = pos.z + Math.cos(b.yaw) * 8.2; if (G.t > sp) { sp = G.t + .05; A.fx('sparks', { x, y: .15, z }, { color: ICE }); }
        if (o) { // the light it leaves on the floor
          o.fan.visible = true; o.fm.uniforms.o.value = .85; const turned = side * TURN * k, back = Math.max(0, Math.abs(turned) - 1.9) * side;
          for (let i = 0; i <= o.F; i++) { const u = i / o.F, a = yS + lerp(back, turned, u), c = i * 6, sa = Math.sin(a), ca = Math.cos(a); o.fp[c] = pos.x + sa * 1.3; o.fp[c + 1] = .5; o.fp[c + 2] = pos.z + ca * 1.3; o.fp[c + 3] = pos.x + sa * 8.8; o.fp[c + 4] = .3; o.fp[c + 5] = pos.z + ca * 8.8; o.fa[i * 2] = u * u * .2; o.fa[i * 2 + 1] = u * u; }
          o.fg.attributes.position.needsUpdate = o.fg.attributes.al.needsUpdate = true;
        }
      });
      A.spin(0); A.sfx('progress_slam', { vol: .8, rate: 1.15 }); A.shake(.8, .35); py = .42; paint(o, 100, 'No errors found.', file); T1 = G.t; REC = 1.3; open = false; keep = 8.6;
      while (rest()) yield;
    }
    if (o) o.root.scale.setScalar(1);
  }
};
const WHITE = new THREE.Color(0xffffff);
