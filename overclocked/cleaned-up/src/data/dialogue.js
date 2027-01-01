/**
 * OVERCLOCKED: THE LAST ALL-HANDS — Master Dialogue, Subtitles, WorkLink Chat & Narrative Data (v4)
 * Owned by Session 78 (@meeting / Narrative & Writing)
 *
 * 100% Native ES Module, zero DOM/Three.js dependencies. Safe in browser & headless Node.js.
 * Live-synced 1:1 with:
 *   - src/audio/voice-boss-manifest.js (@90, ALL 244+ Boss voice cues, actor 'roger')
 *   - src/audio/voice-emp-manifest.js (@91, ALL 223+ Employee & WorkLink Operator voice cues)
 *   - ALL 13 live src/employees/roster/emp-*.js files & src/ui/meeting-tiles.js
 *   - notes/ceo-parody-bible.md (@6), notes/replayability-spec.md (@10), notes/ui-meeting-spec.md (@75)
 */

import { BOSS_VOICE_MANIFEST } from '../audio/voice-boss-manifest.js';
import { EMP_VOICE_MANIFEST } from '../audio/voice-emp-manifest.js';

// ---------------------------------------------------------------------------
// 1. CANONICAL SPEAKERS & CASTING (100% aligned with src/employees/roster/emp-*.js)
// ---------------------------------------------------------------------------

export const SPEAKERS = Object.freeze({
  jett: Object.freeze({
    id: 'jett',
    canonicalId: 'jett',
    slug: 'jett',
    shortId: 'jett',
    name: 'Jett Mercer',
    fullName: 'Jett Mercer',
    title: 'Founder & CEO',
    role: 'Founder & CEO, Verdant Silicon',
    tenure: '33 yrs',
    badge: '#000',
    initials: 'JM',
    accentColor: '#34d399',
    voiceActor: 'roger',
    isBoss: true,
  }),
  emp_01: Object.freeze({
    id: 'emp_01',
    canonicalId: 'emp_01_devon',
    slug: 'emp-01-devon',
    shortId: 'devon',
    order: 1,
    name: 'Devon Park',
    fullName: 'Devon Park',
    title: 'Summer Intern',
    role: 'Summer Intern (2 wks)',
    tenure: '2 wks',
    badge: '#9482',
    initials: 'DP',
    accentColor: '#00c46a',
    voiceActor: 'will',
    weapon: 'Lanyard Whip',
    flaw: 'Panic-rolls into stamina exhaustion',
  }),
  emp_02: Object.freeze({
    id: 'emp_02',
    canonicalId: 'emp_02_chloe',
    slug: 'emp-02-chloe',
    shortId: 'chloe',
    order: 2,
    name: 'Chloe Bennett',
    fullName: 'Chloe Bennett',
    title: 'UX Designer',
    role: 'UX Designer (4 mos)',
    tenure: '4 mos',
    badge: '#4812',
    initials: 'CB',
    accentColor: '#38d9a9',
    voiceActor: 'jessica',
    weapon: 'Stylus Rapier & Buckler',
    flaw: 'Greedy multi-hit punishes',
  }),
  emp_03: Object.freeze({
    id: 'emp_03',
    canonicalId: 'emp_03_marcus',
    slug: 'emp-03-marcus',
    shortId: 'marcus',
    order: 3,
    name: 'Marcus Vance',
    fullName: 'Marcus Vance',
    title: 'Growth Hacker',
    role: 'Growth Hacker (11 mos)',
    tenure: '11 mos',
    badge: '#7104',
    initials: 'MV',
    accentColor: '#ffae2b',
    voiceActor: 'liam',
    weapon: 'Dual Dash Blades',
    flaw: 'One-trick lunge spammer',
  }),
  emp_04: Object.freeze({
    id: 'emp_04',
    canonicalId: 'emp_04_priya',
    slug: 'emp-04-priya',
    shortId: 'priya',
    order: 4,
    name: 'Priya Nair',
    fullName: 'Priya Nair',
    title: 'DevOps Engineer',
    role: 'DevOps Engineer (2 yrs)',
    tenure: '2 yrs',
    badge: '#4091',
    initials: 'PN',
    accentColor: '#20c997',
    voiceActor: 'sarah',
    weapon: 'Server Halberd & Pager Mines',
    flaw: 'Predictable heal-fisher',
  }),
  emp_05: Object.freeze({
    id: 'emp_05',
    canonicalId: 'emp_05_toby',
    slug: 'emp-05-toby',
    shortId: 'toby',
    order: 5,
    name: 'Toby Brooks',
    fullName: 'Toby Brooks',
    title: 'Product Manager',
    role: 'Product Manager (3.5 yrs)',
    tenure: '3.5 yrs',
    badge: '#31088',
    initials: 'TB',
    accentColor: '#4dabf7',
    voiceActor: 'chris',
    weapon: 'Roadmap Greatshield & Sprint Spear',
    flaw: 'Over-blocks, vulnerable to grabs & guard-breaks',
  }),
  emp_06: Object.freeze({
    id: 'emp_06',
    canonicalId: 'emp_06_elena',
    slug: 'emp-06-elena',
    shortId: 'elena',
    order: 6,
    name: 'Elena Novak',
    fullName: 'Elena Novak',
    title: 'Sr. Graphics Eng',
    role: 'Sr. Graphics Engineer (5 yrs)',
    tenure: '5 yrs',
    badge: '#19402',
    initials: 'EN',
    accentColor: '#22d3ee',
    voiceActor: 'laura',
    weapon: 'Shader Twinblades',
    flaw: 'Aggressive frame-data profiler (first to reliably force Phase 2)',
  }),
  emp_07: Object.freeze({
    id: 'emp_07',
    canonicalId: 'emp_07_darius',
    slug: 'emp-07-darius',
    shortId: 'darius',
    order: 7,
    name: 'Darius Grant',
    fullName: 'Darius Grant',
    title: 'Staff Security Engineer',
    role: 'Staff Security Engineer (7 yrs)',
    tenure: '7 yrs',
    badge: '#09811',
    initials: 'DG',
    accentColor: '#06b6d4',
    voiceActor: 'harry',
    weapon: 'Zero-Trust Katana & Parry',
    flaw: 'Disciplined parry hunter; baits grabs',
  }),
  emp_08: Object.freeze({
    id: 'emp_08',
    canonicalId: 'emp_08_sora',
    slug: 'emp-08-sora',
    shortId: 'sora',
    order: 8,
    name: 'Sora Takahashi',
    fullName: 'Sora Takahashi',
    title: 'Principal ML',
    role: 'Principal ML Researcher (9 yrs)',
    tenure: '9 yrs',
    badge: '#04217',
    initials: 'ST',
    accentColor: '#a855f7',
    voiceActor: 'lily',
    weapon: 'Gradient Scythe & Blink',
    flaw: 'Peak WorkLink learner; vulnerable to feints & OOD moves',
  }),
  emp_09: Object.freeze({
    id: 'emp_09',
    canonicalId: 'emp_09_gideon',
    slug: 'emp-09-gideon',
    shortId: 'gideon',
    order: 9,
    name: 'Gideon Shaw',
    fullName: 'Gideon Shaw',
    title: 'Distinguished Architect',
    role: 'Distinguished Architect (12 yrs)',
    tenure: '12 yrs',
    badge: '#01104',
    initials: 'GS',
    accentColor: '#eab308',
    voiceActor: 'bill',
    weapon: 'Wafer Greatsword',
    flaw: 'Veteran master; uses fake-heal baits',
  }),
  emp_10: Object.freeze({
    id: 'emp_10',
    canonicalId: 'emp_10_maren',
    slug: 'emp-10-maren',
    shortId: 'maren',
    order: 10,
    name: 'Maren Lindqvist',
    fullName: 'Maren Lindqvist',
    title: 'Co-Founder & Fellow',
    role: 'Co-Founder & Fellow (16 yrs, #001)',
    tenure: '16 yrs',
    badge: '#001',
    initials: 'ML',
    accentColor: '#10b981',
    voiceActor: 'matilda',
    weapon: 'Prototype Twin-Spear',
    flaw: 'Always forces Phase 2; 1,000-hour soulslike legend',
  }),
  emp_11: Object.freeze({
    id: 'emp_11',
    canonicalId: 'emp_11_auditor',
    slug: 'emp-11-auditor',
    shortId: 'auditor',
    order: 11,
    name: 'Quinn Hale',
    fullName: 'Quinn Hale',
    title: 'Chief Compliance Auditor',
    role: 'Internal Compliance Auditor (Secret)',
    tenure: 'External Retainer (7 yrs)',
    badge: '#AUD-409',
    initials: 'QH',
    accentColor: '#ef4444',
    voiceActor: 'river',
    weapon: 'Red-Tape Chains & Policy Hammer',
    isSecret: true,
    secretCode: 'A',
  }),
  emp_12: Object.freeze({
    id: 'emp_12',
    canonicalId: 'emp_12_hank',
    slug: 'emp-12-hank',
    shortId: 'hank',
    order: 12,
    name: 'Hank Kowalski',
    fullName: 'Hank Kowalski',
    title: 'Building Ops Lead',
    role: 'Building Operations Lead (18 yrs)',
    tenure: '18 yrs',
    badge: '#0008',
    initials: 'HK',
    accentColor: '#d8f020',
    voiceActor: 'callum',
    weapon: 'Floor Buffer Hammer & Breaker Shield',
    isSecret: true,
    secretCode: 'B',
  }),
  emp_13: Object.freeze({
    id: 'emp_13',
    canonicalId: 'emp_13_kyle',
    slug: 'emp-13-kyle',
    shortId: 'kyle',
    order: 13,
    name: 'Kyle from QA',
    fullName: 'Kyle Briggs',
    title: 'Night-Shift QA ("Box-Head")',
    role: 'Night-Shift QA ("Box-Head Speedrunner")',
    tenure: '4 yrs (Contractor)',
    badge: '#000-QA',
    initials: 'KB',
    accentColor: '#00ff88',
    voiceActor: 'charlie',
    weapon: 'Dual Mechanical Keyboards',
    isSecret: true,
    secretCode: 'C',
  }),
  system: Object.freeze({
    id: 'system',
    canonicalId: 'system',
    slug: 'system',
    shortId: 'system',
    name: 'WorkLink',
    fullName: 'WorkLink Meeting System',
    title: 'Meeting Host',
    role: 'WorkLink System',
    tenure: '',
    badge: '',
    initials: 'WL',
    accentColor: '#7B83EB',
    voiceActor: 'alice',
  }),
});

const SPEAKER_ALIAS_MAP = Object.freeze({
  jett: 'jett', boss: 'jett', mercer: 'jett',
  emp_01: 'emp_01', emp_01_devon: 'emp_01', devon: 'emp_01', '1': 'emp_01', '01': 'emp_01',
  emp_02: 'emp_02', emp_02_chloe: 'emp_02', chloe: 'emp_02', '2': 'emp_02', '02': 'emp_02',
  emp_03: 'emp_03', emp_03_marcus: 'emp_03', marcus: 'emp_03', '3': 'emp_03', '03': 'emp_03',
  emp_04: 'emp_04', emp_04_priya: 'emp_04', priya: 'emp_04', '4': 'emp_04', '04': 'emp_04',
  emp_05: 'emp_05', emp_05_toby: 'emp_05', toby: 'emp_05', '5': 'emp_05', '05': 'emp_05',
  emp_06: 'emp_06', emp_06_elena: 'emp_06', elena: 'emp_06', '6': 'emp_06', '06': 'emp_06',
  emp_07: 'emp_07', emp_07_darius: 'emp_07', darius: 'emp_07', '7': 'emp_07', '07': 'emp_07',
  emp_08: 'emp_08', emp_08_sora: 'emp_08', sora: 'emp_08', '8': 'emp_08', '08': 'emp_08',
  emp_09: 'emp_09', emp_09_gideon: 'emp_09', gideon: 'emp_09', '9': 'emp_09', '09': 'emp_09',
  emp_10: 'emp_10', emp_10_maren: 'emp_10', maren: 'emp_10', '10': 'emp_10',
  emp_11: 'emp_11', emp_11_auditor: 'emp_11', emp_11_quinn: 'emp_11', auditor: 'emp_11', quinn: 'emp_11', '11': 'emp_11',
  emp_12: 'emp_12', emp_12_hank: 'emp_12', hank: 'emp_12', '12': 'emp_12',
  emp_13: 'emp_13', emp_13_kyle: 'emp_13', kyle: 'emp_13', '13': 'emp_13',
  system: 'system', worklink: 'system', operator: 'system',
});

