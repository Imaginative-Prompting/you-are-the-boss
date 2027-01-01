/**
 * OVERCLOCKED: THE LAST ALL-HANDS
 * src/systems/replay-bridge.js — Pure Headless Campaign Replayability & Secret-Boss Roster Bridge
 *
 * Clean 5-line drop-in for `src/main.js` and `src/sim/game-engine.js` so EVERY Run 1–10+
 * escalation, Acting CEO Nemesis promotion, live Secret Boss A/B/C breach, WorkLink VOD
 * familiarity seed, Early Overclock threshold, Achievement toast, and Practice Mode isolation
 * fires live without duplicating `extras-hub.js` or bloating `main.js`.
 *
 * PURE ES2022 HEADLESS MODULE: ZERO Three.js imports, ZERO unguarded DOM/window access.
 */

import { EVENTS } from '../contracts/events.js';

export function normalizeCanonicalId(id) {
  if (id == null) return '';
  return String(id).trim().toLowerCase().replace(/-/g, '_');
}

const SECRET_BREACH_BANNERS = Object.freeze({
  emp_11_auditor: {
    banner: 'UNSCHEDULED AUDIT — QUINN HALE HAS JOINED THE CALL',
    chatSender: 'WorkLink Compliance',
    chatText: 'Quinn Hale (Chief Compliance Auditor) joined the meeting: "Subpoena issued for off-calendar physical offboarding."',
    color: '#ff5268',
  },
  emp_12_hank: {
    banner: 'FACILITIES LOCKDOWN — HANK (BUILDING OPS) BREACHING',
    chatSender: 'Building Operations',
    chatText: 'Hank Kowalski (18 yrs) cut elevator power: "You just voided the marble floor warranty."',
    color: '#f5b82e',
  },
  emp_13_kyle: {
    banner: 'TICKET #0001: WONTFIX — KYLE FROM QA UNMUTED',
    chatSender: 'Kyle (Night-Shift QA)',
    chatText: '1 other participant remaining: Kyle (QA) unmuted — "Let Me Lay Him Off."',
    color: '#00ffaa',
  },
});

/**
 * Parse replayability URL overrides safely (no-op in headless Node).
 */
export function parseReplayQuery(searchStr = null) {
  let raw = searchStr;
  if (raw === null) {
    try {
      raw = typeof globalThis !== 'undefined' && globalThis.location ? globalThis.location.search : '';
    } catch {
      raw = '';
    }
  }
  const params = new URLSearchParams(raw || '');
  const truthy = (k) => {
    const v = params.get(k);
    return v === '1' || v === 'true' || v === 'yes' || v === 'p1' || v === 'p2';
  };
  const runRaw = Number(params.get('run'));
  const practiceRaw = (params.get('practice') || '').toLowerCase();
  const phaseRaw = Number(params.get('phase'));

  return {
    run: Number.isFinite(runRaw) && runRaw >= 1 ? Math.floor(runRaw) : null,
    secret: params.get('secret') ? normalizeCanonicalId(params.get('secret')) : null,
    emp: params.get('emp') || null,
    practice: truthy('practice'),
    phase: practiceRaw === 'p2' || phaseRaw === 2 ? 2 : 1,
    unlockAll: truthy('unlockAll'),
  };
}

/**
 * Resolve an employee definition from `allEmployees` by numeric order, canonical snake_case,
 * hyphenated ID, or short name/alias.
 */
