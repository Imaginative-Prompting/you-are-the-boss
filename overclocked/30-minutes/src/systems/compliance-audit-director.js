/**
 * src/systems/compliance-audit-director.js
 * Live HR & Regulatory Compliance Recording Director ("The Audit Ledger")
 *
 * Owner: Session 62 (@62) — Unexpected AAA Reactive System (Gabe Newell Rule)
 *
 * PURE HEADLESS ES MODULE: ZERO Three.js, ZERO DOM, ZERO window/document imports!
 * Runs identically in Node 24 headless sims and the 60Hz browser loop.
 *
 * Recognizes and reacts to player choices across EVERY run:
 *  - Tracks live HR/Regulatory Violations based on what YOU actually do:
 *    Pink-Slip Grabs, interrupting Espresso beverage breaks, wrecking the Prism Penthouse,
 *    smashing the 135kW Keynote Kitchen Oven, spamming one attack, ascending into
 *    an uncertified 6-winged Silicon Seraph (OSHA Form 300!), and snapping Quinn Hale's
 *    Red-Tape Chains ("Spoliation of Compliance Assets — UNCHAINED!").
 *  - Triggers the iconic WorkLink dark-mode "Compliance Recording has started" notification
 *    when Audit Risk hits threshold or Quinn Hale (Secret A) joins the call.
 *  - Tracks live Red-Tape Tether state & Exhibit A/B/C seals during Quinn Hale's fight
 *    so the UI can show razor-clear snap & gavel-interrupt cues.
 *  - Produces an itemized Q4 Compliance Audit Report Card (Grade A+ to Grade F Receivership)
 *    tailored to the exact violations committed on that run!
 */

import { EVENTS } from '../contracts/events.js';

export const COMPLIANCE_EVENTS = Object.freeze({
  RECORDING_STARTED: 'compliance:recording_started',
  VIOLATION_LOGGED: 'compliance:violation_logged',
  RISK_CHANGED: 'compliance:risk_changed',
  TETHER_STATE: 'compliance:tether_state',
  EXHIBIT_UPDATE: 'compliance:exhibit_update',
  STAMP_FLASH: 'compliance:stamp_flash',
  SECRET_A_READY: 'compliance:secret_a_ready',
  REPORT_READY: 'compliance:report_ready',
  REPORT_DISMISS: 'compliance:report_dismiss',
});

export const COMPLIANCE_VIOLATION_RULES = Object.freeze({
  unsolicited_grab: Object.freeze({
    code: 'SEC-4.2',
    title: 'Unsolicited Physical Offboarding',
    detail: 'Executed a command grab without prior HR calendar invite.',
    riskDelta: 34,
    fineMillions: 18.5,
  }),
  beverage_break_denied: Object.freeze({
    code: 'BRK-118',
    title: 'Deprivation of Mandatory Beverage Break',
    detail: 'Interrupted an employee mid-espresso flask sip.',
    riskDelta: 16,
    fineMillions: 4.2,
  }),
  penthouse_lease_breach: Object.freeze({
    code: 'LSE-809',
    title: 'Commercial Lease Covenant Breach',
    detail: 'Destroyed Prism Penthouse architectural fixtures during business hours.',
    riskDelta: 12,
    fineMillions: 9.8,
  }),
  unpermitted_kitchen_oven: Object.freeze({
    code: 'FAC-135',
    title: 'Unpermitted 135kW Kitchen Appliance',
    detail: 'Detonated a high-voltage keynote GPU oven in a non-commercial kitchen.',
    riskDelta: 22,
    fineMillions: 24.0,
  }),
  repetitive_guidance: Object.freeze({
    code: 'REG-204',
    title: 'Materially Repetitive Keynote Guidance',
    detail: 'Repeated the same signature maneuver past regulatory variance limits.',
    riskDelta: 14,
    fineMillions: 12.0,
  }),
  osha_form_300: Object.freeze({
    code: 'OSHA-300',
    title: 'Uncertified Six-Wing Cooling Modification',
    detail: 'Shattered Class-A ergonomic seating and exposed live copper busbars.',
    riskDelta: 28,
    fineMillions: 64.0,
  }),
  spoliation_chain_snap: Object.freeze({
    code: 'EVD-409',
    title: 'Spoliation of Compliance Assets',
    detail: 'Violently snapped leased Red-Tape Tether Chains mid-audit.',
    riskDelta: 10,
    fineMillions: 31.5,
  }),
  subpoena_resisted: Object.freeze({
    code: 'CRT-019',
    title: 'Contempt of Internal Audit',
    detail: 'Attempted to grab an active Compliance Auditor on a recorded WorkLink call.',
    riskDelta: 18,
    fineMillions: 27.0,
  }),
  jacket_vault_misuse: Object.freeze({
    code: 'EXP-012',
    title: 'Duplicate Wardrobe Expense Filing',
    detail: 'Smashed a glass vault to put on an identical black leather jacket.',
    riskDelta: 8,
    fineMillions: 2.4,
  }),
});

