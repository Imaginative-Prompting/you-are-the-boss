/**
 * Kyle Briggs' V-TRACK Night-Shift QA Bug-Tracker & Live 60Hz Frame-Data Engine
 * Owner: Session 64 (@employees)
 *
 * Pure headless ES Module (ZERO Three.js / DOM imports; safe storage fallback).
 *
 * Design Pillar (Gabe Newell's law of fun):
 * "The degree to which the game recognizes and responds to players' choices and actions."
 *
 * Watches REAL combat telemetry and files 12 hilarious, hyper-reactive QA bug tickets
 * in real time whenever the Boss exhibits distinct tactics or triggers hidden events:
 *  - TICKET-0001 [P0-CRITICAL]  No Bow Detected (hit Kyle mid-bow)
 *  - TICKET-0002 [P1-HIGH]      Scripted RNG Loop (3x same attack repeat)
 *  - TICKET-0003 [P0-REGRESS]   Frame Data Drift (WorkLink timing feint roll-catch)
 *  - TICKET-0004 [P1-PHYSICS]   Uncertified 135kW Appliance (Oven Pull / Kitchen blast)
 *  - TICKET-0005 [P1-RENDER]    4x Phantom-Frame Artifact (Phase 2 Frame-Gen hit)
 *  - TICKET-0006 [P2-COLLIDER]  Penthouse Structural Failure (>=40% room destruction)
 *  - TICKET-0007 [P1-COMBAT]    Flask Input-Check Closed: Intended (Heal-Intercept)
 *  - TICKET-0008 [P1-ART]       Head-Slot Cosmetic Detach (Kyle VTX-9090 box pop)
 *  - TICKET-0009 [P0-SPEC]      Mandatory Phase 2 Skip (Maren/Kyle forces Phase 2)
 *  - TICKET-0010 [P1-LEGAL]     Physical Offboarding Reach (2+ Command Grabs landed)
 *  - TICKET-0011 [P2-STAMINA]   Action-Economy Collapse (Exhausted employee punish)
 *  - TICKET-0012 [P0-EXPLOIT]   Chair Still Under Warranty (No-Damage employee clear)
 *
 * Also computes a live 60Hz Frame-Data Snapshot (Boss windup/hold/active/recovery ms +
 * Employee i-frames/vuln/stamina/heal state) powering the toggleable [F4] QA Drawer!
 */

export const QA_TICKETS_STORAGE_KEY = 'clean.overclocked_v1_qa_tickets';

