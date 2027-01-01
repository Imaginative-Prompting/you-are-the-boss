// LINKED LIST (s46). Everybody he has let go is on one list, and the list is made of paperclips.
// 48 clips peel off his body and swarm over him. Three salvos: a CAGE around them, a ROW through where they'll be, a CROWN that hangs over their head and drops late.
// Whatever misses sticks in the floor. Then the clips link up, clip by clip, into three chains that snap tight:  NEXT.  NEXT.  ...  YOU.
//   1 star   : the middle is safe, the lines are not       2 zigzag : straight through that middle, from him to them and past them
//   3 lasso  : closes around wherever they stand. HOLD (or press again and hold) = it waits for them to roll. Caught = reeled in, right in front of him.
// The chains work on their own: he is free to move and hit after the last salvo has left. That's what makes it an opener and not a nuke.
import * as THREE from 'three';
import { kit } from './_kit.js';

const TAU = Math.PI * 2, N = 48, LMAX = 210, TS = 13;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), fr = x => x - Math.floor(x), ez = k => k * k * (3 - 2 * k);
const COL = { a: 0xbfe6ff, b: 0x35c8ff, c: 0xff2d55 };
const LINES = ['You are all on one list.', 'Everybody here is linked. For now.', "It looks like you're next.", 'Let me take you off the list.', 'This list only gets shorter.'];

