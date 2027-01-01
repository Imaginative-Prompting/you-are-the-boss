// THE CHANGE, REHEARSED (S9). Everything src/cine/transform_core.js needs is built once while the loading bar is up (called by systems/nofreeze.js), so that
// at half health only the game hangs that is supposed to hang. Nothing of it stays in the scene; the materials stay alive, and with them their shaders.
import * as THREE from 'three';
import { BlueWave } from './bluewave.js';
import { BendWire, makeGlasses, makeDissolve, bodyClipper, BOXES, helpBubble } from './xfkit.js';
const kept = [], soft = f => { try { return f(); } catch (e) { console.warn('[rehearsal] change', e.message); return null; } };

/** The man falls apart along a moving plane. A material with a plane is another shader than one without, so his have theirs from the start, far above his
 *  head: the change only moves it. */
export function sharpen(G) {
  const B = G.bossBodies && G.bossBodies[1]; if (!B || !B.root || !G.renderer) return;
  soft(() => { bodyClipper(G, B.root); });
}
/** what he leaves behind and what comes out of the floor: goes into `box`, is compiled and drawn with everything else */
export let box = null;
export function props(G, home) {
  home.add(box = new THREE.Group());
  const B = G.bossBodies && G.bossBodies[1], put = o => { if (o && o.isObject3D) { box.add(o); o.traverse(q => { if (q.material) kept.push(q.material); }); } };
  soft(() => put(new BendWire(G, { scale: .67, rad: .15 }).mesh)); soft(() => put(makeGlasses(G, 2.1))); soft(() => put(helpBubble()));
  if (B && B.root) soft(() => { const hid = []; for (let o = B.root; o; o = o.parent) if (!o.visible) { o.visible = true; hid.push(o); } put(makeDissolve(G, B.root, { n: 60 })); for (const o of hid) o.visible = false; });
  soft(() => kept.push(BOXES()));
}
/** the blue wave draws the depth of the whole room first, with a material of its own: one real picture with it in front of the real camera */
export function wave(G) {
  const pipe = G.gfx && G.gfx.pipe; if (!pipe) return; let w = null;
  soft(() => { w = new BlueWave(G, new THREE.Vector3(0, .4, 0)); w.radius = 6; pipe.render(G.scene, G.camera, .001); });
  if (w) { G.scene.remove(w.quad); kept.push(w.mat, w.over); soft(() => { w.rt.depthTexture.dispose(); w.rt.dispose(); }); }
}
/** afterwards: his shadow doesn't need the plane until the day it is used (bodyClipper switches it on) */
export function relax(G) { const B = G.bossBodies && G.bossBodies[1]; if (B && B.root) soft(() => B.root.traverse(o => { for (const m of [].concat(o.material || [])) if (m && m.clipShadows) m.clipShadows = false; })); }
