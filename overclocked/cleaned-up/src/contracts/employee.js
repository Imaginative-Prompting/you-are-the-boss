/**
 * Employee Roster & Human-Like Soulslike AI Contract.
 * PURE JS — ZERO Three.js, ZERO DOM imports!
 *
 * Every employee plugin in src/employees/roster/emp-XX-*.js exports a default (or `employee`)
 * EmployeeDefinition matching this schema.
 */

/**
 * @typedef {Object} EmployeeMove
 * @property {string} id
 * @property {string} name
 * @property {'light' | 'heavy' | 'lunge' | 'ranged' | 'parry' | 'mine' | 'special'} kind
 * @property {number} range - max effective reach (meters)
 * @property {number} windupSec
 * @property {number} activeSec
 * @property {number} recoverySec
 * @property {number} damage
 * @property {number} poiseDamage
 * @property {number} staminaCost
 * @property {number} [cooldownSec]
 * @property {boolean} [isCombo]
 * @property {number} [maxChain] - how many hits they may swing when greedy!
 * @property {string} [animId]
 */

/**
 * @typedef {Object} EmployeeAIProfile
 * @property {number} skillTier - 1 (intern) to 10 (co-founder / QA speedrunner)
 * @property {number} reactionDelaySec - REAL human visual reaction delay (0.34s intern -> 0.14s legend; NEVER 0 / NO input reading!)
 * @property {number} dodgeAccuracy - 0.35..0.95 timing quality on standard telegraphs
 * @property {number} delayVulnerability - 0.0..1.0 how easily caught by delayed roll-catch swings!
 * @property {number} panicRollTendency - 0.0..1.0 chance to spam multiple dodges & blow stamina
 * @property {number} greedTendency - 0.0..1.0 chance to over-commit extra hits during boss recovery
 * @property {number} oneTrickBias - 0.0..1.0 tendency to lean heavily on signature move
 * @property {number} blockTendency - 0.0..1.0 tendency to turtle behind shield (vulnerable to grabs!)
 * @property {number} parrySkill - 0.0..1.0 ability to parry predictable light swings
 * @property {number} healThreshold - HP ratio (e.g. 0.45) where they back off to drink espresso flask
 * @property {number} healDiscipline - 0.0..1.0 (low = predictable heal in bad spacing; high = fake-heal bait!)
 * @property {number} learningRate - 0.0..1.0 how strongly they leverage WorkLink call observations
 * @property {number} feintSusceptibility - 0.0..1.0 how strongly they bite on boss windup feints
 * @property {number} preferredRange - ideal combat distance (meters)
 * @property {number} aggression - 0.0..1.0 pressure rate
 * @property {string} primaryFlaw - readable design tag e.g. 'panic_roller', 'greedy_punisher', 'one_trick', 'heal_fisher', 'shield_turtle'
 */

/**
 * @typedef {Object} EmployeeVisualProfile
 * @property {string} outfitStyle - e.g. 'intern_hoodie', 'ux_turtleneck', 'security_tactical', 'box_head_qa'
 * @property {string} primaryColor - hex
 * @property {string} accentColor - hex
 * @property {string} hairColor - hex
 * @property {string} weaponType - 'lanyard_whip' | 'stylus_rapier' | 'dual_blades' | 'server_halberd' | 'greatshield_spear' | 'twinblades' | 'katana' | 'scythe' | 'greatsword' | 'twin_spear' | 'red_tape_hammer' | 'floor_buffer' | 'dual_keyboards'
 * @property {string} [offhandType] - 'none' | 'buckler' | 'greatshield' | 'breaker_shield' | 'espresso_flask'
 * @property {string} [headgear] - 'none' | 'glasses' | 'headphones' | 'gpu_box_helmet'
 * @property {number} [heightScale] - default 1.0
 */

/**
 * @typedef {Object} EmployeeDialogueProfile
 * @property {string} entrance - line when stepping off the elevator
 * @property {string[]} combatBarks - short dry corporate lines mid-fight
 * @property {string} phase2Reaction - line when Mercer transforms into Silicon Seraph
 * @property {string} healLine - line when sipping espresso/energy flask
 * @property {string} defeatBossLine - takeover announcement when sitting in YOUR chair!
 * @property {string} eliminatedLine - final line when beaten (tile goes dark)
 * @property {string} [learningCallout] - chat line when calling out boss pattern on WorkLink
 * @property {string} [voiceActor] - voice persona name assigned by @88/@91
 */