export const COMPLIANCE_GRADES = Object.freeze([
  Object.freeze({ maxFine: 10,  grade: 'A+', label: 'MODEL CORPORATE GOVERNANCE',    color: '#10f58c', note: 'Shockingly compliant offboarding. Legal has no notes.' }),
  Object.freeze({ maxFine: 35,  grade: 'B',  label: 'MINOR FOOTNOTE DISCLOSURE',     color: '#38bdf8', note: 'Routine severance friction. Buried safely on page 94 of the 10-K.' }),
  Object.freeze({ maxFine: 80,  grade: 'C-', label: 'BOARD COMMITTEE INQUIRY',       color: '#fbbf24', note: 'Outside counsel requests a quiet meeting regarding the marble floor.' }),
  Object.freeze({ maxFine: 150, grade: 'D',  label: 'MANDATORY COMPLIANCE MONITOR',  color: '#fb923c', note: 'Executive chairs restricted to two casters pending safety review.' }),
  Object.freeze({ maxFine: Infinity, grade: 'F', label: 'IMMEDIATE RECEIVERSHIP',   color: '#f43f5e', note: 'Submit all twelve identical leather jackets to Evidence Locker B by 5:00 PM.' }),
]);

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function normalizeEmpId(raw) {
  return String(raw || '').trim().toLowerCase().replace(/-/g, '_');
}

export class ComplianceAuditDirector {
  constructor(options = {}) {
    this._eventBus = null;
    this._unsubs = [];
    this._progression = options.progression || null;
    this.reset(1);
  }

  reset(runNumber = 1) {
    this.runNumber = Math.max(1, Number(runNumber || 1));
    this.simTime = 0;
    this.auditRisk = this.runNumber >= 3 ? 40 : 0;
    this.recordingActive = false;
    this.recordingStartedAt = null;
    this.recordingReason = null;
    this.secretAReadyEmitted = false;
    this.activeEmployeeId = null;
    this.isAuditorFight = false;

    this.grabsConnected = 0;
    this.healsInterrupted = 0;
    this.propsBroken = 0;
    this.spamCitations = 0;
    this.chainSnaps = 0;
    this.subpoenasEaten = 0;
    this.oshaLogged = false;
    this.ovenLogged = false;
    this.jacketLogged = false;
    this.totalFineMillions = 0;

    /** @type {Array<{ id: number, code: string, title: string, detail: string, fineMillions: number, time: number }>} */
    this.violations = [];
    this._nextViolationId = 1;

    this.tether = {
      active: false,
      remaining: 0,
      duration: 2.6,
      hint: 'HEAVY / SPIN / DRIFT TO SNAP!',
    };

    /** @type {Array<{ id: string, label: string, x: number, z: number, expiresAt: number }>} */
    this.exhibits = [];
    this.detonationImminent = false;
    this.lastReport = null;
  }