export function normalizeSpeakerId(raw) {
  if (raw == null) return 'system';
  const key = String(raw).trim().toLowerCase().replace(/-/g, '_');
  return SPEAKER_ALIAS_MAP[key] || (SPEAKERS[key] ? key : 'system');
}

export function getSpeaker(raw) {
  return SPEAKERS[normalizeSpeakerId(raw)] || SPEAKERS.system;
}

// ---------------------------------------------------------------------------
// 2. LIVE-SYNCED MASTER VOICE_LINES REGISTRY (100% 1:1 with ALL 467+ MP3s!)
//    Directly hydrates from @90 BOSS_VOICE_MANIFEST & @91 EMP_VOICE_MANIFEST
//    so captions, audioUrls, timingUrls, and durations NEVER drift!
// ---------------------------------------------------------------------------

function normalizeManifestEntry(key, m, defaultSpeaker) {
  const spKey = normalizeSpeakerId(m.empId || m.speaker || defaultSpeaker);
  const sp = SPEAKERS[spKey] || SPEAKERS.system;
  return Object.freeze({
    id: m.id || key,
    key,
    speaker: sp.id,
    canonicalSpeaker: sp.canonicalId,
    speakerName: sp.name,
    speakerRole: m.speakerRole || sp.role,
    speakerColor: m.speakerColor || m.accentColor || sp.accentColor,
    voiceActor: m.actor || sp.voiceActor,
    text: m.text || '',
    tts: m.tts || m.text || '',
    phase: m.phase || 1,
    category: m.category || m.slot || 'bark',
    slot: m.slot || m.category || 'bark',
    mode: m.mode || m.busMode || 'penthouse',
    priority: m.priority ?? 45,
    duration: m.duration ?? null,
    wordCount: m.wordCount ?? null,
    ready: Boolean(m.ready ?? true),
    recorded: Boolean(m.ready ?? true),
    src: m.src || '',
    timingSrc: m.timingSrc || '',
    audioUrl: m.src || '',
    timingUrl: m.timingSrc || '',
  });
}

const _voiceMap = {};

// Hydrate ALL Boss manifest entries (244+ keys including all attack/event aliases!)
for (const [k, m] of Object.entries(BOSS_VOICE_MANIFEST || {})) {
  if (!m || typeof m !== 'object') continue;
  _voiceMap[k] = normalizeManifestEntry(k, m, 'jett');
}

// Hydrate ALL Employee & WorkLink Operator manifest entries (223+ keys!)
for (const [k, m] of Object.entries(EMP_VOICE_MANIFEST || {})) {
  if (!m || typeof m !== 'object') continue;
  const defSp = k.startsWith('worklink_') ? 'system' : (m.empId || m.speaker || 'system');
  _voiceMap[k] = normalizeManifestEntry(k, m, defSp);
}

// Defensive backwards-compat aliases so legacy IDs always resolve cleanly
const EXTRA_ALIASES = {
  boss_p1_05_barrage: _voiceMap.boss_p1_05_barrage || _voiceMap.boss_p1_05_missiles,
  boss_p1_09_flatorg: _voiceMap.boss_p1_09_flatorg || _voiceMap.boss_p1_09_combo,
  boss_p2_08_prismcore: _voiceMap.boss_p2_08_prism_core || _voiceMap.boss_p2_08_vcore,
  boss_victory_kyle: _voiceMap.boss_victory_kyle || _voiceMap.boss_victory_run10,
};
for (const [alias, target] of Object.entries(EXTRA_ALIASES)) {
  if (target && !_voiceMap[alias]) _voiceMap[alias] = target;
}

export const VOICE_LINES = Object.freeze(_voiceMap);

export function getLine(lineId) {
  if (!lineId) return null;
  if (VOICE_LINES[lineId]) return VOICE_LINES[lineId];
  const norm = String(lineId).trim().replace(/-/g, '_');
  return VOICE_LINES[norm] || null;
}

function lines(...ids) {
  return ids.map((id) => VOICE_LINES[id]).filter(Boolean);
}

// ---------------------------------------------------------------------------
// 3. STRUCTURED BOSS, OPERATOR & EMPLOYEE LOOKUPS
// ---------------------------------------------------------------------------

export const WORKLINK_OPERATOR_LINES = Object.freeze({
  hold: lines('worklink_hold_01', 'worklink_hold_02', 'worklink_hold_03', 'worklink_hold_04'),
  recordingStarted: VOICE_LINES.worklink_recording_started || null,
  organizerRemoved: VOICE_LINES.worklink_organizer_removed || null,
});

export const BOSS_LINES = Object.freeze({
  opening: lines('boss_open_01', 'boss_open_02'),
  openingShort: VOICE_LINES.boss_open_short,
  p2Full: lines('boss_p2_full_01', 'boss_p2_full_02'),
  p2Fast: lines('boss_p2_fast_01', 'boss_p2_fast_02'),
  marenP2: VOICE_LINES.boss_maren_p2,
  victory: lines('boss_victory_01', 'boss_victory_02'),
  victoryRun10: VOICE_LINES.boss_victory_run10,
  stock10T: VOICE_LINES.boss_stock_10t,
  defeat: lines('boss_defeat_01', 'boss_defeat_02'),
  defeatP2: VOICE_LINES.boss_defeat_p2,
  p1Attacks: Object.freeze({
    p1_01: VOICE_LINES.boss_p1_01_oven,
    p1_02: VOICE_LINES.boss_p1_02_cleave,
    p1_03: VOICE_LINES.boss_p1_03_wafer,
    p1_04: VOICE_LINES.boss_p1_04_hockey,
    p1_05: VOICE_LINES.boss_p1_05_missiles || VOICE_LINES.boss_p1_05_barrage,
    p1_06: VOICE_LINES.boss_p1_06_grab,
    p1_06_hit: VOICE_LINES.boss_p1_06_grab_hit,
    p1_07: VOICE_LINES.boss_p1_07_drift,
    p1_08: VOICE_LINES.boss_p1_08_coolant,
    p1_09: VOICE_LINES.boss_p1_09_combo || VOICE_LINES.boss_p1_09_flatorg,
    p1_10: VOICE_LINES.boss_p1_10_laser,
    p1_11: VOICE_LINES.boss_p1_11_rack,
    p1_12: VOICE_LINES.boss_p1_12_quake,
  }),
  p2Attacks: Object.freeze({
    p2_01: VOICE_LINES.boss_p2_01_framegen,
    p2_02: VOICE_LINES.boss_p2_02_prism,
    p2_03: VOICE_LINES.boss_p2_03_maelstrom,
    p2_04: VOICE_LINES.boss_p2_04_halberd,
    p2_05: VOICE_LINES.boss_p2_05_matrix,
    p2_06: VOICE_LINES.boss_p2_06_reorg,
    p2_07: VOICE_LINES.boss_p2_07_monolith,
    p2_08: VOICE_LINES.boss_p2_08_prism_core || VOICE_LINES.boss_p2_08_prismcore,
    p2_09: VOICE_LINES.boss_p2_09_thermal,
    p2_10: VOICE_LINES.boss_p2_10_blink,
    p2_11: VOICE_LINES.boss_p2_11_skybeam,
    p2_12: VOICE_LINES.boss_p2_12_supernova,
  }),
  reacts: Object.freeze({
    heal: lines('boss_react_heal_01', 'boss_react_heal_02', 'boss_react_heal_01_alt', 'boss_react_heal_02_alt'),
    exhaust: lines('boss_react_exhaust_01', 'boss_react_exhaust_02', 'boss_react_exhaust_01_alt', 'boss_react_exhaust_02_alt'),
    learn: lines('boss_react_learn_01', 'boss_react_learn_02', 'boss_react_learn_01_alt', 'boss_react_learn_02_alt'),
    guard: lines('boss_react_guard_01', 'boss_react_guard_01_alt'),
    stagger: lines('boss_react_stagger_01'),
    feint: lines('boss_feint_01', 'boss_feint_02'),
    parried: lines('boss_parried_01', 'boss_parried_02'),
    overheat: lines('boss_overheat_01', 'boss_overheat_02'),
    counterBait: lines('boss_counter_bait'),
    oodHit: lines('boss_ood_hit'),
    fakeHealPunish: lines('boss_fake_heal_punish'),
    lowHpP1: lines('boss_low_hp_p1'),
    lowHpP2: lines('boss_low_hp_p2_01', 'boss_low_hp_p2_02'),
    flawlessKill: lines('boss_flawless_kill'),
    closeCall: lines('boss_close_call'),
    streak: lines('boss_streak_01'),
    idle: lines('boss_idle_01', 'boss_idle_02'),
    achievement: lines('boss_achievement_01'),
  }),
  special: Object.freeze({
    jacketSwap: VOICE_LINES.boss_jacket_swap,
    quinnTethered: VOICE_LINES.boss_quinn_tethered,
    quinnUnchained: VOICE_LINES.boss_quinn_unchained,
    hankPolish: VOICE_LINES.boss_hank_polish,
    kyleBowHonor: VOICE_LINES.boss_kyle_bow_honor,
    kyleBowRude: VOICE_LINES.boss_kyle_bow_rude,
    kyleBoxPop: VOICE_LINES.boss_kyle_box_pop,
    usurper: VOICE_LINES.boss_run_usurper,
  }),
  hurt: lines('boss_hurt_01', 'boss_hurt_02', 'boss_hurt_03', 'boss_hurt_04', 'boss_hurt_01_alt', 'boss_hurt_02_alt', 'boss_hurt_03_alt', 'boss_hurt_04_alt'),
  hurtP2: lines('boss_hurt_p2_01', 'boss_hurt_p2_02'),
  exert: lines('boss_exert_01', 'boss_exert_02', 'boss_exert_03', 'boss_exert_01_alt', 'boss_exert_02_alt'),
  room: Object.freeze({
    zone_01_exec_desk: VOICE_LINES.boss_room_desk,
    zone_02_kitchen_oven: VOICE_LINES.boss_room_oven,
    'zone-01': VOICE_LINES.boss_room_desk,
    'zone-02': VOICE_LINES.boss_room_oven,
    jackets: VOICE_LINES.boss_room_jackets,
    oven: VOICE_LINES.boss_room_oven,
    desk: VOICE_LINES.boss_room_desk,
  }),
  vsEmployee: Object.freeze({
    emp_01: VOICE_LINES.boss_vs_emp_01,
    emp_02: VOICE_LINES.boss_vs_emp_02,
    emp_03: VOICE_LINES.boss_vs_emp_03,
    emp_04: VOICE_LINES.boss_vs_emp_04,
    emp_05: VOICE_LINES.boss_vs_emp_05,
    emp_06: VOICE_LINES.boss_vs_emp_06,
    emp_07: VOICE_LINES.boss_vs_emp_07,
    emp_08: VOICE_LINES.boss_vs_emp_08,
    emp_09: VOICE_LINES.boss_vs_emp_09,
    emp_10: VOICE_LINES.boss_vs_emp_10,
    emp_11: VOICE_LINES.boss_vs_emp_11,
    emp_12: VOICE_LINES.boss_vs_emp_12,
    emp_13: VOICE_LINES.boss_vs_emp_13,
  }),
  kills: lines('boss_kill_01', 'boss_kill_02', 'boss_kill_03', 'boss_kill_04', 'boss_kill_05', 'boss_kill_06', 'boss_kill_01_alt', 'boss_kill_02_alt', 'boss_kill_03_alt', 'boss_kill_04_alt'),
  killsP2: lines('boss_kill_p2_01', 'boss_kill_p2_02'),
  runs: Object.freeze({
    2: VOICE_LINES.boss_run_02,
    3: VOICE_LINES.boss_run_03,
    4: VOICE_LINES.boss_run_04,
    5: VOICE_LINES.boss_run_05,
    6: VOICE_LINES.boss_run_06,
    7: VOICE_LINES.boss_run_07,
    8: VOICE_LINES.boss_run_08,
    9: VOICE_LINES.boss_run_09,
    10: VOICE_LINES.boss_run_10,
    usurper: VOICE_LINES.boss_run_usurper,
  }),
  practice: Object.freeze({
    p1: VOICE_LINES.boss_practice_01,
    p2: VOICE_LINES.boss_practice_p2,
  }),
});

