/**
 * Employee Psychology, Composure, Tilt, Flow-State & HR Severance Telemetry Engine
 * Owner: Session 52 (@employees)
 *
 * 100% Pure Headless Native ES Module — ZERO Three.js, ZERO DOM, ZERO window imports.
 * Works identically in browser gameplay AND 1000x headless Node.js balance simulations.
 *
 * Core Soulslike Human Realism ("Gabe Newell Rule" — the game recognizes & reacts!):
 *   Real human players on a controller don't play at one flat emotional temperature:
 *   1. RATTLED / TILTED (composure <= -35): Eating a Roll-Catch, Heal-Intercept,
 *      Command Grab, WorkLink Counter-Bait Feint, or Phase 2 Ascension shakes them.
 *      Novices spiral into extra panic-rolls; veterans resist tilt EXCEPT against
 *      WorkLink Feints & Fake-Heal Bluff Calls!
 *   2. IN THE ZONE / FLOW STATE (composure >= +45): Dodging cleanly, landing punishes,
 *      or landing a Parry puts the employee in Flow (sharper timing, confident WorkLink
 *      banter). Breaking their Flow with a Delayed Roll-Catch, Grab, Guard-Break, or
 *      Feint triggers `composure:flow_broken` (+bonus stagger, +Overclock gauge, and
 *      stunned WorkLink chat!).
 *   3. CLUTCH DESPERATION (<25% HP & 0 flasks): Novices get reckless/greedy; veterans
 *      lock in with surgical discipline.
 *   4. CROSS-CALL MORALE: HOW you fired the previous employee (Flawless No-Hit,
 *      <25s Speed-Layoff, Grab Finish, Oven Pull Finish, Phase 2 forced) visibly
 *      shapes the NEXT employee's opening composure & WorkLink entrance chatter!
 *   5. HR SEVERANCE DOSSIER: Computes an executive grade (S+..C), corporate termination
 *      code, tactical breakdown, and $VRDT market-cap impact after every duel!
 */

import { EVENTS } from '../contracts/events.js';

export const COMPOSURE_STATES = Object.freeze({
  TILTED: 'tilted',
  RATTLED: 'rattled',
  COMPOSED: 'composed',
  FLOW: 'flow',
  CLUTCH: 'clutch',
});

// Tier mental resilience: novices tilt hard, legends shrug off standard blows
// (but WorkLink Counter-Baits & Fake-Heal Bluff Calls pierce even Legend resilience!).
const TIER_RESILIENCE = Object.freeze({
  early: { tiltResist: 0.08, decayRate: 4.5, flowGainMult: 0.90, isNovice: true },
  novice: { tiltResist: 0.08, decayRate: 4.5, flowGainMult: 0.90, isNovice: true },
  mid: { tiltResist: 0.30, decayRate: 6.0, flowGainMult: 1.00, isNovice: false },
  mid_high: { tiltResist: 0.48, decayRate: 7.5, flowGainMult: 1.05, isNovice: false },
  veteran: { tiltResist: 0.62, decayRate: 8.5, flowGainMult: 1.10, isNovice: false },
  late: { tiltResist: 0.68, decayRate: 9.0, flowGainMult: 1.12, isNovice: false },
  apex: { tiltResist: 0.80, decayRate: 10.5, flowGainMult: 1.15, isNovice: false },
  legend: { tiltResist: 0.80, decayRate: 10.5, flowGainMult: 1.15, isNovice: false },
  secret: { tiltResist: 0.65, decayRate: 8.5, flowGainMult: 1.12, isNovice: false },
});

const FLOW_LINES = Object.freeze([
  'Okay—I have his windup timings downloaded now.',
  'Clean dodge. Keep punishing the chair recovery.',
  'Do not get greedy, I am in the zone.',
]);

const FLOW_BROKEN_LINES = Object.freeze([
  'WAIT—WHO JUST BROKE THAT STREAK?! HE HELD THE SWING!!',
  'So much for being locked in—my controller slipped!!',
  'Okay, respect—that roll-catch reset my whole nervous system.',
]);

const TILT_LINES = Object.freeze([
  'My hands are literally shaking right now.',
  'Why does every windup look the same until it hits me?!',
  'Okay deep breath, stop pressing dodge twice—I PRESSED IT TWICE.',
]);

const MORALE_ENTRANCE_LINES = Object.freeze({
  flawless_shock: 'Wait—he cleared {prevName} without taking a single scratch?! Stay sharp.',
  speed_layoff: '{prevName} lasted {sec} seconds. Nobody panic-roll in the first ten seconds.',
  grab_trauma: 'Watch his hands—he literally Pink-Slip Grabbed {prevName} off the floor.',
  oven_shock: 'Did he just finish {prevName} with a kitchen oven?! Is that facility-approved?!',
  phase2_galvanized: '{prevName} cracked his chair and forced Phase Two—we can actually beat him!',
  flow_broken_warning: 'Do not get cocky on a streak—he baited {prevName} straight out of flow.',
});

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function getTierProfile(tier) {
  return TIER_RESILIENCE[String(tier || 'mid').toLowerCase()] || TIER_RESILIENCE.mid;
}