/**
 * @typedef {Object} EmployeeDefinition
 * @property {string} id - e.g. 'emp_01_devon'
 * @property {number} order - 1..10 main ladder, 11..13 secrets
 * @property {string} name - e.g. 'Devon'
 * @property {string} fullName - e.g. 'Devon Park'
 * @property {string} title - e.g. 'Summer Intern'
 * @property {string} tenure - e.g. '2 weeks'
 * @property {string} department - e.g. 'Platform Engineering'
 * @property {boolean} [isSecret]
 * @property {string} [secretTrigger] - e.g. 'run>=3_or_grab_spam', 'run>=6_or_room_wreck', 'run>=10_or_post_victory'
 * @property {boolean} [forcesPhase2] - true for Maren (#10) & secret legends!
 * @property {number} maxHp
 * @property {number} maxStamina
 * @property {number} moveSpeed - meters/sec
 * @property {number} sprintSpeed - meters/sec
 * @property {number} flasks - espresso heals available
 * @property {EmployeeAIProfile} ai
 * @property {EmployeeMove[]} moves
 * @property {EmployeeVisualProfile} visual
 * @property {EmployeeDialogueProfile} dialogue
 * @property {(aiCtx: any) => any} [customBehavior] - optional bespoke AI override hook
 */

/**
 * Normalizes an EmployeeDefinition while PRESERVING ALL @51 employee-ai-architecture.md fields
 * (`index`, `role`, `stats`, `defense`, `attacks`, `ai`, `runOverrides`, `hooks`, `visual`, `dialogue`)
 * AND exposing flat convenience aliases (`order`, `title`, `maxHp`, `moves`, `reactionDelaySec`, etc.)
 * so both @51's roster plugins AND generic sim consumers interlock 1:1!
 * @param {Partial<EmployeeDefinition>} def
 * @returns {EmployeeDefinition}
 */