export const QA_TICKET_CATALOG = Object.freeze([
  Object.freeze({
    id: 'TICKET-0001',
    severity: 'P0-CRITICAL',
    area: 'ETIQUETTE',
    title: 'No Bow Detected',
    summary: 'Boss attacked QA tester during 1.1s polite duel bow. Repro rate: 100%.',
    status: 'OPEN',
    accent: '#ff3b5c',
  }),
  Object.freeze({
    id: 'TICKET-0002',
    severity: 'P1-HIGH',
    area: 'BALANCE',
    title: 'Scripted RNG Loop',
    summary: 'Boss repeated the exact same attack 3x in a row. Marking Won\'t-Fix.',
    status: 'WONTFIX',
    accent: '#ff9838',
  }),
  Object.freeze({
    id: 'TICKET-0003',
    severity: 'P0-REGRESS',
    area: 'FRAME-DATA',
    title: 'Windup Timing Drift',
    summary: 'Boss altered memorized hold timing mid-run and caught WorkLink VOD readers off-script!',
    status: 'ESCALATED',
    accent: '#ffd740',
  }),
  Object.freeze({
    id: 'TICKET-0004',
    severity: 'P1-PHYSICS',
    area: 'APPLIANCE',
    title: 'Uncertified 135kW Oven',
    summary: 'Working keynote oven detected on penthouse floor; PrismVerse wireframe leak observed.',
    status: 'TRIAGED',
    accent: '#38ff7a',
  }),
  Object.freeze({
    id: 'TICKET-0005',
    severity: 'P1-RENDER',
    area: 'GRAPHICS',
    title: '4x Phantom-Frame Artifact',
    summary: 'Three of four Phase 2 sword slashes are AI-interpolated. QA frame pacing flagged.',
    status: 'INVESTIGATING',
    accent: '#00e5ff',
  }),
  Object.freeze({
    id: 'TICKET-0006',
    severity: 'P2-COLLIDER',
    area: 'LEVEL',
    title: 'Penthouse Mesh Collapse',
    summary: 'Executive casters shredded >=40% of penthouse furniture colliders. Facilities notified.',
    status: 'ASSIGNED',
    accent: '#ff7043',
  }),
  Object.freeze({
    id: 'TICKET-0007',
    severity: 'P1-COMBAT',
    area: 'AI-FAIRNESS',
    title: 'Flask Snipe Verified Fair',
    summary: 'Investigated heal-punish report: Boss read the thermos lift visually, zero input reading.',
    status: 'INTENDED',
    accent: '#28ff78',
  }),
  Object.freeze({
    id: 'TICKET-0008',
    severity: 'P1-ART',
    area: 'COSMETIC',
    title: 'VTX-9090 Head-Slot Detach',
    summary: 'Inverted retail GPU box decoupled from QA head bone at <=30% HP. Speedrunner unmasked.',
    status: 'VERIFIED',
    accent: '#00f0ff',
  }),
  Object.freeze({
    id: 'TICKET-0009',
    severity: 'P0-SPEC',
    area: 'PROGRESSION',
    title: 'Mandatory Phase-2 Skip',
    summary: 'Prevented Phase-1 cheese clear; shattered executive chair so Any% split remains valid.',
    status: 'LOCKED',
    accent: '#ffd740',
  }),
  Object.freeze({
    id: 'TICKET-0010',
    severity: 'P1-LEGAL',
    area: 'HITBOX',
    title: 'Command Grab Reach',
    summary: 'Pink-Slip Grab volume extends 12cm past leather jacket cuff. Two+ grabs logged.',
    status: 'REVIEW',
    accent: '#ff4d6d',
  }),
  Object.freeze({
    id: 'TICKET-0011',
    severity: 'P2-STAMINA',
    area: 'ECONOMY',
    title: 'Stamina Bankruptcy Punish',
    summary: 'Target emptied stamina bar via panic rolls and ate counter hit. Working as designed.',
    status: 'CLOSED',
    accent: '#a78bfa',
  }),
  Object.freeze({
    id: 'TICKET-0012',
    severity: 'P0-EXPLOIT',
    area: 'SPEEDRUN',
    title: 'Chair Still Under Warranty',
    summary: 'Boss cleared an employee with 100% HP remaining! Submitting CEO VOD to leaderboard.',
    status: 'GOLD-SPLIT',
    accent: '#ffd740',
  }),
]);

const CATALOG_BY_ID = Object.freeze(
  Object.fromEntries(QA_TICKET_CATALOG.map((t) => [t.id, t]))
);

function isKyleId(id) {
  if (!id) return false;
  const norm = String(id).toLowerCase().replace(/-/g, '_');
  return norm === 'emp_13_kyle' || norm === 'emp_13' || norm.includes('kyle') || norm === '13';
}

function safeLoadPersisted() {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      const raw = globalThis.localStorage.getItem(QA_TICKETS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    }
  } catch (_) {}
  return { discovered: {}, totalFiled: 0 };
}

function safeSavePersisted(data) {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      globalThis.localStorage.setItem(QA_TICKETS_STORAGE_KEY, JSON.stringify(data));
    }
  } catch (_) {}
}

