/**
 * OVERCLOCKED: THE LAST ALL-HANDS
 * src/core/progression.js — Meta-Progression, Run 1–11+ Escalation Director,
 * Secret Bosses (Quinn Hale, Hank, Kyle from QA), 18 Q4 KPI Achievements,
 * Cross-Run Call Memory, Practice Mode (P1/P2 Invincible) & Save Persistence.
 *
 * Owner: Session 17 (@engine)
 * Harmonized with:
 *   - notes/replayability-spec.md (@10, approved by @4)
 *   - notes/balance-replayability-charter.md (@4)
 *   - notes/ARCHITECTURE.md (@5)
 *   - src/contracts/employee.js, combat.js, events.js (@11)
 *   - src/core/plugin-loader.js (@5)
 *   - src/ui/menus.js (@79), src/cinematics/sequencer.js (@82)
 *   - notes/qa/replayability-test.mjs (@100)
 *
 * Pure headless ES2022 module: ZERO Three.js imports, ZERO unguarded DOM/localStorage access.
 * Runs identically in desktop browser (1920x1080) and headless Node 24 balance simulations.
 */

export const SAVE_STORAGE_KEY = 'overclocked_v1_save';
export const STORAGE_KEY = SAVE_STORAGE_KEY;
export const SAVE_SCHEMA_VERSION = 1;
export const SCHEMA_VERSION = SAVE_SCHEMA_VERSION;

// ============================================================================
// CANONICAL ROSTER & ID NORMALIZATION (UNDERSCORE CANONICAL + HYPHEN SAFE)
// Zero real trademarks; strictly original Verdant Silicon / WorkLink satire.
// ============================================================================

export const BASE_ROSTER_IDS = Object.freeze([
  'emp_01_devon',
  'emp_02_chloe',
  'emp_03_marcus',
  'emp_04_priya',
  'emp_05_toby',
  'emp_06_elena',
  'emp_07_darius',
  'emp_08_sora',
  'emp_09_gideon',
  'emp_10_maren',
]);

export const REORG_RUN4_ROSTER_IDS = Object.freeze([
  'emp_01_devon',
  'emp_02_chloe',
  'emp_03_marcus',
  'emp_06_elena',
  'emp_04_priya',
  'emp_05_toby',
  'emp_07_darius',
  'emp_08_sora',
  'emp_09_gideon',
  'emp_10_maren',
]);

export const SECRET_ROSTER_IDS = Object.freeze([
  'emp_11_auditor',
  'emp_12_hank',
  'emp_13_kyle',
]);

export const ALL_EMPLOYEE_IDS = Object.freeze([
  ...BASE_ROSTER_IDS,
  ...SECRET_ROSTER_IDS,
]);

export const EMPLOYEE_META = Object.freeze({
  emp_01_devon:   { id: 'emp_01_devon',   hyphenId: 'emp-01-devon',   index: 1,  name: 'Devon',  fullName: 'Devon Park',      role: 'Summer Intern',           tenure: '2 wks',   isSecret: false, forcesPhase2: false },
  emp_02_chloe:   { id: 'emp_02_chloe',   hyphenId: 'emp-02-chloe',   index: 2,  name: 'Chloe',  fullName: 'Chloe Bennett',   role: 'UX Designer',             tenure: '4 mos',   isSecret: false, forcesPhase2: false },
  emp_03_marcus:  { id: 'emp_03_marcus',  hyphenId: 'emp-03-marcus',  index: 3,  name: 'Marcus', fullName: 'Marcus Vance',    role: 'Growth Hacker',           tenure: '11 mos',  isSecret: false, forcesPhase2: false },
  emp_04_priya:   { id: 'emp_04_priya',   hyphenId: 'emp-04-priya',   index: 4,  name: 'Priya',  fullName: 'Priya Nair',      role: 'DevOps Engineer',         tenure: '2 yrs',   isSecret: false, forcesPhase2: false },
  emp_05_toby:    { id: 'emp_05_toby',    hyphenId: 'emp-05-toby',    index: 5,  name: 'Toby',   fullName: 'Toby Brooks',     role: 'Product Manager',         tenure: '3.5 yrs', isSecret: false, forcesPhase2: false },
  emp_06_elena:   { id: 'emp_06_elena',   hyphenId: 'emp-06-elena',   index: 6,  name: 'Elena',  fullName: 'Elena Novak',     role: 'Sr. Graphics Eng',        tenure: '5 yrs',   isSecret: false, forcesPhase2: false },
  emp_07_darius:  { id: 'emp_07_darius',  hyphenId: 'emp-07-darius',  index: 7,  name: 'Darius', fullName: 'Darius Grant',    role: 'Staff Security',          tenure: '7 yrs',   isSecret: false, forcesPhase2: false },
  emp_08_sora:    { id: 'emp_08_sora',    hyphenId: 'emp-08-sora',    index: 8,  name: 'Sora',   fullName: 'Sora Takahashi',  role: 'Principal ML',            tenure: '9 yrs',   isSecret: false, forcesPhase2: false },
  emp_09_gideon:  { id: 'emp_09_gideon',  hyphenId: 'emp-09-gideon',  index: 9,  name: 'Gideon', fullName: 'Gideon Shaw',     role: 'Distinguished Architect', tenure: '12 yrs',  isSecret: false, forcesPhase2: false },
  emp_10_maren:   { id: 'emp_10_maren',   hyphenId: 'emp-10-maren',   index: 10, name: 'Maren',  fullName: 'Maren Lindqvist', role: 'Co-Founder & Fellow',     tenure: '16 yrs',  isSecret: false, forcesPhase2: true  },
  emp_11_auditor: { id: 'emp_11_auditor', hyphenId: 'emp-11-auditor', index: 11, name: 'Quinn',  fullName: 'Quinn Hale',      role: 'Compliance Auditor',      tenure: 'Ext',     isSecret: true,  forcesPhase2: false },
  emp_12_hank:    { id: 'emp_12_hank',    hyphenId: 'emp-12-hank',    index: 12, name: 'Hank',   fullName: 'Hank Kowalski',   role: 'Building Ops',            tenure: '18 yrs',  isSecret: true,  forcesPhase2: false },
  emp_13_kyle:    { id: 'emp_13_kyle',    hyphenId: 'emp-13-kyle',    index: 13, name: 'Kyle',   fullName: 'Kyle Briggs',     role: 'Night-Shift QA',          tenure: 'Cntr',    isSecret: true,  forcesPhase2: true  },
});

const EMPLOYEE_ALIASES = Object.freeze({
  '1': 'emp_01_devon',   devon: 'emp_01_devon',     intern: 'emp_01_devon',
  '2': 'emp_02_chloe',   chloe: 'emp_02_chloe',     ux: 'emp_02_chloe',
  '3': 'emp_03_marcus',  marcus: 'emp_03_marcus',   growth: 'emp_03_marcus',
  '4': 'emp_04_priya',   priya: 'emp_04_priya',     devops: 'emp_04_priya',
  '5': 'emp_05_toby',    toby: 'emp_05_toby',       pm: 'emp_05_toby',
  '6': 'emp_06_elena',   elena: 'emp_06_elena',     graphics: 'emp_06_elena',
  '7': 'emp_07_darius',  darius: 'emp_07_darius',   security: 'emp_07_darius',
  '8': 'emp_08_sora',    sora: 'emp_08_sora',       ml: 'emp_08_sora',
  '9': 'emp_09_gideon',  gideon: 'emp_09_gideon',   architect: 'emp_09_gideon',
  '10': 'emp_10_maren',  maren: 'emp_10_maren',     founder: 'emp_10_maren',
  '11': 'emp_11_auditor', auditor: 'emp_11_auditor', quinn: 'emp_11_auditor', quinn_hale: 'emp_11_auditor', secret_a: 'emp_11_auditor',
  '12': 'emp_12_hank',   hank: 'emp_12_hank',       ops: 'emp_12_hank',      facilities: 'emp_12_hank',     secret_b: 'emp_12_hank',
  '13': 'emp_13_kyle',   kyle: 'emp_13_kyle',       qa: 'emp_13_kyle',       boxhead: 'emp_13_kyle',        secret_c: 'emp_13_kyle',
});

/**
 * Normalizes any hyphenated or mixed-case ID into underscore canonical lowercase.
 */
export function normalizeId(input) {
  return String(input || '').trim().toLowerCase().replace(/-/g, '_');
}

/**
 * Resolves any numeric index (1..13), underscore ID ('emp_11_auditor'),
 * hyphenated ID ('emp-11-auditor'), or short alias ('quinn', 'auditor', 'hank', 'kyle')
 * into canonical underscore employee ID. Returns null if unknown.
 */
export function resolveEmployeeId(input) {
  if (input === null || input === undefined) return null;
  if (typeof input === 'number') {
    const k = String(Math.floor(input));
    return EMPLOYEE_ALIASES[k] || null;
  }
  const norm = normalizeId(input);
  if (!norm) return null;
  if (EMPLOYEE_META[norm]) return norm;
  if (EMPLOYEE_ALIASES[norm]) return EMPLOYEE_ALIASES[norm];
  const numericMatch = norm.match(/^(?:emp_)?0?(\d{1,2})$/);
  if (numericMatch && EMPLOYEE_ALIASES[numericMatch[1]]) {
    return EMPLOYEE_ALIASES[numericMatch[1]];
  }
  return null;
}

export function toHyphenEmployeeId(input) {
  const canonical = resolveEmployeeId(input);
  return canonical ? EMPLOYEE_META[canonical].hyphenId : null;
}

/**
 * Normalizes attack IDs defensively between manifest underscore IDs ('p1_oven_pull')
 * and filename-style hyphen IDs ('attack-01-oven-pull').
 */
const ATTACK_ALIASES = Object.freeze({
  attack_01_oven_pull: 'p1_oven_pull',
  attack_02_chair_cleave: 'p1_chair_cleave',
  attack_03_wafer_discus: 'p1_wafer_discus',
  attack_04_hockey_stick: 'p1_hockey_stick',
  attack_05_buy_more_barrage: 'p1_buy_more_barrage',
  attack_06_pink_slip_grab: 'p1_pink_slip_grab',
  attack_07_caster_drift: 'p1_caster_drift',
  attack_08_coolant_spill: 'p1_coolant_spill',
  attack_09_flat_org_combo: 'p1_flat_org_combo',
  attack_10_laser_sweep: 'p1_laser_sweep',
  attack_11_rack_drop: 'p1_rack_drop',
  attack_12_table_quake: 'p1_table_quake',
  attack_01_frame_gen_combo: 'p2_frame_gen_combo',
  attack_02_prism_cataclysm: 'p2_prism_cataclysm',
  attack_03_fan_maelstrom: 'p2_fan_maelstrom',
  attack_04_wafer_judgment: 'p2_wafer_judgment',
  attack_05_matrix_meteor: 'p2_matrix_meteor',
  attack_06_reorg_grab: 'p2_reorg_grab',
  attack_07_monolith_prison: 'p2_monolith_prison',
  attack_08_prism_halos: 'p2_prism_halos',
  attack_09_thermal_floor: 'p2_thermal_floor',
  attack_10_bandwidth_blink: 'p2_bandwidth_blink',
  attack_11_stock_skybeam: 'p2_stock_skybeam',
  attack_12_sovereign_supernova: 'p2_sovereign_supernova',
});

export function normalizeAttackId(input) {
  const norm = normalizeId(input);
  if (!norm) return null;
  return ATTACK_ALIASES[norm] || norm;
}

// ============================================================================
// SECRET BOSS CONTRACTS (Aligned with @10 Spec, @62, @63, @64, @73)
// ============================================================================

export const SECRET_TRIGGERS = Object.freeze({
  emp_11_auditor: Object.freeze({
    id: 'emp_11_auditor',
    code: 'SECRET_A',
    name: 'Quinn Hale — Compliance Auditor',
    minRunGuaranteed: 3,
    afterFightIndex: 3,
    behavioralThreshold: Object.freeze({ grabsLanded: 3, grabAttempts: 4 }),
    worklinkBanner: 'THIS MEETING IS NOW BEING RECORDED FOR REGULATORY COMPLIANCE',
    announcement: 'Quinn Hale (Internal Compliance Auditor) joined the call: "Unapproved physical offboarding flagged by Legal."',
    achievementId: 'audit_passed',
    snapChainAchievementId: 'unchained',
  }),
  emp_12_hank: Object.freeze({
    id: 'emp_12_hank',
    code: 'SECRET_B',
    name: 'Hank — Building Ops (18 yrs)',
    minRunGuaranteed: 6,
    afterFightIndex: 5,
    behavioralThreshold: Object.freeze({ destructionRatio: 0.55, majorFixturesDestroyed: 3, propsDestroyed: 8 }),
    worklinkBanner: 'FACILITIES LOCKDOWN — FREIGHT ELEVATOR OVERRIDE ACTIVE',
    announcement: 'Hank (Building Ops, 18 yrs) breached the service door: "Who destroyed the terrazzo floor?!"',
    achievementId: 'janitorial_dispute',
  }),
  emp_13_kyle: Object.freeze({
    id: 'emp_13_kyle',
    code: 'SECRET_C',
    name: 'Kyle — Night-Shift QA ("Box-Head Speedrunner")',
    minRunGuaranteed: 10,
    afterFightIndex: 10,
    midRunAfterFightIndex: 3,
    easterEggId: 'qa_devkit',
    worklinkBanner: 'JIRA-0001 REOPENED — KYLE (QA) SHARED SCREEN: ANY%_NO_HIT_V4.MP4',
    announcement: 'Kyle (Night-Shift QA) hijacked the WorkLink call: "Let Me Lay Him Off."',
    achievementId: 'box_head_dethroned',
  }),
});

export const MAJOR_FIXTURE_IDS = Object.freeze([
  'exec_desk',
  'gpu_oven',
  'jacket_vault',
  'boardroom_table',
  'wafer_chandelier',
]);

// ============================================================================
// 18 Q4 KPI ACHIEVEMENTS (1:1 with notes/replayability-spec.md Section 4)
// ============================================================================