  /**
   * Attach cleanly to the shared EventBus (returns detach function).
   * @param {import('../contracts/events.js').EventBus} eventBus
   */
  attach(eventBus) {
    this.detach();
    if (!eventBus || typeof eventBus.on !== 'function') return () => {};
    this._eventBus = eventBus;

    const sub = (ev, fn) => {
      const off = eventBus.on(ev, fn);
      if (typeof off === 'function') this._unsubs.push(off);
    };

    sub(EVENTS.RUN_STARTED, (p) => {
      this.reset(p?.runNumber || 1);
      this._emit(COMPLIANCE_EVENTS.REPORT_DISMISS, {});
      this._emit(COMPLIANCE_EVENTS.RISK_CHANGED, {
        auditRisk: this.auditRisk,
        totalFineMillions: 0,
        count: 0,
      });
      if (this.runNumber >= 3) {
        this._startRecording('Run 3+ Mandatory Regulatory Oversight', 'Quinn Hale (Internal Audit)');
      }
    });

    sub(EVENTS.WAVE_STARTED, (p) => {
      const empId = normalizeEmpId(p?.employee?.id || p?.employeeId || '');
      this.activeEmployeeId = empId;
      this.isAuditorFight = empId === 'emp_11_auditor';
      this.tether.active = false;
      this.tether.remaining = 0;
      this.exhibits = [];
      this.detonationImminent = false;
      if (this.isAuditorFight) {
        this._startRecording(
          'Quinn Hale (Internal Audit) enabled mandatory compliance transcription.',
          'Quinn Hale'
        );
        this._emit(COMPLIANCE_EVENTS.EXHIBIT_UPDATE, this._exhibitSnapshot());
      }
    });

    sub(EVENTS.BOSS_GRAB_CONNECT, () => {
      this.grabsConnected += 1;
      if (this.grabsConnected >= 3) {
        this._startRecording(
          'Repeated off-calendar physical offboarding flagged by Internal Audit.',
          'Automated Policy Engine'
        );
        this._signalSecretAReady('grab_spam');
      }
      this._logViolation('unsolicited_grab');
    });

    sub(EVENTS.EMP_HEAL_INTERRUPTED, () => {
      this.healsInterrupted += 1;
      if (this.healsInterrupted <= 3) {
        this._logViolation('beverage_break_denied');
      }
    });

    sub(EVENTS.PROP_DESTROYED, () => {
      this.propsBroken += 1;
      if (this.propsBroken === 3 || this.propsBroken === 8) {
        this._logViolation('penthouse_lease_breach');
      }
    });

    sub(EVENTS.ARENA_INTERACTIVE, (p) => {
      const kind = String(p?.kind || p?.id || '').toLowerCase();
      if (kind.includes('oven') && !this.ovenLogged) {
        this.ovenLogged = true;
        this._logViolation('unpermitted_kitchen_oven');
      } else if (kind.includes('jacket') && !this.jacketLogged) {
        this.jacketLogged = true;
        this._logViolation('jacket_vault_misuse');
      }
    });

    sub(EVENTS.BOSS_PHASE_SHIFT_TRIGGERED, () => {
      if (!this.oshaLogged) {
        this.oshaLogged = true;
        this._logViolation('osha_form_300');
        if (this.isAuditorFight) {
          this._emit(COMPLIANCE_EVENTS.STAMP_FLASH, {
            stamp: 'OSHA FORM 300 OPENED',
            subtext: 'Six uncertified cooling manifolds logged.',
            tone: 'amber',
          });
        }
      }
    });

    sub(EVENTS.WORKLINK_LEARNING_UPDATE, (p) => {
      if ((p?.count || 0) >= 3 && this.spamCitations < 3) {
        this.spamCitations += 1;
        this._logViolation('repetitive_guidance');
      }
    });

    // Quinn Hale bespoke events (from src/employees/roster/emp-11-auditor.js!)
    sub('worklink_compliance_banner', (p) => {
      this.isAuditorFight = true;
      this._startRecording(
        p?.text || 'THIS MEETING IS NOW BEING RECORDED FOR REGULATORY COMPLIANCE',
        p?.auditorName || 'Quinn Hale'
      );
    });

    sub('emp:tether_apply', (p) => {
      const dur = Number(p?.duration || 2.6);
      this.tether.active = true;
      this.tether.duration = dur;
      this.tether.remaining = dur;
      this.tether.hint = p?.hint || 'USE HEAVY / SPIN / DRIFT TO SNAP RED TAPE!';
      this._emit(COMPLIANCE_EVENTS.TETHER_STATE, { ...this.tether });
    });

    sub('emp:tether_break', (p) => {
      this.tether.active = false;
      this.tether.remaining = 0;
      this.chainSnaps += 1;
      this._logViolation('spoliation_chain_snap');
      this._emit(COMPLIANCE_EVENTS.TETHER_STATE, { ...this.tether, snapped: true });
      this._emit(COMPLIANCE_EVENTS.STAMP_FLASH, {
        stamp: 'UNCHAINED! +35% COUNTER',
        subtext: p?.bark || 'Red-Tape Chain snapped — Quinn staggered!',
        tone: 'emerald',
      });
    });

    sub('auditor_tether_end', () => {
      if (this.tether.active) {
        this.tether.active = false;
        this.tether.remaining = 0;
        this._emit(COMPLIANCE_EVENTS.TETHER_STATE, { ...this.tether });
      }
    });

    sub('auditor_subpoena_counter', (p) => {
      this.subpoenasEaten += 1;
      this._logViolation('subpoena_resisted');
      this._emit(COMPLIANCE_EVENTS.STAMP_FLASH, {
        stamp: 'SUBPOENAED — SECTION 4.2',
        subtext: p?.bark || 'Hold a Delayed Grab or wait for Exhaustion!',
        tone: 'crimson',
      });
    });

    sub('employee_deploy', (p) => {
      if (p?.deployKind !== 'red_tape_seal') return;
      if (this.exhibits.length >= 3) this.exhibits.shift();
      this.exhibits.push({
        id: p.id || `exhibit_${this.exhibits.length + 1}`,
        label: p.label || `EXHIBIT ${['A', 'B', 'C'][this.exhibits.length] || 'A'}`,
        x: Number(p.x || 0),
        z: Number(p.z || 0),
        expiresAt: this.simTime + Number(p.duration || 18.0),
      });
      this.detonationImminent = this.exhibits.length >= 2;
      this._emit(COMPLIANCE_EVENTS.EXHIBIT_UPDATE, this._exhibitSnapshot());
    });

    sub('auditor_exhibit_detonate', () => {
      this.exhibits = [];
      this.detonationImminent = false;
      this._emit(COMPLIANCE_EVENTS.EXHIBIT_UPDATE, this._exhibitSnapshot());
    });

    sub('auditor_case_dismissed', (p) => {
      this.exhibits = [];
      this.detonationImminent = false;
      this._emit(COMPLIANCE_EVENTS.EXHIBIT_UPDATE, this._exhibitSnapshot());
      this._emit(COMPLIANCE_EVENTS.STAMP_FLASH, {
        stamp: 'OBJECTION SUSTAINED',
        subtext: p?.text || 'Gavel interrupted — all Exhibit seals cleared!',
        tone: 'gold',
      });
    });

    sub(EVENTS.RUN_ENDED, (p) => {
      this.tether.active = false;
      this.tether.remaining = 0;
      const report = this.generateAuditReport(p || {});
      this.lastReport = report;
      this._emit(COMPLIANCE_EVENTS.REPORT_READY, report);
    });

    return () => this.detach();
  }

