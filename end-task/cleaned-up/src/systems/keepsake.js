// KEEPSAKE (s83). Whoever took your chair keeps your glasses. They wear them to work the next day, far too big, and you see the glint
// from across the room. Beat them and the glasses come off: they skid over the floor, you roll over to them and they are yours again.
import * as THREE from 'three';

let head = null, spare = null, worn = null, loose = null, G0 = null;
const flags = G => (G.save.flags || (G.save.flags = {}));
const tmp = new THREE.Vector3(), box = new THREE.Box3();

/** his glasses, centred, `w` metres wide: origin = middle of the bridge, arms point to -Z */
function pair(w) {
  if (!head) return null;
  if (!spare) {
    const g = head.buildGlasses({}); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0);
    const o = new THREE.Group(); o.add(g); box.setFromObject(o); const s = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    g.position.set(-c.x, -c.y, -box.max.z); spare = new THREE.Group(); spare.name = 'keptGlasses'; const k = new THREE.Group(); k.add(g); spare.add(k); spare.userData.k = k; spare.userData.w = s.x; spare.userData.g = g;
  }
  spare.userData.k.scale.setScalar(w / spare.userData.w); spare.rotation.set(0, 0, 0); spare.position.set(0, 0, 0); spare.scale.setScalar(1); spare.visible = true;
  return spare;
}
const glare = k => { try { const u = spare && spare.userData.g.userData.lensMat && spare.userData.g.userData.lensMat.uniforms; if (u && u.glare) u.glare.value = k; } catch (e) { void e; } };
const ago = ms => { const s = Math.max(1, Math.round(ms / 1000)); return s < 100 ? s + ' seconds' : s < 5400 ? Math.round(s / 60) + ' minutes' : s < 129600 ? Math.round(s / 3600) + ' hours' : Math.round(s / 86400) + ' days'; };

export default {
  id: 'keepsake', order: 62,
  init(G) {
    G0 = G; if (G.headless) return;
    import('../boss/ceo/head.js').then(m => { head = m; }).catch(() => {});
    const on = (n, f) => G.bus.on(n, d => { try { f(d || {}); } catch (e) { console.warn('[keepsake]', e.message); } });
    on('bossDead', d => { const id = d.emp && d.emp.def && d.emp.def.id; if (!id || G.practice) return; const f = flags(G); f.keeper = id; f.keeperAt = Date.now(); f.keeperN = f.keeperN && f.keeperLast === id ? f.keeperN + 1 : 1; f.keeperLast = id; drop(); worn = null; });
    on('runStart', () => { const f = flags(G); if (f.keeper && f.keeperAt) { f.keeperSat = Date.now() - f.keeperAt; f.keeperAt = 0; } drop(); });
    on('empEnter', d => { const e = d.emp || G.emp, f = flags(G); drop(); worn = null; if (!e || G.practice || !e.def || e.def.id !== f.keeper) return; wear(e, f); });
    on('empDead', d => { const e = d.emp || G.emp; if (worn && e === worn.e) lose(G, e); });
    on('state', d => { if (d.to === 'title') { drop(); if (spare && spare.parent) spare.parent.remove(spare); worn = null; } });
    G.keepsake = { get on() { return !!worn; }, get loose() { return !!loose; }, title: () => worn && worn.title };
  },
  late(G, dt, raw) {
    if (worn && worn.e && G.emp !== worn.e && G.state === 'fight') worn = null;
    if (worn) { worn.t += raw; const k = worn.t % 5.2; glare(k < .42 ? Math.sin(k / .42 * Math.PI) * .85 : 0); }
    if (!loose) return;
    const L = loose; L.t += dt; const o = spare; if (!o || !o.parent) { loose = null; return; }
    if (L.v) {                                                            // skidding over the floor, bouncing off the walls
      L.v.y -= 9.8 * dt; o.position.addScaledVector(L.v, dt); const hx = (G.arena.hx || 17) - .4, hz = (G.arena.hz || 13) - .4;
      if (Math.abs(o.position.x) > hx) { o.position.x = Math.sign(o.position.x) * hx; L.v.x *= -.5; } if (Math.abs(o.position.z) > hz) { o.position.z = Math.sign(o.position.z) * hz; L.v.z *= -.5; }
      if (o.position.y < .07) { o.position.y = .07; if (L.v.y < -1) { L.v.y *= -.38; G.sfx && G.sfx('lose_glasses', { pos: o.position, vol: .7, rate: 1.1 }); } else L.v.y = 0; const f = Math.exp(-dt * 3.2); L.v.x *= f; L.v.z *= f; L.s *= f; }
      o.rotation.y += L.s * dt; o.rotation.x += (-.12 - o.rotation.x) * Math.min(1, dt * 6);
      if (L.t > 2.6) L.v = null;
    } else { o.position.y = .1 + Math.sin(L.t * 2.4) * .035; o.rotation.y += dt * .9; }
    const k = L.t % 1.7; glare(k < .35 ? Math.sin(k / .35 * Math.PI) : 0);
    const b = G.boss; if (b && b.pos && G.state === 'fight' && L.t > .8 && tmp.set(b.pos.x - o.position.x, 0, b.pos.z - o.position.z).length() < 1.9) take(G);
  },
};