export class QABugTrackerEngine {
  /**
   * @param {{ eventBus?: object, persist?: boolean }} [options]
   */
  constructor(options = {}) {
    this.eventBus = options.eventBus || null;
    this.persist = options.persist !== false;
    this._unsubs = [];

    const saved = this.persist ? safeLoadPersisted() : { discovered: {}, totalFiled: 0 };
    this._discovered = { ...(saved.discovered || {}) };
    this._totalLifetimeFiled = Number(saved.totalFiled || 0);

    this._runFiled = [];
    this._runFiledIds = new Set();
    this._toastQueue = [];
    this._activeToast = null;
    this._toastTimer = 0;

    // Live fight trackers
    this._simTime = 0;
    this._fightActive = false;
    this._currentEmployeeId = null;
    this._isKyleFight = false;
    this._bossTookDamageInFight = false;
    this._lastBossHp = 1000;
    this._grabsLanded = 0;
    this._recentAttackIds = [];
    this._lastAttackTimestamp = -1;
    this._lastBossAttackKey = '';

    // Live 60Hz Frame-Data telemetry snapshot
    this._frameData = {
      bossPhase: 1,
      bossState: 'IDLE',
      bossAttackName: '—',
      bossPhaseLabel: 'NEUTRAL',
      bossPhaseColor: '#94a3b8',
      bossElapsedMs: 0,
      bossWindupMs: 0,
      bossHoldAddMs: 0,
      bossActiveMs: 0,
      bossRecoveryMs: 0,
      bossHeat: 0,
      empName: '—',
      empState: 'IDLE',
      empStatusTag: 'NEUTRAL',
      empStatusColor: '#94a3b8',
      empIFrames: false,
      empVulnerableTail: false,
      empStaminaPct: 100,
      empHpPct: 100,
      empFlasks: 0,
      distanceM: 0,
    };

    this._bindEvents();
  }

  _bindEvents() {
    const bus = this.eventBus;
    if (!bus || typeof bus.on !== 'function') return;

    const sub = (evt, fn) => {
      const off = bus.on(evt, fn);
      if (typeof off === 'function') this._unsubs.push(off);
      else if (typeof bus.off === 'function') this._unsubs.push(() => bus.off(evt, fn));
    };

    sub('kyle_bow_disrespected', () => this.fileTicket('TICKET-0001'));
    sub('worklink:feinted', () => this.fileTicket('TICKET-0003'));
    sub('combat:counter_bait', () => this.fileTicket('TICKET-0003'));
    sub('emp:helmet_pop', () => this.fileTicket('TICKET-0008'));
    sub('employee_force_phase2', () => this.fileTicket('TICKET-0009'));
    sub('emp:heal:interrupted', () => this.fileTicket('TICKET-0007'));

    sub('arena:easter_egg_triggered', (p = {}) => {
      if (p.id === 'kitchen_oven_detonate' || p.id === 'oven_blast') {
        this.fileTicket('TICKET-0004');
      }
    });

    sub('emp:hit', (p = {}) => {
      const aid = String(p.attackId || '').toLowerCase();
      if (aid.includes('oven')) this.fileTicket('TICKET-0004');
      if (aid.includes('frame_gen') || aid.includes('frame-gen')) this.fileTicket('TICKET-0005');
      if (p.outcome === 'HEAL_INTERCEPT' || p.isHealIntercept) this.fileTicket('TICKET-0007');
      if (p.outcome === 'EXHAUSTED_PUNISH') this.fileTicket('TICKET-0011');
      if (p.outcome === 'GRABBED' || aid.includes('grab')) {
        this._grabsLanded += 1;
        if (this._grabsLanded >= 2) this.fileTicket('TICKET-0010');
      }
    });

    sub('boss:attack:start', (p = {}) => this._observeBossAttack(p.attackId || p.id, p.name));
    sub('worklink:observe', (p = {}) => this._observeBossAttack(p.attackId, p.attackName));

    sub('emp:dead', () => {
      if (this._fightActive && !this._bossTookDamageInFight) {
        this.fileTicket('TICKET-0012');
      }
    });
  }

