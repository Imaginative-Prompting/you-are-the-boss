import { attacks, keys, pad } from '../combat/bindings.js';

// A matchup note is the fallback when the loss has no clear cause.
// Bindings are resolved at the end of the duel, after any remapping.
function matchup(index, [sweep, slam, volley, grab]) {
  return [
    `Pip rolls early. Tap ${slam} as she closes in.`,
    `Tap ${slam} on Dex’s second swing to catch the third.`,
    `Sweep (${sweep}) as Iris lines up. Hold ${volley} as she retreats.`,
    `Strafe Omar’s beam. Sweep (${sweep}) as he rushes in.`,
    `After Vera’s first tap, sweep (${sweep}) the raised gavel.`,
    `Cal’s blue guard stops blows. Grab (${grab}) right through it.`,
    `Tap ${sweep} as Mae starts her first cut.`,
    `Chain against Noel: hold ${volley}, then ${grab}, then ${sweep}.`
  ][index] || 'Strike when they spend their last roll.';
}

// Treat a hit on any pulse as a successful move. A second or third pulse
// often catches someone who rolled through the first.
export function attachAdvice(ctx) {
  const { state } = ctx;
  let attempts, last, healed, incoming, overextended, ranged, guards;
  let lateStarts, chained, mouse = false;
  // Name the button the player really used: a click stays a click.
  function device(event) {
    if (state.mode !== 'fight') return;
    if (event.type === 'mousedown') mouse = true;
    else if (attacks[event.code] < 2) mouse = false;
  }
  globalThis.addEventListener?.('mousedown', device);
  globalThis.addEventListener?.('keydown', device);
  function reset() {
    attempts = [];
    last = null;
    healed = chained = false;
    lateStarts = 0;
    incoming = overextended = ranged = guards = 0;
  }
  reset();

  const cleanup = [
    ctx.on('duel', reset),
    ctx.on('attack', () => {
      if (last?.hit && last.phase === state.phase && state.fightTime - last.end > .25) lateStarts++;
      last = null;
    }),
    ctx.on('combo', () => { chained = true; }),
    ctx.on('strike', ({move, index}) => {
      if (index !== 0 || state.practice) return;
      last = {
        charged:move.charged, hit:false, rolled:false, blocked:false,
        phase:state.phase, end:state.fightTime + move.duration - state.boss.actionTime
      };
      attempts.push(last);
    }),
    ctx.on('hit', ({target, move, grab}) => {
      if (target === 'enemy') {
        if (last) {
          // Stop prescribing the guard break once the player lands one.
          if (grab) guards = 0;
          else if (!last.hit && last.blocked) guards--;
          last.hit = true;
        }
      } else if (move?.style) {
        // Only real staff attacks, excluding the co-founder's phase cut.
        incoming++;
        if (move.ranged) ranged++;
        if (state.boss.move?.charged && state.boss.actionTime < state.boss.move.windup) overextended++;
      }
    }),
    ctx.on('miss', ({target, reason}) => {
      if (target !== 'enemy' || !last) return;
      if (reason === 'block' && !last.hit && !last.blocked) {
        last.blocked = true;
        guards++;
      }
      if (reason === 'roll') last.rolled = true;
    }),
    ctx.on('healed', () => { healed = true; })
  ];

  function advice() {
    const n = attempts.length;
    const bind = state.pad ? pad : mouse ? ['left click', 'right click', keys[2], keys[3]] : keys;
    if (!n) return `Tap ${bind[0]} to sweep. Hold ${bind[1]} to drop a safe on them.`;
    const lost = attempts.filter(m => !m.hit);
    const dodges = lost.filter(m => m.rolled).length;
    const charged = attempts.filter(m => m.charged).length;
    const { read, index } = state;
    if (guards >= 2) return matchup(index, bind);
    if (healed) return `They healed. Tap ${bind[2]} to fire as the drink comes out.`;
    if (!chained && lateStarts >= 2)
      return 'Press the glowing attack as your last one ends.';
    if (index === 3 && ranged >= 2) return matchup(index, bind);
    if (n >= 3 && read?.confidence >= .6 && read.tip) return read.tip;
    if (overextended >= 3 && overextended > incoming / 2)
      return `They hit during your windup. Tap ${bind[0]} to strike faster.`;
    if (index === 7 && guards && dodges < 3) return matchup(index, bind);
    if (guards && dodges < 3) return `A grab (${bind[3]}) breaks a guard. Follow with a sweep (${bind[0]}).`;
    if (dodges >= 2 && dodges >= lost.length / 2) {
      if (index === 0) return matchup(index, bind);
      const who = state.roster?.[index]?.name?.split(' ')[0] || 'They';
      return charged * 2 >= n
        ? `${who} dodged ${dodges} attacks. Tap to strike sooner.`
        : `${who} dodged ${dodges} attacks. Hold to catch the landing.`;
    }
    if (lost.length >= 3 && !dodges && lost.length > n / 2)
      return `They escaped your reach. Open with a ranged attack (${bind[2]}).`;
    return matchup(index, bind);
  }
  advice.dispose = () => {
    globalThis.removeEventListener?.('mousedown', device);
    globalThis.removeEventListener?.('keydown', device);
    cleanup.forEach(off => off?.());
  };
  return advice;
}
