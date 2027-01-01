// SECRET CORNERS (s73): physical secrets in the corners of the office. Everything here reacts to being rolled into or hit.
// create(G) -> {group, update(G,dt)}; reachable as G.room.secrets / G.secrets
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

let TX = null; try { TX = await import('./textures.js'); } catch (e) { console.warn('secrets: plain materials', e.message); }

const FALL = { mahogany: [0x4a2114, .42, 0], walnut: [0x3a2416, .5, 0], brass: [0xc9a14a, .28, 1], brassAged: [0x8f7338, .45, 1], gold: [0xe6b34a, .25, 1], chrome: [0xdde2ea, .12, 1], steel: [0x8c949e, .35, 1], iron: [0x3a3d42, .5, .9], marble: [0xe8e4dc, .2, 0], marbleBlack: [0x15151a, .15, 0], leather: [0x3a1d12, .55, 0], leatherBlack: [0x121214, .5, 0], beigePlastic: [0xcfc5a8, .55, 0], blackPlastic: [0x141416, .45, 0], rubber: [0x101012, .9, 0], glass: [0xbfd6e6, .05, 0], cork: [0xa87b4d, .95, 0], cardboard: [0xb08a5a, .9, 0], paper: [0xf3efe4, .9, 0], whiteboard: [0xf7f8fa, .25, 0], plaster: [0xd8d2c6, .95, 0] };
export function M(name, o = {}) {
  try { if (TX && TX.mat) { const m = TX.mat(name, o); if (m) return m; } } catch (e) { /* fall through */ }
  const f = FALL[name] || [0x888888, .6, 0];
  const { repeat, ...rest } = o;
  return new THREE.MeshStandardMaterial({ color: f[0], roughness: f[1], metalness: f[2], ...rest });
}
export function fit(g, name) { try { if (TX && TX.fit) return TX.fit(g, name) || g; } catch (e) { } return g; }
export function box(w, h, d, name, o) { return new THREE.Mesh(fit(new THREE.BoxGeometry(w, h, d), name), M(name, o)); }
export function canvasTex(w, h, draw, opt = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); if (draw) draw(x, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = opt.pixel ? 1 : 8;
  if (opt.pixel) { t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; }
  t.canvas = c; t.x2d = x; t.redraw = f => { f(x, w, h); t.needsUpdate = true; }; return t;
}
// one draw call per material: merges the resting meshes inside every group (moving parts are groups of their own or have their own material)
export function bake(g) {
  for (const c of [...g.children]) if (c.isGroup) { if (c.userData.flat) { c.updateMatrix(); for (const m of [...c.children]) { m.updateMatrix(); m.applyMatrix4(c.matrix); g.add(m); } g.remove(c); } else bake(c); }
  const by = new Map();
  for (const m of g.children) if (m.isMesh && !m.isInstancedMesh && !m.children.length && !Array.isArray(m.material) && m.visible && !m.userData.dyn) { const k = m.material.uuid; (by.get(k) || by.set(k, []).get(k)).push(m); }
  for (const l of by.values()) if (l.length > 1) {
    try {
      const gs = l.map(m => { m.updateMatrix(); let q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); for (const n of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(n)) q.deleteAttribute(n); q.applyMatrix4(m.matrix); return q; });
      const one = mergeGeometries(gs, false); if (!one) continue; const r = new THREE.Mesh(one, l[0].material); r.castShadow = l.some(m => m.castShadow); r.receiveShadow = true; for (const m of l) g.remove(m); g.add(r);
    } catch (e) { console.warn('secrets bake', e.message); }
  }
}
export const bossPos = G => { const b = G.boss; return b ? (b.pos || b.position || (b.obj && b.obj.position) || (b.group && b.group.position) || b) : { x: 0, z: 0 }; };
export const empPos = G => { const e = G.emp; return e ? (e.pos || e.position || (e.obj && e.obj.position) || (e.group && e.group.position) || e) : null; };

