// His face plays along: what happens in the fight is written on it (and the live camera in the meeting shows it to everybody).
// Glasses: they catch the light while he winds up (the 'anime glint'), and turn blue-screen blue as he comes close to half health.
import { Vector3 } from 'three';
const V = new Vector3();
const pick = a => a[Math.random() * a.length | 0];
export default {
  id: 'bossface', order: 6,
  init(G) {
    const S = this.S = { talk: 0, talkT: 0, hold: 0, glint: 0, atk: 0, taunted: 0 };
    const H = () => G.boss && G.boss.phase === 1 && G.boss.rig && G.boss.rig.head;
    const face = (n, s, pr = 1) => { const h = H(); if (!h || G.state === 'scene' || G.state === 'title') return; if (S.hold > 0 && pr < S.pr) return; S.hold = s * .8; S.pr = pr; h.expression(n, s); };
    const on = (n, f) => G.bus.on(n, d => { try { f(d || {}); } catch (e) { void e; } });
    on('attack', d => { const b = d.atk && d.atk.btn; face(b === 'heavy' ? 'roar' : b === 'range' ? 'smug' : b === 'room' ? 'laugh' : 'angry', b === 'room' ? 1.6 : 1.0, 2); S.atk = .55; });
    on('hit', () => face(pick(['smug', 'smile', 'proud']), 1.1, 3));
    on('miss', () => face('sad', .7, 1));
    on('dodge', d => face(d.perfect ? 'shock' : 'angry', .6, 1));
    on('heal', () => face('shock', .7, 2));
    on('exhausted', () => face('smug', 1.4, 2));
    on('bossHurt', d => face((d.dmg || 0) > 22 ? 'shock' : 'hurt', .55, 4));
    on('empEnter', () => face('focus', 2, 2));
    on('empDead', () => face(pick(['laugh', 'proud', 'smile']), 2.6, 5));
    on('half', () => face('shock', 3, 6));
    on('say', d => { if (d.who === 'boss' && d.text && !G.bossVoice) S.talk = Math.max(S.talk, d.dur || Math.min(5, .35 + String(d.text).length * .058)); });
  },
  update(G, dt, raw) {
    const S = this.S, b = G.boss, h = b && b.phase === 1 && b.rig && b.rig.head; if (!h) return;
    S.hold = Math.max(0, S.hold - dt); S.talk = Math.max(0, S.talk - (raw || dt)); S.atk = Math.max(0, S.atk - dt);
    if (S.talk > 0) { S.talkT += raw || dt; h.talk(.55 + .45 * Math.sin(S.talkT * 6.1) * Math.sin(S.talkT * 2.3 + 1)); S.was = 1; } else if (S.was) { S.was = 0; h.talk(0); }
    if (G.state === 'scene' || G.state === 'title') { if (S.g) { S.g = 0; h.glare(0); } return; }
    // glint: rises in the wind-up, dies with the blow
    const wind = S.atk > 0 || (b.held > 0) ? 1 : 0; S.glint += (wind - S.glint) * Math.min(1, dt * (wind ? 7 : 5)); S.g = S.glint > .01; h.glare(Math.max(0, S.glint - .15) * .8);
    const k = b.maxHp ? b.hp / b.maxHp : 1; h.glow(k < .62 ? (.62 - k) / .12 * (.35 + .25 * Math.sin(G.rt * 9)) * .8 : 0, 0x3d7bff);
  },
  // a camera that flies through his head must not see the inside of it (loose eyes and teeth): looking the way he looks, from close by = hide the head
  late(G) {
    const b = G.boss, R = b && b.phase === 1 && b.rig, h = R && R.head, hd = h && R.j && R.j.head; if (!hd || !G.camera) return;
    hd.getWorldPosition(V); V.y += .25; const d = V.distanceTo(G.camera.position); let hide = d < .3;
    if (!hide && d < 1.15) { const e = G.camera.matrixWorld.elements, m = hd.matrixWorld.elements; const dot = -(e[8] * m[8] + e[9] * m[9] + e[10] * m[10]) / Math.hypot(m[8], m[9], m[10]); hide = dot > .15; }
    if (h.group.visible === hide) { h.group.visible = !hide; h.glasses.visible = !hide; }
  },
};
