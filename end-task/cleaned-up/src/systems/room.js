// The room. Loads every file of src/room/ on its own, so one broken corner never takes the others down.
import * as THREE from 'three';
const PARTS = ['textures', 'office', 'skyline', 'empties', 'osworld', 'secrets', 'furniture'];
const live = [];
export default {
  id: 'room', order: 5,
  async init(G) {
    const home = () => { const w = G.room?.osworld; if (w?.set && w.k > 0 && (G.boss?.phase || 1) !== 2) try { w.set(0); w.heal?.(); } catch (e) { console.warn('[room] home', e.message); } };
    G.bus?.on('empEnter', home); G.bus?.on('state', s => { if (s?.to === 'title') { const w = G.room?.osworld; if (w?.k > 0) try { w.set(0); w.heal?.(); } catch (e) { } } });
    const R = G.room = G.room || {};
    R.time = R.time ?? 0;
    R.group = new THREE.Group(); R.group.name = 'room';
    G.scene.add(R.group);
    const mods = await Promise.all(PARTS.map(p => import('../room/' + p + '.js').catch(e => (console.warn('[room] ' + p + ' not loaded:', e.message), null))));
    for (let i = 0; i < PARTS.length; i++) {
      const m = mods[i]; if (!m) continue;
      const make = m.create || m.default?.create || m.default; if (typeof make !== 'function') { R[PARTS[i]] = R[PARTS[i]] || m; continue; }
      try {
        const t0 = performance.now(); const o = await make(G); (G.boot ||= {})['room ' + PARTS[i]] = Math.round(performance.now() - t0); if (!o) continue;
        R[PARTS[i]] = o; if (o.group && !o.group.parent) R.group.add(o.group);
        live.push([PARTS[i], o]);
      } catch (e) { console.error('[room] ' + PARTS[i] + ' failed', e); }
    }
    try { if (R.osworld?.eat && R.office) R.osworld.eat(R.office.group); } catch (e) { console.warn('[room] eat', e.message); } // walls and floor dissolve along the front of the blue screen
    const t1 = performance.now(); try { R.office?.bakeEnv?.(G); } catch (e) { console.warn('[room] env', e); } G.boot['room env'] = Math.round(performance.now() - t1);
  },
  update(G, dt, raw) {
    // the room always matches the boss: office for the man, operating system for the paperclip (kill in phase 2 -> next one in, practice from half, ...)
    const w = G.room?.osworld, b = G.boss;
    if (w?.set && b) { const off = G.state === 'fight' && (b.phase === 2 ? w.k <= 0 : w.k > 0); this.off = off ? (this.off || 0) + (raw ?? dt) : 0; if (this.off > .25) { this.off = 0; try { if (b.phase === 2) (w.start || w.set).call(w, w.start ? undefined : 1); else { w.set(0); w.heal?.(); } } catch (e) { console.warn('[room] world', e.message); } } }
    for (let i = live.length - 1; i >= 0; i--) {
      const [n, o] = live[i];
      if (o.update) try { o.update(G, dt, raw); } catch (e) { if (!o._err) console.error('[room] ' + n, e); o._err = (o._err || 0) + 1; if (o._err > 30) live.splice(i, 1); }
    }
  },
  late(G, dt) {
    for (const [n, o] of live) if (o.late) try { o.late(G, dt); } catch (e) { if (!o._lerr) console.error('[room] late ' + n, e); o._lerr = 1; o.late = null; }
  }
};