export const BOSS_BARKS = BOSS_LINES;

// ---------------------------------------------------------------------------
// 4. TAKEOVER SPEECHES & PER-EMPLOYEE BUNDLES (All 13 Employees)
// ---------------------------------------------------------------------------

const TAKEOVER_META_BY_SHORT = Object.freeze({
  emp_01: Object.freeze({
    lineId: 'emp_01_takeover',
    takeoverVoiceId: 'emp_01_takeover',
    speaker: 'emp_01',
    bannerTitle: 'TRANSITIONED',
    bannerSubtitle: 'NEW ACTING CEO: DEVON PARK (SUMMER INTERN)',
    stageDirection: 'Climbs into Jett’s chair, feet barely touching marble, puts on oversized spare leather jacket.',
    chatBurst: [
      { speaker: 'emp_02', text: '👏 Finally, someone fixing the floor-four cold brew!' },
      { speaker: 'emp_04', text: 'Honestly already more decisive than last quarter.' },
      { speaker: 'system', text: 'Devon Park is now the meeting organizer.' },
    ],
  }),
  emp_02: Object.freeze({
    lineId: 'emp_02_takeover',
    takeoverVoiceId: 'emp_02_takeover',
    speaker: 'emp_02',
    bannerTitle: 'TRANSITIONED',
    bannerSubtitle: 'NEW CHIEF DESIGN CEO: CHLOE BENNETT',
    stageDirection: 'Straightens the desk webcam, swaps the emerald spotlight to clean studio white, spins chair once.',
    chatBurst: [
      { speaker: 'emp_01', text: 'Wait—the call UI actually looks cleaner already!' },
      { speaker: 'emp_05', text: 'Can we still use six fonts in my roadmap deck? ...No? Okay.' },
      { speaker: 'system', text: 'Chloe Bennett is now the meeting organizer.' },
    ],
  }),
  emp_03: Object.freeze({
    lineId: 'emp_03_takeover',
    takeoverVoiceId: 'emp_03_takeover',
    speaker: 'emp_03',
    bannerTitle: 'TRANSITIONED',
    bannerSubtitle: 'NEW GROWTH CEO: MARCUS VANCE',
    stageDirection: 'Spins the chair 360°, flashes double finger-guns straight into the WorkLink lens.',
    chatBurst: [
      { speaker: 'emp_06', text: 'Wait—100% commission?! Put Jett back in the chair.' },
      { speaker: 'emp_04', text: 'Hard pass on the Q1 growth sprint.' },
      { speaker: 'system', text: 'Marcus Vance is now the meeting organizer.' },
    ],
  }),
  emp_04: Object.freeze({
    lineId: 'emp_04_takeover',
    takeoverVoiceId: 'emp_04_takeover',
    speaker: 'emp_04',
    bannerTitle: 'TRANSITIONED',
    bannerSubtitle: 'NEW INCIDENT COMMANDER CEO: PRIYA NAIR',
    stageDirection: 'Sits deadpan, takes one sip of espresso, flips the red breaker labeled PENTHOUSE OVEN to OFF.',
    chatBurst: [
      { speaker: 'emp_07', text: '👏 No Friday deploys. Best all-hands in seven years.' },
      { speaker: 'emp_06', text: 'Executive-only on-call?! Tears of joy.' },
      { speaker: 'system', text: 'Priya Nair is now the meeting organizer.' },
    ],
  }),
  emp_05: Object.freeze({
    lineId: 'emp_05_takeover',
    takeoverVoiceId: 'emp_05_takeover',
    speaker: 'emp_05',
    bannerTitle: 'TRANSITIONED',
    bannerSubtitle: 'NEW ROADMAP CEO: TOBY BROOKS',
    stageDirection: 'Adjusts lumbar support, opens a 94-slide deck, raises his own hand before speaking.',
    chatBurst: [
      { speaker: 'emp_06', text: 'A three-hour alignment workshop?! We won at what cost?!' },
      { speaker: 'emp_01', text: 'Wait, do interns have to attend all three hours?' },
      { speaker: 'system', text: 'Toby Brooks is now the meeting organizer.' },
    ],
  }),
  emp_06: Object.freeze({
    lineId: 'emp_06_takeover',
    takeoverVoiceId: 'emp_06_takeover',
    speaker: 'emp_06',
    bannerTitle: 'TRANSITIONED',
    bannerSubtitle: 'NEW NATIVE-FRAME CEO: ELENA NOVAK',
    stageDirection: 'Leans back calmly, disables Phantom-Frame Gen on the desk console, grins at camera.',
    chatBurst: [
      { speaker: 'emp_08', text: '👏 Open-source drivers! The community is going to lose it.' },
      { speaker: 'emp_09', text: 'Real native frames again. About time.' },
      { speaker: 'system', text: 'Elena Novak is now the meeting organizer.' },
    ],
  }),
  emp_07: Object.freeze({
    lineId: 'emp_07_takeover',
    takeoverVoiceId: 'emp_07_takeover',
    speaker: 'emp_07',
    bannerTitle: 'TRANSITIONED',
    bannerSubtitle: 'NEW ZERO-TRUST CEO: DARIUS GRANT',
    stageDirection: 'Plugs a physical titanium security key into Jett’s desk, locks the elevator, nods once.',
    chatBurst: [
      { speaker: 'emp_04', text: '👏 Finally someone revoked the root password "jacket123".' },
      { speaker: 'emp_03', text: 'Wait—do I need two-factor just to open the snack drawer?' },
      { speaker: 'system', text: 'Darius Grant is now the meeting organizer.' },
    ],
  }),
  emp_08: Object.freeze({
    lineId: 'emp_08_takeover',
    takeoverVoiceId: 'emp_08_takeover',
    speaker: 'emp_08',
    bannerTitle: 'TRANSITIONED',
    bannerSubtitle: 'NEW PRINCIPAL CEO: SORA TAKAHASHI',
    stageDirection: 'Adds real tick marks to the Y-axis of Jett’s giant holographic chart behind the chair.',
    chatBurst: [
      { speaker: 'emp_06', text: 'A labeled Y-axis?! Historic moment for Verdant Silicon.' },
      { speaker: 'emp_09', text: 'Compute back to research. Respect.' },
      { speaker: 'system', text: 'Sora Takahashi is now the meeting organizer.' },
    ],
  }),
  emp_09: Object.freeze({
    lineId: 'emp_09_takeover',
    takeoverVoiceId: 'emp_09_takeover',
    speaker: 'emp_09',
    bannerTitle: 'TRANSITIONED',
    bannerSubtitle: 'NEW ARCHITECT CEO: GIDEON SHAW',
    stageDirection: 'Sets the golden wafer greatsword neatly on the desk, adjusts glasses, speaks like a foundry elder.',
    chatBurst: [
      { speaker: 'emp_10', text: 'Good speech, Gideon. See you Monday.' },
      { speaker: 'emp_04', text: 'Zero buzzwords. Five stars.' },
      { speaker: 'system', text: 'Gideon Shaw is now the meeting organizer.' },
    ],
  }),
  emp_10: Object.freeze({
    lineId: 'emp_10_takeover',
    takeoverVoiceId: 'emp_10_takeover',
    speaker: 'emp_10',
    bannerTitle: 'TRANSITIONED',
    bannerSubtitle: 'CO-FOUNDER OVERRIDE: MAREN LINDQVIST (#001)',
    stageDirection: 'Sets Badge #001 on the desk, glances at the Sunny’s Pancake napkin plaque, addresses the whole company.',
    chatBurst: [
      { speaker: 'emp_09', text: '👏 Badge #001 back in the seat. Long overdue.' },
      { speaker: 'emp_01', text: 'Wait—how much is the leather jacket vault auction starting at?' },
      { speaker: 'system', text: 'Maren Lindqvist is now the meeting organizer.' },
    ],
  }),
  emp_11: Object.freeze({
    lineId: 'emp_11_takeover',
    takeoverVoiceId: 'emp_11_takeover',
    speaker: 'emp_11',
    bannerTitle: 'RECEIVERSHIP ENACTED',
    bannerSubtitle: 'ACTING CONSERVATOR: QUINN HALE (COMPLIANCE)',
    stageDirection: 'Stamps IMPOUNDED onto the executive desk, locks the chair casters, reads calmly from a clipboard.',
    chatBurst: [
      { speaker: 'emp_05', text: 'Two casters on every chair?! How will we swivel?!' },
      { speaker: 'emp_07', text: 'Honestly, clean governance.' },
      { speaker: 'system', text: 'Quinn Hale (Compliance) is now the meeting organizer.' },
    ],
  }),
  emp_12: Object.freeze({
    lineId: 'emp_12_takeover',
    takeoverVoiceId: 'emp_12_takeover',
    speaker: 'emp_12',
    bannerTitle: 'WORK ORDER CLOSED',
    bannerSubtitle: 'FACILITIES DIRECTOR-GENERAL: HANK KOWALSKI',
    stageDirection: 'Wipes a scuff off the marble, sets the thermostat to 68°F, glares deadpan into the webcam.',
    chatBurst: [
      { speaker: 'emp_04', text: '👏 Rubber wheels and a 68-degree office. Give Hank a crown.' },
      { speaker: 'emp_01', text: 'He literally knows where every breaker is. I trust him.' },
      { speaker: 'system', text: 'Hank Kowalski is now the meeting organizer.' },
    ],
  }),
  emp_13: Object.freeze({
    lineId: 'emp_13_takeover',
    takeoverVoiceId: 'emp_13_takeover',
    speaker: 'emp_13',
    bannerTitle: 'WORLD RECORD: ANY%',
    bannerSubtitle: 'QA ACTING CEO: KYLE BRIGGS (BOX-HEAD SPEEDRUNNER)',
    stageDirection: 'Sits in Jett’s chair still wearing the inverted VTX 9090 box helmet, slaps a split timer, leans into mic.',
    chatBurst: [
      { speaker: 'emp_06', text: 'MEETINGS ARE NOW EMAILS!! 🔥🔥🔥' },
      { speaker: 'emp_04', text: 'Doubling QA headcount and zero fake frames. Legend.' },
      { speaker: 'system', text: 'Kyle from QA is now the meeting organizer (PB: 01:48.22).' },
    ],
  }),
});

const EMP_IDS = [
  'emp_01', 'emp_02', 'emp_03', 'emp_04', 'emp_05', 'emp_06',
  'emp_07', 'emp_08', 'emp_09', 'emp_10', 'emp_11', 'emp_12', 'emp_13',
];

const _empBundles = {};
const _takeoverByAllKeys = {};