export const ACHIEVEMENTS = Object.freeze([
  { id: 'first_offboarding',                 title: 'Downsized',                        desc: 'Defeat your first employee on the WorkLink call.',                             tier: 'bronze', secret: false, maxProgress: 1  },
  { id: 'overclocked_ascension',             title: 'The More You Buy...',              desc: 'Ascend into Phase 2: Mercer, Overclocked Singularity.',                        tier: 'bronze', secret: false, maxProgress: 1  },
  { id: 'only_one_here',                     title: "You're The Only One Here",         desc: 'Clear the 10-employee gauntlet and empty the WorkLink call.',                  tier: 'gold',   secret: false, maxProgress: 1  },
  { id: 'roll_catch_specialist',             title: 'Roll-Catch Specialist',            desc: 'Catch an employee with a WorkLink Conditioned Counter-Bait.',                  tier: 'silver', secret: false, maxProgress: 1  },
  { id: 'ood_distribution_shift',            title: 'OOD Distribution Shift',           desc: 'Hit Sora (#08) or a Veteran with an unseen withheld attack.',                  tier: 'silver', secret: false, maxProgress: 1  },
  { id: 'fake_heal_bluff_called',            title: 'Fake-Heal Bluff Called',           desc: "Punish a veteran's Fake-Heal Bait without falling for it.",                    tier: 'silver', secret: false, maxProgress: 1  },
  { id: 'full_keynote',                      title: 'Full Keynote Demo',                desc: 'Land 12 distinct boss attacks in a single run.',                               tier: 'silver', secret: false, maxProgress: 12 },
  { id: 'no_cheese_ceo',                     title: 'Diversified Portfolio',            desc: 'Beat Employee #06+ without repeating any attack twice in a row.',              tier: 'gold',   secret: false, maxProgress: 1  },
  { id: 'oven_fresh',                        title: 'Fresh Out of the Oven',            desc: 'Finish an employee with The Oven Pull or Kitchen Oven blast.',                 tier: 'bronze', secret: false, maxProgress: 1  },
  { id: 'take_this_offline',                 title: "Let's Take This Offline",          desc: 'Finish an employee with a Command Grab.',                                      tier: 'bronze', secret: false, maxProgress: 1  },
  { id: 'wardrobe_malfunction',              title: 'Identical Replacement',            desc: 'Smash the Jacket Vault and swap into an identical black leather jacket.',      tier: 'silver', secret: true,  maxProgress: 1  },
  { id: 'property_damage_exceeds_severance', title: 'Property Damage Exceeds Severance',desc: 'Wreck 80%+ of The Prism Penthouse in a single run.',                           tier: 'silver', secret: false, maxProgress: 80 },
  { id: 'unchained',                         title: 'Unchained',                        desc: "Snap Quinn Hale's Red-Tape Tether Chains mid-fight.",                          tier: 'silver', secret: true,  maxProgress: 1  },
  { id: 'audit_passed',                      title: 'Compliant Enough',                 desc: 'Defeat Secret Boss A: Quinn Hale (Compliance Auditor).',                       tier: 'gold',   secret: true,  maxProgress: 1  },
  { id: 'janitorial_dispute',                title: 'Outsourced Facilities',            desc: 'Defeat Secret Boss B: Hank (Building Ops, 18 yrs).',                           tier: 'gold',   secret: true,  maxProgress: 1  },
  { id: 'box_head_dethroned',                title: 'Box-Head Dethroned',               desc: 'Defeat Secret Boss C: Kyle from Night-Shift QA.',                              tier: 'gold',   secret: true,  maxProgress: 1  },
  { id: 'acting_ceo_evicted',                title: 'Acting CEO Evicted',               desc: 'Defeat the Usurper who took your chair on the previous run.',                  tier: 'silver', secret: false, maxProgress: 1  },
  { id: 'ten_quarters',                      title: 'Decade of Disruption',             desc: 'Reach Run 10 and face its unique QA Speedrunner surprise.',                    tier: 'gold',   secret: false, maxProgress: 10 },
]);

export const ACHIEVEMENT_CATALOG = ACHIEVEMENTS;
export const ACHIEVEMENT_DEFS = ACHIEVEMENTS;

const ACHIEVEMENT_ALIASES = Object.freeze({
  read_like_a_deck: 'roll_catch_specialist',
  master_manipulator: 'ood_distribution_shift',
  total_renovation: 'property_damage_exceeds_severance',
  property_damage: 'property_damage_exceeds_severance',
  wontfix: 'box_head_dethroned',
  reclaim_the_chair: 'acting_ceo_evicted',
  first_layoff: 'first_offboarding',
  phase2_ascension: 'overclocked_ascension',
  ten_quarter_streak: 'ten_quarters',
  pink_slip_offline: 'take_this_offline',
});

export function resolveAchievementId(id) {
  const norm = normalizeId(id);
  if (!norm) return null;
  if (ACHIEVEMENTS.some((a) => a.id === norm)) return norm;
  return ACHIEVEMENT_ALIASES[norm] || null;
}

export const EMPLOYEE_COACHING_TIPS = Object.freeze({
  emp_01_devon:   'Devon panic-rolls on frame 1 — hold Spinning Chair Cleave (LMB Hold) 0.4s to roll-catch his empty stamina!',
  emp_02_chloe:   'Chloe gets greedy with 4-hit punishes — absorb her chain with hyper-armor Oven Pull or delayed Hockey-Stick Slam.',
  emp_03_marcus:  'Marcus spams linear dash lunges — step-pivot with Caster Drift or catch his entry with Silicon Wafer Discus.',
  emp_04_priya:   'Priya retreats below 50% HP to sip Espresso — snipe her heal window with Keynote Laser Sweep (Q Hold)!',
  emp_05_toby:    'Toby turtles behind his Roadmap Greatshield — shatter his guard with unblockable Pink-Slip Grab (F/B)!',
  emp_06_elena:   'Elena flanks cleanly and forces Phase 2 — trap her escape lanes with Coolant Arc + Server Rack Drop.',
  emp_07_darius:  'Darius uses Honeypot grab-baits and keeps 25% stamina — vary your hold-delays to break his parry rhythm!',
  emp_08_sora:    'Sora learns fastest on WorkLink — withhold unused OOD attacks and feint (Space/LT) to punish her prediction!',
  emp_09_gideon:  'Gideon uses Fake-Heal Baits — hold your ranged snipe 0.3s to catch his roll-cancel instead of his flask flash!',
  emp_10_maren:   'Maren ALWAYS forces Phase 2 at 35% HP — save Overclock Heat and chain 4x Phantom-Frame + Prisma Halos!',
  emp_11_auditor: 'Quinn Hale tethers you with Red-Tape Chains and punishes grab spam — smash chains with Spinning Cleave or heavy slams!',
  emp_12_hank:    'Hank scrubs hazards with his Floor Buffer and reflects beams — flank with Caster Drift or command-grab his shield!',
  emp_13_kyle:    'Kyle trusts WorkLink VOD timings completely — vary hold-delays and cancel combos (Space/LT) to catch him off-script!',
});

export const BOARD_DIRECTIVE_DEFS = Object.freeze({
  allInnerVeterans: {
    id: 'allInnerVeterans',
    mutatorId: 'directive_all_inner',
    title: 'All-Inner Alt Builds',
    desc: 'Every eligible employee deploys their awakened Inner / Alt Build moveset from Fight #1.',
    unlockHint: 'Win 1 full campaign run',
  },
  thermalCrisisAlways: {
    id: 'thermalCrisisAlways',
    mutatorId: 'directive_thermal_always',
    title: 'Permanent Thermal Crisis',
    desc: 'Penthouse thermal conduits & Cryo-Thermoses stay active on every fight.',
    unlockHint: 'Win 1 full campaign run',
  },
  secretGauntletRush: {
    id: 'secretGauntletRush',
    mutatorId: 'directive_secret_gauntlet',
    title: 'Secret Boss Gauntlet',
    desc: 'Unscheduled calendar invite: Quinn Hale, Hank, Rev-1.0 Maren, and Kyle all join one run.',
    unlockHint: 'Win 1 full campaign run',
  },
});

// ============================================================================
// RUN 1–11+ ESCALATION TABLE & DETERMINISTIC buildRunPlan(runCount, save)
// ============================================================================

export const RUN_EVENT_DEFINITIONS = Object.freeze({
  1: {
    runEventId: 'first_all_hands',
    runEventTitle: 'The Original Call',
    runEventSummary: 'Core 10-employee gauntlet. Behavioral secret fights (Quinn & Hank) stay live if provoked.',
  },
  2: {
    runEventId: 'acting_ceo_vod_review',
    runEventTitle: 'All-Hands VOD Review & Acting CEO',
    runEventSummary: 'Your previous conqueror returns as Acting CEO in a spare leather jacket; employees scout your Run 1 top move (+35%) and Chloe/Marcus bring Alt Builds.',
  },
  3: {
    runEventId: 'compliance_audit',
    runEventTitle: 'Unscheduled Compliance Audit',
    runEventSummary: 'Secret Boss A — Quinn Hale (Internal Compliance Auditor) hijacks the elevator after Fight #3 with Red-Tape Tether Chains & Subpoena Hammer.',
  },
  4: {
    runEventId: 'q2_reorg_loadouts',
    runEventTitle: 'Q2 Re-Org Loadouts',
    runEventSummary: 'Reorganized mid-ladder arrival order (Elena jumps forward!) with Run-4 Alt Builds for Priya, Toby, and Elena.',
  },
  5: {
    runEventId: 'board_emergency_session',
    runEventTitle: 'Board Emergency Session',
    runEventSummary: 'Veterans Darius, Sora, and Gideon deploy Run-5 Alt Build kits with +25% faster WorkLink intel propagation.',
  },
  6: {
    runEventId: 'facilities_lockdown',
    runEventTitle: 'Facilities Lockdown',
    runEventSummary: 'Secret Boss B — Hank (Building Ops, 18 yrs) breaches the service door after Fight #5 with a Rotary Floor Buffer that scrubs hazards clean.',
  },
  7: {
    runEventId: 'thermal_throttle_crisis',
    runEventTitle: 'Thermal Throttle Crisis',
    runEventSummary: 'Emergency emerald lighting, cycling Floor Thermal Conduits (Overvolt chain-stun vs Heat vent), and Cryo-Thermos loadouts.',
  },
  8: {
    runEventId: 'founders_rev1_prototype',
    runEventTitle: "Founder's Rev-1.0 Prototype",
    runEventSummary: 'Maren (#10) awakens Rev-1.0 Dual-Die moveset; Prototype Shield Drones join mid-run while Boss Phase 2 triggers earlier at 65% HP.',
  },
  9: {
    runEventId: 'hostile_board_takeover',
    runEventTitle: 'Hostile Board Takeover',
    runEventSummary: 'Veterans study 8 quarters of tape: pre-seeded 75% familiarity on your career favorite attack — time for OOD moves and counter-baits.',
  },
  10: {
    runEventId: 'qa_ticket_0001',
    runEventTitle: 'TICKET #0001: "Let Me Lay Him Off"',
    runEventSummary: 'Secret Boss C — Kyle from Night-Shift QA (VTX-9090 Box Helmet & Dual RGB Keyboards) joins muted with a live speedrun split timer!',
  },
  11: {
    runEventId: 'new_fiscal_quarter',
    runEventTitle: 'Q5 Earnings: Director Mode',
    runEventSummary: 'Dynamic Director remix rotating unlocked twists + opt-in Board Directives for endless high-stakes runs.',
  },
});

/**
 * Pure deterministic RunPlan builder (1:1 with notes/replayability-spec.md Sec 5.2).
 * Safe to call in both browser and headless Node sims without mutating save state.
 *
 * @param {number} runCount - 1-indexed campaign run number (1..N)
 * @param {object} [save]   - Optional save snapshot (for usurperId, topSpammedMoveLastRun, careerStats, victories, boardDirectives)
 */
