// Plugs the scene director (src/cine/director.js) into the flow: G.playScene / G.skipScene run on real time, own the camera, and hand control back.
import { makeDirector } from '../cine/director.js';

export default {
  id: 'cine', order: 95,
  init(G) {
    const D = G.director = G.director || makeDirector(G);
    D.scenes = G.scenes;
    const plain = G.playScene;
    G.playScene = (id, data = {}, then) => {
      const def = G.scenes[id];
      if (!def || typeof def.run !== 'function') return plain(id, data, then);
      const shim = { id, data, t: 0, wait: 0, done: false, def: { max: 1e9 }, gen: { next: () => ({ done: false }) }, skippable: true, get live() { return !!(D.S && D.S.live); } };
      if (D.active) { D._shim = null; D._finish(false); }
      G._scene = G.sceneNow = D._shim = shim;
      G.setState('scene'); G.bus.emit('scene', { id, data });
      D.play(def, data);
      D.onEnd = () => {
        if (G._scene !== shim) return;                 // somebody went to the title or restarted meanwhile
        G._scene = null; G.sceneNow = null; G.bus.emit('sceneEnd', { id });
        try { then && then(); } catch (e) { console.error('[scene.then ' + id + ']', e); }
      };
      return shim;
    };
    G.skipScene = () => { if (!D.active || !D.canSkip) return false; D.skip(); return true; };
  },
  late(G) {   // main.js calls D.update(raw) right after all systems, so the scene camera always has the last word
    const D = G.director; if (!D) return;
    if (D.active && D._shim && G._scene !== D._shim) { D.onEnd = null; D._finish(true); }   // flow moved on without us
  },
};
