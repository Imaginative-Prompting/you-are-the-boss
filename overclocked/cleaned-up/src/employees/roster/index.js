/**
 * Fault-Tolerant Employee Roster Registry & Run 1–10+ Selector
 * ------------------------------------------------------------
 * Pure headless ES Module (ZERO Three.js, ZERO DOM, deterministic).
 *
 * Responsibilities:
 * 1. Fault-tolerantly loads all 13 employee plugins (`emp-01-devon.js`..`emp-13-kyle.js`)
 *    inside try/catch with graceful fallback stubs so a single broken plugin never
 *    white-screens index.html or crashes headless balance sims.
 * 2. Normalizes IDs defensively across hyphens ('emp-01-devon'), underscores
 *    ('emp_01_devon'), numeric order (1..13), and short names ('devon').
 * 3. Applies Run 1-10+ `runOverrides`, RunPlan schedules, Secret A/B/C triggers,
 *    and the Run 2+ "Acting CEO" Nemesis promotion — STRICTLY ENFORCING ZERO HP
 *    INFLATION across runs (escalation via Inner moves, tactics, and learning only!).
 */

import { adaptEmployeeDef, normalizeEmployeeId } from '../ai-brain.js';

export const EMPLOYEE_MODULES = Object.freeze([
  { index: 1, id: 'emp_01_devon', slug: 'emp-01-devon', file: './emp-01-devon.js', secret: false },
  { index: 2, id: 'emp_02_chloe', slug: 'emp-02-chloe', file: './emp-02-chloe.js', secret: false },
  { index: 3, id: 'emp_03_marcus', slug: 'emp-03-marcus', file: './emp-03-marcus.js', secret: false },
  { index: 4, id: 'emp_04_priya', slug: 'emp-04-priya', file: './emp-04-priya.js', secret: false },
  { index: 5, id: 'emp_05_toby', slug: 'emp-05-toby', file: './emp-05-toby.js', secret: false },
  { index: 6, id: 'emp_06_elena', slug: 'emp-06-elena', file: './emp-06-elena.js', secret: false },
  { index: 7, id: 'emp_07_darius', slug: 'emp-07-darius', file: './emp-07-darius.js', secret: false },
  { index: 8, id: 'emp_08_sora', slug: 'emp-08-sora', file: './emp-08-sora.js', secret: false },
  { index: 9, id: 'emp_09_gideon', slug: 'emp-09-gideon', file: './emp-09-gideon.js', secret: false },
  { index: 10, id: 'emp_10_maren', slug: 'emp-10-maren', file: './emp-10-maren.js', secret: false },
  { index: 11, id: 'emp_11_auditor', slug: 'emp-11-auditor', file: './emp-11-auditor.js', secret: true },
  { index: 12, id: 'emp_12_hank', slug: 'emp-12-hank', file: './emp-12-hank.js', secret: true },
  { index: 13, id: 'emp_13_kyle', slug: 'emp-13-kyle', file: './emp-13-kyle.js', secret: true },
]);

function createFallbackEmployee(entry) {
  return adaptEmployeeDef({
    id: entry.id,
    index: entry.index,
    isSecret: entry.secret,
    name: entry.slug.split('-').pop(),
    role: 'Verdant Employee',
    tenure: `${entry.index} yrs`,
    forcesPhase2: entry.index === 10 || entry.index === 13,
    stats: {
      maxHp: 280 + Math.min(10, entry.index) * 16,
      maxStamina: 100,
      flasks: entry.index <= 2 ? 1 : entry.index <= 6 ? 2 : 3,
      flaskDuration: 1.70,
      flaskHealAt: 0.50,
      flaskHealFraction: 0.45,
    },
    ai: {
      perceptionDelay: Math.max(0.145, 0.32 - entry.index * 0.017),
      learningWeight: Math.min(1.0, 0.1 + entry.index * 0.09),
    },
  });
}

/**
 * Apply Run N overrides & optional Acting CEO Nemesis promotion cleanly.
 * Strictly strips any `maxHp` inflation to enforce the core fairness pillar!
 */
