/**
 * src/systems/worklink-polls.js
 * Live WorkLink Meeting Polls & 13-Employee "T5T Offboarding Dossier"
 * -------------------------------------------------------------------
 * Owner: Session 56 (@employees) — Unexpected AAA Reactive System (Gabe Newell Rule)
 * PURE HEADLESS ES2022 MODULE — ZERO Three.js, ZERO unguarded DOM/localStorage!
 * Runs identically in Node 24 headless tests & the 60Hz browser game loop.
 *
 * What it does:
 * 1. LIVE WORKLINK MEETING POLLS:
 *    Watching coworkers on the WorkLink call post real-time polls reacting to
 *    your current opponent, combat choices, and Boss habits!
 *    - Every one of the 13 employees opens with a tailored corporate Poll
 *      whose live percentages swing dynamically as HP/stamina/guard shift!
 *    - When WorkLink detects attack spam, watching staff open a live "Odds Poll"
 *      ("Will Jett spam X a 4th time?"). Feinting or firing an unseen OOD move
 *      BUSTS THE POLL ("ODDS SHATTERED — INSIDER TRADING!") for +20% Overclock!
 *    - Ascending into Phase 2 triggers an Emergency Facilities Insurance Poll!
 * 2. PERSISTENT "T5T OFFBOARDING DOSSIER" (13 Signature Employee Mastery Stunts):
 *    Dark Souls tail-cut style discoverable stunts — one per employee (#01..#13).
 *    Completing a stunt awards +15% Overclock, dry WorkLink chat chaos, persistent
 *    Dossier progress (0/13 -> 13/13), and unlockable Executive Achievements!
 */

import { EVENTS } from '../contracts/events.js';

const STORAGE_KEY = 'overclocked_t5t_offboarding_v1';

/** Normalize any employee ID variant ('emp_05_toby', 'emp-05', 'toby', 5) -> 'emp-05'. */
export function normalizeEmpKey(raw) {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'number' && raw >= 1 && raw <= 13) {
    return `emp-${String(raw).padStart(2, '0')}`;
  }
  const s = String(raw).toLowerCase().trim();
  const numMatch = s.match(/emp[-_]?0?(\d{1,2})/);
  if (numMatch) {
    const n = Number(numMatch[1]);
    if (n >= 1 && n <= 13) return `emp-${String(n).padStart(2, '0')}`;
  }
  const byName = {
    devon: 'emp-01',
    chloe: 'emp-02',
    marcus: 'emp-03',
    priya: 'emp-04',
    toby: 'emp-05',
    elena: 'emp-06',
    darius: 'emp-07',
    sora: 'emp-08',
    gideon: 'emp-09',
    maren: 'emp-10',
    quinn: 'emp-11',
    auditor: 'emp-11',
    hank: 'emp-12',
    kyle: 'emp-13',
  };
  for (const [k, v] of Object.entries(byName)) {
    if (s.includes(k)) return v;
  }
  return null;
}

/**
 * 13 Discoverable "T5T Offboarding Stunts" (one signature mastery challenge per employee).
 */
