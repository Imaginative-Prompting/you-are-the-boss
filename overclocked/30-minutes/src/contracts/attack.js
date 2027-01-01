/**
 * Attack Plugin Contract & Fault-Tolerant Registry.
 * PURE JS — ZERO Three.js, ZERO DOM imports!
 *
 * Every attack in src/attacks/p1/attack-XX-*.js and src/attacks/p2/attack-XX-*.js
 * exports a default (or named `attack`) AttackDefinition object matching this schema.
 *
 * Pure simulation logic lives in `phases`/`timeline`/optional `onWindup`/`onTick`/`onActive`/`onHit` hooks
 * (which MUST work with NO DOM/Three.js so Node.js balance sims execute every real attack!).
 * Optional `renderHint` / `vfxEvents` describe AAA visuals consumed by src/render/vfx.js.
 */

import { ATTACK_SLOTS, DAMAGE_TYPE, HITBOX_SHAPE, TELEGRAPH_SHAPE, normalizeSlotId } from './constants.js';

/**
 * @typedef {Object} TelegraphSpec
 * @property {string} shape - TELEGRAPH_SHAPE.* ('CIRCLE'|'RING'|'CONE'|'LINE'|'BOX'|'TRIANGLE'|'ARC')
 * @property {number} [radius]
 * @property {number} [innerRadius]
 * @property {number} [length]
 * @property {number} [width]
 * @property {number} [angle] - radians for CONE / ARC
 * @property {number} [offsetForward] - meters ahead of boss
 * @property {number} [offsetRight]
 * @property {boolean} [followBoss] - tracks boss during windup (stops before active!)
 * @property {boolean} [trackTarget] - snaps to employee pos at spawn
 * @property {number} [lockBeforeActiveSec] - stops tracking this many seconds before hit (fair telegraph!)
 * @property {number} [impactIn] - seconds until damage triggers (read by fair @51 AI!)
 * @property {boolean} [isDelayed] - true when attack is in Margit hold-delay window
 * @property {Array<{x:number, z:number, radius:number}>} [safeZones] - optional safe pockets (e.g. Thermal Floor)
 * @property {string} [color] - hex string e.g. '#00ff88', '#ff4422'
 */

/**
 * @typedef {Object} HitboxSpec
 * @property {string} shape - HITBOX_SHAPE.*
 * @property {number} [radius]
 * @property {number} [innerRadius]
 * @property {number} [length]
 * @property {number} [width]
 * @property {number} [height]
 * @property {number} [angle] - radians for CONE
 * @property {number} [offsetForward]
 * @property {number} [offsetRight]
 * @property {number} damage
 * @property {number} [staminaDamage] - guard/block stamina drain
 * @property {number} [poiseDamage]
 * @property {number} [knockback]
 * @property {string} [damageType] - DAMAGE_TYPE.*
 * @property {boolean} [unblockable]
 * @property {boolean} [unparryable]
 * @property {boolean} [isGrab]
 * @property {boolean} [destroysProps]
 * @property {number} [hitDelaySec] - time after active start (for multi-hit / delayed bursts)
 * @property {number} [durationSec] - active lifetime of hitbox
 */

/**
 * Live input slice exposed to attack hooks every 60Hz tick (Charter Sec 4.2).
 * @typedef {Object} AttackTickInput
 * @property {boolean} isHeld
 * @property {number} holdDuration
 * @property {boolean} justReleased
 * @property {number} moveX
 * @property {number} moveZ
 * @property {number} aimYaw
 */