// my sound names -> recordings that exist: [name, rate, volume]
const SND = {
  secret_open: [['wall-break', .62, .8], ['cabinet-crash', .5, .5], ['hdd-grind', .5, .7]], secret_thud: [['chair-land', .7, 1], ['knock', .6, .8]],
  pinball_bump: [['clang', 1.2, .5]], pinball_jackpot: [['ka-ching', 1.1, .9], ['mine-win', 1.4, .6]], pinball_ding: [['os-note3', 1.3, .7], ['clang', 1.9, .3]], pinball_roll: [['chair-land', 1.7, .35]],
  router_die: [['glitch', 1, .8], ['power-down', 1.2, .9]], chair_hop: [['spring', .85, .7]], mouse_click: [['mouse_click', 1, 1]],
  floppy_appear: [['restore-point', 1.6, .45]], floppy_get: [['key-slam', .9, .8], ['hdd-grind', 1.5, .7], ['restore-point', 1.3, .6]], bsod_small: [['crt-implode', 1.1, .8], ['err-ding', .75, .7]],
  button_press: [['key-slam', .6, 1]], button_dead: [['key-slam', .45, .6]], pa: [['elevator', .92, .7]],
};
const PARTS = [['hall', 'makeHall'], ['button', 'makeButton'], ['pinball', 'makePinball'], ['small', 'makeSmall'], ['leaders', 'makeLeaders']];
export async function create(G) {
  const mods = await Promise.all(PARTS.map(([n]) => import('./secret_' + n + '.js').catch(e => (console.warn('[secrets] ' + n + ' not loaded:', e.message), null))));
  const group = new THREE.Group(); group.name = 'secrets';
  const save = (G.save = G.save || {}); const S = (save.secrets = save.secrets || {});
  S.found = S.found || {}; S.floppies = S.floppies || []; S.ceos = S.ceos || []; S.button = S.button || 0; S.fired = S.fired || {};
  const persist = () => { try { G.saveNow && G.saveNow(); } catch (e) { } };
  const items = []; // {id,obj,pos,r,hit(power,why),cool}
  const X = {
    G, group, S, persist, items, THREE,
    say(who, text, o) { // 'pa' = the building speaks, 'chat' = one of those still in the meeting (nobody left: nobody says it)
      try { if (!G.say) return; if (who === 'pa') who = 'Building announcement'; else if (who === 'chat') { const l = ((G.run && G.run.list) || []).slice(((G.run && G.run.index) || 0) + 1); if (!l.length) return; who = l[(Math.random() * l.length) | 0].id; } G.say(who, text, o); } catch (e) { }
    },
    sfx(n, o = {}) { try { if (!G.sfx) return; const l = SND[n] || (n.startsWith('pa_') ? SND.pa : null); if (!l) return void G.sfx(n, o); for (const [m, r, v] of l) G.sfx(m, { ...o, rate: (o.rate || 1) * r, vol: (o.vol ?? 1) * v }); } catch (e) { } },
    fx(n, p, o) { try { G.fx && G.fx.spawn && G.fx.spawn(n, p, o); } catch (e) { } },
    emit(n, d) { try { G.bus && G.bus.emit(n, d); } catch (e) { console.warn('secrets bus', n, e); } },
    find(id, name, n, of) { const first = !S.found[id]; S.found[id] = (S.found[id] || 0) + 1; persist(); X.emit('secret', { id, name, n, of, first }); return first; },
    burst(kind, p, n, o) { try { G.destroy && G.destroy.burst && G.destroy.burst(kind, p, n, o); } catch (e) { } },
    addItem(it) { it.cd = 0; it.home = it.home || it.pos; items.push(it); return it; },
    get phase() { return (G.boss && G.boss.phase) || 1; },
    fighting() { return G.state === 'fight'; },
  };
  const parts = [];
  for (let i = 0; i < PARTS.length; i++) {
    const n = PARTS[i][0], f = mods[i] && mods[i][PARTS[i][1]]; if (!f) continue;
    try { const p = f(X); if (p) { for (const b of p.blocks || []) bake(b); parts.push(p); X[n] = p; if (p.group) group.add(p.group); } } catch (e) { console.warn('secret part failed:', n, e); }
  }

  group.traverse(m => { if (m.isMesh && m.castShadow) { if (m.isInstancedMesh) { m.castShadow = false; return; } m.geometry.computeBoundingSphere(); if (m.geometry.boundingSphere.radius < .75) m.castShadow = false; } });
  // the big ones are furniture: nobody walks through them
  const solids = [['pinball', -16.3, -11.7, 1.15], ['chair', -16.1, 12.0, 1.45], ['setup', 15.7, 11.3, .95]].map(([id, x, z, r]) => ({ id: 'secret_' + id, x, z, r, gone: false, fixed: true }));
  if (G.arena) { G.arena.solids = G.arena.solids || []; for (const q of solids) G.arena.solids.push(q); }

  // ---- hits: rolling into it, or an attack landing on it
  let lx = 0, lz = 0, speed = 0;
  const hitAt = (x, z, r, power, why) => { for (const it of items) { if (it.cd > 0 || it.off) continue; const dx = it.pos.x - x, dz = it.pos.z - z, R = r + (it.r || 1); if (dx * dx + dz * dz < R * R) { it.cd = it.cool || .8; try { it.hit(power, why, { x: dx, z: dz }); } catch (e) { console.warn('secret', it.id, e); } } } };
  const on = (n, f) => { try { G.bus && G.bus.on(n, f); } catch (e) { } };
  on('impact', d => { if (d && d.team !== 'emp') hitAt(d.x ?? d.at?.x ?? 0, d.z ?? d.at?.z ?? 0, Math.min(d.r || 1.5, 4), 1, 'hit'); });
  on('strike', d => { if (d && d.team !== 'emp') hitAt(d.x ?? d.at?.x ?? 0, d.z ?? d.at?.z ?? 0, Math.min(d.r || 1.5, 4), 1, 'hit'); });
  on('empDead', d => { const e = d && (d.emp || d); const id = e && (e.def?.id || e.id); if (id) { S.fired[id] = (S.fired[id] || 0) + 1; persist(); } for (const p of parts) p.onFired && p.onFired(e); });
  on('empEnter', d => { for (const p of parts) p.onEnter && p.onEnter(d && (d.emp || d)); });
  on('bossDead', d => { for (const p of parts) p.onLoss && p.onLoss(G.emp || (d && d.emp)); });
  on('phase', d => { for (const p of parts) p.onPhase && p.onPhase(d && d.n); });
  on('state', d => { for (const p of parts) p.onState && p.onState(d && d.to, d && d.from); });
  // the crash wave of the transformation eats my corners too
  const eat = () => {
    const c = TX && TX.crash; const rad = c ? (c.radius?.value ?? c.radius ?? 0) : 0; const ce = c && (c.center?.value ?? c.center) || { x: 0, z: 0 };
    const p2 = X.phase === 2; for (const q of solids) q.gone = p2; if (G.arena && G.arena.solids && !G.arena.solids.includes(solids[0])) G.arena.solids.push(...solids);
    for (const p of parts) if (p.blocks) for (const b of p.blocks) { const d = Math.hypot(b.position.x - ce.x, b.position.z - ce.z); const gone = rad > 0 ? rad > d : (p2 && !c); if (b.userData.gone !== gone) { b.userData.gone = gone; b.visible = !gone; } }
  };

  const api = {
    group, items, S, find: X.find, hitAt, X,
    get hallDoor() { return X.hall && X.hall.door; },
    update(G_, dt) {
      const g = typeof G_ === 'number' ? G : (G_ || G); if (typeof G_ === 'number') dt = G_;
      if (!(dt > 0)) dt = 1 / 60;
      const b = bossPos(g);
      const v = Math.hypot(b.x - lx, b.z - lz) / dt; lx = b.x; lz = b.z; speed += (Math.min(v, 30) - speed) * Math.min(1, dt * 10);
      for (const it of items) if (it.cd > 0) it.cd -= dt;
      if (X.fighting() && X.phase === 1 && speed > 2.2) hitAt(b.x, b.z, 1.35, Math.min(1, speed / 9), 'roll');
      for (const p of parts) { try { p.update && p.update(dt, g); } catch (e) { if (!p._bad) { p._bad = 1; console.warn('secret update', e); } } }
      eat();
    }
  };
  G.secrets = api;
  return api;
}
export default create;