function fmtTemplate(str, vars) {
  return String(str || '').replace(/\{(\w+)\}/g, (_, k) =>
    vars[k] !== undefined ? String(vars[k]) : `{${k}}`
  );
}

/**
 * Determine a hilarious, player-action-accurate Verdant Silicon HR Termination Code
 * from real fight telemetry.
 */
export function computeTerminationCode(stats, { bossDefeated = false } = {}) {
  if (bossDefeated) {
    if (stats.employeeIndex === 1) {
      return {
        code: 'EXEC-001',
        label: 'OUT-SPACED BY TWO-WEEK INTERN',
        subtitle: 'Return offer upgraded to Chief Executive Officer.',
      };
    }
    if (stats.parriesLanded >= 2) {
      return {
        code: 'EXEC-403',
        label: 'ROOT ACCESS REVOKED BY PARRY',
        subtitle: 'Keynote privileges suspended pending board review.',
      };
    }
    if (stats.bossPhaseReached === 2) {
      return {
        code: 'EXEC-503',
        label: 'SILICON SERAPH THERMALLY THROTTLED',
        subtitle: '135 kW liquid cooling loop exceeded executive capacity.',
      };
    }
    return {
      code: 'EXEC-301',
      label: 'HOSTILE CHAIR REASSIGNMENT',
      subtitle: 'Meeting organizer permissions transferred.',
    };
  }

  if (stats.counterBaits >= 2 || (stats.counterBaits >= 1 && stats.flowBreaks >= 1)) {
    return {
      code: 'HR-500',
      label: 'READ LIKE A SLIDE DECK',
      subtitle: 'WorkLink notes weaponized against the call.',
    };
  }
  if (stats.flowBreaks >= 1) {
    return {
      code: 'HR-409',
      label: 'FLOW STATE TERMINATED',
      subtitle: 'Confidence streak shattered mid-sprint.',
    };
  }
  if (stats.killerAttackId && String(stats.killerAttackId).toLowerCase().includes('oven')) {
    return {
      code: 'HR-451',
      label: 'FRESH OUT OF THE KEYNOTE OVEN',
      subtitle: 'Fifty pounds of piping-hot compute delivered.',
    };
  }
  if (stats.grabsLanded >= 1 && String(stats.killerAttackId || '').toLowerCase().includes('grab')) {
    return {
      code: 'HR-410',
      label: 'TAKEN PERMANENTLY OFFLINE',
      subtitle: 'Zero one-on-ones. Zero survivors.',
    };
  }
  if (stats.healIntercepts >= 1) {
    return {
      code: 'HR-418',
      label: 'CAFFEINE PRIVILEGE REVOKED',
      subtitle: 'Micro-kitchen flask intercepted in neutral.',
    };
  }
  if (stats.guardBreaks >= 1) {
    return {
      code: 'HR-423',
      label: 'ROADMAP SHATTERED',
      subtitle: 'Defensive stance failed executive audit.',
    };
  }
  if (stats.rollCatches >= 2) {
    return {
      code: 'HR-429',
      label: 'EXCESSIVE PANIC-ROLLING',
      subtitle: 'Delayed chair cadence caught early dodge.',
    };
  }
  if (stats.exhaustions >= 2 || stats.exhaustedPunishes >= 1) {
    return {
      code: 'HR-402',
      label: 'STAMINA BANKRUPTCY',
      subtitle: 'Action economy depleted on the penthouse floor.',
    };
  }
  if (stats.bossDamageTaken === 0) {
    return {
      code: 'HR-200',
      label: 'ZERO-LATENCY OFFBOARDING',
      subtitle: 'Flawless severance. Leather jacket uncreased.',
    };
  }
  return {
    code: 'HR-204',
    label: 'HEADCOUNT OPTIMIZED',
    subtitle: 'Badge deactivated at speed of light.',
  };
}

/**
 * Compute an Executive Offboarding Grade (S+ / S / A / B / C) based on skill expression,
 * not raw spam (rewards roll-catches, heal intercepts, feints, flow breaks, low damage taken).
 */
export function computeExecutiveGrade(stats) {
  let score = 60;
  score += Math.min(20, stats.rollCatches * 10);
  score += Math.min(18, stats.healIntercepts * 12);
  score += Math.min(22, stats.counterBaits * 14);
  score += Math.min(16, stats.flowBreaks * 16);
  score += Math.min(14, stats.guardBreaks * 10);
  score += Math.min(12, stats.grabsLanded * 8);
  score += Math.min(10, stats.uniqueAttacksHit * 2.5);
  if (stats.bossDamageTaken === 0) score += 16;
  else if (stats.bossDamageTaken <= 150) score += 8;
  else if (stats.bossDamageTaken >= 550) score -= 12;
  if (stats.durationSec > 0 && stats.durationSec <= 28) score += 8;

  if (score >= 112) return { grade: 'S+', verdict: 'KEYNOTE LEGEND' };
  if (score >= 95) return { grade: 'S', verdict: 'SYNERGISTIC DOWNSIZING' };
  if (score >= 80) return { grade: 'A', verdict: 'EXCEEDS EXPECTATIONS' };
  if (score >= 66) return { grade: 'B', verdict: 'MEETS KPI TARGETS' };
  return { grade: 'C', verdict: 'NEEDS T5T ALIGNMENT' };
}

