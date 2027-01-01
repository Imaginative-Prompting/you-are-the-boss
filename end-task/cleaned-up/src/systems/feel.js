// How a blow FEELS and WHY it landed (s3). Hitstop, slow motion, rumble, camera punch, and the verdict:
// one short stamp at the employee that says why it hit or missed, so the player learns the game by playing it.
// Bus out: 'verdict' {kind, good, title, why, emp, atk}. Meeting, voices, achievements and stats can listen.
import * as THREE from 'three';

export const VERDICTS = {
  // good for the boss
  healing:   ['NO SICK LEAVE', 'hit while healing'],
  burnout:   ['BURNOUT', 'out of stamina'],
  rollcatch: ['TOO EARLY', 'rolled before it landed'],
  baited:    ['MADE YOU LOOK', 'fell for the feint'],
  greedy:    ['ONE HIT TOO MANY', 'punished their greed'],
  cornered:  ['NO EXIT INTERVIEW', 'caught against the wall'],
  running:   ['NO RUNNING IN THE OFFICE', 'caught on the run'],
  newthing:  ['NEW FEATURE', 'never seen that one before'],
  late:      ['TOO LATE', 'a quick one after the slow ones'],
  chain:     ['REPLY ALL', 'every beat of it landed'],
  panic:     ['CIRCLING BACK', 'panic roll: the second one got them'],
  away:      ['LEFT THE MEETING EARLY', 'rolled away, right into it'],
  guardbreak:['GUARD BROKEN', 'hit them now'],
  // good for the employee
  read:      ['SEEN IT', 'they know this rhythm: hold it longer'],
  spaced:    ['OUT OF OFFICE', 'out of reach'],
  perfect:   ['PERFECT ROLL', ''],
  parried:   ['OBJECTION', 'parried'],
  blocked:   ['BLOCKED', ''],
};
const COLOR = { good: '#ffd36b', bad: '#9fb4c8' };

const tmp = new THREE.Vector3();
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;

export function rumble(G, strong, weak, ms) {
  if (G.headless || (G.save && G.save.settings && G.save.settings.rumble === false)) return;
  if (G.input && G.input.rumble) return G.input.rumble(strong, weak, ms);
  if (!G.input || G.input.device !== 'pad' || typeof navigator === 'undefined' || !navigator.getGamepads) return;
  for (const p of navigator.getGamepads()) {
    const v = p && p.vibrationActuator;
    if (v && v.playEffect) v.playEffect('dual-rumble', { duration: ms, strongMagnitude: clamp(strong, 0, 1), weakMagnitude: clamp(weak, 0, 1) }).catch(() => {});
  }
}