function wear(e, f) {
  const j = e.rig && e.rig.j; if (!j || !j.head || !pair(.225)) return; const s = (e.rig.rest && e.rig.rest.scale) || 1;
  j.head.add(spare); spare.position.set(0, .101 * s, .134 * s); spare.rotation.set(.04, 0, 0);
  const sat = f.keeperSat ? ago(f.keeperSat) : 'one meeting'; worn = { e, t: 3, title: 'CEO for ' + sat };
  e.formerCEO = worn.title; e.titleNow = 'Former CEO (' + sat + ')';
  setTimeout(() => { const n = document.querySelector('#he .nm small'); if (n && G0.emp === e) n.textContent = 'was ' + ((worn && worn.title) || 'CEO'); }, 60);      // the plate says so too
  G0.bus.emit('keepsake', { emp: e, what: 'glasses', title: worn.title });
}
function lose(G, e) {
  const o = spare; if (!o) return; o.updateWorldMatrix(true, false); const p = o.getWorldPosition(new THREE.Vector3()); o.parent && o.parent.remove(o); G.scene.add(o); o.position.copy(p); o.rotation.set(0, e.yaw || 0, .4); o.scale.setScalar(1.25);
  const b = G.boss, dx = p.x - ((b && b.pos.x) || 0), dz = p.z - ((b && b.pos.z) || 0), l = Math.hypot(dx, dz) || 1; const cx = -p.x * .12, cz = -p.z * .12;
  loose = { t: 0, v: new THREE.Vector3(dx / l * 2.6 + cx, 3.6, dz / l * 2.6 + cz), s: 9 }; worn = null;
  const f = flags(G); f.keeper = null; f.revenge = (f.revenge || 0) + 1; try { G.saveNow && G.saveNow(); } catch (err) { void err; }
  G.bus.emit('revenge', { emp: e, n: f.revenge });
}
function take(G) {
  loose = null; const p = spare.position.clone(); spare.parent && spare.parent.remove(spare); glare(0);
  try { G.sfx && G.sfx('restore-point', { vol: .9 }); G.fx && G.fx.spawn && G.fx.spawn('spark', p.setY(.6), { scale: 1.2, color: '#cfe2ff' }); } catch (e) { void e; }
  const b = G.boss; if (b) { b.poise = b.maxPoise; if (b.synergy !== undefined) b.synergy = Math.max(b.synergy || 0, .5); }      // he can see again: poise back, no health
  G.bus.emit('glassesBack', {}); if (G.say) G.say('boss', G.pick ? G.pick(['These are prescription.', 'I believe these are mine.', 'Ah. There you all are.']) : 'These are prescription.', {});
}
function drop() { if (loose && spare && spare.parent) spare.parent.remove(spare); loose = null; if (spare && spare.parent && worn) spare.parent.remove(spare); glare(0); }
