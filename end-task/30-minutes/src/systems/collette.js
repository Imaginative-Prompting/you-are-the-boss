// Collette's paper keeps falling when she's gone, and the copier prints on after her (s61). It stays in the office until somebody sweeps up. Nobody will.
export default { id: 'collette', order: 60,
  update(G, dt) {
    const P = G._collettePaper; if (!P) return; const D = G._colletteDead;
    if (D) { D.t += dt; const w = D.e.rig?.userCopier; if (D.t > 6 || !w || !D.e.root?.parent) G._colletteDead = null; else { const u = w.userData; u.tick(dt); u.lcd('OUT OF\nPAPER', '#ffd36b', '#3a2a06'); if (Math.random() < dt * 9) { const m = u.head.matrixWorld.elements; P.emit(m[12], Math.max(.3, m[13]), m[14], 1, 2.4, 3.2, null, 1, 18); } } }
    P.tick(dt);
  } };
