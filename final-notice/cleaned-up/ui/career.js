// The record only watches events from actual calls. Each completed technique
// counts once for accuracy, even when several strikes in its pattern connect.
export const honors = [
  ['exit', 'Exit Interview', 'Win your first duel.'],
  ['late', 'Late Fee', 'Catch a roll with a held attack.'],
  ['break', 'Break Canceled', 'Interrupt a healing drink.'],
  ['grip', 'Firm Handshake', 'End a duel with a grab.'],
  ['clean', 'Untouchable', 'Win a duel without taking a hit.'],
  ['skills', 'Cross Training', 'Hit with all four attacks in one duel.'],
  ['cloud', 'Promotion', 'Enter your second form.'],
  ['margin', 'Thin Margins', 'Win a duel with 10 HP or less.'],
  ['extra', 'Overtime', 'Win an overtime duel.'],
  ['all', 'Full Portfolio', 'Hit with all 16 attacks. Every call counts.'],
  ['board', 'Board Meeting', 'Face the co-founder.'],
  ['alone', 'Sole Proprietor', 'Beat all eight and end the call alone.'],
];

// Incident reports disclose clues first. Facilities adds its own closing note
// once the game reports the actual physical interaction.
export const incidents = [
  ['glass', 'Open Plan', 'Shatter a window before changing form.', 'Your request for fresh air has been approved.'],
  ['desks', 'Hot Desking', 'Strike three staff desks in one duel.', 'There is no assigned seating in the rubble.'],
  ['lift', 'Upward Mobility', 'Break both elevator lights in one duel.', 'Please allow three days for the stairs.'],
  ['pine', 'Branch Manager', 'Shake four different trees in one duel.', 'The office has gone paperless. Trees are next.'],
  ['paper', 'Paper Trail', 'Roll over a fallen exit survey.', 'Your tread marks count as a signature.'],
  ['light', 'Cut Overhead', 'Drop Golden Parachute on the center seal.', 'The chandelier has accepted a lower position.'],
  ['button', 'Accept All', 'Strike the red button on your own desk.', 'To undo these changes, rehire support.'],
  ['crash', 'Market Correction', 'Deal 50 damage in 5s without taking a hit or letting them heal.', 'Morale is down. The chart is very clear.'],
  ['data', 'Soft Delete', 'Grab someone on the center seal in your second form.', 'Restoring this employee requires a license.'],
];
const collection = [...incidents, ...honors];

const key = 'clean.halcyon.final-notice.career.v1';
const natural = n => Number.isSafeInteger(n) && n > 0 ? n : 0;

function recover() {
  let stored;
  try { stored = JSON.parse(localStorage.getItem(key)); } catch {}
  const earned = {};
  for (const [id] of collection) {
    const medal = stored?.earned?.[id];
    if (natural(medal?.call)) earned[id] = { call: medal.call, fresh: !!medal.fresh };
  }
  const staff = Array.from({ length: 8 }, (_, i) => {
    const record = stored?.staff?.[i];
    return {
      faced: !!record?.faced, wins: natural(record?.wins),
      losses: natural(record?.losses), best: natural(record?.best),
    };
  });
  const skills = Array.from({ length: 16 }, (_, i) => {
    const record = stored?.skills?.[i];
    const casts = natural(record?.casts);
    return { casts, landed: Math.min(casts, natural(record?.landed)) };
  });
  return { earned, staff, skills };
}

