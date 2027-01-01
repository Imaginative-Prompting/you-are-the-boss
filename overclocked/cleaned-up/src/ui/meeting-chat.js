/**
 * src/ui/meeting-chat.js
 * WorkLink Enterprise Dark-Mode Meeting Chat Panel, Live Transcript,
 * Non-Obstructing Combat Toasts, Floating Reactions & Live AI Call-Learning Intel Feed.
 *
 * Owner: Session 77 (@meeting)
 * Aligned with:
 *   - notes/ui-meeting-spec.md (@75 WorkLinkShell contract)
 *   - notes/qa/visual-fidelity-spec.md (@98 pixel-sampled dark-mode hexes)
 *   - src/contracts/events.js (@11 canonical EventBus names)
 *   - src/employees/worklink-learning.js (@51 worklink:observe / adapt / feinted)
 *   - src/data/dialogue.js (@78 canonical SPEAKERS, banter, callouts, takeovers)
 *   - notes/replayability-spec.md (@10 Run 1-10+ secrets, Easter eggs, counter-baits)
 *
 * Pure Native ES Module (.js). Safe to import in browser OR headless Node.js.
 */

import dialogueData, {
  SPEAKERS as DIALOGUE_SPEAKERS,
  normalizeSpeakerId as normalizeDialogueSpeakerId,
  pickBanter,
  pickCallLearningLine,
  pickBaitBrokenLine,
  getRunOpener,
  getTakeoverSpeech,
} from '../data/dialogue.js';
import { getEmployeeAvatarDataURL } from './meeting-tiles.js';

const STYLE_ELEMENT_ID = 'worklink-meeting-chat-styles';

/**
 * Canonical participant lookup built directly from src/data/dialogue.js SPEAKERS
 * so WorkLink chat, tiles, and subtitles stay 1:1 synchronized on names & roles.
 */
const CANONICAL_INDEX_TO_SLUG = Object.freeze({
  0: 'boss',
  1: 'emp_01_devon',
  2: 'emp_02_chloe',
  3: 'emp_03_marcus',
  4: 'emp_04_priya',
  5: 'emp_05_toby',
  6: 'emp_06_elena',
  7: 'emp_07_darius',
  8: 'emp_08_sora',
  9: 'emp_09_gideon',
  10: 'emp_10_maren',
  11: 'emp_11_auditor',
  12: 'emp_12_hank',
  13: 'emp_13_kyle',
});

const SHORT_TO_SLUG = Object.freeze({
  jett: 'boss',
  boss: 'boss',
  mercer: 'boss',
  ceo: 'boss',
  system: 'system',
  worklink: 'system',
  emp_01: 'emp_01_devon',
  devon: 'emp_01_devon',
  emp_02: 'emp_02_chloe',
  chloe: 'emp_02_chloe',
  emp_03: 'emp_03_marcus',
  marcus: 'emp_03_marcus',
  emp_04: 'emp_04_priya',
  priya: 'emp_04_priya',
  emp_05: 'emp_05_toby',
  toby: 'emp_05_toby',
  emp_06: 'emp_06_elena',
  elena: 'emp_06_elena',
  emp_07: 'emp_07_darius',
  darius: 'emp_07_darius',
  emp_08: 'emp_08_sora',
  sora: 'emp_08_sora',
  emp_09: 'emp_09_gideon',
  gideon: 'emp_09_gideon',
  emp_10: 'emp_10_maren',
  maren: 'emp_10_maren',
  emp_11: 'emp_11_auditor',
  auditor: 'emp_11_auditor',
  quinn: 'emp_11_auditor',
  vera: 'emp_11_auditor',
  emp_12: 'emp_12_hank',
  hank: 'emp_12_hank',
  emp_13: 'emp_13_kyle',
  kyle: 'emp_13_kyle',
});

const SLUG_TO_DIALOGUE_KEY = Object.freeze({
  boss: 'jett',
  system: 'system',
  emp_01_devon: 'emp_01',
  emp_02_chloe: 'emp_02',
  emp_03_marcus: 'emp_03',
  emp_04_priya: 'emp_04',
  emp_05_toby: 'emp_05',
  emp_06_elena: 'emp_06',
  emp_07_darius: 'emp_07',
  emp_08_sora: 'emp_08',
  emp_09_gideon: 'emp_09',
  emp_10_maren: 'emp_10',
  emp_11_auditor: 'emp_11',
  emp_12_hank: 'emp_12',
  emp_13_kyle: 'emp_13',
});

function buildDefaultParticipants() {
  const map = {};
  const entries = [
    { slug: 'boss', idx: 0, dlgKey: 'jett', fallbackName: 'Jett Mercer', title: 'Founder & CEO', initials: 'JM', color: '#2D6A3E', isOrganizer: true },
    { slug: 'emp_01_devon', idx: 1, dlgKey: 'emp_01', fallbackName: 'Devon Park', title: 'Summer Intern', initials: 'DP', color: '#3B82A6', forceName: 'Devon Park' },
    { slug: 'emp_02_chloe', idx: 2, dlgKey: 'emp_02', fallbackName: 'Chloe Bennett', title: 'UX Designer', initials: 'CB', color: '#A8557A' },
    { slug: 'emp_03_marcus', idx: 3, dlgKey: 'emp_03', fallbackName: 'Marcus Vance', title: 'Growth Hacker', initials: 'MV', color: '#C26D2D' },
    { slug: 'emp_04_priya', idx: 4, dlgKey: 'emp_04', fallbackName: 'Priya Nair', title: 'DevOps Engineer', initials: 'PN', color: '#2D8A7B' },
    { slug: 'emp_05_toby', idx: 5, dlgKey: 'emp_05', fallbackName: 'Toby Brooks', title: 'Product Manager', initials: 'TB', color: '#7A68B8' },
    { slug: 'emp_06_elena', idx: 6, dlgKey: 'emp_06', fallbackName: 'Elena Novak', title: 'Sr. Graphics Eng', initials: 'EN', color: '#4B88C5' },
    { slug: 'emp_07_darius', idx: 7, dlgKey: 'emp_07', fallbackName: 'Darius Grant', title: 'Staff Security', initials: 'DG', color: '#5D6B7D' },
    { slug: 'emp_08_sora', idx: 8, dlgKey: 'emp_08', fallbackName: 'Sora Takahashi', title: 'Principal ML', initials: 'ST', color: '#8C52A8' },
    { slug: 'emp_09_gideon', idx: 9, dlgKey: 'emp_09', fallbackName: 'Gideon Shaw', title: 'Distinguished Architect', initials: 'GS', color: '#4D7C5B' },
    { slug: 'emp_10_maren', idx: 10, dlgKey: 'emp_10', fallbackName: 'Maren Lindqvist', title: 'Co-Founder & Fellow', initials: 'ML', color: '#B8892E' },
    { slug: 'emp_11_auditor', idx: 11, dlgKey: 'emp_11', fallbackName: 'Quinn Hale', title: 'Compliance Auditor', initials: 'QH', color: '#9E3D4B', isSecret: true, forceName: 'Quinn Hale' },
    { slug: 'emp_12_hank', idx: 12, dlgKey: 'emp_12', fallbackName: 'Hank Kowalski', title: 'Building Ops', initials: 'HK', color: '#B5742B', isSecret: true },
    { slug: 'emp_13_kyle', idx: 13, dlgKey: 'emp_13', fallbackName: 'Kyle Briggs (QA)', title: 'QA Speedrunner', initials: 'KB', color: '#3D8A4E', isSecret: true },
    { slug: 'worklink_poll', idx: -2, dlgKey: 'system', fallbackName: 'WorkLink Polls', title: 'Live Poll', initials: 'WP', color: '#5B5FC7', forceName: 'WorkLink Polls' },
    { slug: 't5t_bot', idx: -3, dlgKey: 'system', fallbackName: 'T5T Review Bot', title: 'Flat-Org Bot', initials: 'T5', color: '#28A745', forceName: 'T5T Review Bot' },
    { slug: 'legal', idx: -4, dlgKey: 'system', fallbackName: 'Internal Audit', title: 'Compliance', initials: 'IA', color: '#C4314B', forceName: 'Internal Audit' },
    { slug: 'facilities', idx: -5, dlgKey: 'system', fallbackName: 'Building Ops', title: 'Facilities', initials: 'BO', color: '#CA8A04', forceName: 'Building Ops' },
    { slug: 'system', idx: -1, dlgKey: 'system', fallbackName: 'WorkLink', title: 'Meeting Host', initials: 'WL', color: '#5B5FC7', isSystem: true },
  ];

  for (const item of entries) {
    const sp = DIALOGUE_SPEAKERS?.[item.dlgKey];
    const fullName = item.forceName || sp?.fullName || sp?.name || item.fallbackName;
    const shortName = fullName.split(/\s+/)[0] || item.fallbackName;
    const initials = item.forceName ? item.initials : (sp?.initials || item.initials);
    map[item.slug] = Object.freeze({
      id: item.slug,
      dialogueKey: item.dlgKey,
      index: item.idx,
      shortName,
      fullName,
      title: sp?.title || item.title,
      tenure: sp?.tenure || '',
      initials,
      color: sp?.accentColor || item.color,
      isOrganizer: Boolean(item.isOrganizer),
      isSecret: Boolean(item.isSecret || sp?.isSecret),
      isSystem: Boolean(item.isSystem),
    });
  }
  return Object.freeze(map);
}

export const DEFAULT_PARTICIPANTS = buildDefaultParticipants();

const MAIN_ROSTER_IDS = [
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
];

const ANALYTICAL_ORDER = [
  'emp_08_sora',
  'emp_09_gideon',
  'emp_07_darius',
  'emp_10_maren',
  'emp_06_elena',
  'emp_04_priya',
  'emp_05_toby',
  'emp_03_marcus',
  'emp_02_chloe',
  'emp_01_devon',
];

/** Friendly display names for Boss moves (100% Verdant Silicon parody glossary). */
const ATTACK_DISPLAY_NAMES = Object.freeze({
  p1_oven_pull: 'The Oven Pull',
  p1_01: 'The Oven Pull',
  oven_pull: 'The Oven Pull',
  p1_chair_cleave: 'Spinning Chair Cleave',
  p1_02: 'Spinning Chair Cleave',
  chair_cleave: 'Spinning Chair Cleave',
  p1_wafer_discus: 'Silicon Wafer Discus',
  p1_03: 'Silicon Wafer Discus',
  wafer_discus: 'Silicon Wafer Discus',
  p1_hockey_stick: 'Hockey-Stick Slam',
  p1_04: 'Hockey-Stick Slam',
  hockey_stick: 'Hockey-Stick Slam',
  p1_buy_more_barrage: 'More-You-Buy Barrage',
  p1_05: 'More-You-Buy Barrage',
  buy_more_barrage: 'More-You-Buy Barrage',
  p1_pink_slip_grab: 'Pink-Slip Grab',
  p1_06: 'Pink-Slip Grab',
  pink_slip_grab: 'Pink-Slip Grab',
  p1_caster_drift: 'Caster Drift Bulldoze',
  p1_07: 'Caster Drift Bulldoze',
  caster_drift: 'Caster Drift Bulldoze',
  p1_coolant_spill: 'Liquid-Coolant Arc',
  p1_08: 'Liquid-Coolant Arc',
  coolant_spill: 'Liquid-Coolant Arc',
  p1_flat_org_combo: 'Flat-Org Swivel Combo',
  p1_09: 'Flat-Org Swivel Combo',
  flat_org_combo: 'Flat-Org Swivel Combo',
  p1_laser_sweep: 'Keynote Laser Sweep',
  p1_10: 'Keynote Laser Sweep',
  laser_sweep: 'Keynote Laser Sweep',
  p1_rack_drop: 'VGX-7200 Rack Drop',
  p1_11: 'VGX-7200 Rack Drop',
  rack_drop: 'VGX-7200 Rack Drop',
  p1_table_quake: 'Pneumatic Floor Quake',
  p1_12: 'Pneumatic Floor Quake',
  table_quake: 'Pneumatic Floor Quake',
  // Phase 2: Mercer, Overclocked Singularity
  p2_frame_gen_combo: '4x Phantom-Frame Combo',
  p2_01: '4x Phantom-Frame Combo',
  frame_gen_combo: '4x Phantom-Frame Combo',
  p2_prism_cataclysm: 'Prism Cataclysm',
  p2_02: 'Prism Cataclysm',
  prism_cataclysm: 'Prism Cataclysm',
  p2_fan_maelstrom: 'Six-Wing Maelstrom',
  p2_03: 'Six-Wing Maelstrom',
  fan_maelstrom: 'Six-Wing Maelstrom',
  p2_wafer_judgment: 'Wafer Cross-Judgment',
  p2_04: 'Wafer Cross-Judgment',
  wafer_judgment: 'Wafer Cross-Judgment',
  p2_matrix_meteor: 'Matrix-Core Meteor Rain',
  p2_05: 'Matrix-Core Meteor Rain',
  matrix_meteor: 'Matrix-Core Meteor Rain',
  p2_reorg_grab: 'Overclock Singularity Grab',
  p2_06: 'Overclock Singularity Grab',
  reorg_grab: 'Overclock Singularity Grab',
  p2_monolith_prison: 'Monolith Prison',
  p2_07: 'Monolith Prison',
  monolith_prison: 'Monolith Prison',
  p2_prism_halos: 'V-Core Orbital Sawblades',
  p2_vcore_halos: 'V-Core Orbital Sawblades',
  p2_08: 'V-Core Orbital Sawblades',
  prism_halos: 'V-Core Orbital Sawblades',
  vcore_halos: 'V-Core Orbital Sawblades',
  p2_thermal_floor: 'Thermal Throttling Floor',
  p2_09: 'Thermal Throttling Floor',
  thermal_floor: 'Thermal Throttling Floor',
  p2_bandwidth_blink: 'PrismLink Triple-Pierce',
  p2_10: 'PrismLink Triple-Pierce',
  bandwidth_blink: 'PrismLink Triple-Pierce',
  p2_stock_skybeam: '$10T Stock-Split Sky-Beam',
  p2_11: '$10T Stock-Split Sky-Beam',
  stock_skybeam: '$10T Stock-Split Sky-Beam',
  p2_sovereign_supernova: 'Sovereign Supernova',
  p2_12: 'Sovereign Supernova',
  sovereign_supernova: 'Sovereign Supernova',
});

const ATTACK_SLUG_TO_DLG_KEY = Object.freeze({
  oven: 'p1_01',
  cleave: 'p1_02',
  wafer_discus: 'p1_03',
  discus: 'p1_03',
  hockey: 'p1_04',
  barrage: 'p1_05',
  buy_more: 'p1_05',
  pink_slip: 'p1_06',
  caster: 'p1_07',
  coolant: 'p1_08',
  flat_org: 'p1_09',
  laser: 'p1_10',
  rack_drop: 'p1_11',
  quake: 'p1_12',
  frame_gen: 'p2_01',
  prism_cataclysm: 'p2_02',
  maelstrom: 'p2_03',
  judgment: 'p2_04',
  meteor: 'p2_05',
  reorg: 'p2_06',
  monolith: 'p2_07',
  halo: 'p2_08',
  vcore: 'p2_08',
  thermal: 'p2_09',
  blink: 'p2_10',
  skybeam: 'p2_11',
  supernova: 'p2_12',
});