export const T5T_OFFBOARDING_BOUNTIES = Object.freeze([
  Object.freeze({
    id: 't5t_emp_01_devon',
    empKey: 'emp-01',
    empName: 'Devon',
    title: 'Unpaid Overtime',
    hint: 'Punish Devon while he is hunched & exhausted at 0 stamina.',
    rewardText: '+15% Overclock · Exit Review Logged',
    chatLine: 'Logged on Devon’s T5T: cardio needs work before Q1.',
  }),
  Object.freeze({
    id: 't5t_emp_02_chloe',
    empKey: 'emp-02',
    empName: 'Chloe',
    title: 'Scope Exceeded',
    hint: 'Roll-catch or counter-hit Chloe out of her greedy Bezier combo.',
    rewardText: '+15% Overclock · Design Critique Closed',
    chatLine: 'Chloe pushed three extra commits without review. Reverted.',
  }),
  Object.freeze({
    id: 't5t_emp_03_marcus',
    empKey: 'emp-03',
    empName: 'Marcus',
    title: 'Missed the Cliff',
    hint: 'Roll-catch or intercept Marcus mid-Viral Lunge.',
    rewardText: '+15% Overclock · Unvested Equity Reclaimed',
    chatLine: 'Marcus lunged straight past his 12-month vesting cliff.',
  }),
  Object.freeze({
    id: 't5t_emp_04_priya',
    empKey: 'emp-04',
    empName: 'Priya',
    title: 'Five Nines Down',
    hint: 'Interrupt Priya’s Uptime Thermos heal or trigger Pager-Stun.',
    rewardText: '+15% Overclock · Incident Escalated',
    chatLine: 'Priya’s thermos SLA just dropped below two nines.',
  }),
  Object.freeze({
    id: 't5t_emp_05_toby',
    empKey: 'emp-05',
    empName: 'Toby',
    title: 'Moved to Icebox',
    hint: 'Grab Toby through his Q4 Shield, shatter his sticky notes, or bait his Guard Counter.',
    rewardText: '+15% Overclock · Q4 Roadmap Reprioritized',
    chatLine: 'Toby’s Q4 Roadmap just got moved straight to the icebox.',
  }),
  Object.freeze({
    id: 't5t_emp_06_elena',
    empKey: 'emp-06',
    empName: 'Elena',
    title: 'Frame-Pacing Desync',
    hint: 'Condition Elena on a windup then roll-catch her with a delayed swing or feint.',
    rewardText: '+15% Overclock · Driver Recompiled',
    chatLine: 'Elena’s frame-time profiler just threw a 99th-percentile spike.',
  }),
  Object.freeze({
    id: 't5t_emp_07_darius',
    empKey: 'emp-07',
    empName: 'Darius',
    title: '401 Unauthorized',
    hint: 'Bait Darius into an amber AUTH TIMEOUT parry whiff and punish him.',
    rewardText: '+15% Overclock · Root Revoked',
    chatLine: 'Darius parried air. Zero-trust token expired on live video.',
  }),
  Object.freeze({
    id: 't5t_emp_08_sora',
    empKey: 'emp-08',
    empName: 'Sora',
    title: 'Distribution Shift',
    hint: 'Hit Sora with an unseen OOD attack or trap her Gradient Blink exit.',
    rewardText: '+15% Overclock · Weights Diverged (NaN)',
    chatLine: 'Sora’s loss curve just printed NaN in front of the whole call.',
  }),
  Object.freeze({
    id: 't5t_emp_09_gideon',
    empKey: 'emp-09',
    empName: 'Gideon',
    title: 'Tape-Out Rejected',
    hint: 'Call Gideon’s crooked-flask Fake-Heal Bait and punish his roll-cancel.',
    rewardText: '+15% Overclock · Silicon Revision Frozen',
    chatLine: 'Jett didn’t even blink at the fake thermos. Veteran bluff called.',
  }),
  Object.freeze({
    id: 't5t_emp_10_maren',
    empKey: 'emp-10',
    empName: 'Maren',
    title: 'Booth #4 Settled',
    hint: 'Ascend to Overclocked Singularity and defeat Co-Founder Maren in Phase 2.',
    rewardText: '+15% Overclock · Founding Napkin Reclaimed',
    chatLine: 'Booth #4 at Sunny’s finally has a single signatory.',
  }),
  Object.freeze({
    id: 't5t_emp_11_quinn',
    empKey: 'emp-11',
    empName: 'Quinn Hale',
    title: 'Spoliation of Assets',
    hint: 'Snap Quinn’s Red-Tape Chains with heavy poise damage and clear the Audit.',
    rewardText: '+15% Overclock · Audit Findings Dismissed',
    chatLine: 'He snapped the compliance chains on a recorded call. Legal is typing...',
  }),
  Object.freeze({
    id: 't5t_emp_12_hank',
    empKey: 'emp-12',
    empName: 'Hank',
    title: '480V Breaker Tripped',
    hint: 'Interrupt Hank’s Master Breaker Trip or defeat him cleanly.',
    rewardText: '+15% Overclock · Terrazzo Warranty Voided',
    chatLine: 'Facilities panel shorted out. Nobody tell insurance about the floor.',
  }),
  Object.freeze({
    id: 't5t_emp_13_kyle',
    empKey: 'emp-13',
    empName: 'Kyle (QA)',
    title: 'WR Pace Lost (+1.4s)',
    hint: 'Break Kyle’s No-Hit streak cleanly and pop off his VTX-9090 box helmet.',
    rewardText: '+15% Overclock · Ticket #0001 Closed (Won’t Fix)',
    chatLine: 'Kyle’s split timer just went bright red. World record dead!',
  }),
]);

const BOUNTY_BY_EMP = Object.freeze(
  Object.fromEntries(T5T_OFFBOARDING_BOUNTIES.map((b) => [b.empKey, b]))
);

