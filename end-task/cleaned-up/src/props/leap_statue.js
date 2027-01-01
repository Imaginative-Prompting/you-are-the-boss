// THE LEAP. Bronze, larger than life: the founder clearing one (1) office chair from a standing start.
import * as THREE from 'three';
import { kit, label, solid } from '../room/furn.js';
export default {
  id: 'leap_statue', name: 'The Leap', solid: { x: 15.9, z: -3.2, r: 1.45 }, breaks: { kind: 'metal', price: 240000, label: 'Statue "The Leap" (bronze, self-commissioned)', hp: 2 },
  build(G) {
    const k = kit(), B = 'bronze';
    k.box('marble', 2.5, .24, 2.0, 0, .12, 0, { bev: .05 }); k.box('marble', 2.1, .8, 1.6, 0, .62, 0, { bev: .04 }); k.box('marble', 2.3, .14, 1.8, 0, 1.08, 0, { bev: .05 }); k.box('brass', 2.14, .04, 1.64, 0, .99, 0);
    // the chair he is clearing: five-star base, column, seat, low back
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + .3, x = Math.cos(a) * .36, z = Math.sin(a) * .36; k.cap(B, .028, [0, 1.25, 0], [x, 1.21, z]); k.sph(B, .045, x, 1.19, z, { s: 12, t: 8 }); }
    k.cyl(B, .035, .035, .34, 0, 1.4, 0); k.box(B, .52, .08, .5, 0, 1.6, 0, { bev: .035 }); k.box(B, .07, .46, .44, .27, 1.88, 0, { bev: .03, rz: -.12 }); k.cap(B, .02, [.1, 1.57, 0], [.28, 1.68, 0]);
    // him, side on, flying towards -X; knees tucked, arms thrown back, tie streaming
    const o = (x, y, z) => [x * 1.18, 1.1 + y * 1.18, z * 1.18];
    k.cap(B, .155, o(.02, 1.22, 0), o(-.13, 1.62, 0), { r1: .175 }); k.cap(B, .15, o(.02, 1.18, -.05), o(.02, 1.18, .05)); k.cap(B, .11, o(-.13, 1.66, -.12), o(-.13, 1.66, .12));            // torso, hips, shoulders
    for (const s of [-1, 1]) { const f = s > 0 ? .05 : -.02; k.cap(B, .1, o(-.02, 1.13, s * .1), o(-.38 - f, 1.24 + f, s * .13), { r1: .075 }); k.cap(B, .072, o(-.38 - f, 1.24 + f, s * .13), o(-.24 - f, .88 + f, s * .12), { r1: .052 }); k.box(B, .3, .09, .11, o(-.32 - f, 0, 0)[0], o(0, .84 + f, 0)[1], s * .12 * 1.18, { bev: .04, rz: -.18 });
      k.cap(B, .062, o(-.13, 1.65, s * .2), o(.14, 1.62 + s * .05, s * .36), { r1: .05 }); k.cap(B, .048, o(.14, 1.62 + s * .05, s * .36), o(.33, 1.82 + s * .05, s * .42), { r1: .036 }); k.sph(B, .05, ...o(.37, 1.86 + s * .05, s * .43), { s: 14, t: 10 }); }
    k.cap(B, .055, o(-.15, 1.7, 0), o(-.18, 1.8, 0)); k.sph(B, .15, ...o(-.215, 1.93, 0), { sc: [.95, 1.16, .84] }); k.box(B, .05, .035, .03, o(-.36, 0, 0)[0], o(0, 1.92, 0)[1], 0, { bev: .012 }); // head, nose
    k.sph(B, .165, ...o(-.19, 1.975, .0), { sc: [1.0, .95, .92], t1: 1.75 }); k.cap(B, .045, o(-.3, 2.035, -.09), o(-.3, 2.0, .1), { r1: .06 }); // hair + fringe
    for (const s of [-1, 1]) { const g = new THREE.TorusGeometry(.06, .011, 8, 20); k.add('chrome', g, ...o(-.335, 1.945, s * .058), { ry: Math.PI / 2 }); k.cap('chrome', .007, o(-.33, 1.955, s * .108), o(-.2, 1.955, s * .13)); }
    k.cap('chrome', .008, o(-.345, 1.95, -.012), o(-.345, 1.95, .012));
    { const c = new THREE.CatmullRomCurve3([o(-.29, 1.68, 0), o(-.27, 1.56, .03), o(-.06, 1.52, .17), o(.2, 1.62, .15), o(.42, 1.56, .2)].map(v => new THREE.Vector3(...v))), g = new THREE.TubeGeometry(c, 40, .03, 8); k.add(B, g); }
    const g = k.done(); g.name = 'leap_statue';
    const pl = label(1024, 320, (c, w, h) => { const q = c.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#d9ab5e'); q.addColorStop(.5, '#f0cf8d'); q.addColorStop(1, '#8c5c25'); c.fillStyle = q; c.fillRect(0, 0, w, h); c.strokeStyle = '#3a2410'; c.lineWidth = 6; c.strokeRect(16, 16, w - 32, h - 32); c.fillStyle = '#1c1007'; c.textAlign = 'center'; c.font = '800 104px Cinzel,Georgia,serif'; c.fillText('THE LEAP', w / 2, 136); c.font = 'italic 600 50px Cormorant,Georgia,serif'; c.fillText('One man. One chair. No reason.', w / 2, 206); c.font = '600 34px Cormorant,Georgia,serif'; c.fillText('Paid for by the snack budget', w / 2, 262); }, { w: 1.5, h: .47, m: .55, r: .35 });
    pl.position.set(-1.062, .62, 0); pl.rotation.y = -Math.PI / 2; g.add(pl);
    g.position.set(15.9, 0, -3.2); g.rotation.y = -.12; return g;
  }
};