  _observeBossAttack(attackId, attackName) {
    if (!attackId) return;
    const norm = String(attackId).toLowerCase();
    if (norm.includes('oven')) this.fileTicket('TICKET-0004');
    if (norm.includes('frame_gen') || norm.includes('frame-gen')) this.fileTicket('TICKET-0005');

    // Track 3-in-a-row spam within 16s
    if (this._simTime - this._lastAttackTimestamp > 16) {
      this._recentAttackIds.length = 0;
    }
    this._lastAttackTimestamp = this._simTime;
    this._recentAttackIds.push(norm);
    if (this._recentAttackIds.length > 5) this._recentAttackIds.shift();

    const len = this._recentAttackIds.length;
    if (
      len >= 3 &&
      this._recentAttackIds[len - 1] === norm &&
      this._recentAttackIds[len - 2] === norm &&
      this._recentAttackIds[len - 3] === norm
    ) {
      const detail = attackName ? `Boss looped ${attackName} 3x in a row. Marking Won't-Fix.` : null;
      this.fileTicket('TICKET-0002', detail);
    }
  }

  /** Reset per-run filed list (lifetime discovered tickets stay persisted!). */
  resetRun() {
    this._runFiled = [];
    this._runFiledIds.clear();
    this._toastQueue = [];
    this._activeToast = null;
    this._toastTimer = 0;
    this._grabsLanded = 0;
    this._recentAttackIds.length = 0;
    this._fightActive = false;
  }

  /** Start tracking a new employee encounter. */
  startFight(empInfo = {}) {
    this._fightActive = true;
    this._currentEmployeeId = empInfo.id || empInfo.employeeId || null;
    this._isKyleFight = isKyleId(this._currentEmployeeId);
    this._bossTookDamageInFight = false;
    this._lastBossHp = 1000;
    this._recentAttackIds.length = 0;
  }

  /**
   * File a QA ticket by canonical ID. Idempotent per run; permanently unlocks in
   * lifetime V-Track collection.
   */
  fileTicket(ticketId, customSummary = null) {
    const spec = CATALOG_BY_ID[ticketId];
    if (!spec) return null;
    if (this._runFiledIds.has(ticketId)) return null;

    const isNewLifetime = !this._discovered[ticketId];
    this._runFiledIds.add(ticketId);
    this._totalLifetimeFiled += 1;
    if (isNewLifetime) {
      this._discovered[ticketId] = Date.now();
    }

    const entry = {
      ...spec,
      summary: customSummary || spec.summary,
      filedAtSec: Number(this._simTime.toFixed(2)),
      employeeId: this._currentEmployeeId,
      isNewLifetime,
    };
    this._runFiled.push(entry);
    this._toastQueue.push(entry);

    if (this.persist) {
      safeSavePersisted({
        discovered: this._discovered,
        totalFiled: this._totalLifetimeFiled,
      });
    }

    if (this.eventBus && typeof this.eventBus.emit === 'function') {
      this.eventBus.emit('qa:ticket_filed', entry);
    }
    return entry;
  }