/** Per-employee opening WorkLink Poll templates. */
const EMPLOYEE_POLL_TEMPLATES = Object.freeze({
  'emp-01': {
    author: 'Chloe (UX)',
    question: 'Will Devon panic-roll to 0 stamina in under 15s?',
    options: [
      { id: 'yes', label: 'Yes — definitely', baseWeight: 0.78 },
      { id: 'no', label: 'No, he watched a guide', baseWeight: 0.22 },
    ],
    kind: 'emp_01_exhaust',
    upsetOptionId: 'no',
  },
  'emp-02': {
    author: 'Marcus (Growth)',
    question: 'How many extra hits will Chloe greed on one opening?',
    options: [
      { id: 'greedy', label: '3–4 hits (gets smashed)', baseWeight: 0.72 },
      { id: 'clean', label: 'Clean 1-hit discipline', baseWeight: 0.28 },
    ],
    kind: 'emp_02_greed',
    upsetOptionId: 'clean',
  },
  'emp-03': {
    author: 'Priya (DevOps)',
    question: 'Does Marcus open with Viral Lunge again?',
    options: [
      { id: 'lunge', label: '100% linear lunge spam', baseWeight: 0.84 },
      { id: 'pivot', label: 'Actually respects spacing', baseWeight: 0.16 },
    ],
    kind: 'emp_03_lunge',
    upsetOptionId: 'pivot',
  },
  'emp-04': {
    author: 'Toby (PM)',
    question: 'Will Priya finish her Uptime Thermos uninterrupted?',
    options: [
      { id: 'sniped', label: 'No — laser-sniped mid-sip', baseWeight: 0.62 },
      { id: 'healed', label: 'Yes — 99.99% uptime', baseWeight: 0.38 },
    ],
    kind: 'emp_04_heal',
    upsetOptionId: 'sniped',
  },
  'emp-05': {
    author: 'Elena (Graphics)',
    question: 'How does Jett crack Toby’s Q4 Roadmap Greatshield?',
    options: [
      { id: 'grab', label: 'Pink-Slip Grab through shield', baseWeight: 0.48 },
      { id: 'break', label: 'Shatter all 6 sticky notes', baseWeight: 0.34 },
      { id: 'counter', label: 'Bait “Per My Last Email”', baseWeight: 0.18 },
    ],
    kind: 'emp_05_toby_crack',
    upsetOptionId: 'counter',
  },
  'emp-06': {
    author: 'Darius (Security)',
    question: 'Does Elena force Phase 2 before the quarter closes?',
    options: [
      { id: 'p2', label: 'Yes — pushes below 50% HP', baseWeight: 0.68 },
      { id: 'p1', label: 'No — Chair holds strong', baseWeight: 0.32 },
    ],
    kind: 'emp_06_phase2',
    upsetOptionId: 'p1',
  },
  'emp-07': {
    author: 'Sora (ML)',
    question: 'Who blinks first on Darius’s Zero-Trust Parry?',
    options: [
      { id: 'darius', label: 'Darius parries clean', baseWeight: 0.56 },
      { id: 'timeout', label: 'Jett delays -> AUTH TIMEOUT', baseWeight: 0.44 },
    ],
    kind: 'emp_07_parry',
    upsetOptionId: 'timeout',
  },
  'emp-08': {
    author: 'Gideon (Architect)',
    question: 'Can Jett surprise Sora with an unseen OOD move?',
    options: [
      { id: 'overfit', label: 'No — Sora read the VOD', baseWeight: 0.66 },
      { id: 'ood', label: 'Yes — NaN distribution shift!', baseWeight: 0.34 },
    ],
    kind: 'emp_08_ood',
    upsetOptionId: 'ood',
  },
  'emp-09': {
    author: 'Maren (#001)',
    question: 'Will Jett fall for Gideon’s crooked-flask fake heal?',
    options: [
      { id: 'bites', label: 'Yes — fires beam at bait', baseWeight: 0.64 },
      { id: 'called', label: 'No — calls Gideon’s bluff', baseWeight: 0.36 },
    ],
    kind: 'emp_09_fake_heal',
    upsetOptionId: 'called',
  },
  'emp-10': {
    author: 'WorkLink System',
    question: 'FINAL BOARD VOTE: Who keeps the Prism Penthouse chair?',
    options: [
      { id: 'maren', label: 'Maren (Employee #001)', baseWeight: 0.62 },
      { id: 'jett', label: 'Jett Mercer (135kW Seraph)', baseWeight: 0.38 },
    ],
    kind: 'emp_10_final',
    upsetOptionId: 'jett',
  },
  'emp-11': {
    author: 'Legal Bot',
    question: 'Compliance Poll: Will Jett comply with the Red-Tape Tether?',
    options: [
      { id: 'snaps', label: 'Snaps chains on live video', baseWeight: 0.74 },
      { id: 'cited', label: 'Signs Exhibit A peacefully', baseWeight: 0.26 },
    ],
    kind: 'emp_11_audit',
    upsetOptionId: 'snaps',
  },
  'emp-12': {
    author: 'Facilities Ops',
    question: 'Will the marble floor survive Hank’s Rotary Buffer?',
    options: [
      { id: 'waxed', label: 'Mirror polish (Chair slips!)', baseWeight: 0.58 },
      { id: 'wrecked', label: 'Total terrazzo write-off', baseWeight: 0.42 },
    ],
    kind: 'emp_12_hank',
    upsetOptionId: 'wrecked',
  },
  'emp-13': {
    author: 'QA Night Shift',
    question: 'SPEEDRUN BET: Does Kyle keep his No-Hit WR Split?',
    options: [
      { id: 'wr', label: 'Yes — Any% Glitchless god', baseWeight: 0.72 },
      { id: 'dead', label: 'No — Jett ruins the run!', baseWeight: 0.28 },
    ],
    kind: 'emp_13_kyle',
    upsetOptionId: 'dead',
  },
});

function safeReadStorage() {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}