for (const empId of EMP_IDS) {
  const sp = SPEAKERS[empId];
  const tkMeta = TAKEOVER_META_BY_SHORT[empId];
  const tkLine = VOICE_LINES[tkMeta.lineId];
  const tkObj = Object.freeze({
    ...tkMeta,
    canonicalId: sp.canonicalId,
    speakerMeta: sp,
    chairTakeoverSpeech: tkLine ? tkLine.text : '',
    text: tkLine ? tkLine.text : '',
    tts: tkLine ? tkLine.tts : '',
    audioUrl: tkLine ? tkLine.audioUrl : '',
    timingUrl: tkLine ? tkLine.timingUrl : '',
  });
  _takeoverByAllKeys[empId] = tkObj;
  _takeoverByAllKeys[sp.canonicalId] = tkObj;
  _takeoverByAllKeys[sp.slug] = tkObj;

  const introLine = VOICE_LINES[`${empId}_intro`];
  const p2Line = VOICE_LINES[`${empId}_p2_react`];
  const learnLine = VOICE_LINES[`${empId}_call_learn`];
  const defeatLine = VOICE_LINES[`${empId}_defeat`];
  const feintedLine = VOICE_LINES[`${empId}_feinted`] || null;
  const actingCeoLine = VOICE_LINES[`${empId}_acting_ceo`] || VOICE_LINES[`${empId}_nemesis`] || null;
  const hitHeavyLine = VOICE_LINES[`${empId}_hit_heavy`] || null;

  const bundle = {
    id: empId,
    canonicalId: sp.canonicalId,
    slug: sp.slug,
    speaker: sp,
    intro: introLine,
    introText: introLine ? introLine.text : '',
    combat: lines(`${empId}_combat_1`, `${empId}_combat_2`, `${empId}_combat_3`),
    heal: VOICE_LINES[`${empId}_heal`] || null,
    exhausted: VOICE_LINES[`${empId}_exhausted`] || null,
    hitHeavy: hitHeavyLine,
    feinted: feintedLine,
    actingCeo: actingCeoLine,
    p2React: p2Line || null,
    phase2Reactions: p2Line ? [p2Line.text] : [],
    callLearn: learnLine || null,
    learningCallouts: { default: learnLine ? learnLine.text : '' },
    callChat: learnLine ? [learnLine.text] : [],
    defeat: defeatLine || null,
    defeatedLine: defeatLine ? defeatLine.text : '',
    takeover: tkLine || null,
    chairTakeoverSpeech: tkLine ? tkLine.text : '',
    takeoverVoiceId: tkMeta.takeoverVoiceId,
    takeoverMeta: tkObj,
    callShock: VOICE_LINES[`${empId}_call_shock`] || null,
    bossIntro: BOSS_LINES.vsEmployee[empId] || null,
  };
  if (empId === 'emp_01') bundle.tangle = VOICE_LINES.emp_01_tangle || null;
  if (empId === 'emp_02') { bundle.healInt = VOICE_LINES.emp_02_heal_int || null; bundle.guardBreak = VOICE_LINES.emp_02_guard_break || null; }
  if (empId === 'emp_03') bundle.pivot = VOICE_LINES.emp_03_pivot || null;
  if (empId === 'emp_04') { bundle.pagerStun = VOICE_LINES.emp_04_pager_stun || null; bundle.healInt = VOICE_LINES.emp_04_heal_int || null; }
  if (empId === 'emp_05') bundle.guardBreak = VOICE_LINES.emp_05_guard_break || null;
  if (empId === 'emp_06') bundle.fakeFrame = VOICE_LINES.emp_06_fake_frame || VOICE_LINES.emp_06_fake_frames || null;
  if (empId === 'emp_07') { bundle.parry = VOICE_LINES.emp_07_parry || null; bundle.honeypot = VOICE_LINES.emp_07_honeypot || null; }
  if (empId === 'emp_08') bundle.ood = VOICE_LINES.emp_08_ood || null;
  if (empId === 'emp_09') bundle.fakeHeal = VOICE_LINES.emp_09_fake_heal || null;
  if (empId === 'emp_10') { bundle.overrideP2 = VOICE_LINES.emp_10_override_p2 || null; bundle.fakeHeal = VOICE_LINES.emp_10_fake_heal || null; bundle.finisher = VOICE_LINES.emp_10_finisher || null; }
  if (empId === 'emp_11') { bundle.tether = VOICE_LINES.emp_11_tether || null; bundle.tetherSnap = VOICE_LINES.emp_11_tether_snap || null; bundle.hijack = VOICE_LINES.emp_11_call_hijack || null; }
  if (empId === 'emp_12') { bundle.roomWreckIntro = VOICE_LINES.emp_12_room_wreck_intro || null; bundle.breaker = VOICE_LINES.emp_12_breaker || null; bundle.hijack = VOICE_LINES.emp_12_call_hijack || null; }
  if (empId === 'emp_13') { bundle.bowHit = VOICE_LINES.emp_13_bow_hit || null; bundle.bowHonored = VOICE_LINES.emp_13_bow_honored || null; bundle.forceP2 = VOICE_LINES.emp_13_force_p2 || null; bundle.fakeHeal = VOICE_LINES.emp_13_fake_heal || null; bundle.helmetPop = VOICE_LINES.emp_13_helmet_pop || null; bundle.run10Unmute = VOICE_LINES.emp_13_run10_unmute || null; }

  const frozen = Object.freeze(bundle);
  _empBundles[empId] = frozen;
  _empBundles[sp.canonicalId] = frozen;
  _empBundles[sp.slug] = frozen;
}

export const EMPLOYEE_LINES = Object.freeze(_empBundles);
export const EMPLOYEES_DIALOGUE = EMPLOYEE_LINES;
export const TAKEOVER_SPEECHES = Object.freeze(_takeoverByAllKeys);

export function getEmployeeDialogue(idOrAlias) {
  const norm = normalizeSpeakerId(idOrAlias);
  return EMPLOYEE_LINES[norm] || null;
}

export function getTakeoverSpeech(empId) {
  const norm = normalizeSpeakerId(empId);
  return TAKEOVER_SPEECHES[norm] || TAKEOVER_SPEECHES.emp_01;
}

export function getAttackBark(attackId) {
  if (!attackId) return null;
  const k = String(attackId).toLowerCase().replace(/-/g, '_');
  if (VOICE_LINES[k]) return VOICE_LINES[k];
  for (const [key, line] of Object.entries(BOSS_LINES.p1Attacks)) {
    if (line && (k === key || k.includes(key) || line.id.includes(k))) return line;
  }
  for (const [key, line] of Object.entries(BOSS_LINES.p2Attacks)) {
    if (line && (k === key || k.includes(key) || line.id.includes(k))) return line;
  }
  const slugMap = {
    oven: BOSS_LINES.p1Attacks.p1_01,
    cleave: BOSS_LINES.p1Attacks.p1_02,
    wafer: BOSS_LINES.p1Attacks.p1_03,
    hockey: BOSS_LINES.p1Attacks.p1_04,
    barrage: BOSS_LINES.p1Attacks.p1_05,
    missile: BOSS_LINES.p1Attacks.p1_05,
    buy: BOSS_LINES.p1Attacks.p1_05,
    pink: BOSS_LINES.p1Attacks.p1_06,
    grab: BOSS_LINES.p1Attacks.p1_06,
    drift: BOSS_LINES.p1Attacks.p1_07,
    caster: BOSS_LINES.p1Attacks.p1_07,
    coolant: BOSS_LINES.p1Attacks.p1_08,
    flat: BOSS_LINES.p1Attacks.p1_09,
    combo: BOSS_LINES.p1Attacks.p1_09,
    laser: BOSS_LINES.p1Attacks.p1_10,
    rack: BOSS_LINES.p1Attacks.p1_11,
    quake: BOSS_LINES.p1Attacks.p1_12,
    frame: BOSS_LINES.p2Attacks.p2_01,
    prism_cataclysm: BOSS_LINES.p2Attacks.p2_02,
    prism_core: BOSS_LINES.p2Attacks.p2_08,
    prismcore: BOSS_LINES.p2Attacks.p2_08,
    prism: BOSS_LINES.p2Attacks.p2_02,
    maelstrom: BOSS_LINES.p2Attacks.p2_03,
    fan: BOSS_LINES.p2Attacks.p2_03,
    halberd: BOSS_LINES.p2Attacks.p2_04,
    judgment: BOSS_LINES.p2Attacks.p2_04,
    matrix: BOSS_LINES.p2Attacks.p2_05,
    meteor: BOSS_LINES.p2Attacks.p2_05,
    reorg: BOSS_LINES.p2Attacks.p2_06,
    monolith: BOSS_LINES.p2Attacks.p2_07,
    halo: BOSS_LINES.p2Attacks.p2_08,
    sawblade: BOSS_LINES.p2Attacks.p2_08,
    thermal: BOSS_LINES.p2Attacks.p2_09,
    blink: BOSS_LINES.p2Attacks.p2_10,
    bandwidth: BOSS_LINES.p2Attacks.p2_10,
    skybeam: BOSS_LINES.p2Attacks.p2_11,
    stock: BOSS_LINES.p2Attacks.p2_11,
    supernova: BOSS_LINES.p2Attacks.p2_12,
  };
  for (const [token, line] of Object.entries(slugMap)) {
    if (line && k.includes(token)) return line;
  }
  return null;
}

// ---------------------------------------------------------------------------
// 5. CINEMATIC BEAT SHEETS (@82 - @87)
// ---------------------------------------------------------------------------

export const OPENING_SCRIPT = Object.freeze({
  meetingTitle: 'All-Hands: Strategic Restructuring — Verdant Silicon',
  teleprompterText: 'SLIDE 1: $10T ROADMAP -> STEP 1: REDUCE HEADCOUNT TO 1 (ME)',
  voiceLines: lines('boss_open_01', 'boss_open_02'),
  recordingVoiceId: 'worklink_recording_started',
  beats: [
    { t: 0.3, type: 'tile_wave', beat: 'calm' },
    { t: 0.5, type: 'voice', lineId: 'boss_open_01' },
    { t: 3.1, type: 'tile_wave', beat: 'shock' },
    { t: 3.4, type: 'chat', speaker: 'emp_01', text: 'Wait—my internship started last Tuesday?!' },
    { t: 3.8, type: 'chat', speaker: 'emp_04', text: 'You fired on-call. The keynote cluster dies in 12 minutes.' },
    { t: 4.1, type: 'tile_wave', beat: 'hands' },
    { t: 4.2, type: 'voice', lineId: 'emp_06_call_shock', eq: 'worklink' },
    { t: 4.6, type: 'chat', speaker: 'emp_05', text: '✋ Raised hand — did we align with stakeholders on this?' },
    { t: 5.0, type: 'chat', speaker: 'emp_10', text: 'Keep the call open, Jett. We are taking the elevator.' },
    { t: 5.3, type: 'tile_wave', beat: 'walkout' },
    { t: 5.6, type: 'voice', lineId: 'boss_open_02' },
    { t: 8.2, type: 'sfx', sfxId: 'env_elevator_ding' },
    { t: 8.7, type: 'chat', speaker: 'system', text: 'Devon Park (Summer Intern) is at the Penthouse doors.' },
    { t: 9.2, type: 'tile_wave', beat: 'settle' },
  ],
  shortRematch: {
    voiceLineId: 'boss_open_short',
    chatLine: { speaker: 'emp_06', text: 'He rolled the chair back to center. Here we go again.' },
  },
});
export const OPENING_SPEECH = OPENING_SCRIPT;

export const PHASE2_SCRIPT = Object.freeze({
  bannerTitle: 'MERCER, OVERCLOCKED SINGULARITY',
  bannerSubtitle: '135 kW LIQUID-COOLED EXECUTIVE ARCHITECTURE',
  full: {
    beat1VoiceId: 'boss_p2_full_01',
    beat2VoiceId: 'boss_p2_full_02',
    beat1Text: VOICE_LINES.boss_p2_full_01?.text || '',
    beat2Text: VOICE_LINES.boss_p2_full_02?.text || '',
    marenVoiceId: 'boss_maren_p2',
    chatBurst: [
      { delay: 0.4, speaker: 'emp_01', text: 'THE CHAIR JUST EXPLODED?!' },
      { delay: 1.1, speaker: 'emp_04', text: 'Penthouse power draw just spiked to 135 kW!' },
      { delay: 1.9, speaker: 'emp_06', text: 'IS HE LIQUID-COOLED NOW?!' },
      { delay: 2.7, speaker: 'emp_05', text: 'Who approved six copper radiator wings in Q4?!' },
      { delay: 3.5, speaker: 'emp_08', text: 'All previous frame timings invalidated. Recalibrating.' },
      { delay: 4.2, speaker: 'emp_10', text: 'Stay sharp. No more rolly chair.' },
    ],
  },
  fast: {
    voiceIds: ['boss_p2_fast_01', 'boss_p2_fast_02'],
    texts: [VOICE_LINES.boss_p2_fast_01?.text || '', VOICE_LINES.boss_p2_fast_02?.text || ''],
    chatLine: { speaker: 'emp_04', text: '⚠️ Penthouse power spike — 135 kW liquid-cooled mode active!' },
  },
});
export const PHASE2_MONOLOGUE = PHASE2_SCRIPT;