export function trackCareer(ctx, celebrate) {
  const s = ctx.state;
  const data = recover();
  s.career = data;
  const { earned, staff, skills } = data;
  const desks = new Set(), trees = new Set();
  let active = false, saved = true;
  let started = -1, landed = false, slots = 0;
  let pending = [];
  const query = new URLSearchParams(globalThis.location?.search || '');
  const preview = query.get('start') === '1' || query.get('practice') === '1';
  s.careerNew = Object.values(earned).filter(m => m.fresh).length;

  function save() {
    if (saved || preview) return;
    try {
      localStorage.setItem(key, JSON.stringify(data));
      saved = true;
    } catch {} // Private browsing can still retain the session in memory.
  }
  function award(id) {
    if (earned[id]) return;
    earned[id] = { call: s.run, fresh: true };
    s.careerNew++;
    pending.push(id);
    saved = false;
  }
  function acknowledge(list = collection) {
    for (const [id] of list) {
      if (earned[id]?.fresh) {
        earned[id].fresh = false;
        s.careerNew--;
        saved = false;
      }
    }
    save();
  }

  function mode({mode, previousMode}) {
    if (mode === 'menu' || mode === 'enter' || mode === 'intro') {
      active = false;
      save();
      return;
    }
    if (s.practice) return;
    const person = staff[s.index];
    if (mode === 'fight' && previousMode === 'enter' && person) {
      active = true;
      pending = [];
      desks.clear();
      trees.clear();
      slots = 0;
      started = -1;
      person.faced = true;
      if (s.index === staff.length - 1) award('board');
      saved = false;
      save();
    }
    if (!active) return;
    if (mode === 'pause') save();
    if (mode === 'victory' || mode === 'defeat') {
      active = false;
      if (mode === 'victory') {
        person.wins++;
        const ms = Math.round(s.fightTime * 1000);
        if (ms > 0 && (!person.best || ms < person.best)) person.best = ms;
        award('exit');
        if (s.boss.hp === s.boss.maxHp) award('clean');
        if (s.boss.hp <= 10) award('margin');
        if (s.roster[s.index]?.variant?.id === 'overtime') award('extra');
        if (s.cleared === staff.length) award('alone');
        // One toast per duel. Keep the rarest and leave the others in Career.
        if (pending.length) celebrate(collection.filter(([id]) => pending.includes(id)).pop(), pending.length);
      } else {
        person.losses++;
      }
      saved = false;
      save();
    }
  }
  function strike({ move, index }) {
    if (!active || index !== 0 || !skills[move.id]) return;
    started = move.id;
    landed = false;
    skills[started].casts++;
    saved = false;
  }
  function hit({ target, move, damage, punish, lethal, grab }) {
    if (!active || target !== 'enemy' || !(damage > 0)) return;
    if (started === move.id && !landed) {
      landed = true;
      skills[started].landed++;
      if (skills.every(m => m.landed)) award('all');
      slots |= 1 << move.slot;
      if (slots === 15) award('skills');
      saved = false;
    }
    if (punish === 'HEAL DENIED') award('break');
    if (punish === 'ROLL CAUGHT' && move.charged) award('late');
    if (lethal && grab) award('grip');
  }
  const cleanup = [
    ctx.on('mode', mode), ctx.on('strike', strike), ctx.on('hit', hit),
    ctx.on('phase', ({phase}) => { if (active && phase === 2) award('cloud'); }),
    ctx.on('dismissAll', () => { if (active) award('button'); }),
    ctx.on('chandelier', () => { if (active) award('light'); }),
    ctx.on('paperTrail', () => { if (active) award('paper'); }),
    ctx.on('moraleCrash', () => { if (active) award('crash'); }),
    ctx.on('softDelete', () => { if (active) award('data'); }),
    ctx.on('glass', ({phase, severity}) => { if (active && phase === 1 && severity === 2) award('glass'); }),
    ctx.on('liftDamage', ({both}) => { if (active && both) award('lift'); }),
    ctx.on('deskHit', ({index, transform}) => {
      if (active && !transform && desks.add(index).size >= 3) award('desks');
    }),
    ctx.on('pineHit', ({tree}) => {
      if (active && trees.add(tree).size >= 4) award('pine');
    }),
  ];
  globalThis.addEventListener?.('pagehide', save);
  return {
    data, acknowledge,
    dispose() {
      save();
      for (const off of cleanup) off?.();
      globalThis.removeEventListener?.('pagehide', save);
    },
  };
}
