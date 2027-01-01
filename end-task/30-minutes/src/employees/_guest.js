// Shared by the guests (S96). Small helpers, all safe without a DOM.
import * as THREE from 'three';
export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const wrap = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
export const toward = (a, b, d) => a + clamp(wrap(b - a), -d, d);
export const ease = k => k < 0 ? 0 : k > 1 ? 1 : k * k * (3 - 2 * k);
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .6, metalness: 0, ...o });
export const mesh = (geo, mat, p, r) => { const m = new THREE.Mesh(geo, mat); if (p) m.position.set(...p); if (r) m.rotation.set(...r); m.castShadow = true; m.receiveShadow = true; return m; };
export function canvasTex(w, h, draw) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); if (!x || !x.fillRect) return null;
  draw(x, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export const FONT = '"Segoe UI","Selawik","Open Sans",system-ui,sans-serif';
export const pick = (G, a) => a[Math.floor(G.rng() * a.length) % a.length];
export const line = (G, e, kind) => { const l = e.def.lines[kind]; if (l && l.length) (e.say ? e.say(kind) : G.say?.(e.def.id, pick(G, l), { kind, emp: e })); };
export const speak = (G, e, text, o = {}) => G.say?.(e.def.id, text, { emp: e, id: e.def.id, ...o });
export const note = (G, title, text, icon) => { try { G.hud?.toast?.({ title, text, icon }); } catch { } G.bus.emit('note', { title, text }); };
export const gone = e => !e || e.dead || e.hp <= 0;
// how long until something hits this spot (seconds), Infinity = safe. Tolerant about the shape of a threat.
export function danger(G, x, z, pad = .45) {
  let best = Infinity, which = null;
  for (const t of G.threats || []) {
    if (!t || t.dead || t.done) continue;
    let inside = false;
    if (typeof t.hits === 'function') { try { inside = !!t.hits({ x, z }, pad); } catch { } }
    else if (typeof t.contains === 'function') { try { inside = !!t.contains(x, z, pad); } catch { } }
    else {
      const c = t.at || t.pos || t.center || G.boss.pos, dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), yaw = t.yaw || 0;
      if (t.shape === 'line') { const a = dx * Math.sin(yaw) + dz * Math.cos(yaw), s = Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)); inside = a > -pad && a < (t.len || 8) + pad && s < (t.w || 1) / 2 + pad; }
      else if (t.shape === 'arc') inside = d < (t.r || 3) + pad && Math.abs(wrap(Math.atan2(dx, dz) - yaw)) < (t.angle || 1.6) / 2 + .2;
      else if (t.shape === 'ring') inside = d < (t.r || 3) + pad && d > (t.r0 || 0) - pad;
      else inside = d < (t.r || 2) + pad;
    }
    if (!inside) continue;
    const at = t.hitAt ?? t.when ?? t.tHit ?? (t.t0 != null && t.delay != null ? t.t0 + t.delay : null);
    const left = at != null ? at - G.t : (t.left ?? t.delay ?? .3);
    if (left > -.15 && left < best) { best = left; which = t; }
  }
  return { t: best, threat: which };
}
// the damage an employee does to the boss, whatever the boss looks like right now
export function hurtBoss(G, e, dmg, o = {}) { const b = G.boss; if (!b) return 0; const h = { dmg, emp: e, poise: o.poise ?? dmg * .6, move: o.move || { id: o.id || 'guest', name: o.name } }; return b.hurt ? b.hurt(h) : 0; }