export function normalizeEmployeeDefinition(def) {
  if (!def || typeof def !== 'object' || !def.id) {
    throw new Error('Invalid EmployeeDefinition: missing id');
  }
  const order = Number(def.index ?? def.order ?? 1);
  const tier = Math.max(1, Math.min(10, Number(def.ai?.skillTier ?? order)));
  const rawHp = def.stats?.maxHp ?? def.maxHp ?? (85 + tier * 5);
  const maxHp = Math.max(50, Number(rawHp)); // supports both 85-140 AND 240-440 without distortion!
  const maxStamina = Math.max(60, Number(def.stats?.maxStamina ?? def.maxStamina ?? 100));
  const moveSpeed = Number(def.stats?.moveSpeed ?? def.moveSpeed ?? (5.6 + tier * 0.1));
  const sprintSpeed = Number(def.stats?.sprintSpeed ?? def.sprintSpeed ?? (8.2 + tier * 0.12));
  const flasks = Math.max(1, Number(def.stats?.flasks ?? def.flasks ?? (tier <= 1 ? 1 : tier <= 3 ? 2 : tier <= 8 ? 3 : 4)));
  const title = String(def.role || def.title || 'Employee');

  const reactionDelayMs = Number(
    def.ai?.reactionDelayMs ??
      (def.ai?.reactionDelaySec != null ? def.ai.reactionDelaySec * 1000 : null) ??
      (def.ai?.perceptionDelay != null ? def.ai.perceptionDelay * 1000 : null) ??
      Math.max(140, 325 - tier * 18)
  );
  const reactionDelaySec = reactionDelayMs / 1000;

  // Normalize attacks/moves keeping BOTH shapes populated
  const rawMoves = Array.isArray(def.attacks) && def.attacks.length > 0
    ? def.attacks
    : Array.isArray(def.moves) && def.moves.length > 0
      ? def.moves
      : [
          {
            id: 'quick_slash',
            name: 'Quick Strike',
            kind: 'light',
            minRange: 0,
            maxRange: 2.8,
            range: 2.8,
            windup: 0.26,
            windupSec: 0.26,
            active: 0.14,
            activeSec: 0.14,
            recovery: 0.34,
            recoverySec: 0.34,
            damage: 28,
            poiseDamage: 8,
            staminaCost: 14,
            cooldown: 0.3,
            cooldownSec: 0.3,
            isCombo: true,
            maxChain: 3,
          },
          {
            id: 'dash_thrust',
            name: 'Heavy Lunge',
            kind: 'heavy',
            minRange: 1.5,
            maxRange: 4.5,
            range: 4.5,
            windup: 0.48,
            windupSec: 0.48,
            active: 0.18,
            activeSec: 0.18,
            recovery: 0.52,
            recoverySec: 0.52,
            damage: 64,
            poiseDamage: 26,
            staminaCost: 26,
            cooldown: 1.4,
            cooldownSec: 1.4,
          },
        ];

  const normalizedMoves = rawMoves.map((m) => ({
    ...m,
    id: String(m.id || 'move'),
    name: String(m.name || m.id || 'Strike'),
    kind: m.kind || 'light',
    range: Number(m.range ?? m.hitRange ?? m.maxRange ?? 3.0),
    maxRange: Number(m.maxRange ?? m.range ?? 3.0),
    windup: Number(m.windup ?? m.windupSec ?? 0.28),
    windupSec: Number(m.windupSec ?? m.windup ?? 0.28),
    active: Number(m.active ?? m.activeSec ?? 0.14),
    activeSec: Number(m.activeSec ?? m.active ?? 0.14),
    recovery: Number(m.recovery ?? m.recoverySec ?? 0.38),
    recoverySec: Number(m.recoverySec ?? m.recovery ?? 0.38),
    damage: Number(m.damage ?? 28),
    poiseDamage: Number(m.poiseDamage ?? 10),
    staminaCost: Number(m.staminaCost ?? 16),
    cooldown: Number(m.cooldown ?? m.cooldownSec ?? 0.4),
    cooldownSec: Number(m.cooldownSec ?? m.cooldown ?? 0.4),
  }));

  const stats = {
    maxStamina,
    staminaRegen: Number(def.stats?.staminaRegen ?? 34),
    staminaRegenDelay: Number(def.stats?.staminaRegenDelay ?? 0.55),
    exhaustedDuration: Number(def.stats?.exhaustedDuration ?? 1.35),
    poise: Number(def.stats?.poise ?? 40),
    moveSpeed,
    sprintSpeed,
    sprintStaminaPerSec: Number(def.stats?.sprintStaminaPerSec ?? 18),
    radius: Number(def.stats?.radius ?? 0.48),
    flasks,
    flaskHealFraction: Number(def.stats?.flaskHealFraction ?? 0.45),
    flaskDuration: Number(def.stats?.flaskDuration ?? 1.75),
    flaskHealAt: Number(def.stats?.flaskHealAt ?? (0.90 / 1.75)),
    ...(def.stats || {}),
    maxHp,
  };

  const defense = {
    rollClass: def.defense?.rollClass || (tier >= 8 ? 'light' : 'medium'),
    rollStaminaCost: Number(def.defense?.rollStaminaCost ?? 22),
    canBlock: Boolean(def.defense?.canBlock ?? (def.ai?.blockTendency > 0.2)),
    blockDamageMult: Number(def.defense?.blockDamageMult ?? 0.20),
    blockStaminaMult: Number(def.defense?.blockStaminaMult ?? 0.65),
    guardBreakDuration: Number(def.defense?.guardBreakDuration ?? 1.50),
    guardBreakDamageMult: Number(def.defense?.guardBreakDamageMult ?? 1.50),
    canParry: Boolean(def.defense?.canParry ?? (def.ai?.parrySkill > 0.1 || def.ai?.parryTendency > 0.1)),
    canBlink: Boolean(def.defense?.canBlink),
    ...(def.defense || {}),
  };

  const ai = {
    ...(def.ai || {}),
    skillTier: tier,
    reactionDelayMs,
    reactionDelaySec,
    dodgeAccuracy: Number(def.ai?.dodgeAccuracy ?? Math.min(0.95, 0.42 + tier * 0.055)),
    delayVulnerability: Number(def.ai?.delayVulnerability ?? (def.ai?.delayReadSkill != null ? 1 - def.ai.delayReadSkill : Math.max(0.12, 0.85 - tier * 0.075))),
    panicRollChance: Number(def.ai?.panicRollChance ?? def.ai?.panicRollTendency ?? Math.max(0.05, 0.65 - tier * 0.06)),
    panicRollTendency: Number(def.ai?.panicRollTendency ?? def.ai?.panicRollChance ?? Math.max(0.05, 0.65 - tier * 0.06)),
    greedFactor: Number(def.ai?.greedFactor ?? def.ai?.greedTendency ?? Math.max(0.08, 0.65 - tier * 0.055)),
    greedTendency: Number(def.ai?.greedTendency ?? def.ai?.greedFactor ?? Math.max(0.08, 0.65 - tier * 0.055)),
    oneTrickBias: Number(def.ai?.oneTrickBias ?? 0.2),
    blockTendency: Number(def.ai?.blockTendency ?? 0.0),
    parrySkill: Number(def.ai?.parrySkill ?? def.ai?.parryTendency ?? 0.0),
    parryTendency: Number(def.ai?.parryTendency ?? def.ai?.parrySkill ?? 0.0),
    healThreshold: Number(def.ai?.healThreshold ?? 0.48),
    healDiscipline: Number(def.ai?.healDiscipline ?? Math.min(0.95, 0.25 + tier * 0.075)),
    callLearnWeight: Number(def.ai?.callLearnWeight ?? def.ai?.learningWeight ?? def.ai?.learningRate ?? Math.min(1.0, 0.10 + tier * 0.09)),
    learningRate: Number(def.ai?.learningRate ?? def.ai?.callLearnWeight ?? def.ai?.learningWeight ?? Math.min(1.0, 0.10 + tier * 0.09)),
    feintSusceptibility: Number(def.ai?.feintSusceptibility ?? Math.max(0.25, 0.78 - tier * 0.045)),
    preferredRange: Number(def.ai?.preferredRange ?? 3.8),
    aggression: Number(def.ai?.aggression ?? 0.55),
    primaryFlaw: String(def.expectedFlaw || def.ai?.primaryFlaw || 'balanced'),
  };

  return {
    ...def, // PRESERVE runOverrides, hooks, badgeNumber, tier, expectedFlaw, custom fields!
    id: String(def.id),
    index: order,
    order,
    name: String(def.name || def.id),
    fullName: String(def.fullName || def.name || def.id),
    role: title,
    title,
    tenure: String(def.tenure || '1 year'),
    department: String(def.department || 'Verdant Silicon'),
    isSecret: Boolean(def.isSecret || order > 10),
    secretTrigger: def.secretTrigger || null,
    forcesPhase2: Boolean(def.forcesPhase2 || order === 10 || order === 13),
    maxHp,
    maxStamina,
    moveSpeed,
    sprintSpeed,
    flasks,
    stats,
    defense,
    ai,
    attacks: normalizedMoves,
    moves: normalizedMoves,
    visual: {
      outfitStyle: def.visual?.outfitStyle || def.visual?.archetype || 'tech_casual',
      primaryColor: def.visual?.primaryColor || def.visual?.palette?.primary || '#2c3e50',
      accentColor: def.visual?.accentColor || def.visual?.palette?.accent || '#00d97e',
      hairColor: def.visual?.hairColor || def.visual?.palette?.hair || '#222222',
      weaponType: def.visual?.weaponType || 'stylus_rapier',
      offhandType: def.visual?.offhandType || 'none',
      headgear: def.visual?.headgear || 'none',
      heightScale: Number(def.visual?.heightScale ?? 1.0),
      ...(def.visual || {}),
    },
    dialogue: {
      entrance: def.dialogue?.entrance || 'Per my last email, we need to sync.',
      combatBarks: Array.isArray(def.dialogue?.combatBarks) ? def.dialogue.combatBarks : ['Let us circle back on that.'],
      phase2Reaction: def.dialogue?.phase2Reaction || 'Did he just overclock himself?!',
      healLine: def.dialogue?.healLine || 'Quick coffee break.',
      defeatBossLine: def.dialogue?.defeatBossLine || 'Effective immediately, leadership is transitioning.',
      eliminatedLine: def.dialogue?.eliminatedLine || 'Guess I will update my profile.',
      learningCallout: def.dialogue?.learningCallout || 'Watch the windup — he keeps repeating that move!',
      voiceActor: def.dialogue?.voiceActor || null,
      ...(def.dialogue || {}),
    },
    customBehavior: typeof def.customBehavior === 'function' ? def.customBehavior : null,
  };
}

