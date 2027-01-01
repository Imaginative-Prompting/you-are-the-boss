// PEOPLE ON TIME (S9). Every body is carved on background threads while the title is up, so nobody who walks in makes the game stutter.
// G.people.ready(def or id) -> true: this one can be built without waiting · G.people.all promise · G.people.left how many to go
// human.js looks into globalThis.__sculpted first. Whatever isn't there yet is carved on the spot, as before: nothing can go missing.
import { createRig } from '../core/rig.js';
export const keyOf = (P, look) => JSON.stringify([P.s, P.fem, P.build, look]);
export default {
  id: 'people', order: 1,
  init(G) {
    if (G.headless || typeof Worker === 'undefined' || G.q?.nopool) return;
    const done = globalThis.__sculpted ||= new Map(), jobs = [], need = new Map(); let open = 0, alive = 0;
    const A = G.people = { ready(d) { const k = need.get(d?.id || d); return !k || !alive || k.every(x => done.has(x)); }, left: 0, all: Promise.resolve() };
    const fake = Object.create(G, { headless: { value: true } }); // bones only: ask what they will wear, carve nothing
    for (const d of G.employees) {
      if (!d.look) continue; const keys = [];
      try { const rig = createRig(fake, d.rigOpts || {}), dress = rig.dress; rig.dress = l => { const r = dress(l), k = keyOf(rig.P, rig.look); if (!keys.includes(k)) keys.push(k); if (!jobs.some(j => j.k === k)) jobs.push({ k, P: { ...rig.P }, look: rig.look }); return r; }; d.look(fake, rig); } catch (e) { /* asks for something only the real one has: carved on the spot later */ }
      if (keys.length) need.set(d.id, keys);
    }
    const chair = need.get(G.save?.lastWinner); if (chair) jobs.sort((x, y) => chair.includes(y.k) - chair.includes(x.k)); // whoever has your chair sits in it on the title: carved first
    open = A.left = jobs.length; if (!open) return;
    const n = Math.min(jobs.length, Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) - 2))), url = new URL('../emp/sculptworker.js', import.meta.url);
    A.all = new Promise(res => {
      const next = w => { const j = w.job = jobs.shift(); if (!j) { w.terminate(); alive--; return; } try { w.postMessage({ P: j.P, look: j.look }); } catch (e) { one(w); } }; // a look with a function in it can't travel
      const one = w => { A.left = --open; if (open <= 0) res(); next(w); };
      for (let i = 0; i < n; i++) try { const w = new Worker(url, { type: 'module' }); alive++; w.onmessage = e => { if (e.data?.parts) done.set(w.job.k, e.data); one(w); }; w.onerror = () => { w.terminate(); alive--; A.left = --open; if (open <= 0 || !alive) res(); }; next(w); } catch (e) { res(); }
    });
  }
};
