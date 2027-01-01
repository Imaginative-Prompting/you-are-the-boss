// Things that share a material are drawn together (s7): the chair, the furniture, the lift, the desk, the secrets. How: src/render/batch.js
//   G.batch(roots, opts) for anything else (an employee: const b = G.batch([emp.root], { mover: true }); … b.dispose())
import { batch } from '../render/batch.js';
const own = (m) => String(m.customProgramCacheKey?.() || '').startsWith('ceo'); // the chair's leather, wood and plastic: their patch only asks where on the piece a point is
const STAY = /^(paperclypse|restorePoint|warm:|fx|destruction|postits|popups|keylitter|reactions|telegraphs|batches|screensaver)/;
export default {
  id: 'batcher', order: 990,
  init(G) {
    if (G.headless || !G.renderer || G.q.batch === '0') return;
    const L = this.list = []; const reg = (b) => { L.push(b); const d = b.dispose; b.dispose = () => { const i = L.indexOf(b); if (i >= 0) L.splice(i, 1); d(); }; return b; };
    G.batch = (roots, opts = {}) => reg(batch(G, roots, opts));
    try { G.gfx.trim?.(); } catch (e) { void e; }
    const boss = G.boss?.root, room = G.scene.children.filter((o) => o !== boss && !o.isLight && !o.isCamera && !STAY.test(o.name) && ['room', 'desk', 'lift', 'crtwall_a', 'crtwall_b', 'leap_statue', 'meetcam', 'meetingWall', 'nightwatch', 'dustin'].includes(o.name));
    if (boss) this.chair = G.batch([boss], { name: 'batches:boss', mover: true, patched: own, max: 9000 });   // the chair, and the small parts of his head
    this.room = G.batch(room, { name: 'batches:room' });
    // form 2: his glasses, eyes, brows, collar, cursor. Made while loading, so that nothing is new at the change
    const clip = G.bossBodies?.[2]?.root; if (clip) { const v = clip.visible; clip.visible = true; this.clip = G.batch([clip], { name: 'batches:clip', mover: true }); clip.visible = v; }
    G.batches = { list: L, chair: this.chair, room: this.room, clip: this.clip };
    const spawn = G.spawnEmployee; G.spawnEmployee = (i) => { const e = spawn(i); try { this.person(G); } catch (x) { G.err('batch person', x); } return e; }; // before anybody hears of them: photo and warm-up see the finished figure
    // what isn't shown needs no matrices: ~40 folded-up attack kits hang in the scene all the time (they get theirs in the picture they appear in)
    const sc = G.scene; sc.updateMatrixWorld = function (force) { if (this.matrixAutoUpdate) this.updateMatrix(); if (this.matrixWorldNeedsUpdate || force) { this.matrixWorld.copy(this.matrix); this.matrixWorldNeedsUpdate = false; } for (const c of this.children) if (c.visible || force) c.updateMatrixWorld(true); };
  },
  person(G) {
    const r = G.emp?.root || null; if (r !== this.er) { this.eb?.dispose(); this.eb = null; this.er = r; }
    if (r && !this.eb && r.visible && r.parent) this.eb = G.batch([r], { name: 'batches:emp', mover: true });
  },
  // whoever comes through the door: the many small parts of what they wear and carry
  late(G) {
    if (!this.list) return; this.person(G);
    for (const b of this.list) b.tick();
  },
};
