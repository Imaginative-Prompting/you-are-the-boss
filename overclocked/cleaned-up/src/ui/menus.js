/**
 * OVERCLOCKED: THE LAST ALL-HANDS — AAA Menus, Practice Mode, Controls,
 * Dossier, Achievements, Pause & Quarterly Performance Review (Run Summary)
 *
 * Owner: Session 79 (src/ui/menus.js)
 * Contracts:
 *   - notes/ui-meeting-spec.md (#menus-root, z-index 50)
 *   - notes/combat-controls-charter.md & src/core/input.js (6x2 TAP/HOLD + FEINT + Organizer Privileges + Taunt)
 *   - notes/replayability-spec.md & src/core/progression.js (18 Q4 KPIs, Runs 1-11+, Board Directives, overclocked_v1_save)
 *   - notes/art-direction-bible.md (Dark Luxury Silicon Gothic + WorkLink dark chrome)
 *   - notes/qa/controls-gamepad-test.mjs (explicit data-testid attrs + full Gamepad/KB+M parity)
 */

import { handlePadInPanel, nudgeSlider, scrollPanel, stepFocus } from './pad-panels.js';
import { installPanelKeys, panelOpen } from './panel-keys.js';

const SAVE_STORAGE_KEY = 'clean.overclocked_v1_save';
const INPUT_GRACE_MS = 260;
const CINEMATIC_PAUSE_COOLDOWN_MS = 320;

// ---------------------------------------------------------------------------
// CANONICAL ROSTER METADATA (10 Standard + 3 Secret — Underscore Canonical IDs)
// Names aligned 1:1 with dialogue.js SPEAKERS + Session 1 canonical Quinn Hale
// ---------------------------------------------------------------------------
export const CANONICAL_EMPLOYEES = [
  {
    id: 'emp_01_devon',
    hyphenId: 'emp-01-devon',
    shortId: 'emp-01',
    index: 1,
    name: 'Devon',
    fullName: 'Devon Park',
    role: 'Summer Intern',
    tenure: '2 wks',
    weapon: 'Lanyard Whip',
    flaw: 'Rolls away from everything until no stamina is left.',
    counterTip: 'Devon rolls away from everything. Hold LMB / RB and let go when his roll ends: +25% damage.',
    accent: '#00c46a',
    initials: 'DP',
    stats: { speed: 62, stamina: 38, guard: 20, learn: 8 },
    secret: false,
  },
  {
    id: 'emp_02_chloe',
    hyphenId: 'emp-02-chloe',
    shortId: 'emp-02',
    index: 2,
    name: 'Chloe',
    fullName: 'Chloe Bennett',
    role: 'UX Designer',
    tenure: '4 mos',
    weapon: 'Bezier Foil & Artboard Buckler',
    flaw: 'Hits back three or four times whenever you miss.',
    counterTip: 'Chloe strikes back three or four times when you miss. The Oven Pull (tap RMB / RT) goes on right through her hits.',
    accent: '#ff6b9d',
    initials: 'CB',
    stats: { speed: 70, stamina: 52, guard: 44, learn: 18 },
    secret: false,
  },
  {
    id: 'emp_03_marcus',
    hyphenId: 'emp-03-marcus',
    shortId: 'emp-03',
    index: 3,
    name: 'Marcus',
    fullName: 'Marcus Vance',
    role: 'Growth Hacker',
    tenure: '11 mos',
    weapon: 'KPI Dash Blades',
    flaw: 'Charges straight at you, again and again.',
    counterTip: 'Marcus charges straight at you. Throw the wafer in his way (tap Q / X), or ram him (hold F / B).',
    accent: '#ffb547',
    initials: 'MV',
    stats: { speed: 84, stamina: 60, guard: 25, learn: 24 },
    secret: false,
  },
  {
    id: 'emp_04_priya',
    hyphenId: 'emp-04-priya',
    shortId: 'emp-04',
    index: 4,
    name: 'Priya',
    fullName: 'Priya Nair',
    role: 'DevOps Engineer',
    tenure: '2 yrs',
    weapon: '1U Server Halberd & Alert Mines',
    flaw: 'Runs off to drink below half health. Leaves mines behind.',
    counterTip: 'Priya runs off to drink below half health. End the coffee break with the laser: hold Q / X.',
    accent: '#38bdf8',
    initials: 'PN',
    stats: { speed: 68, stamina: 68, guard: 54, learn: 40 },
    secret: false,
  },
  {
    id: 'emp_05_toby',
    hyphenId: 'emp-05-toby',
    shortId: 'emp-05',
    index: 5,
    name: 'Toby',
    fullName: 'Toby Brooks',
    role: 'Product Manager',
    tenure: '3.5 yrs',
    weapon: 'Q4 Roadmap Greatshield & Sprint Spear',
    flaw: 'Hides behind a big shield. A grab goes right through it.',
    counterTip: 'Toby hides behind his big shield. A grab goes right through it: tap F / B.',
    accent: '#a78bfa',
    initials: 'TB',
    stats: { speed: 56, stamina: 76, guard: 92, learn: 48 },
    secret: false,
  },
  {
    id: 'emp_06_elena',
    hyphenId: 'emp-06-elena',
    shortId: 'emp-06',
    index: 6,
    name: 'Elena',
    fullName: 'Elena Novak',
    role: 'Sr. Graphics Engineer',
    tenure: '5 yrs',
    weapon: 'Shader Twinblades',
    flaw: 'Fast and careful. Often the first who gets you to half health.',
    counterTip: 'Elena is fast and comes from the side. Put coolant (tap E / Y) or server racks (hold E / Y) where she wants to go.',
    accent: '#10b981',
    initials: 'EN',
    stats: { speed: 82, stamina: 78, guard: 64, learn: 64 },
    secret: false,
  },
  {
    id: 'emp_07_darius',
    hyphenId: 'emp-07-darius',
    shortId: 'emp-07',
    index: 7,
    name: 'Darius',
    fullName: 'Darius Grant',
    role: 'Staff Security',
    tenure: '7 yrs',
    weapon: 'Zero-Trust Katana & Parry',
    flaw: 'Parries blows that come in a steady rhythm, and waits for a grab that misses.',
    counterTip: 'Darius parries a steady rhythm. Hold every swing for a different time, or feint (Space / LT) and strike after his parry.',
    accent: '#f43f5e',
    initials: 'DG',
    stats: { speed: 84, stamina: 84, guard: 88, learn: 78 },
    secret: false,
  },
  {
    id: 'emp_08_sora',
    hyphenId: 'emp-08-sora',
    shortId: 'emp-08',
    index: 8,
    name: 'Sora',
    fullName: 'Sora Takahashi',
    role: 'Principal ML',
    tenure: '9 yrs',
    weapon: 'Gradient Scythe & Blink',
    flaw: 'Learns your attacks faster than anybody. Falls for feints.',
    counterTip: 'Sora learns your attacks the fastest. Save one she hasn\'t seen yet, and feint (Space / LT).',
    accent: '#c084fc',
    initials: 'ST',
    stats: { speed: 88, stamina: 84, guard: 70, learn: 96 },
    secret: false,
  },
  {
    id: 'emp_09_gideon',
    hyphenId: 'emp-09-gideon',
    shortId: 'emp-09',
    index: 9,
    name: 'Gideon',
    fullName: 'Gideon Shaw',
    role: 'Distinguished Architect',
    tenure: '12 yrs',
    weapon: '300mm Wafer Greatsword',
    flaw: 'Pretends to drink so that you attack. Hardly leaves an opening.',
    counterTip: 'Gideon often only pretends to drink. Green steam means it\'s real. No steam: it\'s a trap.',
    accent: '#f59e0b',
    initials: 'GS',
    stats: { speed: 80, stamina: 92, guard: 86, learn: 88 },
    secret: false,
  },
  {
    id: 'emp_10_maren',
    hyphenId: 'emp-10-maren',
    shortId: 'emp-10',
    index: 10,
    name: 'Maren',
    fullName: 'Maren Lindqvist',
    role: 'Co-Founder & Fellow (#001)',
    tenure: '16 yrs',
    weapon: 'REV-0 Die-Breaker Twin-Spear',
    flaw: 'Always gets you to half health. A legend with 1,000 hours of practice.',
    counterTip: 'Maren always gets you to half health. Use all twelve attacks of your second form, and change your timing.',
    accent: '#4cff1a',
    initials: 'ML',
    stats: { speed: 95, stamina: 96, guard: 94, learn: 96 },
    secret: false,
  },
  {
    id: 'emp_11_auditor',
    hyphenId: 'emp-11-auditor',
    shortId: 'emp-11',
    index: 11,
    name: 'Quinn Hale',
    fullName: 'Quinn Hale',
    role: 'Compliance Auditor [SECRET A]',
    tenure: 'External',
    weapon: 'Red-Tape Chains & Policy Hammer',
    flaw: 'Shows up in run 3, or when you grab a lot. Strikes back at a grab.',
    counterTip: 'Quinn strikes back when you grab. Break her red-tape chains with the chair spin (hold LMB / RB) or a slam (RMB / RT).',
    accent: '#ef4444',
    initials: 'QH',
    stats: { speed: 78, stamina: 88, guard: 82, learn: 82 },
    secret: true,
    secretHint: 'Reach Run 3, or land 4 grabs in one run.',
  },
  {
    id: 'emp_12_hank',
    hyphenId: 'emp-12-hank',
    shortId: 'emp-12',
    index: 12,
    name: 'Hank',
    fullName: 'Hank Kowalski',
    role: 'Building Ops [SECRET B]',
    tenure: '18 yrs',
    weapon: 'Floor Buffer Hammer & 480V Shield',
    flaw: 'Shows up in run 6, or when you wreck the penthouse. Wipes your traps off the floor.',
    counterTip: 'Hank wipes your traps off the floor. His shield stops beams: grab through it (tap F / B), or drop racks on him (hold E / Y).',
    accent: '#fb923c',
    initials: 'HK',
    stats: { speed: 74, stamina: 94, guard: 96, learn: 74 },
    secret: true,
    secretHint: 'Reach Run 6, or smash 3 big pieces of the office in one run.',
  },
  {
    id: 'emp_13_kyle',
    hyphenId: 'emp-13-kyle',
    shortId: 'emp-13',
    index: 13,
    name: 'Kyle',
    fullName: 'Kyle Briggs (QA)',
    role: 'Night-Shift QA Speedrunner [SECRET C]',
    tenure: 'Contractor',
    weapon: 'Dual 65% RGB Mechanical Keyboards',
    flaw: 'Shows up from run 10. Zero equity, little health, rolls through nearly everything.',
    counterTip: 'Kyle rolls through nearly every single attack. Cover the floor with several at once, and feint (Space / LT).',
    accent: '#22d3ee',
    initials: 'KQ',
    stats: { speed: 100, stamina: 98, guard: 90, learn: 100 },
    secret: true,
    secretHint: 'Reach Run 10, or smash the hidden QA dev kit.',
  },
];

// ---------------------------------------------------------------------------
// CANONICAL 6x2 TAP/HOLD + FEINT + ORGANIZER PRIVILEGES (src/core/input.js)
// Zero real trademarks — strictly Prism-Core, Matrix-Core, 4x Phantom-Frame Gen
// ---------------------------------------------------------------------------
const CANONICAL_P1_MOVES = [
  { slot: 'STRIKE_TAP', kbm: ['LMB'], altKbm: 'J', pad: ['RB'], gesture: 'Tap', name: 'Flat-Org Swivel Combo', tag: 'QUICK COMBO', tagTone: '', desc: 'Three quick hits up close: keep tapping. Cools you down.' },
  { slot: 'STRIKE_HOLD', kbm: ['LMB'], altKbm: 'J', pad: ['RB'], gesture: 'Hold', name: 'Spinning Chair Cleave', tag: 'ALL AROUND', tagTone: 'gold', desc: 'Spins all around you. Hold it longer to catch somebody who rolls too early.' },
  { slot: 'SLAM_TAP', kbm: ['RMB'], altKbm: 'K', pad: ['RT'], gesture: 'Tap', name: 'The Oven Pull', tag: 'HEAVY SLAM', tagTone: '', desc: 'Pulls a glowing GPU out of the oven and slams it down. A ring of heat follows.' },
  { slot: 'SLAM_HOLD', kbm: ['RMB'], altKbm: 'K', pad: ['RT'], gesture: 'Hold', name: 'Hockey-Stick Keynote Slam', tag: 'FLOOR WAVE', tagTone: '', desc: 'A bar chart bursts out of the floor, every bar taller. Steer it left or right.' },
  { slot: 'KEYNOTE_TAP', kbm: ['Q'], altKbm: null, pad: ['X'], gesture: 'Tap', name: 'Silicon Wafer Discus', tag: 'LONG RANGE', tagTone: 'cyan', desc: 'Throws a golden wafer that comes back. Fast enough to end a coffee break.' },
  { slot: 'KEYNOTE_HOLD', kbm: ['Q'], altKbm: null, pad: ['X'], gesture: 'Hold', name: 'Keynote Laser Sweep', tag: 'LONG RANGE', tagTone: 'cyan', desc: 'A beam across the whole room. The line it burns blows up half a second later.' },
  { slot: 'DEPLOY_TAP', kbm: ['E'], altKbm: null, pad: ['Y'], gesture: 'Tap', name: 'Liquid-Coolant Arc & Ignite', tag: 'FLOOR TRAP', tagTone: 'cyan', desc: 'Sprays puddles that explode a moment later. Put them where they will roll.' },
  { slot: 'DEPLOY_HOLD', kbm: ['E'], altKbm: null, pad: ['Y'], gesture: 'Hold', name: 'Server Rack Drop ("Ship It")', tag: 'FROM ABOVE', tagTone: 'gold', desc: 'Three server racks come down on them, one after another.' },
  { slot: 'EXEC_TAP', kbm: ['F'], altKbm: 'Shift', pad: ['B'], gesture: 'Tap', name: 'Pink-Slip Grab', tag: 'GRAB', tagTone: 'crimson', desc: 'A lunge that goes through any guard. If you miss, you stand wide open.' },
  { slot: 'EXEC_HOLD', kbm: ['F'], altKbm: 'Shift', pad: ['B'], gesture: 'Hold', name: 'Caster Drift Bulldoze', tag: 'CHARGE', tagTone: 'gold', desc: 'Race through the room and ram whatever is in the way. Steer it left or right.' },
  { slot: 'OVERCLOCK_TAP', kbm: ['R'], altKbm: null, pad: ['LB'], gesture: 'Tap', name: '"More You Buy" Barrage', tag: 'FROM ABOVE', tagTone: '', desc: 'GPU crates rain down around them and cover a lot of floor.' },
  { slot: 'OVERCLOCK_HOLD', kbm: ['R'], altKbm: null, pad: ['LB'], gesture: 'Hold', name: 'Pneumatic Floor Quake', tag: 'YOUR BIGGEST', tagTone: 'gold', desc: 'Three rings that run across the whole floor. Takes long to come back.' },
];

const CANONICAL_P2_MOVES = [
  { slot: 'STRIKE_TAP', kbm: ['LMB'], altKbm: 'J', pad: ['RB'], gesture: 'Tap', name: '4x Phantom-Frame Combo', tag: 'QUICK COMBO', tagTone: 'cyan', desc: 'Three ghosts repeat every swing a moment later. Cools you down.' },
  { slot: 'STRIKE_HOLD', kbm: ['LMB'], altKbm: 'J', pad: ['RB'], gesture: 'Hold', name: 'Six-Wing Cooling Maelstrom', tag: 'ALL AROUND', tagTone: 'gold', desc: 'Your fans suck them in, then everything around you goes up.' },
  { slot: 'SLAM_TAP', kbm: ['RMB'], altKbm: 'K', pad: ['RT'], gesture: 'Tap', name: 'Wafer-Halberd Cross-Judgment', tag: 'HEAVY SLAM', tagTone: '', desc: 'Two huge slashes in an X. The cracks they leave erupt afterwards.' },
  { slot: 'SLAM_HOLD', kbm: ['RMB'], altKbm: 'K', pad: ['RT'], gesture: 'Hold', name: 'Thermal Throttling Floor', tag: 'WHOLE FLOOR', tagTone: 'crimson', desc: 'Parts of the floor heat up and erupt, wave after wave.' },
  { slot: 'KEYNOTE_TAP', kbm: ['Q'], altKbm: null, pad: ['X'], gesture: 'Tap', name: 'Prism-Core Orbital Sawblades', tag: 'STAYS UP', tagTone: 'cyan', desc: 'Six blades circle around you while you go on fighting.' },
  { slot: 'KEYNOTE_HOLD', kbm: ['Q'], altKbm: null, pad: ['X'], gesture: 'Hold', name: 'Ray-Traced Prism Cataclysm', tag: 'WHOLE ROOM', tagTone: 'cyan', desc: 'A beam breaks on crystals into a turning web of lasers.' },
  { slot: 'DEPLOY_TAP', kbm: ['E'], altKbm: null, pad: ['Y'], gesture: 'Tap', name: 'Rack-Scale Monolith Prison', tag: 'CAGE', tagTone: 'gold', desc: 'A ring of server racks rises around them and crashes inward.' },
  { slot: 'DEPLOY_HOLD', kbm: ['E'], altKbm: null, pad: ['Y'], gesture: 'Hold', name: 'Stock-Split Sky-Beam ("$10T")', tag: 'FROM ABOVE', tagTone: 'gold', desc: 'A beam from the sky that follows them. Candlesticks explode behind it.' },
  { slot: 'EXEC_TAP', kbm: ['F'], altKbm: 'Shift', pad: ['B'], gesture: 'Tap', name: 'Overclock Singularity Grab', tag: 'GRAB', tagTone: 'crimson', desc: 'You appear behind them and grab. Made for whoever runs off to drink.' },
  { slot: 'EXEC_HOLD', kbm: ['F'], altKbm: 'Shift', pad: ['B'], gesture: 'Hold', name: 'Bandwidth Blink Triple-Pierce', tag: 'LONG RANGE', tagTone: 'cyan', desc: 'Three teleport slashes straight through them. Steer it left or right.' },
  { slot: 'OVERCLOCK_TAP', kbm: ['R'], altKbm: null, pad: ['LB'], gesture: 'Tap', name: 'Matrix-Core Meteor Rain', tag: 'FROM ABOVE', tagTone: '', desc: 'Glowing cubes fall all over the room in three waves.' },
  { slot: 'OVERCLOCK_HOLD', kbm: ['R'], altKbm: null, pad: ['LB'], gesture: 'Hold', name: 'Sovereign Supernova', tag: 'YOUR BIGGEST', tagTone: 'gold', desc: 'Rings, spinning beams and a storm of glass. Takes long to come back.' },
];

const ORGANIZER_UTILITY_MOVES = [
  { kbm: '1', pad: 'D-Left', name: 'Mute All', desc: 'For 8 seconds the call learns nothing, and they forget most of what it told them.' },
  { kbm: '2', pad: 'D-Down', name: 'Share Slide', desc: 'They all have to look at your slide, and it shakes their nerve.' },
  { kbm: '3', pad: 'D-Right', name: 'Record Call', desc: 'On or off. The call learns your attacks faster, you cool down faster.' },
  { kbm: 'T', pad: 'D-Up', name: 'Keynote Taunt', desc: 'Provokes careful employees into attacking, and cools you down.' },
];

