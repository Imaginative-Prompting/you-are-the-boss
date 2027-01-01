// The call is ordered by length of service. IDs stay stable across runs and modes.
const employees = [
  ['Pip Bell',  'Intern',      0.2, '#65d5ee', 'clipboard', 'panic'],
  ['Dex Hall',  'Sales',       1,   '#ff885f', 'golf club', 'greedy'],
  ['Iris Penn', 'Designer',    2,   '#f28cce', 'stylus',    'lancer'],
  ['Omar Pike', 'IT',          4,   '#68d7ab', 'keyboard',  'trapper'],
  ['Vera Knox', 'Legal',       6,   '#d2a1ff', 'gavel',     'delayed'],
  ['Cal Holt',  'Finance',     9,   '#89baff', 'briefcase', 'counter'],
  ['Mae Cross', 'HR',          12,  '#ff566e', 'scissors',  'assassin'],
  ['Noel Ward', 'Co-founder',  15,  '#ffd47d', 'sword',     'master']
];

// The first call introduces the regular movesets. Each of the next eight calls
// gives each employee two turns with every opening. Staff keep their own cadence.
const openings = [
  ['standard', 'Regular hours', 1, 0],
  ['rush', 'Fast track', 1.09, -0.95],
  ['bait', 'Quiet quitting', 0.93, 1.4],
  ['flank', 'Side project', 1.04, 0.45],
  ['overtime', 'Overtime', 1.06, -0.3]
];
const rota = [1, 2, 3, 0, 2, 1, 0, 3];

export function shiftFor(runNumber, index) {
  const run = Math.max(1, Math.floor(runNumber) || 1);
  const round = (run - 1) % 10;
  const block = Math.floor((run - 1) / 10);
  const key = index * 37 + run * 73 + block * 413;
  const side = ((key ^ (key >>> 2) ^ (key >>> 4)) & 1) ? 1 : -1;
  let n = rota[(round - 1 + index + block * 3) & 7];
  if (run === 1) n = 0;
  else if (run === 10 || (run > 10 && (index + run) % 5 === 0)) n = 4;
  const [id, name, pace, range] = openings[n];
  return { id, opening: id, name, pace, range, side };
}

export function makeRoster(runNumber = 1) {
  return employees.map(([name, job, years, color, weapon, style], id) => ({
    id, name, job, years, color, weapon, style, runNumber,
    variant: shiftFor(runNumber, id)
  }));
}