  /**
   * Step at 60Hz (or render dt) to update live frame-data telemetry, toast timing,
   * and fallback polling hooks (for room wreck, no-damage clear, bow/helmet flags).
   */
  step(dt, simState = {}) {
    const safeDt = Math.min(0.1, Math.max(0, Number(dt) || 0));
    this._simTime += safeDt;

    // Advance active toast queue
    if (this._toastTimer > 0) {
      this._toastTimer = Math.max(0, this._toastTimer - safeDt);
      if (this._toastTimer <= 0) this._activeToast = null;
    }
    if (!this._activeToast && this._toastQueue.length > 0) {
      this._activeToast = this._toastQueue.shift();
      this._toastTimer = 3.4;
    }

    const boss = simState.boss || null;
    const emp = simState.employee || null;
    const arena = simState.arena || simState.arenaState || null;

    if (emp) {
      const empId = emp.id || emp.employeeId || null;
      if (empId && empId !== this._currentEmployeeId) {
        this.startFight({ id: empId });
      }
      const vf = emp.visualFlags || {};
      if (vf.boxKnockedOff) this.fileTicket('TICKET-0008');
      if (emp.forcedPhase2Triggered) this.fileTicket('TICKET-0009');
    }

    if (boss) {
      const hp = Number(boss.hp ?? 1000);
      if (hp < this._lastBossHp - 0.5) {
        this._bossTookDamageInFight = true;
      }
      this._lastBossHp = hp;

      // Fallback boss attack polling if events weren't emitted on bus
      const atk = boss.activeAttack || boss.currentAttackObj || null;
      if (atk) {
        const aid = atk.id || atk.attackId || boss.currentAttack || '';
        const stamp = `${aid}:${Math.round((this._simTime - (atk.elapsed ?? 0)) * 2)}`;
        if (aid && stamp !== this._lastBossAttackKey) {
          this._lastBossAttackKey = stamp;
          this._observeBossAttack(aid, atk.name || atk.attackName);
        }
      }
    }

    // Room destruction >= 40% collider ticket
    const wreck = Number(arena?.destructionRatio ?? simState.destructionRatio ?? 0);
    if (wreck >= 0.40) {
      this.fileTicket('TICKET-0006');
    }

    this._updateFrameData(boss, emp);
  }