/**
 * Build a complete HR Severance Receipt (or Executive Transition Notice on Boss Defeat).
 */
export function buildSeveranceDossier(stats, { bossDefeated = false, nextEmployee = null, nextMorale = null } = {}) {
  const term = computeTerminationCode(stats, { bossDefeated });
  const gradeInfo = bossDefeated
    ? { grade: 'CEO', verdict: 'CHAIR REASSIGNED' }
    : computeExecutiveGrade(stats);

  // Market cap impact: firing an employee pumps $VRDT +3.6%..+6.8%; losing dips -8.4%!
  const stockPct = bossDefeated
    ? -8.4
    : Number((3.6 + Math.min(3.2, (stats.employeeIndex || 1) * 0.28 + (gradeInfo.grade.startsWith('S') ? 0.6 : 0))).toFixed(1));
  const marketCapBillions = Math.round(4200 * (stockPct / 100));

  const highlights = [];
  if (stats.rollCatches > 0) highlights.push(`${stats.rollCatches}× Roll-Catch`);
  if (stats.healIntercepts > 0) highlights.push(`${stats.healIntercepts}× Heal Snipe`);
  if (stats.counterBaits > 0) highlights.push(`${stats.counterBaits}× WorkLink Feint`);
  if (stats.flowBreaks > 0) highlights.push(`${stats.flowBreaks}× Flow Shattered`);
  if (stats.guardBreaks > 0) highlights.push(`${stats.guardBreaks}× Guard Break`);
  if (stats.grabsLanded > 0) highlights.push(`${stats.grabsLanded}× Pink-Slip Grab`);
  if (stats.exhaustions > 0) highlights.push(`${stats.exhaustions}× Stamina Break`);
  if (stats.slideDeckKOs > 0) highlights.push('Slide-Deck KO');
  if (stats.bossDamageTaken === 0 && !bossDefeated) highlights.push('Flawless');
  if (highlights.length === 0) highlights.push(bossDefeated ? 'CEO Overthrown' : 'Clean Severance');

  return {
    bossDefeated,
    employeeId: stats.employeeId,
    employeeIndex: stats.employeeIndex,
    employeeName: stats.employeeName,
    employeeFullName: stats.employeeFullName || stats.employeeName,
    employeeRole: stats.employeeRole || 'Employee',
    badgeNumber: stats.badgeNumber || `#${9400 + (stats.employeeIndex || 1)}`,
    durationSec: Number((stats.durationSec || 0).toFixed(1)),
    grade: gradeInfo.grade,
    verdict: gradeInfo.verdict,
    code: term.code,
    codeLabel: term.label,
    codeSubtitle: term.subtitle,
    stockDeltaPct: stockPct,
    marketCapDeltaB: marketCapBillions,
    highlights: highlights.slice(0, 4),
    killerAttackId: stats.killerAttackId || null,
    bossPhaseReached: stats.bossPhaseReached || 1,
    nextEmployeeName: nextEmployee?.name || null,
    nextMoraleTag: nextMorale?.tag || null,
    nextMoraleNote: nextMorale?.note || null,
    rawStats: { ...stats },
  };
}

export class ComposureEngine {
  constructor(options = {}) {
    this.eventBus = options.eventBus || options.bus || null;
    this._unsubs = [];
    this.ledger = [];
    this.callMorale = {
      pendingDelta: 0,
      pendingTag: null,
      pendingNote: null,
      pendingGrabAlert: false,
      streakFlawless: 0,
      phase2Witnessed: false,
    };
    this.current = null;
    this._chatCounter = 0;
    this._lastBarkTime = -99;

    if (this.eventBus) {
      this.attachEventBus(this.eventBus);
    }
  }

  resetRun() {
    this.ledger = [];
    this.callMorale = {
      pendingDelta: 0,
      pendingTag: null,
      pendingNote: null,
      pendingGrabAlert: false,
      streakFlawless: 0,
      phase2Witnessed: false,
    };
    this.current = null;
    this._lastBarkTime = -99;
  }

