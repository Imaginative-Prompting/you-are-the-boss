// The mood of the run: the sun sinks with everyone you let go, phase 2 is another world, and the lens takes every blow. (S2)
import { applyLook, fightLook } from '../render/looks.js';

const SCENE_LOOK = { intro: 'lobby', win: 'win', lose: 'lose', fakewin: 'win' };
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;

export default {
  id: 'look', order: 88,
  init(G) {
    const S = this.S = { k: 0, name: '', pulse: 0, low: 0, blood: 0, kGoal: 0, kNow: 0 };
    const post = () => G.post || G.gfx?.post || G.gfx?.pipe;
    const go = (name, sec) => { if (S.name === name) return; S.name = name; applyLook(post(), name, sec); };
    G.look = { go: (name, sec = 1) => { S.name = ''; go(name, sec); }, S, setTime: (k) => { S.kGoal = S.kNow = k; } };
    const progress = () => { const n = Math.max(1, (G.run?.list?.length || 9) - 1); return clamp((G.run?.index || 0) / n, 0, 1); };
    const fight = (sec) => { S.kGoal = progress(); go(fightLook(S.kGoal, G.boss?.phase || 1, 1), sec); };

    G.bus.on('state', ({ to }) => {
      if (to === 'title') { S.kGoal = 0; go('lobby', .6); post()?.fx?.reset?.(); }
      if (to === 'fight') { fight(1.2); post()?.fx?.letterbox?.(false); }
    });
    G.bus.on('scene', ({ id }) => { const l = SCENE_LOOK[id]; if (l) go(l, id === 'lose' ? 2.2 : .8); else if (id === 'enter') fight(1.6); });
    G.bus.on('run', () => { S.kNow = S.kGoal = progress(); });   // a new meeting is a new day: no drift from last night's dark back to sunset while the fight already runs
    G.bus.on('empEnter', () => fight(2.5));
    G.bus.on('phase', ({ n }) => { S.name = ''; go(n === 2 ? 'os' : fightLook(progress(), 1), .5); });

    // the lens takes the blows
    G.bus.on('hit', ({ dmg = 10, emp }) => {
      const p = post(); if (!p?.fx) return; const w = clamp(dmg / 40, .12, 1.3);
      p.fx.punch(.16 + .5 * w);
      if (dmg >= 26 && emp?.pos) p.fx.radial(emp.pos.clone().setY(1.1), .22 + .3 * w, .22 + .1 * w);
    });
    G.bus.on('bossHurt', ({ dmg = 8 }) => { S.blood = Math.min(1, S.blood + clamp(dmg / 34, .15, .8)); post()?.fx?.punch(.12 + clamp(dmg / 60, 0, .5)); });
    G.bus.on('empDead', ({ emp }) => { const p = post(); if (!p?.fx) return; p.fx.flash('#fff2dc', .55, .1); if (emp?.pos) p.fx.radial(emp.pos.clone().setY(1.1), .8, .7); p.fx.punch(1); });
  },
  update(G, dt, raw) {
    const S = this.S, p = G.post || G.gfx?.post || G.gfx?.pipe; if (!S) return;
    // the sun sinks slowly, never in a jump
    S.kNow += (S.kGoal - S.kNow) * (1 - Math.exp(-raw * .45));
    const set = G.room?.office?.setTime || G.room?.setTime;
    if (set && Math.abs((S.kSent ?? -1) - S.kNow) > .006) { S.kSent = S.kNow; if (G.room) G.room.time = S.kNow; try { set.call(G.room.office || G.room, S.kNow); } catch (e) { G.err?.('setTime', e); } }
    if (!p?.grade) return;
    // boss in trouble: the edge of the picture beats dark red; a blow you take leaves it there for a moment
    const b = G.boss, hp = b && b.maxHp ? b.hp / b.maxHp : 1, fight = G.state === 'fight';
    const low = fight && hp < .28 ? 1 - hp / .28 : 0; S.low += (low - S.low) * (1 - Math.exp(-raw * 3));
    S.blood *= Math.exp(-raw * 2.6);
    S.pulse += raw * (4.2 + S.low * 3.5); const beat = Math.pow(Math.max(0, Math.sin(S.pulse)), 6) * .5 + .5;
    const r = clamp(S.blood * .8 + S.low * .55 * beat, 0, 1);
    p.hurt = r;   // read by the grade pass
    if (fight && b?.phase === 2 && hp < .2 && S.name === 'os') { S.name = 'osRage'; applyLook(p, 'osRage', 1.5); }
  },
};