  detach() {
    for (const off of this._unsubs) {
      try { off(); } catch { /* ignore */ }
    }
    this._unsubs.length = 0;
    this._eventBus = null;
  }

  destroy() {
    this.detach();
  }

  /**
   * 60Hz pure simulation step (ticks tether countdown & exhibit expiry).
   * @param {number} dt
   */
  step(dt) {
    if (!Number.isFinite(dt) || dt <= 0) return;
    this.simTime += dt;

    if (this.tether.active) {
      this.tether.remaining = Math.max(0, this.tether.remaining - dt);
      if (this.tether.remaining <= 0) {
        this.tether.active = false;
        this._emit(COMPLIANCE_EVENTS.TETHER_STATE, { ...this.tether });
      }
    }

    if (this.exhibits.length > 0) {
      const before = this.exhibits.length;
      this.exhibits = this.exhibits.filter((e) => e.expiresAt > this.simTime);
      if (this.exhibits.length !== before) {
        this.detonationImminent = this.exhibits.length >= 2;
        this._emit(COMPLIANCE_EVENTS.EXHIBIT_UPDATE, this._exhibitSnapshot());
      }
    }
  }

  _logViolation(ruleKey) {
    const rule = COMPLIANCE_VIOLATION_RULES[ruleKey];
    if (!rule) return null;

    const entry = {
      id: this._nextViolationId++,
      key: ruleKey,
      code: rule.code,
      title: rule.title,
      detail: rule.detail,
      fineMillions: rule.fineMillions,
      time: +this.simTime.toFixed(2),
    };
    this.violations.push(entry);
    if (this.violations.length > 24) this.violations.shift();

    this.totalFineMillions = +(this.totalFineMillions + rule.fineMillions).toFixed(1);
    const prevRisk = this.auditRisk;
    this.auditRisk = clamp(this.auditRisk + rule.riskDelta, 0, 100);

    this._emit(COMPLIANCE_EVENTS.VIOLATION_LOGGED, {
      violation: entry,
      auditRisk: this.auditRisk,
      totalFineMillions: this.totalFineMillions,
    });

    if (this.auditRisk !== prevRisk) {
      this._emit(COMPLIANCE_EVENTS.RISK_CHANGED, {
        auditRisk: this.auditRisk,
        totalFineMillions: this.totalFineMillions,
        count: this.violations.length,
      });
    }

    if (this.auditRisk >= 65 && !this.recordingActive) {
      this._startRecording(
        `Audit Risk reached ${Math.round(this.auditRisk)}% — Internal Audit is now transcribing this call.`,
        'Compliance Monitor'
      );
    }
    if (this.auditRisk >= 100) {
      this._signalSecretAReady('audit_risk_100');
    }

    return entry;
  }

