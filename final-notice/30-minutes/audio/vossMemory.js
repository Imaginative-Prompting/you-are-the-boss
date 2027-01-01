// A rematch matters until the chair changes hands again. Practice duels never
// overwrite the last real defeat. All combat reactions follow visible outcomes.
import lines from './voss.js';

const punishLines = {
  'HEAL DENIED': 'denied',
  'ROLL CAUGHT': 'caught',
  'COUNTER HIT': 'counter',
  'INTERCEPTED': 'intercept',
  'GUARD BROKEN': 'guard',
  'OVERCOMMITTED': 'greed',
  'EXHAUSTED': 'burnout'
};

export function init(ctx, request) {
  const s = ctx.state;
  const off = [];
  let oustedBy = -1;
  let losses = 0;
  let combo = null;
  let finish = null;
  let hitInCast = false;
  let spoken = null;
  let lastSpecial = -Infinity;
  const on = (name, fn) => off.push(ctx.on(name, fn));

  function available(key) {
    if (!key) return;
    if (s.phase === 2) key = 'cloud' + key.charAt(0).toUpperCase() + key.slice(1);
    if (lines[key]?.length) return key;
  }

  function remark(key, priority) {
    if (s.time - lastSpecial < 4.5) return;
    const name = available(key);
    if (name && request(-1, name, priority)) lastSpecial = s.time;
  }

  on('mode', ({mode}) => {
    if (s.practice) return;
    if (mode === 'defeat') {
      losses = oustedBy === s.index ? losses + 1 : 1;
      oustedBy = s.index;
    }
    if (mode === 'win') {
      losses = 0;
      oustedBy = -1;
    }
  });

  on('release', () => {
    hitInCast = false;
    combo = finish = spoken = null;
  });

  on('speech', ({id, key}) => {
    if (id === -1) spoken = key;
  });

  // The combo event precedes its hit. Keep the chain name through every
  // pulse so a late finisher gets the same credit as the initial contact.
  on('combo', data => {
    combo = 'combo' + data.combo.from;
  });

  on('miss', ({target, reason}) => {
    if (target === 'boss' && s.phase === 1 && s.boss.hp <= 30 && !s.practice)
      remark('low', 4);
    else if (target === 'enemy' && reason === 'block' && Math.random() < .47)
      remark('blocked', 5);
  });

  on('hit', ({target, lethal, punish, x, z}) => {
    if (target !== 'enemy') return;
    const first = !hitInCast;
    const rare = punish === 'GUARD BROKEN' || punish === 'HEAL DENIED';
    const bait = punish === 'BAITED' || (!punish && s.read?.reversed);
    const moment = rare ? punishLines[punish] : combo || (bait ? 'reversed' : null);
    hitInCast = true;
    if (lethal) {
      finish = moment;
      return;
    }
    if (moment && (first || rare)) {
      remark(moment, 5);
    } else if (punishLines[punish] && Math.random() < .52) {
      remark(punishLines[punish], 5);
    } else if (Math.hypot(x, z) > 13.35 && Math.random() < .45) {
      remark('wall', 3);
    }
  });

  function enter() {
    combo = finish = spoken = null;
    hitInCast = false;
    if (s.practice) {
      if (s.previousMode !== 'victory' && Math.random() < .48)
        return available('practice');
      return;
    }
    if (s.index === oustedBy)
      return available(losses > 1 && Math.random() < .6 ? 'grudge' : 'rematch');
  }

  function victory() {
    if (s.practice || s.index >= s.roster.length - 1) return;
    if (oustedBy === s.index) {
      oustedBy = -1;
      losses = 0;
      return available('revenge');
    }
    if (s.boss.hp <= 15) return available('closeCall');
    if (finish && available(finish) !== spoken && Math.random() < .7) return available(finish);
    if (s.roster[s.index]?.variant?.id === 'overtime' && Math.random() < .3)
      return available('overtime');
    if (s.boss.hp === s.boss.maxHp && Math.random() < .67)
      return available('spotless');
    if (s.index === 3 && Math.random() < .34) return available('streak');
    if (Math.random() < .36) return available('exit' + s.index);
  }

  return {enter, victory, dispose() { off.forEach(remove => remove()); }};
}