// ------------------------------------------------------------------ the look (browser only, built once, before the first use: prewarm)
let V = null;
export function view(G) {
  if (kit.headless || G.headless) return null;
  if (V) { if (V.group.parent !== G.scene) G.scene.add(V.group); return V; }
  const group = new THREE.Group(); group.name = 'linkedlist';
  const chrome = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: .17, envMapIntensity: 1.5 });
  // instance colours above 1 glow by themselves: a chain about to snap turns white-hot without a second material
  chrome.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef USE_INSTANCING_COLOR\n totalEmissiveRadiance += max(vec3(0.), vColor.rgb - 1.0) * .55;\n#elif defined(USE_COLOR)\n totalEmissiveRadiance += max(vec3(0.), vColor.rgb - 1.0) * .55;\n#endif'); };
  const mkI = (seg, r, k, n) => { const m = new THREE.InstancedMesh(new THREE.TubeGeometry(kit.clipCurve(k), seg, r, 5), chrome, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, new THREE.Color(1, 1, 1)); m.instanceColor.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = true; group.add(m); return m; };
  const clips = mkI(36, .032, 1.15, N), links = mkI(18, .036, .86, LMAX);
  // trails: one mesh, 48 ribbons
  const tg = new THREE.BufferGeometry(), tp = new Float32Array(N * TS * 6), tc = new Float32Array(N * TS * 6), ix = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < TS - 1; j++) { const o = (i * TS + j) * 2; ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
  tg.setAttribute('position', new THREE.BufferAttribute(tp, 3).setUsage(THREE.DynamicDrawUsage)); tg.setAttribute('color', new THREE.BufferAttribute(tc, 3).setUsage(THREE.DynamicDrawUsage)); tg.setIndex(ix);
  const trail = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); trail.frustumCulled = false; group.add(trail);
  // the little yellow notes: NEXT, NEXT, YOU.
  const tip = text => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.height = 128; g.font = `700 92px ${kit.FONT}`; c.width = Math.ceil(g.measureText(text).width) + 60; g.font = `700 92px ${kit.FONT}`;
    g.fillStyle = '#000'; g.fillRect(0, 0, c.width, 128); g.fillStyle = '#ffffcc'; g.fillRect(5, 5, c.width - 10, 118); g.fillStyle = '#000'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText(text, c.width / 2, 68);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(c.width / 128, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, toneMapped: false })); m.renderOrder = 30; m.visible = false; m.frustumCulled = false; group.add(m); return { m, t0: -9, x: 0, y: 0, z: 0, s: 1 }; };
  const next = [0, 1, 2, 3, 4, 5].map(() => tip('NEXT')), you = tip('YOU.'), nul = tip('NULL'); let ni = 0;

  const cl = Array.from({ length: N }, (_, i) => ({ i, st: 0, p: new THREE.Vector3(), v: new THREE.Vector3(0, -1, 0), a: new THREE.Vector3(), c1: new THREE.Vector3(), c2: new THREE.Vector3(), to: new THREE.Vector3(), t0: 0, d: 1, pw: 1, hot: 0, tone: 0, h: new Float32Array(TS * 3), hn: 0 }));
  const lk = Array.from({ length: LMAX }, () => ({ on: false, ax: 0, az: 0, bx: 0, bz: 0, s: 0, n: 0, yaw: 0, len: 1, t0: 0, ts: 99, tr: 99, tone: 0, sg: 1 })); let ln = 0;
  const TONE = [new THREE.Color(.86, .93, 1.05), new THREE.Color(.16, .62, 1.0), new THREE.Color(1.0, .1, .24)];
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), sc = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), d = new THREE.Vector3(), o = new THREE.Vector3(), c = new THREE.Color(), side = new THREE.Vector3(), cam = new THREE.Vector3(), w = new THREE.Vector3();
  let boss = null, frame = 0;
  const orbit = (i, t, out) => { const a = i * 2.39996 + t * (2.6 + 1.7 * fr(i * .73)), r = 1.3 + 1.7 * fr(i * .618), y = 3.2 + 3.6 * fr(i * .381) + Math.sin(t * 3 + i) * .2; return out.set(boss.pos.x + Math.cos(a) * r, y, boss.pos.z + Math.sin(a) * r); };
  V = {
    group, cl,
    begin(b, t) {
      boss = b; ln = 0; ni = 0; group.visible = true; for (const l of lk) l.on = false; for (const n of [...next, you, nul]) n.t0 = -9;
      for (const k of cl) { k.st = 1; k.t0 = t + k.i * .011; k.d = .62; k.hot = 0; k.tone = k.i < 16 ? 0 : k.i < 32 ? 1 : 2; const s = fr(k.i * .618), a = k.i * 2.4; k.a.set(b.pos.x + Math.cos(a) * .7 - Math.sin(b.yaw) * s * 1.6, .3 + 4 * fr(k.i * .27), b.pos.z + Math.sin(a) * .7 - Math.cos(b.yaw) * s * 1.6); k.p.copy(k.a); for (let j = 0; j < TS; j++) { k.h[j * 3] = k.a.x; k.h[j * 3 + 1] = k.a.y; k.h[j * 3 + 2] = k.a.z; } }
    },
    launch(i, x, z, delay, t, high) {
      const k = cl[i]; k.st = 2; k.t0 = t; k.d = delay; k.a.copy(k.p); k.to.set(x, 0, z); k.pw = high === 'dart' ? 1.1 : high ? 2 : 1.45;
      if (high === 'dart') { k.c1.copy(k.p).lerp(k.to, .35); k.c1.y = k.p.y * .8 + .6; k.c2.copy(k.p).lerp(k.to, .75); k.c2.y = k.p.y * .3 + .4; }
      else if (high) { k.c1.copy(k.p); k.c1.y += 1.5; k.c2.set(x, 3.4, z); }
      else { d.copy(k.p); d.x -= boss.pos.x; d.z -= boss.pos.z; d.y = 0; d.normalize(); k.c1.copy(k.p).addScaledVector(d, 3 + 3 * fr(i * .77)); k.c1.y += 2 + 3 * fr(i * .43); k.c2.set(x + (fr(i * .31) - .5) * 5, 5 + 3 * fr(i * .59), z + (fr(i * .83) - .5) * 5); }
    },
    crown(i0, n, t) { for (let j = 0; j < n; j++) { const k = cl[i0 + j]; k.st = 3; k.t0 = t; k.j = j; k.n = n; } },
    // link up: nodes [{x,z}], links appear one after another from t0 over dur, segment i snaps at ts(i)
    chain(tone, nodes, t0, dur, ts, tr) {
      let tot = 0; const seg = []; for (let i = 0; i < nodes.length - 1; i++) { const A = nodes[i], B = nodes[i + 1], L = Math.hypot(B.x - A.x, B.z - A.z) || .01; seg.push(L); tot += L; }
      let run = 0, sg = 1; for (let i = 0; i < seg.length; i++) { const A = nodes[i], B = nodes[i + 1], n = Math.max(1, Math.round(seg[i] / .66)); sg = -sg;
        for (let j = 0; j < n && ln < LMAX; j++) { const l = lk[ln++]; l.on = true; l.ax = A.x; l.az = A.z; l.bx = B.x; l.bz = B.z; l.s = (j + .5) / n; l.n = ln; l.len = seg[i]; l.yaw = Math.atan2(B.x - A.x, B.z - A.z); l.t0 = t0 + dur * (run + seg[i] * l.s) / tot; l.ts = ts(i); l.tr = tr; l.tone = tone; l.sg = sg; l.seg = i; } run += seg[i]; }
    },
    setSnap(tone, t, tr) { for (const l of lk) if (l.on && l.tone === tone) { l.ts = t; l.tr = tr; } },
    note(kind, x, z, y = 1.9, s = .55) { const n = kind === 'you' ? you : kind === 'null' ? nul : next[ni++ % next.length]; n.t0 = boss ? V.t : 0; n.x = x; n.y = y; n.z = z; n.s = s; },
    reel(t) { for (const k of cl) if (k.st === 4) { k.st = 5; k.t0 = t + .012 * k.i; k.d = .42; k.a.copy(k.p); } else if (k.st) k.st = 0; },
    end() { group.visible = false; for (const k of cl) k.st = 0; for (const l of lk) l.on = false; },
    tick(t, dt) {
      V.t = t; frame++; const e = G.emp; cam.setFromMatrixPosition(G.camera.matrixWorld);
      for (const k of cl) {
        const s = k.st, p = k.p; o.copy(p); let sz = 1;
        if (s === 1) { const u = clamp((t - k.t0) / k.d, 0, 1); orbit(k.i, t, d); p.lerpVectors(k.a, d, ez(u)); p.y += Math.sin(u * Math.PI) * .8; sz = clamp(u * 4, .01, 1); }
        else if (s === 2) { const u0 = clamp((t - k.t0) / k.d, 0, 1), u = u0 ** k.pw, v = 1 - u; p.set(0, 0, 0).addScaledVector(k.a, v * v * v).addScaledVector(k.c1, 3 * v * v * u).addScaledVector(k.c2, 3 * v * u * u).addScaledVector(k.to, u * u * u);
          if (u0 >= 1) { k.st = 4; k.t0 = t; k.v.copy(k.to).sub(k.c2).normalize(); k.v.y = Math.min(k.v.y, -.55); k.v.normalize(); p.copy(k.to).addScaledVector(k.v, -.36); k.hot = 1; } }
        else if (s === 3 && e) { const a = k.j / k.n * TAU + t * 5.2, r = 1.5; d.set(e.pos.x + Math.cos(a) * r, 5.1 + Math.sin(t * 7 + k.j) * .12, e.pos.z + Math.sin(a) * r); p.lerp(d, 1 - Math.exp(-dt * 10)); }
        else if (s === 5) { const u = clamp((t - k.t0) / k.d, 0, 1); p.lerpVectors(k.a, w.set(boss.pos.x, 2.4, boss.pos.z), u * u); p.y += Math.sin(u * Math.PI) * 1.4; sz = 1 - .6 * u; if (u >= 1) { k.st = 0; } }
        if (k.st === 0) { m4.makeScale(0, 0, 0); clips.setMatrixAt(k.i, m4); }
        else {
          if (s === 1 || s === 2 || s === 5) { d.copy(p).sub(o); if (d.lengthSq() > 1e-7) k.v.lerp(d.normalize(), .55).normalize(); } else if (s === 3) k.v.lerp(d.set(0, -1, 0), .15).normalize();
          q.setFromUnitVectors(Z, k.v); let roll = k.i * 1.7 + (s === 4 ? 0 : t * 9); if (k.st === 4) { const a = t - k.t0; roll += .5 * Math.exp(-7 * a) * Math.sin(58 * a); } q.multiply(q2.setFromAxisAngle(Z, roll));
          m4.compose(p, q, sc.setScalar(sz)); clips.setMatrixAt(k.i, m4);
        }
        k.hot = Math.max(0, k.hot - dt * 3.5); const T = TONE[k.tone], g = 1 + k.hot * 5 + (s === 3 ? .8 : 0); clips.setColorAt(k.i, c.setRGB(T.r * g, T.g * g, T.b * g));
        // ribbon
        const h = k.h; if (frame & 1) h.copyWithin(3, 0, (TS - 1) * 3); h[0] = p.x; h[1] = p.y; h[2] = p.z; const on = k.st === 2 || k.st === 5 || k.st === 3 ? 1 : k.st === 1 ? .35 : clamp(1 - (t - k.t0) * 5, 0, 1);
        for (let j = 0; j < TS; j++) {
          const b0 = j * 3, x = h[b0], y = h[b0 + 1], z = h[b0 + 2], jn = Math.min(j + 1, TS - 1) * 3, jp = Math.max(j - 1, 0) * 3; side.set(h[jp] - h[jn], h[jp + 1] - h[jn + 1], h[jp + 2] - h[jn + 2]).cross(d.set(cam.x - x, cam.y - y, cam.z - z)); const L = side.length(); const f = 1 - j / (TS - 1); side.multiplyScalar(L > 1e-6 ? .095 * f / L : 0);
          const v = (k.i * TS + j) * 6; tp[v] = x + side.x; tp[v + 1] = y + side.y; tp[v + 2] = z + side.z; tp[v + 3] = x - side.x; tp[v + 4] = y - side.y; tp[v + 5] = z - side.z;
          const I = f * on * (k.st === 2 ? 1.9 : 1.1); tc[v] = tc[v + 3] = (T.r * .8 + .2) * I; tc[v + 1] = tc[v + 4] = (T.g * .8 + .2) * I; tc[v + 2] = tc[v + 5] = (T.b * .8 + .2) * I;
        }
      }
      let n = 0;
      for (let i = 0; i < ln; i++) {
        const l = lk[i]; if (!l.on || t < l.t0) continue;
        const pop = clamp((t - l.t0) / .13, 0, 1), chg = clamp((t - l.ts + .5) / .5, 0, 1), a = t - l.ts, wv = Math.sin(Math.PI * l.s); let am, y, g = 1 + chg * chg * 1.8, sz = .4 + .6 * pop + Math.sin(pop * Math.PI) * .35;
        if (a < 0) { am = .42 * l.sg * (1 - .7 * chg) + chg * .05 * Math.sin(t * 80 + l.n); y = .1 + .6 * (1 - pop) + chg * .06; }
        else { am = .22 * Math.exp(-9 * a) * Math.sin(100 * a + l.n * .4); y = .1 + .85 * Math.min(1, a / .045) * Math.exp(-Math.max(0, a - .25) * 5); g = 1 + 7 * Math.exp(-6 * a); }
        const yaw = l.yaw + Math.atan(am * Math.PI * Math.cos(Math.PI * l.s) / l.len), dx = Math.sin(l.yaw), dz = Math.cos(l.yaw); am *= wv;
        p2.set(l.ax + (l.bx - l.ax) * l.s + dz * am, y, l.az + (l.bz - l.az) * l.s - dx * am);
        if (t > l.tr) { const u = clamp((t - l.tr - l.n * .0022) / .38, 0, 1); if (u >= 1) { l.on = false; continue; } p2.lerp(w.set(boss.pos.x, 2.2, boss.pos.z), u * u); p2.y += Math.sin(u * Math.PI) * 1.2; sz *= 1 - .5 * u; }
        const sy = Math.sin(yaw / 2), cy = Math.cos(yaw / 2), r = l.n & 1 ? .7854 : -.7854, sr = Math.sin(r), cr = Math.cos(r); q.set(sy * sr, sy * cr, cy * sr, cy * cr);
        links.setMatrixAt(n, m4.compose(p2, q, sc.setScalar(sz))); const T = TONE[l.tone]; links.setColorAt(n, c.setRGB(T.r * g, T.g * g, T.b * g)); n++;
      }
      links.count = n; links.visible = n > 0; links.instanceMatrix.needsUpdate = clips.instanceMatrix.needsUpdate = true; links.instanceColor.needsUpdate = clips.instanceColor.needsUpdate = true; tg.attributes.position.needsUpdate = tg.attributes.color.needsUpdate = true;
      for (const nn of [...next, you, nul]) { const a = t - nn.t0, life = nn === you ? 1.1 : .62; nn.m.visible = a >= 0 && a < life; if (nn.m.visible) { nn.m.position.set(nn.x, nn.y + a * .5, nn.z); nn.m.quaternion.copy(G.camera.quaternion); nn.m.scale.setScalar(nn.s * (1 + .9 * Math.exp(-a * 16)) * (a < .04 ? a / .04 : 1)); nn.m.material.opacity = clamp((life - a) * 6, 0, 1); } }
    },
  };
  const p2 = new THREE.Vector3();
  V.end(); G.scene.add(group);
  // a scene cuts in (last blow, half health): nothing may hang frozen in the air
  G.bus && G.bus.on('state', e => { if (e && e.to !== 'fight') V.end(); });
  return V;
}