  /**
   * Begin tracking a fresh employee duel, injecting Cross-Call Morale inherited
   * from how the previous coworker fell!
   */
  beginFight(employeeMeta = {}, simTime = 0) {
    const tier = employeeMeta.tier || (employeeMeta.index <= 2 ? 'early' : employeeMeta.index <= 6 ? 'mid' : employeeMeta.index <= 8 ? 'late' : 'apex');
    const profile = getTierProfile(tier);
    const openingComposure = clamp(Math.round(this.callMorale.pendingDelta * (1 - profile.tiltResist * 0.55)), -40, 35);
    const openingNote = this.callMorale.pendingNote;
    const openingTag = this.callMorale.pendingTag;

    this.current = {
      employeeId: employeeMeta.id || 'emp-01-devon',
      employeeIndex: Number(employeeMeta.index ?? employeeMeta.order ?? 1),
      employeeName: employeeMeta.name || 'Devon',
      employeeFullName: employeeMeta.fullName || employeeMeta.name || 'Devon Park',
      employeeRole: employeeMeta.role || employeeMeta.title || 'Employee',
      badgeNumber: employeeMeta.badgeNumber || '#9482',
      tier,
      profile,
      trackedHp: Number(employeeMeta.hp ?? employeeMeta.maxHp ?? 300),
      trackedMaxHp: Math.max(1, Number(employeeMeta.maxHp ?? 300)),
      trackedFlasks: Number(employeeMeta.flasks ?? 1),
      startTime: simTime,
      lastTime: simTime,
      composure: openingComposure,
      state: this._classify(openingComposure, 1.0, 1),
      peakComposure: openingComposure,
      minComposure: openingComposure,
      inFlow: false,
      flowTimer: 0,
      consecutiveCleanDodges: 0,
      consecutiveEmpHits: 0,
      clutchTriggered: false,
      openingMoraleTag: openingTag,
      openingMoraleNote: openingNote,
      grabAlertBonus: this.callMorale.pendingGrabAlert,
      stats: {
        employeeId: employeeMeta.id || 'emp-01-devon',
        employeeIndex: Number(employeeMeta.index ?? employeeMeta.order ?? 1),
        employeeName: employeeMeta.name || 'Devon',
        employeeFullName: employeeMeta.fullName || employeeMeta.name || 'Devon Park',
        employeeRole: employeeMeta.role || employeeMeta.title || 'Employee',
        badgeNumber: employeeMeta.badgeNumber || '#9482',
        durationSec: 0,
        hitsLandedByBoss: 0,
        rollCatches: 0,
        healIntercepts: 0,
        counterBaits: 0,
        flowBreaks: 0,
        guardBreaks: 0,
        grabsLanded: 0,
        exhaustions: 0,
        exhaustedPunishes: 0,
        parriesLanded: 0,
        bossDamageTaken: 0,
        bossPhaseReached: 1,
        killerAttackId: null,
        slideDeckKOs: 0,
        activeSlideUntil: -99,
        uniqueAttacksHitSet: new Set(),
        uniqueAttacksHit: 0,
      },
    };

    // Consume pending morale for next wave
    this.callMorale.pendingDelta = 0;
    this.callMorale.pendingTag = null;
    this.callMorale.pendingNote = null;
    this.callMorale.pendingGrabAlert = false;

    if (openingNote) {
      this._emit('composure:morale_intro', {
        employeeId: this.current.employeeId,
        employeeName: this.current.employeeName,
        tag: openingTag,
        text: openingNote,
        openingComposure,
      });
      this._emitWorkLinkChat(this.current.employeeId, this.current.employeeName, this.current.employeeRole, openingNote, 'morale');
    }
    this._emitUpdate();
    return this.current;
  }

  _classify(composure, hpRatio = 1.0, flasks = 1) {
    if (hpRatio > 0 && hpRatio <= 0.25 && flasks <= 0) return COMPOSURE_STATES.CLUTCH;
    if (composure >= 45) return COMPOSURE_STATES.FLOW;
    if (composure <= -55) return COMPOSURE_STATES.TILTED;
    if (composure <= -28) return COMPOSURE_STATES.RATTLED;
    return COMPOSURE_STATES.COMPOSED;
  }

  /**
   * Step decay & clutch state each sim tick (60Hz or coarse).
   * Optionally writes clean readable flags onto `empState.visualFlags`!
   */
  step(dt, empState = null, simTime = null) {
    const c = this.current;
    if (!c) return null;
    const safeDt = Math.max(0, Math.min(0.1, Number(dt) || 0));
    if (simTime !== null) c.lastTime = simTime;
    else c.lastTime += safeDt;
    c.stats.durationSec = Math.max(0, c.lastTime - c.startTime);

    // Gentle drift back toward neutral composure (0) over time
    const decay = c.profile.decayRate * safeDt;
    if (c.composure > 0) c.composure = Math.max(0, c.composure - decay * 0.65);
    else if (c.composure < 0) c.composure = Math.min(0, c.composure + decay);

    const hpRatio = empState
      ? Number(empState.hp ?? 1) / Math.max(1, Number(empState.maxHp ?? 1))
      : c.trackedHp / Math.max(1, c.trackedMaxHp);
    const flasks = empState ? Number(empState.flasks ?? 1) : c.trackedFlasks;

    const prevState = c.state;
    c.state = this._classify(c.composure, hpRatio, flasks);
    c.inFlow = c.state === COMPOSURE_STATES.FLOW;
    if (c.inFlow) c.flowTimer += safeDt;

    if (c.state !== prevState) {
      this._onStateTransition(prevState, c.state, c.lastTime);
    }

    // Mirror onto empState.visualFlags if provided (zero Three.js dependency!)
    if (empState && empState.visualFlags) {
      empState.visualFlags.composure = Math.round(c.composure);
      empState.visualFlags.composureState = c.state;
      empState.visualFlags.flowState = c.inFlow;
      empState.visualFlags.tilted = c.state === COMPOSURE_STATES.TILTED || c.state === COMPOSURE_STATES.RATTLED;
      empState.visualFlags.clutch = c.state === COMPOSURE_STATES.CLUTCH;
    }

    return this.getSnapshot();
  }

