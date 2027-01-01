// THE NUMBERS (owner: S4). One place for how hard it is. Everything here is the same for every run and every player:
// employees never get more health or damage because you are good, or because you lost. They only get to know you.
//   install(G) right after combat, boss and ai exist. G.tune.empDmg / bossDmg are read by combat.js on every blow.
import { BODY } from './ai.js';
import { TUNE as BOSS } from './boss.js';
const K = (typeof process !== 'undefined' && process.env && process.env.K) ? JSON.parse(process.env.K) : {};      // experiments in node only

export const NUM = {
  // the body everybody shares
  body: { cost: 20, inv: .46, regen: 60, exhausted: 1.2 },
  // how hard a blow of an employee lands on a boss with 1000 HP (their files say 10-26 per hit)
  empDmg: 2,
  bossDmg: .9,
  // per person: dmg = multiplier on top, skill = overrides of the brain's profile
  // fitted with hundreds of simulated fights: 'a good soulslike player on the first evening' beats #1 97 %, the middle ones 80-55 %, the last one 25 %
  emp: {
    intern: { dmg: 1.6 }, sales: { dmg: 1.2 }, rhonda: { dmg: 1.05 },
    helpdesk: { dmg: 1.35 }, hr: { dmg: 2.5, skill: { dodge: .74, react: .26 } }, marketing: { dmg: 1.3 },
    accountant: { dmg: .76 }, copyroom: { dmg: 1.7, skill: { dodge: .8 } }, legal: { dmg: .68 },
    sysadmin: { dmg: 1.5 }, remote: { dmg: 1.35 }, assistant: { dmg: 1 }, nightguard: { dmg: .92 },
  },
};
const pick = (id, k, d) => { const p = NUM.emp[id]; return p && p[k] !== undefined ? p[k] : d; };

export function install(G) {
  const B = NUM.body;
  BODY.roll.cost = K.cost ?? B.cost; BODY.roll.inv = K.inv ?? B.inv; BODY.stRegen = K.reg ?? B.regen; BODY.exhausted = K.exh ?? B.exhausted;
  if (K.heal) BODY.heal.amount = K.heal; if (K.winded) BOSS.winded = K.winded;
  if (K.emp) for (const id in K.emp) NUM.emp[id] = { ...(NUM.emp[id] || {}), ...K.emp[id] };
  G.tune = Object.assign(G.tune || {}, {});
  Object.defineProperties(G.tune, {
    empDmg: { configurable: true, get: () => (K.ed ?? NUM.empDmg) * (G.emp ? pick(G.emp.id, 'dmg', 1) : 1) },
    bossDmg: { configurable: true, get: () => (K.bd ?? NUM.bossDmg) },
  });
  G.bus.on('empEnter', ({ emp }) => {
    const p = emp && NUM.emp[emp.id]; if (!p) return;
    if (p.skill && emp.skill) Object.assign(emp.skill, p.skill);
    if (p.heals !== undefined) { emp.heals = p.heals; emp.maxHeals = p.heals; }
  });
}
export default install;