export default {
  id: 'linkedlist', name: 'LINKED LIST', phase: 2, btn: 'range', dir: 'n', cd: 12, move: .4,
  desc: '48 paperclips. The ones that miss link up into three chains and snap tight: next, next, you.',
  tip: 'Takes space away, then drags them to you. HOLD again: the last loop waits until they have rolled.',
  prewarm(G) { const v = view(G); return v ? v.group : null; },
  *run(G, b, A) {
    const def = this, v = view(G), hx = G.arena.hx - .5, hz = G.arena.hz - .5, all = []; let dealt = 0, live = true, linked = false; const mul = () => Math.max(.2, (A.dmgMul ?? 1) * (A.power || 1)), left = () => (58 - dealt) / mul();
    const inb = p => ({ x: clamp(p.x, -hx, hx), z: clamp(p.z, -hz, hz) });
    // never more than 60 from one use, however unlucky they are; and one beat of it hurts once
    const onHit = (e, th) => { dealt += th.dmg * mul(); for (const s of all) if (!s.fired) s.dmg = clamp(left(), 2, s.dmg); };
    const strike = o => { const th = A.strike({ onHit, group: 'll', gap: .4, ...o, dmg: clamp(left(), 2, o.dmg) }); if (th) all.push(th); return th; };
    const drop = (i, p, delay, color, why, high) => { p = inb(p); strike({ shape: 'circle', at: p, r: .72, delay, dmg: 13, kb: 2, color, why, fx: 'caster', sfx: i % 4 ? false : 'linkedlist-rain' }); if (v) v.launch(i, p.x, p.z, delay, G.t, high); return p; };
    if (v) { const me = v.run = (v.run || 0) + 1; v.begin(b, G.t); A.fork(function* () { let dt = 1 / 60; const T1 = G.t + 14; try { while (live && G.t < T1 && v.run === me) { v.tick(G.t, dt); dt = (yield) || 1 / 60; } } finally { if (v.run === me) v.end(); } }); }
    try {
      // ---- the swarm: all his clips come off him and rise
      A.track(2.4); A.pose('crown', .6); A.sfx('linkedlist-swarm'); A.say(G.pick ? G.pick(LINES) : LINES[0]);
      yield* A.windup(.85, { max: 1.1, onHold: k => { if (v) for (const c of v.cl) c.hot = Math.max(c.hot, k * .3); } });
      // ---- salvo 1: the cage. Eight straight at them, then a star of eight around them: there where a roll away ends
      const e = A.target, C0 = inb(e ? e.pos : A.fwd(6)), R = 4.7, rot = A.rand(0, TAU), star = [];
      G.cam?.frame?.({ dist: 2.4, height: 2, fov: 4 }, 3.2, { in: .4, out: .7 }); A.pose('spread', .16); A.sfx('linkedlist-launch'); A.fx('clips', { x: b.pos.x, y: 3.4, z: b.pos.z }, { power: .5 }); A.shake(.22, .25);
      // three darts come flat and fast (release -> impact .32), the other five rain down right behind them
      for (let i = 0; i < 8; i++) { const a = i * 2.4 + rot, r = 2.1 * Math.sqrt(i / 8); drop(8 + i, { x: C0.x + Math.cos(a) * r, z: C0.z + Math.sin(a) * r }, i < 3 ? .32 + i * .03 : .4 + i * .025, COL.a, 'ON THE LIST', i < 3 ? 'dart' : false); }
      for (let i = 0; i < 8; i++) star.push(drop(i, { x: C0.x + Math.cos(rot + i * TAU / 8) * R, z: C0.z + Math.sin(rot + i * TAU / 8) * R }, .74 + i * .03, COL.a, 'ROLLED AWAY'));
      yield .5;
      // ---- salvo 2: the row, from him through the place they're heading for, and past it
      const P = A.predict(.7), dx = P.x - b.pos.x, dz = P.z - b.pos.z, D = Math.hypot(dx, dz) || 1, ux = dx / D, uz = dz / D, far = clamp(D + 4.5, 7, 20), row = [];
      A.sfx('linkedlist-launch', { rate: 1.12 }); A.pose('point', .2);
      for (let i = 0; i < 10; i++) { const f = 2 + (far - 2) * i / 9, s = (i & 1 ? 1 : -1) * 1.35; row.push(drop(16 + i, { x: b.pos.x + ux * f - uz * s, z: b.pos.z + uz * f + ux * s }, .72 + i * .03, COL.b, 'KEPT RUNNING')); }
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + rot, r = i ? 1.1 : 0; drop(26 + i, { x: P.x + Math.cos(a) * r, z: P.z + Math.sin(a) * r }, .78 + i * .03, COL.b, 'SECOND ROLL'); }
      yield .4;
      // ---- salvo 3: the crown. It hangs over their head and goes along with them. From here on the list looks after itself
      if (v) v.crown(32, 16, G.t); A.sfx('linkedlist-launch', { rate: 1.3, vol: .7 });
      linked = true; A.fork(function* () { try { yield* chains(star, row); } finally { live = false; } });
      A.track(1.2); A.recover(); A.pose('slump', .5); yield .95;
    } finally { if (!linked) live = false; } // staggered before the list was linked: the clips drop out of the air

    function* chains(star, row) {
      const T0 = G.t, S = [0, 3, 6, 1, 4, 7, 2, 5, 0].map(i => star[i]), s1 = T0 + 1.5, s2 = s1 + .62;
      const line = (p, n, delay, color, k, why) => { const L = Math.hypot(n.x - p.x, n.z - p.z); if (L < .3) return; strike({ shape: 'line', at: p, yaw: Math.atan2(n.x - p.x, n.z - p.z), len: L, w: .5, delay, dmg: 20, kb: 5, color, why, fx: k % 2 ? false : 'sparks', sfx: false, onImpact: () => { if (k % 3 === 1 && v) v.note('next', (p.x + n.x) / 2, (p.z + n.z) / 2); } }); };
      yield .28; // the star links up
      if (v) v.chain(0, S, G.t, .5, i => s1 + i * .025, s1 + 1.0);
      G.sfx('linkedlist-link', { pos: star[0] }); yield .2;
      // the crown falls: twelve in a ring around them, four on them
      const e = G.emp, C = inb(e ? e.pos : star[0]), ring = [];
      for (let i = 0; i < 4; i++) drop(44 + i, { x: C.x + Math.cos(i * TAU / 4) * .5, z: C.z + Math.sin(i * TAU / 4) * .5 }, .46 + i * .03, COL.c, 'STOOD STILL', true);
      for (let i = 0; i < 12; i++) ring.push(drop(32 + i, { x: C.x + Math.cos(i * TAU / 12) * 2.6, z: C.z + Math.sin(i * TAU / 12) * 2.6 }, .62 + (i % 3) * .03, COL.c, 'ROLLED AWAY', true));
      yield .2;
      for (let i = 0; i < 8; i++) line(S[i], S[i + 1], s1 - G.t + i * .025, COL.a, i, 'NEXT.');
      if (v) v.chain(1, row, G.t + .15, .45, i => s2 + i * .035, s2 + 1.0); // the row links up, from him to them
      yield Math.max(.02, s2 - .8 - G.t);
      for (let i = 0; i < 9; i++) line(row[i], row[i + 1], s2 - G.t + i * .035, COL.b, i, 'NEXT.');
      yield Math.max(.02, s1 - .12 - G.t); G.sfx('linkedlist-snap', { pos: C }); yield Math.max(.02, s1 - G.t); G.shake(.3, .25); G.say('boss', 'Next.', { voice: 'll_next', prio: 6 });
      if (v) v.chain(2, [...ring, ring[0]], G.t, .35, () => 1e9, 1e9); G.sfx('linkedlist-link', { pos: C, rate: 1.2 });
      yield Math.max(.02, s2 - .12 - G.t); G.sfx('linkedlist-snap', { pos: C, rate: 1.08 }); yield Math.max(.02, s2 - G.t); G.shake(.35, .3); G.say('boss', 'Next.', { voice: 'll_next', prio: 6 });
      // the lasso: closes when he lets go
      let caught = null, held = 0; const th = strike({ shape: 'circle', at: C, r: 2.75, delay: .6, dmg: 26, kb: 0, color: COL.c, fx: 'slam', sfx: 'linkedlist-snap', unblockable: true, group: undefined, why: 'YOU.', onHit: (e2, t2) => { onHit(e2, t2); caught = e2; }, onImpact: () => G.fx.spawn('clips', { x: C.x, y: .6, z: C.z }, { power: .7 }) });
      while (!th.fired && !th.dead) { if (A.holding && held < 1.15) { held += G.dt || 1 / 60; const m = G.t + .3; if (th.hitAt < m) { th.hitAt = m; th.endAt = m + .01; } } if (v) v.setSnap(2, th.hitAt, th.hitAt + .5); yield; }
      yield;
      if (caught && caught.hp > 0 && !caught.dead) {
        const e3 = caught, x0 = e3.pos.x, z0 = e3.pos.z; let k = 0; if (v) v.note('you', x0, z0, 2.6, .95); G.say('boss', 'You.', { voice: 'll_you', prio: 7 }); G.sfx('linkedlist-yank', { pos: b.pos }); if (!G.headless) G.slow(.35, .2);
        e3.grabbed = true; e3.grabbedBy = b;
        try { while (k < .36 && e3.hp > 0 && G.emp === e3) { k += G.dt || 1 / 60; const u = ez(clamp(k / .36, 0, 1)), ax = b.pos.x + Math.sin(b.yaw) * 3, az = b.pos.z + Math.cos(b.yaw) * 3; e3.pos.x = x0 + (ax - x0) * u; e3.pos.z = z0 + (az - z0) * u; e3.pos.y = Math.sin(u * Math.PI) * .9; yield; } }
        finally { e3.grabbed = false; e3.pos.y = 0; }
        G.fx.spawn('dust', { x: e3.pos.x, y: 0, z: e3.pos.z }, { r: 1.4 });
      } else if (v) v.note('null', C.x, C.z, 1.7, .8);
      yield .25; if (v) v.reel(G.t); G.sfx('clip-coil', { pos: b.pos, vol: .6 }); yield .8;
    }
  },
};