/** Fault-tolerant employee roster registry. */
export function createEmployeeRegistry() {
  /** @type {Map<string, EmployeeDefinition>} */
  const byId = new Map();
  /** @type {Array<{source: string, error: unknown}>} */
  const loadErrors = [];

  return {
    loadErrors,

    register(def, source = 'inline') {
      try {
        const norm = normalizeEmployeeDefinition(def);
        byId.set(norm.id, norm);
        return norm;
      } catch (err) {
        loadErrors.push({ source, error: err });
        if (typeof console !== 'undefined' && console.warn) {
          console.warn(`[EmployeeRegistry] Skipped invalid employee (${source}):`, err);
        }
        return null;
      }
    },

    async registerModule(modulePath) {
      try {
        const mod = await import(modulePath);
        const def = mod.default || mod.employee || mod.EMPLOYEE;
        return this.register(def, modulePath);
      } catch (err) {
        loadErrors.push({ source: modulePath, error: err });
        if (typeof console !== 'undefined' && console.warn) {
          console.warn(`[EmployeeRegistry] Failed to load "${modulePath}":`, err);
        }
        return null;
      }
    },

    getById(id) {
      if (!id) return null;
      const direct = byId.get(id);
      if (direct) return direct;
      const alt = String(id).includes('_') ? String(id).replace(/_/g, '-') : String(id).replace(/-/g, '_');
      return byId.get(alt) || null;
    },

    getByOrder(order) {
      for (const emp of byId.values()) {
        if (emp.order === order) return emp;
      }
      return null;
    },

    getMainLadder() {
      return Array.from(byId.values())
        .filter((e) => !e.isSecret)
        .sort((a, b) => a.order - b.order);
    },

    getSecrets() {
      return Array.from(byId.values())
        .filter((e) => e.isSecret)
        .sort((a, b) => a.order - b.order);
    },

    listAll() {
      return Array.from(byId.values()).sort((a, b) => a.order - b.order);
    },

    size() {
      return byId.size;
    },
  };
}