export const VICTORY_SCRIPT = Object.freeze({
  bannerTitle: 'HEADCOUNT OPTIMIZED',
  bannerSubtitle: '$VRDT REACHED $10.00T — ZERO DIRECT REPORTS REMAINING',
  soloStageHeadline: "You're the only one here.",
  soloStageSubtext: 'Waiting for others to join...',
  selfReactionEmoji: '👍',
  selfReactionCaption: 'Jett Mercer reacted 👍 to their own meeting.',
  run1: {
    voiceIds: ['boss_victory_01', 'boss_victory_02'],
    texts: [VOICE_LINES.boss_victory_01?.text || '', VOICE_LINES.boss_victory_02?.text || ''],
    systemLines: [
      'Maren Lindqvist left the meeting.',
      'Recording stopped. Transcript saved to nobody.',
      "You're the only one here.",
    ],
    chatClosing: [
      { delay: 1.0, speaker: 'system', text: 'All 10 participants have left the call.' },
      { delay: 2.6, speaker: 'jett', text: 'Great synergy today, team. Send your T5Ts by Friday.' },
      { delay: 4.8, speaker: 'system', text: 'Delivery failed: 0 recipients in Verdant Silicon.' },
    ],
  },
  repeatRun: {
    voiceIds: ['boss_stock_10t', 'boss_victory_02'],
    texts: [VOICE_LINES.boss_stock_10t?.text || '', VOICE_LINES.boss_victory_02?.text || ''],
    chatClosing: [
      { delay: 0.8, speaker: 'system', text: 'All participants disconnected.' },
      { delay: 2.4, speaker: 'jett', text: 'Another clean restructuring. Same time tomorrow?' },
      { delay: 4.2, speaker: 'system', text: "You're the only one here." },
    ],
  },
  secretKyleRun: {
    voiceIds: ['boss_victory_run10', 'boss_victory_02'],
    texts: [VOICE_LINES.boss_victory_run10?.text || '', VOICE_LINES.boss_victory_02?.text || ''],
    chatClosing: [
      { delay: 0.8, speaker: 'system', text: 'Kyle from QA left the meeting (filed 47 P0 tickets before disconnecting).' },
      { delay: 2.8, speaker: 'jett', text: 'Closed all 47 tickets as Working As Intended.' },
      { delay: 4.5, speaker: 'system', text: "You're the only one here." },
    ],
  },
});
export const VICTORY_LINES = VICTORY_SCRIPT;

// ---------------------------------------------------------------------------
// 6. BANNERS & OVERLAY COPY (@80)
// ---------------------------------------------------------------------------

export const BANNERS = Object.freeze({
  phase1: Object.freeze({
    title: 'JETT MERCER, FOUNDER & CEO',
    subtitle: 'VERDANT SILICON ($VRDT) — ALL-HANDS RESTRUCTURING',
    accent: '#34d399',
  }),
  phase2: Object.freeze({
    title: 'MERCER, OVERCLOCKED SINGULARITY',
    subtitle: '135 kW LIQUID-COOLED EXECUTIVE ARCHITECTURE',
    accent: '#00ff88',
  }),
  victory: Object.freeze({
    title: 'HEADCOUNT OPTIMIZED',
    subtitle: "You're the only one here.",
    accent: '#34d399',
  }),
  defeat: Object.freeze({
    title: 'TRANSITIONED',
    subtitle: 'SEVERANCE PACKAGE APPLIED — CHAIR REASSIGNED',
    accent: '#ef4444',
  }),
  counterBait: Object.freeze({
    title: 'READ LIKE A DECK!',
    subtitle: 'WHAT THEY LEARNED, TURNED AGAINST THEM (+25% COUNTER DAMAGE)',
    accent: '#eab308',
  }),
  challengerJoined: (empId, opts = {}) => {
    const sp = getSpeaker(empId);
    const usurperTag = opts.isUsurper ? ' · ACTING CEO' : '';
    return {
      title: `${sp.name.toUpperCase()}`,
      subtitle: `${sp.title.toUpperCase()}${usurperTag} · TENURE: ${sp.tenure.toUpperCase()} · ${sp.badge}`,
      accent: opts.isUsurper ? '#eab308' : sp.accentColor,
      isSecret: Boolean(sp.isSecret),
      isUsurper: Boolean(opts.isUsurper),
    };
  },
  secretWarning: Object.freeze({
    emp_11: { title: 'UNSCHEDULED AUDIT', subtitle: 'QUINN HALE (COMPLIANCE) HAS JOINED THE CALL', accent: '#ef4444' },
    emp_11_auditor: { title: 'UNSCHEDULED AUDIT', subtitle: 'QUINN HALE (COMPLIANCE) HAS JOINED THE CALL', accent: '#ef4444' },
    emp_12: { title: 'FACILITIES LOCKDOWN', subtitle: '480V BREAKER B-4 TRIPPED — HANK BREACHED THE SERVICE DOOR', accent: '#d8f020' },
    emp_12_hank: { title: 'FACILITIES LOCKDOWN', subtitle: '480V BREAKER B-4 TRIPPED — HANK BREACHED THE SERVICE DOOR', accent: '#d8f020' },
    emp_13: { title: 'TICKET #0001 REOPENED', subtitle: 'KYLE FROM QA JOINED THE LOBBY (ANY% SPLIT TIMER LIVE)', accent: '#00ff88' },
    emp_13_kyle: { title: 'TICKET #0001 REOPENED', subtitle: 'KYLE FROM QA JOINED THE LOBBY (ANY% SPLIT TIMER LIVE)', accent: '#00ff88' },
  }),
  practiceBanner: Object.freeze({
    title: 'KEYNOTE REHEARSAL MODE',
    subtitle: 'INVINCIBLE CEO — ZERO LIABILITY',
    accent: '#38bdf8',
  }),
});
export const SYSTEM_BANNERS = BANNERS;

// ---------------------------------------------------------------------------
// 7. TIER-2 WORKLINK CHAT BANTER, CALL-LEARNING & BAIT-BROKEN (@77, @51)
// ---------------------------------------------------------------------------

export const CHAT_BANTER = Object.freeze({
  opening: [
    { speaker: 'emp_01', text: 'Wait—is this a prank? My badge isn’t even laminated yet.' },
    { speaker: 'emp_02', text: 'He laid us off in 14pt sans-serif on a black gradient. Criminal.' },
    { speaker: 'emp_03', text: 'Thirty days before my cliff?! Bro, that is negative retention.' },
    { speaker: 'emp_04', text: 'Who’s watching prod if you fire SRE?!' },
    { speaker: 'emp_05', text: '✋ Raised hand — can we circle back on this in Q1?' },
    { speaker: 'emp_06', text: 'He is literally wearing a new leather jacket while firing us.' },
    { speaker: 'emp_07', text: 'My badge still unlocks Floor 40. Good to know.' },
    { speaker: 'emp_08', text: 'Recording this call for training data.' },
    { speaker: 'emp_09', text: 'Every ten years he pulls a keynote stunt. Not this time.' },
    { speaker: 'emp_10', text: 'Leave the call running. We go up one by one.' },
  ],
  fightStart: [
    { speaker: 'emp_03', text: 'Watch the chair wheels, he accelerates faster than he looks.' },
    { speaker: 'emp_05', text: 'Anyone taking notes in the shared doc? Asking for alignment.' },
    { speaker: 'emp_08', text: 'Telemetry live. Logging every startup frame from here.' },
    { speaker: 'emp_06', text: 'Camera angle from the penthouse jumbotron is actually crisp.' },
    { speaker: 'emp_04', text: 'Whoever goes next, grab an espresso before the elevator.' },
    { speaker: 'emp_07', text: 'Keep your stamina above 30%. Do not panic-roll.' },
    { speaker: 'emp_02', text: 'Why is there a full kitchen island next to his desk?!' },
    { speaker: 'emp_09', text: 'Do not respect the hype. Watch his hands, not the slides.' },
  ],
  bossHit: [
    { speaker: 'emp_01', text: 'OOF. I felt that through my webcam.' },
    { speaker: 'emp_05', text: 'Ouch. Marking that hitbox as a high-priority risk.' },
    { speaker: 'emp_03', text: 'Bro got converted straight into the marble.' },
    { speaker: 'emp_04', text: 'Health bar dipped red. Back off and sip!' },
    { speaker: 'emp_06', text: 'That chair has way too much poise.' },
    { speaker: 'emp_07', text: 'Clean punish. Tighter spacing next exchange.' },
    { speaker: 'emp_09', text: 'Greedy swing. Never swing three times into an executive chair.' },
  ],
  bossBigHit: [
    { speaker: 'emp_04', voiceId: 'emp_04_react_oven', text: 'Wait—why is there a working kitchen oven in the executive penthouse?!' },
    { speaker: 'emp_02', voiceId: 'emp_02_react_hockey_chart', text: 'Notice there are STILL zero numbers on that Y-axis. Classic keynote.' },
    { speaker: 'emp_04', text: 'That "more you buy" math STILL makes zero sense!' },
    { speaker: 'emp_06', voiceId: 'emp_06_react_fake_frames', text: 'Hold on—three of those slashes are AI-generated fake frames! Watch the real one!' },
    { speaker: 'emp_05', text: 'Somebody clip that for HR—oh wait, he fired HR.' },
    { speaker: 'emp_08', voiceId: 'emp_08_react_supernova', text: 'Power draw just spiked to 135 kilowatts! Everyone shield!' },
    { speaker: 'emp_10', text: 'Heavy windup, brutal payout. Respect the arc.' },
  ],
  bossHurt: [
    { speaker: 'emp_05', voiceId: 'emp_05_react_ticker_dip', text: 'Stock just dipped 1.5%! Key-man risk alert—keep hitting him!' },
    { speaker: 'emp_01', text: 'Wait—you can actually knock his glasses crooked?!' },
    { speaker: 'emp_06', text: 'Nice punish! Hit him while the chair casters are locked!' },
    { speaker: 'emp_04', text: 'Stock ticker flashed "KEY-MAN RISK" lmao.' },
    { speaker: 'emp_07', text: 'Keep the pressure up. Do not overextend.' },
    { speaker: 'emp_09', text: 'Good discipline. Two hits and roll out.' },
  ],
  empLowStamina: [
    { speaker: 'emp_07', text: 'Stamina bar is empty—stop mashing dodge!' },
    { speaker: 'emp_09', text: 'Out of breath. Back off before he spins.' },
    { speaker: 'emp_04', text: 'Zero stamina in melee range. Classic P0 incident.' },
    { speaker: 'emp_08', text: 'Exhaustion state detected. Probability of getting slammed: 91%.' },
    { speaker: 'emp_03', text: 'Bro ran out of runway mid-roll!' },
  ],
  empHeal: [
    { speaker: 'emp_04', text: 'Careful—he ALWAYS fires the laser when someone sips!' },
    { speaker: 'emp_07', text: 'Heal behind a pillar, not in open marble.' },
    { speaker: 'emp_01', text: 'Is that the oat cold brew from Floor 4?! Save me some!' },
    { speaker: 'emp_06', text: 'Watch the keynote laser pointer during the flask animation!' },
    { speaker: 'emp_09', text: 'Never drink in neutral unless you bait a swing first.' },
  ],
  roomWreck: Object.freeze({
    'zone-01': [
      { speaker: 'emp_01', voiceId: 'emp_01_react_jacket_swap', text: 'Bro—did he just smash the vault and put on the EXACT SAME leather jacket?!' },
      { speaker: 'emp_06', text: 'Look at the plaques: "Matte Calfskin", "Glossy Scale"... they’re the SAME jacket.' },
      { speaker: 'emp_04', text: 'He smashed his own curved ticker monitor and $VRDT STILL went up?!' },
    ],
    'zone-02': [
      { speaker: 'emp_04', voiceId: 'emp_04_react_oven_boom', text: 'Wait—the kitchen island just glitched into wireframe! Was that a PrismVerse digital twin?!' },
      { speaker: 'emp_08', text: 'Wait... was the penthouse kitchen a PrismVerse CGI render the whole time?!' },
      { speaker: 'emp_12', text: 'I KNEW that oven wasn’t permitted! Look at the wiring!' },
    ],
    'zone-03': [
      { speaker: 'emp_10', text: 'Watch out for the Sunny’s Pancake napkin plaque—that thing is priceless.' },
      { speaker: 'emp_02', text: 'He just shattered his own axis-less hockey-stick chart. Cathartic.' },
    ],
    'zone-04': [
      { speaker: 'emp_05', text: 'There goes the 30-foot boardroom table. Guess we’re standing for standup.' },
      { speaker: 'emp_04', text: 'The 60-direct-reports whiteboard just shattered. Finally, middle management.' },
    ],
    'zone-05': [
      { speaker: 'emp_09', voiceId: 'emp_09_react_chandelier', text: 'That was a 300mm golden test wafer! Watch the glass!' },
      { speaker: 'emp_07', text: 'The skylight gantry is dropping live VGX-7200 racks!' },
      { speaker: 'emp_12', text: 'Who authorized load-bearing server drops from the atrium trusses?!' },
    ],
    'zone-06': [
      { speaker: 'emp_01', text: 'Is the emerald sky-beam visible from the parking garage?!' },
      { speaker: 'emp_09', text: 'He hijacked the Prism Campus floodlights for a boss phase.' },
    ],
    'zone-07': [
      { speaker: 'emp_12', voiceId: 'emp_12_react_room_wreck', text: 'That’s coming straight out of facilities’ budget. Keep breaking marble and I’m coming up.' },
      { speaker: 'emp_04', text: 'Half the exterior floors just went dark as people got knocked off the call.' },
    ],
  }),
  easterEgg: Object.freeze({
    jacket_vault_swap: { speaker: 'emp_01', voiceId: 'emp_01_react_jacket_swap', text: 'Bro—did he just smash the vault and put on the EXACT SAME leather jacket?!' },
    kitchen_oven_detonate: { speaker: 'emp_04', voiceId: 'emp_04_react_oven_boom', text: 'Wait—the kitchen island just glitched into wireframe! Was that a PrismVerse digital twin?!' },
    qa_devkit: { speaker: 'system', text: 'TICKET #0001 REOPENED — Kyle from QA has joined the call.' },
    chandelier_drop: { speaker: 'emp_09', voiceId: 'emp_09_react_chandelier', text: 'That was a 300mm golden test wafer! Watch the glass!' },
  }),
  phase2: [
    { speaker: 'emp_01', text: 'HE’S FLOATING?! THE CHAIR SHATTERED AND HE’S FLOATING?!' },
    { speaker: 'emp_04', text: 'Penthouse breaker just hit 135 KILOWATTS!' },
    { speaker: 'emp_10', voiceId: 'emp_10_react_p2_call', text: 'Is he liquid-cooled now?! Nobody touch the busbars!' },
    { speaker: 'emp_05', text: '✋ Raising hand — is levitating covered under our liability policy?' },
    { speaker: 'emp_07', text: 'New moveset. Forget Phase 1 timings, watch the halo!' },
    { speaker: 'emp_08', text: 'He is running 4x Phantom-Frame Gen on melee swings. Watch the real blade.' },
  ],
  empDefeated: [
    { speaker: 'emp_03', voiceId: 'emp_03_react_ticker_up', text: 'Wait—the stock just jumped 4% because somebody got fired?! My vested shares are conflicted!' },
    { speaker: 'emp_05', text: 'Another headcount reduction... who is next in the queue?' },
    { speaker: 'emp_04', text: 'Connection lost. That looked expensive.' },
    { speaker: 'emp_06', text: 'Okay, we saw his timings. Next person up, punish the recovery.' },
    { speaker: 'emp_07', text: 'Tile dropped. Adjusting pattern notes for the next fighter.' },
    { speaker: 'emp_08', text: 'Sample collected. The remaining team is already sharper.' },
    { speaker: 'emp_09', text: 'Good effort. The rest of us learned from that exchange.' },
    { speaker: 'emp_10', text: 'One less chair on the call. Keep watching his hands.' },
  ],
  bossDefeated: [
    { speaker: 'emp_01', text: 'HE FELL OUT OF THE CHAIR!! 🎉🎉🎉' },
    { speaker: 'emp_04', text: 'CEO status: 503 Service Unavailable.' },
    { speaker: 'emp_06', text: 'Quick—sit in the chair before the call auto-closes!' },
    { speaker: 'emp_03', text: 'HOSTILE TAKEOVER COMPLETE!!' },
    { speaker: 'system', voiceId: 'worklink_organizer_removed', text: 'Jett Mercer has been removed as meeting organizer.' },
  ],
  victory: [
    { speaker: 'system', text: '0 participants remaining.' },
    { speaker: 'system', text: "You're the only one here." },
  ],
  runSecret: [
    { speaker: 'emp_11', voiceId: 'emp_11_react_grab_spam', text: 'Excessive physical offboarding flagged by Legal. Compliance review imminent.' },
    { speaker: 'emp_12', voiceId: 'emp_12_react_room_wreck', text: 'That’s coming straight out of facilities’ budget. Keep breaking marble and I’m coming up.' },
    { speaker: 'emp_06', text: 'Is that Kyle from QA wearing an inverted VTX 9090 box?!' },
    { speaker: 'emp_01', text: 'Why does Kyle have a live split timer in the corner of his webcam?!' },
  ],
  practice: [
    { speaker: 'system', text: 'Keynote Rehearsal Mode active — CEO HP locked, save telemetry paused.' },
    { speaker: 'emp_06', text: 'Wait, he’s invincible in rehearsal mode? Filing a balance bug.' },
    { speaker: 'emp_05', text: 'Treating this as a dry run before Q4.' },
  ],
});

