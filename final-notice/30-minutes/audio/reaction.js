// Reactions are selected from completed, public combat events. The audience
// hears what the next duelist has learned, using the same read as the AI.
import cast from './cast.js';

const habits = ['sweep', 'slam', 'volley', 'reach'];
const signatures = [
  ['Initial Here'],
  ['Cold Call', 'Hard Close'],
  ['Snap to Grid'],
  ['Remote Access'],
  ['Objection'],
  ['Chargeback'],
  ['Annual Cuts', 'Quick Sync'],
  ['Hostile Bid', 'Casting Vote']
];

function observedHabit(s) {
  const read = s.read;
  if (!read || read.count < 2 || read.reversed) return;
  if (read.confidence >= .54 && read.slot !== -1)
    return read.held >= .8 ? 'delay' : habits[read.slot];
  if (read.kite >= .6) return 'distance';
  if (read.count >= 3 && read.held >= .75) return 'delay';
}

export function init(ctx, request) {
  const s = ctx.state;
  const hooks = [];
  const on = (name, fn) => hooks.push(ctx.on(name, fn));
  const say = (key, priority) => request(s.index, key, priority);
  const warned = new Set();
  let advice, nextComment = 0, adviceAfter = 0, breath = 0, hit = false;
  let lastObserver = -1, coach, correction;
  // Only people still on the call may comment. Give a different colleague
  // the mic where possible, especially on early runs with a full gallery.
  function audience(key, priority) {
    const first = s.index + 1, n = cast.length - first;
    if (n <= 0) return false;
    const start = Math.floor(Math.random() * n);
    for (let k = 0; k < n; k++) {
      const id = first + (k + start) % n;
      if (id !== lastObserver && cast[id][key] && request(id, key, priority)) return true;
    }
    return lastObserver >= first && !!cast[lastObserver][key] && request(lastObserver, key, priority);
  }
  on('duel', () => {
    warned.clear();
    coach = correction = advice = undefined;
    breath = 0;
    hit = false;
    nextComment = 3.8 + Math.random() * 4;
    adviceAfter = .6;
  });
  on('phase', () => {
    coach = correction = advice = undefined;
    nextComment = s.fightTime + 3.7;
    breath = 0;
    hit = false;
  });
  on('speech', ({id, key}) => {
    if (id > s.index) {
      warned.add(key);
      lastObserver = id;
      if (key !== 'watch' && key !== 'wrong')
        coach = {id, key, until: s.fightTime + 7};
      nextComment = s.fightTime + 11;
      adviceAfter = s.fightTime + 6;
      advice = undefined;
    } else if (id === s.index && (key === 'spam' || key === 'kite')) {
      warned.add(observedHabit(s));
      advice = undefined;
      adviceAfter = s.fightTime + 6;
    }
  });
  on('strike', ({index}) => {
    if (index !== 0) return;
    hit = false;
    const key = observedHabit(s);
    if (!key || s.fightTime < adviceAfter || warned.has(key)) {
      advice = undefined;
      return;
    }
    if (key === advice?.key) return;
    // Let the blow land before a watcher speaks. A changed read supersedes
    // pending advice, never a voice that is already on air.
    advice = {key, at: s.fightTime + .21, expires: s.fightTime + 1.8};
  });
  on('enemyAttack', ({name}) => {
    if (signatures[s.index]?.includes(name)) say('attack', 3);
  });
  on('heal', () => say('heal', 4));
  on('hit', ({target, lethal, punish, grab, move}) => {
    if (lethal) return;
    if (target === 'boss') {
      if (Math.random() < .65) say('hit', 2);
      return;
    }
    hit = true;
    // The colleague who called the pattern owns their mistake. Only retract
    // advice when the player actually lands a hit by reversing that read.
    if (s.read?.reversed && coach && s.fightTime < coach.until && !warned.has('wrong')) {
      const contradicted = coach.key === 'delay' ? !move.charged
        : coach.key === 'distance' ? false : habits[move.slot] !== coach.key;
      if (contradicted) {
        correction = {id: coach.id, until: s.fightTime + 1.3};
        coach = undefined;
        advice = undefined;
      }
    }
    if (punish === 'HEAL DENIED') return say('denied', Math.random() < .6 ? 5 : 4);
    if (correction && request(correction.id, 'wrong', 5)) {
      correction = undefined;
      return;
    }
    if (s.read?.reversed && Math.random() < .45 && say('reversed', 5)) return;
    if (grab) return say('grab', 4);
    if (s.enemy.hp <= 28 && s.boss.hitIndex >= move.hits.length && say('low', 4)) return;
    if (punish || Math.random() < .4) say('hurt', 2);
  });
  on('miss', ({target, reason, move}) => {
    if (target === 'boss') {
      if (Math.random() < .52) say('miss', 2);
    } else if (reason === 'block') {
      say('parry', Math.random() < .6 ? 5 : 4);
    } else if (reason === 'roll' && !hit && s.boss.hitIndex >= move.hits.length) {
      // Do not celebrate an escape before the last pulse of a combo.
      say('evade', 3);
    }
  });

  function update(dt) {
    if (s.mode !== 'fight') return;
    const t = s.fightTime;
    const e = s.enemy;
    if (correction) {
      if (t > correction.until) correction = undefined;
      else if (request(correction.id, 'wrong', 5)) {
        correction = undefined;
        return;
      }
    }
    if (e.stamina < 24 && e.action !== 'stun' && e.action !== 'heal') {
      breath += dt;
      if (breath > .14 && breath < .5 && say('tired', 3)) breath = 1;
    } else breath = 0;
    if (s.talker) return;
    if (advice && t >= advice.at) {
      const {key, expires} = advice;
      if (t >= expires || observedHabit(s) !== key) {
        advice = undefined;
      } else if (audience(key, 4) || say(key === 'distance' || s.read.kite >= .6 ? 'kite' : 'spam', 3)) {
        advice = undefined;
        return;
      }
    }
    if (t > nextComment && !warned.has('watch') && s.index < cast.length - 1) {
      nextComment = t + (audience('watch', 1) ? 10 : .9);
    }
  }
  return {
    update,
    dispose() { for (const off of hooks) off(); }
  };
}
