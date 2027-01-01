// The desk. On it, under a glass dome: one paperclip. Remember it.
import * as THREE from 'three';
import { kit, label, solid, screens, crtFace } from '../room/furn.js';
export default {
  id: 'desk', name: 'Executive desk', solid: { x: 0, z: -11.5, r: 1.1 }, breaks: { kind: 'wood', price: 18900, label: 'Executive desk (mahogany, one of one)', hp: 3 },
  onBreak(G) { const a = G.arena.solids; if (a) for (let i = a.length - 1; i >= 0; i--) if (a[i].prop === 'desk') { ((G.destroy ||= {}).gone ??= []).push([a, a[i]]); a.splice(i, 1); } },
  build(G) {
    const k = kit(); // 5.2 x 2, front looks to +Z (the arena)
    k.box('wood', 5.2, .12, 2.05, 0, .84, 0, { bev: .045 }); k.box('green', 3.2, .012, 1.25, 0, .905, -.12, { bev: .005 }); k.box('brass', 3.26, .008, 1.31, 0, .902, -.12, { bev: .003 });
    k.box('dark', 5.0, .05, 1.9, 0, .765, 0); k.box('brass', 5.22, .025, 2.07, 0, .79, 0, { bev: .01 });
    for (const s of [-1, 1]) { k.box('wood', 1.35, .68, 1.75, s * 1.75, .42, 0, { bev: .03 }); k.box('dark', 1.5, .1, 1.88, s * 1.75, .05, 0, { bev: .03 }); for (const y of [.24, .46, .66]) { k.box('dark', 1.12, .18, .05, s * 1.75, y, -.87, { bev: .015 }); k.cyl('brass', .02, .02, .3, s * 1.75, y, -.92, { rz: Math.PI / 2, s: 10 }); } k.box('dark', 1.05, .5, .05, s * 1.75, .42, .88, { bev: .02 }); k.box('brass', 1.09, .54, .02, s * 1.75, .42, .875, { bev: .006 }); for (const e of [-1, 1]) k.cyl('brass', .05, .05, .66, s * 1.75 + e * .7, .43, .85, { s: 16 }); }
    k.box('wood', 2.3, .62, .08, 0, .45, .6, { bev: .02 }); 
    // CRT + keyboard + tower
    k.box('beige', .62, .5, .1, 1.45, 1.24, -.28, { bev: .035 }); k.box('beige', .5, .42, .42, 1.45, 1.22, -.04, { bev: .07 }); k.cyl('beige', .16, .2, .06, 1.45, .94, -.12); k.box('beige', .58, .035, .2, 1.45, .925, -.68, { bev: .012 });
    for (let r = 0; r < 4; r++) for (let c = 0; c < 13; c++) k.box('black', .032, .014, .032, 1.2 + c * .041, .95, -.74 + r * .04, { bev: 0 });
    // phone, books, mug, banker's lamp, papers
    k.box('black', .26, .08, .22, -1.9, .95, -.1, { bev: .03, ry: .3 }); k.box('black', .3, .05, .07, -1.9, 1.02, -.1, { bev: .022, ry: .3 });
    let y = .92; for (const [m, w, r] of [['dark', .42, .1], ['green', .38, -.2], ['black', .4, .25], ['dark', .34, .05]]) { k.box(m, w, .055, .28, 2.22, y, .42, { ry: r, bev: .008 }); y += .057; }
    k.cyl('brass', .11, .13, .03, -1.15, .925, .42); k.cyl('brass', .015, .015, .4, -1.15, 1.12, .42, { s: 10 }); k.add('glow', new THREE.CylinderGeometry(.1, .1, .46, 20, 1, false, 0, Math.PI), -1.15, 1.32, .42, { rz: Math.PI / 2 }); k.cyl('warm', .025, .025, .4, -1.15, 1.3, .42, { rz: Math.PI / 2, s: 8 });
    k.cyl('chrome', .045, .04, .1, .72, .96, -.42);
    // THE PAPERCLIP, on velvet, under glass
    k.cyl('dark', .15, .17, .07, 0, .945, .52); k.cyl('leather', .125, .125, .02, 0, .985, .52);
    const P = [[-.035, -.1], [-.035, .085], [0, .118], [.035, .085], [.035, -.085], [.008, -.11], [-.018, -.085], [-.018, .055], [.004, .075], [.018, .055], [.018, -.06]].map(p => new THREE.Vector3(p[0], p[1], 0)); k.add('chrome', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 90, .0055, 8), 0, 1.12, .52, { ry: .25 });
    k.cyl('glass', .13, .13, .22, 0, 1.105, .52, { open: true }); k.sph('glass', .13, 0, 1.215, .52, { t1: Math.PI / 2 }); k.sph('brass', .014, 0, 1.352, .52, { s: 10, t: 8 });
    const g = k.done(); g.name = 'desk';
    const face = new THREE.Mesh(crtFace(0, .5, .38), screens()); face.rotation.y = Math.PI; face.position.set(1.45, 1.245, -.333); g.add(face);
    const np = label(512, 96, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#e2b566'); q.addColorStop(1, '#8a5a22'); c.fillStyle = q; c.fillRect(0, 0, w, h); c.fillStyle = '#1a0e06'; c.font = '700 50px Cinzel,Georgia,serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('W. PORTCULLIS', w / 2, h / 2 + 2); }, { w: .62, h: .115, m: .6, r: .35 }); np.position.set(.75, .975, .84); np.rotation.x = -.25; g.add(np);
    const mug = label(256, 128, (c, w, h) => { c.fillStyle = '#efe9da'; c.fillRect(0, 0, w, h); c.fillStyle = '#7a1220'; c.font = '700 26px Georgia,serif'; c.textAlign = 'center'; c.fillText("WORLD'S", w / 2, 46); c.fillText('LAST BOSS', w / 2, 82); }); mug.geometry = new THREE.CylinderGeometry(.05, .046, .12, 24, 1); mug.position.set(.42, .97, -.5); mug.rotation.y = 2.6; g.add(mug);
    g.position.set(0, 0, -11.5); for (const x of [-1.9, -.65, .65, 1.9]) solid(G, { x, z: -11.5, r: 1.02, prop: 'desk' });
    if (G.room) G.room.clipPos = new THREE.Vector3(0, 1.12, -10.98); return g;
  }
};