function findEmployeeDef(allEmployees, idOrAlias) {
  if (!Array.isArray(allEmployees) || !idOrAlias) return null;
  const raw = String(idOrAlias).trim();
  const num = Number(raw);
  if (Number.isFinite(num) && num >= 1) {
    const byIdx = allEmployees.find((e) => Number(e.index ?? e.order) === num);
    if (byIdx) return byIdx;
  }
  const norm = normalizeCanonicalId(raw);
  const direct = allEmployees.find(
    (e) =>
      normalizeCanonicalId(e.id) === norm ||
      normalizeCanonicalId(e.rawId) === norm ||
      normalizeCanonicalId(e.name) === norm
  );
  if (direct) return direct;

  // Alias map for short secret/role tokens
  const aliases = {
    quinn: 'emp_11_auditor',
    auditor: 'emp_11_auditor',
    secret_a: 'emp_11_auditor',
    hank: 'emp_12_hank',
    ops: 'emp_12_hank',
    facilities: 'emp_12_hank',
    secret_b: 'emp_12_hank',
    kyle: 'emp_13_kyle',
    qa: 'emp_13_kyle',
    boxhead: 'emp_13_kyle',
    secret_c: 'emp_13_kyle',
  };
  const mapped = aliases[norm];
  if (mapped) {
    return allEmployees.find((e) => normalizeCanonicalId(e.id) === mapped) || null;
  }
  return null;
}

/**
 * Create a fault-tolerant Campaign Replayability & Secret-Boss Roster Bridge.
 *
 * @param {object} opts
 * @param {any} opts.progression - ProgressionManager instance (@17)
 * @param {any} [opts.bus] - Canonical EventBus (@11)
 * @param {any} [opts.sim] - IntegratedGameController / GameEngine
 * @param {any} [opts.worklinkLearner] - WorkLinkLearning instance (@51)
 * @param {any} [opts.query] - Parsed query object (optional; auto-parsed if omitted)
 * @param {(sender: string, text: string, color?: string) => void} [opts.onChat]
 * @param {(text: string, color?: string, duration?: number) => void} [opts.onCallout]
 * @param {(ach: any) => void} [opts.onAchievement]
 * @param {boolean} [opts.attachDebug=true] - Attach window.__GAME_DEBUG__.progression on live instance
 */
