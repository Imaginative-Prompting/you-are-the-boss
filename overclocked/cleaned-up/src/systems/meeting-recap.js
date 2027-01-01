/**
 * WorkLink Live Meeting Recap, AI Action Items & Secret-Discovery Telemetry Engine
 * --------------------------------------------------------------------------------
 * Owner: Session 59 (@employees / bonus AAA system)
 *
 * Pure headless Native ES Module (.js) — ZERO Three.js, ZERO DOM, ZERO browser globals.
 * Silently listens to the combat EventBus and WorkLinkLearning throughout a run to build:
 *   1. Timestamped satirical corporate "Meeting Transcript" summarizing the player's
 *      actual choices, roll-catches, OOD distribution shifts, heal-intercepts, Phase 2
 *      hardware escalations, arena Easter eggs, and offboardings.
 *   2. Diegetic "Unresolved Action Items" checklist — tracks live progress and offers
 *      spoiler-free in-universe corporate clues for Secrets A/B/C (Quinn, Hank, Kyle),
 *      Sora's OOD shift, Fake-Heal bluffs, Jacket Vault swap, and Kitchen CGI reveal!
 *   3. "Call Intel" tactical debrief — surfaces WorkLinkLearning exposure bars per Boss
 *      attack + tailored coaching takeaway explaining WHY the call adapted & how to beat it.
 *   4. Markdown transcript exporter (`exportMarkdown()`).
 *
 * Safe satire only — ZERO real trademarks or personal/untrue jokes.
 */

import { EVENTS } from '../contracts/events.js';

const MAX_TRANSCRIPT_ENTRIES = 120;

const SPEAKER_PALETTE = Object.freeze({
  boss: { name: 'Jett Mercer', initials: 'JM', color: '#10b981', role: 'Founder & CEO' },
  system: { name: 'WorkLink Notes', initials: 'WL', color: '#5b5fc7', role: 'Automated Recap' },
  legal: { name: 'Internal Audit', initials: 'IA', color: '#ef4444', role: 'Compliance' },
  ops: { name: 'Building Ops', initials: 'BO', color: '#eab308', role: 'Facilities' },
  emp_01: { name: 'Devon Park', initials: 'DP', color: '#22c55e', role: 'Summer Intern' },
  emp_02: { name: 'Chloe Bennett', initials: 'CB', color: '#06b6d4', role: 'UX Designer' },
  emp_03: { name: 'Marcus Vance', initials: 'MV', color: '#f59e0b', role: 'Growth Hacker' },
  emp_04: { name: 'Priya Nair', initials: 'PN', color: '#14b8a6', role: 'DevOps Engineer' },
  emp_05: { name: 'Toby Brooks', initials: 'TB', color: '#3b82f6', role: 'Product Manager' },
  emp_06: { name: 'Elena Novak', initials: 'EN', color: '#ec4899', role: 'Sr. Graphics Eng' },
  emp_07: { name: 'Darius Grant', initials: 'DG', color: '#f43f5e', role: 'Staff Security' },
  emp_08: { name: 'Sora Takahashi', initials: 'ST', color: '#a855f7', role: 'Principal ML' },
  emp_09: { name: 'Gideon Shaw', initials: 'GS', color: '#d97706', role: 'Distinguished Architect' },
  emp_10: { name: 'Maren Lindqvist', initials: 'ML', color: '#e2e8f0', role: 'Co-Founder #001' },
  emp_11: { name: 'Quinn Hale', initials: 'QH', color: '#dc2626', role: 'Compliance Auditor' },
  emp_12: { name: 'Hank Kowalski', initials: 'HK', color: '#ca8a04', role: 'Building Ops' },
  emp_13: { name: 'Kyle Briggs', initials: 'KB', color: '#10b981', role: 'Night-Shift QA' },
});