export default {
  id: 'feel', order: 40,
  init(G) {
    const S = this.S = { lastRelease: null, lastFeint: -9, lastRoll: -9, rollStart: -9, chain: 0, chainAtk: null, chainT: -9, hits: 0, lastVerdict: -9, seenAtk: Object.create(null), wasRoll: false, hist: [], el: null, items: [] };
    G.feel = { S, rumble: (a, b, c) => rumble(G, a, b, c), verdict: (k, o) => this.verdict(G, k, o) };
    const on = (n, f) => G.bus.on(n, f);

    on('attack', e => { S.atk = e && (e.id || e.atk && e.atk.id); S.atkT = G.t; S.lastRelease = null; });
    on('release', e => {
      const held = e && e.held || 0;
      S.lastRelease = { t: G.t, held };
      S.hist.push(held > .12 ? 1 : 0); if (S.hist.length > 4) S.hist.shift();
      // letting go of a held blow kicks a little: the tension you built up goes somewhere
      if (held > .12) { G.shake && G.shake(.1 + .12 * clamp(held, 0, 1), .12); rumble(G, .35 + .4 * clamp(held, 0, 1), .2, 90); G.bus.emit('punch', { fov: -2.5 * clamp(held, 0, 1), time: .14 }); }
      else rumble(G, .18, .12, 50);
    });
    on('feint', () => { S.lastFeint = G.t; rumble(G, 0, .35, 60); });

    on('hit', e => {
      if (!e) return;
      const emp = e.emp || G.emp, dmg = e.dmg || 0, kill = emp && emp.hp <= 0;
      const w = clamp(dmg / 42, .15, 1.4);
      S.hits++;
      const id = e.atk && (e.atk.id || e.atk) || S.atk;
      // hitstop: light 3 frames, heavy 8, never on small ticks (burning floor, sticky notes)
      if (dmg >= 6 && !kill) G.hitstop && G.hitstop(.035 + .085 * w);
      if (dmg >= 30) G.shake && G.shake(.12 + .14 * w, .16);           // combat.js and the camera already shove; this is only the extra for the big ones
      rumble(G, .35 + .6 * w, .3 + .3 * w, 90 + 150 * w);
      G.bus.emit('punch', { fov: -3 * w, time: .16 });
      if (kill) { G.shake && G.shake(1, .6); rumble(G, 1, 1, 420); return; }
      if (dmg >= 6) {
        // same attack, beat after beat
        if (S.chainAtk === id && G.t - S.chainT < 2.2) S.chain++; else S.chain = 1;
        S.chainAtk = id; S.chainT = G.t;
        const why = this.whyHit(G, emp, id, S, e.reason);
        if (why) this.verdict(G, why, { emp, atk: id });
        if (dmg >= 34 && why) G.slow && G.slow(.35, .16);
      }
      if (id) S.seenAtk[id] = (S.seenAtk[id] || 0) + 1;
    });

    on('dodge', e => {
      const emp = e && e.emp || G.emp; if (!emp) return;
      const fam = emp.mem && S.atk && typeof emp.mem.familiar === "function" ? emp.mem.familiar(S.atk) : 0;
      const held = S.lastRelease && S.lastRelease.held > .12;
      if (fam > .72 && !held && G.t - (S.atkT || 0) < 3) this.verdict(G, 'read', { emp, atk: S.atk, good: false });
      else if (e && e.perfect && G.t - (S.perfT ?? -9) > 5) { S.perfT = G.t; this.verdict(G, 'perfect', { emp, atk: S.atk, good: false }); }
    });
    on('parry', e => { if (e && e.ok) { this.verdict(G, 'parried', { emp: e.emp, atk: S.atk, good: false }); G.hitstop && G.hitstop(.11); G.shake && G.shake(.5, .25); rumble(G, .9, .9, 160); } });

    on('bossHurt', e => {
      const d = e && e.dmg || 0; if (d < 2) return;
      const w = clamp(d / 30, .2, 1.3);
      G.hitstop && G.hitstop(.018 + .035 * w);
      G.shake && G.shake(.06 + .17 * w, .13 + .08 * w);
      rumble(G, .15 + .3 * w, .35 + .4 * w, 70 + 70 * w);
    });
    on('empDead', () => { G.slow && G.slow(.18, .9); });
    on('exhausted', () => { S.exT = G.t; });
    on('empEnter', () => { S.seenAtk = Object.create(null); S.chain = 0; S.lastRoll = S.lastFeint = -9; });
  },

  whyHit(G, e, id, S, reason) {
    if (!e) return null;
    // combat.js saw exactly when they rolled; what only the player knows (feint, hold) comes on top
    const R = { 'CAUGHT DRINKING': 'healing', 'OUT OF STAMINA': 'burnout', 'PANIC ROLL': 'panic', 'ROLLED AWAY': 'away', 'ROLLED EARLY': 'rollcatch', GREEDY: 'greedy', 'NEVER SEEN THAT': 'newthing', 'NOWHERE TO GO': 'cornered' }[reason];
    if (R && !(G.t - S.lastFeint < 1.5 && /rollcatch|away|panic/.test(R)) && S.chain < 3) return R;
    const st = e.state || '', t = G.t;
    const heal = /heal|drink/.test(st), roll = /roll|dodge|dash/.test(st);
    const speed = e.vel ? Math.hypot(e.vel.x, e.vel.z) : 0;
    if (heal) return 'healing';
    if (t - S.lastFeint < 1.5 && (roll || t - S.lastRoll < .7)) return 'baited';
    if ((roll || t - S.lastRoll < .5) && S.lastRelease && S.lastRelease.held > .12) return 'rollcatch';
    if (/exhaust|tired/.test(st) || (e.maxSt && e.st < e.maxSt * .04)) return 'burnout';
    if (/attack|swing|recover|combo|heavy|light/.test(st)) return 'greedy';
    if (S.chain >= 3) { S.chain = 0; return 'chain'; }
    const fam = e.mem && typeof e.mem.familiar === "function" && id ? e.mem.familiar(id) : 1;
    if (fam < .35 && !S.seenAtk[id]) return 'newthing';
    if (S.lastRelease && S.lastRelease.held <= .12 && S.hist.slice(0, -1).filter(Boolean).length >= 2) return 'late';
    const A = G.arena || { hx: 18, hz: 13 };
    if (e.pos && (Math.abs(e.pos.x) > A.hx - 1.6 || Math.abs(e.pos.z) > A.hz - 1.6)) return 'cornered';
    if (speed > 6) return 'running';
    return null;
  },

  verdict(G, kind, { emp = G.emp, atk = null, good = true, why } = {}) {
    const v = VERDICTS[kind], S = this.S; if (!v) return;
    G.bus.emit('verdict', { kind, good, title: v[0], why: why || v[1], emp, atk });
    if (G.run) { const r = G.run.verdicts || (G.run.verdicts = {}); r[kind] = (r[kind] || 0) + 1; }
    if (G.headless || typeof document === 'undefined') return;
    const now = performance.now() / 1000;
    if (now - S.lastVerdict < (good ? .35 : 1.4)) return;                 // never a wall of text
    if (G.save && G.save.settings && G.save.settings.verdicts === false) return;
    const last = S.items[S.items.length - 1]; if (last && last.kind === kind && last.e === emp) { last.t = Math.min(last.t, last.life * .3); return; }      // five quick hits, one reason: the word stays a little longer instead of piling up
    S.lastVerdict = now;
    if (!S.el) {
      const css = document.createElement('style');
      css.textContent = `.vd{position:fixed;left:0;top:0;pointer-events:none;z-index:30;text-align:right;transform-origin:0 0;white-space:nowrap;will-change:transform,opacity;font-family:Cinzel,Georgia,serif}
.vd b{display:block;font-weight:800;font-size:25px;letter-spacing:.09em;text-shadow:0 0 2px #000,0 0 5px #000,0 2px 10px rgba(0,0,0,.85),0 0 26px currentColor}
.vd i{display:block;font:italic 600 17px Cormorant,Georgia,serif;color:#e9e4d6;letter-spacing:.03em;margin-top:1px;text-shadow:0 0 2px #000,0 0 3px #000,0 0 5px #000,0 1px 8px #000}
.vd.bad b{font-size:19px;font-weight:700}`;
      document.head.appendChild(css); S.el = true;
    }
    const d = document.createElement('div'); d.className = 'vd' + (good ? '' : ' bad');
    d.innerHTML = `<b style="color:${good ? COLOR.good : COLOR.bad}">${v[0]}</b>${why || v[1] ? `<i>${why || v[1]}</i>` : ''}`;
    document.body.appendChild(d); const w = d.offsetWidth, h = d.offsetHeight;
    for (const o of S.items) o.upTo = (o.upTo || 0) + h + 4;          // an older word makes room, they never lie on each other
    const p = emp && emp.pos ? emp.pos.clone() : new THREE.Vector3(); p.y = (p.y || 0) + 2.5;
    S.items.push({ d, p, kind, e: emp, w, h, up: 0, upTo: 0, t: 0, life: good ? 1.25 : .95, good, side: S.items.length % 2 ? 1 : -1 });
    while (S.items.length > 3) S.items.shift().d.remove();
  },

  update(G, dt) {
    const S = this.S, e = G.emp, b = G.boss; if (!S) return;
    // a blow that hangs: he shakes with it, sparks get sucked in, and one hard flash when it can't get any bigger
    const k = b && b.holdK || 0;
    if (k > 0 && !G.headless && G.simDt > 0) {
      const r = b.rig && b.rig.root, a = .012 + .034 * k;
      if (r && !b.ownRoot) { r.position.x += (Math.random() - .5) * a; r.position.z += (Math.random() - .5) * a; r.position.y += Math.random() * a * .4; r.rotation.z += (Math.random() - .5) * a * .45; }
      if ((S.ht = (S.ht || 0) - (dt || .016)) <= 0) { S.ht = .12 - .06 * k; G.fx?.spawn?.('charge', { x: b.pos.x, y: b.phase === 2 ? 2.4 : 1.7, z: b.pos.z }, { power: .55 + .7 * k }); rumble(G, .05 + .2 * k, .12 + .3 * k, 110); }
      if (k >= .98 && !S.full) { S.full = true; G.fx?.spawn?.('charge_max', { x: b.pos.x, y: 1.9, z: b.pos.z }, { power: 1.1 }); G.shake?.(.18, .16); }
    } else S.full = false;
    if (!e) return;
    const roll = /roll|dodge|dash/.test(e.state || '');
    if (roll) S.lastRoll = G.t; else if (S.wasRoll) S.lastRoll = G.t;
    S.wasRoll = roll;
  },

  late(G, dt, raw) {
    const S = this.S; if (!S || G.headless || !S.items.length || !G.camera) return;
    const step = raw || dt || .016, W = innerWidth, H = innerHeight;
    for (let i = S.items.length - 1; i >= 0; i--) {
      const it = S.items[i]; it.t += step;
      const k = it.t / it.life;
      if (k >= 1 || (G.state && !/fight|over/.test(G.state))) { it.d.remove(); S.items.splice(i, 1); continue; }
      if (it.upTo && (S.lrn ||= G.systems?.find?.(s => s.id === 'learn'))?.bigT > 0) { it.d.remove(); S.items.splice(i, 1); continue; }      // "BAITED" stands there now
      if (it.e && it.e === G.emp && it.e.pos) { const f = Math.min(1, step * 12); it.p.x += (it.e.pos.x - it.p.x) * f; it.p.z += (it.e.pos.z - it.p.z) * f; }      // goes along with the head, like everything else that hangs there
      tmp.copy(it.p).project(G.camera);
      // LEFT of the head: the right side belongs to what people say (speech bubble, colleague's warning) and to the number. Sizes go with the window.
      const sc = Math.min(W / 1920, H / 1080), z = clamp(sc, .8, 2); it.up += (it.upTo - it.up) * Math.min(1, step * 16);
      const x = clamp((tmp.x * .5 + .5) * W - 88 * sc, it.w * z + 12, W - 12), y = clamp((-tmp.y * .5 + .5) * H + (18 - 46 * k - it.up) * z, 200 * sc, H - 300 * sc);
      const pop = it.good ? 1 + .5 * Math.exp(-it.t * 16) : 1;
      it.d.style.opacity = k < .08 ? k / .08 : k > .7 ? (1 - k) / .3 : 1;
      it.d.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${(pop * z).toFixed(3)}) translate(-100%,-50%)`;
      if (tmp.z > 1) it.d.style.opacity = 0;
    }
  },
};