  _onStateTransition(prevState, nextState, now) {
    const c = this.current;
    if (!c) return;
    if (nextState === COMPOSURE_STATES.FLOW && prevState !== COMPOSURE_STATES.FLOW) {
      const line = FLOW_LINES[this._chatCounter++ % FLOW_LINES.length];
      this._emit('composure:flow_entered', {
        employeeId: c.employeeId,
        employeeName: c.employeeName,
        composure: Math.round(c.composure),
        text: line,
      });
      this._emitWorkLinkChat(c.employeeId, c.employeeName, c.employeeRole, line, 'flow');
    } else if (nextState === COMPOSURE_STATES.TILTED && prevState !== COMPOSURE_STATES.TILTED) {
      if (now - this._lastBarkTime >= 4.0) {
        this._lastBarkTime = now;
        const line = TILT_LINES[this._chatCounter++ % TILT_LINES.length];
        this._emit('composure:tilted', {
          employeeId: c.employeeId,
          employeeName: c.employeeName,
          composure: Math.round(c.composure),
          text: line,
        });
        this._emitWorkLinkChat(c.employeeId, c.employeeName, c.employeeRole, line, 'tilted');
      }
    } else if (nextState === COMPOSURE_STATES.CLUTCH && !c.clutchTriggered) {
      c.clutchTriggered = true;
      this._emit('composure:clutch', {
        employeeId: c.employeeId,
        employeeName: c.employeeName,
        isNovice: c.profile.isNovice,
        text: c.profile.isNovice
          ? 'Zero flasks left—ONE MORE HIT, I CAN DO THIS!!'
          : 'No flasks left. Pure spacing.',
      });
    }
    this._emitUpdate();
  }

  _shiftComposure(rawDelta, { pierceResistance = false, reason = 'combat' } = {}) {
    const c = this.current;
    if (!c) return 0;
    let delta = rawDelta;
    if (delta < 0 && !pierceResistance) {
      delta = rawDelta * (1 - c.profile.tiltResist);
    } else if (delta > 0) {
      delta = rawDelta * c.profile.flowGainMult;
    }

    const wasInFlow = c.inFlow || c.composure >= 45;
    c.composure = clamp(c.composure + delta, -100, 100);
    c.peakComposure = Math.max(c.peakComposure, c.composure);
    c.minComposure = Math.min(c.minComposure, c.composure);

    // Check FLOW BROKEN! Huge rewarding moment for the Boss player!
    if (wasInFlow && rawDelta <= -24) {
      c.composure = Math.min(c.composure, -42);
      c.inFlow = false;
      c.state = COMPOSURE_STATES.RATTLED;
      c.stats.flowBreaks += 1;
      const line = FLOW_BROKEN_LINES[this._chatCounter++ % FLOW_BROKEN_LINES.length];
      this._emit('composure:flow_broken', {
        employeeId: c.employeeId,
        employeeName: c.employeeName,
        reason,
        bonusDamageMult: 1.15,
        extraStaggerSec: 0.45,
        overclockGain: 12,
        text: line,
      });
      this._emitWorkLinkChat(c.employeeId, c.employeeName, c.employeeRole, line, 'flow_broken');
    }

    this._emitUpdate();
    return delta;
  }

  // === EVENT HANDLERS (CALLED DIRECTLY OR VIA EVENT BUS) ===