// ---------------------------------------------------------------------------
// CANONICAL 18 Q4 KPI ACHIEVEMENTS (1:1 fallback matching src/core/progression.js)
// ---------------------------------------------------------------------------
export const CANONICAL_ACHIEVEMENTS = [
  { id: 'first_offboarding', title: 'Downsized', desc: 'Defeat your first employee on the WorkLink call.', tier: 'bronze', glyph: 'I', secret: false, maxProgress: 1 },
  { id: 'overclocked_ascension', title: 'The More You Buy...', desc: 'Reach your second form for the first time.', tier: 'bronze', glyph: 'II', secret: false, maxProgress: 1 },
  { id: 'only_one_here', title: "You're The Only One Here", desc: 'Beat all ten employees in one run.', tier: 'gold', glyph: '1', secret: false, maxProgress: 1 },
  { id: 'roll_catch_specialist', title: 'Roll-Catch Specialist', desc: 'Change your timing and catch a roll with it.', tier: 'silver', glyph: '✦', secret: false, maxProgress: 1 },
  { id: 'ood_distribution_shift', title: 'OOD Distribution Shift', desc: 'Hit Sora or a veteran with an attack the call has not seen yet.', tier: 'silver', glyph: '❖', secret: false, maxProgress: 1 },
  { id: 'fake_heal_bluff_called', title: 'Fake-Heal Bluff Called', desc: 'Hit a veteran who only pretends to drink.', tier: 'silver', glyph: '☕', secret: false, maxProgress: 1 },
  { id: 'full_keynote', title: 'Full Keynote Demo', desc: 'Land 12 distinct boss attacks in a single run.', tier: 'silver', glyph: '12', secret: false, maxProgress: 12 },
  { id: 'no_cheese_ceo', title: 'Diversified Portfolio', desc: 'Beat Employee #06+ without repeating any attack twice in a row.', tier: 'gold', glyph: '≠', secret: false, maxProgress: 1 },
  { id: 'oven_fresh', title: 'Fresh Out of the Oven', desc: 'Finish an employee with The Oven Pull or Kitchen Oven blast.', tier: 'bronze', glyph: '♨', secret: false, maxProgress: 1 },
  { id: 'take_this_offline', title: "Let's Take This Offline", desc: 'Finish an employee with a grab.', tier: 'bronze', glyph: '✋', secret: false, maxProgress: 1 },
  { id: 'wardrobe_malfunction', title: 'Identical Replacement', desc: 'Smash the Jacket Vault and swap into an identical black leather jacket.', tier: 'silver', glyph: 'J', secret: true, maxProgress: 1 },
  { id: 'property_damage_exceeds_severance', title: 'Property Damage Exceeds Severance', desc: 'Wreck 80%+ of The Prism Penthouse in a single run.', tier: 'silver', glyph: '80', secret: false, maxProgress: 80 },
  { id: 'unchained', title: 'Unchained', desc: "Snap Quinn Hale's Red-Tape Tether Chains mid-fight.", tier: 'silver', glyph: '⛓', secret: true, maxProgress: 1 },
  { id: 'audit_passed', title: 'Compliant Enough', desc: 'Defeat Secret Boss A: Quinn Hale (Compliance Auditor).', tier: 'gold', glyph: 'A', secret: true, maxProgress: 1 },
  { id: 'janitorial_dispute', title: 'Outsourced Facilities', desc: 'Defeat Secret Boss B: Hank (Building Ops, 18 yrs).', tier: 'gold', glyph: 'B', secret: true, maxProgress: 1 },
  { id: 'box_head_dethroned', title: 'Box-Head Dethroned', desc: 'Defeat Secret Boss C: Kyle from Night-Shift QA.', tier: 'gold', glyph: 'C', secret: true, maxProgress: 1 },
  { id: 'acting_ceo_evicted', title: 'Acting CEO Evicted', desc: 'Defeat the Usurper who took your chair on the previous run.', tier: 'silver', glyph: '♛', secret: false, maxProgress: 1 },
  { id: 'ten_quarters', title: 'Decade of Disruption', desc: 'Reach Run 10 and face its unique QA Speedrunner surprise.', tier: 'gold', glyph: 'Q10', secret: false, maxProgress: 10 },
];

const ACHIEVEMENT_GLYPHS = Object.fromEntries(CANONICAL_ACHIEVEMENTS.map((a) => [a.id, a.glyph]));

// ---------------------------------------------------------------------------
// RUN 1-10+ ESCALATION TIMELINE (Synced 1:1 with src/core/progression.js)
// ---------------------------------------------------------------------------
const RUN_MILESTONES = [
  { run: 1, id: 'first_all_hands', title: 'The Original Call', desc: 'Ten employees, one after another.' },
  { run: 2, id: 'acting_ceo_vod_review', title: 'All-Hands VOD Review & Acting CEO', desc: 'Whoever beat you last comes back in your jacket, and everybody has studied your favorite attack.' },
  { run: 3, id: 'compliance_audit', title: 'Unscheduled Compliance Audit', desc: 'Quinn from Compliance takes the elevator after the third fight.' },
  { run: 4, id: 'q2_reorg_loadouts', title: 'Q2 Re-Org Loadouts', desc: 'A new order, and Priya, Toby and Elena fight differently.' },
  { run: 5, id: 'board_emergency_session', title: 'Board Emergency Session', desc: 'Darius, Sora and Gideon fight differently, and the call learns faster.' },
  { run: 6, id: 'facilities_lockdown', title: 'Facilities Lockdown', desc: 'Hank from Building Ops comes up after the fifth fight, with his floor buffer.' },
  { run: 7, id: 'thermal_throttle_crisis', title: 'Thermal Throttle Crisis', desc: 'Emergency lighting, and pipes in the floor that surge in turns.' },
  { run: 8, id: 'founders_rev1_prototype', title: "Founder's Rev-1.0 Prototype", desc: 'Maren brings the first prototype, and you overclock earlier, at 65% health.' },
  { run: 9, id: 'hostile_board_takeover', title: 'Hostile Board Takeover', desc: 'The senior staff have watched the tapes: they know the attack you use most.' },
  { run: 10, id: 'qa_ticket_0001', title: 'TICKET #0001: WONTFIX', desc: 'Kyle from Night-Shift QA joins the call, with a stopwatch.' },
];

const BOARD_DIRECTIVES = [
  { key: 'allInnerVeterans', title: 'All-Inner Alt Builds', desc: 'Every eligible employee deploys their awakened Inner / Alt Build moveset from Fight #1.' },
  { key: 'thermalCrisisAlways', title: 'Permanent Thermal Crisis', desc: 'Penthouse thermal conduits & Cryo-Thermoses stay active on every fight.' },
  { key: 'secretGauntletRush', title: 'Secret Boss Gauntlet', desc: 'Unscheduled calendar invite: Quinn Hale, Hank, Rev-1.0 Maren & Kyle in one run.' },
];

// 5 Earnable "Identical" Leather Jacket Finishes + 4 Penthouse Desk Trophies (synced with @10 career-echoes.js)
const WARDROBE_JACKETS = [
  { id: 'classic_biker', name: "KeyPulse '26 Matte Biker", hint: 'Default executive wardrobe', rule: 'always', leather: '#101216', accent: '#4CFF1A', sheen: 'Matte Calfskin' },
  { id: 'foundry_chrome', name: "KeyPulse '25 Titanium Weave", hint: 'Ascend into Phase 2: Silicon Seraph once', rule: 'phase2', leather: '#151c24', accent: '#66FFDD', sheen: 'Brushed Titanium' },
  { id: 'audit_gold', name: 'Section-4B Audit-Proof Croc', hint: 'Defeat Secret Boss A (Quinn Hale)', rule: 'secret_auditor', leather: '#17150e', accent: '#FFD700', sheen: 'Gold-Stitch Croc' },
  { id: 'waxed_mirror', name: "Hank's 18-Yr Mirror Wax", hint: 'Defeat Secret Boss B (Hank, Building Ops)', rule: 'secret_hank', leather: '#090c12', accent: '#00FFE5', sheen: 'High-Gloss Mirror' },
  { id: 'speedrun_prism', name: 'VTX-9090 Box-Edition Prism', hint: 'Win a full Campaign OR defeat Secret Boss C (Kyle)', rule: 'victory_or_kyle', leather: '#14111f', accent: '#FFDF55', sheen: 'Iridescent Prism' },
];

const DESK_TROPHIES = [
  { id: 'trophy_quinn_gavel', title: 'Policy Gavel & Red-Tape', key: 'emp_11_auditor', desc: 'Defeat Secret Boss A: Quinn Hale' },
  { id: 'trophy_hank_cone', title: 'Gleaming Wet-Floor Cone', key: 'emp_12_hank', desc: 'Defeat Secret Boss B: Hank' },
  { id: 'trophy_kyle_box', title: 'VTX-9090 Speedrun Box', key: 'emp_13_kyle', desc: 'Defeat Secret Boss C: Kyle (QA)' },
  { id: 'trophy_ten_trillion_wafer', title: '$10.0T Silicon Obelisk', key: 'victory', desc: 'Clear a full 10-employee Campaign' },
];

const PRACTICE_AI_PRESETS = [
  { id: 'normal', label: 'They Fight Normally', desc: 'Your opponent fights as in the real thing, and the call learns along.' },
  { id: 'panic_roller', label: 'They Keep Rolling', desc: 'For practicing the hold: let go of the button when their roll ends.' },
  { id: 'shield_turtle', label: 'They Keep Blocking', desc: 'For practicing the grab: tap F / B. It goes through any guard.' },
  { id: 'flask_healer', label: 'They Keep Drinking', desc: 'For practicing the laser: hold Q / X and end the coffee break.' },
  { id: 'sandbox_dummy', label: 'They Stand Still', desc: 'Hardly any dodging or attacking. Try out all 24 attacks in peace.' },
];