/**
 * Complete 6-hook AttackContext provided by GameEngine / BossController to every attack hook (Charter Sec 4).
 * @typedef {Object} AttackContext
 * @property {import('./combat.js').BossState} boss
 * @property {import('./combat.js').EmployeeState | null} target
 * @property {AttackTickInput} input - live hold/release/directional steering for Margit delays & curve bending
 * @property {number} elapsed - seconds since attack started
 * @property {number} stageElapsed - seconds in current stage
 * @property {number} dt - FIXED_DT (1/60)
 * @property {number} comboStep - 0, 1, 2 for multi-hit combos
 * @property {number} delayHeldSec - extra Margit delay held by player
 * @property {() => number} rand - deterministic RNG [0, 1)
 * @property {(spec: HitboxSpec & {x?:number, y?:number, z?:number, yaw?:number}) => void} spawnHitbox
 * @property {(spec: any) => string} spawnProjectile
 * @property {(spec: any) => string} spawnHazard - spawns persistent HazardEntity that outlives recovery!
 * @property {(spec: TelegraphSpec & {x?:number, z?:number, yaw?:number, duration:number}) => string} spawnTelegraph
 * @property {(dx: number, dz: number, hoverY?: number) => void} moveBoss
 * @property {(x: number, z: number, yaw?: number) => void} blinkBoss
 * @property {(fx: number, fz: number, staminaDrainPerSec?: number) => void} applyTargetForce
 * @property {(spec?: {range?: number, angle?: number, holdSec?: number, slamDamage?: number}) => boolean} tryGrabTarget
 * @property {(antiHealSec?: number) => boolean} shatterTargetFlask
 * @property {(type: string, duration: number, mult?: number) => void} applyTargetDebuff
 * @property {(x: number, z: number, radius: number, force?: number) => void} impulseProps
 * @property {(x: number, z: number, radius: number, force?: number) => void} wreckPropsInRadius
 * @property {(kind: string, payload?: any) => void} emitVfx
 * @property {(sfxId: string, opts?: any) => void} emitSfx
 * @property {(pose: string, blend?: number) => void} setPoseHint
 * @property {(shotType: string, duration?: number) => void} requestBroadcastShot
 * @property {(amount: number, fovKick?: number) => void} addCameraTrauma
 * @property {(vx: number, vz: number, spin?: number) => void} applyBossImpulse
 * @property {Record<string, any>} custom - per-attack instance scratch bag
 */

/**
 * @typedef {Object} AttackDefinition
 * @property {string} id - unique id e.g. 'p1_oven_pull', 'p2_frame_gen_combo'
 * @property {string} name - display name e.g. 'The Oven Pull'
 * @property {1 | 2} phase
 * @property {string} slot - canonical ATTACK_SLOTS.* ('slot1_tap'..'slot6_hold', legacy aliases auto-normalized)
 * @property {string} [category] - 'melee' | 'delayed' | 'ranged' | 'barrage' | 'area' | 'grab' | 'ultimate' | 'combo'
 * @property {string[]} [tags] - e.g. ['roll_catch', 'anti_heal', 'room_wreck', 'unblockable']
 * @property {string} [shortDesc] - concise HUD/controls hint
 * @property {number} windupSec - telegraph duration before active frames
 * @property {number} [holdMaxSec] - max extra Margit hold-delay seconds (default 0.55 on hold/combo attacks)
 * @property {number} activeSec - active hit window duration
 * @property {number} recoverySec - vulnerable post-swing opening (crucial soulslike punish window!)
 * @property {number} [cooldownSec] - per-move cooldown
 * @property {number} [heatCost] - Thermal Heat added on cast (Charter Sec 5)
 * @property {number} [overclockGain] - meter gained on hit (default 10)
 * @property {number} [overclockCost] - alias/extra cost
 * @property {number} [minRange] - AI/UI hint (meters)
 * @property {number} [maxRange] - AI/UI hint (meters)
 * @property {number} [trackingSpeedMult] - yaw turn rate multiplier during windup (0..1)
 * @property {number} [hyperArmorMult] - poise damage multiplier during active (0 = full hyper-armor, 1 = normal)
 * @property {boolean} [canFeint] - can cancel early windup (<60%) into feint (default true)
 * @property {boolean} [isDelayedRollCatch]
 * @property {boolean} [isAntiHeal]
 * @property {boolean} [isGrab]
 * @property {boolean} [isUnblockable]
 * @property {boolean} [unparryable]
 * @property {boolean} [hasHyperArmor]
 * @property {number} [maxComboSteps] - e.g. 3 for combo chains
 * @property {TelegraphSpec} [telegraph] - default telegraph spawned automatically on windup
 * @property {HitboxSpec[]} [hitboxes] - declarative hitboxes spawned during active frames
 * @property {string} [animId] - animation clip/procedural key for @23 boss-anim.js
 * @property {string} [voiceKey] - optional boss bark key
 * @property {string} [sfxWindup]
 * @property {string} [sfxActive]
 * @property {(ctx: AttackContext) => void} [onWindup]
 * @property {(ctx: AttackContext) => void} [onTick]
 * @property {(ctx: AttackContext) => void} [onActive]
 * @property {(ctx: AttackContext) => void} [onRecovery]
 * @property {(ctx: AttackContext, hitResult: any) => void} [onHit]
 * @property {(THREE: any, ctx: any) => any} [createVisuals] - optional browser-only 3D visuals factory (NEVER import three at top level!)
 * @property {(THREE: any, ctx: any, state: any, dt: number) => void} [updateVisuals]
 */