export const CALL_LEARNING_LINES = Object.freeze({
  spam: [
    { speaker: 'emp_08', tag: 'LEARNED', text: 'He has used that same move 3 times. Everyone pre-dodge on the tell.' },
    { speaker: 'emp_07', tag: 'ADAPTED', text: 'Repeating patterns? Noted. Adjusting punish timing on the call.' },
    { speaker: 'emp_06', tag: 'LEARNED', text: 'He’s looping his favorite slide. Free counter window next time.' },
    { speaker: 'emp_09', tag: 'ADAPTED', text: 'Predictable cadence. The whole call has that timing memorized now.' },
  ],
  delay: [
    { speaker: 'emp_07', tag: 'LEARNED', text: 'HOLD your roll! He delays the spin half a second to catch panic-dodges.' },
    { speaker: 'emp_10', tag: 'ADAPTED', text: 'Watch his wrist, not the chair lean—count two beats, then roll.' },
    { speaker: 'emp_06', tag: 'LEARNED', text: 'Variable startup delay logged. Rolling late from here on.' },
  ],
  grab: [
    { speaker: 'emp_07', tag: 'LEARNED', text: 'He reaches for the Pink-Slip Grab whenever someone holds block. Roll through!' },
    { speaker: 'emp_05', tag: 'ADAPTED', text: 'Okay, dropping my roadmap shield when he says "offline"!' },
    { speaker: 'emp_11', voiceId: 'emp_11_react_grab_spam', tag: 'AUDIT', text: 'Excessive physical offboarding flagged by Legal. Compliance review imminent.' },
  ],
  range: [
    { speaker: 'emp_04', tag: 'LEARNED', text: 'Do NOT camp far wall—his laser and wafer cover the full penthouse.' },
    { speaker: 'emp_08', tag: 'ADAPTED', text: 'Long-range zoning detected. Closing gap diagonally through projectiles.' },
    { speaker: 'emp_09', tag: 'LEARNED', text: 'Strafe sideways on the wafer throw; watch the return boomerang.' },
  ],
  keepAway: [
    { speaker: 'emp_07', voiceId: 'emp_07_react_keepaway', tag: 'ADAPTED', text: 'He’s stalling behind the desk. Close the distance and rush him down!' },
    { speaker: 'emp_09', voiceId: 'emp_09_react_keepaway', tag: 'LEARNED', text: 'Don’t let him kite from across the marble—pressure the casters.' },
  ],
  healPunish: [
    { speaker: 'emp_04', tag: 'LEARNED', text: 'He punishes panic heals on sight! Wait until he commits to a heavy slam.' },
    { speaker: 'emp_09', tag: 'ADAPTED', text: 'Healing in neutral is suicide. Fake the retreat, punish his laser.' },
    { speaker: 'emp_07', tag: 'LEARNED', text: 'Zero safe heals while he has laser up. Use cover or bait first.' },
  ],
  phase2: [
    { speaker: 'emp_08', tag: 'LEARNED', text: 'Phase 2 Phantom-Frame slashes lag 0.35s behind the real blade—chain-roll!' },
    { speaker: 'emp_10', tag: 'ADAPTED', text: 'When his six fans reverse intake, sprint outward before the nova.' },
    { speaker: 'emp_06', tag: 'LEARNED', text: 'Glowing cyan floor triangles are safe during Thermal Throttling!' },
  ],
  p1_01: { speaker: 'emp_04', tag: 'LEARNED', text: 'Oven Pull: huge thermal ring after the slam—roll INWARD.' },
  p1_02: { speaker: 'emp_07', tag: 'LEARNED', text: 'Chair Cleave is delayed! Count two beats before dodging.' },
  p1_03: { speaker: 'emp_06', tag: 'LEARNED', text: 'Wafer Discus boomerangs back AND splits—don’t stand behind the arc!' },
  p1_04: { speaker: 'emp_02', tag: 'LEARNED', text: 'Hockey-Stick bars erupt straight forward—sidestep left or right!' },
  p1_05: { speaker: 'emp_08', tag: 'LEARNED', text: 'GPU Crate Barrage: keep sprinting laterally, never roll backward.' },
  p1_06: { speaker: 'emp_07', tag: 'LEARNED', text: 'Pink-Slip Grab beats block! Roll sideways on the red glint.' },
  p1_07: { speaker: 'emp_03', tag: 'LEARNED', text: 'Caster Drift has a wide turn radius—cut inside his drift.' },
  p1_08: { speaker: 'emp_04', tag: 'LEARNED', text: 'Coolant puddle detonates 1 second later—get off the green floor!' },
  p1_09: { speaker: 'emp_09', tag: 'LEARNED', text: 'Flat-Org Combo has a delayed third hit—wait before punishing.' },
  p1_10: { speaker: 'emp_06', tag: 'LEARNED', text: 'Laser leaves a delayed caustic line—don’t step back into the scar!' },
  p1_11: { speaker: 'emp_05', tag: 'LEARNED', text: 'Server Racks drop in 3 staggered boxes—leave an exit lane.' },
  p1_12: { speaker: 'emp_10', tag: 'LEARNED', text: 'Floor Quake pulses multi-rings—roll THROUGH each emerald wave.' },
  p2_01: { speaker: 'emp_06', tag: 'LEARNED', text: '4x Phantom-Frame: 3 AI echoes follow each slash—keep dodging!' },
  p2_02: { speaker: 'emp_08', tag: 'LEARNED', text: 'Prism beams bounce off crystals—read the green guide lines early.' },
  p2_03: { speaker: 'emp_04', tag: 'LEARNED', text: 'Six-Wing Maelstrom sucks you in, then blasts—dash out at reversal!' },
  p2_04: { speaker: 'emp_09', tag: 'LEARNED', text: 'Wafer X-Cleave erupts twice—clear the glowing fissures!' },
  p2_05: { speaker: 'emp_07', tag: 'LEARNED', text: 'Matrix-Core Meteors fall in checkerboards—stand in the dark squares.' },
  p2_06: { speaker: 'emp_10', tag: 'LEARNED', text: 'Singularity Grab blinks behind healers—never drink without cover!' },
  p2_07: { speaker: 'emp_05', tag: 'LEARNED', text: 'Monolith Prison closes in—dash out before the ring locks!' },
  p2_08: { speaker: 'emp_06', tag: 'LEARNED', text: 'Prism-Core Halos expand outward—weave inside the safe gap.' },
  p2_09: { speaker: 'emp_04', tag: 'LEARNED', text: 'Thermal Floor: move immediately to the cool cyan triangles!' },
  p2_10: { speaker: 'emp_08', tag: 'LEARNED', text: 'Bandwidth Blink strikes 3 times—wait for the third flash to punish.' },
  p2_11: { speaker: 'emp_09', tag: 'LEARNED', text: 'Stock-Split Sky-Beam tracks your feet—sprint in wide arcs.' },
  p2_12: { speaker: 'emp_10', tag: 'LEARNED', text: 'Sovereign Supernova! Respect the skylight charge and time the waves!' },
});