  recordBossHitEmployee(info = {}) {
    const c = this.current;
    if (!c) return;
    c.consecutiveCleanDodges = 0;
    c.consecutiveEmpHits = 0;
    c.stats.hitsLandedByBoss += 1;
    const dmg = Math.max(0, Number(info.damageApplied ?? info.damage ?? 0));
    if (dmg > 0) c.trackedHp = Math.max(0, c.trackedHp - dmg);
    if (info.attackId) {
      c.stats.uniqueAttacksHitSet.add(info.attackId);
      c.stats.uniqueAttacksHit = c.stats.uniqueAttacksHitSet.size;
      c.stats.killerAttackId = info.attackId;
    }

    const outcome = String(info.outcome || info.reason || 'HIT').toUpperCase();
    if (info.isRollCatch || outcome === 'ROLL_CATCH') {
      c.stats.rollCatches += 1;
      this._shiftComposure(-30, { reason: 'roll_catch' });
    } else if (info.isHealIntercept || outcome === 'HEAL_INTERCEPT') {
      c.stats.healIntercepts += 1;
      this._shiftComposure(-36, { pierceResistance: true, reason: 'heal_intercept' });
    } else if (outcome === 'GRABBED') {
      c.stats.grabsLanded += 1;
      this._shiftComposure(-32, { reason: 'grab' });
    } else if (outcome === 'GUARD_BREAK') {
      c.stats.guardBreaks += 1;
      this._shiftComposure(-36, { pierceResistance: true, reason: 'guard_break' });
    } else if (outcome === 'EXHAUSTED_PUNISH') {
      c.stats.exhaustedPunishes += 1;
      this._shiftComposure(-26, { reason: 'exhausted_punish' });
    } else {
      this._shiftComposure(-14, { reason: 'hit' });
    }
  }

  recordWorkLinkFeint(info = {}) {
    const c = this.current;
    if (!c) return;
    c.stats.counterBaits += 1;
    // Counter-baits pierce even Maren/Gideon/Kyle mental resilience!
    this._shiftComposure(-40, { pierceResistance: true, reason: info.reason || 'worklink_feint' });
  }

  recordEmployeeDodge(info = {}) {
    const c = this.current;
    if (!c) return;
    if (info.isPanicRoll) {
      c.consecutiveCleanDodges = 0;
      this._shiftComposure(-6, { reason: 'panic_roll' });
    } else {
      c.consecutiveCleanDodges += 1;
      if (c.consecutiveCleanDodges >= 2) {
        this._shiftComposure(+14, { reason: 'clean_dodge_streak' });
      }
    }
  }

  recordEmployeeExhausted() {
    const c = this.current;
    if (!c) return;
    c.stats.exhaustions += 1;
    this._shiftComposure(-18, { reason: 'exhausted' });
  }

  recordEmployeeHealComplete(info = {}) {
    const c = this.current;
    if (!c) return;
    const healAmt = Number(info.healAmount ?? Math.round(c.trackedMaxHp * 0.45));
    c.trackedHp = Math.min(c.trackedMaxHp, c.trackedHp + Math.max(0, healAmt));
    c.trackedFlasks = info.flasksLeft !== undefined ? Number(info.flasksLeft) : Math.max(0, c.trackedFlasks - 1);
    this._shiftComposure(+18, { reason: 'heal_complete' });
  }

  recordEmployeeHealInterrupted(info = {}) {
    const c = this.current;
    if (!c) return;
    c.trackedFlasks = info.flasksLeft !== undefined ? Number(info.flasksLeft) : Math.max(0, c.trackedFlasks - 1);
    c.stats.healIntercepts += 1;
    this._shiftComposure(-34, { pierceResistance: true, reason: 'heal_intercept' });
  }

  recordEmployeeParry() {
    const c = this.current;
    if (!c) return;
    c.stats.parriesLanded += 1;
    this._shiftComposure(+36, { reason: 'parry' });
  }

  recordEmployeeHitBoss(info = {}) {
    const c = this.current;
    if (!c) return;
    c.stats.bossDamageTaken += Math.max(0, Number(info.damage ?? 0));
    c.consecutiveEmpHits += 1;
    this._shiftComposure(c.consecutiveEmpHits >= 2 ? +18 : +10, { reason: 'emp_hit_boss' });
  }

  recordBossPhase2() {
    const c = this.current;
    if (!c) return;
    c.stats.bossPhaseReached = 2;
    this.callMorale.phase2Witnessed = true;
    this._shiftComposure(c.profile.isNovice ? -42 : -22, { reason: 'phase2_ascension' });
  }

  recordIntimidationFlinch() {
    const c = this.current;
    if (!c) return;
    this._shiftComposure(-20, { reason: 'executive_intimidation' });
  }

  // Cross-system synergy with WorkLink Organizer Privileges (src/systems/organizer-privileges.js)!
  recordOrganizerMute() {
    const c = this.current;
    if (!c) return;
    this._shiftComposure(-14, { reason: 'organizer_mute_all' });
  }

  recordOrganizerSlide(simTime = null) {
    const c = this.current;
    if (!c) return;
    const now = simTime !== null ? simTime : c.lastTime;
    c.stats.activeSlideUntil = now + 5.0;
    this._shiftComposure(-16, { reason: 'organizer_keynote_slide' });
  }

  recordOrganizerRecordToggle(recording = true) {
    const c = this.current;
    if (!c || !recording) return;
    // Novices get stage fright when ● REC blinks on; veterans lock in!
    this._shiftComposure(c.profile.isNovice ? -14 : +10, { reason: 'organizer_recording' });
  }