function normalizeSpeakerKey(raw) {
  if (!raw) return 'system';
  const s = String(raw).toLowerCase().replace(/-/g, '_');
  if (s === 'boss' || s === 'jett' || s === 'mercer') return 'boss';
  if (s === 'system' || s === 'worklink') return 'system';
  if (s.includes('01') || s.includes('devon')) return 'emp_01';
  if (s.includes('02') || s.includes('chloe')) return 'emp_02';
  if (s.includes('03') || s.includes('marcus')) return 'emp_03';
  if (s.includes('04') || s.includes('priya')) return 'emp_04';
  if (s.includes('05') || s.includes('toby')) return 'emp_05';
  if (s.includes('06') || s.includes('elena')) return 'emp_06';
  if (s.includes('07') || s.includes('darius')) return 'emp_07';
  if (s.includes('08') || s.includes('sora')) return 'emp_08';
  if (s.includes('09') || s.includes('gideon')) return 'emp_09';
  if (s.includes('10') || s.includes('maren')) return 'emp_10';
  if (s.includes('11') || s.includes('auditor') || s.includes('quinn')) return 'emp_11';
  if (s.includes('12') || s.includes('hank')) return 'emp_12';
  if (s.includes('13') || s.includes('kyle')) return 'emp_13';
  return 'system';
}