const FALLBACK_LINES = Object.freeze({
  opening: {
    call_start: [
      { sender: 'emp_05_toby', text: 'Is this about the Q4 roadmap or the snack budget?', delay: 0.2 },
      { sender: 'emp_02_chloe', text: 'Why is the meeting locked and why is HR not on the invite?', delay: 0.85 },
      { sender: 'emp_01_devon', text: 'Wait my mic is forced muted—is that normal for All-Hands?', delay: 1.45 },
    ],
    layoff_drop: [
      { sender: 'emp_01_devon', text: 'Wait—my internship started last Tuesday?!', delay: 0.15, reactions: [{ emoji: '😮', count: 5 }] },
      { sender: 'emp_04_priya', text: 'You fired on-call. The keynote cluster dies in 12 minutes.', delay: 0.65, reactions: [{ emoji: '💀', count: 4 }] },
      { sender: 'emp_05_toby', text: '✋ Raised hand — did we align with stakeholders on this?', delay: 1.15, reactions: [{ emoji: '😐', count: 6 }] },
    ],
    revolt_burst: [
      { sender: 'emp_06_elena', text: 'He is literally sitting two floors above us on a rolly chair.', delay: 0.1, reactions: [{ emoji: '😡', count: 5 }] },
      { sender: 'emp_07_darius', text: 'Override sent. Express elevator unlocked. One at a time—tiny cab.', delay: 0.6, reactions: [{ emoji: '✋', count: 8 }] },
      { sender: 'emp_10_maren', text: 'Keep the call open, Jett. We are taking the elevator.', delay: 1.1, reactions: [{ emoji: '👍', count: 7 }] },
    ],
    elevator: [
      { sender: 'emp_01_devon', text: 'I am already in the elevator!! Do I still get my return offer if I win?', delay: 0.15, reactions: [{ emoji: '😂', count: 4 }] },
    ],
  },

  learning: {
    spam: [
      'Logged {attackName} {count}x now. Expect it again—roll through on the final glint.',
      'He keeps leaning on {attackName}. Punish the recovery right after it whiffs.',
      'Pattern confirmed: {attackName} on repeat. Save stamina and punish.',
    ],
    delay: [
      'Watch the pause on {attackName}—he holds ~{delaySec}s to catch panic rolls.',
      'Do NOT roll when he leans back on {attackName}. Wait for the spark, then dodge.',
    ],
    grab: [
      'Heads up: he is fishing for {attackName}. Drop shields and sidestep left.',
      'Unblockable alert—{attackName} goes straight through guard. Sidestep on the crimson glint.',
    ],
    range: [
      'He tracks from range with {attackName}. Close diagonally instead of backpedaling.',
    ],
    heal_punish: [
      'Do NOT sip espresso in the open—he watches flasks and punishes immediately.',
      'Wait for a heavy recovery before healing. He is sniping every thermos.',
    ],
    passive: [
      'He is stalling across the marble waiting for whiffs. Sprint-flank and pressure him.',
    ],
    generic: [
      'Updating shared call notes: adapted to {attackName}.',
    ],
  },

  baitBroken: [
    'Wait—he released EARLY?! That was not in the VOD!',
    'Scratch my last message. He feinted the timing completely.',
    'Someone mute the chat—he is literally counter-playing our intel!',
    'Read broken—he conditioned us on {attackName} and switched rhythm!',
  ],

  phase2First: [
    { sender: 'emp_01_devon', text: 'THE CHAIR JUST EXPLODED?!', delay: 0.35, reactions: [{ emoji: '😮', count: 7 }] },
    { sender: 'emp_04_priya', text: 'Penthouse breaker just spiked to 135 KILOWATTS!', delay: 1.2, reactions: [{ emoji: '😱', count: 6 }] },
    { sender: 'emp_06_elena', text: 'IS HE LIQUID-COOLED NOW?! Who approved copper busbars?!', delay: 2.1, reactions: [{ emoji: '🔥', count: 5 }] },
    { sender: 'emp_08_sora', text: 'All Phase 1 frame timings invalidated! Watch the 3 AI-interpolated phantom slashes!', delay: 3.1, reactions: [{ emoji: '👍', count: 4 }] },
  ],

  phase2Repeat: [
    '⚠️ Penthouse power spike — 135 kW liquid-cooled mode active!',
    'Chair is gone. Remember: roll the real blade AND the phantom frames.',
    'Copper busbars out. Floor triangles are about to superheat—stay sharp.',
  ],

  easterEggs: {
    jacket_vault_swap: 'WAIT—did he just smash the vault and put on the EXACT SAME leather jacket?!',
    kitchen_oven_detonate: 'HOLD ON—when the kitchen oven broke it glitched into PrismVerse wireframe?! Was the marble CGI?!',
    qa_devkit: 'VRDT-0001 REOPENED — Kyle from QA just joined the call with a split timer!',
    chandelier_drop: 'The 300mm golden wafer chandelier just crashed! There goes Q3 margin!',
  },

  hankPolish: [
    'Did Hank just wax the scorch marks off the obsidian marble MID-FIGHT?!',
    'Rotary buffer cleared the coolant puddle! Facilities plays by different rules.',
  ],

  bossAttackFlavor: {
    p1_01: 'Fresh out of a literal kitchen oven in a $4.2T penthouse.',
    p1_04: 'Notice there are STILL zero numbers on that Y-axis.',
    p1_05: '"The more you buy, the more you save" STILL makes zero mathematical sense.',
    p1_09: 'He never reads our T5Ts anyway.',
    p2_01: 'Three out of four slashes are fake frames! Turn off 4x Phantom-Frame Gen!',
    p2_11: 'My vested RSUs are deeply conflicted about this $10T orbital beam.',
  },

  bossQuips: [
    'Let us take this offline. Actually no—I do not do one-on-ones.',
    'Per my last All-Hands: headcount optimization is ahead of schedule.',
    'The more headcount we cut, the more value we create. It just works.',
    'Did anyone even send their T5T this week?',
    'You are rolling at bureaucratic speed. I ship at the speed of light.',
    'Black is the absence of choice. Today, so is your exit package.',
  ],
});