export const BAIT_BROKEN_LINES = Object.freeze([
  { speaker: 'emp_01', voiceId: 'emp_01_feinted', tag: 'BAIT BROKEN', text: 'WAIT—he released early?! That was NOT in the recording!!' },
  { speaker: 'emp_02', voiceId: 'emp_02_feinted', tag: 'BAIT BROKEN', text: 'Wait—he changed the timing?! Who updated the easing curve without a ticket?!' },
  { speaker: 'emp_03', voiceId: 'emp_03_feinted', tag: 'BAIT BROKEN', text: 'Whoa—early release?! That was NOT in the funnel metrics!' },
  { speaker: 'emp_04', voiceId: 'emp_04_feinted', tag: 'BAIT BROKEN', text: 'Wait—he released early? That timing was not in the logs.' },
  { speaker: 'emp_05', voiceId: 'emp_05_feinted', tag: 'BAIT BROKEN', text: 'Hold on—that release moved up a sprint! Nobody signed off on that!' },
  { speaker: 'emp_06', voiceId: 'emp_06_feinted', tag: 'BAIT BROKEN', text: 'Wait—who put variable frame-pacing on an executive chair?!' },
  { speaker: 'emp_07', voiceId: 'emp_07_feinted', tag: 'BAIT BROKEN', text: 'Okay. Non-standard timing. Recalibrating.' },
  { speaker: 'emp_08', voiceId: 'emp_08_feinted', tag: 'BAIT BROKEN', text: 'Gradient exploded. Adversarially poisoning my training data? Well played.' },
  { speaker: 'emp_09', voiceId: 'emp_09_feinted', tag: 'BAIT BROKEN', text: 'Hmph. Early release. You actually varied the clock cycle. Noted.' },
  { speaker: 'emp_10', voiceId: 'emp_10_feinted', tag: 'BAIT BROKEN', text: '...You changed the timing. Clever. That cadence was not in the call recording.' },
  { speaker: 'emp_11', voiceId: 'emp_11_feinted', tag: 'BAIT BROKEN', text: 'Procedural exception. That release cadence was not in the prior transcript.' },
  { speaker: 'emp_12', voiceId: 'emp_12_feinted', tag: 'BAIT BROKEN', text: 'Hold on, he let go early. Alright, fair play.' },
  { speaker: 'emp_13', voiceId: 'emp_13_feinted', tag: 'BAIT BROKEN', text: 'Wait—that’s not in the patch notes! Who hotfixed that windup?!' },
]);

// ---------------------------------------------------------------------------
// 8. RUN 1–10+ ESCALATION & ACTING CEO NEMESIS GRUDGE LINES (All Voiced!)
// ---------------------------------------------------------------------------

export const RUN_ESCALATION_LINES = Object.freeze({
  1: { runEventId: 'first_all_hands', title: 'The Original Call', chatOpener: { speaker: 'emp_01', text: 'Wait—is everyone else getting this mandatory All-Hands link?' } },
  2: { runEventId: 'acting_ceo_vod_review', title: 'All-Hands VOD Review & Acting CEO', bossLineId: 'boss_run_02', chatOpener: { speaker: 'emp_01', text: 'We reviewed the Run 1 call recording—and our Acting CEO brought a spare leather jacket.' } },
  3: { runEventId: 'compliance_audit', title: 'Unscheduled Compliance Audit', bossLineId: 'boss_run_03', chatOpener: { speaker: 'emp_05', text: 'Heads up: Legal CC’d Quinn Hale from Internal Compliance on the invite...' } },
  4: { runEventId: 'q2_reorg_loadouts', title: 'Q2 Re-Org Loadouts', bossLineId: 'boss_run_04', chatOpener: { speaker: 'emp_04', text: 'Q2 Re-Org complete. Mid-tier engineering is bringing upgraded loadouts.' } },
  5: { runEventId: 'board_emergency_session', title: 'Board Emergency Session', bossLineId: 'boss_run_05', chatOpener: { speaker: 'emp_08', text: 'Emergency session active. Senior staff telemetry sharing boosted +25%.' } },
  6: { runEventId: 'facilities_lockdown', title: 'Facilities Lockdown', bossLineId: 'boss_run_06', chatOpener: { speaker: 'emp_12', text: 'That terrazzo floor cost more than my severance. Cutting elevator power now.' } },
  7: { runEventId: 'thermal_throttle_crisis', title: 'Thermal Throttle Crisis', bossLineId: 'boss_run_07', chatOpener: { speaker: 'emp_04', text: 'Emergency lighting engaged—three floor overvolt conduits are cycling hot!' } },
  8: { runEventId: 'founders_rev1_prototype', title: "Founder's Rev-1.0 Prototype", bossLineId: 'boss_run_08', chatOpener: { speaker: 'emp_10', text: 'Pulling the Rev-1.0 Prototype out of storage. Hope your wings are ready, Jett.' } },
  9: { runEventId: 'hostile_board_takeover', title: 'Hostile Board Takeover', bossLineId: 'boss_run_09', chatOpener: { speaker: 'emp_08', text: 'We reviewed eight quarters of tape. The board knows your favorite attack.' } },
  10: { runEventId: 'qa_ticket_0001', title: 'TICKET #0001: "Let Me Lay Him Off"', bossLineId: 'boss_run_10', chatOpener: { speaker: 'emp_13', voiceId: 'emp_13_run10_unmute', text: 'Yo, QA contractor here—HR forgot my badge again. Split timer live: 00:00.0!' } },
});

/** Unique Voiced Acting CEO Nemesis Grudge Lines for ALL 13 Employees! */
export const USURPER_GRUDGE_LINES = Object.freeze(
  Object.fromEntries(
    EMP_IDS.map((empId) => {
      const voiceId = empId === 'emp_10' ? 'emp_10_nemesis' : `${empId}_acting_ceo`;
      const v = VOICE_LINES[voiceId];
      return [
        empId,
        Object.freeze({
          voiceId,
          bossVoiceId: 'boss_run_usurper',
          entrance: v ? v.text : 'I kept the chair warm, Jett. You are not getting it back.',
          chat: `${SPEAKERS[empId].name} stepped off the elevator wearing Jett’s spare black leather jacket.`,
        }),
      ];
    })
  )
);

export function getUsurperGrudge(empId) {
  return USURPER_GRUDGE_LINES[normalizeSpeakerId(empId)] || USURPER_GRUDGE_LINES.emp_01;
}

// ---------------------------------------------------------------------------
// 9. UNEXPECTED AAA NARRATIVE EXTRAS: TELEPROMPTER, NEWS TICKER, KPIs, EXIT REPORT
// ---------------------------------------------------------------------------

export const TELEPROMPTER_SLIDES = Object.freeze({
  opening: [
    'SLIDE 1: $10.0T ROADMAP -> STEP 1: REDUCE HEADCOUNT TO 1 (ME)',
    'NOTE TO SELF: SMILE WARMLY BEFORE SAYING "ENTIRE COMPANY"',
  ],
  phase1: [
    'TALKING POINT: "THE MORE HEADCOUNT I CUT, THE MORE VALUE WE CREATE"',
    'REMINDER: DO NOT DISPLAY Y-AXIS NUMBERS ON SLIDE 4',
    'FLAT ORG METRIC: 60 DIRECT REPORTS -> 0 DIRECT REPORTS (EFFICIENCY +∞%)',
    'PRODUCT DEMO: PULL 50-LB GPU FROM PRISMVERSE CGI OVEN WITH CONFIDENCE',
    'Q&A POLICY: NO 1-ON-1s. RESOLVE ALL SEVERANCE DISPUTES LIVE ON CALL.',
    'WARDROBE NOTE: VAULT CONTAINS 12 DISTINCT SHADES OF BLACK CALFSKIN.',
  ],
  phase2: [
    'WARNING: THERMAL LIMITERS DISABLED — 135 kW PENTHOUSE DRAW',
    'KEYNOTE CLIMAX: 4x PHANTOM-FRAME GEN (3 OUT OF 4 SLASHES EXTRAPOLATED)',
    'ARCHITECTURAL STATUS: CHAIR DEPRECATED. SILICON SERAPH IN PRODUCTION.',
    'STOCK ALERT: $VRDT APPROACHES $10.00T AS SKYLIGHT RETRACTS',
  ],
  victory: [
    'KEYNOTE COMPLETE. 0 ATTENDEES REMAINING. REMEMBER TO SELF-REACT 👍.',
  ],
  defeat: [
    'TELEPROMPTER OVERRIDE: NEW ORGANIZER DETECTED. LOADING TAKEOVER SCRIPT...',
  ],
  practice: [
    'REHEARSAL TELEPROMPTER: LEGAL LIABILITY DISABLED. PRACTICE YOUR ROLL-CATCHES.',
  ],
});

export function getTeleprompterSlide(phaseOrKey = 'phase1', index = 0) {
  const arr = TELEPROMPTER_SLIDES[phaseOrKey] || TELEPROMPTER_SLIDES.phase1;
  return arr[Math.abs(index) % arr.length];
}

export const LIVE_NEWS_TICKER = Object.freeze({
  ambient: [
    '$VRDT +4.2% AFTER CEO ANNOUNCES "ZERO-HEADCOUNT SYNERGY INITIATIVE"',
    'ANALYSTS CALL 1-PERSON $10T CHIPMAKER "BOLDEST MARGIN PLAY SINCE 1993"',
    'BREAKING: PENTHOUSE OVEN CONFIRMED 84% REAL-TIME PRISMVERSE WIREFRAME',
    'MARKET WATCH: LEATHER JACKET FUTURES SURGE 19% DURING VERDANT ALL-HANDS',
    'INSIDER REPORT: VERDANT SILICON ELIMINATES 1-ON-1s, ADOPTS LIVE COMBAT REVIEWS',
    'CHART AUDIT: $VRDT EXPONENTIAL BAR CHART CONTINUES TO HAVE NO Y-AXIS',
  ],
  empDefeated: [
    'BREAKING: $VRDT JUMPS +4.2% AS ANOTHER WORKLINK TILE GOES DARK',
    'WALL STREET CHEERS: PAYROLL EXPENSE DROPS AGAIN ON FLOOR 40',
    'SEVERANCE FLASH: EXIT BADGE DEACTIVATED; MARGIN EXPANSION ACCELERATES',
  ],
  bossHurt: [
    'ALERT: $VRDT DIPS -1.5% ON "KEY-MAN EXECUTIVE CHAIR INSTABILITY"',
    'FLASH: ANALYSTS MONITOR CEO GLASSES ALIGNMENT AFTER HEAVY STAGGER',
    'VOLATILITY HALT? INVESTORS REACT TO SCRATCH ON ARCHIVAL CALFSKIN JACKET',
  ],
  phase2: [
    'BREAKING: VERDANT CEO ACHIEVES 135 kW LEVITATION — UPGRADED TO STRONG BUY',
    'GRID ALERT: SANTA CLARA SUBSTATION REPORTS 6-WING TURBINE LOAD ON PRISM CAMPUS',
    'BENCHMARK FLASH: 4x PHANTOM-FRAME COMBAT DELIVERS 300% MORE EXTRAPOLATED SLASHES',
  ],
  roomWreck: [
    'FACILITIES ALERT: PENTHOUSE MARBLE DEPRECIATION NOW EXCEEDS Q4 SEVERANCE POOL',
    'BREAKING: 30-FOOT BOARDROOM TABLE RECLASSIFIED AS "MODULAR DEBRIS"',
  ],
  victory: [
    'HISTORIC CLOSE: $VRDT HITS $10.00T WITH HEADCOUNT OF EXACTLY 1 (ONE)',
  ],
  defeat: [
    'BREAKING: HOSTILE CHAIR TAKEOVER ON LIVE WORKLINK CALL — $VRDT TRADING HALTED',
  ],
});

export function getNewsTickerLine(eventKey = 'ambient', seed = 0) {
  const arr = LIVE_NEWS_TICKER[eventKey] || LIVE_NEWS_TICKER.ambient;
  return arr[Math.abs(seed) % arr.length];
}