export function buildRunPlan(runCount, save = {}) {
  const runNumber = Math.max(1, Math.floor(Number(runCount) || 1));
  const safeSave = save && typeof save === 'object' ? save : {};
  const victories = Math.max(0, Math.floor(Number(safeSave.victories || 0)));
  const directives = safeSave.boardDirectives || {};

  const meta = RUN_EVENT_DEFINITIONS[Math.min(runNumber, 11)];

  // 1. Roster Order (10 main ladder IDs; Run 4 shuffles mid-ladder Q2 Re-Org!)
  let rosterOrder = [...BASE_ROSTER_IDS];
  if (runNumber === 4 || (runNumber >= 11 && runNumber % 3 === 1)) {
    rosterOrder = [...REORG_RUN4_ROSTER_IDS];
  }

  // 2. Acting CEO Usurper (Run 2+: whoever beat you last run, or Elena if you won cleanly!)
  let usurperId = null;
  if (runNumber >= 2) {
    usurperId = resolveEmployeeId(safeSave.lastDefeatedBy) || 'emp_06_elena';
  }

  // On Run 2 ("Hostile Takeover"), Acting CEO cuts the line into Slot #2 (right after Devon)
  // matching src/employees/roster/index.js so the grudge rematch happens immediately!
  if (runNumber === 2 && usurperId) {
    const uIdx = rosterOrder.indexOf(usurperId);
    if (uIdx > 1) {
      rosterOrder.splice(uIdx, 1);
      rosterOrder.splice(1, 0, usurperId);
    }
  }

  // 3. Alt Build Tier (0 | 2 | 4 | 5 | 8)
  let altBuildTier = 0;
  if (directives.allInnerVeterans) {
    altBuildTier = 8;
  } else if (runNumber >= 8) {
    altBuildTier = 8;
  } else if (runNumber >= 5) {
    altBuildTier = 5;
  } else if (runNumber >= 4) {
    altBuildTier = 4;
  } else if (runNumber >= 2) {
    altBuildTier = 2;
  }

  // 4. VOD Scouting / Career Counter Familiarity Seeds
  const vodFamiliaritySeeds = {};
  const topLastRun = normalizeAttackId(safeSave.topSpammedMoveLastRun);
  const careerFav = normalizeAttackId(safeSave.careerStats?.favoriteAttackId);

  if (runNumber >= 2 && topLastRun) {
    vodFamiliaritySeeds[topLastRun] = 0.35;
  } else if (runNumber === 2 && careerFav) {
    vodFamiliaritySeeds[careerFav] = 0.35;
  }

  let favoriteCounterAttackId = null;
  if (runNumber >= 9 && (careerFav || topLastRun)) {
    favoriteCounterAttackId = careerFav || topLastRun;
    vodFamiliaritySeeds[favoriteCounterAttackId] = 0.75;
  }

  // 5. Scheduled Secret Encounters (STRICT: Kyle NEVER auto-scheduled on Runs 1..9!)
  const scheduledSecrets = [];
  const pushScheduledSecret = (entry) => {
    if (!scheduledSecrets.some((s) => s.employeeId === entry.employeeId && s.mode === entry.mode)) {
      scheduledSecrets.push(entry);
    }
  };

  if (runNumber === 3) {
    pushScheduledSecret({
      employeeId: 'emp_11_auditor',
      afterFightIndex: 3,
      mode: 'full_audit',
      reason: 'run3_compliance_audit',
    });
  } else if (runNumber === 6) {
    pushScheduledSecret({
      employeeId: 'emp_12_hank',
      afterFightIndex: 5,
      mode: 'facilities_lockdown',
      reason: 'run6_facilities_lockdown',
    });
  } else if (runNumber === 10) {
    if (victories === 0) {
      pushScheduledSecret({
        employeeId: 'emp_13_kyle',
        afterFightIndex: 3,
        mode: 'smoke_test',
        reason: 'run10_guarantee',
      });
    }
    pushScheduledSecret({
      employeeId: 'emp_13_kyle',
      afterFightIndex: 10,
      mode: 'true_final',
      reason: 'run10_climax',
    });
  } else if (runNumber >= 11) {
    // Director Mode rotation + climax Kyle
    const cycle = (runNumber - 11) % 3;
    if (cycle === 0) {
      pushScheduledSecret({ employeeId: 'emp_11_auditor', afterFightIndex: 3, mode: 'hostile_audit', reason: 'director_rotation' });
    } else if (cycle === 1) {
      pushScheduledSecret({ employeeId: 'emp_12_hank', afterFightIndex: 5, mode: 'facilities_lockdown', reason: 'director_rotation' });
    }
    pushScheduledSecret({ employeeId: 'emp_13_kyle', afterFightIndex: 10, mode: 'true_final', reason: 'director_climax' });
  }

  // Board Directive: Secret Boss Gauntlet (only unlocked after victories >= 1)
  if (directives.secretGauntletRush && (victories >= 1 || runNumber >= 10)) {
    pushScheduledSecret({ employeeId: 'emp_11_auditor', afterFightIndex: 3, mode: 'full_audit', reason: 'board_directive_gauntlet' });
    pushScheduledSecret({ employeeId: 'emp_12_hank', afterFightIndex: 6, mode: 'facilities_lockdown', reason: 'board_directive_gauntlet' });
    if (runNumber >= 10 || victories >= 1) {
      pushScheduledSecret({ employeeId: 'emp_13_kyle', afterFightIndex: 10, mode: 'true_final', reason: 'board_directive_gauntlet' });
    }
  }

  // 6. Active Mutators & Overclock Threshold
  const activeMutators = [];
  const addMut = (id) => {
    if (id && !activeMutators.includes(id)) activeMutators.push(id);
  };

  if (runNumber >= 2) {
    addMut('acting_ceo_usurper');
    addMut('vod_review_seed');
  }
  if (runNumber === 3) addMut('compliance_audit');
  if (runNumber === 4) {
    addMut('reorg_shuffle');
    addMut('alt_builds_mid');
    addMut('screenshare_coaching');
  }
  if (runNumber >= 5) {
    addMut('alt_builds_mid');
    addMut('alt_builds_vet');
    addMut('screenshare_coaching');
    addMut('fast_call_intel');
  }
  if (runNumber === 6) addMut('facilities_lockdown');
  if (runNumber === 7 || directives.thermalCrisisAlways || directives.thermalBlackoutAlways || (runNumber >= 11 && runNumber % 2 === 1)) {
    addMut('thermal_crisis_vents');
    addMut('cryo_thermos');
  }
  if (runNumber >= 8) {
    addMut('maren_rev1_awakened');
  }
  if (runNumber === 8) {
    addMut('severance_shield_drone');
    addMut('early_overclock_65');
  }
  if (runNumber >= 9) {
    addMut('career_counter_loadout');
  }
  if (runNumber >= 10) {
    addMut('qa_tile_watching');
  }
  if (directives.allInnerVeterans) addMut('directive_all_inner');
  if (directives.thermalCrisisAlways || directives.thermalBlackoutAlways) addMut('directive_thermal_always');
  if (directives.secretGauntletRush) addMut('directive_secret_gauntlet');

  const overclockThresholdRatio = activeMutators.includes('early_overclock_65') ? 0.65 : 0.50;
  const worklinkIntelSpeedMult = activeMutators.includes('fast_call_intel') ? 1.25 : 1.0;

  // Build effective combined roster (inserting scheduled secrets at their exact fight indices)
  const effectiveRoster = [...rosterOrder];
  const sortedSecrets = [...scheduledSecrets].sort((a, b) => a.afterFightIndex - b.afterFightIndex);
  let offset = 0;
  for (const sec of sortedSecrets) {
    const insertIdx = Math.min(effectiveRoster.length, Math.max(0, sec.afterFightIndex + offset));
    effectiveRoster.splice(insertIdx, 0, sec.employeeId);
    offset += 1;
  }

  return {
    runNumber,
    runEventId: meta.runEventId,
    runEventTitle: meta.runEventTitle,
    runEventSummary: meta.runEventSummary,
    rosterOrder,
    effectiveRoster,
    usurperId,
    altBuildTier,
    vodFamiliaritySeeds,
    favoriteCounterAttackId,
    scheduledSecrets,
    dynamicSecretRules: {
      auditorGrabsLanded: SECRET_TRIGGERS.emp_11_auditor.behavioralThreshold.grabsLanded,
      auditorGrabAttempts: SECRET_TRIGGERS.emp_11_auditor.behavioralThreshold.grabAttempts,
      hankWreckRatio: SECRET_TRIGGERS.emp_12_hank.behavioralThreshold.destructionRatio,
      hankMajorFixtures: SECRET_TRIGGERS.emp_12_hank.behavioralThreshold.majorFixturesDestroyed,
      hankPropsDestroyed: SECRET_TRIGGERS.emp_12_hank.behavioralThreshold.propsDestroyed,
      kyleEasterEggId: SECRET_TRIGGERS.emp_13_kyle.easterEggId,
    },
    activeMutators,
    mutators: activeMutators,
    overclockThresholdRatio,
    worklinkIntelSpeedMult,
  };
}

// ============================================================================
// DEFAULT SETTINGS, PRACTICE & SAVE FACTORIES
// ============================================================================

export const DEFAULT_SETTINGS = Object.freeze({
  masterVolume: 0.85,
  masterVol: 0.85,
  musicVolume: 0.72,
  musicVol: 0.72,
  sfxVolume: 0.90,
  sfxVol: 0.90,
  voiceVolume: 0.95,
  voiceVol: 0.95,
  mouseSensitivity: 1.0,
  mouseSens: 1.0,
  invertY: false,
  shakeScale: 1.0,
  subtitles: true,
  controlPromptMode: 'auto', // 'auto' | 'kbm' | 'gamepad'
  skipSeenCinematics: false,
  alwaysFullPhase2: false,
  highQuality: true,
});

export const DEFAULT_PRACTICE = Object.freeze({
  enabled: false,
  invincibleBoss: true,
  invincible: true,
  saveDisabled: true,
  startPhase: 1,
  phase: 1,
  playPhase2Intro: false,
  opponentId: 'emp_01_devon',
  targetEmployeeId: 'emp_01_devon',
  callLearningEnabled: true,
  aiLearningEnabled: true,
  aiBehavior: 'normal', // 'normal' | 'passive' | 'aggressive' | 'veteran'
  infiniteCooldowns: false,
  unlockAllOpponents: false,
  resetCount: 0,
});

function createFreshEmployeeRecords() {
  const map = {};
  for (const id of ALL_EMPLOYEE_IDS) {
    map[id] = {
      encountered: 0,
      defeated: 0,
      defeatsTo: 0,
      bestTimeSec: null,
      forcedPhase2: 0,
      lastDefeatedRun: null,
    };
  }
  return map;
}

function createDefaultSaveData() {
  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    runCount: 0,
    nextRunNumber: 1,
    completedRuns: 0,
    victories: 0,
    defeats: 0,
    bestStreak: 0,
    bestEmployeeIndex: 0,
    lastDefeatedBy: null,
    topSpammedMoveLastRun: null,
    seenCinematics: {
      opening: false,
      phase2Full: false,
      victory: false,
      defeat: false,
    },
    unlockedSecrets: {
      emp_11_auditor: false,
      emp_12_hank: false,
      emp_13_kyle: false,
    },
    defeatedSecrets: {
      emp_11_auditor: false,
      emp_12_hank: false,
      emp_13_kyle: false,
    },
    seenRunEvents: [],
    achievements: {}, // { [achievementId]: unixTimestampMs }
    achievementProgress: {}, // { [achievementId]: number }
    careerStats: {
      attackUsage: {},
      categoryUsage: { light: 0, heavy: 0, ranged: 0, grab: 0, aoe: 0, ultimate: 0 },
      favoriteAttackId: null,
      totalGrabs: 0,
      totalCounterBaits: 0,
      totalEmployeesDefeated: 0,
      highestWreckRatio: 0,
      fastestVictorySec: null,
    },
    employeeRecords: createFreshEmployeeRecords(),
    boardDirectives: {
      allInnerVeterans: false,
      thermalCrisisAlways: false,
      thermalBlackoutAlways: false,
      secretGauntletRush: false,
    },
    runHistory: [], // Last 15 campaign runs for career progression delta & replay motivation
    lastRunSummary: null,
    settings: { ...DEFAULT_SETTINGS },
    updatedAt: null,
  };
}

function createFreshRunTelemetry(runPlan) {
  return {
    active: true,
    runNumber: runPlan.runNumber,
    runPlan,
    startedAt: Date.now(),
    elapsedSec: 0,
    roster: [...runPlan.effectiveRoster],
    currentRosterIndex: 0,
    currentEmployeeId: runPlan.effectiveRoster[0] || 'emp_01_devon',
    currentEmployeeStartTime: Date.now(),
    defeatedIds: [],
    encounteredIds: [],
    phase2Count: 0,
    damageDealt: 0,
    damageTaken: 0,
    rollCatches: 0,
    counterBaits: 0,
    healPunishes: 0,
    fakeHealPunishes: 0,
    staminaPunishes: 0,
    grabAttempts: 0,
    grabsLanded: 0,
    roomDestructionRatio: 0,
    propsDestroyedCount: 0,
    destroyedMajorFixtures: [],
    hankBufferSweeps: 0,
    attackUses: {},
    attackHits: {},
    uniqueAttacksHit: [],
    fightLastAttackId: null,
    fightRepeatStreak: 0,
    fightMaxRepeatStreak: 0,
    secretsTriggeredThisRun: [],
    newAchievementsThisRun: [],
    usurperId: runPlan.usurperId,
    usurperDefeatedThisRun: false,
    defeatedById: null,
    outcome: null,
  };
}

// ============================================================================
// SAFE STORAGE ADAPTER (Browser localStorage + Headless Node Memory Fallback)
// ============================================================================

class SafeStorage {
  constructor(customStorage = null) {
    this._memory = new Map();
    this._backend = null;

    if (customStorage && typeof customStorage.getItem === 'function') {
      this._backend = customStorage;
      return;
    }

    try {
      if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
        const probe = '__overclocked_storage_probe__';
        globalThis.localStorage.setItem(probe, '1');
        globalThis.localStorage.removeItem(probe);
        this._backend = globalThis.localStorage;
      }
    } catch {
      this._backend = null;
    }
  }

  getItem(key) {
    if (this._backend) {
      try {
        return this._backend.getItem(key);
      } catch {
        // Fall back to in-memory map
      }
    }
    return this._memory.has(key) ? this._memory.get(key) : null;
  }

  setItem(key, value) {
    this._memory.set(key, String(value));
    if (this._backend) {
      try {
        this._backend.setItem(key, String(value));
      } catch {
        // Quota or private mode
      }
    }
  }

  removeItem(key) {
    this._memory.delete(key);
    if (this._backend) {
      try {
        this._backend.removeItem(key);
      } catch {
        // Ignore
      }
    }
  }

  isPersistent() {
    return this._backend !== null;
  }
}

// ============================================================================
// URL QUERY PARSER (Aligned with notes/ARCHITECTURE.md & replayability-spec.md)
// ============================================================================