  /**
   * Finalize current duel (Employee Defeated OR Boss Defeated), update Cross-Call
   * Morale for the next coworker, archive into the run HR Ledger, and emit the
   * ready-to-render HR Severance Dossier!
   */
  finishFight({ bossDefeated = false, killerAttackId = null, nextEmployee = null } = {}) {
    const c = this.current;
    if (!c) return null;
    if (killerAttackId) c.stats.killerAttackId = killerAttackId;
    if (!bossDefeated && c.lastTime <= c.stats.activeSlideUntil) {
      c.stats.slideDeckKOs += 1;
    }

    // Compute Cross-Call Morale for the NEXT employee watching on WorkLink!
    let nextMorale = null;
    if (!bossDefeated) {
      const s = c.stats;
      if (s.bossPhaseReached === 2) {
        this.callMorale.pendingDelta = +22;
        this.callMorale.pendingTag = 'GALVANIZED';
        this.callMorale.pendingNote = fmtTemplate(MORALE_ENTRANCE_LINES.phase2_galvanized, { prevName: c.employeeName });
      } else if (s.bossDamageTaken === 0) {
        this.callMorale.streakFlawless += 1;
        this.callMorale.pendingDelta = -22;
        this.callMorale.pendingTag = 'RATTLED';
        this.callMorale.pendingNote = fmtTemplate(MORALE_ENTRANCE_LINES.flawless_shock, { prevName: c.employeeName });
      } else if (s.grabsLanded >= 1 && String(s.killerAttackId || '').toLowerCase().includes('grab')) {
        this.callMorale.pendingDelta = -16;
        this.callMorale.pendingTag = 'GRAB-WARY';
        this.callMorale.pendingGrabAlert = true;
        this.callMorale.pendingNote = fmtTemplate(MORALE_ENTRANCE_LINES.grab_trauma, { prevName: c.employeeName });
      } else if (String(s.killerAttackId || '').toLowerCase().includes('oven')) {
        this.callMorale.pendingDelta = -18;
        this.callMorale.pendingTag = 'BAFFLED';
        this.callMorale.pendingNote = fmtTemplate(MORALE_ENTRANCE_LINES.oven_shock, { prevName: c.employeeName });
      } else if (s.flowBreaks >= 1) {
        this.callMorale.pendingDelta = -14;
        this.callMorale.pendingTag = 'CAUTIOUS';
        this.callMorale.pendingNote = fmtTemplate(MORALE_ENTRANCE_LINES.flow_broken_warning, { prevName: c.employeeName });
      } else if (s.durationSec > 0 && s.durationSec <= 25) {
        this.callMorale.pendingDelta = -16;
        this.callMorale.pendingTag = 'SPED-UP';
        this.callMorale.pendingNote = fmtTemplate(MORALE_ENTRANCE_LINES.speed_layoff, {
          prevName: c.employeeName,
          sec: Math.round(s.durationSec),
        });
      }
      if (this.callMorale.pendingTag) {
        nextMorale = { tag: this.callMorale.pendingTag, note: this.callMorale.pendingNote };
      }
    }

    const dossier = buildSeveranceDossier(c.stats, { bossDefeated, nextEmployee, nextMorale });
    this.ledger.push(dossier);
    this._emit('hr:severance_dossier', dossier);
    return dossier;
  }

  /**
   * Fair human behavioral modifiers consumable by ai-brain.js (NEVER violates
   * the >=135ms reaction delay floor and NEVER alters maxHp!).
   */
  getAIModifiers() {
    const c = this.current;
    if (!c) {
      return {
        composure: 0,
        state: COMPOSURE_STATES.COMPOSED,
        timingErrorMult: 1.0,
        panicRollDelta: 0.0,
        aggressionDelta: 0.0,
        greedDelta: 0.0,
      };
    }

    switch (c.state) {
      case COMPOSURE_STATES.TILTED:
        return {
          composure: Math.round(c.composure),
          state: c.state,
          timingErrorMult: c.profile.isNovice ? 1.22 : 1.12,
          panicRollDelta: c.profile.isNovice ? 0.16 : 0.06,
          aggressionDelta: -0.06,
          greedDelta: 0.05,
        };
      case COMPOSURE_STATES.RATTLED:
        return {
          composure: Math.round(c.composure),
          state: c.state,
          timingErrorMult: c.profile.isNovice ? 1.12 : 1.06,
          panicRollDelta: c.profile.isNovice ? 0.10 : 0.03,
          aggressionDelta: -0.03,
          greedDelta: 0.0,
        };
      case COMPOSURE_STATES.FLOW:
        return {
          composure: Math.round(c.composure),
          state: c.state,
          timingErrorMult: 0.88,
          panicRollDelta: -0.08,
          aggressionDelta: 0.08,
          greedDelta: -0.06,
        };
      case COMPOSURE_STATES.CLUTCH:
        return {
          composure: Math.round(c.composure),
          state: c.state,
          timingErrorMult: c.profile.isNovice ? 1.15 : 0.86,
          panicRollDelta: c.profile.isNovice ? -0.10 : -0.12,
          aggressionDelta: c.profile.isNovice ? 0.22 : 0.06,
          greedDelta: c.profile.isNovice ? 0.22 : -0.12,
        };
      default:
        return {
          composure: Math.round(c.composure),
          state: COMPOSURE_STATES.COMPOSED,
          timingErrorMult: 1.0,
          panicRollDelta: 0.0,
          aggressionDelta: 0.0,
          greedDelta: 0.0,
        };
    }
  }