export const ACHIEVEMENT_FLAVOR = Object.freeze({
  first_offboarding: { title: 'Downsized', toast: 'First tile darkened. $VRDT +4.2%.', chat: 'HR would send a condolence email, but HR was tile #0.' },
  overclocked_ascension: { title: 'The More You Buy...', toast: '135 kW Silicon Seraph deployed to production.', chat: 'Breaker room just lit up like a holiday tree.' },
  only_one_here: { title: "You're The Only One Here", toast: '$10.00T achieved. Zero direct reports remaining.', chat: 'Delivery failed: 0 recipients.' },
  roll_catch_specialist: { title: 'Roll-Catch Specialist', toast: 'Turned WorkLink intel into a conditioned roll-catch!', chat: 'Who wrote that dodge timing in the shared doc?!' },
  ood_distribution_shift: { title: 'OOD Distribution Shift', toast: 'Blindsided a veteran with an unseen withheld attack.', chat: 'Sora’s loss curve just exploded.' },
  fake_heal_bluff_called: { title: 'Fake-Heal Bluff Called', toast: 'Read a veteran’s fake espresso sip without flinching.', chat: 'He didn’t bite on the fake flask?!' },
  full_keynote: { title: 'Full Keynote Demo', toast: 'Landed 12 distinct keynote attacks in one run.', chat: 'Okay, that was actually a packed slide deck.' },
  no_cheese_ceo: { title: 'Diversified Portfolio', toast: 'Defeated a senior engineer without repeating a move twice.', chat: 'Zero spam. Respect the fundamentals.' },
  oven_fresh: { title: 'Fresh Out of the Oven', toast: 'Terminated an employee with a 50-lb oven GPU.', chat: 'Still piping hot AND somehow CGI.' },
  take_this_offline: { title: "Let's Take This Offline", toast: 'Closed a performance review via Command Grab.', chat: 'Reminder: Jett does not do 1-on-1s.' },
  wardrobe_malfunction: { title: 'Identical Replacement', toast: 'Swapped mid-fight into an identical black leather jacket.', chat: 'That is literally the exact same jacket.' },
  property_damage_exceeds_severance: { title: 'Property Damage Exceeds Severance', toast: 'Wrecked 80%+ of The Prism Penthouse in one call.', chat: 'Hank is printing a 40-page invoice right now.' },
  unchained: { title: 'Unchained', toast: 'Snapped Quinn Hale’s Red-Tape Tether Chains mid-fight.', chat: 'Compliance red tape rated for 100 poise—not 135 kW.' },
  audit_passed: { title: 'Compliant Enough', toast: 'Offboarded External Compliance Auditor Quinn Hale.', chat: 'Marking the governance audit as Resolved (Won’t Fix).' },
  janitorial_dispute: { title: 'Outsourced Facilities', toast: 'Defeated 18-year Building Ops veteran Hank Kowalski.', chat: 'Good luck finding the floor-40 shutoff valve now.' },
  box_head_dethroned: { title: 'Box-Head Dethroned', toast: 'Defeated Kyle from QA in the Run 10+ Legend Duel!', chat: 'Kyle left 47 P0 tickets on his way down the elevator.' },
  acting_ceo_evicted: { title: 'Acting CEO Evicted', toast: 'Reclaimed the leather jacket from last run’s Usurper.', chat: 'Short tenure as Acting CEO. Still beats Devon’s two weeks.' },
  ten_quarters: { title: 'Decade of Disruption', toast: 'Reached Run 10 and unlocked TICKET #0001.', chat: 'Ten mandatory all-hands in a row. Historic retention.' },
});

export function generateExitInterviewReport(stats = {}) {
  const victory = Boolean(stats.victory);
  const runNumber = Math.max(1, Number(stats.runNumber || 1));
  const defeatedCount = Number(stats.employeesDefeated ?? stats.defeatedCount ?? 0);
  const wreckPct = Math.round(Math.max(0, Math.min(1, Number(stats.destructionRatio ?? 0))) * 100);
  const grabs = Number(stats.grabsLanded ?? stats.totalGrabs ?? 0);
  const baits = Number(stats.counterBaits ?? stats.worklinkFeints ?? 0);
  const uniqueMoves = Number(stats.uniqueAttacksHit ?? 0);
  const phase2Count = Number(stats.phase2Triggers ?? (stats.reachedPhase2 ? 1 : 0));
  const defeatedBy = stats.defeatedBy ? getSpeaker(stats.defeatedBy) : null;
  const stockPrice = victory ? '$10.00T' : `$${(4.2 + defeatedCount * 0.48).toFixed(2)}T`;

  let verdictTitle = 'MEETS EXPECTATIONS (RESTRUCTURING IN PROGRESS)';
  let boardMemo = 'Solid caster control. Consider diversifying slides before senior engineering reads the tape.';

  if (victory && stats.beatKyle) {
    verdictTitle = 'SHIPPED WITH ZERO KNOWN DEFECTS (QA ELIMINATED)';
    boardMemo = 'You out-spaced an inverted-box speedrunner and closed 47 P0 tickets by laying off the bug tracker. The call is silent. You are the entire org chart.';
  } else if (victory) {
    verdictTitle = 'EXCEEDS EXPECTATIONS — $10.00T SOLO UNICORN';
    boardMemo = 'Headcount reduced to 1. Margin approaches infinity. Nobody remains to attend Friday’s all-hands, saving $14,000/mo in WorkLink seats.';
  } else if (defeatedBy?.id === 'emp_01') {
    verdictTitle = 'CRITICAL GOVERNANCE INCIDENT — USURPED BY SUMMER INTERN';
    boardMemo = 'Board minutes note you were unseated by an intern whose badge was printed twelve days ago. Floor-four cold-brew budget has been tripled.';
  } else if (defeatedBy?.id === 'emp_13') {
    verdictTitle = 'ANY% WORLD RECORD — OUTPLAYED BY NIGHT-SHIFT QA';
    boardMemo = 'Kyle beat you wearing a retail GPU carton and converted all recurring meetings into emails. Engineering morale hit an all-time high.';
  } else if (grabs >= 3) {
    verdictTitle = 'COMPLIANCE FLAG — EXCESSIVE PHYSICAL OFFBOARDING';
    boardMemo = 'Legal notes your "Take This Offline" grab rate exceeded safe HR thresholds. Quinn Hale has opened a standing subpoena.';
  } else if (wreckPct >= 60) {
    verdictTitle = 'FACILITIES LIEN — PROPERTY DAMAGE EXCEEDS SEVERANCE';
    boardMemo = `You destroyed ${wreckPct}% of The Prism Penthouse. Hank Kowalski has deducted $400,000 from your executive jacket stipend.`;
  } else if (baits >= 2) {
    verdictTitle = 'STRATEGIC MISDIRECTION — MASTER OF KEYNOTE FEINTS';
    boardMemo = 'Employees took careful notes in WorkLink chat and still rolled straight into your delayed swings. Wall Street loves the opacity.';
  } else if (uniqueMoves >= 10) {
    verdictTitle = 'FULL KEYNOTE SPECTRUM — DIVERSIFIED PORTFOLIO';
    boardMemo = `Deployed ${uniqueMoves} distinct slides in one session. Sora’s predictive model suffered catastrophic overfitting.`;
  }

  return {
    filingCode: `FORM VRDT-Q4-R${String(runNumber).padStart(2, '0')}`,
    verdictTitle,
    stockClose: stockPrice,
    kpis: [
      { label: 'HEADCOUNT DELTA', value: `-${defeatedCount}`, note: victory ? '0 direct reports remaining' : `Halted by ${defeatedBy ? defeatedBy.name : 'staff pushback'}` },
      { label: '$VRDT VALUATION', value: stockPrice, note: victory ? 'Target $10T achieved' : 'Trading volatile after chair tumble' },
      { label: 'PENTHOUSE INTEGRITY', value: `${100 - wreckPct}%`, note: wreckPct >= 55 ? 'Hank is furious' : 'Minimal terrazzo scuffing' },
      { label: 'WORKLINK BAITS', value: String(baits), note: baits > 0 ? 'Turned call notes against them' : 'Try varying hold timings to bait!' },
      { label: 'KEYNOTE VARIETY', value: `${uniqueMoves} moves`, note: phase2Count > 0 ? '135 kW Seraph deployed' : 'Chair remained intact' },
    ],
    boardMemo,
  };
}

// ---------------------------------------------------------------------------
// 10. PICKER & RESOLVER HELPERS
// ---------------------------------------------------------------------------

let _pickCursor = 0;

function pickFrom(arr, seed) {
  if (!arr || arr.length === 0) return null;
  if (typeof seed === 'number') return arr[Math.abs(seed) % arr.length];
  _pickCursor = (_pickCursor + 1) % 100000;
  return arr[_pickCursor % arr.length];
}

export function pickBanter(eventKey, opts = {}) {
  if (eventKey === 'roomWreck') {
    const rawZone = String(opts.zoneId || 'zone-01').toLowerCase().replace(/_/g, '-');
    const zonePrefix = rawZone.slice(0, 7);
    const zoneList = CHAT_BANTER.roomWreck[zonePrefix] || CHAT_BANTER.roomWreck['zone-01'];
    return pickFrom(zoneList, opts.seed);
  }
  if (eventKey === 'easterEgg') {
    return CHAT_BANTER.easterEgg[opts.kind] || null;
  }
  const list = CHAT_BANTER[eventKey];
  if (!list) return null;
  if (Array.isArray(opts.aliveIds) && opts.aliveIds.length > 0) {
    const aliveSet = new Set(opts.aliveIds.map(normalizeSpeakerId));
    const filtered = list.filter((m) => m.speaker === 'system' || m.speaker === 'jett' || aliveSet.has(m.speaker));
    if (filtered.length > 0) return pickFrom(filtered, opts.seed);
  }
  return pickFrom(list, opts.seed);
}

export function pickCallLearningLine(attackOrHabitKey, opts = {}) {
  if (!attackOrHabitKey) return pickFrom(CALL_LEARNING_LINES.spam, opts.seed);
  const key = String(attackOrHabitKey).trim();
  const direct = CALL_LEARNING_LINES[key];
  if (direct) return Array.isArray(direct) ? pickFrom(direct, opts.seed) : direct;
  const lower = key.toLowerCase().replace(/-/g, '_');
  const numMatch = lower.match(/^(p[12])_(0?[1-9]|1[0-2])/);
  if (numMatch) {
    const shortKey = `${numMatch[1]}_${numMatch[2].padStart(2, '0')}`;
    if (CALL_LEARNING_LINES[shortKey]) return CALL_LEARNING_LINES[shortKey];
  }
  const bark = getAttackBark(lower);
  if (bark) {
    const shortM = bark.id.match(/(p[12]_\d{2})/);
    if (shortM && CALL_LEARNING_LINES[shortM[1]]) return CALL_LEARNING_LINES[shortM[1]];
  }
  return pickFrom(CALL_LEARNING_LINES.spam, opts.seed);
}

export function pickBaitBrokenLine(opts = {}) {
  if (opts.empId) {
    const norm = normalizeSpeakerId(opts.empId);
    const exact = BAIT_BROKEN_LINES.find((l) => l.speaker === norm);
    if (exact) return exact;
  }
  return pickFrom(BAIT_BROKEN_LINES, opts.seed);
}

export function getRunOpener(runNumber = 1) {
  const clamped = Math.max(1, Math.min(10, Math.floor(Number(runNumber) || 1)));
  return RUN_ESCALATION_LINES[clamped] || RUN_ESCALATION_LINES[1];
}

export default Object.freeze({
  SPEAKERS,
  VOICE_LINES,
  WORKLINK_OPERATOR_LINES,
  BOSS_LINES,
  BOSS_BARKS,
  EMPLOYEE_LINES,
  EMPLOYEES_DIALOGUE,
  OPENING_SCRIPT,
  OPENING_SPEECH,
  PHASE2_SCRIPT,
  PHASE2_MONOLOGUE,
  VICTORY_SCRIPT,
  VICTORY_LINES,
  TAKEOVER_SPEECHES,
  BANNERS,
  SYSTEM_BANNERS,
  CHAT_BANTER,
  CALL_LEARNING_LINES,
  BAIT_BROKEN_LINES,
  RUN_ESCALATION_LINES,
  USURPER_GRUDGE_LINES,
  TELEPROMPTER_SLIDES,
  LIVE_NEWS_TICKER,
  ACHIEVEMENT_FLAVOR,
  normalizeSpeakerId,
  getSpeaker,
  getLine,
  getEmployeeDialogue,
  getTakeoverSpeech,
  getAttackBark,
  getUsurperGrudge,
  getTeleprompterSlide,
  getNewsTickerLine,
  generateExitInterviewReport,
  pickBanter,
  pickCallLearningLine,
  pickBaitBrokenLine,
  getRunOpener,
});