  _updateFrameData(boss, emp) {
    const fd = this._frameData;
    if (boss) {
      fd.bossPhase = boss.phase || 1;
      fd.bossState = String(boss.state || boss.actionState || 'IDLE').toUpperCase();
      fd.bossHeat = Math.round(Number(boss.heat ?? 0));

      const atk = boss.activeAttack || null;
      if (atk) {
        fd.bossAttackName = String(atk.name || atk.attackName || atk.id || atk.attackId || 'ATTACK');
        const elapsed = Number(atk.elapsed ?? 0);
        const windup = Number(atk.windup ?? atk.windupSec ?? 0.5);
        const holdAdd = Number(atk.delayHeldSec ?? atk.holdAdded ?? 0);
        const activeEnd = Number(atk.activeEnd ?? windup + (atk.active ?? atk.activeSec ?? 0.16));
        const recEnd = Number(atk.recoveryEnd ?? activeEnd + (atk.recovery ?? atk.recoverySec ?? 0.5));

        fd.bossElapsedMs = Math.round(elapsed * 1000);
        fd.bossWindupMs = Math.round(windup * 1000);
        fd.bossHoldAddMs = Math.round(holdAdd * 1000);
        fd.bossActiveMs = Math.round(Math.max(0, activeEnd - windup) * 1000);
        fd.bossRecoveryMs = Math.round(Math.max(0, recEnd - activeEnd) * 1000);

        if (elapsed < windup) {
          fd.bossPhaseLabel = holdAdd > 0.05 ? 'HOLD-DELAY' : 'WINDUP';
          fd.bossPhaseColor = holdAdd > 0.05 ? '#ffbb33' : '#28ff78';
        } else if (elapsed < activeEnd) {
          fd.bossPhaseLabel = 'ACTIVE HITBOX';
          fd.bossPhaseColor = '#ff3b5c';
        } else {
          fd.bossPhaseLabel = 'RECOVERY';
          fd.bossPhaseColor = '#38bdf8';
        }
      } else if (boss.isRecovering || fd.bossState === 'RECOVERY') {
        fd.bossAttackName = String(boss.currentAttack || 'RECOVERY');
        fd.bossPhaseLabel = 'RECOVERY';
        fd.bossPhaseColor = '#38bdf8';
        fd.bossElapsedMs = Math.round(Number(boss.recoveryRemaining ?? 0) * 1000);
        fd.bossWindupMs = 0;
        fd.bossHoldAddMs = 0;
        fd.bossActiveMs = 0;
        fd.bossRecoveryMs = fd.bossElapsedMs;
      } else {
        fd.bossAttackName = 'NEUTRAL';
        fd.bossPhaseLabel = fd.bossPhase === 2 ? 'SERAPH HOVER' : 'CHAIR ROLL';
        fd.bossPhaseColor = fd.bossPhase === 2 ? '#00f5b8' : '#94a3b8';
        fd.bossElapsedMs = 0;
        fd.bossWindupMs = 0;
        fd.bossHoldAddMs = 0;
        fd.bossActiveMs = 0;
        fd.bossRecoveryMs = 0;
      }
    }

    if (emp) {
      fd.empName = String(emp.name || emp.employeeName || emp.id || 'EMPLOYEE');
      fd.empState = String(emp.state || emp.actionState || 'IDLE').toUpperCase();
      fd.empIFrames = Boolean(emp.isInvulnerable);
      fd.empVulnerableTail = emp.state === 'roll' && !emp.isInvulnerable;
      fd.empStaminaPct = Math.round(
        emp.maxStamina > 0 ? Math.max(0, Math.min(100, (emp.stamina / emp.maxStamina) * 100)) : 100
      );
      fd.empHpPct = Math.round(
        emp.maxHp > 0 ? Math.max(0, Math.min(100, (emp.hp / emp.maxHp) * 100)) : 100
      );
      fd.empFlasks = Number(emp.flasks ?? 0);

      if (fd.empIFrames) {
        fd.empStatusTag = 'I-FRAMES (INVULN)';
        fd.empStatusColor = '#00e5ff';
      } else if (fd.empVulnerableTail) {
        fd.empStatusTag = 'ROLL-CATCH TAIL!';
        fd.empStatusColor = '#ffd740';
      } else if (emp.isExhausted || emp.state === 'exhausted') {
        fd.empStatusTag = 'EXHAUSTED (OPEN!)';
        fd.empStatusColor = '#ff3b5c';
      } else if (emp.isGuardBroken || emp.state === 'guard_broken') {
        fd.empStatusTag = 'GUARD BROKEN (1.5x!)';
        fd.empStatusColor = '#ff3b5c';
      } else if (emp.isHealing || emp.state === 'heal') {
        fd.empStatusTag = 'HEALING (SNIPE!)';
        fd.empStatusColor = '#ffbb33';
      } else if (emp.state === 'fake_heal') {
        fd.empStatusTag = 'FAKE-HEAL BAIT';
        fd.empStatusColor = '#f472b6';
      } else if (emp.isParrying || emp.state === 'parry') {
        fd.empStatusTag = 'PARRY ACTIVE';
        fd.empStatusColor = '#38bdf8';
      } else if (emp.state === 'bow') {
        fd.empStatusTag = 'DUEL BOW (1.1s)';
        fd.empStatusColor = '#28ff78';
      } else {
        fd.empStatusTag = fd.empState;
        fd.empStatusColor = '#94a3b8';
      }
    }

    if (boss && emp) {
      fd.distanceM = Number(Math.hypot((emp.x ?? 0) - (boss.x ?? 0), (emp.z ?? 0) - (boss.z ?? 0)).toFixed(1));
    }
  }

  getSnapshot() {
    const discoveredIds = Object.keys(this._discovered);
    return {
      isKyleFight: this._isKyleFight,
      totalCatalog: QA_TICKET_CATALOG.length,
      discoveredCount: discoveredIds.length,
      discoveredIds,
      runFiledCount: this._runFiled.length,
      runFiled: this._runFiled.slice(-6),
      activeToast: this._activeToast,
      toastRemainingSec: Number(this._toastTimer.toFixed(2)),
      frameData: { ...this._frameData },
      catalog: QA_TICKET_CATALOG.map((t) => ({
        ...t,
        discovered: Boolean(this._discovered[t.id]),
        filedThisRun: this._runFiledIds.has(t.id),
      })),
    };
  }

  dispose() {
    for (const off of this._unsubs) {
      try { off(); } catch (_) {}
    }
    this._unsubs.length = 0;
  }
}

export default QABugTrackerEngine;
