// SHADOWS, DRAWN ONCE. The room stands still: its shadows are drawn into a depth map one time and kept. Every frame that map is copied
// and only what moves (boss, employee, flying things) is drawn on top. Nobody has to register anything: whatever hasn't moved for a while
// counts as standing still, and the moment it moves, breaks, hides or comes back, the kept map is drawn anew.
import * as THREE from 'three';

const STILL = 24;                                                  // frames without a change until something counts as furniture

export function createShadowCache(renderer, G) {
  const sm = renderer.shadowMap, draw = sm.render, gl = renderer.getContext();
  const rec = new WeakMap(), sunM = new Float64Array(16), dyn = [], still = [];
  let keep = null, valid = false, sig = -1, frame = 0, uid = 1, from = null;
  const stats = { full: 0, cheap: 0, still: 0, dyn: 0 };

  const moved = (o, r) => {
    const m = o.matrixWorld.elements, e = r.m; let c = false;
    for (let i = 0; i < 16; i++) if (e[i] !== m[i]) { c = true; e[i] = m[i]; }
    const g = o.geometry, v = (g.attributes.position?.version || 0) * 7 + (o.isInstancedMesh ? o.instanceMatrix.version * 13 + o.count * 31 : 0) + g.id * 101 + (o.userData.batch ? o.userData.batch.version || 0 : 0) * 1009 + (g.drawRange.count === Infinity ? 0 : g.drawRange.count * 3);
    if (v !== r.v) { r.v = v; c = true; }
    return c;
  };
  function sortOut(scene) {                                        // what casts a shadow now: furniture or somebody who moves
    dyn.length = still.length = 0; let s = 17; const boss = G?.boss?.root, emp = G?.emp?.root;
    const walk = (o, live) => {
      if (!o.visible) return;
      if (o === boss || o === emp) live = true;
      if (o.castShadow && o.isMesh && o.geometry && o.layers.mask) {
        let r = rec.get(o); if (!r) rec.set(o, r = { m: new Float64Array(16), v: -1, t: frame, id: uid++, seen: 0 });
        if (moved(o, r) || r.seen < frame - 1) r.t = frame; r.seen = frame;
        if (live || o.userData.mover || (o.isSkinnedMesh && !o.userData.batch) || o.customDepthMaterial || o.userData.moves || frame - r.t < STILL) dyn.push(o);
        else { still.push(o); s = (Math.imul(s, 31) + r.id) | 0; }
      }
      const C = o.children; for (let i = 0; i < C.length; i++) walk(C[i], live);
    };
    walk(scene, false); return s;
  }
  const fb = (t) => renderer.properties.get(t).__webglFramebuffer;
  const copy = (a, b, n) => {
    const st = renderer.state; st.bindFramebuffer(gl.READ_FRAMEBUFFER, fb(a)); st.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fb(b));
    gl.disable(gl.SCISSOR_TEST); gl.blitFramebuffer(0, 0, n, n, 0, 0, n, n, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
  };
  const hide = (l, v) => { for (let i = 0; i < l.length; i++) l[i].castShadow = v; };

  sm.render = function (lights, scene, camera) {
    if (sm.enabled === false || (sm.autoUpdate === false && sm.needsUpdate === false) || !lights.length) return;
    if (scene !== G?.scene || sm.type !== THREE.PCFShadowMap) return draw.call(sm, lights, scene, camera);
    const sun = lights.find((l) => l.isDirectionalLight); if (!sun) return draw.call(sm, lights, scene, camera);
    if (sun.intensity < .001 && sun.shadow.map) { if (lights.length > 1) { sm.needsUpdate = true; draw.call(sm, lights.filter((l) => l !== sun), scene, camera); } sm.needsUpdate = false; valid = false; stats.none = (stats.none || 0) + 1; return; }   // the sun is out (second form): nothing to see, nothing to draw
    frame++;
    const rest = lights.length > 1 ? lights.filter((l) => l !== sun) : null;
    // has the sun moved?
    const a = sun.matrixWorld.elements, b = sun.target.matrixWorld.elements; let turned = false;
    for (let i = 0; i < 3; i++) { if (sunM[i] !== a[12 + i]) { sunM[i] = a[12 + i]; turned = true; } if (sunM[4 + i] !== b[12 + i]) { sunM[4 + i] = b[12 + i]; turned = true; } }
    const s = sortOut(scene), n = sun.shadow.mapSize.x; stats.still = still.length; stats.dyn = dyn.length;
    if (keep && (keep.width !== n || from !== sun.shadow.map)) valid = false;
    if (turned) valid = false;
    if (turned || still.length < 12 || !sun.shadow.map) { sm.needsUpdate = true; draw.call(sm, [sun], scene, camera); stats.full++; }   // while the sun travels everything changes anyway
    else {
      if (!valid || s !== sig) {
        if (!keep || keep.width !== n) { keep?.dispose(); keep?.depthTexture?.dispose(); keep = new THREE.WebGLRenderTarget(n, n); keep.depthTexture = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); keep.depthTexture.format = THREE.DepthFormat; keep.texture.name = 'stillShadows'; const p = renderer.getRenderTarget(); renderer.setRenderTarget(keep); renderer.setRenderTarget(p); }
        hide(dyn, false); try { sm.needsUpdate = true; draw.call(sm, [sun], scene, camera); } finally { hide(dyn, true); }
        copy(sun.shadow.map, keep, n); from = sun.shadow.map; valid = true; sig = s; stats.full++;
        const p = renderer.getRenderTarget(); renderer.setRenderTarget(null); renderer.setRenderTarget(p);
      }
      const clear = renderer.clear;
      renderer.clear = () => { const t = renderer.getRenderTarget(); copy(keep, t, n); renderer.state.bindFramebuffer(gl.FRAMEBUFFER, fb(t)); };
      hide(still, false); try { sm.needsUpdate = true; draw.call(sm, [sun], scene, camera); } finally { renderer.clear = clear; hide(still, true); }
      stats.cheap++;
    }
    if (rest) { sm.needsUpdate = true; draw.call(sm, rest, scene, camera); }
    sm.needsUpdate = false;
  };
  return { stats, drop() { valid = false; }, off() { sm.render = draw; } };
}