/**
 * Normalizes and validates an AttackDefinition while PRESERVING ALL custom plugin fields
 * (createVisuals, updateVisuals, renderHint, holdWindow, heatCost, worklinkTags, onHazardTick, onPersistentTick, onFeint, etc.)!
 * Never silently falls back an unknown slot string to STRIKE_TAP!
 * @param {Partial<AttackDefinition>} def
 * @returns {AttackDefinition}
 */
export function normalizeAttackDefinition(def) {
  if (!def || typeof def !== 'object' || !def.id) {
    throw new Error('Invalid AttackDefinition: missing id');
  }
  const phase = def.phase === 2 ? 2 : 1;
  const resolvedSlot = normalizeSlotId(def.slot);
  if (!resolvedSlot && def.slot && typeof console !== 'undefined' && console.warn) {
    console.warn(`[AttackContract] Unknown slot "${def.slot}" on attack "${def.id}" — keeping raw slot string.`);
  }
  const slot = resolvedSlot || (def.slot ? String(def.slot) : ATTACK_SLOTS.STRIKE_TAP);
  const isHoldSlot = slot.endsWith('_HOLD');
  return {
    ...def, // PRESERVE all custom plugin fields (createVisuals, renderHint, worklinkTags, holdWindow, onPersistentTick, etc.)!
    id: String(def.id),
    name: String(def.name || def.id),
    phase,
    slot,
    category: def.category || 'melee',
    tags: Array.isArray(def.tags) ? [...def.tags] : [],
    shortDesc: def.shortDesc || '',
    windupSec: Math.max(0.15, Number(def.windupSec ?? def.telegraphSec ?? 0.58)),
    holdMaxSec: Math.max(0, Number(def.holdMaxSec ?? def.holdWindow?.max ?? (isHoldSlot ? 0.60 : 0.35))),
    activeSec: Math.max(0.08, Number(def.activeSec ?? 0.22)),
    recoverySec: Math.max(0.2, Number(def.recoverySec ?? 0.72)),
    cooldownSec: Math.max(0, Number(def.cooldownSec ?? 0)),
    heatCost: Number(def.heatCost ?? (slot === ATTACK_SLOTS.OVERCLOCK_HOLD ? 32 : isHoldSlot ? 16 : 10)),
    overclockGain: Number(def.overclockGain ?? 10),
    overclockCost: Math.max(0, Number(def.overclockCost ?? 0)),
    minRange: Number(def.minRange ?? 0),
    maxRange: Number(def.maxRange ?? 5.5),
    trackingSpeedMult: Number(def.trackingSpeedMult ?? 0.38),
    hyperArmorMult: Number(def.hyperArmorMult ?? (def.hasHyperArmor ? 0.3 : 1.0)),
    canFeint: def.canFeint !== false,
    isDelayedRollCatch: Boolean(def.isDelayedRollCatch || isHoldSlot),
    isAntiHeal: Boolean(def.isAntiHeal),
    isGrab: Boolean(def.isGrab || slot === ATTACK_SLOTS.EXEC_TAP),
    isUnblockable: Boolean(def.isUnblockable || def.isGrab || slot === ATTACK_SLOTS.EXEC_TAP),
    unparryable: Boolean(def.unparryable || def.isUnblockable || def.isGrab || isHoldSlot),
    hasHyperArmor: Boolean(def.hasHyperArmor),
    maxComboSteps: Math.max(1, Number(def.maxComboSteps ?? 1)),
    telegraph: def.telegraph || {
      shape: TELEGRAPH_SHAPE.CONE,
      radius: Number(def.maxRange ?? 5.0),
      angle: Math.PI * 0.6,
      color: def.isGrab ? '#ff3344' : isHoldSlot ? '#ffaa22' : phase === 2 ? '#00ffaa' : '#33ff66',
      followBoss: true,
      lockBeforeActiveSec: 0.14,
    },
    hitboxes: Array.isArray(def.hitboxes)
      ? def.hitboxes.map((hb) => ({
          ...hb,
          shape: hb.shape || HITBOX_SHAPE.CONE,
          radius: Number(hb.radius ?? 4.5),
          innerRadius: Number(hb.innerRadius ?? 0),
          length: Number(hb.length ?? 5.0),
          width: Number(hb.width ?? 2.2),
          height: Number(hb.height ?? 2.5),
          angle: Number(hb.angle ?? Math.PI * 0.65),
          offsetForward: Number(hb.offsetForward ?? 1.5),
          offsetRight: Number(hb.offsetRight ?? 0),
          damage: Number(hb.damage ?? 75),
          staminaDamage: Number(hb.staminaDamage ?? 30),
          poiseDamage: Number(hb.poiseDamage ?? 35),
          knockback: Number(hb.knockback ?? 6.0),
          damageType: hb.damageType || DAMAGE_TYPE.PHYSICAL,
          unblockable: Boolean(hb.unblockable || def.isUnblockable || def.isGrab),
          unparryable: Boolean(hb.unparryable || def.unparryable),
          isGrab: Boolean(hb.isGrab || def.isGrab),
          destroysProps: hb.destroysProps !== false,
          hitDelaySec: Math.max(0, Number(hb.hitDelaySec ?? 0)),
          durationSec: Math.max(0.05, Number(hb.durationSec ?? def.activeSec ?? 0.2)),
        }))
      : [],
    animId: def.animId || def.id,
    poseHint: def.poseHint || null,
    voiceKey: def.voiceKey || null,
    sfxWindup: def.sfxWindup || null,
    sfxActive: def.sfxActive || null,
    onWindup: typeof def.onWindup === 'function' ? def.onWindup : null,
    onTick: typeof def.onTick === 'function' ? def.onTick : null,
    onActive: typeof def.onActive === 'function' ? def.onActive : null,
    onRecovery: typeof def.onRecovery === 'function' ? def.onRecovery : null,
    onHit: typeof def.onHit === 'function' ? def.onHit : null,
    onFeint: typeof def.onFeint === 'function' ? def.onFeint : null,
    onPersistentTick: typeof def.onPersistentTick === 'function' ? def.onPersistentTick : null,
    createVisuals: typeof def.createVisuals === 'function' ? def.createVisuals : null,
    updateVisuals: typeof def.updateVisuals === 'function' ? def.updateVisuals : null,
  };
}

