import { shiftFor } from './roster.js';

// The entire call sees the same last five attacks. Only the first impact of
// each attack is logged, even when a combo misses or does damage many times.
const reads = [
  ['Another sweep. Give him space.', 'They expect a sweep. Hold your volley to catch them.'],
  ['Another slam. Roll in.', 'They expect a slam. Hold your volley to catch them.'],
  ['Ranged again. Close the gap.', 'They expect a volley. Sweep as they run in.'],
  ['He keeps grabbing. Step out.', 'They’re stepping out of line. Catch them with a quick sweep.']
];
const nextInCycle = [
  'Same agenda. A sweep is next.',
  'Same agenda. A slam is next.',
  'Same agenda. A volley is next.',
  'Same agenda. A grab is next.'
];
const founderReads = [
  'I know that sweep. I’ll stay wide.',
  'I’ll roll into the next slam.',
  'Another volley? I’ll come collect.',
  'I’ll sidestep the next grab.'
];
const delayed = [
  'Long windup again. Wait for it.',
  'They wait for the delay. Try a quick strike.'
];
const distance = [
  'He likes his space. Take it away.',
  'They’re closing in. Punish the run with a sweep.'
];

// One habit can span both forms. Name the attack currently on the player's
// buttons, even in the window between transforming and the next strike.
const cloudNames = {
  sweep:'split', slam:'burst', volley:'beam', grab:'pull', grabbing:'pulling',
  Sweep:'Split', Grab:'Pull'
};
const cloudCopy = new Map();
for (const text of [...reads.flat(), ...nextInCycle, ...founderReads, ...distance]) {
  cloudCopy.set(text, text.replace(/\b\w+\b/g, word => cloudNames[word] ?? word));
}

function makeRead(state, variant) {
  let line = '', tip = '';
  const display = text => state.phase === 2 ? cloudCopy.get(text) ?? text : text;
  return {
    variant, reversed:false,
    get line() { return display(line); },
    set line(text) { line = text; },
    get tip() { return display(tip); },
    set tip(text) { tip = text; }
  };
}

function updateRead({plan, read}) {
  const h = plan.history;
  const n = h.length;
  read.count = n;
  read.slot = -1;
  read.confidence = 0;
  read.held = .5;
  read.kite = 0;
  read.line = read.tip = '';
  if (!n) return;
  const slots = [0, 0, 0, 0];
  let longRange = 0;
  let slow = 0;
  let top = 0;
  // In a tie, the freshest observation wins.
  for (const sample of h) {
    if (++slots[sample.slot] >= slots[top]) top = sample.slot;
    if (sample.distance >= 7) ++longRange;
    if (sample.held) ++slow;
  }
  read.held = slow / n;
  read.kite = longRange / Math.max(3, n);
  // A pair establishes a hunch. The third repeated cast confirms it.
  if (n < 2) return;
  const pair = h[n - 1].slot === h[n - 2].slot;
  const recent = h[n - 1].slot;
  // Also learn a repeated two-button string. Release B predicts A next.
  const cycle = n >= 4 && !pair &&
    h[n - 1].slot === h[n - 3].slot && h[n - 2].slot === h[n - 4].slot;
  // Tap, hold, tap, hold on the same button has a beat of its own.
  // The next attack can exploit a prediction simply by breaking that beat.
  const rhythm = n >= 4 && pair &&
    h[n - 3].slot === recent && h[n - 4].slot === recent &&
    h[n - 1].held !== h[n - 2].held &&
    h[n - 1].held === h[n - 3].held && h[n - 2].held === h[n - 4].held;
  const favorite = cycle ? h[n - 2].slot : pair ? recent : slots[top] >= 3 ? top : -1;
  if (favorite !== -1) {
    read.slot = favorite;
    read.confidence = cycle ? .75 :
      Math.min(1, .46 + (slots[favorite] - 2) * .18 + (pair ? .08 : 0));
    // A favorite button can have a different cadence in The Cloud. After
    // two matching observations in this form, trust its timing over the other.
    const matching = h.filter(sample => sample.slot === favorite);
    const cloud = h[n - 1].id >= 8;
    const local = matching.filter(sample => (sample.id >= 8) === cloud);
    const timings = local.length >= 2 ? local : matching;
    // Carry the old expectation into the reveal, giving a surprise opener
    // its full advantage. A different first cast clears the old hold bias.
    read.held = local.length ? timings.filter(sample => sample.held).length / timings.length : .5;
    [read.line, read.tip] = reads[favorite];
    if (rhythm && local.length >= 4) {
      read.held = Number(h[n - 2].held);
      read.line = read.held ? 'Short, long. Wait for the hold.' : 'Long, short. The next one’s quick.';
      read.tip = 'They know the rhythm. Try the same timing twice.';
    } else if (cycle) read.line = nextInCycle[favorite];
    else if (read.held >= .8) [read.line, read.tip] = delayed;
  } else if (read.kite >= .6) {
    [read.line, read.tip] = distance;
  } else if (n >= 3 && read.held >= .75) {
    [read.line, read.tip] = delayed;
  }
  // By the final duel the co-founder is the only person left to post.
  if (plan.index === 7 && read.line) {
    if (rhythm && read.held === 0) read.line = 'I see the rhythm. Quick one next.';
    else if (read.held >= .8 && favorite >= 0) read.line = 'Long windup. I’ll wait for the release.';
    else if (favorite >= 0) read.line = founderReads[favorite];
    else if (read.kite >= .6) read.line = 'I’ll close the gap myself.';
    else read.line = 'I can wait longer than you can.';
  }
}

// A new run or a practice reset starts a clean slate. Normal duels pass on
// what the previous employee learned, never their HP, stamina or action.
export function prepareDuel(state) {
  const run = state.run || state.runNumber || 1;
  const index = state.index || 0;
  const old = state.plan;
  if (!old || old.run !== run || old.index >= index || old.practice || state.practice) {
    state.plan = {run, history:[], practice:!!state.practice};
  }
  state.plan.index = index;
  const variant = state.roster?.[index]?.variant ?? shiftFor(run, index);
  state.read = makeRead(state, variant);
  updateRead(state);
  return state.read;
}

export function recordRelease(state, move, distance) {
  const id = typeof move === 'number' ? move : move?.id;
  if (!Number.isInteger(id) || id < 0 || id >= 16) return;
  if (!state.plan || !state.read) prepareDuel(state);
  const {plan:{history, index}, read} = state;
  const slot = id % 4;
  const held = !!(id & 4);
  const timingChange = (held && read.held <= .2) || (!held && read.held >= .8);
  read.reversed = read.confidence >= .72 && (slot !== read.slot || timingChange);
  history.push({id, index, slot, held, distance});
  if (history.length > 5) history.shift();
  updateRead(state);
}
