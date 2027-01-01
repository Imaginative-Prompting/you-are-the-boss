// LIGHT POOL (S99). three.js compiles the NUMBER of lights into every material: one lamp added, hidden or removed in the middle of a fight
// rebuilds all shaders and the game stands still for a second. So the number never changes: whoever puts a PointLight or SpotLight into the
// scene keeps using it exactly as before (position, colour, intensity, visible, parent), but what is drawn are these few fixed ones,
// and every frame the brightest lamps of the scene get them. Nobody else has to know.
import * as THREE from 'three';
const POINTS = 2, SPOTS = 1;
let G, dirty = true, own = [], pts = [], spots = [], reg = new Set(), keep = new Set();
const a = new THREE.Vector3(), b = new THREE.Vector3();

const rootOf = o => { while (o.parent) o = o.parent; return o; };
function shown(o) { while (o) { if (!o.visible) return false; o = o.parent; } return true; }
const lamp = o => o && (o.isPointLight || o.isSpotLight) && !o.userData.pool && !keep.has(o);

function sync() {
  if (!G?.scene) return; dirty = false;
  let np = 0, ns = 0; const P = [], S = [];
  for (const l of reg) {
    const r = rootOf(l);
    if (r !== G.scene) { if (r.isScene) { l.isLight = true; reg.delete(l); } else if (!l.parent && l.isLight === false && l.userData.gone > 600) reg.delete(l); else l.userData.gone = (l.userData.gone || 0) + 1; continue; }
    l.isLight = false; l.userData.gone = 0;
    if (l.intensity > .01 && shown(l)) (l.isSpotLight ? S : P).push(l);
  }
  const by = (x, y) => y.intensity * (y.distance || 40) - x.intensity * (x.distance || 40); P.sort(by); S.sort(by);
  for (const l of S.slice(SPOTS)) P.push(l);                                   // one torch too many shines as a lamp
  for (; np < POINTS; np++) { const d = pts[np], s = P[np]; if (!s) { d.intensity = 0; continue; } copy(s, d); }
  for (; ns < SPOTS; ns++) { const d = spots[ns], s = S[ns]; if (!s) { d.intensity = 0; continue; } copy(s, d); d.angle = s.angle; d.penumbra = s.penumbra;
    if (s.target.parent) s.target.updateWorldMatrix(true, false); else s.target.updateMatrixWorld(); d.target.position.setFromMatrixPosition(s.target.matrixWorld); }
}
function copy(s, d) { s.updateWorldMatrix(true, false); d.position.setFromMatrixPosition(s.matrixWorld); d.color.copy(s.color); d.intensity = s.intensity; d.distance = s.distance; d.decay = s.decay; }

// A plain stand-in for the reflections, the same size as the real one that the room bakes a moment later: 'has an environment' is compiled
// into every material too, so without this the whole room is built twice before the title.
function placeholderEnv() {
  if (G.scene.environment || !G.renderer) return;
  try {
    const s = new THREE.Scene(), g = new THREE.SphereGeometry(10, 12, 8), c = new Float32Array(g.attributes.position.count * 3), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = p.getY(i) / 20 + .5; c.set([.10 + .32 * k, .09 + .26 * k, .10 + .22 * k], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    const pm = new THREE.PMREMGenerator(G.renderer); G.scene.environment = pm.fromScene(s, 0, .1, 40, { size: 128 }).texture; pm.dispose(); g.dispose();
  } catch (e) { console.warn('[lightpool] env', e.message); }
}

export default {
  id: 'lightpool', order: -100,                                                   // before the room is built and before anything compiles
  init(g) {
    G = g; if (G.headless) return;
    const seen = o => { if (o.isSpotLight && o.intensity > 0 && G.state === 'boot') keep.add(o); else if (lamp(o)) { reg.add(o); dirty = true; } };   // the room's own spots, lit from the start, stay real
    G.scene.traverse(o => { if (o.isLight) seen(o); });
    for (let i = 0; i < POINTS; i++) { const l = new THREE.PointLight(0xffffff, 0, 12, 1.6); l.userData.pool = true; l.name = 'pool_point' + i; pts.push(l); }
    for (let i = 0; i < SPOTS; i++) { const l = new THREE.SpotLight(0xffffff, 0, 20, .5, .5, 1.5); l.userData.pool = true; l.name = 'pool_spot' + i; spots.push(l); own.push(l.target); }
    own.push(...pts, ...spots); G.scene.add(...own);
    const add = THREE.Object3D.prototype.add;
    THREE.Object3D.prototype.add = function (...o) { for (const x of o) if (x && x.isLight === true && !x.userData.pool) seen(x); return add.apply(this, o); };
    const R = G.renderer;                                                         // whoever draws or compiles the scene sees the same number of lights
    if (R) {
      const render = R.render, compile = R.compile;
      R.render = function (s, c) { if (dirty && s === G.scene) sync(); return render.call(this, s, c); };
      R.compile = function (o, c, t) { if (o !== G.scene && (t === G.scene)) o.traverse?.(l => { if (l.isLight === true && lamp(l)) { reg.add(l); l.isLight = false; } }); if (dirty) sync(); return compile.call(this, o, c, t); };
    }
    placeholderEnv(); sync(); G.lightPool = { sync, reg, pts, spots, keep };
  },
  late() { sync(); },
};