export function buildEmployeeVariant(baseDef, opts = {}) {
  const runNumber = Math.max(1, Number(opts.runNumber ?? 1));
  const isActingCeo = Boolean(opts.isActingCeo);
  const adapted = adaptEmployeeDef(baseDef);

  // Clone mutable nested objects cleanly
  const stats = { ...adapted.stats };
  const defense = { ...adapted.defense };
  const ai = { ...adapted.ai };
  const attacks = adapted.attacks.map((a) => ({ ...a }));
  const visual = { ...adapted.visual };
  const dialogue = { ...adapted.dialogue };

  // Apply cumulative runOverrides for thresholds <= runNumber (WITHOUT maxHp inflation!)
  const overrides = adapted.runOverrides || {};
  const numericThresholds = Object.keys(overrides)
    .map((k) => Number(k))
    .filter((n) => Number.isFinite(n) && n <= runNumber)
    .sort((a, b) => a - b);

  const appliedNotes = [];
  for (const th of numericThresholds) {
    const patch = overrides[String(th)] || overrides[th];
    if (!patch || typeof patch !== 'object') continue;
    if (patch.note) appliedNotes.push(patch.note);

    if (patch.aiPatch && typeof patch.aiPatch === 'object') {
      Object.assign(ai, patch.aiPatch);
    }
    if (patch.defensePatch && typeof patch.defensePatch === 'object') {
      Object.assign(defense, patch.defensePatch);
    }
    if (patch.statsPatch && typeof patch.statsPatch === 'object') {
      // STRICT FAIRNESS GUARD: never inflate maxHp across runs!
      const { maxHp: _ignoredHp, ...safeStats } = patch.statsPatch;
      Object.assign(stats, safeStats);
    }
    if (Array.isArray(patch.extraAttacks)) {
      for (const extra of patch.extraAttacks) {
        if (extra && extra.id && !attacks.some((a) => a.id === extra.id)) {
          attacks.push({ ...extra });
        }
      }
    }
  }

  // Enforce human perception floor (>= 135ms)
  if (ai.perceptionDelay !== undefined) {
    ai.perceptionDelay = Math.max(0.135, ai.perceptionDelay);
    ai.reactionDelaySec = ai.perceptionDelay;
    ai.reactionDelayMs = Math.round(ai.perceptionDelay * 1000);
  }

  // Acting CEO Nemesis promotion (previous run's victor returns wearing Jett's spare leather jacket!)
  let title = adapted.title;
  if (isActingCeo) {
    title = `ACTING CEO (${adapted.title})`;
    stats.flasks = Math.min(5, (stats.flasks || 2) + 1);
    ai.aggression = Math.min(0.95, (ai.aggression || 0.6) + 0.10);
    ai.learningWeight = Math.min(1.0, (ai.learningWeight || 0.5) + 0.12);
    ai.perceptionDelay = Math.max(0.135, (ai.perceptionDelay || 0.22) - 0.015);
    ai.reactionDelaySec = ai.perceptionDelay;
    ai.reactionDelayMs = Math.round(ai.perceptionDelay * 1000);
    visual.wearingSpareJacket = true;
    visual.actingCeoBadge = true;
    if (overrides.nemesis?.aiPatch) Object.assign(ai, overrides.nemesis.aiPatch);
  }

  return adaptEmployeeDef({
    ...adapted,
    title,
    role: title,
    isActingCeo,
    appliedRunNumber: runNumber,
    appliedRunNotes: appliedNotes,
    maxHp: stats.maxHp,
    maxStamina: stats.maxStamina,
    flasks: stats.flasks,
    stats,
    defense,
    ai,
    attacks,
    moves: attacks,
    visual,
    dialogue,
  });
}

export class EmployeeRosterRegistry {
  constructor() {
    /** @type {Map<string, object>} canonical underscore ID -> adapted EmployeeDef */
    this._byCanonicalId = new Map();
    /** @type {Map<number, object>} index 1..13 -> adapted EmployeeDef */
    this._byIndex = new Map();
    /** @type {Array<{source: string, error: string}>} */
    this.loadErrors = [];
    this.loaded = false;
  }

