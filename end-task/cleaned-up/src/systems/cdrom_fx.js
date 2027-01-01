// S28: keeps the CD-ROM attack's discs, trails and laser tidy after the attack itself is over, and compiles their shaders at load.
import { visuals, tidy } from '../attacks/p1/cdrom.js';
let warm = 0;
export default {
  id: 'cdrom_fx', order: 48,
  init(G) {
    const v = visuals(G);                                    // built at load, drawn once far below the floor: no hitch at the first throw
    for (const d of v.discs) { d.position.set(0, -40, 0); d.visible = true; G.scene.add(d); }
    for (const t of v.trails) { t.userData.push(0, -40, 0, 1, 0, 0); t.userData.push(0, -40, 1, 1, 0, 0); t.visible = true; }
    v.laser.visible = true; v.drive.position.y = -40; v.drive.visible = true; v.mug.visible = true; warm = 4;
  },
  update(G, dt) {
    if (warm > 0) { if (--warm === 0) { const v = visuals(G); for (const d of v.discs) { d.visible = false; G.scene.remove(d); } for (const t of v.trails) { t.visible = false; t.userData.reset(); } v.laser.visible = v.drive.visible = v.mug.visible = false; } return; }
    tidy(G, dt);
  },
};