export function createReplayBridge(opts = {}) {
  const progression = opts.progression || null;
  const bus = opts.bus || opts.sim?.bus || null;
  const sim = opts.sim || null;
  const query = opts.query || parseReplayQuery();
  const unsubs = [];

  const state = {
    active: false,
    practice: false,
    runNumber: 1,
    runPlan: null,
    usurperId: null,
    splicedSecrets: [],
    lastBriefing: null,
    achievementsThisRun: [],
    overclockThresholdRatio: 0.50,
    finished: false,
  };

  // 1. Wire ProgressionManager directly onto canonical EventBus & live window.__GAME_DEBUG__
  if (progression) {
    if (bus && typeof progression.attachEventBus === 'function') {
      try {
        progression.attachEventBus(bus);
      } catch (err) {
        console.warn('[ReplayBridge] attachEventBus failed:', err);
      }
    }
    if (opts.attachDebug !== false && typeof progression.attachDebugHooks === 'function') {
      try {
        progression.attachDebugHooks();
      } catch {
        // Safe no-op in headless Node
      }
    }
  }

  function emitChat(sender, text, color = '#00f080') {
    if (typeof opts.onChat === 'function') {
      try { opts.onChat(sender, text, color); } catch {}
    } else if (typeof sim?.onChat === 'function') {
      try { sim.onChat(sender, text, color); } catch {}
    }
  }

  function emitCallout(text, color = '#00ffdd', dur = 2.6) {
    if (typeof opts.onCallout === 'function') {
      try { opts.onCallout(text, color, dur); } catch {}
    } else if (typeof sim?.onCallout === 'function') {
      try { sim.onCallout(text, color, dur); } catch {}
    }
  }

  function getLearner() {
    return opts.worklinkLearner || sim?.worklinkLearner || null;
  }

  /**
   * Live-splice a newly triggered Secret Boss (Quinn, Hank, or Kyle) into the next
   * elevator slot of `sim.roster` without disrupting the current active fight!
   */
  function spliceSecretIntoSimRoster(secretId, reason = 'live_trigger', immediate = false) {
    const canon = normalizeCanonicalId(secretId);
    if (!canon || !sim || !Array.isArray(sim.allEmployees)) return false;

    const empDef = findEmployeeDef(sim.allEmployees, canon);
    if (!empDef) return false;

    if (!Array.isArray(sim.roster)) sim.roster = [];
    const alreadyInRoster = sim.roster.some((e) => normalizeCanonicalId(e.id) === canon);
    if (!alreadyInRoster) {
      const insertAt = immediate
        ? Math.max(0, Number(sim.waveIndex || 0))
        : Math.min(sim.roster.length, Number(sim.waveIndex ?? -1) + 1);
      sim.roster.splice(insertAt, 0, empDef);
      sim._railDirty = true;
    }

    if (!state.splicedSecrets.includes(canon)) {
      state.splicedSecrets.push(canon);
      const alert = SECRET_BREACH_BANNERS[canon];
      if (alert && !immediate) {
        emitCallout(alert.banner, alert.color, 3.0);
        emitChat(alert.chatSender, alert.chatText, alert.color);
      }
    }
    return true;
  }

  /**
   * Build and apply the active RunPlan (Runs 1–10+, Usurper, Scheduled Secrets,
   * Re-Org shuffle, Run 8 Early Overclock, or Practice Mode isolation).
   */
  function prepareRun({
    practice = false,
    startPhase = 1,
    runNumberOverride = null,
    forcedSecret = null,
    opponentId = null,
  } = {}) {
    state.practice = Boolean(practice);
    state.splicedSecrets = [];
    state.achievementsThisRun = [];
    state.finished = false;
    state.overclockThresholdRatio = 0.50;

    if (practice) {
      state.active = true;
      state.usurperId = null;
      const targetId = opponentId || query.secret || query.emp || 'emp_01_devon';
      if (progression && typeof progression.startPractice === 'function') {
        progression.startPractice({
          startPhase: startPhase === 2 ? 2 : 1,
          opponentId: targetId,
          targetEmployeeId: targetId,
        });
      }
      if (sim) {
        if (sim.runConfig) {
          sim.runConfig.practice = true;
          sim.runConfig.bossInvincible = true;
          sim.runConfig.startPhase = startPhase === 2 ? 2 : 1;
        }
        // In Practice Mode, ensure the requested opponent (including Secrets A/B/C) is selectable in sim.roster
        const requested = findEmployeeDef(sim.allEmployees, targetId);
        if (requested && Array.isArray(sim.roster)) {
          if (!sim.roster.some((e) => normalizeCanonicalId(e.id) === normalizeCanonicalId(requested.id))) {
            sim.roster = [requested, ...sim.roster];
            sim._railDirty = true;
          }
        }
      }
      return { mode: 'PRACTICE', startPhase, opponentId: targetId };
    }

    // Campaign Mode
    state.active = true;
    const effectiveForcedSecret = forcedSecret || query.secret || null;
    const effectiveRunOverride = runNumberOverride ?? query.run ?? null;

    let briefing = null;
    let plan = null;
    if (progression) {
      if (typeof progression.exitPractice === 'function') progression.exitPractice();
      if (typeof progression.startRun === 'function') {
        briefing = progression.startRun({
          runNumberOverride: effectiveRunOverride,
          forcedSecret: effectiveForcedSecret,
        });
      }
      const runNum = briefing?.runNumber ?? progression.getEffectiveRunNumber?.() ?? effectiveRunOverride ?? 1;
      state.runNumber = runNum;
      plan = typeof progression.buildRunPlan === 'function'
        ? progression.buildRunPlan(runNum, progression.getSave?.())
        : (briefing?.runPlan || null);
    } else {
      state.runNumber = effectiveRunOverride || 1;
    }

    state.runPlan = plan;
    state.lastBriefing = briefing;
    state.usurperId = plan?.usurperId || briefing?.nemesisEmployeeId || null;
    state.overclockThresholdRatio = Number(plan?.overclockThresholdRatio ?? 0.50);

    // Sync ordered roster (including Run 3 Quinn, Run 4 Reorg, Run 6 Hank, Run 10 Kyle!) into sim.roster
    if (sim && Array.isArray(sim.allEmployees) && sim.allEmployees.length > 0) {
      const rosterIds =
        (typeof progression?.getCurrentRunRoster === 'function' && progression.getCurrentRunRoster()) ||
        briefing?.roster ||
        plan?.rosterOrder ||
        [];

      if (rosterIds.length > 0) {
        const mapped = [];
        const seen = new Set();
        for (const id of rosterIds) {
          const def = findEmployeeDef(sim.allEmployees, id);
          if (def) {
            const key = normalizeCanonicalId(def.id);
            if (!seen.has(key)) {
              seen.add(key);
              mapped.push(def);
            }
          }
        }
        if (mapped.length > 0) {
          sim.roster = mapped;
          sim._railDirty = true;
        }
      }

      // If URL explicitly requests ?secret=emp_11_auditor (etc.), put them first so QA & players see them immediately
      if (effectiveForcedSecret) {
        spliceSecretIntoSimRoster(effectiveForcedSecret, 'url_override', true);
      }

      if (sim.runConfig) {
        sim.runConfig.practice = false;
        sim.runConfig.bossInvincible = false;
        sim.runConfig.runNumber = state.runNumber;
        sim.runConfig.overclockThresholdRatio = state.overclockThresholdRatio;
      }
    }

    // Announce Run 2+ escalation twist on WorkLink chat & banner!
    if (plan && state.runNumber >= 2) {
      const title = plan.runEventTitle || `RUN ${state.runNumber}`;
      const summary = plan.runEventSummary || '';
      emitCallout(`RUN ${state.runNumber} · ${title.toUpperCase()}`, '#ffd452', 2.8);
      if (summary) emitChat('WorkLink Briefing', summary, '#ffd452');
    }

    return {
      mode: 'CAMPAIGN',
      runNumber: state.runNumber,
      runPlan: plan,
      rosterCount: sim?.roster?.length ?? 0,
      usurperId: state.usurperId,
      overclockThresholdRatio: state.overclockThresholdRatio,
    };
  }

  /**
   * Apply per-employee Run modifiers when an employee steps off the elevator:
   *  - Acting CEO Nemesis golden title & opener bark (Run 2+ conqueror!)
   *  - Run 2 VOD Review & Run 7/9 Career Counter familiarity seeding into WorkLinkLearning!
   */
  function applyFightModifiers(employee) {
    if (!employee || state.practice || !progression) return null;
    const mods = typeof progression.getEmployeeRunModifiers === 'function'
      ? progression.getEmployeeRunModifiers(employee.id, state.runNumber)
      : null;
    if (!mods) return null;

    if (mods.isActingCeo) {
      employee.isActingCeo = true;
      if (employee.role && !String(employee.role).startsWith('ACTING CEO')) {
        employee.role = `ACTING CEO · ${employee.role}`;
      }
      if (employee.def?.ai && typeof employee.def.ai.aggression === 'number') {
        employee.def.ai.aggression = Math.min(0.95, employee.def.ai.aggression + 0.08);
      }
      emitCallout(`ACTING CEO REMATCH — ${String(employee.name || '').toUpperCase()}`, '#ffd452', 2.6);
      emitChat(
        `${employee.name} [ACTING CEO]`,
        mods.actingCeoPatch?.openerBark || "My turn in the executive chair. Let's review your severance.",
        '#ffd452'
      );
    }

    // Seed VOD / Career Counter familiarity fairly into WorkLinkLearning
    const learner = getLearner();
    const seedMap = mods.worklinkSeedFamiliarity || {};
    if (learner && seedMap && typeof seedMap === 'object') {
      for (const [atkId, famBoost] of Object.entries(seedMap)) {
        if (!atkId || !(famBoost > 0)) continue;
        try {
          if (typeof learner.seedFamiliarity === 'function') {
            learner.seedFamiliarity(atkId, famBoost);
          } else if (typeof learner.observeBossAttack === 'function') {
            const reps = Math.max(1, Math.round(famBoost * 6));
            for (let i = 0; i < reps; i++) {
              learner.observeBossAttack({ id: atkId, elapsed: 0.35, windupSec: 0.45, outcome: 'DODGED_IFRAMES' });
            }
          }
        } catch {
          // Isolate learner API differences
        }
      }
    }

    return mods;
  }

  /**
   * Finalize Campaign victory or defeat cleanly (persists localStorage, sets Nemesis, increments Run #).
   * Safe no-op in Practice Mode!
   */
  function finishCampaign(outcome, extra = {}) {
    if (state.practice || state.finished || !progression) return null;
    state.finished = true;
    const defeatedById = extra.defeatedById || extra.killerId || sim?.employee?.id || null;
    if (typeof progression.finishRun === 'function') {
      return progression.finishRun(outcome, { ...extra, defeatedById });
    }
    return null;
  }

  // Subscribe to canonical EventBus lifecycle & live secret/achievement triggers
  if (bus && typeof bus.on === 'function') {
    unsubs.push(
      bus.on(EVENTS.SECRET_TRIGGERED, (payload) => {
        if (state.practice) return;
        const empId = payload?.employeeId || payload?.secretId;
        if (empId) spliceSecretIntoSimRoster(empId, payload?.reason || 'event_bus', false);
      })
    );

    unsubs.push(
      bus.on(EVENTS.ACHIEVEMENT_UNLOCKED, (payload) => {
        if (!payload?.id) return;
        state.achievementsThisRun.push(payload.id);
        emitCallout(`Q4 KPI UNLOCKED: ${payload.title || payload.id}`, '#00ff99', 2.4);
        if (typeof opts.onAchievement === 'function') {
          try { opts.onAchievement(payload); } catch {}
        }
      })
    );

    unsubs.push(
      bus.on(EVENTS.WAVE_STARTED, (payload) => {
        if (payload?.employee) applyFightModifiers(payload.employee);
      })
    );

    unsubs.push(
      bus.on(EVENTS.BOSS_DEAD, (payload) => {
        finishCampaign('defeat', { defeatedById: payload?.killerId || sim?.employee?.id });
      })
    );

    unsubs.push(
      bus.on(EVENTS.RUN_ENDED, (payload) => {
        if (payload?.victory) finishCampaign('victory', payload);
        else if (payload?.defeatedBy) finishCampaign('defeat', { defeatedById: payload.defeatedBy });
      })
    );
  }

  if (progression && typeof progression.on === 'function') {
    unsubs.push(
      progression.on('secret:triggered', (payload) => {
        if (state.practice) return;
        const empId = payload?.employeeId || payload?.id;
        if (empId) spliceSecretIntoSimRoster(empId, payload?.reason || 'progression_live', false);
      })
    );
  }

  return {
    prepareRun,
    applyFightModifiers,
    spliceSecretIntoSimRoster,
    finishCampaign,
    getOverclockThresholdRatio: () => state.overclockThresholdRatio,
    getTelemetry() {
      const qaSnap = progression?.getQASnapshot?.() || null;
      return {
        active: state.active,
        practice: state.practice,
        runNumber: state.runNumber,
        runEventId: state.runPlan?.runEventId || null,
        runEventTitle: state.runPlan?.runEventTitle || null,
        usurperId: state.usurperId,
        overclockThresholdRatio: state.overclockThresholdRatio,
        splicedSecrets: [...state.splicedSecrets],
        achievementsThisRun: [...state.achievementsThisRun],
        progression: qaSnap,
      };
    },
    destroy() {
      for (const off of unsubs) {
        try { off(); } catch {}
      }
      unsubs.length = 0;
    },
  };
}

export default createReplayBridge;