  getSnapshot() {
    const c = this.current;
    if (!c) return null;
    return {
      employeeId: c.employeeId,
      employeeName: c.employeeName,
      composure: Math.round(c.composure),
      state: c.state,
      inFlow: c.inFlow,
      modifiers: this.getAIModifiers(),
      ledgerCount: this.ledger.length,
    };
  }

  getRunLedger() {
    return this.ledger.slice();
  }

  /**
   * Wire automatically to the studio EventBus (`src/contracts/events.js`).
   */
  attachEventBus(bus) {
    this.detachEventBus();
    this.eventBus = bus;
    if (!bus || typeof bus.on !== 'function') return;

    const sub = (evName, fn) => {
      const off = bus.on(evName, fn);
      if (typeof off === 'function') this._unsubs.push(off);
    };

    sub(EVENTS.RUN_STARTED, () => this.resetRun());
    sub(EVENTS.WAVE_STARTED, (p) => {
      const emp = p?.employee || p;
      const meta = emp?.def || emp || {};
      this.beginFight(
        {
          id: emp?.id || meta.id,
          index: emp?.index ?? meta.index ?? (p?.waveIndex != null ? p.waveIndex + 1 : 1),
          name: emp?.name || meta.name,
          fullName: emp?.fullName || meta.fullName,
          role: emp?.role || meta.role || meta.title,
          badgeNumber: meta.badgeNumber,
          tier: meta.tier,
          hp: emp?.hp ?? emp?.maxHp ?? meta.stats?.maxHp ?? meta.maxHp,
          maxHp: emp?.maxHp ?? meta.stats?.maxHp ?? meta.maxHp,
          flasks: emp?.flasks ?? meta.stats?.flasks ?? meta.flasks,
        },
        Number(p?.time ?? 0)
      );
    });
    sub(EVENTS.EMP_HIT, (p) => this.recordBossHitEmployee(p));
    sub(EVENTS.EMP_DODGE, (p) => this.recordEmployeeDodge(p));
    sub(EVENTS.EMP_EXHAUSTED, () => this.recordEmployeeExhausted());
    sub(EVENTS.EMP_HEAL_COMPLETE, (p) => this.recordEmployeeHealComplete(p));
    sub(EVENTS.EMP_HEAL_INTERRUPTED, (p) => this.recordEmployeeHealInterrupted(p));
    sub(EVENTS.EMP_PARRY, () => this.recordEmployeeParry());
    sub(EVENTS.BOSS_HIT, (p) => this.recordEmployeeHitBoss(p));
    sub(EVENTS.BOSS_PHASE_SHIFT_TRIGGERED, () => this.recordBossPhase2());
    sub(EVENTS.EMP_DEAD, (p) => this.finishFight({ bossDefeated: false, killerAttackId: p?.killerAttackId }));
    sub(EVENTS.BOSS_DEAD, () => this.finishFight({ bossDefeated: true }));
    sub('worklink:feinted', (p) => this.recordWorkLinkFeint(p));
    sub('employee:state', (p) => {
      if (p?.subtype === 'intimidation_flinch') this.recordIntimidationFlinch();
    });
    // Cross-system synergy with WorkLink Organizer Privileges (@7)
    sub('organizer:mute:start', () => this.recordOrganizerMute());
    sub('organizer:slide:start', (p) => this.recordOrganizerSlide(p?.time ?? null));
    sub('organizer:record:toggled', (p) => this.recordOrganizerRecordToggle(Boolean(p?.recording ?? p?.active ?? true)));
  }

  attach(bus) {
    return this.attachEventBus(bus);
  }

  detach() {
    return this.detachEventBus();
  }

  detachEventBus() {
    while (this._unsubs.length > 0) {
      const off = this._unsubs.pop();
      try { off(); } catch (_) { /* ignore */ }
    }
  }

  _emitWorkLinkChat(speakerId, speakerName, role, text, tag) {
    if (!text) return;
    this._emit(EVENTS.WORKLINK_CHAT_MSG, {
      speakerId,
      speakerName,
      role,
      text,
      tag,
    });
  }

  _emit(type, payload) {
    if (this.eventBus && typeof this.eventBus.emit === 'function') {
      this.eventBus.emit(type, payload);
    }
  }

  _emitUpdate() {
    const snap = this.getSnapshot();
    if (snap) this._emit('composure:update', snap);
  }
}

export function createComposureEngine(options = {}) {
  return new ComposureEngine(options);
}

export default ComposureEngine;