function safeWriteStorage(data) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (_) { /* ignore private-mode / Node errors */ }
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export class WorkLinkPollsEngine {
  /**
   * @param {Object} [opts]
   * @param {boolean} [opts.persist]
   * @param {boolean} [opts.practiceMode]
   */
  constructor(opts = {}) {
    this.persist = opts.persist !== false;
    this.practiceMode = Boolean(opts.practiceMode);
    this._bus = null;
    this._unsubs = [];

    // Persistent cross-run T5T Offboarding Dossier & poll upset counter
    this.save = this._loadSave();

    // Per-run / per-wave runtime state
    this.runNumber = 1;
    this.aliveWatchers = 10;
    this.currentEmpKey = null;
    this.currentEmpName = null;
    this.fightElapsed = 0;
    this.phase = 1;
    this.phase2PollShown = false;
    this.pollCounter = 0;
    this.spamPollCooldown = 0;

    /** @type {object | null} */
    this.activePoll = null;
    /** @type {Array<object>} */
    this.settledPolls = [];
    /** @type {Set<string>} */
    this.runBountiesCompleted = new Set();
    /** @type {Array<object>} */
    this.recentToasts = [];
    this.overclockBonusQueued = 0;

    // Track Toby/employee specific sub-flags for current fight
    this._fightFlags = {
      tobyGrabbedThroughShield: false,
      tobyGuardBroken: false,
      tobyCounterBaited: false,
      kyleNoHitBroken: false,
      kyleHelmetPopped: false,
      quinnTetherBroken: false,
      marenHitP2: false,
    };
  }

  _loadSave() {
    const saved = this.persist ? safeReadStorage() : null;
    const unlocked = Array.isArray(saved?.unlockedBounties) ? saved.unlockedBounties : [];
    return {
      unlockedBounties: Array.from(new Set(unlocked)),
      pollsUpsets: Number(saved?.pollsUpsets || 0),
      pollsSettled: Number(saved?.pollsSettled || 0),
      achievements: Array.isArray(saved?.achievements) ? Array.from(new Set(saved.achievements)) : [],
    };
  }

  _persistSave() {
    if (!this.persist || this.practiceMode) return;
    safeWriteStorage(this.save);
  }

  attachEventBus(bus) {
    this.detachEventBus();
    if (!bus || typeof bus.on !== 'function') return this;
    this._bus = bus;

    const on = (ev, fn) => {
      this._unsubs.push(bus.on(ev, fn));
    };

    on(EVENTS.RUN_STARTED, (p) => this.resetRun(p));
    on(EVENTS.WAVE_STARTED, (p) => this.onWaveStarted(p));
    on(EVENTS.WAVE_CLEARED, (p) => this.onWaveCleared(p));
    on(EVENTS.BOSS_PHASE_SHIFT_TRIGGERED, (p) => this.onPhase2Triggered(p));
    on(EVENTS.BOSS_ATTACK_FEINT, (p) => this.onBossFeint(p));
    on(EVENTS.BOSS_GRAB_CONNECT, (p) => this.onBossGrab(p));
    on(EVENTS.EMP_EXHAUSTED, (p) => this.onEmpExhausted(p));
    on(EVENTS.EMP_BLOCK, (p) => this.onEmpBlock(p));
    on(EVENTS.EMP_HEAL_INTERRUPTED, (p) => this.onEmpHealInterrupted(p));
    on(EVENTS.EMP_HEAL_COMPLETE, (p) => this.onEmpHealComplete(p));
    on(EVENTS.EMP_HIT, (p) => this.onEmpHit(p));
    on(EVENTS.EMP_DEAD, (p) => this.onEmpDead(p));

    // WorkLink learning & bespoke employee milestone events
    on('worklink:adapt', (p) => this.onWorklinkAdapt(p));
    on('worklink:feinted', (p) => this.onWorklinkFeinted(p));
    on('worklink:observe', (p) => this.onWorklinkObserve(p));
    on('employee:state', (p) => this.onEmployeeStateEvent(p));
    on('emp:tether_break', () => {
      this._fightFlags.quinnTetherBroken = true;
      if (this.currentEmpKey === 'emp-11') {
        this._settlePoll('snaps', false, 'Quinn’s Red-Tape Chains snapped live on call!');
        this.completeBounty('emp-11');
      }
    });
    on('emp:helmet_pop', () => {
      this._fightFlags.kyleHelmetPopped = true;
      if (this.currentEmpKey === 'emp-13') {
        this.completeBounty('emp-13');
      }
    });
    on('combat:fake_heal_punished', () => {
      if (this.currentEmpKey === 'emp-09') {
        this._settlePoll('called', true, 'Gideon’s fake-thermos bluff called cleanly!');
        this.completeBounty('emp-09');
      }
    });
    on('combat:ood_hit', () => {
      if (this.currentEmpKey === 'emp-08') {
        this._settlePoll('ood', true, 'Unseen OOD attack crashed Sora’s posterior!');
        this.completeBounty('emp-08');
      }
    });
    on('combat:counter_bait', (p) => {
      if (this.currentEmpKey === 'emp-06') this.completeBounty('emp-06');
      if (this.currentEmpKey === 'emp-07') {
        this._settlePoll('timeout', true, 'Darius whiffed parry — 401 AUTH TIMEOUT!');
        this.completeBounty('emp-07');
      }
      if (this.activePoll && this.activePoll.kind === 'spam_odds' && !this.activePoll.settled) {
        this._settlePoll('switch', true, `ODDS BUSTED! Jett baited the call with ${p?.attackName || 'a mixup'}!`);
      }
    });

    return this;
  }

  detachEventBus() {
    for (const off of this._unsubs) {
      try { off(); } catch (_) {}
    }
    this._unsubs = [];
    this._bus = null;
  }

  resetRun(opts = {}) {
    this.runNumber = Math.max(1, Number(opts?.runNumber ?? 1));
    this.practiceMode = Boolean(opts?.practice ?? opts?.practiceMode ?? this.practiceMode);
    this.aliveWatchers = Array.isArray(opts?.rosterIds) ? opts.rosterIds.length : 10;
    this.phase = 1;
    this.phase2PollShown = false;
    this.activePoll = null;
    this.settledPolls = [];
    this.runBountiesCompleted.clear();
    this.spamPollCooldown = 0;
    this.overclockBonusQueued = 0;
  }

  onWaveStarted(payload = {}) {
    const emp = payload.employee || payload;
    const empKey = normalizeEmpKey(emp?.id || emp?.employeeId || emp?.name || payload.waveIndex);
    this.currentEmpKey = empKey;
    this.currentEmpName = emp?.name || BOUNTY_BY_EMP[empKey]?.empName || 'Employee';
    this.fightElapsed = 0;
    this.phase = 1;
    this.phase2PollShown = false;
    this.spamPollCooldown = 6.0;
    this._fightFlags = {
      tobyGrabbedThroughShield: false,
      tobyGuardBroken: false,
      tobyCounterBaited: false,
      kyleNoHitBroken: false,
      kyleHelmetPopped: false,
      quinnTetherBroken: false,
      marenHitP2: false,
    };

    if (typeof payload.totalWaves === 'number' && typeof payload.waveIndex === 'number') {
      this.aliveWatchers = Math.max(1, payload.totalWaves - payload.waveIndex);
    }

    const tpl = empKey ? EMPLOYEE_POLL_TEMPLATES[empKey] : null;
    if (tpl) {
      this._openPoll(tpl, empKey);
    }
  }

  onWaveCleared(payload = {}) {
    const empKey = normalizeEmpKey(payload?.employee?.id || payload?.employeeId || this.currentEmpKey);
    this.aliveWatchers = Math.max(0, this.aliveWatchers - 1);

    // Maren Phase-2 Victory bounty
    if (empKey === 'emp-10' && (this.phase === 2 || this._fightFlags.marenHitP2)) {
      this._settlePoll('jett', true, 'Jett Mercer retains the corner office over Employee #001!');
      this.completeBounty('emp-10');
    }
    if (empKey === 'emp-06' && this.phase === 1 && this.activePoll && !this.activePoll.settled) {
      this._settlePoll('p1', true, 'Chair held strong — Elena defeated in Phase 1!');
    }
    if (empKey === 'emp-12') {
      this.completeBounty('emp-12');
    }

    // Auto-settle any lingering active poll cleanly
    if (this.activePoll && !this.activePoll.settled) {
      const topIdx = this._leadingOptionIndex(this.activePoll);
      this._settlePoll(this.activePoll.options[topIdx].id, false, 'Meeting poll closed.');
    }
  }

  onPhase2Triggered() {
    this.phase = 2;
    if (this.currentEmpKey === 'emp-10') this._fightFlags.marenHitP2 = true;
    if (this.currentEmpKey === 'emp-06' && this.activePoll && this.activePoll.kind === 'emp_06_phase2') {
      this._settlePoll('p2', false, 'Elena pushed Mercer into Phase 2 Overclocked Singularity!');
    }
    if (!this.phase2PollShown) {
      this.phase2PollShown = true;
      this._openPoll(
        {
          author: 'Priya (DevOps)',
          question: 'EMERGENCY POLL: Is a 135kW six-winged CEO covered by facilities insurance?',
          options: [
            { id: 'no', label: 'Absolutely not', baseWeight: 0.96 },
            { id: 'legal', label: 'Ask Legal (they left)', baseWeight: 0.04 },
          ],
          kind: 'phase2_insurance',
          upsetOptionId: 'legal',
        },
        this.currentEmpKey
      );
    }
  }

  onBossGrab(payload = {}) {
    const empKey = normalizeEmpKey(payload?.employee?.id || payload?.employeeId || this.currentEmpKey);
    if (empKey === 'emp-05') {
      this._fightFlags.tobyGrabbedThroughShield = true;
      if (this.activePoll && this.activePoll.kind === 'emp_05_toby_crack' && !this.activePoll.settled) {
        this._settlePoll('grab', false, 'Pink-Slip Grab tore right through Toby’s Q4 Roadmap!');
      }
      this.completeBounty('emp-05');
    }
  }

  onEmpExhausted(payload = {}) {
    const empKey = normalizeEmpKey(payload?.employeeId || this.currentEmpKey);
    if (empKey === 'emp-01' && this.fightElapsed <= 15.0) {
      if (this.activePoll && this.activePoll.kind === 'emp_01_exhaust' && !this.activePoll.settled) {
        this._settlePoll('yes', false, `Devon emptied his stamina bar in ${this.fightElapsed.toFixed(1)}s!`);
      }
    }
  }

  onEmpBlock(payload = {}) {
    const empKey = normalizeEmpKey(payload?.employeeId || this.currentEmpKey);
    if (empKey === 'emp-05' && payload?.guardBroken) {
      this._fightFlags.tobyGuardBroken = true;
      if (this.activePoll && this.activePoll.kind === 'emp_05_toby_crack' && !this.activePoll.settled) {
        this._settlePoll('break', false, 'ALL 6 STICKY NOTES SHATTERED! Q4 Roadmap collapsed!');
      }
      this.completeBounty('emp-05');
    }
  }

  onEmpHealInterrupted(payload = {}) {
    const empKey = normalizeEmpKey(payload?.employeeId || this.currentEmpKey);
    if (empKey === 'emp-04') {
      if (this.activePoll && this.activePoll.kind === 'emp_04_heal' && !this.activePoll.settled) {
        this._settlePoll('sniped', true, 'Priya’s 99.99% Uptime Thermos got sniped mid-sip!');
      }
      this.completeBounty('emp-04');
    }
  }

  onEmpHealComplete(payload = {}) {
    const empKey = normalizeEmpKey(payload?.employeeId || this.currentEmpKey);
    if (empKey === 'emp-04' && this.activePoll && this.activePoll.kind === 'emp_04_heal' && !this.activePoll.settled) {
      this._settlePoll('healed', false, 'Priya got the thermos off — uptime restored.');
    }
  }

  onEmpHit(payload = {}) {
    const empKey = normalizeEmpKey(payload?.employeeId || this.currentEmpKey);
    const outcome = payload?.outcome || '';
    const isRollCatch = Boolean(payload?.isRollCatch || outcome === 'ROLL_CATCH');
    const isExhausted = outcome === 'EXHAUSTED_PUNISH';

    if (empKey === 'emp-01' && (isExhausted || isRollCatch)) {
      this.completeBounty('emp-01');
    }
    if (empKey === 'emp-02' && (isRollCatch || payload?.isCounter)) {
      if (this.activePoll && this.activePoll.kind === 'emp_02_greed' && !this.activePoll.settled) {
        this._settlePoll('greedy', false, 'Chloe greeded one Bezier thrust too many!');
      }
      this.completeBounty('emp-02');
    }
    if (empKey === 'emp-03' && (isRollCatch || payload?.isCounter)) {
      if (this.activePoll && this.activePoll.kind === 'emp_03_lunge' && !this.activePoll.settled) {
        this._settlePoll('lunge', false, 'Marcus’s Viral Lunge got shut down dead in its tracks!');
      }
      this.completeBounty('emp-03');
    }
    if (empKey === 'emp-05' && outcome === 'GRABBED') {
      this.onBossGrab({ employeeId: 'emp-05' });
    }
    if (empKey === 'emp-13' && !this._fightFlags.kyleNoHitBroken && (payload?.damage || 0) > 0) {
      this._fightFlags.kyleNoHitBroken = true;
      if (this.activePoll && this.activePoll.kind === 'emp_13_kyle' && !this.activePoll.settled) {
        this._settlePoll('dead', true, 'KYLE’S NO-HIT WORLD RECORD PACE IS BROKEN! (+1.4s LOSS!)');
      }
    }
  }

  onEmpDead(payload = {}) {
    const empKey = normalizeEmpKey(payload?.employeeId || this.currentEmpKey);
    if (empKey === 'emp-10' && this.phase === 2) {
      this.completeBounty('emp-10');
    }
  }

  onBossFeint() {
    if (this.activePoll && this.activePoll.kind === 'spam_odds' && !this.activePoll.settled) {
      this._settlePoll('switch', true, 'ODDS BUSTED — Boss feint-canceled right in front of the bettors!');
    }
  }

  onWorklinkAdapt(payload = {}) {
    if (payload?.reason === 'spam' && this.spamPollCooldown <= 0) {
      const atkName = payload.attackName || payload.attackId || 'that move';
      this.spamPollCooldown = 18.0;
      this._openPoll(
        {
          author: payload.speakerName || 'Sora (ML)',
          question: `LIVE ODDS: Will Jett spam ${atkName} AGAIN?`,
          options: [
            { id: 'spam', label: `Yes — ${atkName} x4`, baseWeight: 0.82 },
            { id: 'switch', label: 'No — Feint / Unseen Mixup!', baseWeight: 0.18 },
          ],
          kind: 'spam_odds',
          watchedAttackId: payload.attackId || null,
          upsetOptionId: 'switch',
        },
        this.currentEmpKey
      );
    }
  }

  onWorklinkObserve(payload = {}) {
    if (!this.activePoll || this.activePoll.settled || this.activePoll.kind !== 'spam_odds') return;
    if (payload?.attackId && this.activePoll.watchedAttackId) {
      if (payload.attackId === this.activePoll.watchedAttackId) {
        this._settlePoll('spam', false, `Called it — ${payload.attackName || payload.attackId} AGAIN.`);
      } else if (payload.isOOD) {
        this._settlePoll('switch', true, `INSIDER TRADING! Unseen ${payload.attackName || payload.attackId} busted the poll!`);
      }
    }
  }

  onWorklinkFeinted(payload = {}) {
    const empKey = normalizeEmpKey(payload?.victimId || this.currentEmpKey);
    if (empKey === 'emp-05') {
      this._fightFlags.tobyCounterBaited = true;
      if (this.activePoll && this.activePoll.kind === 'emp_05_toby_crack' && !this.activePoll.settled) {
        this._settlePoll('counter', true, 'BAITED “Per My Last Email” — Toby walked straight into the follow-up!');
      }
      this.completeBounty('emp-05');
    }
    if (empKey === 'emp-06') this.completeBounty('emp-06');
    if (empKey === 'emp-08') this.completeBounty('emp-08');
    if (empKey === 'emp-09' && payload?.reason === 'bluff_called') this.completeBounty('emp-09');
    if (this.activePoll && this.activePoll.kind === 'spam_odds' && !this.activePoll.settled) {
      this._settlePoll('switch', true, 'TIMING FEINT! Watching employees lost their lunch money!');
    }
  }

  onEmployeeStateEvent(payload = {}) {
    const empKey = normalizeEmpKey(payload?.employeeId || this.currentEmpKey);
    const sub = payload?.subtype || '';
    if (empKey === 'emp-04' && sub === 'pager_stun') this.completeBounty('emp-04');
    if (empKey === 'emp-05' && sub === 'guard_broken') this.onEmpBlock({ employeeId: 'emp-05', guardBroken: true });
    if (empKey === 'emp-07' && sub === 'parry_whiff') {
      this._settlePoll('timeout', true, 'Darius whiffed his parry — amber AUTH TIMEOUT!');
      this.completeBounty('emp-07');
    }
    if (empKey === 'emp-08' && sub === 'ood_glitch') this.completeBounty('emp-08');
    if (empKey === 'emp-12' && (sub === 'panel_short_circuit' || sub === 'short_circuit')) {
      this._settlePoll('wrecked', true, '480V Breaker Panel shorted out!');
      this.completeBounty('emp-12');
    }
  }

  /**
   * 60Hz pure-sim update: swings live poll votes organically based on combat telemetry!
   */
  step(dt, boss = null, employee = null) {
    const safeDt = Math.min(0.1, Math.max(0, Number(dt || 0)));
    this.fightElapsed += safeDt;
    if (this.spamPollCooldown > 0) this.spamPollCooldown = Math.max(0, this.spamPollCooldown - safeDt);

    // Decay recent UI toasts
    for (let i = this.recentToasts.length - 1; i >= 0; i--) {
      this.recentToasts[i].ttl -= safeDt;
      if (this.recentToasts[i].ttl <= 0) this.recentToasts.splice(i, 1);
    }

    if (!this.activePoll) return;
    this.activePoll.elapsed += safeDt;

    if (this.activePoll.settled) {
      this.activePoll.settledElapsed += safeDt;
      return;
    }

    // Dynamically swing live poll percentages based on actual fight state!
    const empHpRatio = employee && employee.maxHp > 0 ? clamp(employee.hp / employee.maxHp, 0, 1) : 1;
    const empStamRatio = employee && employee.maxStamina > 0 ? clamp(employee.stamina / employee.maxStamina, 0, 1) : 1;
    const bossHpRatio = boss && boss.maxHp > 0 ? clamp(boss.hp / boss.maxHp, 0, 1) : 1;

    let shift0 = 0;
    if (this.activePoll.kind === 'emp_01_exhaust') {
      shift0 = (1 - empStamRatio) * 0.22 - (this.fightElapsed > 12 ? 0.25 : 0);
    } else if (this.activePoll.kind === 'emp_06_phase2') {
      shift0 = (1 - bossHpRatio) * 0.40 - (1 - empHpRatio) * 0.25;
    } else if (this.activePoll.kind === 'emp_10_final') {
      shift0 = (empHpRatio - bossHpRatio) * 0.35;
    } else if (this.activePoll.kind === 'emp_13_kyle') {
      shift0 = (empHpRatio >= 0.99 ? 0.10 : -0.35);
    } else if (this.activePoll.kind === 'emp_05_toby_crack' && employee?.custom) {
      // Shift vote weights toward "Shatter sticky notes" as Toby sheds sticky notes!
      const notes = Number(employee.custom.stickyNotes ?? 6);
      const shedRatio = clamp((6 - notes) / 6, 0, 1);
      this._recomputeVotes(this.activePoll, [0, shedRatio * 0.38, employee.custom.guardCounterWindow > 0 ? 0.25 : 0]);
      return;
    }

    this._recomputeVotes(this.activePoll, [shift0, -shift0]);
  }

  _openPoll(tpl, empKey) {
    const voters = Math.max(2, this.aliveWatchers + 2);
    const poll = {
      id: `poll_${++this.pollCounter}_${tpl.kind}`,
      kind: tpl.kind,
      empKey: empKey || null,
      author: tpl.author,
      question: tpl.question,
      watchedAttackId: tpl.watchedAttackId || null,
      upsetOptionId: tpl.upsetOptionId || null,
      voters,
      elapsed: 0,
      settled: false,
      settledElapsed: 0,
      winnerId: null,
      isUpset: false,
      summaryText: '',
      options: tpl.options.map((o) => ({
        id: o.id,
        label: o.label,
        baseWeight: o.baseWeight,
        pct: Math.round(o.baseWeight * 100),
        votes: Math.max(0, Math.round(o.baseWeight * voters)),
      })),
    };
    this.activePoll = poll;
    this._emit('worklink:poll:open', { poll: this._clonePoll(poll) });
  }

  _recomputeVotes(poll, deltas = []) {
    const raw = poll.options.map((opt, idx) => Math.max(0.03, opt.baseWeight + (deltas[idx] || 0)));
    const sum = raw.reduce((a, b) => a + b, 0) || 1;
    let pctRem = 100;
    for (let i = 0; i < poll.options.length; i++) {
      const p = i === poll.options.length - 1 ? Math.max(1, pctRem) : Math.max(1, Math.round((raw[i] / sum) * 100));
      pctRem -= p;
      poll.options[i].pct = p;
      poll.options[i].votes = Math.max(0, Math.round((p / 100) * poll.voters));
    }
  }

  _leadingOptionIndex(poll) {
    let best = 0;
    for (let i = 1; i < poll.options.length; i++) {
      if (poll.options[i].pct > poll.options[best].pct) best = i;
    }
    return best;
  }

  _settlePoll(winnerId, isUpset, summaryText) {
    const poll = this.activePoll;
    if (!poll || poll.settled) return;
    poll.settled = true;
    poll.settledElapsed = 0;
    poll.winnerId = winnerId;
    poll.isUpset = Boolean(isUpset || (poll.upsetOptionId && winnerId === poll.upsetOptionId));
    poll.summaryText = summaryText || 'Poll settled.';

    // Snap winner visually prominent
    const winnerIndex = Math.max(0, poll.options.findIndex((o) => o.id === winnerId));
    const overclockBonus = poll.isUpset ? 20 : 8;
    this.overclockBonusQueued += overclockBonus;

    this.save.pollsSettled += 1;
    if (poll.isUpset) this.save.pollsUpsets += 1;
    this._checkMetaAchievements();
    this._persistSave();

    this.settledPolls.push(this._clonePoll(poll));
    if (this.settledPolls.length > 16) this.settledPolls.shift();

    this._emit('worklink:poll:settled', {
      poll: this._clonePoll(poll),
      winnerIndex,
      isUpset: poll.isUpset,
      overclockBonus,
    });
    this._emit(EVENTS.WORKLINK_CHAT_MSG, {
      speakerId: 'worklink_poll',
      speakerName: poll.isUpset ? 'WORKLINK POLL · UPSET' : 'WORKLINK POLL',
      role: poll.author,
      text: summaryText,
      tag: poll.isUpset ? 'upset' : 'poll',
    });
  }

  /** Complete an employee's persistent T5T Offboarding Stunt (idempotent). */
  completeBounty(empKeyRaw) {
    const empKey = normalizeEmpKey(empKeyRaw);
    const bounty = empKey ? BOUNTY_BY_EMP[empKey] : null;
    if (!bounty) return false;
    if (this.runBountiesCompleted.has(bounty.id)) return false;

    this.runBountiesCompleted.add(bounty.id);
    const firstTimeEver = !this.save.unlockedBounties.includes(bounty.id);
    if (firstTimeEver) {
      this.save.unlockedBounties.push(bounty.id);
    }

    const overclockBonus = 15;
    this.overclockBonusQueued += overclockBonus;
    this.recentToasts.push({
      id: bounty.id,
      title: `T5T STUNT: ${bounty.title}`,
      subtitle: `${bounty.empName} · ${bounty.rewardText}`,
      firstTimeEver,
      ttl: 4.5,
    });

    this._checkMetaAchievements();
    this._persistSave();

    this._emit('worklink:t5t_complete', {
      bounty,
      firstTimeEver,
      totalUnlocked: this.save.unlockedBounties.length,
      totalCount: T5T_OFFBOARDING_BOUNTIES.length,
      overclockBonus,
    });
    this._emit(EVENTS.WORKLINK_CHAT_MSG, {
      speakerId: 't5t_bot',
      speakerName: 'T5T REVIEW',
      role: 'Flat-Org Bot',
      text: `${bounty.title}: ${bounty.chatLine}`,
      tag: 't5t',
    });
    return true;
  }

  _checkMetaAchievements() {
    const grant = (id, title, desc) => {
      if (this.save.achievements.includes(id)) return;
      this.save.achievements.push(id);
      this._emit(EVENTS.ACHIEVEMENT_UNLOCKED, { id, title, desc });
    };
    if (this.save.unlockedBounties.length >= 1) {
      grant('t5t_first_stunt', 'Sent Your T5T', 'Complete your first Employee Offboarding Stunt.');
    }
    if (this.save.unlockedBounties.length >= 5) {
      grant('t5t_mid_mastery', '60 Direct Reports', 'Complete 5 unique Employee Offboarding Stunts.');
    }
    if (this.save.unlockedBounties.length >= T5T_OFFBOARDING_BOUNTIES.length) {
      grant('t5t_all_13', 'Flat-Org Perfectionist', 'Complete all 13 Employee Offboarding Stunts across the company.');
    }
    if (this.save.pollsUpsets >= 3) {
      grant('poll_insider_trading', 'Insider Trading', 'Bust 3 live WorkLink Meeting Polls with feints or unseen moves.');
    }
  }

  /** Consume any queued Overclock bonus (for boss-controller / main.js integration). */
  consumeOverclockBonus() {
    const amt = this.overclockBonusQueued;
    this.overclockBonusQueued = 0;
    return amt;
  }

  _clonePoll(p) {
    return {
      ...p,
      options: p.options.map((o) => ({ ...o })),
    };
  }

  _emit(type, payload) {
    if (this._bus && typeof this._bus.emit === 'function') {
      this._bus.emit(type, payload);
    }
  }

  getSnapshot() {
    return {
      activePoll: this.activePoll ? this._clonePoll(this.activePoll) : null,
      currentEmpKey: this.currentEmpKey,
      currentBounty: this.currentEmpKey ? BOUNTY_BY_EMP[this.currentEmpKey] || null : null,
      currentBountyDone: Boolean(
        this.currentEmpKey &&
          BOUNTY_BY_EMP[this.currentEmpKey] &&
          this.runBountiesCompleted.has(BOUNTY_BY_EMP[this.currentEmpKey].id)
      ),
      unlockedBounties: [...this.save.unlockedBounties],
      totalBounties: T5T_OFFBOARDING_BOUNTIES.length,
      bounties: T5T_OFFBOARDING_BOUNTIES.map((b) => ({
        ...b,
        unlocked: this.save.unlockedBounties.includes(b.id),
        completedThisRun: this.runBountiesCompleted.has(b.id),
      })),
      pollsUpsets: this.save.pollsUpsets,
      pollsSettled: this.save.pollsSettled,
      recentToasts: this.recentToasts.map((t) => ({ ...t })),
    };
  }

  destroy() {
    this.detachEventBus();
  }
}

export function createWorkLinkPollsEngine(opts = {}) {
  return new WorkLinkPollsEngine(opts);
}

export default WorkLinkPollsEngine;
