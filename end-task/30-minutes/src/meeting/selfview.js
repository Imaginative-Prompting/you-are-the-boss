// The boss in his own call (s76): the same head and sweater as in the fight, seen by his own webcam. After the reboot it films a paperclip.
import * as THREE from 'three';
import { createBossBody } from '../core/bossbody.js';

const V = new THREE.Vector3();
export function createSelfview(G, group) {
  const S = { cam: { x: 0, y: 1.6, z: 1.02, look: 1.56, f: 33, roll: 0 } };
  const quiet = { ...G, fx: { spawn: () => null }, sfx: () => null, scene: group };
  const make = ph => { const b = createBossBody(quiet, ph), g = new THREE.Group(); g.add(b.root); group.add(g); return { b, g, y: null }; };
  const one = make(1); one.g.scale.setScalar(1 / (one.b.scale || 1.72)); let two = null, cur = one, mood = '', next = 0, t = 0;
  try { one.b.pose?.('idle', .01); } catch (e) { void e; }
  S.talk = sec => { try { cur.b.talk?.(sec); } catch (e) { void e; } };
  S.update = (dt, c, p) => {
    t += dt; const ph = G.boss?.phase === 2 ? 2 : 1;
    if (ph === 2 && !two) { try { two = make(2); two.b.root.updateMatrixWorld(true); const bx = new THREE.Box3().setFromObject(two.b.root), h = Math.max(.5, bx.max.y - bx.min.y); two.g.scale.setScalar(1.5 / h); } catch (e) { two = one; } }
    cur = ph === 2 ? two : one; one.g.visible = cur === one; if (two && two !== one) two.g.visible = cur === two;
    // what he looks like while he is doing it: he copies the mood of the fight
    const hp = G.boss ? (G.boss.hp ?? 1) / (G.boss.maxHp || G.boss.hpMax || 1000) : 1, m = p.act === 'wince' ? 'hurt' : p.act === 'laugh' ? 'smile' : p.act === 'shock' ? 'shock' : hp < .3 ? 'angry' : '';
    if (m !== mood || t > next) { mood = m; next = t + 1.5; try { if (m) cur.b.expression?.(m, 1.4); } catch (e) { void e; } }
    try { cur.b.update?.(dt); } catch (e) { void e; }
    cur.g.updateMatrixWorld(true);
    const s = cur.b.sockets?.eyes || cur.b.j?.head; if (s) { s.getWorldPosition(V); const d = cur === one ? .95 : 1.25; p.cam.x = V.x * .6; p.cam.y = V.y + .02; p.cam.look = V.y - .055; p.cam.z = V.z + d; }
  };
  return S;
}