  register(rawDef, source = 'inline') {
    try {
      const adapted = adaptEmployeeDef(rawDef);
      const canon = normalizeEmployeeId(adapted.id);
      this._byCanonicalId.set(canon, adapted);
      this._byIndex.set(adapted.index, adapted);
      return adapted;
    } catch (err) {
      this.loadErrors.push({ source, error: String(err?.message || err) });
      return null;
    }
  }

  /**
   * Fault-tolerantly load all 13 roster modules.
   */
  async loadAll() {
    const results = await Promise.all(
      EMPLOYEE_MODULES.map(async (entry) => {
        try {
          const mod = await import(entry.file);
          const raw = mod.default || mod.employeeDef || mod.employee || mod.EMPLOYEE;
          if (!raw) throw new Error(`No default/employeeDef export in ${entry.file}`);
          const adapted = this.register(raw, entry.file);
          if (!adapted) throw new Error(`Normalization failed for ${entry.file}`);
          return adapted;
        } catch (err) {
          this.loadErrors.push({ source: entry.file, error: String(err?.message || err) });
          const fallback = createFallbackEmployee(entry);
          this.register(fallback, `${entry.file}:fallback`);
          return fallback;
        }
      })
    );
    this.loaded = true;
    return results;
  }

  /**
   * Look up by underscore ID ('emp_01_devon'), hyphen slug ('emp-01-devon'),
   * numeric index (1..13 or '1'), or first name ('devon', 'kyle', 'quinn', 'auditor').
   */
  get(key) {
    if (key === null || key === undefined) return null;
    if (typeof key === 'number' || /^\d+$/.test(String(key).trim())) {
      return this._byIndex.get(Number(key)) || null;
    }
    const norm = normalizeEmployeeId(key);
    if (this._byCanonicalId.has(norm)) return this._byCanonicalId.get(norm);

    // Partial match by first name / slug tail
    for (const def of this._byCanonicalId.values()) {
      if (
        normalizeEmployeeId(def.name) === norm ||
        normalizeEmployeeId(def.id).endsWith(`_${norm}`)
      ) {
        return def;
      }
    }
    return null;
  }

  getById(id) {
    return this.get(id);
  }

  getByOrder(order) {
    return this._byIndex.get(Number(order)) || null;
  }

  getMainLadder() {
    return Array.from(this._byIndex.values())
      .filter((e) => !e.isSecret)
      .sort((a, b) => a.index - b.index);
  }

  /** Alias expected by src/sim/game-engine.js */
  listMain() {
    return this.getMainLadder();
  }

  getSecrets() {
    return Array.from(this._byIndex.values())
      .filter((e) => e.isSecret)
      .sort((a, b) => a.index - b.index);
  }

  listAll() {
    return Array.from(this._byIndex.values()).sort((a, b) => a.index - b.index);
  }

  size() {
    return this._byCanonicalId.size;
  }

