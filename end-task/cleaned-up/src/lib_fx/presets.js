// FX (S14): what things look like when they hit, break, spill, heal and crash. Called through G.fx.spawn(name,pos,{dir,power,color,icon}).
import { R, TAU, CELL } from './sprites.js';
export const at = (p, y) => ({ x: p.x, y: y === undefined ? (p.y || 0) : y, z: p.z });
export const nrm = d => { if (!d) return null; const l = Math.hypot(d.x, d.y || 0, d.z) || 1; return { x: d.x / l, y: (d.y || 0) / l, z: d.z / l }; };
const SM = [2, 3, 4], W = 0xffffff;

export function presets(G, F) {
  const B = o => F.burst(o);
  const dustRing = (p, r, n, pw = 1, c = [0x9c9284, 0xb3aa9c]) => B({ pos: at(p, .18), n, ring: true, radius: r * .25, speed: [r * 1.6, r * 3.4], up: [.1, .9], drag: 3.6, life: [.5, 1.15], size: [.5 * pw, 1.1 * pw], grow: 2.3, cells: SM, colors: c, add: 0, alpha: .42, spin: 1.5 });
  const sparks = (p, dir, n, c, s = 1) => B({ pos: p, n, dir, spread: dir ? .55 : 1, up: dir ? undefined : 1, speed: [4 * s, 15 * s], drag: 2.4, grav: 13, life: [.18, .55], size: [.035, .085], stretch: .035, cell: 1, colors: c, color2: 0xff5a10, hdr: 5, bounce: .3 });
  const one = (p, cell, size, grow, life, color, hdr, o) => B({ pos: p, n: 1, speed: 0, life, size, grow, cell, color, hdr, ...o });
  const flash = (p, s, c, hdr = 4) => { one(p, 0, s, 1.5, .13, c, hdr * .6); one(p, 8, s * 1.1, 1.7, .16, W, hdr); };
  const coffee = (p, n, dir, s = 1) => B({ pos: p, n, dir, spread: .8, up: [0, 2.5], speed: [2 * s, 8 * s], drag: .6, grav: 15, life: [.35, .8], size: [.05, .14], grow: .7, stretch: .02, cell: 29, colors: [0x5a2c0e, 0x7b431a, 0x3a1c08], add: 0, hdr: 1.4 });
  const icons = (p, cells, n, d, o) => B({ pos: p, n, dir: d ? { x: d.x, y: .6, z: d.z } : null, spread: .8, up: d ? undefined : [1, 4], speed: [2, 6.5], drag: 1.8, grav: 8, life: [.6, 1.2], size: [.24, .5], cells, color: W, add: 0, spin: 6, ...o });
  const P = {
    dust: (p, o, w) => dustRing(p, .8 * w, 8, .7),
    step: p => B({ pos: at(p, .1), n: 2, ring: true, speed: [.3, .9], up: [.1, .4], drag: 3, life: [.3, .6], size: [.18, .3], grow: 2, cells: SM, color: 0xb3aa9c, add: 0, alpha: .3 }),
    dodge: (p, o) => {
      const d = nrm(o.dir), b = d ? { x: -d.x, y: .25, z: -d.z } : null;
      B({ pos: at(p, .16), n: 9, dir: b, spread: .7, speed: [1.5, 4.5], drag: 4, life: [.3, .75], size: [.3, .6], grow: 2.1, cells: SM, color: 0xc6beb1, add: 0, alpha: .4, spin: 2 });
      B({ pos: at(p, .4), n: 6, dir: b, spread: .15, speed: [5, 9], drag: 5, life: [.16, .28], size: [.03, .05], stretch: .09, cell: 1, color: o.color || W, hdr: 1.6, height: 1.1 });
    },
    land: (p, o, w) => dustRing(p, 1.2 * w, 12, .8),
    shockwave: (p, o) => { const r = o.r > 0 ? o.r : 4; F.wave({ at: p, maxR: r, speed: r / .4, color: o.color }); dustRing(p, r * .4, 12, .9); },
    slam: (p, o, w) => {
      const q = at(p, .25), c = o.color || 0xffcf90;
      dustRing(p, 2.4 * w, 26, w); dustRing(p, 1.1 * w, 10, 1.3 * w); flash(at(p, .5), 2.4 * w, c, 3); sparks(q, null, 22 * w | 0, [0xffd890, W, 0xff9a3a]);
      F.debris('chunk', q, { n: 9 * w | 0, speed: 6.5 * w }); F.debris('paper', q, { n: 5, speed: 6 * w }); F.decal(['crack', 'crack2', 'crack3'], p, { r: 1.9 * w });
      F.shell(p, { r0: .3, r1: 3.6 * w, h: .9, life: .34, color: c }); F.mark({ shape: 'wave', at: p, r: 4.4 * w, r0: .8, dur: .32, color: c }); F.light(q, c, 70 * w, .28);
    },
    hit: (p, o, w) => {
      const d = nrm(o.dir), c = o.color || 0xffe9c0; flash(p, 1.9 * w, c, 5); one(p, 7, .5 * w, 4.5, .22, c, 3);
      B({ pos: p, n: 5, speed: 0, life: [.1, .2], size: [1.4 * w, 2.8 * w], cell: 37, color: W, hdr: 3.5, spin: .5 });
      sparks(p, d ? { x: d.x, y: .35, z: d.z } : null, 20 * w | 0, [c, W, 0xffb050], 1.1); coffee(p, 20 * w | 0, d ? { x: d.x, y: .5, z: d.z } : null, w);
      F.decal(['coffee', 'coffee2'], { x: p.x + (d ? d.x * R(.5, 1.6) : 0), z: p.z + (d ? d.z * R(.5, 1.6) : 0) }, { r: R(.45, .95) * w, delay: .28 }); F.debris('paper', p, { n: 2 + 2 * w | 0, speed: 5, dir: d });
      const i = o.icon === undefined ? undefined : CELL[o.icon] === undefined ? o.icon : CELL[o.icon]; if (typeof i === 'number') icons(p, [i], 7, d); F.light(p, c, 45 * w, .2);
    },
    bossHit: (p, o, w) => {
      const d = nrm(o.dir); flash(p, 1.2 * w, W, 4); sparks(p, d ? { x: d.x, y: .3, z: d.z } : null, 12 * w | 0, [W, 0xffc9a0, 0xff7040], .8); B({ pos: p, n: 2, speed: 0, life: [.1, .17], size: [1.1 * w, 2 * w], cell: 37, color: W, hdr: 4 });
      if (G.boss && G.boss.phase === 2) { F.debris('clip', p, { n: 3 + 2 * w | 0, speed: 5.5, dir: d }); P.pixels(p, {}, .4); }
      else { F.debris('money', p, { n: 3 + 3 * w | 0, speed: 5, dir: d }); B({ pos: p, n: 2, up: [1, 2], speed: [.5, 1.6], drag: 1, life: [.6, 1], size: .3, cell: 32, color: 0x7dffa0, hdr: 1.6, rot: 0 }); }
    },
    heal: p => {
      B({ pos: at(p, .2), n: 16, radius: .55, speed: [.1, .3], up: [.9, 2.2], drag: .4, life: [.7, 1.3], size: [.1, .24], grow: .5, cell: 33, colors: [0x59ff9a, 0xc9ffd8], hdr: 2.4, delay: [0, .4], rot: 0 });
      B({ pos: at(p, 1.5), n: 5, speed: .15, up: [.5, .9], life: [.8, 1.4], size: [.25, .45], grow: 2, cell: 40, color: W, add: .4, alpha: .5, spin: .6, delay: [0, .4] });
      F.shell(p, { r0: .75, r1: .35, h: 2.3, life: .8, color: 0x3dff8e, pillar: true, hdr: .8 }); F.light(at(p, 1.2), 0x50ff9a, 22, .7);
    },
    perfect: p => { const q = at(p, 1); one(q, 7, .8, 3.4, .3, 0x9fe8ff, 3); one(q, 8, 1.5, 1.4, .2, 0xcff4ff, 3); B({ pos: q, n: 10, speed: [3, 6], drag: 6, life: [.2, .4], size: .04, stretch: .06, cell: 1, color: 0xbff0ff, hdr: 3 }); },
    parry: (p, o, w) => { flash(p, 2.4 * w, 0xffe9a8, 6); sparks(p, nrm(o.dir), 34, [W, 0xffe28a, 0xffa030], 1.3); F.light(p, 0xffd070, 70, .2); },
    block: (p, o, w) => { sparks(p, nrm(o.dir), 12, [W, 0xffd080]); flash(p, .9 * w, W, 3); },
    sweat: p => B({ pos: at(p, 1.65), n: 4, up: [1, 2], speed: [.6, 1.6], grav: 7, life: [.35, .6], size: [.06, .1], cell: 29, color: 0x9fdcff, add: .2, hdr: 1.3, rot: 0 }),
    explosion: (p, o, w) => {
      const q = at(p, .5), c = o.color || 0xffb060; flash(q, 3.8 * w, c, 5);
      B({ pos: q, n: 12 * w | 0, up: [1, 4], speed: [1.5, 5], drag: 4, life: [.22, .5], size: [.8 * w, 1.6 * w], grow: 1.8, cells: SM, colors: [0xffd070, 0xff7a20], color2: 0x9a1c04, hdr: 4.5, spin: 2 });
      B({ pos: q, n: 10 * w | 0, up: [1, 3.4], speed: [1, 4], drag: 2.4, life: [.7, 1.5], size: [.8 * w, 1.4 * w], grow: 2.1, cells: SM, colors: [0x37332f, 0x57504a], add: 0, alpha: .5, spin: 1, delay: [0, .1] });
      dustRing(p, 2 * w, 14, w); sparks(q, null, 30 * w | 0, [W, 0xffd070, 0xff8020], 1.25); F.debris('chunk', q, { n: 7 * w | 0, speed: 8 * w }); F.decal('scorch', p, { r: 1.7 * w });
      F.mark({ shape: 'wave', at: p, r: 3.8 * w, r0: .7, dur: .26, color: c }); F.shell(p, { r0: .3, r1: 2.8 * w, h: 1.4, life: .26, color: c }); F.light(q, 0xff9a40, 120 * w, .35);
    },
    mine: (p, o, w) => { P.explosion(p, { color: 0xff8a2a }, w); icons(at(p, .6), [20, 21, 22, 23, 24], 9, null, { up: [3, 7], grav: 11 }); },
    cards: (p, o, w) => { icons(p, [11, 12, 13, 14], 14 * w | 0, nrm(o.dir), { size: [.18, .36] }); F.debris('card', p, { n: 5 * w | 0, speed: 5 }); flash(p, 1.2 * w, W, 3); },
    glass: (p, o, w) => { F.debris('glass', p, { n: 22 * w | 0, speed: 6.5, dir: nrm(o.dir) }); B({ pos: p, n: 26 * w | 0, dir: nrm(o.dir), speed: [2, 9], drag: 1.6, grav: 12, life: [.35, .9], size: [.03, .1], cell: 9, colors: [W, 0xbfe4ff], hdr: 2.4, spin: 12, bounce: .3 }); flash(p, 1.6 * w, 0xdff2ff, 3); },
    dialog: (p, o, w) => { P.glass(p, o, .5 * w); icons(p, [15, 15, 18, 19, 28], 9 * w | 0, nrm(o.dir), { size: [.35, .7] }); P.pixels(p, o, .7 * w); },
    paper: (p, o, w) => { F.debris('paper', p, { n: 14 * w | 0, speed: 6, dir: nrm(o.dir) }); B({ pos: p, n: 14 * w | 0, up: [.5, 2], speed: [1.5, 5], drag: 2.4, grav: 3, turb: .3, life: [.8, 1.6], size: [.06, .14], cell: 10, color: W, add: 0, spin: 9 }); },
    money: (p, o, w) => { F.debris('money', p, { n: 14 * w | 0, speed: 6, dir: nrm(o.dir) }); B({ pos: p, n: 5 * w | 0, up: [1, 3], speed: [.5, 2], drag: 1, life: [.6, 1.1], size: .3, cell: 32, color: 0x7dffa0, hdr: 1.6, rot: 0 }); },
    coffee: (p, o, w) => { coffee(p, 34 * w | 0, nrm(o.dir), 1.1 * w); F.decal('coffee', p, { r: 1.2 * w, delay: .2 }); P.steam(p, {}, .4); },
    keys: (p, o, w) => F.debris('key', p, { n: 18 * w | 0, speed: 6, dir: nrm(o.dir) }),
    clips: (p, o, w) => { F.debris('clip', p, { n: 14 * w | 0, speed: 7, dir: nrm(o.dir) }); sparks(p, null, 14, [W, 0xcfe4ff]); },
    pixels: (p, o, w) => B({ pos: p, n: 36 * w | 0, up: [.5, 3], speed: [1.5, 7], drag: 2.2, grav: 3, life: [.4, 1.1], size: [.05, .2], grow: .4, cell: 6, colors: o.color ? [o.color, W] : [0x1f4cff, 0x5f9bff, W, 0x0b2be0], hdr: 2.6, rot: 0 }),
    bits: (p, o, w) => B({ pos: p, n: 24 * w | 0, up: [.8, 3], speed: [.6, 3], drag: 1, life: [.7, 1.6], size: [.14, .3], cells: [34, 35], colors: [0x58a6ff, 0xbfe0ff], hdr: 2, rot: 0 }),
    bsod: (p, o, w) => {
      flash(at(p, 1.4), 6 * w, 0x3f7bff, 5); for (const k of [.6, 1, 1.5]) P.pixels(at(p, k), {}, 2.2 * w); P.bits(at(p, .4), {}, 2 * w);
      B({ pos: at(p, .4), n: 50, radius: 3.4 * w, speed: .2, up: [3, 11], drag: .6, life: [.7, 1.8], size: [.08, .3], cell: 6, colors: [0x1f4cff, W, 0x79aaff], hdr: 3, rot: 0, delay: [0, .5] });
      F.decal('glitch', p, { r: 4.2 * w, life: 26 }); F.shell(p, { r0: .5, r1: 3 * w, h: 9, life: 1.1, color: 0x2f62ff, pillar: true, hdr: 2 }); F.wave({ at: p, speed: 15, maxR: 15 * w, width: 1.4, color: 0x2f6bff, h: 2 }); F.light(at(p, 2), 0x3f7bff, 260, .9);
    },
    deleted: (p, o) => {
      B({ pos: at(p, .1), n: 90, radius: .42, height: 1.75, speed: [.1, .8], up: [.8, 3.8], drag: .5, life: [.6, 1.7], size: [.05, .15], grow: .3, cell: 6, colors: o.colors || [W, 0x8fbcff, 0x2f6bff, 0xffd9b0], hdr: 2, rot: 0, delay: [0, .55], turb: .2 });
      F.debris('badge', at(p, 1), { n: 1, speed: 2.5 }); one(at(p, 1.2), 42, .7, 1, 1.3, W, 1, { up: 1.1, add: 0, rot: 0 }); F.shell(p, { r0: .8, r1: .5, h: 4, life: .9, color: 0x8fbcff, pillar: true }); coffee(at(p, 1), 14, null);
    },
    disc: (p, o, w) => { sparks(p, nrm(o.dir), 16, [0xffb0e0, 0xa0ffd0, 0xa0c8ff, W]); F.debris('glass', p, { n: 6 * w | 0, speed: 6 }); flash(p, 1.1 * w, W, 3); },
    steam: (p, o, w) => B({ pos: p, n: Math.max(2, 10 * w | 0), dir: nrm(o.dir) || { x: 0, y: 1, z: 0 }, spread: .35, speed: [1.5, 5], drag: 2, life: [.6, 1.3], size: [.35, .7], grow: 2.6, cells: SM, color: 0xf2f5fa, add: 0, alpha: .4, spin: 1 }),
    pipe: (p, o, w) => { sparks(p, nrm(o.dir), 20, [W, 0xffd090]); P.steam(p, o, w); flash(p, 1.2 * w, W, 3); },
    smoke: (p, o, w) => B({ pos: p, n: Math.max(1, 5 * w | 0), up: [.6, 1.6], speed: [.2, .7], drag: .7, life: [1.2, 2.4], size: [.5, .9], grow: 2.8, cells: SM, color: o.color || 0x3c3a3c, add: 0, alpha: .45, spin: .7 }),
    fire: (p, o, w) => B({ pos: p, n: Math.max(1, 6 * w | 0), radius: .3 * w, up: [1, 2.8], speed: [.1, .5], drag: .6, life: [.3, .7], size: [.35 * w, .7 * w], grow: .3, cells: SM, colors: [0xffc050, 0xff7a1a], color2: 0xa01c04, hdr: 3.4, spin: 2 }),
    sand: (p, o, w) => B({ pos: p, n: 46 * w | 0, dir: nrm(o.dir), up: [0, 1.5], speed: [.8, 4], drag: .8, grav: 10, life: [.5, 1.1], size: [.03, .07], cell: 6, colors: [0xffdf8a, 0xf0b848, 0xfff2c8], hdr: 1.7, bounce: .15 }),
    confetti: (p, o, w) => B({ pos: p, n: 90 * w | 0, up: [3, 8], speed: [2, 6], drag: 1.5, grav: 3.4, turb: .35, life: [2, 4.2], size: [.09, .17], cell: 30, colors: [0xff4a5f, 0x3fa0ff, 0xffd23f, 0x4fe08a, W], add: 0, spin: 9, hdr: 1.3 }),
    charge: (p, o, w) => B({ pos: p, n: 7, radius: 2 * w, edge: true, jitter: .8, suck: true, life: [.25, .45], size: [.05, .1], stretch: .05, cell: 1, color: o.color || 0x7fb6ff, hdr: 3.4, fadeIn: .5 }),
    charge_max: (p, o, w) => { flash(p, 1.7 * w, o.color || W, 5); one(p, 7, 2.6 * w, .2, .3, o.color || 0x9fc8ff, 4); },
    electric: (p, o, w) => { for (let i = 0; i < 4; i++) { const a = R(TAU), r = R(.8, 2) * w; F.bolt(at(p, Math.max(.3, p.y || 1)), { x: p.x + Math.cos(a) * r, y: R(.05, 1.6), z: p.z + Math.sin(a) * r }, { color: o.color || 0x6fc3ff, life: .22, width: .1 }); } sparks(p, null, 12, [W, 0x9fd8ff]); F.light(p, 0x6fb8ff, 50, .2); },
    stamp: (p, o, w) => { P.slam(p, { color: 0xff6a5a }, w * .8); F.decal(['stamp', 'denied', 'closed'], p, { r: 2 * w, yaw: o.yaw || 0 }); },
    ink: (p, o, w) => { B({ pos: p, n: 26 * w | 0, up: [1, 4], speed: [1, 5], drag: .6, grav: 15, life: [.4, .8], size: [.07, .18], cell: 29, colors: [0x101650, 0x1b2a90], add: 0, stretch: .02 }); F.decal('ink', p, { r: 1.2 * w, delay: .2 }); },
    frost: (p, o, w) => { B({ pos: at(p, .3), n: 24 * w | 0, radius: 1.4 * w, up: [.2, 1.2], speed: .5, drag: 1, life: [.7, 1.4], size: [.08, .2], cell: 8, color: 0xcfeaff, hdr: 2.2, spin: 2 }); F.decal('frost', p, { r: 1.8 * w, life: 12 }); },
    help: (p, o, w) => B({ pos: at(p, 1.8), n: 5 * w | 0, up: [1, 2.6], speed: [.6, 1.6], drag: 1.2, life: [.8, 1.5], size: [.4, .65], cells: [31, 31, 17], color: W, add: 0, rot: 0 }),
    zzz: p => one(at(p, 1.9), 47, .14, 2.6, 1.4, W, 1, { up: .7, add: .3, rot: 0 }),
    sparks: (p, o, w) => sparks(p, nrm(o.dir), 16 * w | 0, o.colors || [W, 0xffd080, 0xff9030], w),
    flash: (p, o, w) => { flash(p, 2 * w, o.color || W, 5); F.light(p, o.color || W, 60 * w, .2); },
    caster: (p, o) => sparks(at(p, .06), nrm(o.dir), 3, [0xffe0a0, W], .5),
    // asked for by the last blow (a soft glow, with a size) and by a spilled cup (drops)
    burst: (p, o) => o.size ? one(p, 0, 1.4 * o.size, 1.9, .3, o.color || W, 1.6) : B({ pos: p, n: o.n || 16, up: [0, 2.5], speed: [1, o.sp || 3], drag: .6, grav: 15, life: [.35, .8], size: [.05, .14], grow: .7, stretch: .02, cell: 29, color: o.color || W, add: 0, hdr: 1.4 }),
    debris: (p, o, w) => F.debris('chunk', p, { n: Math.min(14, (o.n || 16) * .6 | 0), speed: 5.5 * w, dir: nrm(o.dir) })
  };
  return P;
}
// people will call these other things: first match wins
export const GUESS = [[/^(win|pop|err|dial|msg|alert)/i, 'dialog'], [/shat|glass/i, 'glass'], [/explo|boom|blast|bomb/i, 'explosion'], [/mine/i, 'mine'], [/card|solit|deck/i, 'cards'], [/crash|blue|bsod/i, 'bsod'], [/slam|impact|break|stomp|crush|wood/i, 'slam'], [/elec|shock|zap|bolt|light/i, 'electric'], [/coin|money|bill|cash/i, 'money'], [/cof|splash|spill/i, 'coffee'], [/paper|page|memo|sheet/i, 'paper'], [/clip/i, 'clips'], [/key/i, 'keys'], [/pix|glitch|bit|digi/i, 'pixels'], [/disc|disk|cd/i, 'disc'], [/roll|dash|whoosh/i, 'dodge'], [/death|dead|die|delete/i, 'deleted'], [/hit|blood|punch/i, 'hit'], [/spark|metal/i, 'sparks'], [/smok|fog/i, 'smoke'], [/fire|flame|burn/i, 'fire'], [/charg|gather/i, 'charge'], [/stamp|reject/i, 'stamp'], [/sand|hour/i, 'sand'], [/confet|party/i, 'confetti'], [/ice|frost|freez/i, 'frost'], [/steam|vent/i, 'steam'], [/ink|toner/i, 'ink']];