function formatMeetingClock(simSec) {
  const safe = Math.max(0, Math.floor(Number(simSec) || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function humanizeAttackName(attackId, explicitName) {
  if (explicitName && String(explicitName).trim()) return String(explicitName).trim();
  if (!attackId) return 'Executive Swing';
  return String(attackId)
    .replace(/^attack[-_]\d+[-_]/i, '')
    .replace(/^p[12][-_]\d+[-_]/i, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export class MeetingRecapEngine {
  /**
   * @param {Object} [opts]
   * @param {import('../contracts/events.js').EventBus | null} [opts.bus]
   * @param {any} [opts.worklinkLearning]
   * @param {any} [opts.progression]
   * @param {() => any} [opts.getSnapshot]
   */
  constructor(opts = {}) {
    this.bus = opts.bus || null;
    this.worklinkLearning = opts.worklinkLearning || null;
    this.progression = opts.progression || null;
    this.getSnapshot = typeof opts.getSnapshot === 'function' ? opts.getSnapshot : () => null;

    this._unsubs = [];
    this._listeners = new Set();
    this._nextEntryId = 1;
    this.resetRun({ runNumber: 1, practice: false });

    if (this.bus) {
      this.attachBus(this.bus);
    }
  }

  resetRun(meta = {}) {
    this.runNumber = Math.max(1, Number(meta.runNumber ?? 1));
    this.practice = Boolean(meta.practice);
    this.runOutcome = null; // null | 'victory' | 'defeat'
    this.defeatedByName = null;
    this.simTime = 0;

    /** @type {Array<object>} */
    this.transcript = [];

    this.metrics = {
      employeesDefeated: 0,
      rollCatches: 0,
      healIntercepts: 0,
      exhaustedPunishes: 0,
      guardBreaks: 0,
      grabsLanded: 0,
      grabAttempts: 0,
      feintsLanded: 0,
      oodHits: 0,
      fakeHealsPunished: 0,
      tethersSnapped: 0,
      phase2Triggered: false,
      kitchenWireframeSeen: false,
      jacketVaultSwapped: false,
      qaDevkitSmashed: false,
      propsDestroyed: 0,
      propsTotal: 20,
      destructionRatio: 0,
      uniqueAttacksHit: new Set(),
      attackCounts: Object.create(null),
      attackNames: Object.create(null),
      spammedAlerts: Object.create(null),
      feintedAttacks: Object.create(null),
      secretsEncountered: new Set(),
      secretsDefeated: new Set(),
    };

    this._addEntry({
      speakerKey: 'system',
      tag: 'CALL_START',
      text: this.practice
        ? 'Practice Sandbox started. Transcription active (exempt from Q4 headcount metrics).'
        : `All-Hands Call #${this.runNumber} started. Transcription active for headcount optimization and live WorkLink policy training.`,
    });
  }

  onChange(fn) {
    if (typeof fn !== 'function') return () => {};
    this._listeners.add(fn);
    return () => this._listeners.delete(fn);
  }

  _notify() {
    if (this._listeners.size === 0) return;
    const snap = this.getRecapSnapshot();
    for (const fn of this._listeners) {
      try {
        fn(snap);
      } catch (_) {
        /* isolate UI subscriber errors */
      }
    }
  }

  _currentSimTime(payload) {
    if (payload && Number.isFinite(Number(payload.time))) {
      this.simTime = Math.max(this.simTime, Number(payload.time));
    } else if (payload && Number.isFinite(Number(payload.simTime))) {
      this.simTime = Math.max(this.simTime, Number(payload.simTime));
    } else {
      const snap = this.getSnapshot();
      if (snap && Number.isFinite(Number(snap.simTime))) {
        this.simTime = Math.max(this.simTime, Number(snap.simTime));
      }
    }
    return this.simTime;
  }

  _addEntry({ speakerKey = 'system', speakerName = null, tag = 'NOTE', text, highlight = null, time = null }) {
    if (!text) return null;
    const key = normalizeSpeakerKey(speakerKey);
    const meta = SPEAKER_PALETTE[key] || SPEAKER_PALETTE.system;
    const entry = {
      id: this._nextEntryId++,
      clock: formatMeetingClock(time ?? this.simTime),
      simTime: Number((time ?? this.simTime).toFixed(2)),
      speakerKey: key,
      speakerName: speakerName || meta.name,
      initials: meta.initials,
      color: meta.color,
      role: meta.role,
      tag,
      highlight, // null | 'emerald' | 'violet' | 'crimson' | 'amber'
      text: String(text),
    };
    this.transcript.push(entry);
    if (this.transcript.length > MAX_TRANSCRIPT_ENTRIES) {
      this.transcript.shift();
    }
    this._notify();
    return entry;
  }

  attachBus(bus) {
    this.detachBus();
    this.bus = bus;
    if (!bus || typeof bus.on !== 'function') return;

    const sub = (evName, handler) => {
      const off = bus.on(evName, (payload) => {
        try {
          this._currentSimTime(payload);
          handler(payload || {});
        } catch (_) {
          /* isolate recap listener from sim */
        }
      });
      this._unsubs.push(off);
    };

    sub(EVENTS.RUN_STARTED, (p) => {
      this.resetRun({ runNumber: p.runNumber ?? 1, practice: Boolean(p.practice) });
    });

    sub(EVENTS.WAVE_STARTED, (p) => {
      const emp = p.employee || p;
      const key = normalizeSpeakerKey(emp.id || emp.employeeId || emp.name);
      const name = emp.fullName || emp.name || SPEAKER_PALETTE[key]?.name || 'Employee';
      const title = emp.title || emp.role || SPEAKER_PALETTE[key]?.role || 'Staff';
      if (key === 'emp_11' || key === 'emp_12' || key === 'emp_13') {
        this.metrics.secretsEncountered.add(key);
      }
      this._addEntry({
        speakerKey: key,
        speakerName: name,
        tag: 'JOINED',
        highlight: key === 'emp_11' || key === 'emp_12' || key === 'emp_13' ? 'amber' : null,
        text: `${name} (${title}) stepped out of the executive elevator and unmuted.`,
      });
    });

    sub(EVENTS.BOSS_ATTACK_WINDUP, (p) => {
      const id = p.attackId || p.id;
      if (!id) return;
      const name = humanizeAttackName(id, p.attackName || p.name);
      this.metrics.attackCounts[id] = (this.metrics.attackCounts[id] || 0) + 1;
      this.metrics.attackNames[id] = name;
      if (p.slot === 'slot5_tap' || p.isGrab || String(id).includes('grab')) {
        this.metrics.grabAttempts += 1;
      }
    });

    sub(EVENTS.BOSS_GRAB_CONNECT, (p) => {
      this.metrics.grabsLanded += 1;
      const empName = p.employee?.name || 'employee';
      this._addEntry({
        speakerKey: 'legal',
        tag: 'GRAB',
        highlight: 'amber',
        text: `Physical command grab logged against ${empName} (${this.metrics.grabsLanded} this call). Legal has been CC'd.`,
      });
    });

    sub(EVENTS.EMP_HIT, (p) => {
      const atkId = p.attackId || 'boss_attack';
      const atkName = humanizeAttackName(atkId, p.attackName);
      this.metrics.uniqueAttacksHit.add(atkId);
      if (!this.metrics.attackNames[atkId]) this.metrics.attackNames[atkId] = atkName;

      const outcome = String(p.outcome || p.reason || '').toUpperCase();
      if (p.isRollCatch || outcome === 'ROLL_CATCH') {
        this.metrics.rollCatches += 1;
      }
      if (p.isHealIntercept || outcome === 'HEAL_INTERCEPT') {
        this.metrics.healIntercepts += 1;
        this._addEntry({
          speakerKey: 'boss',
          tag: 'HEAL_SNIPE',
          highlight: 'emerald',
          text: `Interrupted espresso break with ${atkName}. Zero unauthorized caffeine breaks during restructuring.`,
        });
      }
      if (outcome === 'GUARD_BREAK') {
        this.metrics.guardBreaks += 1;
      }
      if (outcome === 'EXHAUSTED_PUNISH') {
        this.metrics.exhaustedPunishes += 1;
      }
    });

    sub(EVENTS.EMP_HEAL_INTERRUPTED, (p) => {
      if (p.alreadyCounted) return;
      this.metrics.healIntercepts += 1;
    });

    sub(EVENTS.EMP_EXHAUSTED, (p) => {
      const key = normalizeSpeakerKey(p.employeeId || p.name);
      const name = SPEAKER_PALETTE[key]?.name || p.employeeId || 'Employee';
      this._addEntry({
        speakerKey: key,
        tag: 'EXHAUSTED',
        text: `${name} hit zero stamina and paused to catch their breath—prime executive opening.`,
      });
    });

    sub(EVENTS.EMP_DEAD, (p) => {
      const key = normalizeSpeakerKey(p.employeeId || p.id || p.name);
      const name = SPEAKER_PALETTE[key]?.name || p.employeeName || p.employeeId || 'Employee';
      const atkName = humanizeAttackName(p.killerAttackId, p.killerAttackName);
      this.metrics.employeesDefeated += 1;
      if (key === 'emp_11' || key === 'emp_12' || key === 'emp_13') {
        this.metrics.secretsDefeated.add(key);
      }
      this._addEntry({
        speakerKey: 'system',
        tag: 'OFFBOARDED',
        highlight: 'emerald',
        text: `${name} disconnected via ${atkName}. Video tile went dark; $VRDT ticked upward.`,
      });
    });

    sub(EVENTS.BOSS_PHASE_SHIFT_TRIGGERED, (p) => {
      if (this.metrics.phase2Triggered) return;
      this.metrics.phase2Triggered = true;
      const reason = p.forcedByEmployeeId
        ? `Forced into emergency ascension by ${SPEAKER_PALETTE[normalizeSpeakerKey(p.forcedByEmployeeId)]?.name || p.forcedByEmployeeId}.`
        : 'Executive chair shattered at 50% HP.';
      this._addEntry({
        speakerKey: 'boss',
        tag: 'PHASE_2',
        highlight: 'emerald',
        text: `${reason} CEO deployed uncertified 135 kW 6-wing liquid-cooled Silicon Seraph rig.`,
      });
    });

    // Live WorkLink Learning & Counter-Conditioning Events!
    sub('worklink:adapt', (p) => {
      const atkId = p.attackId || 'pattern';
      const atkName = humanizeAttackName(atkId, p.attackName);
      this.metrics.spammedAlerts[atkId] = (this.metrics.spammedAlerts[atkId] || 0) + 1;
      this._addEntry({
        speakerKey: p.speakerId || p.speakerName || 'emp_08',
        speakerName: p.speakerName || undefined,
        tag: 'WORKLINK_LEARN',
        highlight: 'violet',
        text: p.text || `Call participants flagged repeated ${atkName}—dodge readiness increased.`,
      });
    });

    sub('worklink:feinted', (p) => {
      this.metrics.feintsLanded += 1;
      const atkId = p.attackId || 'feint';
      this.metrics.feintedAttacks[atkId] = (this.metrics.feintedAttacks[atkId] || 0) + 1;
      this._addEntry({
        speakerKey: p.victimId || p.victimName || 'emp_08',
        speakerName: p.victimName || undefined,
        tag: 'FEINTED',
        highlight: 'crimson',
        text: p.text || `Timing model poisoned! Off-schedule release caught ${p.victimName || 'participant'} mid-commit.`,
      });
    });

    sub('combat:ood_hit', (p) => {
      this.metrics.oodHits += 1;
      const atkName = humanizeAttackName(p.attackId, p.attackName);
      this._addEntry({
        speakerKey: p.employeeId || 'emp_08',
        tag: 'OOD_SHIFT',
        highlight: 'crimson',
        text: `Out-of-Distribution Shift! Unseen ${atkName} spiked model validation loss to NaN.`,
      });
    });

    sub('combat:fake_heal_punished', (p) => {
      this.metrics.fakeHealsPunished += 1;
      this._addEntry({
        speakerKey: p.employeeId || 'emp_09',
        tag: 'BLUFF_CALLED',
        highlight: 'emerald',
        text: 'Fake-heal bait read and punished cleanly. Executive intuition validated.',
      });
    });

    sub('emp:tether_break', () => {
      this.metrics.tethersSnapped += 1;
      this._addEntry({
        speakerKey: 'legal',
        tag: 'UNCHAINED',
        highlight: 'amber',
        text: 'Red-Tape compliance tether physically snapped during executive spin. Adding to Exhibit D.',
      });
    });

    sub(EVENTS.PROP_DESTROYED, (p) => {
      this.metrics.propsDestroyed += 1;
      if (Number.isFinite(Number(p.destructionRatio))) {
        this.metrics.destructionRatio = Math.max(this.metrics.destructionRatio, Number(p.destructionRatio));
      } else {
        this.metrics.destructionRatio = Math.min(1, this.metrics.propsDestroyed / Math.max(1, this.metrics.propsTotal));
      }
    });

    sub('arena:easter_egg_triggered', (p) => {
      const id = String(p.id || p.kind || '');
      if (id === 'kitchen_oven_detonate') {
        this.metrics.kitchenWireframeSeen = true;
        this._addEntry({
          speakerKey: 'system',
          tag: 'DIGITAL_TWIN',
          highlight: 'emerald',
          text: 'Keynote Kitchen Island flickered into emerald wireframe triangles [PRISMVERSE DIGITAL TWIN — NOT REAL] before exploding.',
        });
      } else if (id === 'jacket_vault_swap') {
        this.metrics.jacketVaultSwapped = true;
        this._addEntry({
          speakerKey: 'boss',
          tag: 'WARDROBE',
          highlight: 'amber',
          text: 'Jacket Vault breached; CEO swapped damaged black leather jacket for an identical black leather jacket.',
        });
      } else if (id === 'qa_devkit') {
        this.metrics.qaDevkitSmashed = true;
        this._addEntry({
          speakerKey: 'emp_13',
          tag: 'VRDT_0001',
          highlight: 'amber',
          text: 'Hidden QA Dev-Kit Console smashed! Ticket VRDT-0001 reopened — Kyle (QA) unmuted with a split timer.',
        });
      }
    });

    sub(EVENTS.RUN_ENDED, (p) => {
      this.runOutcome = p.victory ? 'victory' : 'defeat';
      const killerKey = normalizeSpeakerKey(p.defeatedBy);
      this.defeatedByName = p.defeatedBy ? (SPEAKER_PALETTE[killerKey]?.name || String(p.defeatedBy)) : null;
      this._addEntry({
        speakerKey: p.victory ? 'system' : killerKey,
        tag: p.victory ? 'MEETING_EMPTY' : 'TAKEOVER',
        highlight: p.victory ? 'emerald' : 'crimson',
        text: p.victory
          ? "Call status: \"You're the only one here.\" All remaining attendees disconnected."
          : `${this.defeatedByName || 'Challenger'} claimed the executive chair and scheduled a mandatory re-org.`,
      });
    });
  }

  detachBus() {
    for (const off of this._unsubs) {
      try {
        off();
      } catch (_) {
        /* ignore */
      }
    }
    this._unsubs = [];
  }

  /**
   * Build dynamic, spoiler-respecting Corporate Action Items pointing players
   * toward hidden Secrets, Easter eggs, and Run 2–10 surprises!
   */
  getActionItems() {
    const save = this.progression?.getSave?.() || null;
    const unlockedSecrets = save?.unlockedSecrets || {};
    const defeatedSecrets = save?.defeatedSecrets || {};
    const achievements = save?.achievements || {};
    const runNum = Math.max(this.runNumber, Number(save?.runCount ?? 1));

    const grabCount = this.metrics.grabsLanded;
    const wreckPct = Math.round(
      Math.max(this.metrics.destructionRatio, Number(save?.careerStats?.highestWreckRatio ?? 0)) * 100
    );

    const quinnDone = Boolean(defeatedSecrets['emp-11-auditor'] || this.metrics.secretsDefeated.has('emp_11'));
    const hankDone = Boolean(defeatedSecrets['emp-12-hank'] || this.metrics.secretsDefeated.has('emp_12'));
    const kyleDone = Boolean(defeatedSecrets['emp-13-kyle'] || this.metrics.secretsDefeated.has('emp_13'));
    const oodDone = Boolean(achievements.ood_distribution_shift || this.metrics.oodHits > 0);
    const kitchenDone = Boolean(achievements.oven_fresh || this.metrics.kitchenWireframeSeen);
    const jacketDone = Boolean(achievements.wardrobe_malfunction || this.metrics.jacketVaultSwapped);
    const fakeHealDone = Boolean(achievements.fake_heal_bluff_called || this.metrics.fakeHealsPunished > 0);
    const uniqueHits = this.metrics.uniqueAttacksHit.size;

    return [
      {
        id: 'LEGAL-401',
        owner: 'Internal Audit',
        done: quinnDone,
        status: quinnDone ? 'CLOSED' : unlockedSecrets['emp-11-auditor'] ? 'IN REVIEW' : 'OPEN',
        title: quinnDone ? 'Compliance Auditor Offboarded' : 'Unapproved Physical Offboarding Threshold',
        detail: quinnDone
          ? 'Quinn Hale dismissed. Red-tape tether logged as minor scuff.'
          : `Grabs landed this call: ${grabCount}/3. Exceeding 3 physical grabs (or reaching Run 3) triggers an unscheduled Compliance Audit.`,
      },
      {
        id: 'OPS-108',
        owner: 'Building Ops',
        done: hankDone,
        status: hankDone ? 'CLOSED' : unlockedSecrets['emp-12-hank'] ? 'DISPATCHED' : 'OPEN',
        title: hankDone ? 'Facilities Lockdown Resolved' : 'Penthouse Terrazzo & Fixture Deposit Warning',
        detail: hankDone
          ? 'Hank Kowalski reassigned off-floor. Waxed marble invoice routed to Legal.'
          : `Peak penthouse destruction: ${wreckPct}%/55%. Wrecking >=55% of the room (or reaching Run 6) brings Facilities up the service stairs.`,
      },
      {
        id: 'VRDT-0001',
        owner: 'Night-Shift QA',
        done: kyleDone,
        status: kyleDone ? "WON'T FIX" : unlockedSecrets['emp-13-kyle'] ? 'REPRODUCED' : 'BACKLOG',
        title: kyleDone ? 'Box-Head Speedrunner Dethroned' : 'Unidentified Muted Participant Watching Call',
        detail: kyleDone
          ? 'Kyle Briggs logged off. Inverted VTX-9090 retail box recycled.'
          : `Contractor tile "Kyle (QA)" has been timing runs since Run 1 (current: Run ${runNum}/10). Investigate outer-perimeter desks for a hidden QA dev-kit—or survive to Run 10.`,
      },
      {
        id: 'ML-808',
        owner: 'Sora Takahashi',
        done: oodDone,
        status: oodDone ? 'CONVERGED' : 'TRAINING',
        title: oodDone ? 'Out-of-Distribution Loss Spike Triggered' : 'Poison the Live WorkLink Dataset',
        detail: oodDone
          ? 'Sora logged LOSS: NaN on an out-of-distribution input. Weights invalidated.'
          : 'Sora ingests every move you repeat across Fights 1–7. Save an unseen move—or delay-trap her Gradient Blink exit—to trigger an OOD Loss Spike.',
      },
      {
        id: 'PRISM-202',
        owner: 'KeyPulse Stage',
        done: kitchenDone,
        status: kitchenDone ? 'RENDERED' : 'SUSPICIOUS',
        title: kitchenDone ? 'Kitchen Confirmed Real-Time CGI' : 'Audit the East Penthouse Kitchen Island',
        detail: kitchenDone
          ? 'Marble island glitched into PrismVerse wireframe triangles before thermal detonation.'
          : 'Why is there a glowing emerald GPU oven inside the executive penthouse? Smash it during combat to verify whether it is physically real.',
      },
      {
        id: 'WARDROBE-12',
        owner: 'Executive Style',
        done: jacketDone,
        status: jacketDone ? 'IDENTICAL' : 'LOCKED',
        title: jacketDone ? 'Emergency Identical Jacket Deployed' : 'Inspect the North Glass Jacket Vault',
        detail: jacketDone
          ? 'Shattered the vault and rolled into a 100% identical black leather jacket.'
          : 'Twelve identical café-racer leather jackets sit behind glass near the north desk. Shatter the case when damaged to eliminate decision fatigue.',
      },
      {
        id: 'BLUFF-900',
        owner: 'Foundry Veterans',
        done: fakeHealDone,
        status: fakeHealDone ? 'EXPOSED' : 'ACTIVE',
        title: fakeHealDone ? 'Crooked-Flask Bluff Called' : 'Watch for Steam Before Sniping Veteran Flasks',
        detail: fakeHealDone
          ? 'Held fire on a no-steam fake heal and punished the recovery.'
          : 'Gideon (#9) and Maren (#10) sometimes raise a crooked thermos with NO steam to bait reckless lasers. Hold your release until they flinch.',
      },
      {
        id: 'KEYNOTE-24',
        owner: 'Jett Mercer',
        done: uniqueHits >= 12,
        status: `${uniqueHits}/12`,
        title: 'Diversified Keynote Portfolio',
        detail: `Distinct attacks connected this run: ${uniqueHits}/12. Varying Tap, Hold-Delay, Grabs, and Phase 2 skills prevents WorkLink from solving your timing.`,
      },
    ];
  }

  /**
   * Returns per-attack WorkLink exposure intel + tailored coaching insight
   * explaining WHY employees adapted and what to try next run!
   */
  getCallIntel() {
    const wlSnap = this.worklinkLearning?.getSnapshot?.() || null;
    const tracked = [];

    if (wlSnap && Array.isArray(wlSnap.trackedMoves) && wlSnap.trackedMoves.length > 0) {
      for (const m of wlSnap.trackedMoves.slice(0, 6)) {
        const confPct = Math.round((Number(m.confidence) || 0) * 100);
        const spam = Number(m.spam) || 0;
        tracked.push({
          id: m.id,
          name: humanizeAttackName(m.id, m.name),
          uses: Number(m.seen) || 0,
          exposurePct: confPct,
          status:
            (Number(m.feinted) || 0) > 0
              ? 'BAITED'
              : spam >= 3 || confPct >= 75
                ? 'SOLVED'
                : confPct >= 40
                  ? 'TRACKING'
                  : 'FRESH',
          avgRelease: Number(m.avgRelease || 0.5).toFixed(2),
          feinted: Number(m.feinted) || 0,
        });
      }
    } else {
      // Fallback from observed Boss windup events
      const entries = Object.entries(this.metrics.attackCounts).sort((a, b) => b[1] - a[1]).slice(0, 6);
      for (const [id, uses] of entries) {
        const confPct = Math.round((1 - Math.exp(-0.46 * uses)) * 100);
        const feinted = this.metrics.feintedAttacks[id] || 0;
        tracked.push({
          id,
          name: this.metrics.attackNames[id] || humanizeAttackName(id),
          uses,
          exposurePct: confPct,
          status: feinted > 0 ? 'BAITED' : confPct >= 75 ? 'SOLVED' : confPct >= 40 ? 'TRACKING' : 'FRESH',
          avgRelease: '0.52',
          feinted,
        });
      }
    }

    // Generate concise, specific executive coaching line reacting to player's real habits!
    let coachingTip = 'Vary your hold-delays and mix grabs against blockers to keep WorkLink guessing.';
    const topMove = tracked[0];
    if (topMove && topMove.exposurePct >= 75 && this.metrics.feintsLanded === 0) {
      coachingTip = `WorkLink solved ${topMove.name} (${topMove.exposurePct}% exposure). Next run, hold its windup +0.35s longer or swap to an unseen move to punish their pre-committed roll!`;
    } else if (this.metrics.oodHits > 0 || this.metrics.feintsLanded >= 2) {
      coachingTip = `Elite counter-conditioning: ${this.metrics.feintsLanded} timing feints and ${this.metrics.oodHits} OOD shifts kept the call's loss curve unstable.`;
    } else if (this.metrics.healIntercepts === 0 && this.metrics.employeesDefeated >= 3) {
      coachingTip = 'Employees are refilling freely with Espresso Flasks. Watch for the glowing sip retreat and fire Wafer Discus or Keynote Laser before the 0.85s tick!';
    } else if (this.metrics.rollCatches >= 3) {
      coachingTip = `Strong delay discipline (${this.metrics.rollCatches} roll-catches). Keep punishing stamina exhaustion when employees drop to zero.`;
    }

    return {
      trackedMoves: tracked,
      feintsLanded: this.metrics.feintsLanded,
      oodHits: this.metrics.oodHits,
      rollCatches: this.metrics.rollCatches,
      healIntercepts: this.metrics.healIntercepts,
      guardBreaks: this.metrics.guardBreaks,
      coachingTip,
    };
  }

  getRecapSnapshot() {
    return {
      runNumber: this.runNumber,
      practice: this.practice,
      outcome: this.runOutcome,
      defeatedByName: this.defeatedByName,
      simTime: Number(this.simTime.toFixed(2)),
      clock: formatMeetingClock(this.simTime),
      transcript: this.transcript.slice(),
      actionItems: this.getActionItems(),
      callIntel: this.getCallIntel(),
      summary: {
        employeesDefeated: this.metrics.employeesDefeated,
        rollCatches: this.metrics.rollCatches,
        healIntercepts: this.metrics.healIntercepts,
        feintsLanded: this.metrics.feintsLanded,
        oodHits: this.metrics.oodHits,
        uniqueAttacksHit: this.metrics.uniqueAttacksHit.size,
        destructionPct: Math.round(this.metrics.destructionRatio * 100),
      },
    };
  }

  /**
   * Formats a crisp plain-text / Markdown copy of the WorkLink Meeting Minutes.
   */
  exportMarkdown() {
    const snap = this.getRecapSnapshot();
    const lines = [
      `# WorkLink Meeting Recap — All-Hands #${snap.runNumber}`,
      `- **Status:** ${snap.outcome === 'victory' ? "You're the only one here." : snap.outcome === 'defeat' ? `Chair Taken Over by ${snap.defeatedByName || 'Challenger'}` : 'In Progress'}`,
      `- **Duration:** ${snap.clock} | **Offboarded:** ${snap.summary.employeesDefeated} | **Roll-Catches:** ${snap.summary.rollCatches} | **Feints/OOD:** ${snap.summary.feintsLanded}/${snap.summary.oodHits}`,
      '',
      '## Transcript',
      ...snap.transcript.map((e) => `- **[${e.clock}] ${e.speakerName} (${e.tag}):** ${e.text}`),
      '',
      '## Action Items',
      ...snap.actionItems.map((a) => `- [${a.done ? 'x' : ' '}] **${a.id}** (${a.owner}): ${a.title} — ${a.detail}`),
      '',
      '## What the Call Learned',
      `> ${snap.callIntel.coachingTip}`,
    ];
    return lines.join('\n');
  }

  destroy() {
    this.detachBus();
    this._listeners.clear();
  }
}

export function createMeetingRecapEngine(opts = {}) {
  return new MeetingRecapEngine(opts);
}

export default MeetingRecapEngine;