  /**
   * Build the ordered, run-adapted employee lineup for a Campaign or Practice run!
   * Supports RunPlan from src/core/progression.js (@17) AND standalone calls from @11/@96.
   */
  buildRunLineup(opts = {}) {
    const runNumber = Math.max(1, Number(opts.runNumber ?? opts.runPlan?.runNumber ?? 1));
    const plan = opts.runPlan || null;
    const usurperId = normalizeEmployeeId(opts.lastDefeatedBy || plan?.usurperId || '');
    const practiceEmp = opts.practiceEmployeeId ? this.get(opts.practiceEmployeeId) : null;

    if (practiceEmp) {
      return [buildEmployeeVariant(practiceEmp, { runNumber, isActingCeo: false })];
    }

    // Start from RunPlan rosterOrder if provided (e.g. Run 4 Flat-Org Reorg!), else standard 1..10
    let baseList;
    if (Array.isArray(plan?.rosterOrder) && plan.rosterOrder.length > 0) {
      baseList = plan.rosterOrder.map((id) => this.get(id)).filter(Boolean);
    } else {
      baseList = this.getMainLadder();
    }

    // Run 2+ Acting CEO Nemesis: whoever beat you last run hijacks Slot #2 if they are later in the ladder!
    if (runNumber >= 2 && usurperId) {
      const uIdx = baseList.findIndex((e) => normalizeEmployeeId(e.id) === usurperId);
      if (uIdx > 1) {
        const [usurper] = baseList.splice(uIdx, 1);
        baseList.splice(1, 0, usurper);
      }
    }

    // Inject scheduled milestone secrets from RunPlan (Run 3 Auditor, Run 6 Hank, Run 10 Kyle!)
    const scheduled = Array.isArray(plan?.scheduledSecrets) ? plan.scheduledSecrets : [];
    const withSecrets = [...baseList];
    // Insert from highest afterFightIndex downward so indices stay stable
    const sortedSecrets = [...scheduled].sort((a, b) => (b.afterFightIndex ?? 0) - (a.afterFightIndex ?? 0));
    for (const s of sortedSecrets) {
      const secretDef = this.get(s.employeeId);
      if (!secretDef) continue;
      if (withSecrets.some((e) => normalizeEmployeeId(e.id) === normalizeEmployeeId(secretDef.id))) continue;
      const insertAt = Math.min(withSecrets.length, Math.max(0, Number(s.afterFightIndex ?? withSecrets.length)));
      withSecrets.splice(insertAt, 0, secretDef);
    }

    // Also handle standalone Run 3/6/10 secret scheduling if no RunPlan was supplied
    if (!plan) {
      if (runNumber === 3 && this.get(11)) {
        withSecrets.splice(Math.min(3, withSecrets.length), 0, this.get(11));
      } else if (runNumber === 6 && this.get(12)) {
        withSecrets.splice(Math.min(5, withSecrets.length), 0, this.get(12));
      } else if (runNumber >= 10 && this.get(13)) {
        withSecrets.push(this.get(13));
      }
    }

    return withSecrets.map((def) =>
      buildEmployeeVariant(def, {
        runNumber,
        isActingCeo: Boolean(usurperId && normalizeEmployeeId(def.id) === usurperId),
      })
    );
  }

  /**
   * Evaluate mid-run behavioral Secret Triggers (Secret A Auditor, Secret B Hank, Secret C Kyle).
   * Returns an adapted EmployeeDef to inject next, or null if none triggered.
   */
  checkDynamicSecretTrigger(telemetry = {}, alreadyEncounteredIds = new Set()) {
    const seen = new Set(Array.from(alreadyEncounteredIds).map(normalizeEmployeeId));

    // Secret A: Compliance Auditor (Quinn Hale) — >= 4 grabs landed OR >= 5 grab attempts
    if (!seen.has('emp_11_auditor')) {
      const grabsLanded = Number(telemetry.grabsLanded ?? 0);
      const grabAttempts = Number(telemetry.grabAttempts ?? 0);
      if (grabsLanded >= 4 || grabAttempts >= 5) {
        const def = this.get(11);
        if (def) return { reason: 'Too many grabs in one run. Compliance is auditing you.', employee: buildEmployeeVariant(def, { runNumber: telemetry.runNumber ?? 1 }) };
      }
    }

    // Secret B: Hank, Building Ops — >= 60% arena destruction OR >= 3 major fixtures smashed
    if (!seen.has('emp_12_hank')) {
      const wreckRatio = Number(telemetry.destructionRatio ?? 0);
      const fixtures = Number(telemetry.majorFixturesDestroyed ?? 0);
      if (wreckRatio >= 0.60 || fixtures >= 3) {
        const def = this.get(12);
        if (def) return { reason: 'Too much of the office smashed. Building Ops is here.', employee: buildEmployeeVariant(def, { runNumber: telemetry.runNumber ?? 1 }) };
      }
    }

    // Secret C: Kyle from QA — QA Dev-Kit Easter egg OR post-victory mastery after Maren
    if (!seen.has('emp_13_kyle')) {
      if (telemetry.qaDevkitSmashed || telemetry.forceKyleClimax) {
        const def = this.get(13);
        if (def) return { reason: telemetry.qaDevkitSmashed ? 'You smashed the QA dev kit. QA is here.' : 'You beat the co-founder. QA wants a run.', employee: buildEmployeeVariant(def, { runNumber: telemetry.runNumber ?? 1 }) };
      }
    }

    return null;
  }
}

export async function loadEmployeeRoster() {
  const registry = new EmployeeRosterRegistry();
  await registry.loadAll();
  return registry;
}

export default EmployeeRosterRegistry;
