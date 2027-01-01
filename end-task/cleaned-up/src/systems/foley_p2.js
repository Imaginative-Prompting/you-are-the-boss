// PHASE 2 FOLEY (s88). Four hundred kilos of chrome wire that lives inside an operating system.
// The body sounds by itself: it slides, creaks when it turns, clinks when it stops. Every blow that lands is a system sound,
// and system sounds are a tune: hit after hit the tune goes on, a miss breaks it off, the end of it is the start-up chord.
// Nothing here decides anything in the fight. Files: assets/audio/p2/ (names = file names, see notes/SFX_P2.md).

// names used by the attacks -> the recording that fits
const NAMES = {
  clip_surge: 'clip-lunge', clip_lunge: 'clip-lunge', clip_coil: 'clip-coil', clip_spring: 'clip-spring', clip_die: 'clip-death',
  cursor_click: 'os-bigclick', cursor_in: 'os-pop', cursor_drag: 'select-drag', cursor_dialog: 'os-error', cursor_delete: 'select-delete', cursor_wind: 'cb_wind',
  'wordart-creak': 'clip-unbend', 'wordart-key': 'os-click', 'wordart-slide': 'notresponding-drag',
  'dragwindow-drag': 'notresponding-drag', 'dragwindow-shatter': 'notresponding-shatter', 'dragwindow-crash': 'notresponding-crash', 'dragwindow-copy': 'os-window', 'dragwindow-click': 'os-bigclick', 'dragwindow-error': 'os-error',
  'undo-list': 'os-tick', 'undo-implode': 'os-delete', 'undo-whip': 'clip-whip', 'zip-close': 'zip-press', 'task-done': 'defrag-done', 'ui-error': 'os-error', clip_tink: 'clip-tink', clip_hiss: 'clip-hiss', 'fatal-blocks-roll': 'fatal-roll', 'lens-tick': 'os-tick', 'starfield-warp': 'star-warp',
};
// the people upstairs and the secret corners (assets/audio/emp2)
Object.assign(NAMES, { acc_ching: 'ka-ching', chaching: 'ka-ching', chime4: 'con-chime4', teacup: 'con-teacup', error: 'os-error', glass_break: 'glass-wall', servo: 'servo-loop', 'ui-boot': 'crt-on', whip: 'whoosh-mid' });
for (const id of ['button', 'cloud', 'coffee', 'confetti', 'darkmode', 'fish', 'font', 'gravity', 'lightmode', 'party', 'retro', 'sprinklers', 'thanks']) NAMES['pa_' + id] = 'pa-chime';
// the tune, in the key of the score (D minor): os-note0..7 = D F G A C D F A
const TUNE = [0, 3, 1, 2, 3, 5, 7];
const CHAT = ['did he just play the start-up sound WITH us', 'that was in tune. i hate that that was in tune', 'is that... the start-up sound??', 'he is hitting them in D minor', 'ok but the timing was really good'];

let slide = null, amb = null, tune = 0, tuneT = 0, still = 0, creakT = 0, wasV = 0, lastYaw = 0, seekT = 3, knockT = 6, on2 = false, world = false, impT = -1;

const P2 = G => G.boss && G.boss.phase === 2;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// Seven blows in a row without a miss are the seven notes of the start-up sound. The eighth is the chord: the hall answers,
// the floor rings, the ultimate is ready, and the people in the call can't believe they just heard that.
function startup(G) {
  const b = G.boss; G.sfx('os-resolve', { vol: .95, wet: .6, vary: 0 });
  if (b) { b.synergy = 1; for (let i = 0; i < 3; i++) G.fx && G.fx.spawn && G.fx.spawn('ring', { x: b.pos.x, y: .06, z: b.pos.z }, { r: 5 + i * 4, color: 0xbfe6ff }); }
  G.shake && G.shake(.3, .5); G.award && G.award('startup');
  const l = G.run && G.run.list, w = l && l[Math.min(l.length - 1, (G.run.index || 0) + 1)];
  G.bus.emit('chat', { who: w && (w.id || w), text: CHAT[Math.random() * CHAT.length | 0] }); G.bus.emit('tune', {});
}