  _startRecording(reason, actor) {
    if (this.recordingActive && this.recordingReason === reason) return;
    this.recordingActive = true;
    this.recordingStartedAt = this.simTime;
    this.recordingReason = reason;
    this._emit(COMPLIANCE_EVENTS.RECORDING_STARTED, {
      title: 'Compliance recording has started',
      subtitle: `${reason} Policy #409-B applies to all attendees.`,
      actor: actor || 'Quinn Hale',
      auditRisk: this.auditRisk,
      isAuditorFight: this.isAuditorFight,
    });
  }

  _signalSecretAReady(reason) {
    if (this.secretAReadyEmitted) return;
    this.secretAReadyEmitted = true;
    this._emit(COMPLIANCE_EVENTS.SECRET_A_READY, {
      employeeId: 'emp_11_auditor',
      reason,
      auditRisk: this.auditRisk,
      grabsConnected: this.grabsConnected,
    });
  }

  _exhibitSnapshot() {
    return {
      exhibits: this.exhibits.map((e) => ({ id: e.id, label: e.label })),
      count: this.exhibits.length,
      detonationImminent: this.detonationImminent,
      isAuditorFight: this.isAuditorFight,
    };
  }

  _emit(type, payload) {
    if (this._eventBus && typeof this._eventBus.emit === 'function') {
      this._eventBus.emit(type, payload);
    }
  }

  /**
   * Generates the end-of-run itemized Q4 Compliance Audit Report Card.
   */
  generateAuditReport(runEndPayload = {}) {
    const fine = this.totalFineMillions;
    const tier =
      COMPLIANCE_GRADES.find((g) => fine <= g.maxFine) ||
      COMPLIANCE_GRADES[COMPLIANCE_GRADES.length - 1];

    // Deduplicate top highlights while preserving total violation count.
    const countsByCode = new Map();
    for (const v of this.violations) {
      const prev = countsByCode.get(v.code);
      if (prev) {
        prev.count += 1;
        prev.totalFine = +(prev.totalFine + v.fineMillions).toFixed(1);
      } else {
        countsByCode.set(v.code, {
          code: v.code,
          title: v.title,
          detail: v.detail,
          count: 1,
          totalFine: v.fineMillions,
        });
      }
    }

    const topCitations = Array.from(countsByCode.values())
      .sort((a, b) => b.totalFine - a.totalFine)
      .slice(0, 4);

    return {
      runNumber: this.runNumber,
      victory: Boolean(runEndPayload.victory),
      grade: tier.grade,
      label: tier.label,
      color: tier.color,
      note: tier.note,
      auditRisk: this.auditRisk,
      totalFineMillions: fine,
      violationCount: this.violations.length,
      chainSnaps: this.chainSnaps,
      grabsConnected: this.grabsConnected,
      topCitations,
    };
  }

  getSnapshot() {
    return {
      runNumber: this.runNumber,
      auditRisk: this.auditRisk,
      recordingActive: this.recordingActive,
      isAuditorFight: this.isAuditorFight,
      totalFineMillions: this.totalFineMillions,
      violationCount: this.violations.length,
      tether: { ...this.tether },
      exhibits: this._exhibitSnapshot(),
      lastReport: this.lastReport,
    };
  }
}

export function createComplianceAuditDirector(options = {}) {
  return new ComplianceAuditDirector(options);
}

export default ComplianceAuditDirector;