// ---------------------------------------------------------------------------
// HELPERS
// ---------------------------------------------------------------------------
function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatDuration(sec) {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

export function normalizeEmpId(raw) {
  if (!raw) return 'emp_01_devon';
  const s = String(raw).toLowerCase().trim();
  const undersc = s.replace(/-/g, '_');
  const byExact = CANONICAL_EMPLOYEES.find(
    (e) =>
      e.id === undersc ||
      e.hyphenId === s ||
      e.shortId === s ||
      e.shortId.replace(/-/g, '_') === undersc ||
      String(e.index) === s ||
      e.name.toLowerCase() === s
  );
  if (byExact) return byExact.id;
  if (s.includes('quinn') || s.includes('vera') || s.includes('auditor')) return 'emp_11_auditor';
  if (s.includes('hank') || s.includes('ops')) return 'emp_12_hank';
  if (s.includes('kyle') || s.includes('qa') || s.includes('box')) return 'emp_13_kyle';
  const numMatch = s.match(/0?(\d{1,2})/);
  if (numMatch) {
    const idx = Number(numMatch[1]);
    const byIdx = CANONICAL_EMPLOYEES.find((e) => e.index === idx);
    if (byIdx) return byIdx.id;
  }
  const partial = CANONICAL_EMPLOYEES.find((e) => s.includes(e.name.toLowerCase().split(' ')[0]));
  return partial ? partial.id : 'emp_01_devon';
}

function readLocalSaveFallback() {
  try {
    const raw = globalThis.localStorage?.getItem(SAVE_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore headless/storage errors */ }
  return null;
}

function writeLocalSaveFallback(patch) {
  try {
    const cur = readLocalSaveFallback() || {};
    const merged = { ...cur, ...patch };
    globalThis.localStorage?.setItem(SAVE_STORAGE_KEY, JSON.stringify(merged));
  } catch { /* ignore */ }
}

function ensureStylesheetLoaded() {
  if (typeof document === 'undefined') return;
  const existing = document.querySelector('link[data-menus-css], link[href*="menus.css"]');
  if (existing) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  try {
    link.href = new URL('./menus.css', import.meta.url).href;
  } catch {
    link.href = './src/ui/menus.css';
  }
  link.dataset.menusCss = '1';
  document.head.appendChild(link);
}

function hasUnlockAllParam() {
  try {
    const q = new URLSearchParams(window.location.search);
    return q.get('unlockAll') === '1' || q.get('unlockall') === '1';
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// ORIGINAL VECTOR ARTWORK (ZERO REAL LOGOS OR TRADEMARKS)
// ---------------------------------------------------------------------------
const SVG_VERDANT_PRISM = `
<svg class="om-brand-emblem" width="38" height="38" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <polygon points="24,3 44,38 4,38" stroke="#4CFF1A" stroke-width="2.4" fill="rgba(76,255,26,0.08)"/>
  <polygon points="24,11 36,33 12,33" stroke="#E6B84C" stroke-width="1.6" fill="rgba(230,184,76,0.07)"/>
  <polygon points="24,18 30,29 18,29" fill="#4CFF1A"/>
  <line x1="24" y1="3" x2="24" y2="18" stroke="#4CFF1A" stroke-width="1.4" opacity="0.7"/>
  <line x1="4" y1="38" x2="18" y2="29" stroke="#4CFF1A" stroke-width="1.4" opacity="0.7"/>
  <line x1="44" y1="38" x2="30" y2="29" stroke="#4CFF1A" stroke-width="1.4" opacity="0.7"/>
</svg>`;

const SVG_WORKLINK_HEX = `
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <polygon points="12,2 21,7 21,17 12,22 3,17 3,7" fill="#6264A7" stroke="#9AA0FF" stroke-width="1.4"/>
  <path d="M7.5 9L9.8 15.5L12 10.6L14.2 15.5L16.5 9" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

function buildGamepadDiagramSVG() {
  return `
<svg width="452" height="256" viewBox="0 0 452 256" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Standard Controller Layout">
  <g transform="translate(8,0)">
  <path d="M126 68 C100 68 82 88 74 128 C66 168 62 204 82 214 C99 222 118 198 134 176 L160 166 L260 166 L286 176 C302 198 321 222 338 214 C358 204 354 168 346 128 C338 88 320 68 294 68 L266 76 L154 76 Z" fill="#181D26" stroke="#445063" stroke-width="2"/>
  <rect x="108" y="49" width="48" height="14" rx="5" fill="#232A38" stroke="#4CFF1A" stroke-width="1.6"/>
  <rect x="264" y="49" width="48" height="14" rx="5" fill="#232A38" stroke="#4CFF1A" stroke-width="1.6"/>
  <path d="M116 32 L148 32 L152 46 L112 46 Z" fill="#271E26" stroke="#FF5D78" stroke-width="1.4"/>
  <path d="M272 32 L304 32 L308 46 L268 46 Z" fill="#232A38" stroke="#E6B84C" stroke-width="1.6"/>
  <circle cx="132" cy="112" r="18" fill="#10141B" stroke="#4CFF1A" stroke-width="1.8"/>
  <circle cx="132" cy="112" r="10" fill="#232B38"/>
  <text x="132" y="116" text-anchor="middle" fill="#EEF2F6" font-family="JetBrains Mono,monospace" font-size="9" font-weight="700">LS</text>
  <path d="M166 135 H176 V125 H186 V135 H196 V145 H186 V155 H176 V145 H166 Z" fill="#252C38" stroke="#7B83EB" stroke-width="1.4"/>
  <circle cx="246" cy="142" r="17" fill="#10141B" stroke="#00F0A8" stroke-width="1.6"/>
  <circle cx="246" cy="142" r="9" fill="#232B38"/>
  <text x="246" y="146" text-anchor="middle" fill="#EEF2F6" font-family="JetBrains Mono,monospace" font-size="9" font-weight="700">RS</text>
  <rect x="184" y="102" width="16" height="9" rx="4" fill="#2A3240" stroke="#94A3B8" stroke-width="1.1"/>
  <rect x="220" y="102" width="16" height="9" rx="4" fill="#2A3240" stroke="#94A3B8" stroke-width="1.1"/>
  <circle cx="292" cy="94" r="11" fill="#6E5212" stroke="#FFD35C" stroke-width="1.6"/>
  <text x="292" y="98" text-anchor="middle" fill="#FFF" font-family="JetBrains Mono,monospace" font-size="10" font-weight="700">Y</text>
  <circle cx="312" cy="112" r="11" fill="#781C2B" stroke="#FF5D78" stroke-width="1.6"/>
  <text x="312" y="116" text-anchor="middle" fill="#FFF" font-family="JetBrains Mono,monospace" font-size="10" font-weight="700">B</text>
  <circle cx="272" cy="112" r="11" fill="#1B4880" stroke="#5EA8FF" stroke-width="1.6"/>
  <text x="272" y="116" text-anchor="middle" fill="#FFF" font-family="JetBrains Mono,monospace" font-size="10" font-weight="700">X</text>
  <circle cx="292" cy="130" r="11" fill="#1E682B" stroke="#52E86B" stroke-width="1.6"/>
  <text x="292" y="134" text-anchor="middle" fill="#FFF" font-family="JetBrains Mono,monospace" font-size="10" font-weight="700">A</text>
  <line x1="112" y1="38" x2="62" y2="24" stroke="#FF5D78" stroke-width="1.2"/>
  <text x="2" y="20" fill="#FF7A90" font-family="JetBrains Mono,monospace" font-size="9.5" font-weight="700">LT · FEINT/CANCEL</text>
  <line x1="108" y1="56" x2="62" y2="56" stroke="#4CFF1A" stroke-width="1.2"/>
  <text x="2" y="59" fill="#4CFF1A" font-family="JetBrains Mono,monospace" font-size="9.5" font-weight="700">LB · OVERCLOCK</text>
  <line x1="114" y1="112" x2="54" y2="112" stroke="#4CFF1A" stroke-width="1.2"/>
  <text x="2" y="108" fill="#EEF2F6" font-family="JetBrains Mono,monospace" font-size="9" font-weight="700">LS · ROLL</text>
  <text x="2" y="120" fill="#9AA6B4" font-family="JetBrains Mono,monospace" font-size="8.5">&amp; STEER</text>
  <line x1="181" y1="155" x2="112" y2="232" stroke="#7B83EB" stroke-width="1.2"/>
  <text x="4" y="246" fill="#9FA7FF" font-family="JetBrains Mono,monospace" font-size="8.8" font-weight="700">D-PAD · ORG POWERS / TAUNT</text>
  <line x1="308" y1="38" x2="348" y2="24" stroke="#E6B84C" stroke-width="1.2"/>
  <text x="352" y="20" fill="#E6B84C" font-family="JetBrains Mono,monospace" font-size="9.5" font-weight="700">RT · SLAM</text>
  <line x1="312" y1="56" x2="348" y2="56" stroke="#4CFF1A" stroke-width="1.2"/>
  <text x="352" y="59" fill="#4CFF1A" font-family="JetBrains Mono,monospace" font-size="9.5" font-weight="700">RB · STRIKE</text>
  <line x1="323" y1="112" x2="348" y2="112" stroke="#FF5D78" stroke-width="1.2"/>
  <text x="352" y="96" fill="#FFD35C" font-family="JetBrains Mono,monospace" font-size="9" font-weight="700">Y · DEPLOY</text>
  <text x="352" y="114" fill="#FF7A90" font-family="JetBrains Mono,monospace" font-size="9" font-weight="700">B · GRAB/DRIFT</text>
  <text x="352" y="132" fill="#5EA8FF" font-family="JetBrains Mono,monospace" font-size="9" font-weight="700">X · KEYNOTE</text>
  <text x="352" y="150" fill="#52E86B" font-family="JetBrains Mono,monospace" font-size="9" font-weight="700">A · FEINT/OK</text>
  <line x1="246" y1="159" x2="262" y2="232" stroke="#00F0A8" stroke-width="1.2"/>
  <text x="220" y="246" fill="#00F0A8" font-family="JetBrains Mono,monospace" font-size="8.8" font-weight="700">RS · ORBIT / R3 · LOCK-ON</text>
  <text x="150" y="94" fill="#9AA6B4" font-family="JetBrains Mono,monospace" font-size="8.5">BACK: HELP · START: PAUSE</text>
  </g>
</svg>`;
}

function buildKbmDiagramSVG() {
  return `
<svg width="420" height="226" viewBox="0 0 420 226" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Keyboard and Mouse Layout">
  <rect x="10" y="22" width="286" height="178" rx="8" fill="#151A22" stroke="#364152" stroke-width="1.6"/>
  <rect x="20" y="34" width="34" height="24" rx="4" fill="#232B38" stroke="#64748B"/>
  <text x="37" y="50" text-anchor="middle" fill="#CBD5E1" font-family="JetBrains Mono,monospace" font-size="9" font-weight="700">ESC</text>
  <!-- 1-3 Organizer Privileges -->
  <g font-family="JetBrains Mono,monospace" font-size="8.5" font-weight="700" text-anchor="middle">
    <rect x="64" y="34" width="36" height="24" rx="4" fill="#242742" stroke="#7B83EB" stroke-width="1.3"/>
    <text x="82" y="45" fill="#FFF">1</text><text x="82" y="55" fill="#9FA7FF" font-size="6.2">MUTE</text>
    <rect x="105" y="34" width="36" height="24" rx="4" fill="#242742" stroke="#7B83EB" stroke-width="1.3"/>
    <text x="123" y="45" fill="#FFF">2</text><text x="123" y="55" fill="#9FA7FF" font-size="6.2">SLIDE</text>
    <rect x="146" y="34" width="36" height="24" rx="4" fill="#242742" stroke="#7B83EB" stroke-width="1.3"/>
    <text x="164" y="45" fill="#FFF">3</text><text x="164" y="55" fill="#9FA7FF" font-size="6.2">REC</text>
    <rect x="234" y="34" width="48" height="24" rx="4" fill="#1C222D" stroke="#475569"/>
    <text x="258" y="49" fill="#9AA6B4" font-size="8">H / F1</text>
  </g>
  <!-- TAB Q W E R T -->
  <rect x="20" y="66" width="40" height="32" rx="4" fill="#1B2330" stroke="#00F0A8" stroke-width="1.3"/>
  <text x="40" y="86" text-anchor="middle" fill="#00F0A8" font-family="JetBrains Mono,monospace" font-size="9" font-weight="700">TAB</text>
  <rect x="65" y="66" width="38" height="32" rx="4" fill="#172A3E" stroke="#5EA8FF" stroke-width="1.6"/>
  <text x="84" y="81" text-anchor="middle" fill="#FFF" font-family="JetBrains Mono,monospace" font-size="11" font-weight="700">Q</text>
  <text x="84" y="93" text-anchor="middle" fill="#7CC0FF" font-family="JetBrains Mono,monospace" font-size="6.8">KEYNOTE</text>
  <rect x="108" y="66" width="38" height="32" rx="4" fill="#1D3620" stroke="#4CFF1A" stroke-width="1.6"/>
  <text x="127" y="86" text-anchor="middle" fill="#FFF" font-family="JetBrains Mono,monospace" font-size="12" font-weight="700">W</text>
  <rect x="151" y="66" width="38" height="32" rx="4" fill="#3B2E14" stroke="#E6B84C" stroke-width="1.6"/>
  <text x="170" y="81" text-anchor="middle" fill="#FFF" font-family="JetBrains Mono,monospace" font-size="11" font-weight="700">E</text>
  <text x="170" y="93" text-anchor="middle" fill="#E6B84C" font-family="JetBrains Mono,monospace" font-size="6.8">DEPLOY</text>
  <rect x="194" y="66" width="38" height="32" rx="4" fill="#1E3824" stroke="#4CFF1A" stroke-width="1.6"/>
  <text x="213" y="81" text-anchor="middle" fill="#FFF" font-family="JetBrains Mono,monospace" font-size="11" font-weight="700">R</text>
  <text x="213" y="93" text-anchor="middle" fill="#4CFF1A" font-family="JetBrains Mono,monospace" font-size="6.8">OVERCLK</text>
  <rect x="237" y="66" width="45" height="32" rx="4" fill="#2A223A" stroke="#C084FC" stroke-width="1.4"/>
  <text x="259" y="81" text-anchor="middle" fill="#FFF" font-family="JetBrains Mono,monospace" font-size="11" font-weight="700">T</text>
  <text x="259" y="93" text-anchor="middle" fill="#D8B4FE" font-family="JetBrains Mono,monospace" font-size="6.8">TAUNT</text>
  <!-- A S D F -->
  <rect x="74" y="104" width="38" height="32" rx="4" fill="#1D3620" stroke="#4CFF1A" stroke-width="1.6"/>
  <text x="93" y="124" text-anchor="middle" fill="#FFF" font-family="JetBrains Mono,monospace" font-size="12" font-weight="700">A</text>
  <rect x="117" y="104" width="38" height="32" rx="4" fill="#1D3620" stroke="#4CFF1A" stroke-width="1.6"/>
  <text x="136" y="124" text-anchor="middle" fill="#FFF" font-family="JetBrains Mono,monospace" font-size="12" font-weight="700">S</text>
  <rect x="160" y="104" width="38" height="32" rx="4" fill="#1D3620" stroke="#4CFF1A" stroke-width="1.6"/>
  <text x="179" y="124" text-anchor="middle" fill="#FFF" font-family="JetBrains Mono,monospace" font-size="12" font-weight="700">D</text>
  <rect x="203" y="104" width="38" height="32" rx="4" fill="#3D1721" stroke="#FF4A68" stroke-width="1.6"/>
  <text x="222" y="119" text-anchor="middle" fill="#FFF" font-family="JetBrains Mono,monospace" font-size="11" font-weight="700">F</text>
  <text x="222" y="131" text-anchor="middle" fill="#FF7A90" font-family="JetBrains Mono,monospace" font-size="6.8">GRAB</text>
  <!-- SHIFT & SPACE -->
  <rect x="20" y="146" width="66" height="32" rx="4" fill="#3D1721" stroke="#FF4A68" stroke-width="1.3"/>
  <text x="53" y="160" text-anchor="middle" fill="#FFF" font-family="JetBrains Mono,monospace" font-size="9.5" font-weight="700">SHIFT</text>
  <text x="53" y="172" text-anchor="middle" fill="#FF7A90" font-family="JetBrains Mono,monospace" font-size="6.8">ALT GRAB</text>
  <rect x="94" y="146" width="154" height="32" rx="4" fill="#212836" stroke="#00F0A8" stroke-width="1.5"/>
  <text x="171" y="160" text-anchor="middle" fill="#FFF" font-family="JetBrains Mono,monospace" font-size="10" font-weight="700">SPACE (alt C)</text>
  <text x="171" y="172" text-anchor="middle" fill="#00F0A8" font-family="JetBrains Mono,monospace" font-size="7.2">FEINT CANCEL / HOLD TO SKIP</text>
  <!-- Mouse -->
  <rect x="312" y="34" width="96" height="156" rx="44" fill="#181E28" stroke="#445063" stroke-width="1.8"/>
  <path d="M360 34 L360 104 L312 104 L312 78 C312 52 334 34 360 34 Z" fill="#1E3A20" stroke="#4CFF1A" stroke-width="1.6"/>
  <path d="M360 34 L360 104 L408 104 L408 78 C408 52 386 34 360 34 Z" fill="#3A2D15" stroke="#E6B84C" stroke-width="1.6"/>
  <rect x="354" y="54" width="12" height="28" rx="6" fill="#0E1218" stroke="#00F0A8" stroke-width="1.4"/>
  <text x="335" y="88" text-anchor="middle" fill="#4CFF1A" font-family="JetBrains Mono,monospace" font-size="9" font-weight="700">LMB</text>
  <text x="385" y="88" text-anchor="middle" fill="#E6B84C" font-family="JetBrains Mono,monospace" font-size="9" font-weight="700">RMB</text>
  <text x="360" y="132" text-anchor="middle" fill="#EEF2F6" font-family="JetBrains Mono,monospace" font-size="8.2" font-weight="700">LMB/J · STRIKE</text>
  <text x="360" y="146" text-anchor="middle" fill="#E6B84C" font-family="JetBrains Mono,monospace" font-size="8.2" font-weight="700">RMB/K · SLAM</text>
  <text x="360" y="160" text-anchor="middle" fill="#00F0A8" font-family="JetBrains Mono,monospace" font-size="7.8">MMB · LOCK-ON</text>
  <text x="14" y="218" fill="#9AA6B4" font-family="JetBrains Mono,monospace" font-size="8.8">ESC / P: PAUSE · H: THIS PAGE · TAP: BASE MOVE · HOLD: STRONGER, DELAYED</text>
</svg>`;
}

// ---------------------------------------------------------------------------
// MENUS CONTROLLER
// ---------------------------------------------------------------------------
export class MenusController {
  /**
   * @param {HTMLElement|null} rootEl
   * @param {Object} [callbacks]
   */
  constructor(rootEl = null, callbacks = {}) {
    ensureStylesheetLoaded();

    this.callbacks = { ...callbacks };
    this.systems = {
      progression: callbacks.progression || null,
      input: callbacks.input || null,
      audio: callbacks.audio || null,
      eventBus: callbacks.eventBus || null,
      attacksP1: callbacks.attacksP1 || null,
      attacksP2: callbacks.attacksP2 || null,
      meetingTiles: callbacks.meetingTiles || null,
    };

    this.mountHost =
      rootEl ||
      (typeof document !== 'undefined' &&
        (document.getElementById('menus-root') ||
          document.getElementById('menu-layer') ||
          document.body)) ||
      null;

    this.root = null;
    this.activeScreen = 'none';
    this.returnScreen = 'main';
    this.inputMode = 'kbm';
    this.controlsDeviceTab = 'kbm';
    this.controlsPhaseTab = 1;
    this.achievementsTab = 'achievements';

    // Practice Mode state (Invincible Boss ALWAYS ON by default!)
    this.practiceConfig = {
      startPhase: 1,
      opponentId: 'emp_01_devon',
      invincible: true,
      aiBehavior: 'normal', // 'normal' | 'aggressive' | 'passive' | 'veteran'
      callLearningEnabled: true,
      phase2IntroMode: 'short', // 'short' | 'instant' | 'full'
      infiniteCooldowns: false,
    };

    // Runtime fight context (for Pause, Cinematic guard & Post-Match)
    this.fightContext = {
      mode: 'CAMPAIGN',
      runNumber: 1,
      phase: 1,
      employeeId: 'emp_01_devon',
      employeeName: 'Devon',
      employeeRole: 'Summer Intern',
      invincible: false,
      inCombat: false,
      inCinematic: false,
    };

    this.lastSummary = null;
    this.resetConfirmArmed = false;

    // Input grace timestamps (@99 QA guards!)
    this._screenOpenedAt = 0;
    this._cinematicEndedAt = 0;

    // Avatar cache (lazy-loaded from @76 meeting-tiles.js)
    this._avatarCache = new Map();
    this._avatarLoader = null;

    // Focus / Gamepad nav state
    this._focusIndex = 0;
    this._rafId = 0;
    this._padPrevButtons = [];
    this._padAxisHold = { dir: null, nextAt: 0 };
    this._unsubs = [];
    this._destroyed = false;

    if (typeof document !== 'undefined') {
      this._createDOM();
      this._bindGlobalListeners();
      this._tryLoadAvatarProvider();
      this._startGamepadPoll();
      this._applyInputModeAttr();
      try {
        window.__OVERCLOCKED_MENUS__ = this;
      } catch { /* ignore */ }
    }

    if (this.systems.eventBus) this.bindEventBus(this.systems.eventBus);
    this._wireInputSubscription();
  }

  // -------------------------------------------------------------------------
  // INTEGRATION & WIRING API
  // -------------------------------------------------------------------------
  setCallbacks(callbacks = {}) {
    this.callbacks = { ...this.callbacks, ...callbacks };
    return this;
  }

  attachSystems(systems = {}) {
    Object.assign(this.systems, systems);
    if (systems.eventBus) this.bindEventBus(systems.eventBus);
    if (systems.input) this._wireInputSubscription();
    if (systems.meetingTiles && typeof systems.meetingTiles.getEmployeeAvatarDataURL === 'function') {
      this._avatarLoader = systems.meetingTiles.getEmployeeAvatarDataURL;
    }
    if (systems.progression && typeof systems.progression.subscribe === 'function') {
      const u = systems.progression.subscribe(() => {
        if (this.activeScreen === 'main' || this.activeScreen === 'achievements') {
          this.refresh();
        }
      });
      if (typeof u === 'function') this._unsubs.push(u);
    }
    if (this.activeScreen !== 'none') this.refresh();
    return this;
  }

  _wireInputSubscription() {
    const inp = this.systems.input;
    if (!inp) return;
    if (inp.activeDevice) this.setInputMode(inp.activeDevice);
    if (typeof inp.onDeviceChange === 'function') {
      const u = inp.onDeviceChange((dev) => this.setInputMode(dev));
      if (typeof u === 'function') this._unsubs.push(u);
    }
  }

  bindEventBus(bus) {
    if (!bus || typeof bus.on !== 'function') return this;
    const on = (evt, fn) => {
      const off = bus.on(evt, fn);
      if (typeof off === 'function') this._unsubs.push(off);
    };

    // Device switching (dual event names from @13 input.js)
    on('input:deviceChange', (p) => this.setInputMode(typeof p === 'string' ? p : p?.device || p?.mode));
    on('input:deviceChanged', (p) => this.setInputMode(typeof p === 'string' ? p : p?.device || p?.mode));
    on('input:device', (p) => this.setInputMode(typeof p === 'string' ? p : p?.device || p?.mode));

    // While the fight holds the mouse, the browser keeps Escape for itself and only lets the mouse go: for the player that was "pause"
    on('input:pointerLockChanged', (p) => {
      if (p?.locked) this._mouseWasHeld = true;
      else if (this.activeScreen === 'none' && this._canOpenPauseNow()) this.showPause();
    });

    // Canonical src/contracts/events.js lifecycle events
    on('state:changed', (p) => this._handleGameStateEvent(p));
    on('state:change', (p) => this._handleGameStateEvent(p));
    on('game:state', (p) => this._handleGameStateEvent(p));

    on('cinematic:start', () => {
      this.fightContext.inCinematic = true;
    });
    on('cinematic:end', () => {
      this.fightContext.inCinematic = false;
      this._cinematicEndedAt = performance.now();
    });
    on('cinematic:skip', () => {
      this.fightContext.inCinematic = false;
      this._cinematicEndedAt = performance.now();
    });

    on('wave:started', (p) => {
      const empObj = p?.employee || p || {};
      const id = normalizeEmpId(empObj.id || p?.employeeId);
      const canon = this._getEmp(id);
      this.setFightContext({
        inCombat: true,
        inCinematic: false,
        employeeId: id,
        employeeName: empObj.name || canon.name,
        employeeRole: empObj.role || canon.role,
        phase: 1,
      });
    });

    on('fight:start', (p) => {
      if (!p) return;
      const id = normalizeEmpId(p.employeeId || p.id);
      const canon = this._getEmp(id);
      this.setFightContext({
        inCombat: true,
        inCinematic: false,
        employeeId: id,
        employeeName: p.employeeName || p.name || canon.name,
        employeeRole: p.employeeRole || p.role || canon.role,
        phase: p.phase || 1,
        mode: p.mode || (p.practice ? 'PRACTICE' : this.fightContext.mode),
        invincible: Boolean(p.invincible),
        runNumber: p.runNumber || this._getProgState().runNumber || 1,
      });
    });

    on('run:started', (p) => {
      if (!p) return;
      this.fightContext.mode = p.practice ? 'PRACTICE' : 'CAMPAIGN';
      if (p.runNumber) this.fightContext.runNumber = p.runNumber;
    });

    on('boss:phase2:start', () => {
      this.fightContext.phase = 2;
      if (this.activeScreen === 'pause') this.refresh();
    });
    on('boss:phase2', () => {
      this.fightContext.phase = 2;
      if (this.activeScreen === 'pause') this.refresh();
    });

    on('cinematic:victory-complete', (summary) => this.showVictoryActions(summary));
    on('cinematic:defeat-complete', (summary) => this.showDefeatActions(summary));
    on('meta:achievement', () => {
      if (this.activeScreen === 'achievements') this.refresh();
    });
    on('achievement:unlocked', () => {
      if (this.activeScreen === 'achievements') this.refresh();
    });
    return this;
  }

  _handleGameStateEvent(payload) {
    const state = String(
      typeof payload === 'string' ? payload : payload?.next || payload?.state || payload?.to || ''
    ).toUpperCase();
    if (!state) return;

    const cinematicStates = new Set(['OPENING', 'ENTRANCE', 'PHASE2_CINEMA', 'PHASE_SHIFT', 'FINISHER']);
    this.fightContext.inCinematic = cinematicStates.has(state);

    if (state === 'MENU' || state === 'TITLE') {
      this.fightContext.inCombat = false;
      this.fightContext.inCinematic = false;
      this.showMainMenu();
    } else if (state === 'PAUSED') {
      if (this.activeScreen === 'none') this.showPause(payload?.meta || payload?.context || this.fightContext);
    } else if (state === 'FIGHT' || state === 'COMBAT' || cinematicStates.has(state)) {
      this.fightContext.inCombat = state === 'FIGHT' || state === 'COMBAT';
      if (this.activeScreen !== 'none') this.hide();
    } else if (state === 'DEFEAT') {
      this.fightContext.inCombat = false;
      if (payload?.summary || payload?.meta?.summary) {
        this.showDefeatActions(payload.summary || payload.meta.summary);
      }
    } else if (state === 'VICTORY') {
      this.fightContext.inCombat = false;
      if (payload?.summary || payload?.meta?.summary) {
        this.showVictoryActions(payload.summary || payload.meta.summary);
      }
    }
  }

  async _tryLoadAvatarProvider() {
    if (this._avatarLoader) return;
    try {
      const mod = await import('./meeting-tiles.js');
      if (typeof mod.getEmployeeAvatarDataURL === 'function') {
        this._avatarLoader = mod.getEmployeeAvatarDataURL;
        if (this.activeScreen === 'main' || this.activeScreen === 'practice' || this.activeScreen === 'achievements') {
          this.refresh();
        }
      }
    } catch { /* fallback initials circle */ }
  }

  _getAvatarUrl(empId, size = 64) {
    const id = normalizeEmpId(empId);
    const key = `${id}:${size}`;
    if (this._avatarCache.has(key)) return this._avatarCache.get(key);
    if (this._avatarLoader) {
      try {
        const url = this._avatarLoader(id, size);
        if (url) {
          this._avatarCache.set(key, url);
          return url;
        }
      } catch { /* fallback */ }
    }
    return null;
  }

  _getEmp(empId) {
    const id = normalizeEmpId(empId);
    return CANONICAL_EMPLOYEES.find((e) => e.id === id) || CANONICAL_EMPLOYEES[0];
  }

  // -------------------------------------------------------------------------
  // UNIFIED PROGRESSION / SAVE ADAPTER (100% compatible with src/core/progression.js)
  // -------------------------------------------------------------------------
  _getProgState() {
    const prog = this.systems.progression;
    if (prog) {
      try {
        if (typeof prog.getState === 'function') {
          const st = prog.getState();
          if (st) return st;
        }
        if (typeof prog.getSave === 'function') {
          const sv = prog.getSave();
          if (sv) return this._normalizeRawSave(sv);
        }
      } catch { /* fallback */ }
    }
    const local = readLocalSaveFallback();
    return this._normalizeRawSave(local || {});
  }

  _normalizeRawSave(sv) {
    const runNumber = Number(sv.runNumber ?? (sv.runCount ? Number(sv.runCount) + 1 : 1)) || 1;
    const totalVictories = Number(sv.totalVictories ?? sv.victories ?? 0);
    const totalRuns = Number(sv.totalRuns ?? sv.completedRuns ?? sv.runCount ?? 0);
    const highestEmployeeIndex = Number(sv.highestEmployeeIndex ?? sv.bestEmployeeIndex ?? 0);
    const rawAch = sv.achievements || {};
    const achievements = CANONICAL_ACHIEVEMENTS.map((def) => {
      const entry = rawAch[def.id];
      const unlocked = typeof entry === 'object' && entry !== null ? Boolean(entry.unlocked) : Boolean(entry);
      const progress = typeof entry === 'object' && entry !== null ? Number(entry.progress || 0) : unlocked ? def.maxProgress : 0;
      return { ...def, unlocked, progress };
    });

    let secretsUnlocked = [];
    if (Array.isArray(sv.secretsUnlocked)) {
      secretsUnlocked = sv.secretsUnlocked.map(normalizeEmpId);
    } else if (sv.unlockedSecrets && typeof sv.unlockedSecrets === 'object') {
      secretsUnlocked = Object.entries(sv.unlockedSecrets)
        .filter(([, v]) => Boolean(v))
        .map(([k]) => normalizeEmpId(k));
    }

    let secretsDefeated = [];
    if (Array.isArray(sv.secretsDefeated)) {
      secretsDefeated = sv.secretsDefeated.map(normalizeEmpId);
    } else if (sv.defeatedSecrets && typeof sv.defeatedSecrets === 'object') {
      secretsDefeated = Object.entries(sv.defeatedSecrets)
        .filter(([, v]) => Boolean(v))
        .map(([k]) => normalizeEmpId(k));
    }

    return {
      runNumber,
      totalRuns,
      totalVictories,
      totalDefeats: Number(sv.totalDefeats ?? 0),
      highestEmployeeIndex,
      lastDefeatedBy: sv.lastDefeatedBy ? normalizeEmpId(sv.lastDefeatedBy) : null,
      achievements,
      secretsUnlocked,
      secretsDefeated,
      employeeRecords: sv.employeeRecords || {},
      boardDirectives: sv.boardDirectives || {
        allInnerVeterans: false,
        thermalCrisisAlways: false,
        secretGauntletRush: false,
      },
      archivedHabits: sv.archivedHabits || sv.careerStats || {},
      settings: this._normalizeSettings(sv.settings || {}),
    };
  }

  _normalizeSettings(raw = {}) {
    return {
      masterVol: Number(raw.masterVol ?? raw.masterVolume ?? 0.85),
      musicVol: Number(raw.musicVol ?? raw.musicVolume ?? 0.72),
      sfxVol: Number(raw.sfxVol ?? raw.sfxVolume ?? 0.90),
      voiceVol: Number(raw.voiceVol ?? raw.voiceVolume ?? 0.95),
      mouseSens: Number(raw.mouseSens ?? raw.mouseSensitivity ?? 1.0),
      invertY: Boolean(raw.invertY ?? false),
      shakeScale: Number(raw.shakeScale ?? 1.0),
      subtitles: raw.subtitles !== undefined ? Boolean(raw.subtitles) : true,
      skipSeenCinematics: Boolean(raw.skipSeenCinematics ?? false),
      alwaysFullPhase2: Boolean(raw.alwaysFullPhase2 ?? false),
      highQuality: raw.highQuality !== undefined ? Boolean(raw.highQuality) : true,
      controlPromptMode: raw.controlPromptMode || 'auto',
    };
  }

  _getSettings() {
    const st = this._getProgState();
    return this._normalizeSettings(st.settings || {});
  }

  /** Hands the settings to those who have to obey them: on every screen (so also at the start) and after every change */
  _applySettings(s = this._getSettings()) {
    try {
      this.systems.input?.setSettings?.({ mouseSensitivity: s.mouseSens, invertY: s.invertY, controlPromptMode: s.controlPromptMode });
      if (typeof window !== 'undefined') window.__GAME__?.cameraSystem?.setShakeScale?.(s.shakeScale);
      if (typeof document !== 'undefined') document.documentElement.dataset.subtitles = s.subtitles ? 'on' : 'off';
    } catch { /* ignore */ }
  }

  _updateSettings(patch) {
    const prog = this.systems.progression;
    const next = { ...this._getSettings(), ...patch };
    if (prog && typeof prog.updateSettings === 'function') {
      try { prog.updateSettings(patch); } catch { /* ignore */ }
    } else {
      const local = readLocalSaveFallback() || {};
      local.settings = next;
      writeLocalSaveFallback(local);
    }

    // Direct AudioManager bus sync (@88 src/audio/audio-manager.js)
    const audio = this.systems.audio;
    if (audio) {
      try {
        if (typeof audio.setMasterVolume === 'function') audio.setMasterVolume(next.masterVol);
        if (typeof audio.setBusVolume === 'function') {
          audio.setBusVolume('music', next.musicVol);
          audio.setBusVolume('sfx', next.sfxVol);
          audio.setBusVolume('ui', next.sfxVol);
          audio.setBusVolume('voice', next.voiceVol);
        }
      } catch { /* ignore */ }
    }

    this._applySettings(next);
    this._emit('settings:changed', next);
    this.callbacks.onSettingsChange?.(next);
    if (next.controlPromptMode === 'kbm' || next.controlPromptMode === 'gamepad') {
      this.setInputMode(next.controlPromptMode, true);
    }
  }

  _playUiSfx(kind) {
    try {
      const audio = this.systems.audio;
      if (audio) {
        if (typeof audio.playUI === 'function') audio.playUI(kind);
        else if (typeof audio.playWorkLinkSfx === 'function') {
          const map = {
            hover: 'ui_click',
            confirm: 'ui_click',
            back: 'ui_click',
            tab: 'ui_click',
            phase2: 'ui_phase_banner',
          };
          audio.playWorkLinkSfx(map[kind] || 'ui_click', { gain: kind === 'hover' ? 0.35 : 0.75 });
        } else if (typeof audio.playSfx === 'function') {
          audio.playSfx('ui_click', { gain: kind === 'hover' ? 0.35 : 0.75 });
        }
      }
      this.callbacks.onUiSound?.(kind);
    } catch { /* ignore */ }
  }

  _setMusicCue(cueName) {
    try {
      const audio = this.systems.audio;
      if (audio && typeof audio.setMusicState === 'function') {
        audio.setMusicState(cueName);
      }
    } catch { /* ignore */ }
  }

  _emit(evt, payload) {
    try {
      this.systems.eventBus?.emit?.(evt, payload);
    } catch { /* ignore */ }
  }

  _isInGraceWindow() {
    return performance.now() - this._screenOpenedAt < INPUT_GRACE_MS;
  }

  /** The menu is built behind the loading picture: until that is gone, nobody can mean it with a key or a button */
  _stillLoading() {
    if (this._loaded) return false;
    const splash = document.getElementById('boot-splash');
    this._loaded = !splash || splash.classList.contains('is-hidden');
    return !this._loaded;
  }

  /** The losing and winning screens come up while somebody may still be pressing Escape to skip the scene before them */
  _endScreenJustOpened() {
    return performance.now() - this._screenOpenedAt < 900;
  }

  _canOpenPauseNow() {
    // The engine knows whether a fight is running; between two employees and in a scene there is nothing to pause
    if (typeof this.callbacks.isFighting === 'function') {
      if (!this.callbacks.isFighting()) return false;
    } else if (!this.fightContext.inCombat || this.fightContext.inCinematic) {
      return false;
    }
    if (panelOpen() || document.body?.classList?.contains('photo-mode-active')) return false;
    if (performance.now() - this._cinematicEndedAt < CINEMATIC_PAUSE_COOLDOWN_MS) return false;
    return true;
  }

  // -------------------------------------------------------------------------
  // PUBLIC SCREEN API
  // -------------------------------------------------------------------------
  getActiveScreen() {
    return this.activeScreen;
  }

  isOpen() {
    return this.activeScreen !== 'none';
  }

  setFightContext(ctx = {}) {
    this.fightContext = { ...this.fightContext, ...ctx };
    if (this.activeScreen === 'pause') this.refresh();
  }

  setInputMode(mode, force = false) {
    const normalized = String(mode || '').toLowerCase().includes('pad') ? 'gamepad' : 'kbm';
    const pref = this._getSettings().controlPromptMode;
    if (!force && (pref === 'kbm' || pref === 'gamepad') && normalized !== pref) return;
    const changed = this.inputMode !== normalized;
    this.inputMode = normalized;
    this._applyInputModeAttr();
    if (changed) {
      this.controlsDeviceTab = normalized;
      if (this.activeScreen !== 'none') {
        this._syncDeviceIndicators();
        if (this.activeScreen === 'controls') this.refresh();
      }
    }
  }

  _applyInputModeAttr() {
    if (typeof document === 'undefined') return;
    document.documentElement.dataset.inputMode = this.inputMode;
    if (document.body) document.body.dataset.inputMode = this.inputMode;
  }

  showMainMenu() {
    this.returnScreen = 'main';
    this.resetConfirmArmed = false;
    this._setScreen('main');
    this._setMusicCue('menu');
  }

  showPractice(opts = {}) {
    if (opts.startPhase === 1 || opts.startPhase === 2) this.practiceConfig.startPhase = opts.startPhase;
    if (opts.opponentId || opts.employeeId) {
      this.practiceConfig.opponentId = normalizeEmpId(opts.opponentId || opts.employeeId);
    }
    if (typeof opts.invincible === 'boolean') this.practiceConfig.invincible = opts.invincible;
    this.returnScreen = ['pause', 'defeat', 'victory', 'none'].includes(this.activeScreen) ? this.activeScreen : 'main';
    this._setScreen('practice');
  }

  showControls(deviceTab = null, fromCombatPeek = false) {
    if (deviceTab === 'kbm' || deviceTab === 'gamepad') {
      this.controlsDeviceTab = deviceTab;
    } else {
      this.controlsDeviceTab = this.inputMode;
    }
    this.controlsPhaseTab = this.fightContext.phase === 2 && this.fightContext.inCombat ? 2 : this.controlsPhaseTab;
    this.returnScreen = fromCombatPeek ? 'combat' : this.activeScreen === 'pause' ? 'pause' : 'main';
    this._setScreen('controls');
    if (fromCombatPeek) {
      this.systems.audio?.setPaused?.(true);
      this.callbacks.onPause?.();
      this._emit('ui:pause_open', { screen: 'controls', peek: true });
    }
  }

  showAchievements(tab = 'achievements') {
    this.achievementsTab = tab === 'dossier' || tab === 'wardrobe' ? tab : 'achievements';
    this.returnScreen = this.activeScreen === 'pause' ? 'pause' : 'main';
    this._setScreen('achievements');
  }

  showSettings() {
    this.resetConfirmArmed = false;
    this.returnScreen = this.activeScreen === 'pause' ? 'pause' : 'main';
    this._setScreen('settings');
  }

  showPause(context = null) {
    if (context) this.setFightContext(context);
    if (this.activeScreen === 'pause') return;
    this.returnScreen = 'pause';
    this._setScreen('pause');
    this.systems.audio?.setPaused?.(true);
    this._emit('ui:pause_open', { screen: 'pause' });
    this.callbacks.onPause?.();
  }

  /** Direct 1-line hook for WorkLink Shell's red Leave button + Esc/START */
  togglePause() {
    if (this.activeScreen === 'pause') {
      this._resumeFromPause();
    } else if (this.activeScreen === 'none' && this._canOpenPauseNow()) {
      this.showPause();
    }
  }

  showDefeatActions(summary = null) {
    this.lastSummary = this._normalizeSummary(summary, 'defeat');
    this.returnScreen = 'defeat';
    this._setScreen('defeat');
  }

  showVictoryActions(summary = null) {
    this.lastSummary = this._normalizeSummary(summary, 'victory');
    this.returnScreen = 'victory';
    this._setScreen('victory');
  }

  showRunSummary(summary = null) {
    if (summary) this.lastSummary = this._normalizeSummary(summary, summary.outcome || 'defeat');
    if (!this.lastSummary) this.lastSummary = this._normalizeSummary({}, 'defeat');
    this._setScreen('summary');
  }

  /** Under a menu that fills the page the browser needn't draw the call, the chat and the cards: one sees them only as shadows, and they cost the most */
  _coverPage(screen) {
    if (typeof document === 'undefined') return;
    document.documentElement.toggleAttribute('data-page-covered', ['practice', 'controls', 'achievements', 'settings', 'summary'].includes(screen));
  }

  hide() {
    this.activeScreen = 'none';
    this._coverPage('none');
    this._applySettings();
    if (this.root) {
      this.root.classList.add('om-hidden');
      this.root.innerHTML = '';
    }
    this._emit('ui:menus_closed', {});
  }

  /** The page that's already open, drawn again: it stays where it was scrolled to and doesn't fade in a second time */
  refresh() {
    if (this.activeScreen === 'none' || !this.root) return;
    const SCROLLS = '.om-screen, .om-screen *', kept = [];
    this.root.querySelectorAll(SCROLLS).forEach((el, i) => { if (el.scrollTop || el.scrollLeft) kept.push([i, el.className, el.scrollTop, el.scrollLeft]); });
    this._renderActiveScreen();
    const now = this.root.querySelectorAll(SCROLLS);
    for (const [i, cls, top, left] of kept) {
      const el = now[i]?.className === cls ? now[i] : [...now].find((e) => e.className === cls);
      if (el) { el.scrollTop = top; el.scrollLeft = left; }
    }
    const screen = this.root.querySelector('.om-screen');
    if (screen) screen.style.animation = 'none';
  }

  destroy() {
    this._destroyed = true;
    if (this._rafId) cancelAnimationFrame(this._rafId);
    for (const u of this._unsubs) {
      try { u(); } catch { /* ignore */ }
    }
    this._unsubs = [];
    if (this._keyHandler && typeof window !== 'undefined') {
      window.removeEventListener('keydown', this._keyHandler, false);
    }
    if (this._mouseHandler && typeof window !== 'undefined') {
      window.removeEventListener('pointerdown', this._mouseHandler, true);
    }
    if (this.root && this.root.parentNode) {
      this.root.parentNode.removeChild(this.root);
    }
  }

  // -------------------------------------------------------------------------
  // INTERNAL RENDER PIPELINE
  // -------------------------------------------------------------------------
  _createDOM() {
    this.root = document.createElement('div');
    this.root.className = 'om-root om-hidden';
    this.root.setAttribute('data-testid', 'menus-root');
    this.mountHost.appendChild(this.root);
  }

  _setScreen(screen) {
    this.activeScreen = screen;
    this._focusIndex = 0;
    this._screenOpenedAt = performance.now();
    this._applySettings();
    if (!this.root) return;
    if (screen === 'none') {
      this.hide();
      return;
    }
    this.root.classList.remove('om-hidden');
    this._coverPage(screen);
    try {
      if (document.pointerLockElement && document.exitPointerLock) {
        document.exitPointerLock();
      }
    } catch { /* ignore */ }
    this._renderActiveScreen();
    const entries = this._getFocusables();
    const goOn = { pause: ['resume'], summary: ['rematch-instant', 'victory-next-run'] }[screen];
    const firstEntry = entries.findIndex((el) =>
      goOn ? goOn.includes(el.dataset.action) : el.dataset.action !== 'back' && el.dataset.action !== 'ach-tab'
    );
    if (firstEntry > 0) this._applyFocus(firstEntry, false);
    this._emit('ui:menu_screen', { screen });
    this.callbacks.onScreenChange?.(screen);
  }

  _renderActiveScreen() {
    if (!this.root) return;
    switch (this.activeScreen) {
      case 'main':
        this.root.innerHTML = this._tplMainMenu();
        break;
      case 'practice':
        this.root.innerHTML = this._tplPractice();
        break;
      case 'controls':
        this.root.innerHTML = this._tplControls();
        break;
      case 'achievements':
        this.root.innerHTML = this._tplAchievements();
        break;
      case 'settings':
        this.root.innerHTML = this._tplSettings();
        break;
      case 'pause':
        this.root.innerHTML = this._tplPause();
        break;
      case 'defeat':
        this.root.innerHTML = this._tplPostMatch('defeat');
        break;
      case 'victory':
        this.root.innerHTML = this._tplPostMatch('victory');
        break;
      case 'summary':
        this.root.innerHTML = this._tplRunSummary();
        break;
      default:
        this.root.innerHTML = '';
        return;
    }
    this._wireScreenInteractions();
    this._applyFocus(this._focusIndex, false);
    this._hintMoreBelow();
  }

  /** A page longer than its panel shows that it goes on below the edge */
  _hintMoreBelow() {
    const body = this.root?.querySelector('.om-modal-body');
    if (!body) return;
    const hint = document.createElement('div');
    hint.className = 'om-more-below';
    body.after(hint);
    const sync = () => hint.classList.toggle('om-on', body.scrollHeight - body.scrollTop - body.clientHeight > 12);
    body.addEventListener('scroll', sync, { passive: true });
    requestAnimationFrame(sync);
  }

  // -------------------------------------------------------------------------
  // TEMPLATES
  // -------------------------------------------------------------------------
  _glyph(kbmText, padText, padTone = '') {
    if (this.inputMode === 'gamepad') {
      const cls = padTone ? `om-pad om-pad-${padTone}` : 'om-pad';
      return `<span class="${cls}">${escapeHtml(padText)}</span>`;
    }
    return `<span class="om-key">${escapeHtml(kbmText)}</span>`;
  }

  /** The two keys that lead back: Escape, and one the browser never keeps for itself */
  _backGlyph(second = 'BACKSPACE') {
    const esc = this._glyph('ESC', 'B', 'b');
    return this.inputMode === 'gamepad' ? esc : `${esc} <span class="om-key">${second}</span>`;
  }

  /** On the losing and winning screens the way out is the main menu; the controller walks to that button */
  _endMenuGlyph() {
    return this.inputMode === 'gamepad' ? '' : this._backGlyph();
  }

  _tplMainMenu() {
    const st = this._getProgState();
    const runNum = Math.max(1, Number(st.runNumber || 1));
    const achList = Array.isArray(st.achievements) ? st.achievements : [];
    const achCount = achList.filter((a) => a.unlocked).length;
    const achTotal = achList.length || CANONICAL_ACHIEVEMENTS.length;
    const isGamepad = this.inputMode === 'gamepad';
    const esc = st.escalation || RUN_MILESTONES[Math.min(runNum - 1, RUN_MILESTONES.length - 1)];

    const runLabel = runNum === 1 ? 'START ALL-HANDS' : `START RUN #${runNum} — ALL-HANDS`;
    const runSub =
      runNum === 1
        ? 'Announce the layoffs. Then beat all ten to keep your chair.'
        : `${esc.title || esc.runEventTitle} · ${esc.subtitle || esc.runEventSummary || esc.desc || ''}`;

    const valuation = (4.2 + (st.totalVictories || 0) * 1.15).toFixed(2);
    const waitingThumbs = CANONICAL_EMPLOYEES.slice(0, 6)
      .map((emp) => {
        const av = this._getAvatarUrl(emp.id, 48);
        return `<div class="om-wl-mini-av" style="border-color:${emp.accent}66" title="${escapeHtml(emp.fullName)}">${
          av ? `<img src="${av}" alt="">` : escapeHtml(emp.initials)
        }</div>`;
      })
      .join('');

    const runStripText =
      (st.totalRuns || 0) === 0
        ? `<strong>$VRDT ALL-HANDS</strong> · 10 employees are waiting for the elevator · You are the boss`
        : `<strong>RUN #${runNum} READY</strong> · Victories: ${st.totalVictories || 0} · Furthest: fight ${st.highestEmployeeIndex || 0} of 10 · ${
            st.lastDefeatedBy ? `Acting CEO: ${escapeHtml(this._getEmp(st.lastDefeatedBy).name)}` : 'Chair Defended'
          }`;

    return `
      <div class="om-screen om-main-screen om-active" data-screen="main">
        <div class="om-main-left">
          <div>
            <div class="om-brand-row">
              ${SVG_VERDANT_PRISM}
              <div class="om-brand-meta">
                <span class="om-brand-name">Verdant Silicon · The Prism Penthouse</span>
                <span class="om-ticker-pill">
                  <span class="om-ticker-dot"></span>
                  <span>$VRDT $${valuation}T</span>
                  <span class="om-ticker-sep">|</span>
                  <span>▲ +4.2% AFTER HOURS</span>
                </span>
              </div>
            </div>

            <div class="om-title-block">
              <h1 class="om-title-main">OVERCLOCKED</h1>
              <div class="om-title-rule"></div>
              <p class="om-title-sub">THE LAST ALL-HANDS</p>
              <p class="om-title-hook">
                You just laid off the entire company on the call. Now they're riding the elevator up to your chair—one by one.
              </p>
            </div>

            <nav class="om-nav-stack" aria-label="Main Menu">
              <button class="om-nav-btn om-primary" data-focusable data-action="start-run" data-testid="menu-start-run" id="btn-start-game">
                <span class="om-nav-btn-text">
                  <span class="om-nav-label">${escapeHtml(runLabel)}</span>
                  <span class="om-nav-sub">${escapeHtml(runSub)}</span>
                </span>
                <span class="om-nav-badge">${runNum === 1 ? 'PLAY' : `RUN #${runNum}`}</span>
              </button>

              <button class="om-nav-btn" data-focusable data-action="open-practice" data-testid="menu-open-practice" id="btn-practice-mode">
                <span class="om-nav-btn-text">
                  <span class="om-nav-label">Practice Mode</span>
                  <span class="om-nav-sub">You can't die · First or second form · Any opponent</span>
                </span>
                <span class="om-nav-badge">TRAINING</span>
              </button>

              <button class="om-nav-btn" data-focusable data-action="open-controls" data-testid="menu-open-controls">
                <span class="om-nav-btn-text">
                  <span class="om-nav-label">Controls &amp; Moveset</span>
                  <span class="om-nav-sub">Every key, all 24 attacks, and how to win</span>
                </span>
                <span class="om-nav-badge">${isGamepad ? 'GAMEPAD' : 'KB + M'}</span>
              </button>

              <button class="om-nav-btn" data-focusable data-action="open-achievements" data-testid="menu-open-achievements">
                <span class="om-nav-btn-text">
                  <span class="om-nav-label">Dossier &amp; Achievements</span>
                  <span class="om-nav-sub">Your records, your opponents, what later runs bring</span>
                </span>
                <span class="om-nav-badge">${achCount} / ${achTotal}</span>
              </button>

              <button class="om-nav-btn" data-focusable data-action="open-settings" data-testid="menu-open-settings">
                <span class="om-nav-btn-text">
                  <span class="om-nav-label">Settings</span>
                  <span class="om-nav-sub">Sound, camera, subtitles</span>
                </span>
                <span class="om-nav-badge">OPTIONS</span>
              </button>
            </nav>
          </div>

          <div class="om-main-footer">
            <div class="om-run-status-strip">${runStripText}</div>
            <div class="om-input-legend" data-legend-bar>
              <span class="om-legend-item">${this._glyph('W/S / ↑↓', 'LS / D-PAD')} Navigate</span>
              <span class="om-legend-item">${this._glyph('ENTER', 'A', 'a')} Select</span>
              <span class="om-legend-item">${this._glyph('P', 'Y', 'y')} Quick Practice</span>
              <span class="om-legend-item">${this._glyph('H', 'BACK')} Controls</span>
            </div>
          </div>
        </div>

        <div class="om-main-right">
          <div class="om-wl-lobby-pill">
            <div class="om-wl-lobby-top">
              <div class="om-wl-brand">${SVG_WORKLINK_HEX} <span>WorkLink</span></div>
              <span class="om-wl-live-badge">● LOBBY LIVE</span>
            </div>
            <div class="om-wl-lobby-title">All-Hands: Strategic Restructuring</div>
            <div class="om-wl-lobby-sub">
              <span>10 participants waiting</span>
              <span>Organizer: Jett Mercer</span>
            </div>
            <div class="om-wl-avatar-strip">
              ${waitingThumbs}
              <span class="om-wl-mini-more">+4 more${runNum >= 10 ? ' +1 QA' : ''}</span>
            </div>
          </div>

          <div class="om-device-pill" data-device-indicator>
            <span class="om-device-pill-dot"></span>
            <span>INPUT: <strong>${isGamepad ? 'STANDARD CONTROLLER' : 'KEYBOARD + MOUSE'}</strong></span>
          </div>
        </div>
      </div>
    `;
  }

  _tplPractice() {
    const st = this._getProgState();
    const secretsSet = new Set((st.secretsUnlocked || []).map(normalizeEmpId));
    const unlockAll = hasUnlockAllParam() || (st.totalVictories || 0) >= 1;
    const isP2 = this.practiceConfig.startPhase === 2;

    const aiModes = PRACTICE_AI_PRESETS;
    const curAi = aiModes.find((m) => m.id === this.practiceConfig.aiBehavior) || aiModes[0];

    const empCards = CANONICAL_EMPLOYEES.map((emp) => {
      const unlocked = !emp.secret || unlockAll || secretsSet.has(emp.id);
      const selected = this.practiceConfig.opponentId === emp.id;
      const av = unlocked ? this._getAvatarUrl(emp.id, 64) : null;
      return `
        <button
          class="om-emp-card ${selected ? 'om-selected' : ''} ${emp.secret ? 'om-secret' : ''} ${unlocked ? '' : 'om-locked'}"
          ${unlocked ? 'data-focusable' : 'disabled'}
          data-action="select-practice-emp"
          data-emp-id="${emp.id}"
          data-testid="practice-employee-${emp.shortId}"
        >
          <div class="om-emp-head">
            <div class="om-emp-avatar" style="border-color:${unlocked ? emp.accent : '#333'}">
              ${unlocked ? (av ? `<img src="${av}" alt="">` : escapeHtml(emp.initials)) : '?'}
            </div>
            <div class="om-emp-id-block">
              <div class="om-emp-name-row">
                <span class="om-emp-name">${unlocked ? escapeHtml(emp.name) : '[CLASSIFIED]'}</span>
                <span class="om-emp-tenure">${unlocked ? escapeHtml(emp.tenure) : 'SECRET'}</span>
              </div>
              <div class="om-emp-role">${unlocked ? escapeHtml(emp.role) : 'Encounter in Campaign to unlock'}</div>
            </div>
          </div>
          <div class="om-emp-weapon">${unlocked ? escapeHtml(emp.weapon) : escapeHtml(emp.secretHint || 'Classified Loadout')}</div>
          <div class="om-emp-flaw">${unlocked ? escapeHtml(emp.flaw) : 'Unlock by triggering this hidden encounter in a live run.'}</div>
          ${
            unlocked
              ? `<div class="om-stat-bars">
                  <div class="om-stat-bar-row">
                    <div class="om-stat-bar-label"><span>Speed</span><span>${emp.stats.speed}</span></div>
                    <div class="om-stat-track"><div class="om-stat-fill" style="width:${emp.stats.speed}%"></div></div>
                  </div>
                  <div class="om-stat-bar-row">
                    <div class="om-stat-bar-label"><span>Learn</span><span>${emp.stats.learn}</span></div>
                    <div class="om-stat-track"><div class="om-stat-fill om-fill-gold" style="width:${emp.stats.learn}%"></div></div>
                  </div>
                </div>`
              : ''
          }
        </button>
      `;
    }).join('');

    const selEmp = this._getEmp(this.practiceConfig.opponentId);

    return `
      <div class="om-screen om-modal-backdrop om-active" data-screen="practice">
        <div class="om-modal ${isP2 ? 'om-phase2-theme' : ''}">
          <div class="om-modal-header">
            <div class="om-modal-title-group">
              <span class="om-modal-kicker">TRY EVERY ATTACK · YOU CAN'T DIE HERE</span>
              <h2 class="om-modal-title">PRACTICE MODE</h2>
            </div>
            <button class="om-close-btn" data-focusable data-action="back" data-testid="practice-back">
              ${this._backGlyph()} BACK
            </button>
          </div>

          <div class="om-modal-body">
            <div class="om-practice-phase-grid">
              <button
                class="om-phase-card ${!isP2 ? 'om-selected' : ''}"
                data-focusable
                data-action="select-practice-phase"
                data-phase="1"
                data-testid="practice-phase-1"
              >
                <div class="om-phase-card-head">
                  <span class="om-phase-tag">FROM FULL HEALTH · FIRST FORM</span>
                  ${!isP2 ? '<span class="om-phase-active-pill">SELECTED</span>' : ''}
                </div>
                <h3>Executive Rolly Chair</h3>
                <p>Jett on his rolling chair, with his first twelve attacks.</p>
              </button>

              <button
                class="om-phase-card om-phase2-card ${isP2 ? 'om-selected' : ''}"
                data-focusable
                data-action="select-practice-phase"
                data-phase="2"
                data-testid="practice-phase-2"
              >
                <div class="om-phase-card-head">
                  <span class="om-phase-tag">FROM HALF HEALTH · SECOND FORM</span>
                  ${isP2 ? '<span class="om-phase-active-pill">SELECTED</span>' : ''}
                </div>
                <h3>Mercer, Overclocked Singularity</h3>
                <p>The chair is in pieces, he flies on six wings and has twelve new attacks.</p>
              </button>
            </div>

            <div class="om-practice-opts">
              <button
                class="om-toggle-pill ${this.practiceConfig.invincible ? 'om-on' : ''}"
                data-focusable
                data-action="toggle-practice-invincible"
                data-testid="practice-toggle-invincible"
              >
                <span class="om-toggle-dot"></span>
                <span>You Can't Die: <strong>${this.practiceConfig.invincible ? 'ON' : 'OFF'}</strong></span>
              </button>

              <button
                class="om-toggle-pill ${this.practiceConfig.callLearningEnabled ? 'om-on' : ''}"
                data-focusable
                data-action="toggle-practice-learning"
                data-testid="practice-toggle-learning"
              >
                <span class="om-toggle-dot"></span>
                <span>The Call Learns: <strong>${this.practiceConfig.callLearningEnabled ? 'ON' : 'OFF'}</strong></span>
              </button>

              <button
                class="om-toggle-pill ${this.practiceConfig.infiniteCooldowns ? 'om-on' : ''}"
                data-focusable
                data-action="toggle-practice-cooldowns"
                data-testid="practice-toggle-cooldowns"
              >
                <span class="om-toggle-dot"></span>
                <span>Attacks Always Ready: <strong>${this.practiceConfig.infiniteCooldowns ? 'ON' : 'OFF'}</strong></span>
              </button>

              <button class="om-toggle-pill om-on" data-focusable data-action="cycle-practice-ai" data-testid="practice-cycle-ai">
                <span>${escapeHtml(curAi.label)}</span>
              </button>

              <div class="om-drill-note">${escapeHtml(curAi.label)}: ${escapeHtml(curAi.desc)}</div>
            </div>

            <div class="om-practice-section-label">
              <span>SELECT OPPONENT — CURRENT: ${escapeHtml(selEmp.fullName.toUpperCase())} (${escapeHtml(selEmp.role)})</span>
              <span>Practice changes nothing in your real game</span>
            </div>

            <div class="om-emp-grid">${empCards}</div>
          </div>

          <div class="om-modal-footer">
            <div class="om-input-legend">
              <span class="om-legend-item">${this._glyph('ARROWS / WASD', 'LS / D-PAD')} Pick</span>
              <span class="om-legend-item">${this._glyph('ENTER', 'A', 'a')} Select / Launch</span>
              <span class="om-legend-item">${this._backGlyph()} Back</span>
            </div>
            <div class="om-action-row">
              <button class="om-btn om-btn-emerald" data-focusable data-action="launch-practice-p1" data-testid="practice-start-p1">
                Start in First Form
              </button>
              <button class="om-btn om-btn-seraph" data-focusable data-action="launch-practice-p2" data-testid="practice-start-p2">
                Start in Second Form
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  _tplControls() {
    const isPadTab = this.controlsDeviceTab === 'gamepad';
    const phase = this.controlsPhaseTab;
    const moves = this._getResolvedMoveset(phase);

    const moveCards = moves
      .map((m) => {
        const glyphs = isPadTab
          ? m.pad.map((p) => `<span class="om-pad ${this._padToneClass(p)}">${escapeHtml(p)}</span>`).join(' + ')
          : m.kbm.map((k) => `<span class="om-key">${escapeHtml(k)}</span>`).join(' + ');
        const altBadge = !isPadTab && m.altKbm ? `<span style="opacity:0.65">(alt ${escapeHtml(m.altKbm)})</span>` : '';
        const extraClass = m.slot.startsWith('OVERCLOCK_HOLD')
          ? 'om-move-ult'
          : m.slot.startsWith('EXEC_TAP')
            ? 'om-move-grab'
            : '';
        const tagClass = m.tagTone ? `om-move-tag om-tag-${m.tagTone}` : 'om-move-tag';
        return `
          <div class="om-move-card ${extraClass}">
            <div class="om-move-top">
              <span class="om-move-name">${escapeHtml(m.name)}</span>
              <span class="${tagClass}">${escapeHtml(m.tag)}</span>
            </div>
            <div class="om-move-gesture">
              ${glyphs}
              <strong>${escapeHtml(m.gesture)}</strong>
              ${altBadge}
            </div>
            <div class="om-move-desc">${escapeHtml(m.desc)}</div>
          </div>
        `;
      })
      .join('');

    const orgHtml = ORGANIZER_UTILITY_MOVES.map((u) => {
      const g = isPadTab
        ? `<span class="om-pad om-pad-bumper">${escapeHtml(u.pad)}</span>`
        : `<span class="om-key">${escapeHtml(u.kbm)}</span>`;
      return `
        <div class="om-move-card" style="border-color:rgba(123,131,235,0.32)">
          <div class="om-move-top">
            <span class="om-move-name">${escapeHtml(u.name)}</span>
            <span class="om-move-tag" style="background:rgba(123,131,235,0.2);color:#aeb5ff">WORKLINK</span>
          </div>
          <div class="om-move-gesture">${g} <strong>Press</strong></div>
          <div class="om-move-desc">${escapeHtml(u.desc)}</div>
        </div>
      `;
    }).join('');

    return `
      <div class="om-screen om-modal-backdrop om-active" data-screen="controls">
        <div class="om-modal ${phase === 2 ? 'om-phase2-theme' : ''}">
          <div class="om-modal-header">
            <div class="om-modal-title-group">
              <span class="om-modal-kicker">SIX KEYS, TWO ATTACKS EACH: TAP IT OR HOLD IT</span>
              <h2 class="om-modal-title">CONTROLS &amp; MOVESET</h2>
            </div>

            <div class="om-modal-tabs">
              <button class="om-tab-btn ${!isPadTab ? 'om-tab-active' : ''}" data-focusable data-action="controls-device" data-device="kbm" data-testid="controls-tab-kbm">
                Keyboard + Mouse
              </button>
              <button class="om-tab-btn ${isPadTab ? 'om-tab-active' : ''}" data-focusable data-action="controls-device" data-device="gamepad" data-testid="controls-tab-gamepad">
                Standard Controller
              </button>
            </div>

            <button class="om-close-btn" data-focusable data-action="back" data-testid="controls-back">
              ${this._backGlyph()} ${this.returnScreen === 'combat' ? 'RESUME' : 'BACK'}
            </button>
          </div>

          <div class="om-modal-body">
            <div class="om-controls-layout">
              <div class="om-controls-left">
                <div class="om-diagram-card">
                  ${isPadTab ? buildGamepadDiagramSVG() : buildKbmDiagramSVG()}
                </div>

                <div class="om-primer-card">
                  <h4>How to Win as the Boss</h4>
                  <ul class="om-primer-list">
                    <li><strong>The goal:</strong> Beat all ten, one after another, and you keep the chair. For every new one you're back at full health.</li>
                    <li><strong>You can't dodge:</strong> Fill the floor with attacks instead. Rolling costs them stamina, and when their green bar is empty they can't roll.</li>
                    <li><strong>Hold to wait:</strong> Keep the button down and the swing waits. Let go when their roll ends: <strong>+25% damage</strong>.</li>
                    <li><strong>Feint (${isPadTab ? 'LT / A' : 'Space / C'}):</strong> Cancel a swing early, and they roll for nothing. The call learns what you repeat, so mix it up.</li>
                    <li><strong>Coffee and guards:</strong> Coffee heals them, so hit whoever drinks (${isPadTab ? 'X' : 'Q'}). A raised guard stops swings, so grab whoever blocks (${isPadTab ? 'B' : 'F'}).</li>
                    <li><strong>Heat:</strong> Attacks heat you up, the ${isPadTab ? 'RB' : 'LMB'} combo cools you. Over 75% you're 12% faster. At 100% you overheat and stand still for a second.</li>
                  </ul>
                </div>
              </div>

              <div class="om-controls-right">
                <div class="om-moveset-bar">
                  <div class="om-modal-tabs">
                    <button class="om-tab-btn ${phase === 1 ? 'om-tab-active' : ''}" data-focusable data-action="controls-phase" data-phase="1" data-testid="controls-phase-1">
                      First form · Chair (12)
                    </button>
                    <button class="om-tab-btn ${phase === 2 ? 'om-tab-active' : ''}" data-focusable data-action="controls-phase" data-phase="2" data-testid="controls-phase-2">
                      Second form · Overclocked Singularity (12)
                    </button>
                  </div>
                </div>

                <div class="om-moveset-grid">${moveCards}</div>

                <div class="om-practice-section-label" style="margin-top:8px">
                  <span>YOU ORGANIZE THIS MEETING: FOUR EXTRA POWERS</span>
                </div>
                <div class="om-moveset-grid">${orgHtml}</div>
              </div>
            </div>
          </div>

          <div class="om-modal-footer">
            <div class="om-input-legend">
              <span class="om-legend-item">${this._glyph('Q / E', 'LB / RB', 'bumper')} Switch Tabs</span>
              <span class="om-legend-item">${this._backGlyph()} ${this.returnScreen === 'combat' ? 'Resume Fight' : 'Back'}</span>
            </div>
            <div class="om-device-pill">
              <span class="om-device-pill-dot"></span>
              <span>ACTIVE INPUT: <strong>${this.inputMode === 'gamepad' ? 'GAMEPAD' : 'KB + M'}</strong> (auto-switches live)</span>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  _tplAchievements() {
    const st = this._getProgState();
    const achList =
      Array.isArray(st.achievements) && st.achievements.length > 0
        ? st.achievements
        : CANONICAL_ACHIEVEMENTS.map((a) => ({ ...a, unlocked: false, progress: 0 }));

    const unlockedCount = achList.filter((a) => a.unlocked).length;
    const pct = Math.round((unlockedCount / achList.length) * 100);
    const unlockAll = hasUnlockAllParam() || (st.totalVictories || 0) >= 1;
    const activeTab = this.achievementsTab;
    const isAchTab = activeTab === 'achievements';
    const isWardrobeTab = activeTab === 'wardrobe';

    let bodyHtml = '';
    if (isAchTab) {
      const cards = achList
        .map((ach) => {
          const unlocked = Boolean(ach.unlocked);
          const hideText = Boolean(ach.secret) && !unlocked;
          const glyph = ACHIEVEMENT_GLYPHS[ach.id] || (ach.tier === 'gold' ? '★' : '◆');
          const maxP = Number(ach.maxProgress || 1);
          const curP = Math.min(maxP, Number(ach.progress || (unlocked ? maxP : 0)));
          const tierCls = ach.tier === 'gold' ? 'om-tier-singularity' : '';
          const showBar = maxP > 1 && !unlocked && !hideText;
          return `
            <div class="om-ach-card ${unlocked ? 'om-unlocked' : ''} ${tierCls}" data-testid="achievement-${ach.id}">
              <div class="om-ach-icon">${unlocked ? escapeHtml(glyph) : '?'}</div>
              <div class="om-ach-content">
                <div class="om-ach-top">
                  <span class="om-ach-title">${hideText ? 'Classified Q4 KPI' : escapeHtml(ach.title)}</span>
                  <span class="om-ach-tier">${escapeHtml(String(ach.tier || 'bronze').toUpperCase())}</span>
                </div>
                <div class="om-ach-desc">${hideText ? 'Hidden feat — escalate across Runs 1–10+ and explore The Prism Penthouse.' : escapeHtml(ach.desc)}</div>
                ${
                  showBar
                    ? `<div class="om-ach-mini-bar">
                        <div class="om-ach-mini-track"><div class="om-ach-mini-fill" style="width:${Math.round((curP / maxP) * 100)}%"></div></div>
                        <span class="om-ach-mini-label">${curP}/${maxP}</span>
                      </div>`
                    : ''
                }
              </div>
            </div>
          `;
        })
        .join('');

      bodyHtml = `
        <div class="om-ach-summary-bar">
          <div class="om-ach-progress-wrap">
            <strong style="font-family:var(--om-font-mono);color:var(--om-emerald)">${unlockedCount} / ${achList.length}</strong>
            <div class="om-ach-progress-track"><div class="om-ach-progress-fill" style="width:${pct}%"></div></div>
            <span style="font-family:var(--om-font-mono);font-size:12px;color:var(--om-text-dim)">${pct}%</span>
          </div>
          <div style="font-size:12px;color:var(--om-text-dim)">
            Current Run: <strong style="color:#fff">#${st.runNumber || 1}</strong> · Victories: <strong style="color:var(--om-gold)">${st.totalVictories || 0}</strong> · Furthest fight: <strong style="color:var(--om-emerald)">#${st.highestEmployeeIndex || 0}/10</strong>
          </div>
        </div>
        <div class="om-ach-grid">${cards}</div>
      `;
    } else if (isWardrobeTab) {
      const echoes = typeof window !== 'undefined' ? window.__EXTRAS__?.careerEchoes : null;
      let equippedId = 'classic_biker';
      try {
        if (echoes?.data?.equippedJacketId) equippedId = echoes.data.equippedJacketId;
        else {
          const raw = globalThis.localStorage?.getItem('clean.overclocked_v1_echoes');
          if (raw) equippedId = JSON.parse(raw)?.equippedJacketId || 'classic_biker';
        }
      } catch { /* ignore */ }

      const secretsDefeatedSet = new Set((st.secretsDefeated || []).map(normalizeEmpId));
      const phase2Unlocked = Boolean(
        unlockAll ||
        achList.some((a) => a.id === 'overclocked_ascension' && a.unlocked) ||
        st.seenCinematics?.phase2_full ||
        st.seenCinematics?.phase2Full
      );

      const isJacketUnlocked = (j) => {
        if (unlockAll || j.rule === 'always') return true;
        if (j.rule === 'phase2') return phase2Unlocked;
        if (j.rule === 'secret_auditor') return secretsDefeatedSet.has('emp_11_auditor');
        if (j.rule === 'secret_hank') return secretsDefeatedSet.has('emp_12_hank');
        if (j.rule === 'victory_or_kyle') return (st.totalVictories || 0) >= 1 || secretsDefeatedSet.has('emp_13_kyle');
        return false;
      };

      const jacketCards = WARDROBE_JACKETS.map((j) => {
        const ok = isJacketUnlocked(j);
        const eq = equippedId === j.id;
        return `
          <button
            class="om-jacket-card ${eq ? 'om-equipped' : ''}"
            ${ok ? 'data-focusable' : 'disabled'}
            data-action="equip-jacket"
            data-jacket-id="${j.id}"
            data-testid="wardrobe-jacket-${j.id}"
          >
            <div class="om-jacket-swatch" style="background:linear-gradient(135deg, ${j.leather} 0%, #232833 55%, ${j.leather} 100%)">
              <span style="font-family:var(--om-font-mono);font-size:10px;color:${j.accent};z-index:1">${escapeHtml(j.sheen)}</span>
              ${eq ? '<span class="om-phase-active-pill" style="z-index:1">EQUIPPED</span>' : ''}
              <span class="om-jacket-accent-bar" style="background:${j.accent}"></span>
            </div>
            <div class="om-ach-title">${escapeHtml(j.name)}</div>
            <div class="om-ach-desc">${ok ? 'Black is the absence of choice. Click to equip live in The Prism Penthouse.' : `Locked: ${escapeHtml(j.hint)}`}</div>
          </button>
        `;
      }).join('');

      const trophyCards = DESK_TROPHIES.map((t) => {
        const ok = t.key === 'victory' ? (st.totalVictories || 0) >= 1 || unlockAll : secretsDefeatedSet.has(t.key) || unlockAll;
        return `
          <div class="om-trophy-card ${ok ? 'om-unlocked' : ''}">
            <span class="om-run-card-num" style="color:${ok ? 'var(--om-gold)' : 'var(--om-text-muted)'}">${ok ? '★ ON EXEC DESK' : 'LOCKED TROPHY'}</span>
            <span class="om-run-card-title">${escapeHtml(t.title)}</span>
            <span class="om-run-card-desc">${escapeHtml(t.desc)}</span>
          </div>
        `;
      }).join('');

      bodyHtml = `
        <div class="om-practice-section-label"><span>EXECUTIVE JACKET VAULT — 5 "IDENTICAL" BLACK LEATHER FINISHES</span><span>Applied Live to Jett Mercer &amp; Chair Trim</span></div>
        <div class="om-wardrobe-grid">${jacketCards}</div>
        <div class="om-practice-section-label"><span>PERSISTENT PENTHOUSE DESK TROPHIES</span><span>Displayed Permanently on North Executive Desk</span></div>
        <div class="om-trophy-grid">${trophyCards}</div>
      `;
    } else {
      const curRun = Math.max(1, Number(st.runNumber || 1));
      const secretsUnlockedSet = new Set((st.secretsUnlocked || []).map(normalizeEmpId));
      const secretsDefeatedSet = new Set((st.secretsDefeated || []).map(normalizeEmpId));
      const empRecs = st.employeeRecords || {};

      const rosterHtml = CANONICAL_EMPLOYEES.map((emp) => {
        const rec = empRecs[emp.id] || empRecs[emp.hyphenId] || {};
        const unlocked = !emp.secret || unlockAll || secretsUnlockedSet.has(emp.id);
        const defeated = emp.secret
          ? secretsDefeatedSet.has(emp.id) || (rec.defeated || 0) > 0
          : (st.highestEmployeeIndex || 0) >= emp.index || (rec.defeated || 0) > 0;
        const av = unlocked ? this._getAvatarUrl(emp.id, 64) : null;
        const recordMeta =
          unlocked && (rec.defeated || rec.defeatsTo)
            ? `W:${rec.defeated || 0} · L:${rec.defeatsTo || 0}${rec.bestTimeSec ? ` · Best ${formatDuration(rec.bestTimeSec)}` : ''}`
            : unlocked
              ? emp.flaw
              : 'Discover this hidden fight across Runs 1–10+.';
        return `
          <div class="om-emp-card ${defeated ? 'om-selected' : ''} ${emp.secret ? 'om-secret' : ''} ${unlocked ? '' : 'om-locked'}">
            <div class="om-emp-head">
              <div class="om-emp-avatar" style="border-color:${unlocked ? emp.accent : '#333'}">
                ${unlocked ? (av ? `<img src="${av}" alt="">` : escapeHtml(emp.initials)) : '?'}
              </div>
              <div class="om-emp-id-block">
                <div class="om-emp-name-row">
                  <span class="om-emp-name">${unlocked ? escapeHtml(emp.fullName) : '[REDACTED]'}</span>
                  <span class="om-emp-tenure">${defeated ? 'OFFBOARDED' : unlocked ? escapeHtml(emp.tenure) : 'LOCKED'}</span>
                </div>
                <div class="om-emp-role">${unlocked ? escapeHtml(emp.role) : 'Secret Encounter'}</div>
              </div>
            </div>
            <div class="om-emp-weapon">${unlocked ? escapeHtml(emp.weapon) : escapeHtml(emp.secretHint)}</div>
            <div class="om-emp-flaw">${escapeHtml(recordMeta)}</div>
          </div>
        `;
      }).join('');

      const timelineHtml = RUN_MILESTONES.map((m) => {
        const seen = curRun > m.run;
        const isCurrent = curRun === m.run;
        return `
          <div class="om-run-card ${seen ? 'om-run-seen' : ''} ${isCurrent ? 'om-run-current' : ''}">
            <span class="om-run-card-num">RUN ${m.run}${isCurrent ? ' · UP NEXT' : seen ? ' · EXPERIENCED' : ''}</span>
            <span class="om-run-card-title">${seen || isCurrent || unlockAll ? escapeHtml(m.title) : 'Classified Quarter Event'}</span>
            <span class="om-run-card-desc">${seen || isCurrent || unlockAll ? escapeHtml(m.desc) : 'Keep playing to unlock new fights, arena events, and hidden challengers.'}</span>
          </div>
        `;
      }).join('');

      const directives = st.boardDirectives || {};
      const directivesHtml = `
        <div class="om-directives-box">
          <div class="om-directives-head">
            <h4>Board Directives (extra rules, once you have won)</h4>
            <span style="font-family:var(--om-font-mono);font-size:11px;color:${unlockAll ? 'var(--om-gold)' : 'var(--om-text-muted)'}">
              ${unlockAll ? 'UNLOCKED — TOGGLE FOR NEXT CAMPAIGN RUN' : 'LOCKED — CLEAR ONE FULL RUN TO UNLOCK'}
            </span>
          </div>
          <div class="om-directives-grid">
            ${BOARD_DIRECTIVES.map((d) => {
              const on = Boolean(directives[d.key]);
              return `
                <button
                  class="om-directive-btn ${on ? 'om-on' : ''}"
                  ${unlockAll ? 'data-focusable' : 'disabled style="opacity:0.48;cursor:not-allowed"'}
                  data-action="toggle-directive"
                  data-directive="${d.key}"
                  data-testid="directive-${d.key}"
                >
                  <strong>${escapeHtml(d.title)} ${on ? '· ON' : ''}</strong>
                  <span>${escapeHtml(d.desc)}</span>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      `;

      const topMove = st.archivedHabits?.topP1AttackId || st.archivedHabits?.favoriteAttackId || 'None yet';

      bodyHtml = `
        <div class="om-practice-section-label"><span>WHO COMES UP (10 EMPLOYEES + 3 SECRET ONES)</span><span>Career Top Move: ${escapeHtml(topMove)}</span></div>
        <div class="om-emp-grid">${rosterHtml}</div>
        ${directivesHtml}
        <div class="om-practice-section-label" style="margin-top:18px"><span>WHAT EACH NEW RUN BRINGS</span><span>Next Run: #${curRun}</span></div>
        <div class="om-run-timeline">${timelineHtml}</div>
      `;
    }

    return `
      <div class="om-screen om-modal-backdrop om-active" data-screen="achievements">
        <div class="om-modal">
          <div class="om-modal-header">
            <div class="om-modal-title-group">
              <span class="om-modal-kicker">VERDANT SILICON EXECUTIVE RECORD</span>
              <h2 class="om-modal-title">DOSSIER &amp; ACHIEVEMENTS</h2>
            </div>

            <div class="om-modal-tabs">
              <button class="om-tab-btn ${isAchTab ? 'om-tab-active' : ''}" data-focusable data-action="ach-tab" data-tab="achievements" data-testid="tab-achievements">
                Q4 KPIs (${unlockedCount}/${achList.length})
              </button>
              <button class="om-tab-btn ${activeTab === 'dossier' ? 'om-tab-active' : ''}" data-focusable data-action="ach-tab" data-tab="dossier" data-testid="tab-dossier">
                Roster &amp; 10-Run Arc
              </button>
              <button class="om-tab-btn ${isWardrobeTab ? 'om-tab-active' : ''}" data-focusable data-action="ach-tab" data-tab="wardrobe" data-testid="tab-wardrobe">
                Jacket Vault (5)
              </button>
            </div>

            <button class="om-close-btn" data-focusable data-action="back" data-testid="achievements-back">
              ${this._backGlyph()} BACK
            </button>
          </div>

          <div class="om-modal-body">${bodyHtml}</div>

          <div class="om-modal-footer">
            <div class="om-input-legend">
              <span class="om-legend-item">${this._glyph('Q / E', 'LB / RB', 'bumper')} Switch Tab</span>
              <span class="om-legend-item">${this._backGlyph()} Back</span>
            </div>
            <span style="font-family:var(--om-font-mono);font-size:11px;color:var(--om-text-muted)">SAVED ON THIS COMPUTER</span>
          </div>
        </div>
      </div>
    `;
  }

  _tplSettings() {
    const s = this._getSettings();
    const pct = (v) => `${Math.round((Number(v) || 0) * 100)}%`;

    return `
      <div class="om-screen om-modal-backdrop om-active" data-screen="settings">
        <div class="om-modal" style="width:min(1060px,92vw)">
          <div class="om-modal-header">
            <div class="om-modal-title-group">
              <span class="om-modal-kicker">SYSTEM PREFERENCES · SAVED AUTOMATICALLY</span>
              <h2 class="om-modal-title">SETTINGS</h2>
            </div>
            <button class="om-close-btn" data-focusable data-action="back" data-testid="settings-back">
              ${this._backGlyph()} BACK
            </button>
          </div>

          <div class="om-modal-body">
            <div class="om-settings-grid">
              <div class="om-settings-group">
                <h3>Audio Mix</h3>
                ${this._tplSliderRow('masterVol', 'Master Volume', 'Overall game loudness', s.masterVol, 0, 1, 0.05, pct)}
                ${this._tplSliderRow('musicVol', 'Music', 'The music of both forms', s.musicVol, 0, 1, 0.05, pct)}
                ${this._tplSliderRow('sfxVol', 'Combat & Room SFX', 'Chair sparks, slams, glass & WorkLink pings', s.sfxVol, 0, 1, 0.05, pct)}
                ${this._tplSliderRow('voiceVol', 'Voices & Call Speech', 'Jett Mercer & Employee call lines', s.voiceVol, 0, 1, 0.05, pct)}
                <div class="om-setting-row" style="margin-top:8px;padding-top:12px;border-top:1px solid var(--om-border)">
                  <div class="om-setting-label">
                    <span>Sound Lab &amp; Jukebox</span>
                    <small>Listen to the music and the voices [Shift+J]</small>
                  </div>
                  <button class="om-btn" data-focusable data-action="open-jukebox" data-testid="setting-open-jukebox">
                    OPEN SOUND LAB
                  </button>
                </div>
              </div>

              <div class="om-settings-group">
                <h3>Camera, Accessibility &amp; Data</h3>
                ${this._tplSliderRow('mouseSens', 'Camera Speed', 'Mouse and right stick', s.mouseSens, 0.3, 2.0, 0.1, (v) => `${Number(v).toFixed(1)}x`)}
                ${this._tplSliderRow('shakeScale', 'Camera Shake', 'How much heavy blows shake the picture', s.shakeScale, 0, 1.5, 0.1, pct)}

                <div class="om-setting-row">
                  <div class="om-setting-label">
                    <span>Subtitles</span>
                    <small>Everything that's said, in writing</small>
                  </div>
                  <button class="om-toggle-pill ${s.subtitles ? 'om-on' : ''}" data-focusable data-action="toggle-setting" data-key="subtitles" data-testid="setting-subtitles">
                    <span class="om-toggle-dot"></span> ${s.subtitles ? 'ON' : 'OFF'}
                  </button>
                </div>

                <div class="om-setting-row">
                  <div class="om-setting-label">
                    <span>Second Form: Long Scene</span>
                    <small>The long change at half health every time, or only the first time</small>
                  </div>
                  <button class="om-toggle-pill ${s.alwaysFullPhase2 ? 'om-on' : ''}" data-focusable data-action="toggle-setting" data-key="alwaysFullPhase2" data-testid="setting-full-p2">
                    <span class="om-toggle-dot"></span> ${s.alwaysFullPhase2 ? 'EVERY TIME' : 'FIRST TIME'}
                  </button>
                </div>

                <div class="om-setting-row">
                  <div class="om-setting-label">
                    <span>Invert Camera Y-Axis</span>
                    <small>Vertical orbit direction</small>
                  </div>
                  <button class="om-toggle-pill ${s.invertY ? 'om-on' : ''}" data-focusable data-action="toggle-setting" data-key="invertY">
                    <span class="om-toggle-dot"></span> ${s.invertY ? 'INVERTED' : 'STANDARD'}
                  </button>
                </div>

                <div class="om-setting-row">
                  <div class="om-setting-label">
                    <span>Key Hints</span>
                    <small>Auto shows the keys of whatever you're using</small>
                  </div>
                  <button class="om-toggle-pill om-on" data-focusable data-action="cycle-prompt-mode" data-testid="setting-prompt-mode">
                    ${String(s.controlPromptMode || 'auto').toUpperCase()}
                  </button>
                </div>

                <div class="om-setting-row" style="margin-top:6px;padding-top:12px;border-top:1px solid var(--om-border)">
                  <div class="om-setting-label">
                    <span>Reset Campaign Save</span>
                    <small>Deletes your runs, achievements and secrets</small>
                  </div>
                  <button class="om-btn om-btn-danger" data-focusable data-action="reset-save" data-testid="setting-reset-save">
                    ${this.resetConfirmArmed ? 'CONFIRM WIPE?' : 'RESET SAVE'}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div class="om-modal-footer">
            <div class="om-input-legend">
              <span class="om-legend-item">${this._backGlyph()} Save &amp; Back</span>
            </div>
            <button class="om-btn om-btn-emerald" data-focusable data-action="back">Done</button>
          </div>
        </div>
      </div>
    `;
  }

  _tplSliderRow(key, label, sub, val, min, max, step, fmt) {
    return `
      <div class="om-setting-row">
        <div class="om-setting-label">
          <span>${escapeHtml(label)}</span>
          <small>${escapeHtml(sub)}</small>
        </div>
        <div class="om-slider-wrap">
          <input class="om-slider" data-focusable type="range" min="${min}" max="${max}" step="${step}" value="${val}" data-setting-slider="${key}" aria-label="${escapeHtml(label)}">
          <span class="om-slider-val" data-slider-val="${key}">${escapeHtml(fmt(val))}</span>
        </div>
      </div>
    `;
  }

  _tplPause() {
    const ctx = this.fightContext;
    const isPractice = String(ctx.mode).toUpperCase() === 'PRACTICE';
    const isP2 = ctx.phase === 2;
    const emp = this._getEmp(ctx.employeeId);

    return `
      <div class="om-screen om-pause-backdrop om-active" data-screen="pause">
        <div class="om-pause-card">
          <div class="om-pause-header">
            <div>
              <span class="om-modal-kicker">${isPractice ? 'PRACTICE MODE · CALL ON HOLD' : `RUN #${ctx.runNumber || 1} · CALL ON HOLD`}</span>
              <h2 class="om-pause-title">PAUSED</h2>
            </div>
            <span class="om-nav-badge" style="color:${isP2 ? 'var(--om-cyan)' : 'var(--om-emerald)'}">
              ${isP2 ? 'SECOND FORM' : 'FIRST FORM'}
            </span>
          </div>

          <div class="om-pause-context">
            <div>
              <div style="font-weight:700;color:#fff">vs. ${escapeHtml(ctx.employeeName || emp.fullName)}</div>
              <div style="font-size:11.5px;color:var(--om-text-dim)">${escapeHtml(ctx.employeeRole || emp.role)} · Tenure: ${escapeHtml(emp.tenure)}</div>
            </div>
            ${
              isPractice
                ? `<span class="om-phase-active-pill">${this.practiceConfig.invincible ? 'INVINCIBLE ON' : 'INVINCIBLE OFF'}</span>`
                : `<span style="font-family:var(--om-font-mono);font-size:11px;color:var(--om-gold)">LIVE ALL-HANDS</span>`
            }
          </div>

          <div class="om-pause-tip">
            <strong>EXECUTIVE BRIEF:</strong> ${escapeHtml(emp.counterTip)}
          </div>

          ${
            isPractice
              ? `
            <div class="om-pause-practice-bar">
              <span class="om-pause-practice-title">LIVE PRACTICE LAB CONTROLS</span>
              <div class="om-pause-practice-btns">
                <button class="om-btn ${isP2 ? 'om-btn-emerald' : 'om-btn-seraph'}" data-focusable data-action="${isP2 ? 'pause-switch-p1' : 'pause-switch-p2'}" data-testid="${isP2 ? 'pause-practice-p1' : 'pause-practice-p2'}">
                  ${isP2 ? 'Back to First Form' : 'Jump to Second Form'}
                </button>
                <button class="om-btn" data-focusable data-action="open-practice" data-testid="pause-practice-opponent">
                  Switch Opponent
                </button>
              </div>
              <button class="om-toggle-pill ${this.practiceConfig.invincible ? 'om-on' : ''}" style="justify-content:center" data-focusable data-action="pause-toggle-invincible" data-testid="pause-practice-invincible">
                <span class="om-toggle-dot"></span> You Can't Die: <strong>${this.practiceConfig.invincible ? 'ON' : 'OFF'}</strong>
              </button>
            </div>
          `
              : ''
          }

          <div class="om-pause-stack">
            <button class="om-btn om-btn-emerald" data-focusable data-action="resume" data-testid="pause-resume">
              ${this._backGlyph('P')} Resume Call
            </button>
            <button class="om-btn" data-focusable data-action="restart-fight" data-testid="pause-restart">
              ${isPractice ? 'Restart Fight' : 'Start Over from Employee #1'}
            </button>
            <button class="om-btn" data-focusable data-action="open-controls" data-testid="pause-controls">
              Controls &amp; Moveset
            </button>
            <button class="om-btn" data-focusable data-action="open-settings" data-testid="pause-settings">
              Settings
            </button>
            <div class="om-extras-strip">
              <button class="om-btn" data-focusable data-action="extra-photo" data-testid="pause-photo-mode">Photo${this.inputMode === 'gamepad' ? '' : ' [F9]'}</button>
              <button class="om-btn" data-focusable data-action="extra-replay" data-testid="pause-replay">Replay${this.inputMode === 'gamepad' ? '' : ' [F8]'}</button>
              <button class="om-btn" data-focusable data-action="extra-synergy" data-testid="pause-synergy">Combos${this.inputMode === 'gamepad' ? '' : ' [G]'}</button>
            </div>
            <button class="om-btn om-btn-danger" data-focusable data-action="quit-to-menu" data-testid="pause-main-menu">
              Leave Call (Main Menu)
            </button>
          </div>
        </div>
      </div>
    `;
  }

  _tplPostMatch(outcome) {
    const isVictory = outcome === 'victory';
    const sum = this.lastSummary || this._normalizeSummary({}, outcome);
    const st = this._getProgState();
    const nextRun = Math.max(Number(st.runNumber || 1), Number(sum.runNumber || 1) + 1);
    const defeatedByEmp = this._getEmp(sum.defeatedById || this.fightContext.employeeId);

    if (isVictory) {
      return `
        <div class="om-screen om-postmatch-screen om-active" data-screen="victory">
          <div class="om-postmatch-dock">
            <div class="om-postmatch-meta">
              <span><strong>HEADCOUNT OPTIMIZED</strong> · Run #${sum.runNumber} · ${sum.defeatedCount}/${sum.totalRoster} Cleared · Time ${formatDuration(sum.elapsedSec)}</span>
              <span style="color:var(--om-emerald);font-family:var(--om-font-mono)">$VRDT $${sum.finalValuation}T · RUN #${nextRun} UNLOCKED</span>
            </div>
            <div class="om-postmatch-buttons">
              <button class="om-btn om-btn-emerald" data-focusable data-action="victory-next-run" data-testid="victory-next-run">
                ${this._glyph('SPACE / ENTER', 'A', 'a')} Next Fiscal Quarter (Run #${nextRun})
              </button>
              <button class="om-btn" data-focusable data-action="open-summary" data-testid="victory-summary">
                Quarterly Performance Review
              </button>
              <button class="om-btn" data-focusable data-action="open-practice" data-testid="victory-practice">
                Practice Mode
              </button>
              <button class="om-btn" data-focusable data-action="quit-to-menu" data-testid="victory-main-menu">
                ${this._endMenuGlyph()} Main Menu
              </button>
            </div>
          </div>
        </div>
      `;
    }

    return `
      <div class="om-screen om-postmatch-screen om-active" data-screen="defeat">
        <div class="om-postmatch-dock om-defeat-dock">
          <div class="om-postmatch-meta">
            <span><strong>CHAIR TAKEN BY ${escapeHtml(defeatedByEmp.fullName.toUpperCase())}</strong> (${escapeHtml(defeatedByEmp.role)}) · Reached Fight #${sum.defeatedCount + 1}</span>
            <span style="color:var(--om-gold);font-family:var(--om-font-mono)">RUN #${nextRun}: ${escapeHtml(defeatedByEmp.name)} wears your jacket</span>
          </div>
          <div class="om-postmatch-buttons">
            <button class="om-btn om-btn-emerald" data-focusable data-action="rematch-instant" data-testid="rematch-instant" id="btn-rematch">
              ${this._glyph('SPACE / ENTER', 'A', 'a')} Rejoin Call — Instant Rematch
            </button>
            <button class="om-btn om-btn-seraph" data-focusable data-action="rematch-practice-opponent" data-testid="rematch-practice-opponent">
              Practice vs ${escapeHtml(defeatedByEmp.name)} (you can't die)
            </button>
            <button class="om-btn" data-focusable data-action="open-summary" data-testid="rematch-summary">
              Performance Review
            </button>
            <button class="om-btn" data-focusable data-action="quit-to-menu" data-testid="rematch-main-menu">
              ${this._endMenuGlyph()} Main Menu
            </button>
          </div>
        </div>
      </div>
    `;
  }

  _tplRunSummary() {
    const sum = this.lastSummary || this._normalizeSummary({}, 'defeat');
    const isWin = sum.outcome === 'victory';
    const nextRun = (sum.runNumber || 1) + 1;
    const nextMilestone = RUN_MILESTONES[Math.min(nextRun - 1, RUN_MILESTONES.length - 1)];

    let critique =
      'WorkLink Call Telemetry: Balanced keynote execution. Employees struggled to lock onto a single habit.';
    if (sum.topAttackShare >= 0.38 && sum.topAttackName) {
      critique = `WorkLink Call Telemetry: Observers flagged ${Math.round(sum.topAttackShare * 100)}% reliance on "${sum.topAttackName}". Senior staff adapted their dodge timings—mix in Feint Cancels (Space / LT) and Hold-Delays next quarter.`;
    } else if (sum.counterBaits >= 3) {
      critique = `WorkLink Call Telemetry: Brutal executive mind-games — ${sum.counterBaits} Call-Learning Counter-Baits landed. The chat thread is in shambles.`;
    } else if (sum.roomDestructionPct >= 55) {
      critique = `Facilities Memo: ${sum.roomDestructionPct}% of The Prism Penthouse is structural debris. Building Ops has opened an urgent ticket.`;
    }

    const newAchHtml =
      sum.newAchievements && sum.newAchievements.length > 0
        ? `<div style="margin-top:14px">
            <div class="om-practice-section-label"><span>Q4 KPIs UNLOCKED THIS QUARTER</span></div>
            <div style="display:flex;flex-wrap:wrap;gap:8px">
              ${sum.newAchievements
                .map((id) => {
                  const a = CANONICAL_ACHIEVEMENTS.find((x) => x.id === id);
                  return `<span class="om-phase-active-pill">${escapeHtml(a ? a.title : id)}</span>`;
                })
                .join('')}
            </div>
          </div>`
        : '';

    return `
      <div class="om-screen om-modal-backdrop om-active" data-screen="summary">
        <div class="om-modal" style="width:min(1080px,92vw)">
          <div class="om-modal-header">
            <div class="om-modal-title-group">
              <span class="om-modal-kicker">${isWin ? 'QUARTERLY EARNINGS REPORT · ALL-HANDS COMPLETE' : 'EXECUTIVE TRANSITION REPORT · CHAIR LOST'}</span>
              <h2 class="om-modal-title">RUN #${sum.runNumber} PERFORMANCE REVIEW</h2>
            </div>
            <button class="om-close-btn" data-focusable data-action="back" data-testid="summary-back">
              ${this._backGlyph()} BACK
            </button>
          </div>

          <div class="om-modal-body">
            <div class="om-summary-grid">
              <div class="om-metric-box">
                <span class="om-metric-label">Headcount Optimized</span>
                <span class="om-metric-value ${isWin ? 'om-val-emerald' : ''}">${sum.defeatedCount} / ${sum.totalRoster}</span>
              </div>
              <div class="om-metric-box">
                <span class="om-metric-label">Closing $VRDT Value</span>
                <span class="om-metric-value om-val-gold">$${sum.finalValuation}T</span>
              </div>
              <div class="om-metric-box">
                <span class="om-metric-label">Call Duration</span>
                <span class="om-metric-value">${formatDuration(sum.elapsedSec)}</span>
              </div>
              <div class="om-metric-box">
                <span class="om-metric-label">Second-Form Ascensions</span>
                <span class="om-metric-value">${sum.phase2Count}</span>
              </div>
              <div class="om-metric-box">
                <span class="om-metric-label">Rolls Caught</span>
                <span class="om-metric-value om-val-emerald">${sum.rollCatches}</span>
              </div>
              <div class="om-metric-box">
                <span class="om-metric-label">Call Counter-Baits</span>
                <span class="om-metric-value om-val-emerald">${sum.counterBaits}</span>
              </div>
              <div class="om-metric-box">
                <span class="om-metric-label">Heal Intercepts &amp; Grabs</span>
                <span class="om-metric-value">${sum.healPunishes} / ${sum.grabsLanded}</span>
              </div>
              <div class="om-metric-box">
                <span class="om-metric-label">Penthouse Wrecked</span>
                <span class="om-metric-value ${sum.roomDestructionPct >= 55 ? 'om-val-crimson' : ''}">${sum.roomDestructionPct}%</span>
              </div>
            </div>

            <div class="om-summary-critique">
              <div>${escapeHtml(critique)}</div>
              <div style="margin-top:8px;font-family:var(--om-font-mono);font-size:11.5px;color:var(--om-gold)">
                NEXT CALL PREVIEW (RUN #${nextRun}): ${escapeHtml(nextMilestone.title)} — ${escapeHtml(nextMilestone.desc)}
              </div>
            </div>
            ${newAchHtml}
          </div>

          <div class="om-modal-footer">
            <button class="om-btn" data-focusable data-action="quit-to-menu">Main Menu</button>
            <div class="om-action-row">
              ${
                !isWin
                  ? `<button class="om-btn om-btn-seraph" data-focusable data-action="rematch-practice-opponent">Practice vs ${escapeHtml(this._getEmp(sum.defeatedById).name)}</button>`
                  : ''
              }
              <button class="om-btn om-btn-emerald" data-focusable data-action="${isWin ? 'victory-next-run' : 'rematch-instant'}" data-testid="summary-rematch">
                ${isWin ? `Start Run #${nextRun}` : 'Instant Rematch'}
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  _getResolvedMoveset(phase) {
    const canonical = phase === 2 ? CANONICAL_P2_MOVES : CANONICAL_P1_MOVES;
    const reg = phase === 2 ? this.systems.attacksP2 : this.systems.attacksP1;
    if (!reg) return canonical;
    try {
      const list = typeof reg.getAll === 'function' ? reg.getAll() : Array.isArray(reg) ? reg : null;
      if (!list || list.length === 0) return canonical;
      return canonical.map((base) => {
        const match = list.find((a) => a && (a.slot === base.slot || a.slotKey === base.slot));
        if (!match) return base;
        return { ...base, name: match.displayName || match.name || base.name };
      });
    } catch {
      return canonical;
    }
  }

  _padToneClass(btn) {
    const b = String(btn).toUpperCase();
    if (b === 'A') return 'om-pad-a';
    if (b === 'B') return 'om-pad-b';
    if (b === 'X') return 'om-pad-x';
    if (b === 'Y') return 'om-pad-y';
    if (b === 'LB' || b === 'RB' || b === 'LT' || b === 'RT') return 'om-pad-bumper';
    return '';
  }

  _normalizeSummary(raw = {}, fallbackOutcome = 'defeat') {
    const s = raw || {};
    const st = this._getProgState();
    const defeatedCount = Number(s.defeatedCount ?? s.employeesDefeated ?? 0);
    const finalValuation = Number(s.finalValuation ?? globalThis.__MARKET__?.getEarningsSummary?.()?.closingCapT ?? (4.2 + defeatedCount * 0.58)).toFixed(2);
    return {
      outcome: s.outcome || fallbackOutcome,
      runNumber: Number(s.runNumber ?? st.runNumber ?? 1) || 1,
      defeatedCount,
      totalRoster: Number(s.totalRoster ?? 10),
      elapsedSec: Number(s.elapsedSec ?? s.durationSec ?? 0),
      phase2Count: Number(s.phase2Count ?? 0),
      damageDealt: Math.round(Number(s.damageDealt ?? 0)),
      rollCatches: Number(s.rollCatches ?? 0),
      counterBaits: Number(s.counterBaits ?? s.worklinkFeints ?? 0),
      healPunishes: Number(s.healPunishes ?? s.healIntercepts ?? 0),
      grabsLanded: Number(s.grabsLanded ?? 0),
      roomDestructionPct: Math.round(Number(s.roomDestructionPct ?? (s.destructionRatio ? s.destructionRatio * 100 : 0))),
      topAttackName: s.topAttackName || s.topAttackId || null,
      topAttackShare: Number(s.topAttackShare ?? 0),
      defeatedById: normalizeEmpId(s.defeatedById || s.defeatedBy || this.fightContext.employeeId),
      newAchievements: Array.isArray(s.newAchievements) ? s.newAchievements : [],
      finalValuation,
    };
  }

  // -------------------------------------------------------------------------
  // INTERACTION WIRING
  // -------------------------------------------------------------------------
  _wireScreenInteractions() {
    if (!this.root) return;
    const focusables = this._getFocusables();

    focusables.forEach((el, idx) => {
      el.addEventListener('pointerenter', () => {
        if (this._focusIndex !== idx) {
          this._applyFocus(idx, true);
        }
      });
      if (el.tagName === 'INPUT') return;
      el.addEventListener('click', (e) => {
        e?.preventDefault?.();
        this._handleActionElement(el);
      });
    });

    this.root.querySelectorAll('input[data-setting-slider]').forEach((input) => {
      const key = input.dataset.settingSlider;
      input.addEventListener('input', () => {
        const val = Number(input.value);
        const valEl = this.root.querySelector(`[data-slider-val="${key}"]`);
        if (valEl) {
          valEl.textContent = key === 'mouseSens' ? `${val.toFixed(1)}x` : `${Math.round(val * 100)}%`;
        }
        this._updateSettings({ [key]: val });
      });
    });
  }

  _getFocusables() {
    if (!this.root) return [];
    return [...this.root.querySelectorAll('[data-focusable]')].filter(
      (el) => !el.disabled && el.getAttribute?.('disabled') === null
    );
  }

  _applyFocus(idx, playSound = true) {
    const list = this._getFocusables();
    if (!list.length) return;
    const clamped = ((idx % list.length) + list.length) % list.length;
    this._focusIndex = clamped;
    list.forEach((el, i) => el.classList.toggle('om-focused', i === clamped));
    const target = list[clamped];
    if (target && typeof target.scrollIntoView === 'function') {
      try { target.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch { /* ignore */ }
    }
    if (playSound) this._playUiSfx('hover');
  }

  /** One step on the arrows, WASD, D-pad or left stick: to the button one sees that way, or a slider's next value */
  _moveFocus(dir) {
    const list = this._getFocusables();
    if (!list.length) return;
    if (nudgeSlider(list[this._focusIndex], dir)) {
      this._playUiSfx('hover');
      return;
    }
    const next = stepFocus(this.root, list, Math.min(this._focusIndex, list.length - 1), dir);
    if (next !== this._focusIndex) this._applyFocus(next, true);
  }

  _resumeFromPause() {
    this._playUiSfx('confirm');
    this.hide();
    this.systems.audio?.setPaused?.(false);
    this._emit('menu:resume', {});
    this.callbacks.onResume?.();
    if (this._mouseWasHeld && this.inputMode !== 'gamepad') this.systems.input?.requestPointerLock?.();
  }

  _handleActionElement(el) {
    if (!el || el.disabled) return;
    // A clicked button keeps the browser's own focus: the next Enter would press it a second time, even under an open panel
    try { document.activeElement?.blur?.(); } catch { /* ignore */ }
    const action = el.dataset.action;
    if (!action) return;

    switch (action) {
      case 'start-run':
        this._playUiSfx('confirm');
        this.hide();
        this._emit('menu:start_run', { mode: 'CAMPAIGN' });
        this.callbacks.onStartRun?.({ mode: 'CAMPAIGN' });
        break;

      case 'open-practice':
        this._playUiSfx('confirm');
        this.showPractice();
        break;

      case 'open-controls':
        this._playUiSfx('confirm');
        this.showControls();
        break;

      case 'open-achievements':
        this._playUiSfx('confirm');
        this.showAchievements();
        break;

      case 'open-settings':
        this._playUiSfx('confirm');
        this.showSettings();
        break;

      case 'select-practice-phase': {
        const phase = Number(el.dataset.phase) === 2 ? 2 : 1;
        this.practiceConfig.startPhase = phase;
        this._playUiSfx(phase === 2 ? 'phase2' : 'tab');
        this.callbacks.onMenuPreviewChange?.({ phase, opponentId: this.practiceConfig.opponentId });
        this.refresh();
        break;
      }

      case 'select-practice-emp':
        this.practiceConfig.opponentId = normalizeEmpId(el.dataset.empId);
        this._playUiSfx('hover');
        this.callbacks.onMenuPreviewChange?.({ phase: this.practiceConfig.startPhase, opponentId: this.practiceConfig.opponentId });
        this.refresh();
        break;

      case 'toggle-practice-invincible':
        this.practiceConfig.invincible = !this.practiceConfig.invincible;
        this._playUiSfx('tab');
        this.refresh();
        break;

      case 'toggle-practice-learning':
        this.practiceConfig.callLearningEnabled = !this.practiceConfig.callLearningEnabled;
        this._playUiSfx('tab');
        this.refresh();
        break;

      case 'toggle-practice-cooldowns':
        this.practiceConfig.infiniteCooldowns = !this.practiceConfig.infiniteCooldowns;
        this._playUiSfx('tab');
        this.refresh();
        break;

      case 'cycle-practice-ai': {
        const order = PRACTICE_AI_PRESETS.map((p) => p.id);
        const next = order[(order.indexOf(this.practiceConfig.aiBehavior) + 1) % order.length];
        this.practiceConfig.aiBehavior = next;
        this._playUiSfx('tab');
        this.refresh();
        break;
      }

      case 'cycle-practice-intro': {
        const order = ['short', 'instant', 'full'];
        const next = order[(order.indexOf(this.practiceConfig.phase2IntroMode) + 1) % order.length];
        this.practiceConfig.phase2IntroMode = next;
        this._playUiSfx('tab');
        this.refresh();
        break;
      }

      case 'launch-practice-p1':
        this._launchPractice(1);
        break;

      case 'launch-practice-p2':
        this._launchPractice(2);
        break;

      case 'controls-device':
        this.controlsDeviceTab = el.dataset.device === 'gamepad' ? 'gamepad' : 'kbm';
        this._playUiSfx('tab');
        this.refresh();
        break;

      case 'controls-phase':
        this.controlsPhaseTab = Number(el.dataset.phase) === 2 ? 2 : 1;
        this._playUiSfx('tab');
        this.refresh();
        break;

      case 'ach-tab':
        this.achievementsTab = el.dataset.tab === 'dossier' || el.dataset.tab === 'wardrobe' ? el.dataset.tab : 'achievements';
        this._playUiSfx('tab');
        this.refresh();
        break;

      case 'equip-jacket': {
        const jId = el.dataset.jacketId;
        if (!jId) break;
        try {
          const ce = typeof window !== 'undefined' ? window.__EXTRAS__?.careerEchoes : null;
          if (ce && typeof ce.equipJacket === 'function') {
            ce.equipJacket(jId);
          } else {
            const raw = globalThis.localStorage?.getItem('clean.overclocked_v1_echoes');
            const parsed = raw ? JSON.parse(raw) : { schemaVersion: 1, deathEchoes: [] };
            parsed.equippedJacketId = jId;
            globalThis.localStorage?.setItem('clean.overclocked_v1_echoes', JSON.stringify(parsed));
          }
        } catch { /* ignore */ }
        this._emit('career:equip_jacket', { jacketId: jId });
        this._playUiSfx('confirm');
        this.refresh();
        break;
      }

      // Photo, Replay and Codex lie over Pause and lead back to it
      case 'extra-photo':
        this._playUiSfx('confirm');
        try { window.__EXTRAS__?.photoMode?.toggle?.(); } catch { /* ignore */ }
        this._emit('extras:photo_mode_toggle', {});
        break;

      case 'extra-replay':
        this._playUiSfx('confirm');
        try { window.__EXTRAS__?.instantReplay?.openGallery?.(); } catch { /* ignore */ }
        this._emit('extras:replay_open', {});
        break;

      case 'extra-synergy':
        this._playUiSfx('confirm');
        try { window.__EXTRAS__?.synergyToast?.toggleCodex?.(); } catch { /* ignore */ }
        this._emit('extras:synergy_codex_toggle', {});
        break;

      case 'open-jukebox':
        this._playUiSfx('confirm');
        try { window.__JUKEBOX__?.open?.(); } catch { /* ignore */ }
        this._emit('audio:jukebox_open', {});
        break;

      case 'toggle-directive': {
        const key = el.dataset.directive;
        const st = this._getProgState();
        const cur = Boolean(st.boardDirectives?.[key]);
        const prog = this.systems.progression;
        if (prog && typeof prog.setBoardDirective === 'function') {
          prog.setBoardDirective(key, !cur);
        } else if (prog && typeof prog.updateBoardDirectives === 'function') {
          prog.updateBoardDirectives({ [key]: !cur });
        } else {
          const local = readLocalSaveFallback() || {};
          local.boardDirectives = { ...(local.boardDirectives || {}), [key]: !cur };
          writeLocalSaveFallback(local);
        }
        this._playUiSfx('tab');
        this.refresh();
        break;
      }

      case 'toggle-setting': {
        const key = el.dataset.key;
        const cur = Boolean(this._getSettings()[key]);
        this._updateSettings({ [key]: !cur });
        this._playUiSfx('tab');
        this.refresh();
        break;
      }

      case 'cycle-prompt-mode': {
        const order = ['auto', 'kbm', 'gamepad'];
        const cur = this._getSettings().controlPromptMode || 'auto';
        const next = order[(order.indexOf(cur) + 1) % order.length];
        this._updateSettings({ controlPromptMode: next });
        this._playUiSfx('tab');
        this.refresh();
        break;
      }

      case 'reset-save':
        if (!this.resetConfirmArmed) {
          this.resetConfirmArmed = true;
          this._playUiSfx('back');
          this.refresh();
          return;
        }
        this.resetConfirmArmed = false;
        if (this.systems.progression?.resetProgress) {
          this.systems.progression.resetProgress();
        } else if (this.systems.progression?.resetSave) {
          this.systems.progression.resetSave();
        } else {
          try { globalThis.localStorage?.removeItem(SAVE_STORAGE_KEY); } catch { /* ignore */ }
        }
        this._playUiSfx('confirm');
        this.refresh();
        break;

      case 'resume':
        this._resumeFromPause();
        break;

      case 'restart-fight':
        this._playUiSfx('confirm');
        this.hide();
        this.systems.audio?.setPaused?.(false);
        this._emit('menu:restart_fight', { context: this.fightContext });
        this.callbacks.onRestartFight?.(this.fightContext);
        break;

      case 'pause-switch-p2':
        this._launchPractice(2, this.fightContext.employeeId);
        break;

      case 'pause-switch-p1':
        this._launchPractice(1, this.fightContext.employeeId);
        break;

      case 'pause-toggle-invincible':
        this.practiceConfig.invincible = !this.practiceConfig.invincible;
        this.fightContext.invincible = this.practiceConfig.invincible;
        this.systems.progression?.setPractice?.({ invincible: this.practiceConfig.invincible });
        this._emit('practice:invincible', { invincible: this.practiceConfig.invincible });
        this.callbacks.onPracticeToggleInvincible?.(this.practiceConfig.invincible);
        this._playUiSfx('tab');
        this.refresh();
        break;

      case 'rematch-instant':
        this._playUiSfx('confirm');
        this.hide();
        this._emit('menu:rematch', { instant: true });
        if (this.callbacks.onRematch) this.callbacks.onRematch({ instant: true });
        else this.callbacks.onStartRun?.({ mode: 'CAMPAIGN', instantRematch: true });
        break;

      case 'victory-next-run':
        this._playUiSfx('confirm');
        this.hide();
        this._emit('menu:start_run', { mode: 'CAMPAIGN', nextQuarter: true });
        this.callbacks.onStartRun?.({ mode: 'CAMPAIGN', nextQuarter: true });
        break;

      case 'rematch-practice-opponent': {
        const targetId = this.lastSummary?.defeatedById || this.fightContext.employeeId || 'emp_01_devon';
        this.practiceConfig.opponentId = normalizeEmpId(targetId);
        this.practiceConfig.invincible = true;
        this._launchPractice(1, this.practiceConfig.opponentId);
        break;
      }

      case 'open-summary':
        this._playUiSfx('confirm');
        this.showRunSummary(this.lastSummary);
        break;

      case 'quit-to-menu':
        this._playUiSfx('back');
        this.fightContext.inCombat = false;
        this.systems.audio?.setPaused?.(false);
        this.systems.progression?.exitPractice?.();
        this.showMainMenu();
        this._emit('menu:quit_to_menu', {});
        this.callbacks.onQuitToMenu?.();
        break;

      case 'back':
        this._handleBack();
        break;
    }
  }

  _launchPractice(phase, overrideEmpId = null) {
    const startPhase = phase === 2 ? 2 : 1;
    const opponentId = normalizeEmpId(overrideEmpId || this.practiceConfig.opponentId);
    this.practiceConfig.startPhase = startPhase;
    this.practiceConfig.opponentId = opponentId;
    const payload = {
      enabled: true,
      startPhase,
      phase: startPhase,
      opponentId,
      targetEmployeeId: opponentId,
      employeeId: opponentId,
      invincible: this.practiceConfig.invincible,
      invincibleBoss: this.practiceConfig.invincible,
      aiBehavior: this.practiceConfig.aiBehavior,
      aiPreset: this.practiceConfig.aiBehavior,
      callLearningEnabled: this.practiceConfig.callLearningEnabled,
      aiLearningEnabled: this.practiceConfig.callLearningEnabled,
      playPhase2Intro: this.practiceConfig.phase2IntroMode !== 'instant',
      phase2IntroMode: this.practiceConfig.phase2IntroMode,
      infiniteCooldowns: this.practiceConfig.infiniteCooldowns,
      saveDisabled: true,
    };
    this._playUiSfx(startPhase === 2 ? 'phase2' : 'confirm');
    this.hide();
    this.systems.audio?.setPaused?.(false);
    this._setMusicCue('practice');
    if (this.systems.progression?.startPractice) {
      try { this.systems.progression.startPractice(payload); } catch { /* ignore */ }
    }
    this._emit('menu:start_practice', payload);
    this.callbacks.onStartPractice?.(payload);
  }

  _handleBack() {
    this._playUiSfx('back');
    if (this.activeScreen === 'pause' || (this.activeScreen === 'controls' && this.returnScreen === 'combat')) {
      this._resumeFromPause();
    } else if (this.activeScreen === 'summary') {
      const target = this.lastSummary?.outcome === 'victory' ? 'victory' : 'defeat';
      this._setScreen(target);
    } else if (this.activeScreen === 'defeat' || this.activeScreen === 'victory') {
      if (!this._endScreenJustOpened()) this._handleActionElement({ dataset: { action: 'quit-to-menu' } });
    } else if (this.activeScreen !== 'main' && this.activeScreen !== 'none') {
      this._setScreen(this.returnScreen || 'main');
    }
  }

  _handleTabCycle() {
    if (this.activeScreen === 'controls') {
      this.controlsDeviceTab = this.controlsDeviceTab === 'kbm' ? 'gamepad' : 'kbm';
      this._playUiSfx('tab');
      this.refresh();
    } else if (this.activeScreen === 'achievements') {
      const order = ['achievements', 'dossier', 'wardrobe'];
      this.achievementsTab = order[(order.indexOf(this.achievementsTab) + 1) % order.length];
      this._playUiSfx('tab');
      this.refresh();
    } else if (this.activeScreen === 'practice') {
      this.practiceConfig.startPhase = this.practiceConfig.startPhase === 1 ? 2 : 1;
      this._playUiSfx('tab');
      this.refresh();
    }
  }

  _syncDeviceIndicators() {
    if (!this.root) return;
    const isPad = this.inputMode === 'gamepad';
    const ind = this.root.querySelector('[data-device-indicator]');
    if (ind) {
      ind.innerHTML = `<span class="om-device-pill-dot"></span><span>INPUT: <strong>${
        isPad ? 'STANDARD CONTROLLER' : 'KEYBOARD + MOUSE'
      }</strong></span>`;
    }
    const badge = this.root.querySelector('[data-action="open-controls"] .om-nav-badge');
    if (badge) badge.textContent = isPad ? 'GAMEPAD' : 'KB + M';
    const leg = this.root.querySelector('[data-legend-bar]');
    if (leg && this.activeScreen === 'main') {
      leg.innerHTML = `
        <span class="om-legend-item">${this._glyph('W/S / ↑↓', 'LS / D-PAD')} Navigate</span>
        <span class="om-legend-item">${this._glyph('ENTER', 'A', 'a')} Select</span>
        <span class="om-legend-item">${this._glyph('P', 'Y', 'y')} Quick Practice</span>
        <span class="om-legend-item">${this._glyph('H', 'BACK')} Controls</span>
      `;
    }
  }

  // -------------------------------------------------------------------------
  // GLOBAL KEYBOARD + UNCONDITIONAL GAMEPAD NAVIGATION (1:1 PARITY)
  // -------------------------------------------------------------------------
  _bindGlobalListeners() {
    installPanelKeys();
    // Looking at another window: the fight waits
    window.addEventListener('blur', () => {
      if (this._destroyed || document.hasFocus?.()) return;
      if (this.activeScreen === 'none' && this._canOpenPauseNow()) this.showPause();
    });
    // The controller goes away in the middle of a fight (battery, cable): the fight waits too
    window.addEventListener('gamepaddisconnected', () => {
      if (!this._destroyed && this.inputMode === 'gamepad' && this.activeScreen === 'none' && this._canOpenPauseNow()) this.showPause();
    });
    this._mouseHandler = () => {
      this.setInputMode('kbm');
    };
    window.addEventListener('pointerdown', this._mouseHandler, true);

    this._keyHandler = (e) => {
      // input.js and runtime-guard.js stop the page from scrolling on Space, arrows, Tab and F1; that's no reason to ignore them in a menu
      if (this._destroyed || (e.defaultPrevented && this.activeScreen === 'none' && e.code !== 'F1')) return;
      if (this._stillLoading()) return;
      // Do not steal keys while typing in an input or when an auxiliary studio overlay (Photo Mode / Replay / Codex / Keynote Deck) is open
      const tag = e.target?.tagName;
      if (tag === 'INPUT' && e.target.type !== 'range') return;
      if (tag === 'TEXTAREA' || e.target?.isContentEditable) return;
      this.setInputMode('kbm');

      // A panel (Codex, Replay, Sound Lab, Recap ...) lies on top: the keys are not for the menu under it
      if (panelOpen()) return;

      // One press, one step: Escape or P pauses the fight and resumes it, Escape or Backspace goes back one screen everywhere.
      // (In full screen and while the mouse is held Escape belongs to the browser, so it never is the only key.)
      const isPauseKey = e.code === 'Escape' || e.code === 'KeyP';
      if (this.activeScreen === 'none') {
        if (isPauseKey && !e.repeat && this._canOpenPauseNow()) {
          e.preventDefault();
          this.showPause();
          return;
        }
      } else if (
        e.code === 'Escape' ||
        e.code === 'Backspace' ||
        (e.code === 'KeyP' && (this.activeScreen === 'pause' || (this.activeScreen === 'controls' && this.returnScreen === 'combat')))
      ) {
        if (this.activeScreen !== 'main') {
          e.preventDefault();
          if (!e.repeat && !this._isInGraceWindow()) this._handleBack();
          return;
        }
      }

      // Quick Controls Peek via H or F1 (works in Main Menu, Pause, AND mid-combat!)
      if (e.code === 'KeyH' || e.code === 'F1') {
        if (this.activeScreen === 'none' && this._canOpenPauseNow()) {
          e.preventDefault();
          this.showControls('kbm', true);
          return;
        }
        if (this.activeScreen === 'controls') {
          e.preventDefault();
          if (!e.repeat && !this._isInGraceWindow()) this._handleBack();
          return;
        }
        if (this.activeScreen === 'main' || this.activeScreen === 'pause') {
          e.preventDefault();
          this.showControls('kbm', false);
          return;
        }
      }

      if (this.activeScreen === 'none') return;

      // Shortcuts on Main Menu
      if (this.activeScreen === 'main' && e.code === 'KeyP') {
        e.preventDefault();
        this.showPractice();
        return;
      }

      // Instant 1-button rematch on Defeat / Victory screens (with 260ms grace window!)
      if ((this.activeScreen === 'defeat' || this.activeScreen === 'victory') && (e.code === 'Space' || e.code === 'Enter')) {
        if (this._isInGraceWindow() || e.repeat) return;
        const list = this._getFocusables();
        const active = list[this._focusIndex] || list[0];
        if (active) {
          e.preventDefault();
          this._handleActionElement(active);
          return;
        }
      }

      if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        this._moveFocus('down');
      } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        this._moveFocus('up');
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        this._moveFocus('right');
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        this._moveFocus('left');
      } else if (e.code === 'Enter' || e.code === 'Space') {
        if (this._isInGraceWindow() || e.repeat) return;
        const list = this._getFocusables();
        const active = list[this._focusIndex];
        if (active) {
          e.preventDefault();
          this._handleActionElement(active);
        }
      } else if (e.code === 'KeyQ' || e.code === 'KeyE') {
        this._handleTabCycle();
      }
    };
    window.addEventListener('keydown', this._keyHandler, false);
  }

  _startGamepadPoll() {
    const tick = (now) => {
      if (this._destroyed) return;
      this._rafId = requestAnimationFrame(tick);

      let pads = [];
      try {
        pads = navigator.getGamepads ? navigator.getGamepads() : [];
      } catch {
        return;
      }

      let pad = null;
      for (let i = 0; i < pads.length; i++) {
        if (pads[i] && pads[i].connected !== false) {
          pad = pads[i];
          break;
        }
      }
      if (!pad) {
        this._padPrevButtons = [];
        this._padAxisHold.dir = null;
        return;
      }

      const btns = pad.buttons || [];
      const axes = pad.axes || [];
      const isPressed = (idx) => Boolean(btns[idx]?.pressed || (btns[idx]?.value ?? 0) > 0.5);
      const justPressed = (idx) => isPressed(idx) && !this._padPrevButtons[idx];

      if (this._stillLoading()) {
        this._padPrevButtons = btns.map((_, i) => isPressed(i));
        return;
      }

      let anyActivity = false;
      for (let i = 0; i < btns.length; i++) {
        if (isPressed(i)) { anyActivity = true; break; }
      }
      if (!anyActivity) {
        for (let i = 0; i < Math.min(axes.length, 4); i++) {
          if (Math.abs(axes[i] || 0) > 0.35) { anyActivity = true; break; }
        }
      }
      if (anyActivity) this.setInputMode('gamepad');

      const axX = axes[0] || 0;
      const axY = axes[1] || 0;
      let dir = null;
      if (isPressed(12) || axY < -0.45) dir = 'up';
      else if (isPressed(13) || axY > 0.45) dir = 'down';
      else if (isPressed(14) || axX < -0.45) dir = 'left';
      else if (isPressed(15) || axX > 0.45) dir = 'right';

      // Replay, Codex, Sound Lab, Recap and Photo Mode lie over the menus and have the controller to themselves
      const scroll = Math.abs(axes[3] || 0) > 0.25 ? axes[3] : 0;
      if (handlePadInPanel({ justPressed, dir, now, scroll })) {
        this._padAxisHold.dir = dir;
        this._padAxisHold.nextAt = now + 340;
        this._padPrevButtons = btns.map((_, i) => isPressed(i));
        return;
      }

      // Standard W3C Gamepad indices: 0:A 1:B 2:X 3:Y 4:LB 5:RB 8:BACK 9:START 12:UP 13:DOWN 14:LEFT 15:RIGHT
      if (justPressed(9)) {
        if (this.activeScreen === 'none' && this._canOpenPauseNow()) {
          this.showPause();
        } else if (this.activeScreen === 'pause' && !this._isInGraceWindow()) {
          this._resumeFromPause();
        }
        this._padStartDownOn = this.activeScreen;
      }
      // On the title and the end screens START presses the chosen entry, on letting go: held, it would skip the scene it starts
      if (!isPressed(9) && this._padPrevButtons[9]) {
        const downOn = this._padStartDownOn;
        this._padStartDownOn = null;
        if (downOn === this.activeScreen && ['main', 'defeat', 'victory'].includes(downOn) && !this._isInGraceWindow()) {
          const list = this._getFocusables();
          this._handleActionElement(list[this._focusIndex] || list[0]);
        }
      }

      // BACK button quick-peek Controls even during live combat/practice!
      if (justPressed(8)) {
        if (this.activeScreen === 'none' && this._canOpenPauseNow()) {
          this.showControls('gamepad', true);
        } else if (this.activeScreen === 'controls' && this.returnScreen === 'combat' && !this._isInGraceWindow()) {
          this._resumeFromPause();
        } else if (this.activeScreen === 'main' || this.activeScreen === 'pause') {
          this.showControls('gamepad', false);
        } else if (this.activeScreen === 'controls' && !this._isInGraceWindow()) {
          this._handleBack();
        }
      }

      if (this.activeScreen !== 'none') {
        if (scroll) scrollPanel(this.root, scroll * 16, false);
        if (dir) {
          if (this._padAxisHold.dir !== dir) {
            this._padAxisHold = { dir, nextAt: now + 340 };
            this._moveFocus(dir);
          } else if (now >= this._padAxisHold.nextAt) {
            this._padAxisHold.nextAt = now + 150;
            this._moveFocus(dir);
          }
        } else {
          this._padAxisHold.dir = null;
        }

        if (justPressed(0) && !this._isInGraceWindow()) {
          const list = this._getFocusables();
          const active = list[this._focusIndex] || list[0];
          if (active) this._handleActionElement(active);
        } else if (justPressed(1) && !this._isInGraceWindow()) {
          if (this.activeScreen !== 'main' && this.activeScreen !== 'defeat' && this.activeScreen !== 'victory') {
            this._handleBack();
          }
        } else if (justPressed(3) && this.activeScreen === 'main') {
          this.showPractice();
        } else if (justPressed(4) || justPressed(5)) {
          this._handleTabCycle();
        }
      }

      this._padPrevButtons = btns.map((_, i) => isPressed(i));
    };
    this._rafId = requestAnimationFrame(tick);
  }
}

export function createMenusController(rootEl = null, callbacks = {}) {
  return new MenusController(rootEl, callbacks);
}

export default MenusController;