const SVGS = Object.freeze({
  popout: `<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 2.5H13.5V6.5"/><path d="M13.5 2.5L7.5 8.5"/><path d="M12.5 9.5V12.5C12.5 13.05 12.05 13.5 11.5 13.5H3.5C2.95 13.5 2.5 13.05 2.5 12.5V4.5C2.5 3.95 2.95 3.5 3.5 3.5H6.5"/></svg>`,
  close: `<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M4 4L12 12M12 4L4 12"/></svg>`,
  cc: `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="1.5" y="3" width="13" height="10" rx="2"/><path d="M6.8 6.4C6.4 6 5.8 5.9 5.3 6.1C4.5 6.4 4.2 7.3 4.3 8.1C4.4 9 5.1 9.7 6 9.6C6.4 9.6 6.7 9.4 6.9 9.1M11.6 6.4C11.2 6 10.6 5.9 10.1 6.1C9.3 6.4 9 7.3 9.1 8.1C9.2 9 9.9 9.7 10.8 9.6C11.2 9.6 11.5 9.4 11.7 9.1" stroke-linecap="round"/></svg>`,
  intel: `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="8" r="6"/><path d="M8 5.2V8.2L10.2 9.5"/></svg>`,
  format: `<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 12L5.5 3.5L8.5 12"/><path d="M3.6 9.2H7.4"/><path d="M10.2 12.2L13.5 8.9L12.1 7.5L8.8 10.8L8.4 12.6L10.2 12.2Z"/></svg>`,
  emoji: `<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"><circle cx="8" cy="8" r="6"/><circle cx="6" cy="6.7" r="0.65" fill="currentColor"/><circle cx="10" cy="6.7" r="0.65" fill="currentColor"/><path d="M5.6 9.8C6.3 10.8 7.1 11.2 8 11.2C8.9 11.2 9.7 10.8 10.4 9.8"/></svg>`,
  attach: `<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M11.6 5.2L6.3 10.5C5.6 11.2 4.5 11.2 3.8 10.5C3.1 9.8 3.1 8.7 3.8 8L9.6 2.2C10.7 1.1 12.5 1.1 13.6 2.2C14.7 3.3 14.7 5.1 13.6 6.2L7.5 12.3C6.1 13.7 3.8 13.7 2.4 12.3"/></svg>`,
  sparklePen: `<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M10.2 3.4L12.6 5.8L6.2 12.2L3.2 12.8L3.8 9.8L10.2 3.4Z"/><path d="M4.2 2.2V4.4M3.1 3.3H5.3" stroke-width="1.2"/></svg>`,
  sharedNote: `<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2.6C11 2.6 13.4 5 13.4 8C13.4 11 11 13.4 8 13.4H3.6V9C3.6 5.5 5.4 2.6 8 2.6Z"/><circle cx="8" cy="8" r="2.1"/></svg>`,
  plus: `<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M8 3.2V12.8M3.2 8H12.8"/></svg>`,
  send: `<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><path d="M2.2 2.8L13.8 8L2.2 13.2L4.2 8L2.2 2.8Z"/><path d="M4.2 8H9.2"/></svg>`,
  sysLeave: `<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><path d="M6 3H3.5C2.95 3 2.5 3.45 2.5 4V12C2.5 12.55 2.95 13 3.5 13H6"/><path d="M10.5 5.2L13.5 8L10.5 10.8M6.5 8H13.2"/></svg>`,
  sysHand: `<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 8.5V3.5C5.5 2.9 6.3 2.9 6.3 3.5V7M6.3 7V2.5C6.3 1.9 7.3 1.9 7.3 2.5V7M7.3 7V2.8C7.3 2.2 8.3 2.2 8.3 2.8V7.2M8.3 7.2V4.2C8.3 3.6 9.3 3.6 9.3 4.2V9.5C9.3 11.8 7.8 13.5 5.8 13.5C4.2 13.5 3 12.2 2.7 10.5L2.2 7.8C2.1 7.2 2.9 6.9 3.2 7.4L4.2 9"/></svg>`,
  sysRecord: `<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="8" cy="8" r="5.5"/><circle cx="8" cy="8" r="2.3" fill="currentColor"/></svg>`,
  sysAlert: `<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2.4L14 13H2L8 2.4Z"/><path d="M8 6.4V9.3"/><circle cx="8" cy="11.2" r="0.6" fill="currentColor"/></svg>`,
  sysCrown: `<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"><path d="M2.2 12L3.2 5L6.5 8L8 3.6L9.5 8L12.8 5L13.8 12H2.2Z"/></svg>`,
});

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatMessageTextHTML(text) {
  const safe = escapeHtml(text);
  return safe.replace(
    /(^|[\s(])(@[A-Za-z][A-Za-z0-9_-]{1,22}(?:\s+[A-Z][a-z]{1,14})?)/g,
    '$1<span class="wl-mention">$2</span>'
  );
}

function normalizeAttackSlug(raw) {
  if (!raw) return '';
  return String(raw).trim().toLowerCase().replace(/-/g, '_').replace(/^attack_\d+_/, '');
}

function formatAttackName(attackId, fallbackName) {
  if (fallbackName && typeof fallbackName === 'string') return fallbackName;
  if (!attackId) return 'that move';
  const norm = normalizeAttackSlug(attackId);
  if (ATTACK_DISPLAY_NAMES[norm]) return ATTACK_DISPLAY_NAMES[norm];
  return norm
    .replace(/^p[12]_/, '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function resolveAttackDialogueKey(attackId) {
  if (!attackId) return null;
  const norm = normalizeAttackSlug(attackId);
  if (/^p[12]_\d{2}$/.test(norm)) return norm;
  for (const [token, key] of Object.entries(ATTACK_SLUG_TO_DLG_KEY)) {
    if (norm.includes(token)) return key;
  }
  return null;
}

/**
 * Normalizes any participant reference across modules:
 * 'emp_01_devon', 'emp-01-devon', 'emp_01', 'devon', 1, { id }, { employeeId } -> 'emp_01_devon'
 */
export function normalizeParticipantId(raw) {
  if (raw === null || raw === undefined || raw === '') return 'boss';
  if (typeof raw === 'object') {
    if (raw.id) return normalizeParticipantId(raw.id);
    if (raw.employeeId) return normalizeParticipantId(raw.employeeId);
    if (typeof raw.index === 'number') return normalizeParticipantId(raw.index);
    if (raw.name) return normalizeParticipantId(raw.name);
  }
  if (typeof raw === 'number') {
    return CANONICAL_INDEX_TO_SLUG[raw] || 'emp_01_devon';
  }
  const s = String(raw).trim().toLowerCase().replace(/-/g, '_');
  if (DEFAULT_PARTICIPANTS[s]) return s;
  if (SHORT_TO_SLUG[s]) return SHORT_TO_SLUG[s];
  if (/^\d+$/.test(s)) {
    const n = Number(s);
    if (CANONICAL_INDEX_TO_SLUG[n]) return CANONICAL_INDEX_TO_SLUG[n];
  }
  const dlgNorm = normalizeDialogueSpeakerId(s);
  if (dlgNorm && SHORT_TO_SLUG[dlgNorm]) return SHORT_TO_SLUG[dlgNorm];
  for (const p of Object.values(DEFAULT_PARTICIPANTS)) {
    if (
      p.shortName.toLowerCase() === s ||
      p.fullName.toLowerCase() === s ||
      p.id.endsWith(`_${s}`)
    ) {
      return p.id;
    }
  }
  return s;
}

function injectStyles() {
  if (typeof document === 'undefined') return;
  if (document.getElementById(STYLE_ELEMENT_ID)) return;

  const style = document.createElement('style');
  style.id = STYLE_ELEMENT_ID;
  style.textContent = `
/* === WorkLink Meeting Chat — Enterprise Dark Mode === */
.wl-chat-panel {
  --wlc-bg: var(--wl-bg-chrome, #1f1f1f);
  --wlc-surface: var(--wl-bg-card, #292929);
  --wlc-toast: var(--wl-bg-toast, #242424);
  --wlc-hover: var(--wl-bg-hover, #383838);
  --wlc-border: var(--wl-border, #3b3b3b);
  --wlc-divider: #2e2e2e;
  --wlc-accent: var(--wl-accent, #7f85f5);
  --wlc-accent-deep: #5b5fc7;
  --wlc-org-bubble: #2e304b;
  --wlc-org-border: #444775;
  --wlc-gold: var(--wl-gold, #f2c811);
  --wlc-crimson: var(--wl-crimson, #c4314b);
  --wlc-emerald: var(--wl-emerald, #4cff1a);
  --wlc-text: #f3f3f3;
  --wlc-text-muted: #c2c2c2;
  --wlc-text-dim: #9e9e9e;

  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 0;
  background: var(--wlc-bg);
  color: var(--wlc-text);
  font-family: var(--wl-font, 'Inter', -apple-system, BlinkMacSystemFont, system-ui, sans-serif);
  font-size: 13px;
  line-height: 1.4;
  box-sizing: border-box;
  overflow: hidden;
  user-select: none;
  position: relative;
}

.wl-chat-panel.is-collapsed {
  display: none !important;
}

.wl-chat-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 9px 10px 9px 14px;
  min-height: 46px;
  border-bottom: 1px solid var(--wlc-divider);
  background: var(--wlc-bg);
  flex-shrink: 0;
  gap: 6px;
}

.wl-chat-header-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.wl-chat-title {
  margin: 0;
  font-size: 14.5px;
  font-weight: 600;
  color: #ffffff;
  letter-spacing: -0.01em;
  white-space: nowrap;
}

.wl-chat-tabs {
  display: inline-flex;
  align-items: center;
  background: #161616;
  border: 1px solid #303030;
  border-radius: 5px;
  padding: 2px;
  gap: 2px;
}

.wl-chat-tab {
  appearance: none;
  border: none;
  background: transparent;
  color: var(--wlc-text-muted);
  font-family: inherit;
  font-size: 10.5px;
  font-weight: 500;
  padding: 2px 6px;
  border-radius: 3px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  transition: background 120ms ease, color 120ms ease;
}

.wl-chat-tab:hover {
  color: #ffffff;
  background: #2c2c2c;
}

.wl-chat-tab.is-active {
  background: #333333;
  color: #ffffff;
  font-weight: 600;
}

.wl-chat-tab-pill {
  background: var(--wlc-gold);
  color: #141414;
  font-size: 9px;
  font-weight: 700;
  padding: 0 4px;
  border-radius: 7px;
  line-height: 13px;
  min-width: 13px;
  text-align: center;
}

.wl-chat-header-actions {
  display: flex;
  align-items: center;
  gap: 2px;
  flex-shrink: 0;
}

.wl-chat-icon-btn {
  appearance: none;
  border: none;
  background: transparent;
  color: #c8c6c4;
  width: 26px;
  height: 26px;
  border-radius: 4px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 120ms ease, color 120ms ease;
}

.wl-chat-icon-btn:hover {
  background: var(--wlc-hover);
  color: #ffffff;
}

/* Pinned WorkLink Notice Banner (Transcription / Live Call Intel) */
.wl-chat-pinned {
  margin: 8px 11px 4px;
  padding: 8px 10px;
  background: var(--wlc-toast);
  border: 1px solid var(--wlc-border);
  border-radius: 6px;
  font-size: 11.5px;
  flex-shrink: 0;
  transition: border-color 220ms ease, background 220ms ease;
}

.wl-chat-pinned.is-hidden {
  display: none;
}

.wl-chat-pinned.tone-intel {
  border-color: rgba(242, 200, 17, 0.48);
  background: linear-gradient(180deg, #2b2922 0%, #242422 100%);
}

.wl-chat-pinned.tone-bait {
  border-color: rgba(76, 255, 26, 0.58);
  background: linear-gradient(180deg, #1d2b1d 0%, #212521 100%);
}

.wl-chat-pinned.tone-alert {
  border-color: rgba(196, 49, 75, 0.65);
  background: linear-gradient(180deg, #301e22 0%, #251e20 100%);
}

.wl-chat-pinned-head {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
  color: #ffffff;
  margin-bottom: 2px;
}

.wl-chat-pinned-sub {
  color: var(--wlc-text-muted);
  font-size: 11px;
  line-height: 1.35;
}

.wl-intel-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 6px;
}

.wl-intel-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  background: #191919;
  border: 1px solid #3d3d3d;
  border-radius: 4px;
  padding: 2px 6px;
  font-size: 10px;
  color: #eaeaea;
  transition: background-color 220ms ease, border-color 220ms ease, box-shadow 220ms ease, color 220ms ease;
}

.wl-intel-chip .wl-chip-pct {
  color: var(--wlc-gold);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.wl-intel-chip.is-baited {
  border-color: rgba(76, 255, 26, 0.68);
  background: rgba(40, 216, 0, 0.14);
  color: #a9ff92;
}

.wl-intel-chip.is-baited .wl-chip-label {
  text-decoration: line-through;
  opacity: 0.72;
}

.wl-intel-chip.is-baited .wl-chip-pct {
  color: var(--wlc-emerald);
}

/* Main Scrollable Body */
.wl-chat-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 8px 11px 10px;
  display: flex;
  flex-direction: column;
  gap: 9px;
  scroll-behavior: smooth;
}

.wl-chat-body::-webkit-scrollbar { width: 6px; }
.wl-chat-body::-webkit-scrollbar-track { background: transparent; }
.wl-chat-body::-webkit-scrollbar-thumb { background: #3a3a3a; border-radius: 3px; }
.wl-chat-body::-webkit-scrollbar-thumb:hover { background: #4e4e4e; }

.wl-chat-date-sep {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 2px 0;
  color: var(--wlc-text-dim);
  font-size: 10.5px;
  font-weight: 500;
}

.wl-chat-date-sep::before,
.wl-chat-date-sep::after {
  content: '';
  flex: 1;
  height: 1px;
  background: #2e2e2e;
}

/* System Events */
.wl-chat-sys {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 3px 6px;
  color: #9e9e9e;
  font-size: 11px;
  text-align: center;
  animation: wlcFadeUp 170ms ease-out;
}

.wl-chat-sys.sys-solo {
  color: #e0e0e0;
  font-weight: 500;
  padding: 8px 10px;
  background: #181818;
  border: 1px solid #2e2e2e;
  border-radius: 6px;
  margin-top: 4px;
}

.wl-chat-sys.sys-alert { color: #f6a6b2; }
.wl-chat-sys.sys-crown { color: var(--wlc-gold); }

.wl-chat-sys-icon {
  display: inline-flex;
  align-items: center;
  opacity: 0.85;
  flex-shrink: 0;
}

/* Message Rows */
.wl-msg-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  animation: wlcFadeUp 185ms cubic-bezier(0.2, 0.85, 0.3, 1);
}

.wl-msg-row.is-self {
  flex-direction: row-reverse;
}

.wl-avatar-wrap {
  position: relative;
  width: 28px;
  height: 28px;
  flex-shrink: 0;
  margin-top: 2px;
}

.wl-avatar-img,
.wl-avatar-fallback {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 10px;
  font-weight: 700;
  color: #ffffff;
  object-fit: cover;
  border: 1px solid rgba(255, 255, 255, 0.12);
  box-sizing: border-box;
}

.wl-presence-dot {
  position: absolute;
  right: -1px;
  bottom: -1px;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  border: 1.5px solid #1f1f1f;
  box-sizing: border-box;
  background: #6bb700;
}

.wl-presence-dot.status-fighting { background: #c4314b; }
.wl-presence-dot.status-on_deck { background: #f2c811; }
.wl-presence-dot.status-offline { background: #666666; }

.wl-msg-col {
  min-width: 0;
  max-width: calc(100% - 36px);
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.wl-msg-row.is-self .wl-msg-col {
  align-items: flex-end;
}

.wl-msg-meta {
  display: flex;
  align-items: baseline;
  gap: 6px;
  margin-bottom: 3px;
  padding: 0 2px;
  max-width: 100%;
}

.wl-msg-sender {
  font-size: 11.5px;
  font-weight: 600;
  color: #d6d6d6;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.wl-msg-role {
  font-size: 10px;
  color: var(--wlc-text-dim);
  white-space: nowrap;
}

.wl-msg-time {
  font-size: 10px;
  color: var(--wlc-text-dim);
  flex-shrink: 0;
  font-variant-numeric: tabular-nums;
}

.wl-msg-bubble {
  position: relative;
  background: var(--wlc-surface);
  border: 1px solid #353535;
  border-radius: 6px;
  padding: 6px 10px;
  color: var(--wlc-text);
  font-size: 12.5px;
  line-height: 1.38;
  word-break: break-word;
  max-width: 100%;
  box-sizing: border-box;
}

.wl-msg-row.is-self .wl-msg-bubble {
  background: var(--wlc-org-bubble);
  border-color: var(--wlc-org-border);
}

.wl-msg-bubble.kind-learning {
  border-left: 3px solid var(--wlc-gold);
  background: #2a2922;
  border-top-color: #3e3b2b;
  border-right-color: #3e3b2b;
  border-bottom-color: #3e3b2b;
}

.wl-msg-bubble.kind-bait_broken {
  border-left: 3px solid var(--wlc-emerald);
  background: #1f2b1f;
  border-top-color: #2e4a2e;
  border-right-color: #2e4a2e;
  border-bottom-color: #2e4a2e;
}

.wl-msg-bubble.kind-secret {
  border-left: 3px solid var(--wlc-crimson);
  background: #2c2023;
}

.wl-msg-bubble.kind-takeover {
  background: var(--wlc-org-bubble);
  border: 1px solid var(--wlc-accent);
}

.wl-msg-badge-row {
  display: flex;
  align-items: center;
  gap: 5px;
  margin-bottom: 4px;
  flex-wrap: wrap;
}

.wl-badge {
  display: inline-flex;
  align-items: center;
  padding: 1px 5px;
  border-radius: 3px;
  font-size: 9.5px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  line-height: 1.3;
}

.wl-badge-intel {
  background: rgba(242, 200, 17, 0.18);
  color: var(--wlc-gold);
  border: 1px solid rgba(242, 200, 17, 0.45);
}

.wl-badge-bait {
  background: rgba(76, 255, 26, 0.16);
  color: var(--wlc-emerald);
  border: 1px solid rgba(76, 255, 26, 0.45);
}

.wl-badge-alert {
  background: rgba(196, 49, 75, 0.22);
  color: #ff7890;
  border: 1px solid rgba(196, 49, 75, 0.55);
}

.wl-badge-move {
  background: rgba(255, 255, 255, 0.07);
  color: #d8d8d8;
  border: 1px solid rgba(255, 255, 255, 0.14);
  font-weight: 600;
  text-transform: none;
  letter-spacing: 0;
}

.wl-reactions {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 4px;
}

.wl-reaction-pill {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  background: #232323;
  border: 1px solid #3d3d3d;
  border-radius: 10px;
  padding: 1px 6px;
  font-size: 11px;
  color: #e0e0e0;
  animation: wlcPopIn 200ms cubic-bezier(0.2, 1.3, 0.4, 1);
}

.wl-reaction-pill span.wl-rcount {
  font-size: 10px;
  color: #bdbdbd;
  font-variant-numeric: tabular-nums;
}

/* Transcript View */
.wl-transcript-row {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  padding: 4px 2px;
  animation: wlcFadeUp 170ms ease-out;
}

.wl-transcript-text {
  color: #ebebeb;
  font-size: 12.5px;
  line-height: 1.42;
}

/* Intel Tab Cards */
.wl-intel-card {
  background: var(--wlc-surface);
  border: 1px solid #383838;
  border-radius: 6px;
  padding: 9px 10px;
}

.wl-intel-card-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  margin-bottom: 5px;
}

.wl-intel-card-name {
  font-weight: 600;
  font-size: 12px;
  color: #ffffff;
}

.wl-intel-bar {
  height: 4px;
  background: #1a1a1a;
  border-radius: 2px;
  overflow: hidden;
  margin: 5px 0;
}

.wl-intel-bar-fill {
  height: 100%;
  background: var(--wlc-gold);
  transition: width 260ms ease;
}

.wl-intel-bar-fill.is-baited {
  background: var(--wlc-emerald);
}

.wl-intel-empty {
  color: var(--wlc-text-dim);
  font-size: 12px;
  text-align: center;
  padding: 26px 12px;
  line-height: 1.5;
}

/* Typing indicator & jump button */
.wl-typing-bar {
  min-height: 18px;
  padding: 2px 13px 4px;
  font-size: 11px;
  color: var(--wlc-text-muted);
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
  opacity: 0;
  transition: opacity 150ms ease;
}

.wl-typing-bar.is-visible { opacity: 1; }

.wl-typing-dots {
  display: inline-flex;
  gap: 2px;
  align-items: center;
}

.wl-typing-dots i {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--wlc-accent);
  display: block;
  animation: wlcBounce 1.1s infinite ease-in-out;
}
.wl-typing-dots i:nth-child(2) { animation-delay: 0.16s; }
.wl-typing-dots i:nth-child(3) { animation-delay: 0.32s; }

.wl-unread-jump {
  position: absolute;
  left: 50%;
  bottom: 92px;
  transform: translateX(-50%);
  background: var(--wlc-accent-deep);
  color: #ffffff;
  border: none;
  border-radius: 14px;
  padding: 4px 11px;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.45);
  display: none;
  z-index: 4;
}

.wl-unread-jump.is-visible {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

/* WorkLink Bottom Composer Bar */
.wl-composer-wrap {
  padding: 5px 11px 11px;
  background: var(--wlc-bg);
  flex-shrink: 0;
}

.wl-composer-box {
  background: var(--wlc-surface);
  border: 1px solid #424242;
  border-bottom: 2px solid var(--wlc-accent-deep);
  border-radius: 6px;
  padding: 7px 9px 5px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.wl-composer-input {
  width: 100%;
  background: transparent;
  border: none;
  outline: none;
  color: var(--wlc-text);
  font-family: inherit;
  font-size: 12.5px;
  padding: 0;
}

.wl-composer-input::placeholder { color: #9a9a9a; }

.wl-composer-toolbar {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 2px;
}

.wl-composer-tool {
  appearance: none;
  border: none;
  background: transparent;
  color: #b4b4b4;
  width: 25px;
  height: 23px;
  border-radius: 4px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 110ms ease, color 110ms ease;
}

.wl-composer-tool:hover { background: var(--wlc-hover); color: #ffffff; }
.wl-composer-tool.is-send:hover { color: var(--wlc-accent); }

.wl-composer-sep {
  width: 1px;
  height: 14px;
  background: #424242;
  margin: 0 3px;
}

/* Standalone fallback toast positioning (only when NOT mounted inside shell.chatToastContainer) */
.wl-toast-standalone {
  position: fixed;
  right: 176px;
  bottom: 92px;
  width: 344px;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  gap: 6px;
  pointer-events: none;
  z-index: 22;
}

.wl-toast-muted {
  opacity: 0 !important;
  pointer-events: none !important;
}

/* Ephemeral Combat Toast Cards (matches #242424 enterprise dark notification) */
.wl-toast-card {
  position: relative;
  width: 100%;
  background: rgba(36, 36, 36, 0.964);
  border: 1px solid rgba(255, 255, 255, 0.09);
  border-radius: 8px;
  padding: 8px 11px 9px;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.48);
  display: flex;
  align-items: flex-start;
  gap: 9px;
  overflow: hidden;
  box-sizing: border-box;
  font-family: var(--wl-font, 'Inter', -apple-system, BlinkMacSystemFont, system-ui, sans-serif);
  animation: wlcToastIn 220ms cubic-bezier(0.16, 1, 0.3, 1);
  transition: opacity 260ms ease, transform 260ms ease;
}

.wl-toast-card.is-leaving {
  opacity: 0;
  transform: translateX(18px);
}

.wl-toast-card.kind-learning {
  border-left: 3px solid #f2c811;
  background: rgba(40, 38, 26, 0.94);
}

.wl-toast-card.kind-bait_broken {
  border-left: 3px solid #4cff1a;
  background: rgba(24, 40, 24, 0.94);
}

.wl-toast-card.kind-system {
  border-left: 3px solid #7f85f5;
}

.wl-toast-card.kind-secret {
  border-left: 3px solid #c4314b;
  background: rgba(44, 28, 32, 0.94);
}

.wl-toast-body {
  min-width: 0;
  flex: 1;
}

.wl-toast-head {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 2px;
}

.wl-toast-name {
  font-size: 11.5px;
  font-weight: 600;
  color: #ffffff;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.wl-toast-text {
  font-size: 12px;
  line-height: 1.34;
  color: #ebebeb;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.wl-toast-progress {
  position: absolute;
  left: 0;
  bottom: 0;
  height: 2px;
  width: 100%;
  background: rgba(127, 133, 245, 0.72);
  transform-origin: left center;
}

.wl-toast-card.kind-learning .wl-toast-progress { background: #f2c811; }
.wl-toast-card.kind-bait_broken .wl-toast-progress { background: #4cff1a; }
.wl-toast-card.kind-secret .wl-toast-progress { background: #c4314b; }

/* Standalone Floating Reaction Stream */
.wl-react-stream {
  position: fixed;
  right: 184px;
  bottom: 130px;
  width: 96px;
  height: 170px;
  pointer-events: none;
  z-index: 25;
  overflow: hidden;
}

.wl-float-emoji {
  position: absolute;
  bottom: 0;
  font-size: 20px;
  line-height: 1;
  filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.55));
  animation: wlcFloatUp 1.65s cubic-bezier(0.2, 0.75, 0.35, 1) forwards;
}

/* @Mention inline highlight, (edited) tag, BAITABLE pulse, & Live Quick Polls */
.wl-mention {
  color: #a6abff;
  background: rgba(127, 133, 245, 0.16);
  border-radius: 3px;
  padding: 0 3px;
  font-weight: 600;
}

.wl-msg-edited {
  font-size: 10px;
  color: var(--wlc-text-dim);
  font-style: italic;
  margin-left: 4px;
}

.wl-intel-chip.is-baitable {
  border-color: rgba(242, 200, 17, 0.72);
  box-shadow: 0 0 0 1px rgba(242, 200, 17, 0.18);
}

.wl-chip-bait-tag {
  font-size: 8.5px;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: #141414;
  background: #f2c811;
  border-radius: 2px;
  padding: 0 3px;
  margin-left: 2px;
}

.wl-poll-card {
  background: #242424;
  border: 1px solid #3c3c3c;
  border-left: 3px solid #7f85f5;
  border-radius: 6px;
  padding: 9px 10px;
  margin: 2px 0;
  animation: wlcFadeUp 200ms ease-out;
}

.wl-poll-eyebrow {
  font-size: 9.5px;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: #9ba0ff;
  margin-bottom: 3px;
}

.wl-poll-q {
  font-size: 12.5px;
  font-weight: 600;
  color: #ffffff;
  margin-bottom: 7px;
}

.wl-poll-opt {
  position: relative;
  background: #1b1b1b;
  border: 1px solid #353535;
  border-radius: 4px;
  padding: 5px 8px;
  margin-bottom: 5px;
  overflow: hidden;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  font-size: 11.5px;
  color: #ebebeb;
}

.wl-poll-opt-fill {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  background: rgba(127, 133, 245, 0.24);
  transition: width 320ms cubic-bezier(0.2, 0.85, 0.3, 1);
  pointer-events: none;
}

.wl-poll-opt-label,
.wl-poll-opt-votes {
  position: relative;
  z-index: 1;
}

.wl-poll-opt-votes {
  font-size: 10.5px;
  color: #c2c2c2;
  font-variant-numeric: tabular-nums;
}

.wl-poll-foot {
  font-size: 10px;
  color: #9e9e9e;
  margin-top: 2px;
}

@keyframes wlcFadeUp {
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes wlcPopIn {
  from { opacity: 0; transform: scale(0.75); }
  to { opacity: 1; transform: scale(1); }
}

@keyframes wlcToastIn {
  from { opacity: 0; transform: translateX(20px) scale(0.97); }
  to { opacity: 1; transform: translateX(0) scale(1); }
}

@keyframes wlcBounce {
  0%, 80%, 100% { transform: translateY(0); opacity: 0.4; }
  40% { transform: translateY(-3px); opacity: 1; }
}

@keyframes wlcFloatUp {
  0% { opacity: 0; transform: translateY(8px) scale(0.7); }
  16% { opacity: 1; transform: translateY(-18px) scale(1.06); }
  75% { opacity: 0.92; transform: translateY(-112px) scale(0.98); }
  100% { opacity: 0; transform: translateY(-155px) scale(0.84); }
}
`;
  document.head.appendChild(style);
}

/**
 * WorkLink Meeting Chat & Live AI Call-Learning Feed Controller.
 * Accepts either:
 *   new MeetingChatController(panelEl, toastEl, opts)
 *   OR
 *   new MeetingChatController(opts)
 */
export class MeetingChatController {
  constructor(arg1 = null, arg2 = null, arg3 = null) {
    let options = {};
    let panelEl = null;
    let toastEl = null;

    const isElement = (v) => v && typeof v === 'object' && typeof v.nodeType === 'number';
    if (isElement(arg1)) {
      panelEl = arg1;
      if (isElement(arg2)) {
        toastEl = arg2;
        options = arg3 && typeof arg3 === 'object' ? arg3 : {};
      } else {
        options = arg2 && typeof arg2 === 'object' ? arg2 : {};
      }
    } else if (arg1 && typeof arg1 === 'object') {
      options = arg1;
      panelEl = options.panelContainer || options.containerEl || null;
      toastEl = options.toastContainer || null;
    }

    this._opts = options;
    this._panelContainer = panelEl;
    this._toastContainer = toastEl;
    this._reactionContainer = options.reactionContainer || null;
    this._ownsToastContainer = false;
    this._ownsReactionContainer = false;

    this._eventBus = options.eventBus || null;
    this._unsubscribers = [];
    this._getAvatarUrl =
      typeof options.getAvatarUrl === 'function'
        ? options.getAvatarUrl
        : (id) => {
            try {
              const url = getEmployeeAvatarDataURL(id, 64);
              return url || null;
            } catch {
              return null;
            }
          };
    this._avatarCache = new Map();
    this._polls = new Map();
    this._pollWavesFired = new Set();
    this._onUnreadChange = typeof options.onUnreadChange === 'function' ? options.onUnreadChange : null;
    this._onToggle = typeof options.onToggle === 'function' ? options.onToggle : null;
    this._onClose = typeof options.onClose === 'function' ? options.onClose : null;
    this._onReactionBurst = typeof options.onReactionBurst === 'function' ? options.onReactionBurst : null;
    this._dialogue = options.dialogueSource || options.dialogue || dialogueData;
    this._attendeesMuted = false;
    this._externalPollsActive = false;

    this._open = options.initialOpen ?? false;
    this._displayMode = options.initialMode || 'toast'; // 'panel' | 'toast' | 'hidden'
    this._viewTab = 'chat'; // 'chat' | 'transcript' | 'intel'
    this._toastsEnabled = options.toastsEnabled ?? true;
    this._runNumber = Math.max(1, Number(options.runNumber) || 1);
    this._bossPhase = 1;
    this._organizerId = 'boss';
    this._activeFighterId = null;

    // Roster presence tracking (guarantees defeated employees never post after leaving)
    this._participants = new Map();
    for (const [k, v] of Object.entries(DEFAULT_PARTICIPANTS)) {
      this._participants.set(k, { ...v });
    }
    this._aliveIds = new Set(MAIN_ROSTER_IDS);
    this._defeatedIds = new Set();

    // Message, transcript & AI Call-Learning state
    this._messages = [];
    this._transcript = [];
    this._intelMap = new Map();
    this._activeToasts = [];
    this._scheduled = [];
    this._typingMap = new Map();

    this._simTime = 0;
    this._meetingStartHour = 10;
    this._meetingStartMinute = 0;
    this._unreadCount = 0;
    this._userScrolledUp = false;
    this._msgSeq = 1;
    this._quipIndex = 0;
    this._lastBanterAt = -99;
    this._lastFlavorByMove = new Map();
    this._lastToastAt = -99;
    this._soloTriggered = false;
    this._seededPreCall = false;
    this._attendeesMuted = false;
    this._customPinned = null;
    if (this._dom?.composerInput) this._dom.composerInput.placeholder = 'Type a message';
    this._destroyed = false;

    this._dom = {};

    if (typeof document !== 'undefined') {
      injectStyles();
      this._buildDOM();
    }

    if (this._eventBus) {
      this.bindEventBus(this._eventBus);
    }
  }

  setDialogueSource(dialogueModule) {
    this._dialogue = dialogueModule || dialogueData;
  }

  setAvatarProvider(fn) {
    if (typeof fn === 'function') {
      this._getAvatarUrl = fn;
      this._avatarCache.clear();
      this._refreshRenderedAvatars();
    }
  }

  // ---------------------------------------------------------------------------
  // DOM Construction & Shell Mounting (@75 WorkLinkShell compatible)
  // ---------------------------------------------------------------------------
  _buildDOM() {
    if (this._panelContainer) {
      this._mountPanel(this._panelContainer);
    }

    if (!this._toastContainer) {
      this._toastContainer = document.createElement('div');
      this._toastContainer.className = 'wl-toast-standalone';
      this._toastContainer.setAttribute('data-testid', 'worklink-chat-toasts');
      this._toastContainer.setAttribute('aria-live', 'polite');
      document.body.appendChild(this._toastContainer);
      this._ownsToastContainer = true;
    } else {
      this._toastContainer.setAttribute('data-testid', 'worklink-chat-toasts');
      this._toastContainer.setAttribute('aria-live', 'polite');
    }

    if (!this._reactionContainer && !this._onReactionBurst) {
      this._reactionContainer = document.createElement('div');
      this._reactionContainer.className = 'wl-react-stream';
      this._reactionContainer.setAttribute('aria-hidden', 'true');
      document.body.appendChild(this._reactionContainer);
      this._ownsReactionContainer = true;
    }
  }

  mount(panelContainer, toastContainer = null, opts = {}) {
    if (typeof document === 'undefined') return this;
    injectStyles();
    if (opts && typeof opts === 'object') {
      if (typeof opts.onUnreadChange === 'function') this._onUnreadChange = opts.onUnreadChange;
      if (typeof opts.getAvatarUrl === 'function') this.setAvatarProvider(opts.getAvatarUrl);
      if (typeof opts.onClose === 'function') this._onClose = opts.onClose;
      if (typeof opts.onReactionBurst === 'function') this._onReactionBurst = opts.onReactionBurst;
    }
    if (panelContainer) {
      this._panelContainer = panelContainer;
      this._mountPanel(panelContainer);
    }
    if (toastContainer) {
      if (this._ownsToastContainer && this._toastContainer && this._toastContainer.parentNode) {
        this._toastContainer.parentNode.removeChild(this._toastContainer);
      }
      this._toastContainer = toastContainer;
      this._toastContainer.setAttribute('data-testid', 'worklink-chat-toasts');
      this._toastContainer.setAttribute('aria-live', 'polite');
      this._ownsToastContainer = false;
    }
    return this;
  }

  _mountPanel(container) {
    container.innerHTML = '';
    const panel = document.createElement('section');
    panel.className = `wl-chat-panel${this._open ? '' : ' is-collapsed'}`;
    panel.setAttribute('data-testid', 'worklink-chat-panel');
    panel.setAttribute('aria-label', 'WorkLink Meeting Chat');

    panel.innerHTML = `
      <header class="wl-chat-header">
        <div class="wl-chat-header-left">
          <h2 class="wl-chat-title">Meeting chat</h2>
          <div class="wl-chat-tabs" role="tablist">
            <button type="button" class="wl-chat-tab is-active" data-tab="chat" role="tab" aria-selected="true" tabindex="-1">Chat</button>
            <button type="button" class="wl-chat-tab" data-tab="transcript" role="tab" aria-selected="false" tabindex="-1">Transcript</button>
            <button type="button" class="wl-chat-tab" data-tab="intel" role="tab" aria-selected="false" tabindex="-1">
              Learned <span class="wl-chat-tab-pill" data-intel-count style="display:none">0</span>
            </button>
          </div>
        </div>
        <div class="wl-chat-header-actions">
          <button type="button" class="wl-chat-icon-btn" data-action="popout" title="What the call has learned" tabindex="-1">${SVGS.popout}</button>
          <button type="button" class="wl-chat-icon-btn" data-action="close" title="Close chat" tabindex="-1">${SVGS.close}</button>
        </div>
      </header>
      <div class="wl-chat-pinned is-hidden" data-pinned>
        <div class="wl-chat-pinned-head" data-pinned-head></div>
        <div class="wl-chat-pinned-sub" data-pinned-sub></div>
        <div class="wl-intel-chips" data-intel-chips></div>
      </div>
      <div class="wl-chat-body" data-feed>
        <div class="wl-chat-date-sep">Today · All-Hands: Strategic Restructuring</div>
      </div>
      <button type="button" class="wl-unread-jump" data-jump tabindex="-1">New messages ↓</button>
      <div class="wl-typing-bar" data-typing>
        <span class="wl-typing-dots"><i></i><i></i><i></i></span>
        <span data-typing-label></span>
      </div>
      <div class="wl-composer-wrap">
        <div class="wl-composer-box">
          <input type="text" class="wl-composer-input" data-composer-input placeholder="Type a message" tabindex="-1" autocomplete="off" spellcheck="false" />
          <div class="wl-composer-toolbar">
            <button type="button" class="wl-composer-tool" data-tool="format" title="Format" tabindex="-1">${SVGS.format}</button>
            <button type="button" class="wl-composer-tool" data-tool="emoji" title="React" tabindex="-1">${SVGS.emoji}</button>
            <button type="button" class="wl-composer-tool" data-tool="attach" title="Attach severance packet" tabindex="-1">${SVGS.attach}</button>
            <button type="button" class="wl-composer-tool" data-tool="ai" title="PrismAI Synergy Rewrite" tabindex="-1">${SVGS.sparklePen}</button>
            <button type="button" class="wl-composer-tool" data-tool="notes" title="Shared call notes" tabindex="-1">${SVGS.sharedNote}</button>
            <button type="button" class="wl-composer-tool" data-tool="more" title="More options" tabindex="-1">${SVGS.plus}</button>
            <span class="wl-composer-sep"></span>
            <button type="button" class="wl-composer-tool is-send" data-tool="send" title="Send executive note" tabindex="-1">${SVGS.send}</button>
          </div>
        </div>
      </div>
    `;

    container.appendChild(panel);

    this._dom = {
      panel,
      title: panel.querySelector('.wl-chat-title'),
      tabs: Array.from(panel.querySelectorAll('.wl-chat-tab')),
      intelCount: panel.querySelector('[data-intel-count]'),
      pinned: panel.querySelector('[data-pinned]'),
      pinnedHead: panel.querySelector('[data-pinned-head]'),
      pinnedSub: panel.querySelector('[data-pinned-sub]'),
      intelChips: panel.querySelector('[data-intel-chips]'),
      feed: panel.querySelector('[data-feed]'),
      jumpBtn: panel.querySelector('[data-jump]'),
      typingBar: panel.querySelector('[data-typing]'),
      typingLabel: panel.querySelector('[data-typing-label]'),
      composerInput: panel.querySelector('[data-composer-input]'),
    };

    panel.addEventListener('click', (e) => {
      const tabBtn = e.target.closest('[data-tab]');
      if (tabBtn) {
        this.setViewTab(tabBtn.dataset.tab);
        return;
      }
      const actionBtn = e.target.closest('[data-action]');
      if (actionBtn) {
        if (actionBtn.dataset.action === 'close') {
          this.close();
          if (this._displayMode !== 'hidden') this.setToastsEnabled(true);
          if (this._onClose) this._onClose();
        } else if (actionBtn.dataset.action === 'popout') {
          this.setViewTab(this._viewTab === 'chat' ? 'intel' : 'chat');
        }
        return;
      }
      const toolBtn = e.target.closest('[data-tool]');
      if (toolBtn) {
        const tool = toolBtn.dataset.tool;
        if (tool === 'send' || tool === 'ai') {
          const val = (this._dom.composerInput?.value || '').trim();
          if (val) {
            this._dom.composerInput.value = '';
            this._dom.composerInput.blur();
            this.postMessage({
              senderId: this._organizerId,
              text: val,
              kind: 'organizer',
              showToast: false,
            });
          } else {
            this.postBossQuickQuip();
          }
        } else if (tool === 'emoji') {
          this.burstReactions(['👍', '🔥', '😮'], 4);
        } else if (tool === 'notes') {
          this.setViewTab('intel');
        }
      }
    });

    this._dom.composerInput?.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') {
        const val = this._dom.composerInput.value.trim();
        this._dom.composerInput.value = '';
        this._dom.composerInput.blur();
        if (val) {
          this.postMessage({ senderId: this._organizerId, text: val, kind: 'organizer', showToast: false });
        } else {
          this.postBossQuickQuip();
        }
      } else if (e.key === 'Escape') {
        this._dom.composerInput.blur();
      }
    });

    this._dom.feed?.addEventListener('scroll', () => {
      const el = this._dom.feed;
      if (!el) return;
      const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
      this._userScrolledUp = distFromBottom > 36;
      if (!this._userScrolledUp) {
        this._dom.jumpBtn?.classList.remove('is-visible');
      }
    });

    this._dom.jumpBtn?.addEventListener('click', () => {
      this._userScrolledUp = false;
      this._dom.jumpBtn?.classList.remove('is-visible');
      this._scrollToBottom(true);
    });

    this._renderFullFeed();
    this._renderPinnedIntelBanner();
  }

  // ---------------------------------------------------------------------------
  // Display Mode, Drawer Open/Close & View Tabs (@75 WorkLinkShell contract)
  // ---------------------------------------------------------------------------
  setPanelOpen(open) {
    if (open) this.open();
    else this.close();
  }

  open() {
    this._open = true;
    this._dom.panel?.classList.remove('is-collapsed');
    if (this._messages.length === 0 && !this._soloTriggered) {
      this._seedPreCallMessages();
    }
    this.clearUnread();
    this._scrollToBottom(true);
    if (this._onToggle) this._onToggle(true);
  }

  _seedPreCallMessages() {
    if (this._seededPreCall || this._messages.length > 0) return;
    this._seededPreCall = true;
    this.postSystemEvent('Recording and transcription have started.', 'record');
    this.postMessage({
      senderId: 'emp_05_toby',
      text: 'Is this about the Q4 roadmap or the snack budget?',
      showToast: false,
    });
    this.postMessage({
      senderId: 'emp_02_chloe',
      text: 'Why is HR not on the invite and why are our mics locked?',
      showToast: false,
    });
    this.postMessage({
      senderId: 'emp_01_devon',
      text: 'Wait—my internship started last Tuesday...',
      reactions: [{ emoji: '😮', count: 4 }],
      showToast: false,
    });
  }

  close() {
    this._open = false;
    this._dom.composerInput?.blur();
    this._dom.panel?.classList.add('is-collapsed');
    if (this._onToggle) this._onToggle(false);
  }

  toggle() {
    if (this._open) this.close();
    else this.open();
    return this._open;
  }

  isOpen() {
    return this._open;
  }

  getUnreadCount() {
    return this._unreadCount;
  }

  clearUnread() {
    if (this._unreadCount !== 0) {
      this._unreadCount = 0;
      if (this._onUnreadChange) this._onUnreadChange(0);
    }
  }

  /**
   * Handles both WorkLinkShell display modes ('panel' | 'toast' | 'hidden' | 'full' | 'combat')
   * AND inner panel tabs ('chat' | 'transcript' | 'intel') seamlessly.
   */
  setMode(mode) {
    if (mode === 'chat' || mode === 'transcript' || mode === 'intel') {
      this.setViewTab(mode);
      return;
    }
    if (mode === 'panel' || mode === 'full') {
      this._displayMode = 'panel';
      this.open();
      this.setToastsEnabled(false);
    } else if (mode === 'toast' || mode === 'combat') {
      this._displayMode = 'toast';
      this.close();
      this.setToastsEnabled(true);
    } else if (mode === 'hidden') {
      this._displayMode = 'hidden';
      this.close();
      this.setToastsEnabled(false);
    }
  }

  setLayoutMode(layoutMode) {
    this.setMode(layoutMode);
  }

  setViewTab(tab) {
    if (tab !== 'chat' && tab !== 'transcript' && tab !== 'intel') return;
    this._viewTab = tab;
    if (this._dom.title) {
      this._dom.title.textContent =
        tab === 'transcript' ? 'Transcript' : tab === 'intel' ? 'What they learned' : 'Meeting chat';
    }
    for (const btn of this._dom.tabs || []) {
      const active = btn.dataset.tab === tab;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    }
    this._renderFullFeed();
  }

  setToastsEnabled(enabled) {
    this._toastsEnabled = Boolean(enabled);
    if (this._toastContainer) {
      this._toastContainer.classList.toggle('wl-toast-muted', !this._toastsEnabled);
    }
    if (!this._toastsEnabled) {
      this._clearActiveToasts();
    }
  }

  setRunNumber(runNumber) {
    this._runNumber = Math.max(1, Number(runNumber) || 1);
  }

  setRoster(ids) {
    if (!Array.isArray(ids) || ids.length === 0) return;
    this._aliveIds = new Set(
      ids.map((id) => normalizeParticipantId(id)).filter((id) => id !== 'boss' && id !== 'system')
    );
    this._defeatedIds.clear();
  }

  // ---------------------------------------------------------------------------
  // Formatting & Participant Helpers
  // ---------------------------------------------------------------------------
  _formatMeetingTime(offsetSec = this._simTime) {
    const totalMinutes = this._meetingStartHour * 60 + this._meetingStartMinute + Math.floor(offsetSec / 60);
    const h24 = Math.floor(totalMinutes / 60) % 24;
    const m = totalMinutes % 60;
    const ampm = h24 >= 12 ? 'PM' : 'AM';
    const h12 = h24 % 12 || 12;
    return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
  }

  _getParticipant(idOrObj) {
    const id = normalizeParticipantId(idOrObj);
    if (this._participants.has(id)) return this._participants.get(id);
    const fallbackName =
      (typeof idOrObj === 'object' && (idOrObj.fullName || idOrObj.name)) ||
      String(id || 'Attendee').replace(/^emp_\d+_/, '').replace(/\b\w/g, (c) => c.toUpperCase());
    const parts = fallbackName.split(/\s+/);
    const initials = ((parts[0]?.[0] || '') + (parts[1]?.[0] || parts[0]?.[1] || '')).toUpperCase() || 'WL';
    const created = {
      id,
      dialogueKey: SLUG_TO_DIALOGUE_KEY[id] || id,
      index: 99,
      shortName: parts[0] || fallbackName,
      fullName: fallbackName,
      title: (typeof idOrObj === 'object' && idOrObj.title) || 'Employee',
      tenure: '',
      initials,
      color: '#5B5FC7',
      isSecret: false,
    };
    this._participants.set(id, created);
    return created;
  }

  _getPresenceStatus(participantId) {
    if (participantId === 'boss' || participantId === 'system') return 'online';
    if (this._defeatedIds.has(participantId)) return 'offline';
    if (this._activeFighterId === participantId) return 'fighting';
    const waiting = [...this._aliveIds].filter((id) => id !== this._activeFighterId);
    if (waiting[0] === participantId) return 'on_deck';
    return 'online';
  }

  _getAvatarUrlCached(participantId) {
    if (!this._getAvatarUrl) return null;
    if (this._avatarCache.has(participantId)) return this._avatarCache.get(participantId);
    try {
      const url = this._getAvatarUrl(participantId);
      if (url && typeof url === 'string') {
        this._avatarCache.set(participantId, url);
        return url;
      }
    } catch {
      // Fallback initials remain active cleanly.
    }
    return null;
  }

  _buildAvatarHTML(participant) {
    const url = this._getAvatarUrlCached(participant.id);
    const status = this._getPresenceStatus(participant.id);
    const inner = url
      ? `<img class="wl-avatar-img" src="${url}" alt="${escapeHtml(participant.shortName)}" data-avatar-id="${escapeHtml(participant.id)}" />`
      : `<div class="wl-avatar-fallback" style="background:${participant.color}" data-avatar-id="${escapeHtml(participant.id)}">${escapeHtml(participant.initials)}</div>`;
    return `<div class="wl-avatar-wrap">${inner}<span class="wl-presence-dot status-${status}"></span></div>`;
  }

  _refreshRenderedAvatars() {
    if (!this._dom.panel) return;
    const nodes = this._dom.panel.querySelectorAll('[data-avatar-id]');
    for (const node of nodes) {
      const pid = node.getAttribute('data-avatar-id');
      const url = this._getAvatarUrlCached(pid);
      if (url && node.tagName !== 'IMG') {
        const img = document.createElement('img');
        img.className = 'wl-avatar-img';
        img.src = url;
        img.alt = pid;
        img.setAttribute('data-avatar-id', pid);
        node.replaceWith(img);
      }
    }
  }

  _getSurvivingSpectatorIds() {
    return [...this._aliveIds].filter(
      (id) => !this._defeatedIds.has(id) && id !== this._activeFighterId
    );
  }

  _pickSpectator(preferredIds = null, allowActiveFallback = false) {
    const candidates = this._getSurvivingSpectatorIds();
    if (candidates.length === 0) {
      if (allowActiveFallback && this._activeFighterId && !this._defeatedIds.has(this._activeFighterId)) {
        return this._activeFighterId;
      }
      return null;
    }
    if (Array.isArray(preferredIds)) {
      for (const pref of preferredIds) {
        const norm = normalizeParticipantId(pref);
        if (candidates.includes(norm)) return norm;
      }
    }
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  _pickFrom(arr) {
    if (!Array.isArray(arr) || arr.length === 0) return '';
    return arr[Math.floor(Math.random() * arr.length)];
  }

  // ---------------------------------------------------------------------------
  // Core Messaging, System Events, Reactions & Typing
  // ---------------------------------------------------------------------------
  pushMessage(opts = {}) {
    return this.postMessage(opts);
  }

  postMessage(opts = {}) {
    if (this._destroyed) return null;
    const rawSender = opts.senderId ?? opts.speakerId ?? opts.speaker ?? opts.sender ?? 'emp_08_sora';
    const senderId = normalizeParticipantId(rawSender);
    if (senderId === 'system' || opts.kind === 'system') {
      return this.postSystemEvent(opts.text, opts.icon || 'info', opts);
    }

    const participant = this._getParticipant(
      opts.senderName ? { id: senderId, fullName: opts.senderName, title: opts.role } : senderId
    );
    const text = String(opts.text || '').trim();
    if (!text) return null;

    // Several places may report the same thing (the scene, its chat script, the tiles): it is said once, and the hearts
    // and hands that came with the second one land on the first
    const said = this._messages.slice(-12).find((m) => (m.senderId === participant.id || m.senderName === participant.fullName) && m.text === text && Math.abs(this._simTime - m.simTime) < 25);
    if (said) {
      if (!said.reactions?.length && Array.isArray(opts.reactions) && opts.reactions.length) {
        said.reactions = opts.reactions.map((r) => ({ emoji: r.emoji, count: r.count || 1 }));
        const bar = this._dom.feed?.querySelector?.(`[data-msg-id="${said.id}"] [data-reactions]`);
        if (bar) bar.innerHTML = this._renderReactionsHTML(said.reactions);
      }
      return null;
    }

    const id = opts.id || `wlm-${this._msgSeq++}`;
    const kind = opts.kind || (senderId === this._organizerId ? 'organizer' : 'chat');
    const badgeText = String(opts.badgeText || opts.badge || opts.tag || '').replace(/_/g, ' ') || null; // FLOW_BROKEN -> FLOW BROKEN

    const msg = {
      id,
      senderId: participant.id,
      senderName: opts.senderName || participant.fullName,
      shortName: participant.shortName,
      role: opts.role || participant.title,
      text,
      kind,
      badgeText,
      moveLabel: opts.moveLabel || (opts.attackId ? formatAttackName(opts.attackId) : null),
      attackId: opts.attackId || null,
      reactions: Array.isArray(opts.reactions)
        ? opts.reactions.map((r) => ({ emoji: r.emoji, count: r.count || 1 }))
        : [],
      timestamp: opts.timestamp || this._formatMeetingTime(),
      simTime: this._simTime,
      priority: opts.priority || (kind === 'learning' || kind === 'bait_broken' ? 'high' : 'normal'),
    };

    this._messages.push(msg);
    if (this._messages.length > 120) {
      this._messages.shift();
    }

    if (this._typingMap.has(participant.id)) {
      this._typingMap.delete(participant.id);
      this._updateTypingBar();
    }

    if (this._viewTab === 'chat' && this._dom.feed) {
      this._appendMessageDOM(msg);
    }

    if (!this._open) {
      this._unreadCount += 1;
      if (this._onUnreadChange) this._onUnreadChange(this._unreadCount);
    }

    const shouldToast =
      opts.showToast === true ||
      (opts.showToast !== false && this._toastsEnabled && !this._open);

    if (shouldToast) {
      this._enqueueToast(msg);
    }

    return msg;
  }

  postSystemEvent(text, icon = 'info', opts = {}) {
    if (this._destroyed || !text) return null;
    // The run, the scene and the meeting window all report the same things: each is told once
    if (this._messages.slice(-14).some((m) => m.text === String(text) && Math.abs(this._simTime - m.simTime) < 25)) return null;
    const gone = /^(.+?) (?:has )?left the meeting/.exec(String(text))?.[1];
    if (gone && gone !== 'Everyone else') {
      const first = gone.split(' ')[0];
      if (this._messages.slice(-40).some((m) => m.kind === 'system' && /left the meeting/.test(m.text) && (m.text.startsWith(`${first} `) || m.text.startsWith('Everyone else')))) return null;
    }
    const msg = {
      id: `wls-${this._msgSeq++}`,
      senderId: 'system',
      senderName: 'WorkLink',
      shortName: 'WorkLink',
      kind: 'system',
      icon,
      tone: opts.tone || 'normal',
      text: String(text),
      timestamp: this._formatMeetingTime(),
      simTime: this._simTime,
    };
    this._messages.push(msg);
    if (this._messages.length > 120) this._messages.shift();

    if (this._viewTab === 'chat' && this._dom.feed) {
      this._appendSystemDOM(msg);
    }

    if (opts.showToast && this._toastsEnabled && !this._open) {
      this._enqueueToast({
        id: msg.id,
        senderId: 'system',
        senderName: 'WorkLink',
        text: msg.text,
        kind: 'system',
        badgeText: opts.badgeText || opts.badge || 'MEETING',
        priority: opts.priority || 'high',
      });
    }
    return msg;
  }

  setTyping(senderIdOrName, durationMs = 1400) {
    if (!senderIdOrName) {
      this._typingMap.clear();
      this._updateTypingBar();
      return;
    }
    this.showTyping(senderIdOrName, durationMs);
  }

  showTyping(senderId, durationMs = 1300) {
    if (this._destroyed || !senderId) return;
    const norm = normalizeParticipantId(senderId);
    if (this._defeatedIds.has(norm) || norm === 'system') return;
    this._typingMap.set(norm, this._simTime + Math.max(0.25, durationMs / 1000));
    this._updateTypingBar();
  }

  addReaction(messageId, emoji, delta = 1) {
    if (this._destroyed || !messageId || !emoji) return;
    const msg = this._messages.find((m) => m.id === messageId);
    if (!msg) return;
    let entry = msg.reactions.find((r) => r.emoji === emoji);
    if (entry) {
      entry.count += delta;
    } else {
      entry = { emoji, count: Math.max(1, delta) };
      msg.reactions.push(entry);
    }
    if (this._dom.feed) {
      const row = this._dom.feed.querySelector(`[data-msg-id="${messageId}"]`);
      const bar = row?.querySelector('[data-reactions]');
      if (bar) {
        bar.innerHTML = this._renderReactionsHTML(msg.reactions);
      }
    }
  }

  burstReactions(emojis = ['😮', '👏'], count = 5) {
    if (this._destroyed) return;
    const list = Array.isArray(emojis) && emojis.length ? emojis : ['👍'];
    const capped = Math.min(10, Math.max(1, count));
    if (this._onReactionBurst) {
      this._onReactionBurst(list[0], capped);
      return;
    }
    if (!this._reactionContainer || typeof document === 'undefined') return;
    for (let i = 0; i < capped; i++) {
      this._schedule(i * 0.12, () => {
        if (this._destroyed || !this._reactionContainer) return;
        const el = document.createElement('span');
        el.className = 'wl-float-emoji';
        el.textContent = list[i % list.length];
        el.style.left = `${10 + Math.random() * 62}px`;
        this._reactionContainer.appendChild(el);
        this._schedule(1.75, () => el.remove());
      });
    }
  }

  setPinnedBanner(title, subtitle = '', tone = 'neutral', icon = 'cc') {
    if (!this._dom.pinned) return;
    this._customPinned = { title, subtitle, tone, icon };
    this._dom.pinned.className = `wl-chat-pinned${tone !== 'neutral' ? ` tone-${tone}` : ''}`;
    const svg = icon === 'intel' ? SVGS.intel : icon === 'alert' ? SVGS.sysAlert : SVGS.cc;
    this._dom.pinnedHead.innerHTML = `${svg}<span>${escapeHtml(title)}</span>`;
    this._dom.pinnedSub.textContent = subtitle || '';
    this._dom.pinnedSub.style.display = subtitle ? 'block' : 'none';
    this._dom.intelChips.innerHTML = '';
  }

  clearPinnedBanner() {
    this._customPinned = null;
    this._renderPinnedIntelBanner();
  }

  postBossQuickQuip() {
    const quips = FALLBACK_LINES.bossQuips;
    const text = quips[this._quipIndex % quips.length];
    this._quipIndex += 1;
    const msg = this.postMessage({
      senderId: this._organizerId,
      text,
      kind: 'organizer',
      showToast: false,
    });
    if (msg && this._aliveIds.size > 0) {
      this._schedule(0.75, () => {
        this.addReaction(msg.id, this._pickFrom(['😐', '💀', '😡']), Math.min(4, this._aliveIds.size));
      });
    }
    return msg;
  }

  // ---------------------------------------------------------------------------
  // Direct Choreography & Gameplay Hooks (@83, @84, @85, @86, @87, @51, @75)
  // ---------------------------------------------------------------------------
  triggerOpeningRevolt(beat = 'revolt_burst') {
    if (beat === 'call_start') {
      // The notice over the picture and the line in the chat say that the transcription runs
      if (this._seededPreCall) return;
      this._seededPreCall = true;
      this.postSystemEvent('Recording and transcription have started.', 'record');
    }

    const script = FALLBACK_LINES.opening[beat] || FALLBACK_LINES.opening.revolt_burst;
    for (const item of script) {
      const sender = item.sender;
      this._schedule(Math.max(0, (item.delay || 0) - 0.3), () => this.showTyping(sender, 420));
      this._schedule(item.delay || 0, () => {
        const posted = this.postMessage({
          senderId: sender,
          text: item.text,
          reactions: item.reactions || [],
          showToast: false,
          priority: 'high',
        });
        if (posted && item.reactions?.length) {
          this.burstReactions(item.reactions.map((r) => r.emoji), 2);
        }
      });
    }

    if (beat === 'revolt_burst') {
      this.burstReactions(['😮', '😡', '✋'], 7);
    } else if (beat === 'elevator') {
      const devon = this._getParticipant('emp_01_devon');
      this.postSystemEvent(`${devon.fullName} raised their hand (Queue #1).`, 'hand');
    }
  }

  triggerPhase2Panic(isFirstTime = true) {
    this._bossPhase = 2;
    this.setPinnedBanner(
      'Transcription interrupted',
      'Ambient thermal output exceeds 135 kW. Switching to heat-resistant audio capture.',
      'alert',
      'alert'
    );
    this.postSystemEvent('WorkLink Warning: Executive Chair disconnected unexpectedly.', 'alert', {
      tone: 'alert',
      showToast: false,
    });
    this.burstReactions(['😮', '😱', '🔥'], isFirstTime ? 9 : 4);

    if (isFirstTime) {
      const burst = this._dialogue?.PHASE2_SCRIPT?.full?.chatBurst || FALLBACK_LINES.phase2First;
      for (const item of burst) {
        const rawSender = item.sender || item.speaker;
        const normSender = normalizeParticipantId(rawSender);
        const sender =
          this._aliveIds.has(normSender) && normSender !== this._activeFighterId
            ? normSender
            : this._pickSpectator([normSender, ...ANALYTICAL_ORDER], false);
        if (!sender) continue;
        const delay = item.delay ?? 0.4;
        this._schedule(Math.max(0, delay - 0.35), () => this.showTyping(sender, 420));
        this._schedule(delay, () => {
          this.postMessage({
            senderId: sender,
            text: item.text,
            kind: 'secret',
            badgeText: 'PHASE 2',
            reactions: item.reactions || [{ emoji: '😮', count: Math.min(6, Math.max(1, this._aliveIds.size)) }],
            showToast: true,
            priority: 'critical',
          });
        });
      }
      this._schedule(6.5, () => {
        this._customPinned = null;
        this._renderPinnedIntelBanner();
      });
    } else {
      const fastLine = this._dialogue?.PHASE2_SCRIPT?.fast?.chatLine;
      const sender = this._pickSpectator(
        fastLine ? [fastLine.speaker, ...ANALYTICAL_ORDER] : ANALYTICAL_ORDER,
        false
      );
      if (sender) {
        this.postMessage({
          senderId: sender,
          text: fastLine?.text || this._pickFrom(FALLBACK_LINES.phase2Repeat),
          kind: 'secret',
          badgeText: 'OVERCLOCKED',
          showToast: true,
          priority: 'high',
        });
      }
      this._schedule(3.2, () => {
        this._customPinned = null;
        this._renderPinnedIntelBanner();
      });
    }
  }

  triggerEmployeeJoined(empOrId) {
    const id = normalizeParticipantId(empOrId);
    if (id === 'boss' || id === 'system') return;
    const p = this._getParticipant(empOrId);
    this._aliveIds.add(id);
    this._defeatedIds.delete(id);
    this._activeFighterId = id;
    this._bossPhase = 1;

    if (p.isSecret) {
      this.postSystemEvent(`${p.fullName} joined the meeting as an unscheduled guest.`, 'alert', {
        tone: 'alert',
        showToast: true,
        badgeText: 'UNSCHEDULED',
        priority: 'critical',
      });
      this.burstReactions(['😮', '⚠️', '🔥'], 6);
    } else {
      this.postSystemEvent(`${p.fullName} (${p.title}) entered The Prism Penthouse.`, 'hand');
    }

    // Run 2+ escalation opener from dialogue.js (@78)
    if (this._runNumber >= 2 && p.index === 1) {
      const opener = getRunOpener?.(this._runNumber)?.chatOpener;
      if (opener?.text) {
        const speaker = this._pickSpectator([opener.speaker, ...ANALYTICAL_ORDER], false);
        if (speaker) {
          this._schedule(1.1, () => {
            this.postMessage({
              senderId: speaker,
              text: opener.text,
              kind: 'chat',
              badgeText: `RUN ${this._runNumber}`,
              showToast: true,
              priority: 'normal',
            });
          });
        }
      }
    }

    // Live WorkLink Quick Polls on Wave 2 & Wave 5 (only when external worklink-polls.js is inactive & spectators remain!)
    if (!this._externalPollsActive && (p.index === 2 || p.index === 5) && !this._pollWavesFired.has(p.index) && this._getSurvivingSpectatorIds().length >= 4) {
      this._pollWavesFired.add(p.index);
      const pollCfg =
        p.index === 2
          ? {
              creatorId: 'emp_05_toby',
              question: 'Quick Poll: Who gets the 12-Jacket Vault if we win?',
              options: ['Auction for severance fund', 'Burn it in the keynote oven', 'Give all 12 to Devon'],
            }
          : {
              creatorId: 'emp_08_sora',
              question: 'Quick Poll: Should keynote charts require a Y-axis?',
              options: ['Yes — real numbers only', 'No — exponential vibes only'],
            };
      this._schedule(3.2, () => {
        if (this._getSurvivingSpectatorIds().length >= 3) {
          this.postPoll(pollCfg);
        }
      });
    }
  }

  triggerEmployeeDefeated(empOrId, _stats = null) {
    const id = normalizeParticipantId(empOrId);
    if (id === 'boss' || id === 'system') return;
    const p = this._getParticipant(empOrId);
    this._aliveIds.delete(id);
    this._defeatedIds.add(id);
    if (this._activeFighterId === id) {
      this._activeFighterId = null;
    }

    this.postSystemEvent(`${p.fullName} left the meeting.`, 'leave');

    const remaining = this._aliveIds.size;
    if (remaining === 0) {
      this.triggerVictoryAlone();
      return;
    }

    const banter = pickBanter?.('empDefeated', { aliveIds: this._getSurvivingSpectatorIds() });
    const speaker = this._pickSpectator(
      banter ? [banter.speaker, ...ANALYTICAL_ORDER] : ANALYTICAL_ORDER,
      false
    );
    if (!speaker) return;

    let text;
    if (remaining === 1) {
      text = 'Just me left on the call. Ride up starts now.';
    } else if (remaining <= 2) {
      text = 'Tiles are going dark fast. Make the next elevator trip count.';
    } else {
      text = banter?.text || `The stock just went up 4.2% because ${p.shortName} got laid off.`;
    }

    this._schedule(0.65, () => this.showTyping(speaker, 520));
    this._schedule(1.2, () => {
      const posted = this.postMessage({
        senderId: speaker,
        text,
        kind: 'chat',
        showToast: true,
        priority: 'high',
      });
      if (posted && remaining >= 3) {
        this._schedule(0.75, () => this.addReaction(posted.id, '💀', Math.min(3, remaining - 1)));
      }
    });
  }

  /**
   * Silently updates Call Intel ledger when worklink:observe fires (no chat spam!).
   */
  recordObservation(payload = {}) {
    const attackId = payload.attackId || payload.observedAttackId || payload.moveId;
    if (!attackId) return;
    const attackName = formatAttackName(attackId, payload.attackName || payload.moveName);
    const prev = this._intelMap.get(attackId);
    const count = Math.max(Number(payload.timesSeen ?? payload.count ?? 1), (prev?.count || 0) + 1);
    const confidence = Math.min(1, Math.max(0.15, Number(payload.confidence ?? prev?.confidence ?? 0.35)));
    this._intelMap.set(attackId, {
      key: attackId,
      attackId,
      attackName,
      habitType: prev?.habitType || (payload.spamCount >= 3 ? 'spam' : 'observe'),
      count,
      confidence,
      baited: prev?.baited || false,
      baitedCount: prev?.baitedCount || 0,
      updatedAt: this._simTime,
      note: prev?.note || (count >= 3 ? 'High repetition logged' : 'Watching startup frames'),
    });
    this._renderPinnedIntelBanner();
    if (this._viewTab === 'intel') this._renderFullFeed();
  }

  /**
   * Live WorkLink AI Call-Learning callout (@51 worklink:adapt / @11 worklink:learning / @10 worklink:learn_callout).
   */
  triggerCallLearning(payload = {}) {
    const attackId = payload.attackId || payload.observedAttackId || payload.moveId || 'generic';
    const attackName = formatAttackName(attackId, payload.attackName || payload.moveName);
    const rawReason = String(payload.reason || payload.habitType || payload.kind || 'spam').toLowerCase();
    const habitType = rawReason === 'healpunish' ? 'heal_punish' : rawReason;
    const confidence = Math.min(1, Math.max(0.3, Number(payload.confidence ?? payload.mastery ?? 0.72)));
    const count = Number(payload.timesSeen ?? payload.seenCount ?? payload.count ?? 3);
    const delaySec = payload.avgReleaseTime != null ? Number(payload.avgReleaseTime).toFixed(2) : '0.60';

    const intelKey = attackId !== 'generic' ? attackId : habitType;
    const prev = this._intelMap.get(intelKey);
    const entry = {
      key: intelKey,
      attackId,
      attackName,
      habitType,
      count: Math.max(count, (prev?.count || 0) + 1),
      confidence: Math.max(confidence, prev?.confidence || 0),
      baited: false,
      baitedCount: prev?.baitedCount || 0,
      updatedAt: this._simTime,
      note:
        payload.counterHint ||
        (habitType === 'delay'
          ? `Hold roll ~${delaySec}s`
          : habitType === 'grab'
            ? 'Sidestep — unblockable'
            : habitType === 'heal_punish'
              ? 'Heal only on boss recovery'
              : habitType === 'passive'
                ? 'Sprint-flank pressure'
                : 'Punish recovery window'),
    };
    this._intelMap.set(intelKey, entry);
    this._renderPinnedIntelBanner();
    if (this._viewTab === 'intel') this._renderFullFeed();

    // Pick analytical surviving spectator
    const dlgKey = resolveAttackDialogueKey(attackId);
    const dlgHabitKey = habitType === 'heal_punish' ? 'healPunish' : habitType;
    const dlgEntry =
      (dlgKey && pickCallLearningLine?.(dlgKey)) ||
      pickCallLearningLine?.(dlgHabitKey) ||
      null;

    const preferredSpeaker = payload.speakerId || dlgEntry?.speaker;
    const speaker = this._pickSpectator(
      preferredSpeaker ? [preferredSpeaker, ...ANALYTICAL_ORDER] : ANALYTICAL_ORDER,
      false
    );
    if (!speaker) return null;

    let text = payload.text || payload.calloutText || payload.message || '';
    if (!text) {
      if (dlgEntry?.text) {
        text = dlgEntry.text;
      } else {
        const bank = FALLBACK_LINES.learning[habitType] || FALLBACK_LINES.learning.generic;
        text = this._pickFrom(bank)
          .replace(/\{attackName\}/g, attackName)
          .replace(/\{count\}/g, String(entry.count))
          .replace(/\{delaySec\}/g, delaySec);
      }
    }

    const pct = Math.round(entry.confidence * 100);
    const tagPrefix = dlgEntry?.tag || 'LEARNED';
    const msg = this.postMessage({
      senderId: speaker,
      text,
      kind: 'learning',
      badgeText: `${tagPrefix} · ${pct}%`,
      moveLabel: attackId !== 'generic' && attackId !== 'heal_punish' && attackId !== 'keep_away' ? attackName : null,
      attackId,
      showToast: true,
      priority: 'high',
    });

    if (msg && this._aliveIds.size > 2) {
      const reactCount = Math.min(5, Math.max(1, this._aliveIds.size - 2));
      this._schedule(0.6, () => this.addReaction(msg.id, '👍', reactCount));
    }
    return msg;
  }

  /**
   * Player FEINTED / BAITED an employee who committed to WorkLink's learned timing!
   */
  triggerBaitBroken(payload = {}) {
    const attackId = payload.attackId || payload.moveId || null;
    const attackName = formatAttackName(attackId, payload.attackName || payload.moveName);

    let matched = null;
    if (attackId && this._intelMap.has(attackId)) {
      matched = this._intelMap.get(attackId);
    } else {
      for (const item of this._intelMap.values()) {
        if (!item.baited) matched = item;
      }
    }
    if (matched) {
      matched.baited = true;
      matched.baitedCount = (matched.baitedCount || 0) + 1;
      matched.confidence = Math.max(0.25, matched.confidence * 0.55);
      matched.baitedAt = this._simTime;
    }
    this._renderPinnedIntelBanner(true);
    if (this._viewTab === 'intel') this._renderFullFeed();

    const dlgEntry = pickBaitBrokenLine?.();
    const preferredSpeaker = payload.speakerId || dlgEntry?.speaker;
    const speaker = this._pickSpectator(
      preferredSpeaker ? [preferredSpeaker, ...ANALYTICAL_ORDER] : ANALYTICAL_ORDER,
      true
    );
    if (!speaker) return null;

    const raw = payload.text || dlgEntry?.text || this._pickFrom(FALLBACK_LINES.baitBroken);
    const text = raw.replace(/\{attackName\}/g, attackName);

    this.burstReactions(['😮', '💀'], 4);
    return this.postMessage({
      senderId: speaker,
      text,
      kind: 'bait_broken',
      badgeText: 'BAIT BROKEN!',
      moveLabel: attackId ? attackName : null,
      showToast: true,
      priority: 'critical',
    });
  }

  triggerRoomDestruction(zoneId, detail = {}) {
    const shortZone = String(zoneId || 'zone-01').replace(/_/g, '-').match(/zone-\d{2}/)?.[0] || 'zone-01';
    const banter = pickBanter?.('roomWreck', { zoneId: shortZone, aliveIds: this._getSurvivingSpectatorIds() });
    const speaker = this._pickSpectator(
      banter ? [banter.speaker, 'emp_12_hank', 'emp_05_toby', 'emp_02_chloe'] : ['emp_12_hank', 'emp_05_toby', 'emp_02_chloe'],
      false
    );
    if (!speaker) return null;
    const text = detail.text || banter?.text || 'There goes the security deposit on The Prism Penthouse.';
    return this.postMessage({
      senderId: speaker,
      text,
      kind: 'chat',
      badgeText: shortZone === 'zone-02' ? 'PRISMVERSE' : 'FACILITIES',
      showToast: true,
      priority: 'high',
    });
  }

  triggerInteractiveEasterEgg(payload = {}) {
    const kind = payload.kind || payload.easterEggId || '';
    const text = payload.text || FALLBACK_LINES.easterEggs[kind];
    if (!text) return null;
    const speaker = this._pickSpectator(
      kind === 'qa_devkit' ? ['emp_06_elena', 'emp_08_sora'] : ['emp_06_elena', 'emp_02_chloe', 'emp_05_toby'],
      false
    );
    if (!speaker) return null;
    return this.postMessage({
      senderId: speaker,
      text,
      kind: kind === 'qa_devkit' ? 'secret' : 'chat',
      badgeText: kind === 'qa_devkit' ? 'VRDT-0001' : kind === 'kitchen_oven_detonate' ? 'PRISMVERSE' : 'EASTER EGG',
      showToast: true,
      priority: 'critical',
    });
  }

  triggerSecretArrival(payload = {}) {
    const empId = normalizeParticipantId(payload.employeeId || payload.secretId || 'emp_11_auditor');
    const p = this._getParticipant(empId);
    this.postSystemEvent(`⚠️ ${p.fullName} (${p.title}) joined the call!`, 'alert', {
      tone: 'alert',
      showToast: false,
      badgeText: 'SECRET CHALLENGER',
      priority: 'critical',
    });
    const banter = pickBanter?.('runSecret', { aliveIds: this._getSurvivingSpectatorIds() });
    const speaker = this._pickSpectator(banter ? [banter.speaker] : null, false);
    if (speaker && banter?.text) {
      this._schedule(0.7, () => {
        this.postMessage({
          senderId: speaker,
          text: banter.text,
          kind: 'secret',
          badgeText: 'ALERT',
          showToast: true,
          priority: 'high',
        });
      });
    }
  }

  /**
   * Defeat Chair-Takeover (@87): winning employee becomes Organizer & posts their announcement.
   */
  triggerBossDefeated(winnerEmpOrId, takeoverLine = '') {
    const winnerId = normalizeParticipantId(winnerEmpOrId || this._activeFighterId || 'emp_01_devon');
    // The run, the boss, the scene and the meeting window all report the same loss: it's told once
    const now = Date.now();
    if (this._takeoverSaid?.id === winnerId && now - this._takeoverSaid.at < 20000) return;
    this._takeoverSaid = { id: winnerId, at: now };
    const winner = this._getParticipant(winnerEmpOrId || winnerId);
    this._organizerId = winnerId;

    this.postSystemEvent('Jett Mercer was removed as Organizer.', 'alert', { tone: 'alert' });
    this.postSystemEvent(`${winner.fullName} is now the Organizer.`, 'crown', { tone: 'crown' });
    this.setPinnedBanner(
      `New Organizer: ${winner.fullName}`,
      `${winner.title} has assumed executive chair privileges.`,
      'neutral',
      'cc'
    );

    const takeoverData = getTakeoverSpeech?.(winner.dialogueKey || winnerId);
    const announcement =
      takeoverLine ||
      takeoverData?.text ||
      'Effective immediately, the layoff is rescinded. Snacks and one-on-ones are back.';

    this._schedule(0.5, () => {
      const msg = this.postMessage({
        senderId: winnerId,
        text: announcement,
        kind: 'takeover',
        badgeText: 'ORGANIZER',
        showToast: false,
        priority: 'critical',
      });
      this.burstReactions(['👏', '🔥', '🎉'], 8);
      if (msg && this._aliveIds.size > 1) {
        this._schedule(0.45, () => this.addReaction(msg.id, '👏', Math.min(9, this._aliveIds.size)));
        this._schedule(0.95, () => this.addReaction(msg.id, '🔥', Math.min(6, Math.max(1, this._aliveIds.size - 1))));
      }
      // Post coworker celebration replies from dialogue.js TAKEOVER_SPEECHES
      if (Array.isArray(takeoverData?.chatBurst)) {
        takeoverData.chatBurst.forEach((reply, idx) => {
          this._schedule(1.2 + idx * 0.65, () => {
            if (reply.speaker === 'system') {
              this.postSystemEvent(reply.text, 'crown', { tone: 'crown' });
            } else {
              this.postMessage({
                senderId: reply.speaker,
                text: reply.text,
                showToast: false,
              });
            }
          });
        });
      }
    });
  }

  triggerVictoryAlone(opts = {}) {
    if (this._soloTriggered) return;
    this._soloTriggered = true;
    this._aliveIds.clear();
    this._activeFighterId = null;
    this._typingMap.clear();
    this._updateTypingBar();
    this._clearActiveToasts();

    this.setPinnedBanner(
      "You're the only one here.",
      'Waiting for others to join... (0 attendees remaining)',
      'neutral',
      'cc'
    );
    this.postSystemEvent('Everyone else has left the meeting.', 'leave');

    const closing =
      opts.isKyleVictory
        ? this._dialogue?.VICTORY_SCRIPT?.secretKyleRun?.chatClosing
        : this._runNumber > 1
          ? this._dialogue?.VICTORY_SCRIPT?.repeatRun?.chatClosing
          : this._dialogue?.VICTORY_SCRIPT?.run1?.chatClosing;

    if (Array.isArray(closing)) {
      for (const item of closing) {
        this._schedule(item.delay || 0, () => {
          if (item.speaker === 'system') {
            this.postSystemEvent(item.text, 'solo', {
              tone: item.text.includes("only one here") ? 'solo' : 'normal',
            });
          } else {
            this.postMessage({
              senderId: item.speaker,
              text: item.text,
              kind: 'organizer',
              showToast: false,
            });
          }
        });
      }
    } else {
      this.postSystemEvent("You're the only one here.", 'solo', { tone: 'solo' });
    }
  }

  triggerCombatEvent(type, payload = {}) {
    if (this._aliveIds.size <= 1) return null;
    const now = this._simTime;
    const minGap = type === 'bossBigHit' || type === 'empFakeHeal' ? 3.5 : 5.5;
    if (now - this._lastBanterAt < minGap) return null;

    if (type === 'bossAttack' && payload.attackId) {
      const dlgKey = resolveAttackDialogueKey(payload.attackId);
      const line = dlgKey && FALLBACK_LINES.bossAttackFlavor[dlgKey];
      const lastForMove = this._lastFlavorByMove.get(dlgKey) ?? -99;
      if (!line || now - lastForMove < 26) return null;
      const speaker = this._pickSpectator(null, false);
      if (!speaker) return null;
      this._lastFlavorByMove.set(dlgKey, now);
      this._lastBanterAt = now;
      return this.postMessage({ senderId: speaker, text: line, kind: 'chat', showToast: true, priority: 'normal' });
    }

    if (type === 'hankPolish') {
      const speaker = this._pickSpectator(null, false);
      if (!speaker) return null;
      this._lastBanterAt = now;
      return this.postMessage({
        senderId: speaker,
        text: this._pickFrom(FALLBACK_LINES.hankPolish),
        kind: 'chat',
        badgeText: 'FACILITIES',
        showToast: true,
        priority: 'high',
      });
    }

    const dlgBanterKey = type === 'bossDamaged' ? 'bossHurt' : type;
    const entry = pickBanter?.(dlgBanterKey, { aliveIds: this._getSurvivingSpectatorIds() });
    const speaker = this._pickSpectator(entry ? [entry.speaker] : null, false);
    if (!speaker) return null;
    let text = payload.text || entry?.text;
    if (!text) return null;
    // Dynamically @mention active fighter on stamina exhaustion & open heal coaching!
    if ((type === 'empLowStamina' || type === 'empHeal') && this._activeFighterId && !text.startsWith('@')) {
      const activeEmp = this._getParticipant(this._activeFighterId);
      if (activeEmp?.shortName) {
        text = `@${activeEmp.shortName} ${text}`;
      }
    }
    this._lastBanterAt = now;
    return this.postMessage({ senderId: speaker, text, kind: 'chat', showToast: true, priority: 'normal' });
  }

  /**
   * Live WorkLink Quick Poll inside Meeting Chat — surviving coworkers cast votes live!
   */
  postPoll({ id = null, creatorId = 'emp_05_toby', question = '', options = [] } = {}) {
    if (this._destroyed || !question || !Array.isArray(options) || options.length < 2) return null;
    const pollId = id || `wlp-${this._msgSeq++}`;
    const creator = this._getParticipant(
      this._aliveIds.has(normalizeParticipantId(creatorId)) ? creatorId : this._pickSpectator(null, false) || 'emp_05_toby'
    );
    const poll = {
      id: pollId,
      kind: 'poll',
      senderId: creator.id,
      senderName: creator.fullName,
      shortName: creator.shortName,
      question: String(question),
      text: `Poll: ${question}`,
      options: options.map((label, idx) => ({ idx, label: String(label), votes: idx === 0 ? 1 : 0 })),
      totalVotes: 1,
      timestamp: this._formatMeetingTime(),
      simTime: this._simTime,
    };
    this._polls.set(pollId, poll);
    this._messages.push(poll);
    if (this._messages.length > 120) this._messages.shift();
    if (this._viewTab === 'chat' && this._dom.feed) {
      this._appendPollDOM(poll);
    }

    // Surviving spectators cast realistic staggered votes
    const voters = this._getSurvivingSpectatorIds().filter((vid) => vid !== creator.id);
    voters.forEach((vid, i) => {
      this._schedule(0.9 + i * 0.75, () => {
        if (this._defeatedIds.has(vid) || !this._aliveIds.has(vid)) return;
        const choice = i % 3 === 0 ? 0 : i % poll.options.length;
        this.castPollVote(pollId, choice);
      });
    });
    return poll;
  }

  castPollVote(pollId, optionIndex = 0) {
    const poll = this._polls.get(pollId);
    if (!poll || !poll.options[optionIndex]) return;
    poll.options[optionIndex].votes += 1;
    poll.totalVotes += 1;
    if (this._dom.feed) {
      const node = this._dom.feed.querySelector(`[data-poll-id="${pollId}"]`);
      if (node) {
        node.innerHTML = this._renderPollInnerHTML(poll);
      }
    }
  }

  /**
   * Syncs a live poll pushed from src/systems/worklink-polls.js (@56) directly into Meeting Chat.
   */
  syncExternalPoll(rawPoll, settledInfo = null) {
    if (this._destroyed || !rawPoll || !rawPoll.question) return null;
    this._externalPollsActive = true;
    const pollId = rawPoll.id || `wlp-ext-${this._msgSeq++}`;
    const existing = this._polls.get(pollId);
    const options = Array.isArray(rawPoll.options)
      ? rawPoll.options.map((o, idx) => ({
          idx,
          id: o.id || String(idx),
          label: String(o.label || `Option ${idx + 1}`),
          votes: Number(o.votes ?? 0),
          pct: o.pct != null ? Number(o.pct) : null,
        }))
      : [];
    const totalVotes = Math.max(1, options.reduce((acc, o) => acc + (o.votes || 0), 0));

    const poll = existing || {
      id: pollId,
      kind: 'poll',
      senderId: 'worklink_poll',
      senderName: rawPoll.author || 'WorkLink Polls',
      shortName: rawPoll.author || 'WorkLink Polls',
      question: String(rawPoll.question),
      text: `Poll: ${rawPoll.question}`,
      options,
      totalVotes,
      settled: false,
      winnerIndex: -1,
      isUpset: false,
      summaryText: '',
      timestamp: this._formatMeetingTime(),
      simTime: this._simTime,
    };

    poll.options = options;
    poll.totalVotes = totalVotes;
    if (settledInfo) {
      poll.settled = true;
      poll.winnerIndex = settledInfo.winnerIndex ?? -1;
      poll.isUpset = Boolean(settledInfo.isUpset);
      poll.summaryText = rawPoll.summaryText || settledInfo.summaryText || '';
    }

    if (!existing) {
      this._polls.set(pollId, poll);
      this._messages.push(poll);
      if (this._messages.length > 120) this._messages.shift();
      if (this._viewTab === 'chat' && this._dom.feed) {
        this._appendPollDOM(poll);
      }
      if (this._toastsEnabled && !this._open) {
        this._enqueueToast({
          id: pollId,
          senderId: 'worklink_poll',
          senderName: poll.senderName,
          text: poll.question,
          kind: 'system',
          badgeText: 'LIVE POLL',
          priority: 'normal',
        });
      }
    } else if (this._dom.feed) {
      const node = this._dom.feed.querySelector(`[data-poll-id="${pollId}"]`);
      if (node) node.innerHTML = this._renderPollInnerHTML(poll);
    }

    if (settledInfo?.isUpset) {
      this.burstReactions(['🤯', '🔥', '💀'], 6);
    }
    return poll;
  }

  triggerSubtitleTranscript(speakerName, text, senderId = null) {
    if (!text) return;
    const pid = senderId ? normalizeParticipantId(senderId) : normalizeParticipantId(speakerName);
    const p = this._getParticipant(senderId || { id: pid, fullName: speakerName });
    const entry = {
      id: `wlt-${this._msgSeq++}`,
      senderId: p.id,
      senderName: speakerName || p.fullName,
      text: String(text),
      timestamp: this._formatMeetingTime(),
    };
    this._transcript.push(entry);
    if (this._transcript.length > 100) this._transcript.shift();
    if (this._viewTab === 'transcript' && this._dom.feed) {
      this._appendTranscriptDOM(entry);
    }
  }

  // ---------------------------------------------------------------------------
  // EventBus Auto-Wiring (100% synced w/ src/contracts/events.js & @51 & @10 & @75)
  // ---------------------------------------------------------------------------
  bindEventBus(bus) {
    if (!bus || typeof bus.on !== 'function') return;
    this._unbindEventBus();
    this._eventBus = bus;

    const listen = (names, handler) => {
      for (const name of names) {
        const unsub = bus.on(name, (payload) => {
          try {
            handler(payload || {});
          } catch (err) {
            console.warn(`[meeting-chat] handler error for "${name}":`, err);
          }
        });
        if (typeof unsub === 'function') {
          this._unsubscribers.push(unsub);
        } else if (typeof bus.off === 'function') {
          this._unsubscribers.push(() => bus.off(name, handler));
        }
      }
    };

    // Lifecycle & waves (src/contracts/events.js)
    listen(['run:started', 'run:start', 'game:reset'], (p) => {
      this.resetForNewRun(p.runNumber || p.runCount || 1, p.rosterIds || p.roster || null);
      if (p.practice) {
        this.postSystemEvent('Keynote Rehearsal Mode active — CEO HP locked.', 'record');
      }
    });
    listen(['wave:started', 'fight:start', 'employee:spawn', 'employee:joined'], (p) => {
      const emp = p.employee || p.employeeId || p.id;
      if (emp) this.triggerEmployeeJoined(emp);
    });
    listen(['wave:cleared', 'emp:dead', 'employee:defeated', 'employee_defeated'], (p) => {
      const emp = p.employee || p.employeeId || p.id;
      if (emp) this.triggerEmployeeDefeated(emp, p);
    });
    listen(['run:ended'], (p) => {
      if (p.victory) {
        this.triggerVictoryAlone({ isKyleVictory: p.defeatedKyle });
      } else if (p.defeatedBy) {
        this.triggerBossDefeated(p.defeatedBy, p.takeoverLine);
      }
    });

    // Cinematics & Phase 2
    listen(['cinematic:opening:beat', 'opening:beat'], (p) => {
      if (p.beat) this.triggerOpeningRevolt(p.beat);
    });
    // The burst of messages comes once, when the scene cuts to the call (scene-phase2.js asks for it there).
    listen(['boss:phase2:start', 'boss:phase2', 'phase2:start'], () => {
      this._bossPhase = 2;
    });
    listen(['boss:dead', 'boss:defeated', 'defeat:takeover'], (p) => {
      const who = p.killerId || p.winnerId || p.winner || p.employee || p.employeeId;
      if (who) this.triggerBossDefeated(who, p.takeoverLine || p.line); // the scene says winnerId; unread, it guessed the last fighter and pinned Hank while Maren sat there
    });
    listen(['game:victory', 'victory:alone'], (p) => {
      this.triggerVictoryAlone(p);
    });

    // Live WorkLink Learning Engine (@51 + @11 + @10)
    listen(['worklink:observe'], (p) => {
      this.recordObservation(p);
    });
    listen(['worklink:adapt', 'worklink:learning', 'worklink:learn_callout', 'ai:learned', 'ai:adapted'], (p) => {
      this.triggerCallLearning(p);
    });
    listen(['worklink:feinted', 'worklink_feinted', 'combat:counter_bait', 'ai:baitBroken', 'boss:attack:feint'], (p) => {
      this.triggerBaitBroken(p);
    });
    listen(['combat:ood_hit'], (p) => {
      this.triggerBaitBroken({
        ...p,
        text: p.text || `Out-of-distribution move! ${formatAttackName(p.attackId)} was NOT in the call notes!`,
      });
    });
    listen(['combat:fake_heal_punished'], () => {
      this.triggerBaitBroken({
        text: 'He didn\'t bite the fake espresso sip! Read right through it!',
      });
    });

    // Direct chat messages & transcripts
    listen(['worklink:chat', 'chat:message'], (p) => {
      this.postMessage(p);
    });
    listen(['dialogue:line', 'subtitle:line', 'voice:spoken'], (p) => {
      this.triggerSubtitleTranscript(p.speakerName || p.speaker, p.text || p.line, p.speakerId || p.senderId);
    });

    // Employee combat states (@11 + @51)
    listen(['emp:exhausted', 'employee:exhausted', 'employee_exhausted'], () => {
      this.triggerCombatEvent('empLowStamina');
    });
    listen(['emp:heal:start', 'employee:heal_start', 'employee_heal_start'], () => {
      this.triggerCombatEvent('empHeal');
    });
    listen(['employee:state'], (p) => {
      if (p.subtype === 'exhausted') this.triggerCombatEvent('empLowStamina');
      else if (p.subtype === 'heal_start') this.triggerCombatEvent('empHeal');
      else if (p.subtype === 'fake_heal') this.triggerCombatEvent('empFakeHeal');
    });
    listen(['boss:attack:windup', 'boss:attack'], (p) => {
      this.triggerCombatEvent('bossAttack', p);
    });
    listen(['boss:grab:slam', 'boss:big_hit'], () => {
      this.triggerCombatEvent('bossBigHit');
    });
    listen(['boss:staggered', 'boss:poise_break'], () => {
      this.triggerCombatEvent('bossDamaged');
    });

    // Arena destruction, Easter eggs, Hank floor buffer & Secrets (@66, @73, @10)
    listen(['arena:prop:destroyed', 'arena:zone_destroyed', 'room:wrecked'], (p) => {
      this.triggerRoomDestruction(p.zoneId || p.zone || 'zone-01', p);
    });
    listen(['arena:interactive', 'arena:easter_egg_triggered'], (p) => {
      this.triggerInteractiveEasterEgg(p);
    });
    listen(['hazard:clear'], (p) => {
      if (p.polishFloor || String(p.source || '').includes('hank')) {
        this.triggerCombatEvent('hankPolish');
      }
    });
    listen(['meta:secret', 'secret:triggered'], (p) => {
      this.triggerSecretArrival(p);
    });
    listen(['emp:tether_break'], () => {
      this.postSystemEvent('Compliance Red-Tape Tether snapped!', 'alert', { showToast: true, badgeText: 'UNCHAINED' });
    });
    listen(['emp:helmet_pop'], () => {
      const speaker = this._pickSpectator(null, false);
      if (speaker) {
        this.postMessage({
          senderId: speaker,
          text: 'THE FOUNDRY BOX JUST POPPED OFF KYLE\'S HEAD!!',
          kind: 'secret',
          badgeText: 'QA PHASE',
          showToast: true,
          priority: 'critical',
        });
      }
    });
    listen(['run:usurper_defeated'], (p) => {
      this.postSystemEvent(`Acting CEO ${p.name || 'Usurper'} evicted from executive privileges.`, 'crown', {
        tone: 'crown',
        showToast: true,
        badgeText: 'RECLAIMED',
      });
    });

    // Canonical state machine hook (src/contracts/constants.js GAME_STATE)
    listen(['state:changed'], (p) => {
      const next = String(p.next || '').toUpperCase();
      if (next === 'CINEMATIC_VICTORY') this.triggerVictoryAlone(p.meta || {});
    });

    // WorkLink Organizer Privileges (@7: [1] Mute All, [2] Share Slide, [3] ● REC)
    listen(['organizer:mute:start'], (p) => {
      this._attendeesMuted = true;
      const dur = p.durationSec ? `${Number(p.durationSec).toFixed(1)}s` : '8.5s';
      this.setPinnedBanner(
        '🔇 All Attendees Muted',
        `WorkLink Call-Learning frozen (${dur}). Attendees cannot coordinate timings.`,
        'alert',
        'alert'
      );
      if (this._dom.composerInput) {
        this._dom.composerInput.placeholder = 'Attendee chat muted by Organizer';
      }
      this.postSystemEvent(`Jett Mercer muted all attendees (${dur}).`, 'alert', {
        tone: 'alert',
        showToast: true,
        badgeText: 'MUTED ALL',
        priority: 'high',
      });
    });
    listen(['organizer:mute:override'], (p) => {
      this._attendeesMuted = false;
      this._customPinned = null;
      this._renderPinnedIntelBanner();
      if (this._dom?.composerInput) this._dom.composerInput.placeholder = 'Type a message';
      const byName = p.byName || p.overrideBy || 'Admin Veteran';
      this.postSystemEvent(`⚠️ ${byName} bypassed Mute All via Admin Override!`, 'alert', {
        tone: 'alert',
        showToast: true,
        badgeText: 'UNMUTED',
        priority: 'critical',
      });
      this.burstReactions(['😡', '🎙️'], 5);
    });
    listen(['organizer:mute:end'], () => {
      this._attendeesMuted = false;
      this._customPinned = null;
      this._renderPinnedIntelBanner();
      if (this._dom?.composerInput) this._dom.composerInput.placeholder = 'Type a message';
      const speaker = this._pickSpectator(null, false);
      if (speaker) {
        this.postMessage({
          senderId: speaker,
          text: 'Unmuted! Did he seriously just mute the entire company mid-swing?!',
          kind: 'chat',
          showToast: true,
          priority: 'normal',
        });
      }
    });
    listen(['organizer:slide:start'], (p) => {
      const slide = p.slide || p;
      const title = slide.title || 'KeyPulse Q4 Benchmark';
      this.postSystemEvent(`Jett Mercer started screen sharing: "${title}"`, 'record');
      const speaker = this._pickSpectator(['emp_02_chloe', 'emp_06_elena', 'emp_08_sora', 'emp_05_toby'], false);
      if (speaker) {
        this.postMessage({
          senderId: speaker,
          text: slide.chatGroan || 'Notice there are STILL zero numbers on the Y-axis!',
          kind: 'chat',
          badgeText: 'SCREEN SHARE',
          showToast: true,
          priority: 'high',
        });
      }
    });
    listen(['organizer:record:toggled'], (p) => {
      const on = Boolean(p.recording ?? p.active ?? p.enabled);
      this.postSystemEvent(
        on ? '● Recording started — WorkLink Call Intelligence boosted 1.5×!' : 'Recording paused by Organizer.',
        'record',
        { showToast: true, badgeText: on ? '● REC WAGER' : 'REC PAUSED', priority: 'high' }
      );
      if (on) {
        const speaker = this._pickSpectator(['emp_08_sora', 'emp_07_darius', 'emp_09_gideon'], false);
        if (speaker) {
          this._schedule(0.65, () => {
            this.postMessage({
              senderId: speaker,
              text: 'Thanks for recording the VOD, Jett. Call intelligence training 1.5× faster now.',
              kind: 'learning',
              badgeText: 'LEARNS 1.5×',
              showToast: true,
              priority: 'high',
            });
          });
        }
      }
    });

    // Live WorkLink Polls & T5T Offboarding Dossier (@56 worklink-polls.js)
    listen(['worklink:poll:open'], (p) => {
      if (p.poll) this.syncExternalPoll(p.poll, null);
    });
    listen(['worklink:poll:settled'], (p) => {
      if (p.poll) this.syncExternalPoll(p.poll, p);
    });
    listen(['worklink:t5t_complete'], (p) => {
      const b = p.bounty;
      if (!b) return;
      this.postMessage({
        senderId: 't5t_bot',
        text: `${b.title} — ${b.chatLine || b.rewardText || 'Stunt approved'}`,
        kind: 'bait_broken',
        badgeText: `STUNT ${p.totalUnlocked || 1}/${p.totalCount || 13}`,
        showToast: true,
        priority: 'critical',
      });
    });

    // Bonus Reactive Systems (@3 combat-feel, @63 facilities-grid, @10 career-echoes)
    listen(['combat:feint_bait'], (p) => {
      this.triggerBaitBroken(p);
    });
    listen(['facilities:brownout'], (p) => {
      this.postSystemEvent(
        p.message || '⚠️ 480V Breaker Tripped — Penthouse auxiliary lighting degraded!',
        'alert',
        { tone: 'alert', showToast: true, badgeText: '480V BROWNOUT', priority: 'critical' }
      );
    });
    listen(['career:echo_reclaimed'], (p) => {
      const speaker = this._pickSpectator(null, false);
      if (speaker) {
        this.postMessage({
          senderId: speaker,
          text: p.chatLine || 'He just reclaimed his severance dividend from last quarter!',
          kind: 'chat',
          badgeText: 'DIVIDEND',
          showToast: true,
          priority: 'high',
        });
      }
    });
  }

  _unbindEventBus() {
    for (const unsub of this._unsubscribers) {
      try {
        unsub();
      } catch {
        // Ignore teardown errors
      }
    }
    this._unsubscribers = [];
  }

  // ---------------------------------------------------------------------------
  // DOM Rendering Helpers
  // ---------------------------------------------------------------------------
  _renderFullFeed() {
    const feed = this._dom.feed;
    if (!feed) return;
    feed.innerHTML = '';

    if (this._viewTab === 'chat') {
      const sep = document.createElement('div');
      sep.className = 'wl-chat-date-sep';
      sep.textContent =
        this._runNumber > 1
          ? `Today · All-Hands #${this._runNumber}: Strategic Restructuring`
          : 'Today · All-Hands: Strategic Restructuring';
      feed.appendChild(sep);

      for (const m of this._messages) {
        if (m.kind === 'system') this._appendSystemDOM(m, false);
        else if (m.kind === 'poll') this._appendPollDOM(m, false);
        else this._appendMessageDOM(m, false);
      }
      this._scrollToBottom(true);
    } else if (this._viewTab === 'transcript') {
      if (this._transcript.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'wl-intel-empty';
        empty.textContent = 'Live transcription active. Spoken lines from Jett Mercer and employees appear here in real time.';
        feed.appendChild(empty);
      } else {
        for (const t of this._transcript) {
          this._appendTranscriptDOM(t, false);
        }
        this._scrollToBottom(true);
      }
    } else if (this._viewTab === 'intel') {
      this._renderIntelTabDOM();
    }
  }

  _appendSystemDOM(msg, scroll = true) {
    if (!this._dom.feed) return;
    const row = document.createElement('div');
    row.className = `wl-chat-sys${msg.tone && msg.tone !== 'normal' ? ` sys-${msg.tone}` : ''}`;
    const iconSvg =
      msg.icon === 'leave'
        ? SVGS.sysLeave
        : msg.icon === 'hand'
          ? SVGS.sysHand
          : msg.icon === 'record'
            ? SVGS.sysRecord
            : msg.icon === 'alert'
              ? SVGS.sysAlert
              : msg.icon === 'crown'
                ? SVGS.sysCrown
                : '';
    row.innerHTML = `${iconSvg ? `<span class="wl-chat-sys-icon">${iconSvg}</span>` : ''}<span>${escapeHtml(msg.text)}</span>`;
    this._dom.feed.appendChild(row);
    if (scroll) this._scrollToBottom(false);
  }

  _appendMessageDOM(msg, scroll = true) {
    if (!this._dom.feed) return;
    const participant = this._getParticipant(msg.senderId);
    const isSelf = msg.kind === 'organizer' || msg.senderId === this._organizerId;

    const row = document.createElement('div');
    row.className = `wl-msg-row${isSelf ? ' is-self' : ''}`;
    row.setAttribute('data-msg-id', msg.id);

    let badgeHTML = '';
    if (msg.badgeText || msg.moveLabel) {
      const cls =
        msg.kind === 'learning'
          ? 'wl-badge-intel'
          : msg.kind === 'bait_broken'
            ? 'wl-badge-bait'
            : 'wl-badge-alert';
      badgeHTML = `<div class="wl-msg-badge-row">
        ${msg.badgeText ? `<span class="wl-badge ${cls}">${escapeHtml(msg.badgeText)}</span>` : ''}
        ${msg.moveLabel ? `<span class="wl-badge wl-badge-move">${escapeHtml(msg.moveLabel)}</span>` : ''}
      </div>`;
    }

    const reactionsHTML = this._renderReactionsHTML(msg.reactions);

    row.innerHTML = `
      ${this._buildAvatarHTML(participant)}
      <div class="wl-msg-col">
        <div class="wl-msg-meta">
          <span class="wl-msg-sender">${escapeHtml(msg.senderName)}</span>
          ${msg.kind === 'learning' && msg.role ? `<span class="wl-msg-role">${escapeHtml(msg.role)}</span>` : ''}
          <span class="wl-msg-time">${escapeHtml(msg.timestamp)}</span>
        </div>
        <div class="wl-msg-bubble kind-${escapeHtml(msg.kind)}">
          ${badgeHTML}
          <div>${formatMessageTextHTML(msg.text)}${msg.edited ? '<span class="wl-msg-edited">(edited)</span>' : ''}</div>
        </div>
        <div class="wl-reactions" data-reactions>${reactionsHTML}</div>
      </div>
    `;

    this._dom.feed.appendChild(row);
    if (scroll) this._scrollToBottom(false);
  }

  _renderPollInnerHTML(poll) {
    const total = Math.max(1, poll.totalVotes);
    const optsHTML = poll.options
      .map((opt, idx) => {
        const pct = opt.pct != null ? Math.round(opt.pct) : Math.round((opt.votes / total) * 100);
        const isWinner = poll.settled && poll.winnerIndex === idx;
        const fillStyle = isWinner
          ? `width:${pct}%;background:${poll.isUpset ? 'rgba(76,255,26,0.28)' : 'rgba(127,133,245,0.38)'}`
          : `width:${pct}%`;
        return `<div class="wl-poll-opt"${isWinner ? ' style="border-color:rgba(76,255,26,0.55)"' : ''}>
          <div class="wl-poll-opt-fill" style="${fillStyle}"></div>
          <span class="wl-poll-opt-label">${isWinner ? '✓ ' : ''}${escapeHtml(opt.label)}</span>
          <span class="wl-poll-opt-votes">${opt.votes} (${pct}%)</span>
        </div>`;
      })
      .join('');
    const footText = poll.settled
      ? poll.isUpset
        ? `ODDS SHATTERED! ${poll.summaryText || 'Nobody expected this'}`
        : `Closed · ${poll.summaryText || `${poll.totalVotes} responses`}`
      : `${poll.totalVotes} ${poll.totalVotes === 1 ? 'response' : 'responses'} from active attendees`;
    return `
      <div class="wl-poll-eyebrow">${poll.isUpset ? 'WorkLink Poll · UPSET!' : 'WorkLink Poll'} · ${escapeHtml(poll.shortName)} · ${escapeHtml(poll.timestamp)}</div>
      <div class="wl-poll-q">${escapeHtml(poll.question)}</div>
      ${optsHTML}
      <div class="wl-poll-foot">${escapeHtml(footText)}</div>
    `;
  }

  _appendPollDOM(poll, scroll = true) {
    if (!this._dom.feed) return;
    const card = document.createElement('div');
    card.className = 'wl-poll-card';
    card.setAttribute('data-poll-id', poll.id);
    card.innerHTML = this._renderPollInnerHTML(poll);
    this._dom.feed.appendChild(card);
    if (scroll) this._scrollToBottom(false);
  }

  _appendTranscriptDOM(entry, scroll = true) {
    if (!this._dom.feed) return;
    const p = this._getParticipant(entry.senderId);
    const row = document.createElement('div');
    row.className = 'wl-transcript-row';
    row.innerHTML = `
      ${this._buildAvatarHTML(p)}
      <div class="wl-msg-col">
        <div class="wl-msg-meta">
          <span class="wl-msg-sender">${escapeHtml(entry.senderName)}</span>
          <span class="wl-msg-time">${escapeHtml(entry.timestamp)}</span>
        </div>
        <div class="wl-transcript-text">${escapeHtml(entry.text)}</div>
      </div>
    `;
    this._dom.feed.appendChild(row);
    if (scroll) this._scrollToBottom(false);
  }

  _renderIntelTabDOM() {
    const feed = this._dom.feed;
    if (!feed) return;
    const entries = [...this._intelMap.values()].sort((a, b) => b.updatedAt - a.updatedAt);
    if (entries.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'wl-intel-empty';
      empty.textContent =
        'No Boss patterns logged yet. Employees watching on WorkLink analyze repeated moves and delayed timings—vary your rhythm or feint to break their reads.';
      feed.appendChild(empty);
      return;
    }

    for (const item of entries) {
      const card = document.createElement('div');
      card.className = 'wl-intel-card';
      const pct = Math.round(item.confidence * 100);
      card.innerHTML = `
        <div class="wl-intel-card-head">
          <span class="wl-intel-card-name">${escapeHtml(item.attackName)}</span>
          <span class="wl-badge ${item.baited ? 'wl-badge-bait' : 'wl-badge-intel'}">${
            item.baited ? 'BAITED!' : `${pct}% READ`
          }</span>
        </div>
        <div class="wl-intel-bar">
          <div class="wl-intel-bar-fill${item.baited ? ' is-baited' : ''}" style="width:${pct}%"></div>
        </div>
        <div class="wl-chat-pinned-sub">${escapeHtml(item.note)} · Observed ${item.count}x${
          item.baitedCount ? ` · Feinted ${item.baitedCount}x` : ''
        }</div>
      `;
      feed.appendChild(card);
    }
  }

  _renderPinnedIntelBanner(flashBait = false) {
    const count = this._intelMap.size;
    if (this._dom.intelCount) {
      this._dom.intelCount.textContent = String(count);
      this._dom.intelCount.style.display = count > 0 ? 'inline-block' : 'none';
    }
    if (!this._dom.pinned || this._customPinned) return;

    if (count === 0) {
      this._dom.pinned.classList.add('is-hidden');
      return;
    }

    const recent = [...this._intelMap.values()]
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, 4);

    this._dom.pinned.className = `wl-chat-pinned ${flashBait ? 'tone-bait' : 'tone-intel'}`;
    this._dom.pinnedHead.innerHTML = `${SVGS.intel}<span>Shared Call Notes · ${count} ${
      count === 1 ? 'pattern' : 'patterns'
    } logged</span>`;
    this._dom.pinnedSub.textContent = flashBait
      ? 'Boss broke the call read! Waiting employees are recalibrating.'
      : 'Employees watching on WorkLink adapt to repeated moves. Vary timing to bait them.';
    this._dom.pinnedSub.style.display = 'block';

    this._dom.intelChips.innerHTML = recent
      .map((item) => {
        const pct = Math.round(item.confidence * 100);
        const isBaitable = !item.baited && item.confidence >= 0.58;
        return `<span class="wl-intel-chip${item.baited ? ' is-baited' : isBaitable ? ' is-baitable' : ''}">
          <span class="wl-chip-label">${escapeHtml(item.attackName)}</span>
          <span class="wl-chip-pct">${item.baited ? 'BAITED!' : `${pct}%`}</span>
          ${isBaitable ? '<span class="wl-chip-bait-tag">FEINTABLE</span>' : ''}
        </span>`;
      })
      .join('');
  }

  _renderReactionsHTML(reactions) {
    if (!Array.isArray(reactions) || reactions.length === 0) return '';
    return reactions
      .map((r) => `<span class="wl-reaction-pill">${escapeHtml(r.emoji)}<span class="wl-rcount">${r.count}</span></span>`)
      .join('');
  }

  _updateTypingBar() {
    if (!this._dom.typingBar || !this._dom.typingLabel) return;
    const activeNames = [];
    for (const [sid, exp] of this._typingMap.entries()) {
      if (exp > this._simTime && !this._defeatedIds.has(sid)) {
        activeNames.push(this._getParticipant(sid).shortName);
      } else {
        this._typingMap.delete(sid);
      }
    }
    if (activeNames.length === 0) {
      this._dom.typingBar.classList.remove('is-visible');
      return;
    }
    this._dom.typingLabel.textContent =
      activeNames.length === 1
        ? `${activeNames[0]} is typing...`
        : activeNames.length === 2
          ? `${activeNames[0]} and ${activeNames[1]} are typing...`
          : `${activeNames[0]} and ${activeNames.length - 1} others are typing...`;
    this._dom.typingBar.classList.add('is-visible');
  }

  _scrollToBottom(force = false) {
    const feed = this._dom.feed;
    if (!feed) return;
    if (force || !this._userScrolledUp) {
      feed.scrollTop = feed.scrollHeight;
      this._dom.jumpBtn?.classList.remove('is-visible');
    } else {
      this._dom.jumpBtn?.classList.add('is-visible');
    }
  }

  // ---------------------------------------------------------------------------
  // Non-Obstructing Ephemeral Combat Toasts
  // ---------------------------------------------------------------------------
  _enqueueToast(msg) {
    if (!this._toastContainer || !this._toastsEnabled) return;

    if (msg.priority === 'normal' && this._simTime - this._lastToastAt < 1.8 && this._activeToasts.length >= 2) {
      return;
    }
    this._lastToastAt = this._simTime;

    while (this._activeToasts.length >= 3) {
      const oldest = this._activeToasts.shift();
      this._dismissToastRecord(oldest);
    }

    const participant = this._getParticipant(msg.senderId);
    const card = document.createElement('div');
    card.className = `wl-toast-card kind-${escapeHtml(msg.kind || 'chat')}`;

    const badgeCls =
      msg.kind === 'learning'
        ? 'wl-badge-intel'
        : msg.kind === 'bait_broken'
          ? 'wl-badge-bait'
          : 'wl-badge-alert';

    const durationSec =
      msg.kind === 'learning' || msg.kind === 'bait_broken' || msg.priority === 'critical' ? 5.0 : 4.2;

    card.innerHTML = `
      ${this._buildAvatarHTML(participant)}
      <div class="wl-toast-body">
        <div class="wl-toast-head">
          <span class="wl-toast-name">${escapeHtml(msg.senderName)}</span>
          ${msg.badgeText ? `<span class="wl-badge ${badgeCls}">${escapeHtml(msg.badgeText)}</span>` : ''}
        </div>
        <div class="wl-toast-text">${formatMessageTextHTML(msg.text)}</div>
      </div>
      <div class="wl-toast-progress"></div>
    `;

    this._toastContainer.appendChild(card);
    const progressEl = card.querySelector('.wl-toast-progress');
    this._activeToasts.push({
      el: card,
      progressEl,
      createdAt: this._simTime,
      duration: durationSec,
      leaving: false,
    });
  }

  _dismissToastRecord(rec) {
    if (!rec || rec.leaving) return;
    rec.leaving = true;
    rec.el.classList.add('is-leaving');
    this._schedule(0.28, () => rec.el.remove());
  }

  _clearActiveToasts() {
    for (const rec of this._activeToasts) {
      rec.el.remove();
    }
    this._activeToasts = [];
  }

  // ---------------------------------------------------------------------------
  // 3D North Penthouse Jumbotron Bridges (@75 WorkLinkShell & @67)
  // ---------------------------------------------------------------------------
  getRecentMessages(n = 3) {
    const count = Math.max(1, Number(n) || 3);
    return this._messages.slice(-count).map((m) => ({
      id: m.id,
      senderId: m.senderId,
      senderName: m.senderName || 'WorkLink',
      shortName: m.shortName || m.senderName || 'WorkLink',
      text: m.text,
      kind: m.kind,
      badgeText: m.badgeText || null,
      timestamp: m.timestamp,
    }));
  }

  drawChatToCanvas(ctx, x, y, w, h, opts = {}) {
    if (!ctx || w <= 20 || h <= 20) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    ctx.fillStyle = opts.bg || '#1f1f1f';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#333333';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 0.5, y);
    ctx.lineTo(x + 0.5, y + h);
    ctx.stroke();

    const headerH = 28;
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 12px Inter, system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText('Meeting chat', x + 10, y + headerH * 0.5);

    if (this._intelMap.size > 0) {
      const badge = `${this._intelMap.size} LEARNED`;
      ctx.font = '700 9px Inter, system-ui, sans-serif';
      const bw = ctx.measureText(badge).width + 10;
      ctx.fillStyle = 'rgba(242,200,17,0.18)';
      ctx.fillRect(x + w - bw - 8, y + 6, bw, 16);
      ctx.fillStyle = '#f2c811';
      ctx.fillText(badge, x + w - bw - 3, y + 14.5);
    }

    ctx.strokeStyle = '#2e2e2e';
    ctx.beginPath();
    ctx.moveTo(x, y + headerH);
    ctx.lineTo(x + w, y + headerH);
    ctx.stroke();

    const visible = this._messages.slice(-5);
    let cy = y + headerH + 8;
    const maxY = y + h - 8;

    for (const m of visible) {
      if (cy > maxY - 22) break;
      if (m.kind === 'system') {
        ctx.fillStyle = '#9e9e9e';
        ctx.font = '500 9.5px Inter, system-ui, sans-serif';
        ctx.fillText(m.text.slice(0, 42), x + 10, cy + 6);
        cy += 17;
        continue;
      }

      const p = this._getParticipant(m.senderId);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(x + 16, cy + 9, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 8px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(p.initials, x + 16, cy + 9.5);
      ctx.textAlign = 'left';

      ctx.fillStyle = '#d6d6d6';
      ctx.font = '600 10px Inter, system-ui, sans-serif';
      ctx.fillText(m.shortName || m.senderName, x + 28, cy + 5);

      const bubbleBg =
        m.kind === 'learning'
          ? '#2a2922'
          : m.kind === 'bait_broken'
            ? '#1f2b1f'
            : m.kind === 'organizer' || m.kind === 'takeover'
              ? '#2e304b'
              : '#292929';
      const bubbleW = w - 36;
      const snippet = m.text.length > 56 ? `${m.text.slice(0, 53)}...` : m.text;
      ctx.fillStyle = bubbleBg;
      ctx.fillRect(x + 28, cy + 12, bubbleW, 22);
      if (m.kind === 'learning' || m.kind === 'bait_broken') {
        ctx.fillStyle = m.kind === 'learning' ? '#f2c811' : '#4cff1a';
        ctx.fillRect(x + 28, cy + 12, 2.5, 22);
      }
      ctx.fillStyle = '#f0f0f0';
      ctx.font = '400 10px Inter, system-ui, sans-serif';
      ctx.fillText(snippet, x + 34, cy + 23);
      cy += 39;
    }

    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Telemetry & Lifecycle
  // ---------------------------------------------------------------------------
  getLastChatSummary() {
    const last = this._messages[this._messages.length - 1];
    return last ? `${last.senderName || 'WorkLink'}: ${last.text}` : '';
  }

  getIntelSnapshot() {
    return [...this._intelMap.values()].map((item) => ({ ...item }));
  }

  _schedule(delaySec, fn) {
    this._scheduled.push({ at: this._simTime + Math.max(0, delaySec), fn });
  }

  update(dt = 1 / 60) {
    if (this._destroyed) return;
    const safeDt = Math.min(0.1, Math.max(0, Number(dt) || 0));
    this._simTime += safeDt;

    if (this._scheduled.length > 0) {
      const remaining = [];
      for (const task of this._scheduled) {
        if (this._simTime >= task.at) {
          try {
            task.fn();
          } catch (err) {
            console.warn('[meeting-chat] scheduled callback error:', err);
          }
        } else {
          remaining.push(task);
        }
      }
      this._scheduled = remaining;
    }

    if (this._typingMap.size > 0) {
      let changed = false;
      for (const [sid, exp] of this._typingMap.entries()) {
        if (this._simTime >= exp) {
          this._typingMap.delete(sid);
          changed = true;
        }
      }
      if (changed) this._updateTypingBar();
    }

    if (this._activeToasts.length > 0) {
      const stillAlive = [];
      for (const rec of this._activeToasts) {
        const elapsed = this._simTime - rec.createdAt;
        const remainRatio = Math.max(0, 1 - elapsed / rec.duration);
        if (rec.progressEl) {
          rec.progressEl.style.transform = `scaleX(${remainRatio.toFixed(3)})`;
        }
        if (elapsed >= rec.duration) {
          this._dismissToastRecord(rec);
        } else {
          stillAlive.push(rec);
        }
      }
      this._activeToasts = stillAlive;
    }
  }

  resetForNewRun(runNumber = 1, roster = null) {
    this._runNumber = Math.max(1, Number(runNumber) || 1);
    this._bossPhase = 1;
    this._organizerId = 'boss';
    this._activeFighterId = null;
    this._soloTriggered = false;
    this._seededPreCall = false;
    this._attendeesMuted = false;
    this._customPinned = null;
    if (this._dom?.composerInput) this._dom.composerInput.placeholder = 'Type a message';
    this._messages = [];
    this._transcript = [];
    this._intelMap.clear();
    this._polls.clear();
    this._pollWavesFired.clear();
    this._typingMap.clear();
    this._scheduled = [];
    this._unreadCount = 0;
    this._lastBanterAt = -99;
    this._lastFlavorByMove.clear();
    this._lastToastAt = -99;

    this._defeatedIds.clear();
    if (Array.isArray(roster) && roster.length > 0) {
      this._aliveIds = new Set(
        roster.map((r) => normalizeParticipantId(r)).filter((id) => id !== 'boss' && id !== 'system')
      );
    } else {
      this._aliveIds = new Set(MAIN_ROSTER_IDS);
    }

    this._clearActiveToasts();
    this._updateTypingBar();
    this._renderPinnedIntelBanner();
    this._renderFullFeed();
    if (this._onUnreadChange) this._onUnreadChange(0);
  }

  resetForNextEmployee(employeeId) {
    this._bossPhase = 1;
    if (employeeId) {
      this._activeFighterId = normalizeParticipantId(employeeId);
    }
    this._customPinned = null;
    this._renderPinnedIntelBanner();
  }

  destroy() {
    this._destroyed = true;
    this._unbindEventBus();
    this._scheduled = [];
    this._clearActiveToasts();
    if (this._dom.panel && this._dom.panel.parentNode) {
      this._dom.panel.parentNode.removeChild(this._dom.panel);
    }
    if (this._ownsToastContainer && this._toastContainer && this._toastContainer.parentNode) {
      this._toastContainer.parentNode.removeChild(this._toastContainer);
    }
    if (this._ownsReactionContainer && this._reactionContainer && this._reactionContainer.parentNode) {
      this._reactionContainer.parentNode.removeChild(this._reactionContainer);
    }
    this._dom = {};
  }
}

export function createMeetingChat(arg1 = null, arg2 = null, arg3 = null) {
  return new MeetingChatController(arg1, arg2, arg3);
}

export default MeetingChatController;