/**
 * Fault-tolerant attack registry (1 instance for P1, 1 for P2, or unified).
 * Bad attack modules are caught and logged without crashing the game!
 */
export function createAttackRegistry(phase = null) {
  /** @type {Map<string, AttackDefinition>} */
  const byId = new Map();
  /** @type {Map<string, AttackDefinition>} */
  const bySlot = new Map();
  /** @type {Array<{source: string, error: unknown}>} */
  const loadErrors = [];

  return {
    phase,
    loadErrors,

    /** @param {Partial<AttackDefinition>} def @param {string} [source] */
    register(def, source = 'inline') {
      try {
        const norm = normalizeAttackDefinition(phase ? { ...def, phase } : def);
        byId.set(norm.id, norm);
        bySlot.set(`${norm.phase}:${norm.slot}`, norm);
        return norm;
      } catch (err) {
        loadErrors.push({ source, error: err });
        if (typeof console !== 'undefined' && console.warn) {
          console.warn(`[AttackRegistry] Skipped invalid attack (${source}):`, err);
        }
        return null;
      }
    },

    /**
     * Dynamically import an attack plugin file inside try/catch.
     * @param {string} modulePath
     */
    async registerModule(modulePath) {
      try {
        const mod = await import(modulePath);
        const def = mod.default || mod.attack || mod.ATTACK;
        if (Array.isArray(def)) {
          return def.map((d) => this.register(d, modulePath)).filter(Boolean);
        }
        return this.register(def, modulePath);
      } catch (err) {
        loadErrors.push({ source: modulePath, error: err });
        if (typeof console !== 'undefined' && console.warn) {
          console.warn(`[AttackRegistry] Failed to load "${modulePath}":`, err);
        }
        return null;
      }
    },

    getById(id) {
      return byId.get(id) || null;
    },

    getBySlot(attackPhase, slot) {
      const canonical = normalizeSlotId(slot) || slot;
      return bySlot.get(`${attackPhase}:${canonical}`) || null;
    },

    list(filterPhase = null) {
      const all = Array.from(byId.values());
      return filterPhase ? all.filter((a) => a.phase === filterPhase) : all;
    },

    size() {
      return byId.size;
    },
  };
}
