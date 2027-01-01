// Keeps the open error dialogs of POP-UP STORM alive between two attacks (s27).
// Synergy: any OTHER blow of the boss that lands on an open dialog clicks it. A slam in the middle of them is a chain reaction.
import { F, tick, draw, ensure, clear, arm, boom, openOnes } from '../attacks/p1/popups.js';
export default {
  id: 'popupfield', order: 46, sim: true,
  init(G) {
    ensure(G); G.popups = F; const on = (n, f) => G.bus?.on?.(n, f);
    for (const n of ['empEnter', 'half', 'bossDead', 'phase']) on(n, () => clear()); on('state', d => { if (d.to === 'title' && d.from !== 'boot') clear(); });
    let last = -9, n = 0;
    const touch = (x, z, r, atk) => {
      if (!atk || atk.id === 'popups' || atk.id === 'popups_ok' || !F.open || !G.combat) return;
      if (G.t - last > .5) n = 0;
      for (const o of openOnes()) {
        const d = Math.hypot(o.x - x, o.z - z); if (d > r + .7 || n >= 9) continue; last = G.t; const w = .4 + d * .035 + n * .03; n++; arm(G, o, w);
        G.combat.strike({ shape: 'circle', at: { x: o.x, z: o.z }, r: 1.6, delay: w, dmg: 14, kb: 5, fx: 'explosion', color: 0xff3b30, atk: F.def, onImpact: () => { boom(G, o); G.sfx?.('mine-blast', { pos: o, vol: .55, rate: 1.15 }); G.shake?.(.2, .18); } });
      }
      if (n >= 4 && !F.told2) { F.told2 = true; G.say?.('boss', 'I may have clicked something.'); }
    };
    on('impact', d => { if (d.dmg > 0) touch(d.x, d.z, Math.min(4.5, d.th?.shape === 'line' ? (d.th.w || 1) : d.r || 1), d.atk); });
  },
  update(G, dt) { tick(G); if (!G.headless) draw(G, dt); },
};