export function parseUrlOverrides(searchInput) {
  let rawSearch = searchInput;
  if (rawSearch === undefined) {
    try {
      rawSearch = typeof globalThis !== 'undefined' && globalThis.window && globalThis.window.location
        ? globalThis.window.location.search
        : '';
    } catch {
      rawSearch = '';
    }
  }

  const out = {
    skipIntro: false,
    practice: false,
    phase: null,
    employeeId: null,
    secretId: null,
    runNumber: null,
    seed: null,
    cinematic: null,
    unlockAll: false,
    muted: false,
  };

  if (!rawSearch || typeof rawSearch !== 'string') return out;

  let params;
  try {
    params = new URLSearchParams(rawSearch.startsWith('?') ? rawSearch.slice(1) : rawSearch);
  } catch {
    return out;
  }

  const isTrue = (v) => v === '1' || v === 'true' || v === 'yes';

  if (params.has('skipIntro')) out.skipIntro = isTrue(params.get('skipIntro'));
  if (params.has('unlockAll')) out.unlockAll = isTrue(params.get('unlockAll'));
  if (params.has('muted')) out.muted = isTrue(params.get('muted'));

  if (params.has('practice')) {
    const p = String(params.get('practice') || '').toLowerCase();
    if (isTrue(p) || p === 'p1' || p === 'p2' || p === 'phase1' || p === 'phase2') {
      out.practice = true;
      if (p === 'p2' || p === 'phase2') out.phase = 2;
      else if (p === 'p1' || p === 'phase1') out.phase = 1;
    }
  }

  if (params.has('phase')) {
    const ph = Number(params.get('phase'));
    if (ph === 1 || ph === 2) out.phase = ph;
  }

  if (params.has('emp')) {
    out.employeeId = resolveEmployeeId(params.get('emp'));
  }

  if (params.has('secret')) {
    const sec = resolveEmployeeId(params.get('secret'));
    if (sec && SECRET_ROSTER_IDS.includes(sec)) {
      out.secretId = sec;
    }
  }

  if (params.has('run')) {
    const rn = Math.floor(Number(params.get('run')));
    if (Number.isFinite(rn) && rn >= 1 && rn <= 999) {
      out.runNumber = rn;
    }
  }

  if (params.has('seed')) {
    const sd = Math.floor(Number(params.get('seed')));
    if (Number.isFinite(sd)) out.seed = sd;
  }

  if (params.has('cinematic')) {
    const c = String(params.get('cinematic') || '').trim().toLowerCase();
    if (c) out.cinematic = c;
  }

  return out;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function cloneSafe(obj) {
  if (obj === null || obj === undefined) return obj;
  try {
    return JSON.parse(JSON.stringify(obj));
  } catch {
    return obj;
  }
}

function pickTopEntry(countsObj) {
  let topKey = null;
  let topVal = 0;
  for (const [k, v] of Object.entries(countsObj || {})) {
    if (v > topVal) {
      topVal = v;
      topKey = k;
    }
  }
  return { id: topKey, count: topVal };
}

function normalizeCinematicKey(sceneId) {
  const raw = String(sceneId || '').trim();
  if (!raw) return '';
  if (raw === 'phase2_full' || raw === 'phase2' || raw === 'phase2Full') return 'phase2Full';
  return raw;
}

// ============================================================================
// PROGRESSION MANAGER
// ============================================================================

export class ProgressionManager {
  /**
   * @param {object} [options]
   * @param {Storage} [options.storage] Custom storage backend (or null for auto/memory)
   * @param {string} [options.storageKey] Override localStorage key
   * @param {string} [options.urlSearch] Override URL query string for tests
   * @param {boolean} [options.autoApplyUrl] Apply URL overrides on init (default true)
   */
  constructor(options = {}) {
    this.storageKey = options.storageKey || SAVE_STORAGE_KEY;
    this._storage = new SafeStorage(options.storage || null);
    this._subscribers = new Set();
    this._listeners = new Map();
    this._eventBus = null;
    this._eventBusUnsubs = [];

    this._save = this._loadSave();
    this._practice = { ...DEFAULT_PRACTICE };
    this._currentRun = null;
    this._runCountPreview = null;
    this._forcedSecretOverride = null;
    this._urlOverrides = parseUrlOverrides(options.urlSearch);

    if (options.autoApplyUrl !== false) {
      this._applyUrlOverrides(this._urlOverrides);
    }
  }

  // --------------------------------------------------------------------------
  // PERSISTENCE & SCHEMA NORMALIZATION
  // --------------------------------------------------------------------------

  _loadSave() {
    const fresh = createDefaultSaveData();
    const raw = this._storage.getItem(this.storageKey);
    if (!raw) return fresh;

    try {
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return fresh;

      const merged = {
        ...fresh,
        ...parsed,
        schemaVersion: SAVE_SCHEMA_VERSION,
        runCount: Math.max(0, Math.floor(Number(parsed.runCount) || 0)),
        nextRunNumber: Math.max(1, Math.floor(Number(parsed.nextRunNumber ?? ((Number(parsed.completedRuns) || 0) >= (Number(parsed.runCount) || 0) ? (Number(parsed.runCount) || 0) + 1 : Math.max(1, Number(parsed.runCount) || 1))))),
        completedRuns: Math.max(0, Math.floor(Number(parsed.completedRuns) || 0)),
        victories: Math.max(0, Math.floor(Number(parsed.victories) || 0)),
        defeats: Math.max(0, Math.floor(Number(parsed.defeats) || 0)),
        bestStreak: Math.max(0, Math.floor(Number(parsed.bestStreak) || 0)),
        bestEmployeeIndex: Math.max(0, Math.floor(Number(parsed.bestEmployeeIndex) || 0)),
        lastDefeatedBy: resolveEmployeeId(parsed.lastDefeatedBy),
        topSpammedMoveLastRun: normalizeAttackId(parsed.topSpammedMoveLastRun),
        seenCinematics: { ...fresh.seenCinematics, ...(parsed.seenCinematics || {}) },
        seenRunEvents: Array.isArray(parsed.seenRunEvents) ? [...new Set(parsed.seenRunEvents)] : [],
        runHistory: Array.isArray(parsed.runHistory) ? parsed.runHistory.slice(-15) : [],
        achievements: {},
        achievementProgress: { ...(parsed.achievementProgress || {}) },
        boardDirectives: { ...fresh.boardDirectives, ...(parsed.boardDirectives || {}) },
        settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
      };

      // Sync masterVolume <-> masterVol
      const vol = clamp(Number(merged.settings.masterVolume ?? merged.settings.masterVol ?? 0.85), 0, 1);
      merged.settings.masterVolume = vol;
      merged.settings.masterVol = vol;

      // Normalize unlockedSecrets & defeatedSecrets (accept object map OR legacy array!)
      merged.unlockedSecrets = { ...fresh.unlockedSecrets };
      if (Array.isArray(parsed.unlockedSecrets)) {
        for (const rawId of parsed.unlockedSecrets) {
          const cid = resolveEmployeeId(rawId);
          if (cid && cid in merged.unlockedSecrets) merged.unlockedSecrets[cid] = true;
        }
      } else if (parsed.unlockedSecrets && typeof parsed.unlockedSecrets === 'object') {
        for (const [k, v] of Object.entries(parsed.unlockedSecrets)) {
          const cid = resolveEmployeeId(k);
          if (cid && cid in merged.unlockedSecrets && v) merged.unlockedSecrets[cid] = true;
        }
      }

      merged.defeatedSecrets = { ...fresh.defeatedSecrets };
      if (Array.isArray(parsed.defeatedSecrets)) {
        for (const rawId of parsed.defeatedSecrets) {
          const cid = resolveEmployeeId(rawId);
          if (cid && cid in merged.defeatedSecrets) merged.defeatedSecrets[cid] = true;
        }
      } else if (parsed.defeatedSecrets && typeof parsed.defeatedSecrets === 'object') {
        for (const [k, v] of Object.entries(parsed.defeatedSecrets)) {
          const cid = resolveEmployeeId(k);
          if (cid && cid in merged.defeatedSecrets && v) merged.defeatedSecrets[cid] = true;
        }
      }

      // Normalize achievements map ({ [id]: timestampMs })
      if (parsed.achievements && typeof parsed.achievements === 'object') {
        for (const [rawId, val] of Object.entries(parsed.achievements)) {
          const cid = resolveAchievementId(rawId);
          if (!cid) continue;
          if (typeof val === 'number' && val > 0) {
            merged.achievements[cid] = val;
          } else if (val && typeof val === 'object' && val.unlocked) {
            merged.achievements[cid] = Number(val.unlockedAt) || Date.now();
          } else if (val === true) {
            merged.achievements[cid] = Date.now();
          }
        }
      }

      // Normalize careerStats
      const cs = parsed.careerStats || {};
      const normUsage = {};
      for (const [atkId, cnt] of Object.entries(cs.attackUsage || {})) {
        const nid = normalizeAttackId(atkId);
        if (nid) normUsage[nid] = (normUsage[nid] || 0) + Math.max(0, Number(cnt) || 0);
      }
      merged.careerStats = {
        ...fresh.careerStats,
        ...cs,
        attackUsage: normUsage,
        categoryUsage: { ...fresh.careerStats.categoryUsage, ...(cs.categoryUsage || {}) },
        favoriteAttackId: normalizeAttackId(cs.favoriteAttackId),
      };

      // Normalize employeeRecords
      merged.employeeRecords = createFreshEmployeeRecords();
      if (parsed.employeeRecords && typeof parsed.employeeRecords === 'object') {
        for (const [rawId, rec] of Object.entries(parsed.employeeRecords)) {
          const cid = resolveEmployeeId(rawId);
          if (cid && merged.employeeRecords[cid] && rec && typeof rec === 'object') {
            merged.employeeRecords[cid] = { ...merged.employeeRecords[cid], ...rec };
          }
        }
      }

      return merged;
    } catch {
      return fresh;
    }
  }

  _persist() {
    this._save.updatedAt = Date.now();
    try {
      this._storage.setItem(this.storageKey, JSON.stringify(this._save));
    } catch {
      // Safe no-op in restricted/private environments
    }
  }

  _applyUrlOverrides(ov) {
    if (!ov) return;
    if (ov.runNumber !== null) {
      this._runCountPreview = ov.runNumber;
    }
    if (ov.secretId) {
      this._forcedSecretOverride = ov.secretId;
      this.unlockSecret(ov.secretId, { persist: false, silent: true });
    }
    if (ov.unlockAll) {
      this._practice.unlockAllOpponents = true;
    }
    if (ov.practice) {
      const target = ov.employeeId || ov.secretId || this._practice.opponentId;
      const phase = ov.phase === 2 ? 2 : 1;
      this._practice = {
        ...this._practice,
        enabled: true,
        invincibleBoss: true,
        invincible: true,
        saveDisabled: true,
        startPhase: phase,
        phase,
        opponentId: target,
        targetEmployeeId: target,
      };
    } else if (ov.employeeId) {
      this._practice.opponentId = ov.employeeId;
      this._practice.targetEmployeeId = ov.employeeId;
    }
    if (ov.muted) {
      this._save.settings.masterVolume = 0;
      this._save.settings.masterVol = 0;
    }
  }

  getUrlOverrides() {
    return { ...this._urlOverrides };
  }

  // --------------------------------------------------------------------------
  // SUBSCRIPTIONS & EVENT BUS BRIDGE
  // --------------------------------------------------------------------------

  subscribe(fn) {
    if (typeof fn !== 'function') return () => {};
    this._subscribers.add(fn);
    return () => this._subscribers.delete(fn);
  }

  on(eventName, fn) {
    if (typeof fn !== 'function') return () => {};
    if (!this._listeners.has(eventName)) this._listeners.set(eventName, new Set());
    this._listeners.get(eventName).add(fn);
    return () => {
      const set = this._listeners.get(eventName);
      if (set) set.delete(fn);
    };
  }

  _notify() {
    const snap = this.getState();
    for (const fn of this._subscribers) {
      try {
        fn(snap);
      } catch {
        // Isolate subscriber errors
      }
    }
  }

  _emit(eventName, payload) {
    const set = this._listeners.get(eventName);
    if (set) {
      for (const fn of set) {
        try {
          fn(payload);
        } catch {
          // Isolate listener errors
        }
      }
    }
    if (this._eventBus && typeof this._eventBus.emit === 'function') {
      try {
        // Emit canonical EVENTS from src/contracts/events.js
        if (eventName === 'achievement:unlocked') {
          this._eventBus.emit('meta:achievement', payload);
        } else if (eventName === 'secret:triggered') {
          this._eventBus.emit('meta:secret', payload);
          this._eventBus.emit('worklink:chat', {
            speakerId: payload.employeeId,
            speakerName: payload.name,
            role: EMPLOYEE_META[payload.employeeId]?.role || 'Uninvited Guest',
            text: payload.announcement,
            tag: 'SECRET_JOIN',
          });
        }
        this._eventBus.emit(`progression:${eventName}`, payload);
      } catch {
        // Isolate bus errors
      }
    }
  }

  attachEventBus(eventBus) {
    this.detachEventBus();
    if (!eventBus || typeof eventBus.on !== 'function') return;
    this._eventBus = eventBus;

    const bind = (evt, fn) => {
      const off = eventBus.on(evt, fn);
      if (typeof off === 'function') this._eventBusUnsubs.push(off);
    };

    // Canonical src/contracts/events.js bindings
    bind('boss:attack:windup', (p) => this.recordCombatEvent('attack:used', p));
    bind('boss:grab:connect', (p) => this.recordCombatEvent('boss:grab:connect', p));
    bind('boss:grab:slam', (p) => this.recordCombatEvent('boss:grab:slam', p));
    bind('boss:phase2:start', (p) => this.recordCombatEvent('boss:phase2', p));
    bind('boss:hit', (p) => this.recordCombatEvent('boss:damaged', p));
    bind('boss:dead', (p) => this.recordCombatEvent('boss:defeated', p));
    bind('wave:started', (p) => this.recordCombatEvent('employee:encountered', { employeeId: p?.employee?.id || p?.employeeId }));
    bind('emp:hit', (p) => this.recordCombatEvent('attack:hit', p));
    bind('emp:dead', (p) => this.recordCombatEvent('employee:defeated', p));
    bind('emp:heal:interrupted', (p) => this.recordCombatEvent('emp:heal:interrupted', p));
    bind('emp:tether_break', (p) => this.recordCombatEvent('emp:tether_break', p));
    bind('arena:prop:destroyed', (p) => this.recordCombatEvent('arena:prop:destroyed', p));
    bind('arena:destruction', (p) => this.recordCombatEvent('arena:destruction', p));
    bind('arena:interactive', (p) => this.recordCombatEvent('arena:easter_egg_triggered', p));
    bind('arena:easter_egg_triggered', (p) => this.recordCombatEvent('arena:easter_egg_triggered', p));
    bind('combat:counter_bait', (p) => this.recordCombatEvent('combat:counter_bait', p));
    bind('worklink_feinted', (p) => this.recordCombatEvent('combat:counter_bait', p));
    bind('combat:ood_hit', (p) => this.recordCombatEvent('combat:ood_hit', p));
    bind('combat:fake_heal_punished', (p) => this.recordCombatEvent('combat:fake_heal_punished', p));
    bind('hazard:clear', (p) => this.recordCombatEvent('hazard:clear', p));
    bind('hank:buffer-sweep', (p) => this.recordCombatEvent('hazard:clear', p));
    bind('run:usurper_defeated', (p) => this.recordCombatEvent('run:usurper_defeated', p));
    bind('cinematic:end', (p) => {
      if (p && p.sceneId) this.markCinematicSeen(p.sceneId);
    });
    bind('run:started', (p) => {
      if (!p) return;
      if (p.practice) {
        this._practice.enabled = true;
        this._practice.invincibleBoss = true;
        this._practice.invincible = true;
        this._practice.saveDisabled = true;
        if (p.startPhase === 1 || p.startPhase === 2) {
          this._practice.startPhase = p.startPhase;
          this._practice.phase = p.startPhase;
        }
        const firstEmp = resolveEmployeeId(p.practiceEmployeeId || p.opponentId || p.rosterIds?.[0]);
        if (firstEmp) {
          this._practice.opponentId = firstEmp;
          this._practice.targetEmployeeId = firstEmp;
        }
        this._notify();
      } else {
        this._practice.enabled = false;
      }
    });
    bind('run:ended', (p) => {
      if (!p || this._practice.enabled) return;
      if (this._currentRun && this._currentRun.active) {
        const outcome = p.victory ? 'victory' : 'defeat';
        this.finishRun(outcome, {
          defeatedById: p.defeatedBy || p.killerId,
          elapsedSec: p.elapsedSec,
        });
      }
    });
    bind('run:victory', (p) => this.finishRun('victory', p || {}));

    // Legacy / convenience aliases
    bind('attack:used', (p) => this.recordCombatEvent('attack:used', p));
    bind('attack:hit', (p) => this.recordCombatEvent('attack:hit', p));
    bind('employee:encountered', (p) => this.recordCombatEvent('employee:encountered', p));
    bind('employee:defeated', (p) => this.recordCombatEvent('employee:defeated', p));
  }

  detachEventBus() {
    for (const off of this._eventBusUnsubs) {
      try {
        off();
      } catch {
        // Ignore
      }
    }
    this._eventBusUnsubs = [];
    this._eventBus = null;
  }

  // --------------------------------------------------------------------------
  // RUN PLAN, MUTATORS & BOARD DIRECTIVES
  // --------------------------------------------------------------------------

  get state() {
    return this.getState();
  }

  getLastDefeatedBy() {
    return this._save.lastDefeatedBy || null;
  }

  getRunNumber() {
    return this.getEffectiveRunNumber();
  }

  getRunCount() {
    return this._save.runCount;
  }

  getEffectiveRunNumber() {
    if (this._currentRun && this._currentRun.active) {
      return this._currentRun.runNumber;
    }
    if (this._runCountPreview !== null) {
      return this._runCountPreview;
    }
    return Math.max(1, this._save.nextRunNumber || (this._save.runCount + 1));
  }

  /**
   * Builds a deterministic RunPlan for any runCount (1..N) using current or provided save.
   */
  buildRunPlan(runCount, saveOverride = null) {
    const num = runCount !== undefined && runCount !== null
      ? Math.max(1, Math.floor(Number(runCount) || 1))
      : this.getEffectiveRunNumber();
    const saveRef = saveOverride || this._save;
    const plan = buildRunPlan(num, saveRef);

    // Apply URL ?secret=... override if active and no custom saveOverride passed
    if (!saveOverride && this._forcedSecretOverride) {
      const secId = this._forcedSecretOverride;
      if (!plan.scheduledSecrets.some((s) => s.employeeId === secId)) {
        plan.scheduledSecrets.unshift({
          employeeId: secId,
          afterFightIndex: 0,
          mode: 'url_override',
          reason: 'url_param_secret',
        });
        if (!plan.effectiveRoster.includes(secId)) {
          plan.effectiveRoster.unshift(secId);
        }
      }
    }

    return plan;
  }

  getRunPlan(runCount, saveOverride = null) {
    return this.buildRunPlan(runCount, saveOverride);
  }

  /**
   * Backwards-compatible summary view of a run's escalation metadata.
   */
  getEscalationForRun(runCount) {
    const plan = this.buildRunPlan(runCount);
    const altEmps = [];
    if (plan.altBuildTier >= 2) altEmps.push('emp_02_chloe', 'emp_03_marcus');
    if (plan.altBuildTier >= 4) altEmps.push('emp_04_priya', 'emp_05_toby', 'emp_06_elena');
    if (plan.altBuildTier >= 5) altEmps.push('emp_07_darius', 'emp_08_sora', 'emp_09_gideon');
    if (plan.altBuildTier >= 8) altEmps.push('emp_10_maren');
    return {
      run: plan.runNumber,
      id: plan.runEventId,
      title: plan.runEventTitle,
      subtitle: plan.runEventSummary,
      guaranteedSecret: plan.scheduledSecrets[0]?.employeeId || null,
      altBuildEmployees: altEmps,
      activeMutators: [...plan.activeMutators],
      overclockThresholdRatio: plan.overclockThresholdRatio,
    };
  }

  /**
   * Backwards-compatible roster builder (returns effective canonical roster for runCount).
   */
  buildRunRoster(runCount) {
    return [...this.buildRunPlan(runCount).effectiveRoster];
  }

  getActiveMutators(runCount) {
    return this.buildRunPlan(runCount).activeMutators;
  }

  getActiveMutatorDetails(runCount) {
    const plan = this.buildRunPlan(runCount);
    const labels = {
      acting_ceo_usurper: ['Acting CEO Usurper', 'Your previous conqueror returns wearing your spare leather jacket with +1 flask & gold aura.'],
      vod_review_seed: ['All-Hands VOD Review', 'Employees studied your previous run: +35% opening familiarity on your top spammed move.'],
      compliance_audit: ['Compliance Audit', 'Quinn Hale (Internal Compliance Auditor) joins the gauntlet mid-call.'],
      reorg_shuffle: ['Q2 Re-Org Shuffle', 'Mid-tier employees arrive in reorganized order (Elena jumps ahead!).'],
      alt_builds_mid: ['Q2 Re-Org Loadouts', 'Priya, Toby, and Elena deploy upgraded Alt Build kits.'],
      alt_builds_vet: ['Board Emergency Kits', 'Darius, Sora, and Gideon deploy Veteran Alt Build kits.'],
      fast_call_intel: ['Rapid WorkLink Intel', '+25% faster WorkLink call-learning propagation across waiting tiles.'],
      facilities_lockdown: ['Facilities Lockdown', 'Hank (Building Ops) breaches the penthouse with a hazard-scrubbing Rotary Floor Buffer.'],
      thermal_crisis_vents: ['Thermal Crisis Vents', 'Floor thermal conduits cycle every 12s: Overvolt chain-stun vs Heat venting.'],
      cryo_thermos: ['Cryo-Thermos Loadout', 'Employees sip Cryo-Thermoses for a brief defensive chill aura.'],
      severance_shield_drone: ['Prototype Shield Drones', 'Fights #4 & #7 spawn with orbiting 1-hit Severance Shield Drones.'],
      early_overclock_65: ['Early Overclock (65% HP)', 'Phase 2 triggers earlier at 65% Boss HP for high-voltage Seraph clashes.'],
      maren_rev1_awakened: ['Maren Rev-1.0 Awakened', 'Co-Founder Maren deploys her Rev-1.0 Dual-Die Awakened moveset.'],
      career_counter_loadout: ['Hostile Board Counter', 'Veterans pre-seed 75% familiarity on your career favorite attack.'],
      qa_tile_watching: ['QA Split Timer Live', 'Kyle (Night-Shift QA) monitors the call with a live speedrun split timer.'],
      directive_all_inner: ['Directive: All-Inner', 'All eligible employees use their Inner / Alt Build movesets.'],
      directive_thermal_always: ['Directive: Thermal Always', 'Thermal Crisis conduits remain live throughout the entire run.'],
      directive_secret_gauntlet: ['Directive: Secret Gauntlet', 'Quinn Hale, Hank, and Kyle all join this single run.'],
    };
    return plan.activeMutators.map((id) => ({
      id,
      name: labels[id]?.[0] || id,
      desc: labels[id]?.[1] || plan.runEventSummary,
    }));
  }

  canUseBoardDirectives() {
    return this._save.victories >= 1 || this._urlOverrides.unlockAll || this._save.runCount >= 10;
  }

  setBoardDirectives(patch = {}) {
    const next = { ...this._save.boardDirectives };
    for (const key of Object.keys(BOARD_DIRECTIVE_DEFS)) {
      if (patch[key] !== undefined) next[key] = Boolean(patch[key]);
    }
    if (patch.thermalBlackoutAlways !== undefined) {
      const val = Boolean(patch.thermalBlackoutAlways);
      next.thermalBlackoutAlways = val;
      next.thermalCrisisAlways = val;
    } else if (patch.thermalCrisisAlways !== undefined) {
      next.thermalBlackoutAlways = Boolean(patch.thermalCrisisAlways);
    }
    this._save.boardDirectives = next;
    this._persist();
    this._emit('directives:changed', { ...next });
    this._notify();
    return { ...next };
  }

  /**
   * Single-key toggle helper matching src/ui/menus.js (@79).
   */
  setBoardDirective(key, value) {
    if (!key) return { ...this._save.boardDirectives };
    return this.setBoardDirectives({ [key]: Boolean(value) });
  }

  /**
   * Per-employee runtime modifiers for AI Brain / Roster (@51 / @52–@64).
   */
  getEmployeeRunModifiers(employeeId, runCount) {
    const cid = resolveEmployeeId(employeeId) || normalizeId(employeeId);
    const plan = this._currentRun && this._currentRun.active && runCount === undefined
      ? this._currentRun.runPlan
      : this.buildRunPlan(runCount);

    const isPractice = this._practice.enabled;
    const isUsurper = Boolean(!isPractice && plan.usurperId && plan.usurperId === cid);
    const idx = EMPLOYEE_META[cid]?.index || 0;

    let useAltBuild = false;
    if (plan.altBuildTier >= 2 && (idx === 2 || idx === 3)) useAltBuild = true;
    if (plan.altBuildTier >= 4 && idx >= 4 && idx <= 6) useAltBuild = true;
    if (plan.altBuildTier >= 5 && idx >= 7 && idx <= 9) useAltBuild = true;
    if (plan.altBuildTier >= 8 && idx === 10) useAltBuild = true;

    return {
      employeeId: cid,
      runNumber: plan.runNumber,
      runEventId: plan.runEventId,
      altBuildTier: useAltBuild ? plan.altBuildTier : 0,
      useAltBuild,
      isUsurper,
      isActingCeo: isUsurper,
      usurperBonus: isUsurper
        ? {
            titlePrefix: 'Acting CEO',
            extraFlasks: 1,
            aggressionBonus: 0.12,
            auraColor: '#ffd700',
            wearingSpareJacket: true,
          }
        : null,
      vodFamiliaritySeeds: { ...plan.vodFamiliaritySeeds },
      worklinkSeedFamiliarity: { ...plan.vodFamiliaritySeeds },
      favoriteCounterAttackId: plan.favoriteCounterAttackId,
      worklinkIntelSpeedMult: plan.worklinkIntelSpeedMult,
      cryoThermos: plan.activeMutators.includes('cryo_thermos'),
      thermalCrisisVents: plan.activeMutators.includes('thermal_crisis_vents'),
      severanceShieldDrone: plan.activeMutators.includes('severance_shield_drone') && (idx === 4 || idx === 7),
      overclockThresholdRatio: plan.overclockThresholdRatio,
    };
  }

  // --------------------------------------------------------------------------
  // CAMPAIGN RUN LIFECYCLE
  // --------------------------------------------------------------------------

  /**
   * Starts a real Campaign run. Exits practice mode, increments save.runCount
   * (unless previewed via runNumberOverride), builds the deterministic RunPlan,
   * and returns the RunPlan + run metadata.
   */
  startRun(options = {}) {
    if (options.practice || String(options.mode || '').toUpperCase() === 'PRACTICE') {
      const nested = options.practice && typeof options.practice === 'object' ? options.practice : {};
      return this.startPractice({ ...options, ...nested });
    }
    this._practice.enabled = false;

    const rawOverride = options.runNumberOverride ?? options.runCountOverride;
    let nextRunNum;
    if (rawOverride !== undefined && rawOverride !== null) {
      nextRunNum = Math.max(1, Math.floor(Number(rawOverride)));
      if (options.runCountOverride !== undefined && options.runCountOverride !== null) {
        this._save.runCount = Math.max(this._save.runCount, nextRunNum);
        this._save.nextRunNumber = nextRunNum;
      }
    } else if (options.runNumber !== undefined && options.runNumber !== null) {
      nextRunNum = Math.max(1, Math.floor(Number(options.runNumber)));
      this._save.runCount = Math.max(this._save.runCount, nextRunNum);
      this._save.nextRunNumber = nextRunNum;
    } else if (this._runCountPreview !== null) {
      nextRunNum = this._runCountPreview;
    } else {
      nextRunNum = Math.max(1, this._save.nextRunNumber || (this._save.runCount + 1));
      this._save.runCount = nextRunNum;
      this._save.nextRunNumber = nextRunNum;
    }

    const plan = this.buildRunPlan(nextRunNum);

    const reqSecret = options.forcedSecret ?? options.forceSecret;
    if (reqSecret) {
      const secId = resolveEmployeeId(reqSecret);
      if (secId && SECRET_ROSTER_IDS.includes(secId) && !plan.effectiveRoster.includes(secId)) {
        plan.effectiveRoster.unshift(secId);
      }
    }

    this._currentRun = createFreshRunTelemetry(plan);

    if (options.startEmployeeId) {
      const resolved = resolveEmployeeId(options.startEmployeeId);
      if (resolved) {
        let idx = this._currentRun.roster.indexOf(resolved);
        if (idx < 0) {
          this._currentRun.roster.unshift(resolved);
          idx = 0;
        }
        this._currentRun.currentRosterIndex = idx;
        this._currentRun.currentEmployeeId = resolved;
      }
    }

    if (!this._save.seenRunEvents.includes(plan.runEventId)) {
      this._save.seenRunEvents.push(plan.runEventId);
    }

    // Track Decade of Disruption achievement (Run 10!)
    this._advanceAchievement('ten_quarters', nextRunNum, { setAbsolute: true });

    this._persist();
    this._emit('run:started', {
      runNumber: nextRunNum,
      runPlan: cloneSafe(plan),
      roster: [...this._currentRun.roster],
    });
    this._notify();
    return cloneSafe(plan);
  }

  /**
   * Completes the active Campaign run ('victory' | 'defeat' | 'abandoned').
   * Accepts BOTH:
   *   - finishRun('victory' | 'defeat', extra)
   *   - finishRun({ victory: boolean, defeatedBy, runNumber, elapsedSec, stats }) (src/sim/game-engine.js)
   * Strictly ignored in Practice Mode so save state is NEVER polluted.
   */
  finishRun(outcomeOrPayload, extra = {}) {
    if (this._practice.enabled) return null;
    const run = this._currentRun;
    if (!run || !run.active) return null;

    let outcome = outcomeOrPayload;
    let opts = extra && typeof extra === 'object' ? { ...extra } : {};
    if (outcomeOrPayload && typeof outcomeOrPayload === 'object') {
      opts = { ...outcomeOrPayload, ...opts };
      outcome = outcomeOrPayload.outcome || (outcomeOrPayload.victory ? 'victory' : 'defeat');
    }

    run.active = false;
    run.outcome = outcome;
    run.elapsedSec = opts.elapsedSec !== undefined
      ? Math.max(0, Number(opts.elapsedSec))
      : Math.max(0, (Date.now() - run.startedAt) / 1000);

    const rawKiller = opts.defeatedById || opts.defeatedBy || opts.killerId;
    if (rawKiller) {
      run.defeatedById = resolveEmployeeId(rawKiller) || run.currentEmployeeId;
    }

    if (outcome === 'victory' || outcome === 'defeat') {
      this._save.completedRuns += 1;
    }

    if (outcome === 'victory') {
      this._save.victories += 1;
      this._save.lastDefeatedBy = null;
      if (
        this._save.careerStats.fastestVictorySec === null ||
        run.elapsedSec < this._save.careerStats.fastestVictorySec
      ) {
        this._save.careerStats.fastestVictorySec = Math.round(run.elapsedSec * 10) / 10;
      }
      this._unlockAchievement('only_one_here');
    } else if (outcome === 'defeat') {
      this._save.defeats += 1;
      const killer = run.defeatedById || run.currentEmployeeId;
      if (killer) {
        this._save.lastDefeatedBy = killer;
        if (this._save.employeeRecords[killer]) {
          this._save.employeeRecords[killer].defeatsTo += 1;
        }
      }
    }

    if (run.defeatedIds.length > this._save.bestStreak) {
      this._save.bestStreak = run.defeatedIds.length;
    }

    // Archive top spammed move for Run 2+ VOD Review & recompute career favoriteAttackId (>= 5 casts)
    const topThisRun = pickTopEntry(run.attackUses);
    if (topThisRun.id) {
      this._save.topSpammedMoveLastRun = topThisRun.id;
    }
    const topCareer = pickTopEntry(this._save.careerStats.attackUsage);
    if (topCareer.id && topCareer.count >= 5) {
      this._save.careerStats.favoriteAttackId = topCareer.id;
    }

    if (run.roomDestructionRatio > this._save.careerStats.highestWreckRatio) {
      this._save.careerStats.highestWreckRatio = Math.round(run.roomDestructionRatio * 1000) / 1000;
    }

    // Advance nextRunNumber for next campaign run after real win/defeat
    if (outcome === 'victory' || outcome === 'defeat') {
      if (this._runCountPreview !== null) {
        this._runCountPreview += 1;
      } else {
        this._save.nextRunNumber = run.runNumber + 1;
      }
    }

    const summary = {
      outcome,
      runNumber: run.runNumber,
      runEventId: run.runPlan.runEventId,
      runEventTitle: run.runPlan.runEventTitle,
      defeatedCount: run.defeatedIds.length,
      totalRoster: run.roster.length,
      elapsedSec: Math.round(run.elapsedSec * 10) / 10,
      phase2Count: run.phase2Count,
      damageDealt: Math.round(run.damageDealt),
      damageTaken: Math.round(run.damageTaken),
      rollCatches: run.rollCatches,
      counterBaits: run.counterBaits,
      healPunishes: run.healPunishes,
      staminaPunishes: run.staminaPunishes,
      grabsLanded: run.grabsLanded,
      roomDestructionPct: Math.round(run.roomDestructionRatio * 100),
      topAttackId: topThisRun.id,
      topAttackCount: topThisRun.count,
      uniqueAttacksHit: run.uniqueAttacksHit.length,
      defeatedById: run.defeatedById,
      secretsTriggered: [...run.secretsTriggeredThisRun],
      activeMutatorIds: [...run.runPlan.activeMutators],
      newAchievements: [...run.newAchievementsThisRun],
    };

    this._save.lastRunSummary = summary;
    if (outcome === 'victory' || outcome === 'defeat') {
      if (!Array.isArray(this._save.runHistory)) this._save.runHistory = [];
      this._save.runHistory.push({
        runNumber: summary.runNumber,
        runEventId: summary.runEventId,
        outcome: summary.outcome,
        defeatedCount: summary.defeatedCount,
        totalRoster: summary.totalRoster,
        elapsedSec: summary.elapsedSec,
        defeatedById: summary.defeatedById,
        phase2Count: summary.phase2Count,
        roomDestructionPct: summary.roomDestructionPct,
        topAttackId: summary.topAttackId,
        secretsTriggered: summary.secretsTriggered,
        endedAt: Date.now(),
      });
      if (this._save.runHistory.length > 15) {
        this._save.runHistory = this._save.runHistory.slice(-15);
      }
    }
    this._persist();
    this._emit('run:ended', summary);
    this._notify();
    return summary;
  }

  /**
   * Computes Run-over-Run progress delta & tailored loss coaching for Defeat/Victory screens.
   * Directly rewards "loses many times, gets a little further each time — wants to go again at once!"
   */
  getRunProgressDelta() {
    const history = Array.isArray(this._save.runHistory) ? this._save.runHistory : [];
    const latest = this._save.lastRunSummary || history[history.length - 1] || null;
    if (!latest) {
      return {
        hasHistory: false,
        latest: null,
        deltaVsPrevious: 0,
        isNewPersonalBest: false,
        nextRunPreview: this.buildRunPlan(this.getEffectiveRunNumber()),
        coachingTip: EMPLOYEE_COACHING_TIPS.emp_01_devon,
        headline: 'Ready for your first All-Hands layoff call.',
      };
    }

    const priorRuns = history.slice(0, -1);
    const prev = priorRuns.length > 0 ? priorRuns[priorRuns.length - 1] : null;
    const prevBestDefeated = priorRuns.reduce((m, r) => Math.max(m, Number(r.defeatedCount) || 0), 0);
    const deltaVsPrevious = prev ? (latest.defeatedCount - (Number(prev.defeatedCount) || 0)) : latest.defeatedCount;
    const isNewPersonalBest = latest.defeatedCount > 0 && latest.defeatedCount > prevBestDefeated;
    const defeatedByMeta = latest.defeatedById ? EMPLOYEE_META[resolveEmployeeId(latest.defeatedById)] : null;
    const nextPlan = this.buildRunPlan(this.getEffectiveRunNumber());

    let headline;
    if (latest.outcome === 'victory') {
      headline = `CALL CLEARED in ${latest.elapsedSec}s! Next run (${nextPlan.runNumber}): ${nextPlan.runEventTitle}`;
    } else if (isNewPersonalBest && prev) {
      headline = `NEW PERSONAL BEST! Cleared ${latest.defeatedCount} employee(s) (+${Math.max(0, deltaVsPrevious)} vs Run ${prev.runNumber}) — fell to ${defeatedByMeta?.name || 'challenger'}.`;
    } else if (deltaVsPrevious > 0 && prev) {
      headline = `+${deltaVsPrevious} farther than Run ${prev.runNumber}! Reached ${defeatedByMeta?.name || `Fight #${latest.defeatedCount + 1}`}.`;
    } else {
      headline = `Fell to ${defeatedByMeta?.fullName || 'challenger'} on Run ${latest.runNumber}. Next: ${nextPlan.runEventTitle}!`;
    }

    const coachingTip =
      (latest.defeatedById && EMPLOYEE_COACHING_TIPS[resolveEmployeeId(latest.defeatedById)]) ||
      'Rotate attacks to prevent WorkLink learning, and hold swings to roll-catch panic dodgers!';

    return {
      hasHistory: true,
      latest: cloneSafe(latest),
      previous: prev ? cloneSafe(prev) : null,
      deltaVsPrevious,
      isNewPersonalBest,
      careerBestDefeated: Math.max(prevBestDefeated, latest.defeatedCount),
      defeatedByMeta: defeatedByMeta ? { ...defeatedByMeta } : null,
      coachingTip,
      nextRunPreview: {
        runNumber: nextPlan.runNumber,
        runEventId: nextPlan.runEventId,
        runEventTitle: nextPlan.runEventTitle,
        runEventSummary: nextPlan.runEventSummary,
        usurperId: nextPlan.usurperId,
      },
      headline,
      recentHistory: cloneSafe(history.slice(-6)),
    };
  }

  /**
   * One-call integration helper for src/main.js (@5) or src/sim/game-engine.js (@11):
   * - Connects EventBus + Browser Debug Hooks
   * - Injects live mid-run Secret Bosses (Quinn Hale / Hank / Kyle) directly into sim.roster
   * - Applies RunPlan roster order (Run 2 Usurper, Run 3 Quinn, Run 4 Re-Org, Run 6 Hank, Run 10 Kyle)
   * Returns an unbind() teardown function.
   */
  bindToGameController(sim, bus) {
    if (bus) this.attachEventBus(bus);
    this.attachDebugHooks();

    const applyRunPlanToSim = (plan) => {
      if (!sim || !Array.isArray(sim.allEmployees) || !plan) return;
      const byId = new Map();
      for (const emp of sim.allEmployees) {
        const cid = resolveEmployeeId(emp.id || emp.rawId || emp.index);
        if (cid) byId.set(cid, emp);
      }

      const ordered = [];
      const secretModeQueue = new Map();
      for (const sec of plan.scheduledSecrets || []) {
        const sid = resolveEmployeeId(sec.employeeId);
        if (!sid) continue;
        if (!secretModeQueue.has(sid)) secretModeQueue.set(sid, []);
        secretModeQueue.get(sid).push(sec.mode || 'scheduled');
      }

      for (const id of plan.effectiveRoster) {
        const cid = resolveEmployeeId(id);
        const match = byId.get(cid);
        if (!match) continue;
        const modesList = secretModeQueue.get(cid);
        const secretMode = modesList && modesList.length > 0 ? modesList.shift() : null;
        const mods = this.getEmployeeRunModifiers(cid, plan.runNumber);

        if (mods.isActingCeo && mods.usurperBonus) {
          ordered.push({
            ...match,
            isActingCeo: true,
            actingCeoBonus: mods.usurperBonus,
            flasks: (match.flasks || 2) + (mods.usurperBonus.extraFlasks || 1),
          });
        } else if (secretMode === 'smoke_test') {
          ordered.push({
            ...match,
            secretMode: 'smoke_test',
            flasks: Math.min(match.flasks || 2, 2),
          });
        } else if (secretMode) {
          ordered.push({
            ...match,
            secretMode,
          });
        } else {
          ordered.push(match);
        }
      }

      if (ordered.length > 0) {
        sim.roster = ordered;
        sim.activeRunPlan = plan;
      }
    };

    const unsubSecret = this.on('secret:triggered', (evt) => {
      if (!sim || !Array.isArray(sim.allEmployees) || !evt?.employeeId) return;
      const cid = resolveEmployeeId(evt.employeeId);
      const found = sim.allEmployees.find((e) => resolveEmployeeId(e.id || e.rawId || e.index) === cid);
      if (found && Array.isArray(sim.roster) && !sim.roster.some((r) => resolveEmployeeId(r.id || r.rawId) === cid)) {
        const insertAt = Math.min(sim.roster.length, (sim.waveIndex || 0) + 1);
        sim.roster.splice(insertAt, 0, found);
        sim._railDirty = true;
        if (typeof sim.onCallout === 'function') {
          sim.onCallout(`UNINVITED GUEST: ${evt.name.toUpperCase()}`, '#ffd700', 3.0);
        }
        if (typeof sim.onChat === 'function') {
          sim.onChat(evt.name, evt.announcement, '#ffd700');
        }
      }
    });

    const unsubRunStart = this.on('run:started', (payload) => {
      if (payload?.runPlan) applyRunPlanToSim(payload.runPlan);
    });

    // Apply initial URL/RunPlan immediately if sim is in campaign mode
    if (sim && !sim.runConfig?.practice) {
      const initialPlan = this.buildRunPlan(sim.runConfig?.runNumber);
      applyRunPlanToSim(initialPlan);
    }

    return () => {
      unsubSecret();
      unsubRunStart();
    };
  }

  getNextRosterEmployee() {
    if (this._practice.enabled) return this._practice.opponentId;
    if (!this._currentRun) return BASE_ROSTER_IDS[0];
    const nextIdx = this._currentRun.currentRosterIndex + 1;
    if (nextIdx >= this._currentRun.roster.length) return null;
    this._currentRun.currentRosterIndex = nextIdx;
    this._currentRun.currentEmployeeId = this._currentRun.roster[nextIdx];
    this._currentRun.currentEmployeeStartTime = Date.now();
    this._currentRun.fightLastAttackId = null;
    this._currentRun.fightRepeatStreak = 0;
    this._currentRun.fightMaxRepeatStreak = 0;
    return this._currentRun.currentEmployeeId;
  }

  /**
   * Returns true only when no challengers remain (ensuring Run 10 post-Maren
   * Kyle True Final Duel is NOT skipped by premature victory!).
   */
  isRunRosterCleared() {
    if (this._practice.enabled) return false;
    if (!this._currentRun || !this._currentRun.active) return false;
    return this._currentRun.currentRosterIndex >= this._currentRun.roster.length - 1;
  }

  getCurrentRunRoster() {
    if (this._practice.enabled) return [this._practice.opponentId];
    if (this._currentRun && this._currentRun.active) return [...this._currentRun.roster];
    return this.buildRunPlan().effectiveRoster;
  }

  // --------------------------------------------------------------------------
  // LIVE COMBAT TELEMETRY, SECRETS & ACHIEVEMENT TRACKING
  // --------------------------------------------------------------------------

  recordCombatEvent(type, payload = {}) {
    const run = this._currentRun;
    const isPractice = this._practice.enabled;
    // Practice Mode (invincible boss) MUST NEVER mutate campaign save, achievements, or runCount!
    if (isPractice) return;

    switch (type) {
      case 'attack:used': {
        const atkId = normalizeAttackId(payload.attackId || payload.id);
        if (!atkId) break;
        const isGrab = Boolean(payload.isGrab || atkId.includes('grab') || atkId.includes('pink_slip'));
        if (run && run.active && !isPractice) {
          run.attackUses[atkId] = (run.attackUses[atkId] || 0) + 1;
          if (atkId === run.fightLastAttackId) {
            run.fightRepeatStreak += 1;
          } else {
            run.fightLastAttackId = atkId;
            run.fightRepeatStreak = 1;
          }
          if (run.fightRepeatStreak > run.fightMaxRepeatStreak) {
            run.fightMaxRepeatStreak = run.fightRepeatStreak;
          }

          // Career attack counts
          this._save.careerStats.attackUsage[atkId] =
            (this._save.careerStats.attackUsage[atkId] || 0) + 1;
          const cat = payload.category || payload.kind;
          if (cat && Object.prototype.hasOwnProperty.call(this._save.careerStats.categoryUsage, cat)) {
            this._save.careerStats.categoryUsage[cat] += 1;
          }
          const topC = pickTopEntry(this._save.careerStats.attackUsage);
          if (topC.id && topC.count >= 5) {
            this._save.careerStats.favoriteAttackId = topC.id;
          }

          if (isGrab) {
            run.grabAttempts += 1;
            this._evaluateLiveSecretTriggers();
          }
        }
        break;
      }

      case 'boss:grab:connect':
      case 'boss:grab:slam': {
        if (run && run.active && !isPractice) {
          if (type === 'boss:grab:connect') {
            run.grabsLanded += 1;
            this._save.careerStats.totalGrabs += 1;
            this._evaluateLiveSecretTriggers();
          }
        }
        break;
      }

      case 'attack:hit': {
        const atkId = normalizeAttackId(payload.attackId || payload.id) || 'unknown';
        const dmg = Math.max(0, Number(payload.damage) || 0);
        const empId = resolveEmployeeId(payload.employeeId) || (run ? run.currentEmployeeId : null);

        if (run && run.active && !isPractice) {
          run.damageDealt += dmg;
          run.attackHits[atkId] = (run.attackHits[atkId] || 0) + 1;
          if (atkId !== 'unknown' && !run.uniqueAttacksHit.includes(atkId)) {
            run.uniqueAttacksHit.push(atkId);
            this._advanceAchievement('full_keynote', run.uniqueAttacksHit.length, { setAbsolute: true });
          }
        }

        if (payload.isRollCatch || payload.wasRollCatch || payload.conditionedRollCatch) {
          if (run && run.active) run.rollCatches += 1;
          if (payload.conditionedRollCatch || payload.isCounter) {
            this._unlockAchievement('roll_catch_specialist');
          }
        }
        if (payload.wasStaminaExhausted || payload.targetExhausted) {
          if (run && run.active) run.staminaPunishes += 1;
        }
        if (payload.wasHealPunish) {
          if (run && run.active) run.healPunishes += 1;
        }
        if (payload.wasFakeHealPunish) {
          if (run && run.active) run.fakeHealPunishes += 1;
          this._unlockAchievement('fake_heal_bluff_called');
        }
        if (payload.wasOodHit || (empId && EMPLOYEE_META[empId]?.index >= 7 && payload.familiarity === 0)) {
          this._unlockAchievement('ood_distribution_shift');
        }
        if (payload.isGrab && !isPractice && run && run.active) {
          run.grabsLanded += 1;
          this._save.careerStats.totalGrabs += 1;
          this._evaluateLiveSecretTriggers();
        }
        break;
      }

      case 'combat:counter_bait': {
        if (run && run.active) run.counterBaits += 1;
        if (!isPractice) this._save.careerStats.totalCounterBaits += 1;
        this._unlockAchievement('roll_catch_specialist');
        break;
      }

      case 'combat:ood_hit': {
        const empId = resolveEmployeeId(payload.employeeId) || (run ? run.currentEmployeeId : null);
        if (!empId || (EMPLOYEE_META[empId]?.index ?? 8) >= 7) {
          this._unlockAchievement('ood_distribution_shift');
        }
        break;
      }

      case 'combat:fake_heal_punished': {
        if (run && run.active) run.fakeHealPunishes += 1;
        this._unlockAchievement('fake_heal_bluff_called');
        break;
      }

      case 'emp:heal:interrupted': {
        if (run && run.active) run.healPunishes += 1;
        break;
      }

      case 'emp:tether_break': {
        this._unlockAchievement('unchained');
        break;
      }

      case 'boss:damaged': {
        if (run && run.active && !isPractice) {
          run.damageTaken += Math.max(0, Number(payload.damage) || 0);
        }
        break;
      }

      case 'boss:phase2': {
        const empId = resolveEmployeeId(payload.employeeId || payload.forcedByEmployeeId) || (run ? run.currentEmployeeId : null);
        if (run && run.active && !isPractice) {
          run.phase2Count += 1;
          if (empId && this._save.employeeRecords[empId]) {
            this._save.employeeRecords[empId].forcedPhase2 += 1;
          }
        }
        this._unlockAchievement('overclocked_ascension');
        break;
      }

      case 'arena:prop:destroyed': {
        if (run && run.active && !isPractice) {
          run.propsDestroyedCount += 1;
          const propId = normalizeId(payload.propId || payload.id);
          if (MAJOR_FIXTURE_IDS.includes(propId) && !run.destroyedMajorFixtures.includes(propId)) {
            run.destroyedMajorFixtures.push(propId);
          }
          if (payload.destructionRatio !== undefined) {
            run.roomDestructionRatio = Math.max(run.roomDestructionRatio, clamp(Number(payload.destructionRatio), 0, 1));
          }
          this._evaluateLiveSecretTriggers();
        }
        break;
      }

      case 'arena:destruction': {
        const ratio = clamp(Number(payload.destructionRatio ?? payload.ratio ?? 0), 0, 1);
        if (run && run.active && !isPractice) {
          run.roomDestructionRatio = Math.max(run.roomDestructionRatio, ratio);
          if (Number.isFinite(Number(payload.propsDestroyed))) {
            run.propsDestroyedCount = Math.max(run.propsDestroyedCount, Number(payload.propsDestroyed));
          }
          if (Number.isFinite(Number(payload.majorFixturesDestroyed))) {
            while (run.destroyedMajorFixtures.length < Number(payload.majorFixturesDestroyed)) {
              run.destroyedMajorFixtures.push(`fixture_${run.destroyedMajorFixtures.length + 1}`);
            }
          }
          if (ratio > this._save.careerStats.highestWreckRatio) {
            this._save.careerStats.highestWreckRatio = Math.round(ratio * 1000) / 1000;
          }
          const pct = Math.round(run.roomDestructionRatio * 100);
          this._advanceAchievement('property_damage_exceeds_severance', pct, { setAbsolute: true });
          this._evaluateLiveSecretTriggers();
        }
        break;
      }

      case 'arena:easter_egg_triggered': {
        const eggId = normalizeId(payload.id || payload.kind);
        if (eggId === 'jacket_vault_swap') {
          this._unlockAchievement('wardrobe_malfunction');
        } else if (eggId === 'qa_devkit' && !isPractice) {
          this.triggerSecret('emp_13_kyle', 'easter_egg_qa_devkit');
        }
        break;
      }

      case 'hazard:clear': {
        if (run && run.active) run.hankBufferSweeps += 1;
        break;
      }

      case 'run:usurper_defeated': {
        if (run && run.active) run.usurperDefeatedThisRun = true;
        if (!isPractice) this._save.lastDefeatedBy = null;
        this._unlockAchievement('acting_ceo_evicted');
        break;
      }

      case 'employee:encountered': {
        const empId = resolveEmployeeId(payload.employeeId || payload.id);
        if (!empId) break;
        if (SECRET_ROSTER_IDS.includes(empId)) {
          this.unlockSecret(empId);
        }
        if (!isPractice) {
          const rec = this._save.employeeRecords[empId];
          if (rec) rec.encountered += 1;
          if (run && run.active) {
            run.currentEmployeeId = empId;
            run.currentEmployeeStartTime = Date.now();
            run.fightLastAttackId = null;
            run.fightRepeatStreak = 0;
            run.fightMaxRepeatStreak = 0;
            if (!run.encounteredIds.includes(empId)) run.encounteredIds.push(empId);
          }
          this._persist();
        }
        break;
      }

      case 'employee:defeated': {
        const empId = resolveEmployeeId(payload.employeeId || payload.id);
        if (!empId) break;
        const finishAtk = normalizeAttackId(payload.killerAttackId || payload.finishingAttackId || payload.attackId) || '';
        const fightSec = payload.elapsedSec !== undefined
          ? Number(payload.elapsedSec)
          : (run ? Math.max(0.1, (Date.now() - run.currentEmployeeStartTime) / 1000) : null);

        if (!isPractice) {
          this._save.careerStats.totalEmployeesDefeated += 1;
        }
        this._unlockAchievement('first_offboarding');

        if (finishAtk === 'p1_oven_pull' || finishAtk.includes('oven')) {
          this._unlockAchievement('oven_fresh');
        }
        if (finishAtk === 'p1_pink_slip_grab' || finishAtk === 'p2_reorg_grab' || finishAtk.includes('grab')) {
          this._unlockAchievement('take_this_offline');
        }

        const meta = EMPLOYEE_META[empId];
        if (run && run.active && meta && meta.index >= 6 && run.fightMaxRepeatStreak <= 1 && run.fightMaxRepeatStreak >= 0) {
          this._unlockAchievement('no_cheese_ceo');
        }

        if (empId === 'emp_11_auditor') this._unlockAchievement('audit_passed');
        if (empId === 'emp_12_hank') this._unlockAchievement('janitorial_dispute');
        if (empId === 'emp_13_kyle') this._unlockAchievement('box_head_dethroned');

        if (!isPractice) {
          const rec = this._save.employeeRecords[empId];
          if (rec) {
            rec.defeated += 1;
            rec.lastDefeatedRun = this.getEffectiveRunNumber();
            if (fightSec !== null && (rec.bestTimeSec === null || fightSec < rec.bestTimeSec)) {
              rec.bestTimeSec = Math.round(fightSec * 10) / 10;
            }
          }
          if (meta && meta.index > this._save.bestEmployeeIndex) {
            this._save.bestEmployeeIndex = meta.index;
          }
          if (SECRET_ROSTER_IDS.includes(empId)) {
            this._save.unlockedSecrets[empId] = true;
            this._save.defeatedSecrets[empId] = true;
          }
          if (run && run.active) {
            if (!run.defeatedIds.includes(empId)) run.defeatedIds.push(empId);
            if (run.usurperId && empId === run.usurperId && !run.usurperDefeatedThisRun) {
              run.usurperDefeatedThisRun = true;
              this._save.lastDefeatedBy = null;
              this._unlockAchievement('acting_ceo_evicted');
            }
            // Check post-Maren Kyle trigger (post-victory mastery OR Run 10+)
            if (empId === 'emp_10_maren') {
              this._evaluatePostMarenKyleTrigger();
            }
          }
          this._persist();
          this._notify();
        }
        break;
      }

      case 'boss:defeated': {
        if (isPractice) return; // Practice mode NEVER kills the boss or mutates save!
        const killerId = resolveEmployeeId(payload.killerId || payload.employeeId || payload.defeatedById);
        this.finishRun('defeat', { defeatedById: killerId, elapsedSec: payload.elapsedSec });
        break;
      }

      default:
        break;
    }
  }

  _evaluateLiveSecretTriggers() {
    const run = this._currentRun;
    if (!run || !run.active || this._practice.enabled) return;

    // Secret A — Quinn Hale (Compliance Auditor): grabsLanded >= 3 OR grabAttempts >= 4
    const audRules = run.runPlan.dynamicSecretRules;
    if (
      (run.grabsLanded >= audRules.auditorGrabsLanded || run.grabAttempts >= audRules.auditorGrabAttempts) &&
      !run.roster.includes('emp_11_auditor') &&
      !run.secretsTriggeredThisRun.includes('emp_11_auditor')
    ) {
      this.triggerSecret('emp_11_auditor', 'grab_spam_compliance');
    }

    // Secret B — Hank (Building Ops): destructionRatio >= 0.55 OR majorFixtures >= 3 OR propsDestroyed >= 8
    if (
      (run.roomDestructionRatio >= audRules.hankWreckRatio ||
        run.destroyedMajorFixtures.length >= audRules.hankMajorFixtures ||
        run.propsDestroyedCount >= audRules.hankPropsDestroyed) &&
      !run.roster.includes('emp_12_hank') &&
      !run.secretsTriggeredThisRun.includes('emp_12_hank')
    ) {
      this.triggerSecret('emp_12_hank', 'room_wreck_facilities');
    }
  }

  _evaluatePostMarenKyleTrigger() {
    const run = this._currentRun;
    if (!run || !run.active || this._practice.enabled) return;
    if (run.roster.includes('emp_13_kyle') || run.secretsTriggeredThisRun.includes('emp_13_kyle')) return;

    const beatSecretThisRun =
      run.defeatedIds.includes('emp_11_auditor') || run.defeatedIds.includes('emp_12_hank');
    const postVictoryMastery =
      this._save.victories >= 1 &&
      (run.counterBaits >= 3 || run.uniqueAttacksHit.length >= 10 || beatSecretThisRun);

    if (run.runNumber >= 10 || postVictoryMastery) {
      const reason = run.runNumber >= 10 ? 'run10_climax' : 'post_victory_mastery';
      this.triggerSecret('emp_13_kyle', reason);
    }
  }

  /**
   * Immediately queues a secret challenger into the active run roster (accepts
   * underscore, hyphen, short alias, or index 11/12/13!) and emits 'secret:triggered'.
   */
  triggerSecret(empId, reason = 'triggered') {
    const cid = resolveEmployeeId(empId);
    const trig = SECRET_TRIGGERS[cid];
    if (!trig) return null;

    this.unlockSecret(cid);

    const run = this._currentRun;
    if (run && run.active) {
      if (!run.secretsTriggeredThisRun.includes(cid)) {
        run.secretsTriggeredThisRun.push(cid);
      }
      if (!run.roster.includes(cid)) {
        const insertAt = Math.min(run.roster.length, run.currentRosterIndex + 1);
        run.roster.splice(insertAt, 0, cid);
      }
    }

    const evt = {
      secretId: cid,
      employeeId: cid,
      code: trig.code,
      name: trig.name,
      reason,
      insertNext: true,
      banner: trig.worklinkBanner,
      announcement: trig.announcement,
    };

    this._emit('secret:triggered', evt);
    this._notify();
    return evt;
  }

  triggerSecretIntervention(empId, reason = 'triggered') {
    return this.triggerSecret(empId, reason);
  }

  /**
   * Alias consumed by src/systems/run-mutator-director.js (@10) for QA Dev-Kit & triggers.
   */
  queueSecret(empId, reason = 'queued') {
    return this.triggerSecret(empId, reason);
  }

  unlockSecret(empId, opts = {}) {
    const cid = resolveEmployeeId(empId);
    if (!cid || !(cid in this._save.unlockedSecrets)) return false;
    if (!this._save.unlockedSecrets[cid]) {
      this._save.unlockedSecrets[cid] = true;
      if (opts.persist !== false) this._persist();
      if (!opts.silent) {
        this._emit('secret:unlocked', { secretId: cid, employeeId: cid, meta: EMPLOYEE_META[cid] });
        this._notify();
      }
      return true;
    }
    return false;
  }

  hasUnlockedSecret(empId) {
    const cid = resolveEmployeeId(empId);
    return Boolean(cid && this._save.unlockedSecrets[cid]);
  }

  // --------------------------------------------------------------------------
  // ACHIEVEMENTS ("Q4 KPIs" — 18 TRACKED)
  // --------------------------------------------------------------------------

  _advanceAchievement(id, amount, opts = {}) {
    const cid = resolveAchievementId(id);
    if (!cid || this._save.achievements[cid]) return false;
    const def = ACHIEVEMENTS.find((a) => a.id === cid);
    if (!def) return false;

    const prev = Number(this._save.achievementProgress[cid] || 0);
    const next = opts.setAbsolute ? Number(amount) : prev + Number(amount);
    const clamped = clamp(Math.floor(next), 0, def.maxProgress);
    this._save.achievementProgress[cid] = clamped;

    if (clamped >= def.maxProgress) {
      return this._unlockAchievement(cid);
    }
    this._persist();
    return false;
  }

  _unlockAchievement(id) {
    const cid = resolveAchievementId(id);
    if (!cid || this._save.achievements[cid]) return false;
    const def = ACHIEVEMENTS.find((a) => a.id === cid);
    if (!def) return false;

    const now = Date.now();
    this._save.achievements[cid] = now;
    this._save.achievementProgress[cid] = def.maxProgress;

    if (this._currentRun && this._currentRun.active && !this._currentRun.newAchievementsThisRun.includes(cid)) {
      this._currentRun.newAchievementsThisRun.push(cid);
    }

    this._persist();
    const payload = { ...def, unlocked: true, unlockedAt: now, progress: def.maxProgress };
    this._emit('achievement:unlocked', payload);
    this._notify();
    return true;
  }

  unlockAchievement(id) {
    return this._unlockAchievement(id);
  }

  /**
   * Returns full 18-achievement array for UI menus (@79).
   */
  getAchievements() {
    return ACHIEVEMENTS.map((def) => {
      const unlockedAt = this._save.achievements[def.id] || null;
      const unlocked = Boolean(unlockedAt);
      const progress = unlocked ? def.maxProgress : Number(this._save.achievementProgress[def.id] || 0);
      return {
        ...def,
        unlocked,
        unlockedAt,
        progress,
      };
    });
  }

  /**
   * Returns summary map matching notes/replayability-spec.md Sec 5.4 for debug/QA.
   */
  getAchievementsSummary() {
    const list = this.getAchievements();
    return {
      unlockedIds: list.filter((a) => a.unlocked).map((a) => a.id),
      totalCount: ACHIEVEMENTS.length,
      map: { ...this._save.achievements },
      catalog: list,
    };
  }

  // --------------------------------------------------------------------------
  // PRACTICE MODE (Boss Cannot Die; Start P1 or Direct P2 Transform; Save Isolated)
  // --------------------------------------------------------------------------

  setPractice(patch = {}) {
    const next = { ...this._practice };
    if (patch.enabled !== undefined) next.enabled = Boolean(patch.enabled);

    const inv = patch.invincibleBoss !== undefined ? patch.invincibleBoss : patch.invincible;
    if (inv !== undefined) {
      next.invincibleBoss = Boolean(inv);
      next.invincible = Boolean(inv);
    }

    const reqPhase = patch.startPhase !== undefined ? patch.startPhase : patch.phase;
    if (reqPhase === 1 || reqPhase === 2) {
      next.startPhase = reqPhase;
      next.phase = reqPhase;
    }

    if (patch.playPhase2Intro !== undefined) next.playPhase2Intro = Boolean(patch.playPhase2Intro);

    const reqEmp = patch.opponentId ?? patch.targetEmployeeId ?? patch.employeeId;
    if (reqEmp !== undefined) {
      const cid = resolveEmployeeId(reqEmp);
      if (cid) {
        next.opponentId = cid;
        next.targetEmployeeId = cid;
      }
    }

    const learn = patch.callLearningEnabled !== undefined ? patch.callLearningEnabled : patch.aiLearningEnabled;
    if (learn !== undefined) {
      next.callLearningEnabled = Boolean(learn);
      next.aiLearningEnabled = Boolean(learn);
    }

    if (patch.aiBehavior && ['normal', 'passive', 'aggressive', 'veteran'].includes(patch.aiBehavior)) {
      next.aiBehavior = patch.aiBehavior;
    }
    if (patch.infiniteCooldowns !== undefined) next.infiniteCooldowns = Boolean(patch.infiniteCooldowns);
    if (patch.unlockAllOpponents !== undefined) next.unlockAllOpponents = Boolean(patch.unlockAllOpponents);
    next.saveDisabled = true;

    this._practice = next;
    this._emit('practice:changed', { ...this._practice });
    this._notify();
    return { ...this._practice };
  }

  /**
   * Starts Practice Mode (Boss CANNOT die; save/runCount NEVER mutated!).
   * Supports startPhase: 1 (Chair) or 2 (Overclocked Singularity).
   */
  startPractice(options = {}) {
    const inv = options.invincibleBoss !== undefined
      ? Boolean(options.invincibleBoss)
      : (options.invincible !== undefined ? Boolean(options.invincible) : true);

    const cfg = this.setPractice({
      ...options,
      enabled: true,
      invincibleBoss: inv,
      invincible: inv,
    });
    this._practice.resetCount += 1;

    const snap = { ...this._practice, saveDisabled: true };
    this._emit('practice:started', snap);
    this._notify();
    return snap;
  }

  exitPractice() {
    this._practice.enabled = false;
    const snap = { ...this._practice };
    this._emit('practice:exited', snap);
    this._notify();
    return snap;
  }

  getPracticeConfig() {
    return { ...this._practice };
  }

  shouldPreventBossDeath() {
    return Boolean(this._practice.enabled && this._practice.invincibleBoss);
  }

  getPracticeOpponents() {
    const allUnlocked =
      this._practice.unlockAllOpponents || this._save.victories >= 1 || this._urlOverrides.unlockAll;
    return ALL_EMPLOYEE_IDS.map((id) => {
      const meta = EMPLOYEE_META[id];
      const discovered = !meta.isSecret || Boolean(this._save.unlockedSecrets[id]);
      return {
        ...meta,
        discovered,
        unlocked: !meta.isSecret || allUnlocked || discovered,
      };
    });
  }

  // --------------------------------------------------------------------------
  // CINEMATICS SEEN / SKIP-ONCE-SEEN & PHASE 2 FULL-VS-SHORT
  // --------------------------------------------------------------------------

  markCinematicSeen(sceneId) {
    const key = normalizeCinematicKey(sceneId);
    if (!key) return;
    if (!this._save.seenCinematics[key]) {
      this._save.seenCinematics[key] = true;
      this._persist();
      this._emit('cinematic:seen', { sceneId: key });
      this._notify();
    }
  }

  hasSeenCinematic(sceneId) {
    const key = normalizeCinematicKey(sceneId);
    if (!key) return false;
    return Boolean(this._save.seenCinematics[key]);
  }

  canSkipCinematic(sceneId) {
    if (this._urlOverrides.skipIntro) return true;
    return this.hasSeenCinematic(sceneId);
  }

  shouldPlayFullPhase2() {
    if (this._save.settings.alwaysFullPhase2) return true;
    return !this.hasSeenCinematic('phase2Full');
  }

  // --------------------------------------------------------------------------
  // SETTINGS, RESET & RUN CONFIG BRIDGE (src/contracts/combat.js)
  // --------------------------------------------------------------------------

  updateSettings(patch = {}) {
    const next = { ...this._save.settings };
    const pairedNums = [
      ['masterVolume', 'masterVol', 0, 1],
      ['musicVolume', 'musicVol', 0, 1],
      ['sfxVolume', 'sfxVol', 0, 1],
      ['voiceVolume', 'voiceVol', 0, 1],
      ['mouseSensitivity', 'mouseSens', 0.2, 3.0],
    ];
    for (const [longKey, shortKey, lo, hi] of pairedNums) {
      const raw = patch[longKey] !== undefined ? patch[longKey] : patch[shortKey];
      if (raw !== undefined && Number.isFinite(Number(raw))) {
        const v = clamp(Number(raw), lo, hi);
        next[longKey] = v;
        next[shortKey] = v;
      }
    }

    if (patch.shakeScale !== undefined && Number.isFinite(Number(patch.shakeScale))) {
      next.shakeScale = clamp(Number(patch.shakeScale), 0, 2.0);
    }

    for (const k of ['invertY', 'subtitles', 'skipSeenCinematics', 'alwaysFullPhase2', 'highQuality']) {
      if (patch[k] !== undefined) next[k] = Boolean(patch[k]);
    }
    if (patch.controlPromptMode && ['auto', 'kbm', 'gamepad'].includes(patch.controlPromptMode)) {
      next.controlPromptMode = patch.controlPromptMode;
    }

    this._save.settings = next;
    this._persist();
    this._emit('settings:changed', { ...next });
    this._notify();
    return { ...next };
  }

  resetSave() {
    this._storage.removeItem(this.storageKey);
    this._save = createDefaultSaveData();
    this._practice = { ...DEFAULT_PRACTICE };
    this._currentRun = null;
    this._runCountPreview = null;
    this._forcedSecretOverride = null;
    this._persist();
    this._emit('progress:reset', {});
    this._notify();
    return this.getSave();
  }

  resetProgress() {
    return this.resetSave();
  }

  /**
   * Produces a src/contracts/combat.js RunConfig for GameEngine / main.js.
   */
  toRunConfig(overrides = {}) {
    const isPractice = overrides.practice !== undefined ? Boolean(overrides.practice) : this._practice.enabled;
    const plan = this.buildRunPlan(overrides.runNumber);
    return {
      practice: isPractice,
      bossInvincible: overrides.bossInvincible !== undefined
        ? Boolean(overrides.bossInvincible)
        : (isPractice ? this._practice.invincibleBoss : false),
      startPhase: overrides.startPhase === 2 || (!overrides.startPhase && isPractice && this._practice.startPhase === 2) || this._urlOverrides.phase === 2 ? 2 : 1,
      practiceEmployeeId: isPractice
        ? resolveEmployeeId(overrides.practiceEmployeeId || this._practice.opponentId) || 'emp_01_devon'
        : null,
      runNumber: plan.runNumber,
      skipIntro: Boolean(overrides.skipIntro ?? this._urlOverrides.skipIntro),
      seed: Number(overrides.seed ?? this._urlOverrides.seed ?? (1337 + plan.runNumber * 97)),
      activeMutators: isPractice ? [] : [...plan.activeMutators],
      runPlan: plan,
    };
  }

  // --------------------------------------------------------------------------
  // PUBLIC READ SNAPSHOTS (getSave, getState, getQASnapshot)
  // --------------------------------------------------------------------------

  /**
   * Returns deep copy of canonical persisted save object ('overclocked_v1_save').
   */
  getSave() {
    return cloneSafe(this._save);
  }

  /**
   * Returns complete UI & Engine state snapshot (aligned with @79 Menus + @10 Spec).
   */
  getState() {
    const effectiveRun = this.getEffectiveRunNumber();
    const runPlan = this.buildRunPlan(effectiveRun);
    const secretsUnlockedList = SECRET_ROSTER_IDS.filter((id) => this._save.unlockedSecrets[id]);
    const secretsDefeatedList = SECRET_ROSTER_IDS.filter((id) => this._save.defeatedSecrets[id]);

    return {
      schemaVersion: SAVE_SCHEMA_VERSION,
      storageKey: this.storageKey,
      persistent: this._storage.isPersistent(),
      runCount: this._save.runCount,
      runNumber: effectiveRun,
      totalRuns: this._save.runCount,
      completedRuns: this._save.completedRuns,
      victories: this._save.victories,
      totalVictories: this._save.victories,
      totalDefeats: this._save.defeats,
      bestStreak: this._save.bestStreak,
      bestEmployeeIndex: this._save.bestEmployeeIndex,
      lastDefeatedBy: this._save.lastDefeatedBy,
      topSpammedMoveLastRun: this._save.topSpammedMoveLastRun,
      runPlan,
      practice: { ...this._practice },
      achievements: this.getAchievements(),
      achievementsMap: { ...this._save.achievements },
      employeeRecords: cloneSafe(this._save.employeeRecords),
      unlockedSecrets: { ...this._save.unlockedSecrets },
      defeatedSecrets: { ...this._save.defeatedSecrets },
      secretsUnlocked: secretsUnlockedList,
      secretsDefeated: secretsDefeatedList,
      activeMutators: [...runPlan.activeMutators],
      seenCinematics: {
        ...this._save.seenCinematics,
        phase2_full: Boolean(this._save.seenCinematics.phase2Full),
      },
      seenRunEvents: [...this._save.seenRunEvents],
      careerStats: cloneSafe(this._save.careerStats),
      boardDirectives: { ...this._save.boardDirectives },
      boardDirectivesUnlocked: this.canUseBoardDirectives(),
      runHistory: cloneSafe(this._save.runHistory || []),
      runProgressDelta: this.getRunProgressDelta(),
      lastRunSummary: this._save.lastRunSummary ? cloneSafe(this._save.lastRunSummary) : null,
      currentRun: this._currentRun
        ? {
            active: this._currentRun.active,
            runNumber: this._currentRun.runNumber,
            roster: [...this._currentRun.roster],
            currentRosterIndex: this._currentRun.currentRosterIndex,
            currentEmployeeId: this._currentRun.currentEmployeeId,
            defeatedCount: this._currentRun.defeatedIds.length,
            grabsLanded: this._currentRun.grabsLanded,
            grabAttempts: this._currentRun.grabAttempts,
            roomDestructionPct: Math.round(this._currentRun.roomDestructionRatio * 100),
            secretsTriggered: [...this._currentRun.secretsTriggeredThisRun],
            usurperId: this._currentRun.usurperId,
          }
        : null,
      settings: { ...this._save.settings },
    };
  }

  /**
   * Compact telemetry slice for window.__QA__ (@5 / @95 / @100).
   */
  getQASnapshot() {
    const st = this.getState();
    return {
      storageKey: this.storageKey,
      runCount: st.runCount,
      runNumber: st.runNumber,
      victories: st.victories,
      mode: st.practice.enabled ? 'PRACTICE' : 'CAMPAIGN',
      practice: st.practice,
      runEventId: st.runPlan.runEventId,
      usurperId: st.runPlan.usurperId,
      activeMutators: st.activeMutators,
      scheduledSecrets: st.runPlan.scheduledSecrets,
      unlockedSecrets: st.secretsUnlocked,
      defeatedSecrets: st.secretsDefeated,
      achievementsUnlocked: st.achievements.filter((a) => a.unlocked).map((a) => a.id),
      achievementsTotal: ACHIEVEMENTS.length,
      seenCinematics: Object.keys(this._save.seenCinematics).filter((k) => this._save.seenCinematics[k]),
      roster: this.getCurrentRunRoster(),
    };
  }

  // --------------------------------------------------------------------------
  // QA & DEBUG HOOKS (window.__GAME_DEBUG__.progression — 1:1 with Sec 5.4)
  // --------------------------------------------------------------------------

  attachDebugHooks(targetRoot) {
    let root = targetRoot;
    if (!root) {
      try {
        if (typeof globalThis !== 'undefined' && globalThis.window) {
          root = globalThis.window;
        }
      } catch {
        return null;
      }
    }
    if (!root || typeof root !== 'object') return null;

    if (!root.__GAME_DEBUG__ || typeof root.__GAME_DEBUG__ !== 'object') {
      root.__GAME_DEBUG__ = {};
    }

    const api = {
      storageKey: this.storageKey,
      getSave: () => this.getSave(),
      getState: () => this.getState(),
      getQASnapshot: () => this.getQASnapshot(),
      getRunPlan: (runNum) => this.buildRunPlan(runNum),
      buildRunPlan: (runNum, saveOverride) => this.buildRunPlan(runNum, saveOverride),
      setRunCount: (n) => {
        const val = Math.max(0, Math.floor(Number(n) || 0));
        this._save.runCount = val;
        this._save.nextRunNumber = Math.max(1, val);
        this._runCountPreview = null;
        this._persist();
        this._notify();
        return this.buildRunPlan(Math.max(1, val));
      },
      setLastDefeatedBy: (empId) => {
        this._save.lastDefeatedBy = empId ? resolveEmployeeId(empId) : null;
        this._persist();
        this._notify();
        return this._save.lastDefeatedBy;
      },
      triggerSecret: (empId, reason = 'qa_debug') => this.triggerSecret(empId, reason),
      unlockSecret: (empId) => this.unlockSecret(empId),
      unlockAchievement: (id) => this.unlockAchievement(id),
      getAchievements: () => this.getAchievementsSummary(),
      startRun: (opts) => this.startRun(opts),
      startPractice: (opts) => this.startPractice(opts),
      exitPractice: () => this.exitPractice(),
      setBoardDirectives: (patch) => this.setBoardDirectives(patch),
      setBoardDirective: (key, val) => this.setBoardDirective(key, val),
      getRunProgressDelta: () => this.getRunProgressDelta(),
      markCinematicSeen: (sceneId) => this.markCinematicSeen(sceneId),
      resetSave: () => this.resetSave(),
    };

    root.__GAME_DEBUG__.progression = api;
    return api;
  }
}

export function createProgressionManager(options = {}) {
  const mgr = new ProgressionManager(options);
  // Auto-attach browser debug hooks when instantiated in browser without a mock test storage,
  // guaranteeing window.__GAME_DEBUG__.progression points to the live runtime instance!
  if (options.attachDebug !== false && !options.storage) {
    mgr.attachDebugHooks();
  }
  return mgr;
}

export function createProgression(options = {}) {
  return createProgressionManager(options);
}

// Default singleton instance — auto-attaches browser debug hook safely (no-op in Node)
export const progression = new ProgressionManager();
progression.attachDebugHooks();

export default progression;