export default {
  id: 'foley_p2', order: 46,
  init(G) {
    if (G.headless || !G.bus) return;
    const A = G.audio; if (A && A.alias) { const L = {}; for (const k in NAMES) L[k] = [NAMES[k]]; A.alias(L); }   // [recording, rate, volume]
    const on = (e, f) => G.bus.on(e, d => { try { f(d || {}); } catch (x) { console.error('[foley_p2] ' + e, x); } });
    const S = (n, o) => G.sfx && G.sfx(n, o);
    const at = p => p ? { x: p.x, y: p.y ?? 1, z: p.z } : null;

    on('hit', d => {
      if (!P2(G)) return;
      const p = at(d.emp && d.emp.pos), dmg = d.dmg || 10;
      S('clip-hit', { pos: p, vol: Math.min(1, .5 + dmg / 70), rate: 1.12 - Math.min(.3, dmg / 160) });
      if (G.rt - tuneT < .09) return;                                     // a swarm counts as one note, or it's a slot machine
      if (G.rt - tuneT > 7) tune = 0;
      tuneT = G.rt;
      if (tune >= TUNE.length) { startup(G); tune = 0; return; }
      if (d.killed) { S('os-resolve', { vol: .55, wet: .5 }); tune = 0; return; }
      S('os-note' + TUNE[tune], { vol: .24 + .04 * tune, delay: .045, wet: .55, vary: 0 }); tune++;
    });
    on('miss', () => { if (P2(G) && tune > 1) { S('os-note3', { vol: .3, rate: .5, wet: .5, vary: 0 }); S('os-note0', { vol: .34, rate: .5, delay: .13, wet: .5, vary: 0 }); } tune = 0; });
    on('bossHurt', d => {
      if (!P2(G)) return;
      const k = Math.min(1, (d.dmg || 8) / 40);
      S('clip-hurt', { pos: at(G.boss.pos), vol: .36 + .36 * k, rate: 1.16 - .34 * k });
      if (d.crit) S('clip-spring', { pos: at(G.boss.pos), vol: .5, rate: 1.2 });
    });
    // the weight of a blow comes from audio.js; here it gets its colour: the floor is made of glass and data
    on('impact', d => {
      const th = d.th || {}, o = th.o || th; if (!P2(G) || o.sfx || o.sfx === false || o.sfx === null || G.rt - impT < .07) return; impT = G.rt;
      const r = d.r || th.r || 2, big = Math.min(1, (d.dmg || 12) / 40);
      S('os-impact', { pos: at({ x: d.x || 0, y: .3, z: d.z || 0 }), vol: .24 + .3 * big, rate: 1.22 - .34 * Math.min(1, r / 5) });
    });
    on('stagger', () => { if (P2(G)) { S('clip-spring', { pos: at(G.boss.pos), vol: .85, rate: .72 }); S('os-error', { vol: .5, vary: 0 }); } });
    on('crash', d => { if (P2(G)) S('clip-slam', { pos: at(d.pos), vol: Math.min(.8, .2 + (d.speed || 4) * .06), rate: 1.3 }); });
    on('exhausted', d => { if (P2(G)) S('os-lowbatt', { pos: at(d.emp && d.emp.pos), vol: .42, vary: 0 }); });
    on('empDead', () => { if (P2(G)) S('os-delete', { pos: at(G.emp && G.emp.pos), vol: .55 }); });
    on('bossDead', () => { if (P2(G)) S('clip-death', { pos: at(G.boss.pos), vol: 1 }); });
    on('phase', d => { tune = 0; if (d.n === 1 && world) { S('os-collapse', { vol: .55, wet: .5 }); world = false; } });
  },

  update(G, dt, raw) {
    const A = G.audio, b = G.boss; if (G.headless || !A || !A.ctx || !b) return;
    const live = P2(G) && (G.state === 'fight' || G.state === 'scene') && b.state !== 'transform' && !G.paused;
    const pos = () => ({ x: b.pos.x, y: .6, z: b.pos.z });

    // the room is a machine now: hum, air, and somewhere a disk that is thinking about you
    if (live && !amb) { amb = A.loop('os-ambience', { bus: 'amb', vol: .9, fade: 1.6 }); world = true; }
    if (!live && amb && !G.paused) { amb.stop(.8); amb = null; }
    if (!live) { if (slide) { slide.stop(.15); slide = null; } on2 = false; return; }
    if (!on2) { on2 = true; lastYaw = b.yaw; wasV = 0; still = 0; }

    const v = Math.hypot(b.vel.x, b.vel.z), k = Math.min(1.6, v / 7.4), under = (b.minimized || 0) > .5;
    if (!slide) slide = A.loop('clip-slither', { pos, vol: 0, rate: .7, wet: .2 });
    slide.set({ vol: under ? 0 : Math.min(1, k * 1.15) * (k > .05 ? 1 : 0), rate: .62 + .6 * k, t: .09 });

    // turning on the spot bends steel; the harder the turn, the lower the groan
    const w = Math.abs(wrap(b.yaw - lastYaw)) / Math.max(dt, 1e-3); lastYaw = b.yaw; creakT -= dt;
    if (!under && creakT <= 0 && (w > 1.1 || v > 1 && w > .6)) { G.sfx('clip-creak', { pos: pos(), vol: Math.min(.5, .14 + w * .1), rate: 1.25 - Math.min(.5, w * .12) }); creakT = .34 + Math.random() * .5; }
    // stopping: the coils run into each other
    if (wasV - v > 9 * dt && v < 1.2 && wasV >= 1.2) for (let i = 0; i < 3; i++) G.sfx('clip-clink', { pos: pos(), vol: .42 - i * .1, rate: .9 + i * .12, delay: i * .085 });
    wasV = v;

    // he can't sit still either: breathing metal, and if nobody does anything he knocks on the inside of your screen
    const idle = v < .4 && (b.state === 'idle' || b.state === 'move'); still = idle ? still + dt : 0;
    if (still > 2.2 && creakT <= 0) { G.sfx('clip-idle', { pos: pos(), vol: .26, rate: .8 + Math.random() * .3 }); creakT = 2.4 + Math.random() * 1.6; }
    knockT = idle ? knockT - dt : 6; if (knockT <= 0) { G.sfx('clip-tap', { vol: .6, wet: .1 }); G.bus.emit('knock', {}); knockT = 14 + Math.random() * 10; }
    seekT -= raw; if (seekT <= 0) { G.sfx('os-seek', { bus: 'amb', vol: .28, rate: .8 + Math.random() * .4 }); seekT = 2.5 + Math.random() * 5; }
  },
};
