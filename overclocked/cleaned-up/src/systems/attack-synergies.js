/**
 * Cross-Attack, Arena & Reverse-Soulslike Mind-Game Synergy Engine.
 * PURE HEADLESS NATIVE ESM (.js) — ZERO Three.js, ZERO DOM imports!
 * Runs identically in Node.js balance simulations (@96) and browser 60Hz loop (@5/@11).
 *
 * Owner: Session 6 (Research Lead @research)
 * Design Pillar (Gabe Newell): "The degree to which the game recognizes and responds
 * to players' choices and actions."
 *
 * Connects all 24 independent P1/P2 attacks into 10 reactive spatial, elemental,
 * and fighting-game/soulslike mind-game synergies + a persistent Synergy Codex.
 */

import { EVENTS } from '../contracts/events.js';

export const SYNERGY_STORAGE_KEY = 'clean.overclocked_v1_synergies';

export const SYNERGY_EVENTS = Object.freeze({
  TRIGGERED: 'synergy:triggered',
  DISCOVERED: 'synergy:discovered',
  CODEX_UPDATED: 'synergy:codex',
});

/**
 * Canonical catalog of 10 discoverable cross-attack & soulslike mind-game synergies.
 * Strictly zero-trademark, safe keynote/hardware satire aligned with notes/ceo-parody-bible.md.
 */
export const SYNERGY_CATALOG = Object.freeze({
  thermal_flash_boil: Object.freeze({
    id: 'thermal_flash_boil',
    name: 'THERMAL FLASH-BOIL',
    category: 'elemental',
    recipe: 'Coolant Spill + Oven / Laser / Thermal Attack',
    hint: 'Combine a pressurized coolant leak with something fresh out of the oven...',
    badge: '+45 STEAM NOVA · -32 STAM',
    color: '#00ffaa',
    cooldownSec: 4.5,
    bonusDamage: 45,
    staminaDamage: 32,
    poiseDamage: 24,
    heatDelta: -6,
    overclockDelta: 14,
    marketDeltaT: 0.14,
    ratingPts: 35,
    hitstopSec: 0.085,
    trauma: 0.42,
    vfxKind: 'synergy_steam_nova',
    sfxId: 'synergy_flash_boil',
    chatLine: 'WHO MIXED DIELECTRIC COOLANT WITH THE KEYNOTE OVEN?!',
    bossBark: 'Phase-change thermal dynamics—on the showroom floor!',
  }),
  busbar_railgun: Object.freeze({
    id: 'busbar_railgun',
    name: 'BUSBAR RAILGUN',
    category: 'spatial',
    recipe: 'Server Rack / Monolith + Drift / Quake / Wafer',
    hint: 'What happens when a five-caster drift smashes through a standing 135 kW rack?',
    badge: '+52 SHRAPNEL · GUARD BREAK!',
    color: '#ffaa22',
    cooldownSec: 5.0,
    bonusDamage: 52,
    staminaDamage: 55,
    poiseDamage: 38,
    forceGuardBreak: true,
    heatDelta: 0,
    overclockDelta: 18,
    marketDeltaT: 0.18,
    ratingPts: 45,
    hitstopSec: 0.095,
    trauma: 0.52,
    vfxKind: 'synergy_busbar_cone',
    sfxId: 'synergy_railgun_shatter',
    chatLine: 'HE JUST TURNED A 135-KILOWATT RACK INTO A SHOTGUN!!',
    bossBark: 'Zero cables. Pure copper busbar velocity.',
  }),
  prism_refraction: Object.freeze({
    id: 'prism_refraction',
    name: 'PRISM REFRACTION SPLIT',
    category: 'spatial',
    recipe: 'Keynote Laser / Sky-Beam + Active Wafer / Prism-Core Halo',
    hint: 'Fire a keynote beam straight across a spinning golden wafer or sawblade halo...',
    badge: '3× REFRACTED BEAMS · +36 DMG',
    color: '#38f8c4',
    cooldownSec: 4.5,
    bonusDamage: 36,
    staminaDamage: 22,
    poiseDamage: 18,
    heatDelta: -4,
    overclockDelta: 12,
    marketDeltaT: 0.15,
    ratingPts: 35,
    hitstopSec: 0.065,
    trauma: 0.34,
    vfxKind: 'synergy_prism_split',
    sfxId: 'synergy_prism_refract',
    chatLine: "HE'S BOUNCING THE LASER OFF HIS OWN WAFER—CHECK THE ANGLES!",
    bossBark: 'Real-time path tracing—three bounces, zero latency!',
  }),
  cryo_vent_spin: Object.freeze({
    id: 'cryo_vent_spin',
    name: 'CENTRIFUGAL HEAT VENT',
    category: 'resource',
    recipe: 'Chair Cleave / Six-Wing Maelstrom while Heat >= 65%',
    hint: 'Spin fast enough while riding hot (>65% Heat) and watch your junction temp...',
    badge: '-24 HEAT PURGED · +18 STAM PUSH',
    color: '#4de8ff',
    cooldownSec: 5.0,
    bonusDamage: 16,
    staminaDamage: 18,
    poiseDamage: 14,
    heatDelta: -24,
    overclockDelta: 10,
    marketDeltaT: 0.09,
    ratingPts: 25,
    hitstopSec: 0.045,
    trauma: 0.28,
    vfxKind: 'synergy_cryo_vent',
    sfxId: 'synergy_vent_purge',
    chatLine: 'Wait—spinning actually drops his junction temp?!',
    bossBark: 'Dual-axial flow-through cooling—even on five casters.',
  }),
  phantom_5th_frame: Object.freeze({
    id: 'phantom_5th_frame',
    name: '5× HALLUCINATED FRAME',
    category: 'overclock',
    recipe: '4× Frame-Gen Combo while Overclocked (Heat 75–99%)',
    hint: 'Push Phase 2 multi-frame generation while riding the 75–99% Overclock sweet spot...',
    badge: '+5TH DELAYED ECHO · +42 DMG',
    color: '#a8ff60',
    cooldownSec: 5.5,
    bonusDamage: 42,
    staminaDamage: 24,
    poiseDamage: 22,
    heatDelta: 0,
    overclockDelta: 12,
    marketDeltaT: 0.22,
    ratingPts: 45,
    hitstopSec: 0.085,
    trauma: 0.38,
    vfxKind: 'synergy_phantom_5th',
    sfxId: 'synergy_frame_glitch',
    chatLine: 'THAT WAS FIVE FRAMES!! THE KEYNOTE SLIDE SAID FOUR!!',
    bossBark: 'Bonus interpolated frame—complimentary with your exit package.',
  }),
  exit_interview_oki: Object.freeze({
    id: 'exit_interview_oki',
    name: 'EXIT INTERVIEW OKI',
    category: 'mindgame',
    recipe: 'Command Grab Slam -> Delayed Heavy / Cleave on Wake-Up',
    hint: 'After slamming someone with a Pink Slip, greet their wake-up frames with a heavy...',
    badge: '+38 OKI PUNISH · +14 OVERCLOCK',
    color: '#ff6644',
    cooldownSec: 4.0,
    bonusDamage: 38,
    staminaDamage: 26,
    poiseDamage: 26,
    heatDelta: -6,
    overclockDelta: 14,
    marketDeltaT: 0.16,
    ratingPts: 40,
    hitstopSec: 0.085,
    trauma: 0.44,
    vfxKind: 'synergy_oki_burst',
    sfxId: 'synergy_oki_stamp',
    chatLine: "He's literally camping my wake-up frames on an All-Hands call.",
    bossBark: 'One more quick follow-up before security escorts you out.',
  }),
  margit_quarterly_review: Object.freeze({
    id: 'margit_quarterly_review',
    name: 'QUARTERLY FRAME TRAP',
    category: 'mindgame',
    recipe: 'Fast Check or Windup Feint -> Held Roll-Catch',
    hint: 'Bait an early dodge with a quick check or Feint, then hold your next blow...',
    badge: '+28 READ · -12 HEAT · CONFIDENCE BROKEN',
    color: '#ffd166',
    cooldownSec: 3.5,
    bonusDamage: 28,
    staminaDamage: 24,
    poiseDamage: 24,
    heatDelta: -12,
    overclockDelta: 18,
    confidenceDelta: -0.25,
    marketDeltaT: 0.18,
    ratingPts: 50,
    hitstopSec: 0.09,
    trauma: 0.40,
    vfxKind: 'synergy_roll_catch_gold',
    sfxId: 'synergy_frame_trap',
    chatLine: 'THE FEINT INTO DELAYED SWING—WHO TAUGHT THE CEO FRAME TRAPS?!',
    bossBark: 'You rolled on Q2 guidance. I shipped in Q3.',
  }),
  hostile_acquisition: Object.freeze({
    id: 'hostile_acquisition',
    name: 'HOSTILE ACQUISITION',
    category: 'mindgame',
    recipe: 'Drain Employee Stamina to 0 (Exhausted) -> Grab / Heavy Slam',
    hint: 'Bankrupt an employee until they hunch over panting, then close the deal...',
    badge: '+35 BANKRUPT FINISHER · +20 OC',
    color: '#ff4d6d',
    cooldownSec: 4.0,
    bonusDamage: 35,
    staminaDamage: 0,
    poiseDamage: 35,
    heatDelta: -8,
    overclockDelta: 20,
    marketDeltaT: 0.20,
    ratingPts: 45,
    hitstopSec: 0.115,
    trauma: 0.48,
    vfxKind: 'synergy_bankrupt_crush',
    sfxId: 'synergy_hostile_acq',
    chatLine: 'Zero stamina straight into a Pink-Slip Grab... pack your desk.',
    bossBark: 'Out of runway, out of stamina—acquired.',
  }),
  coverage_denied: Object.freeze({
    id: 'coverage_denied',
    name: 'COVERAGE DENIED',
    category: 'mindgame',
    recipe: 'Interrupt Espresso Heal (<0.85s) -> Immediate Follow-Up Hit',
    hint: 'Cancel a mid-fight espresso break and punish them before they recover...',
    badge: '+30 DENIAL CHAIN · +25 POISE',
    color: '#ff8533',
    cooldownSec: 4.0,
    bonusDamage: 30,
    staminaDamage: 25,
    poiseDamage: 25,
    heatDelta: -6,
    overclockDelta: 15,
    marketDeltaT: 0.14,
    ratingPts: 40,
    hitstopSec: 0.085,
    trauma: 0.38,
    vfxKind: 'synergy_heal_shatter',
    sfxId: 'synergy_coverage_denied',
    chatLine: 'He cancelled the espresso AND followed up—benefits really ended at noon.',
    bossBark: 'Coffee is for active headcount.',
  }),
  full_keynote_flow: Object.freeze({
    id: 'full_keynote_flow',
    name: 'KEYNOTE FLOW STATE',
    category: 'mastery',
    recipe: 'Land 4 Distinct Attacks in 11s (Zero Repeats!)',
    hint: 'Deliver four completely different slides in rapid succession without repeating...',
    badge: '-20 HEAT · +25 OVERCLOCK · CALL SCRAMBLED',
    color: '#10f58c',
    cooldownSec: 9.0,
    bonusDamage: 22,
    staminaDamage: 20,
    poiseDamage: 20,
    heatDelta: -20,
    overclockDelta: 25,
    confidenceDelta: -0.18,
    marketDeltaT: 0.28,
    ratingPts: 65,
    hitstopSec: 0.075,
    trauma: 0.36,
    vfxKind: 'synergy_keynote_flow',
    sfxId: 'synergy_flow_chord',
    chatLine: 'How many slides ARE in this deck?! Nobody can read his pattern!',
    bossBark: 'Full-stack vertical integration—every layer singing in harmony.',
  }),
});

export const SYNERGY_LIST = Object.freeze(Object.values(SYNERGY_CATALOG));

const CODEX_ACHIEVEMENTS = Object.freeze([
  { count: 1, id: 'synergy_architect', title: 'Vertical Integration', desc: 'Discover your first hidden Cross-Attack Synergy.' },
  { count: 5, id: 'full_stack_synergy', title: 'Full-Stack Keynote', desc: 'Discover 5 distinct Cross-Attack & Mind-Game Synergies.' },
  { count: 10, id: 'monopoly_complete', title: 'Ecosystem Lock-In', desc: 'Discover all 10 hidden Boss Combat Synergies.' },
]);

// --- Pure attack-family classifiers (resilient to exact ID/slot naming across all 24 plugins) ---

function normText(v) {
  return String(v || '').toLowerCase();
}

function attackSignature(info) {
  if (!info) return '';
  const tags = Array.isArray(info.tags) ? info.tags.join(' ') : '';
  return `${normText(info.attackId || info.id)} ${normText(info.name)} ${normText(info.slot)} ${normText(info.category)} ${normText(tags)}`;
}

export function classifyAttack(info) {
  const sig = attackSignature(info);
  return {
    isCoolant: /coolant|puddle|spill|cryo/.test(sig),
    isThermal: /oven|thermal|laser|skybeam|sky_beam|supernova|burn|flame|ignite|fissure/.test(sig),
    isRack: /rack|monolith|prison|server_rack|drop/.test(sig),
    isImpactDrift: /drift|bulldoze|quake|discus|wafer|judgment|slam|cleave|blink/.test(sig),
    isLaser: /laser|prism_cataclysm|cataclysm|skybeam|sky_beam|beam/.test(sig),
    isRefractor: /wafer|discus|halo|prism_halo|sawblade/.test(sig),
    isSpin: /cleave|spin|maelstrom|swivel/.test(sig),
    isFrameGen: /frame_gen|frame-gen|phantom_combo|phantom/.test(sig),
    isGrab: /grab|pink_slip|pink-slip|reorg|singularity_grab|exec_tap/.test(sig) || Boolean(info?.isGrab),
    isFastCheck: /flat_org|flat-org|strike_tap|light_tap|combo|fast|frame_gen|frame-gen/.test(sig),
    isHeavyDelayed: /cleave|oven|hockey|judgment|quake|supernova|slam|heavy|delayed/.test(sig) || Boolean(info?.isDelayedRollCatch),
    isStaminaShredder: /barrage|meteor|rack|prison|maelstrom|quake|cataclysm|thermal|supernova|multi/.test(sig),
  };
}

function distXZ(ax, az, bx, bz) {
  const dx = ax - bx;
  const dz = az - bz;
  return Math.hypot(dx, dz);
}

function pointToSegmentDistXZ(px, pz, ax, az, bx, bz) {
  const abx = bx - ax;
  const abz = bz - az;
  const lenSq = abx * abx + abz * abz;
  if (lenSq < 1e-6) return distXZ(px, pz, ax, az);
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (pz - az) * abz) / lenSq));
  return distXZ(px, pz, ax + abx * t, az + abz * t);
}

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { map.set(k, String(v)); },
    removeItem(k) { map.delete(k); },
  };
}

function getSafeStorage(explicitStorage) {
  if (explicitStorage) return explicitStorage;
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      const probe = '__vr_syn_probe__';
      globalThis.localStorage.setItem(probe, '1');
      globalThis.localStorage.removeItem(probe);
      return globalThis.localStorage;
    }
  } catch {
    // Headless Node or restricted storage -> silent fallback
  }
  return createMemoryStorage();
}

/**
 * Pure-headless Cross-Attack & Reverse-Soulslike Synergy Engine.
 */
export class AttackSynergyEngine {
  /**
   * @param {Object} [options]
   * @param {any} [options.storage]
   * @param {boolean} [options.persist=true]
   * @param {Record<string, Function>} [options.simHooks]
   */
  constructor(options = {}) {
    this._persist = options.persist !== false;
    this._storage = getSafeStorage(options.storage);
    this._simHooks = options.simHooks || {};
    this._bus = null;
    this._unsubs = [];

    this.simTime = 0;
    this._cooldowns = new Map();         // synergyId -> readyAtSimTime
    this._activeObjects = new Map();     // id -> { id, kind: 'coolant'|'rack'|'refractor'|'chair_shard', x, z, radius, expiresAt }
    this._nextAutoId = 1;

    // Tactical state windows (seconds)
    this._lastFeintTime = -999;
    this._lastFastCheckTime = -999;
    this._lastGrabSlamTime = -999;
    this._lastGrabSlamPos = { x: 0, z: 0 };
    this._lastExhaustedTime = -999;
    this._lastHealInterceptTime = -999;
    this._recentDistinctHits = [];       // [{ attackId, time }]
    this._pendingEchoes = [];            // [{ triggerAt, payload }]

    // Run stats
    this.runTriggers = [];               // [{ id, name, time, bonusDamage }]
    this.runCountById = {};
    this.totalBonusDamage = 0;

    // Persistent codex
    this.codex = this._loadCodex();
  }

  /** @param {Record<string, Function>} hooks */
  setSimHooks(hooks) {
    this._simHooks = { ...this._simHooks, ...(hooks || {}) };
  }

  /** Reset per-fight/per-run ephemeral state (codex persists across runs!). */
  resetRun() {
    this._cooldowns.clear();
    this._activeObjects.clear();
    this._pendingEchoes.length = 0;
    this._recentDistinctHits.length = 0;
    this._lastFeintTime = -999;
    this._lastFastCheckTime = -999;
    this._lastGrabSlamTime = -999;
    this._lastExhaustedTime = -999;
    this._lastHealInterceptTime = -999;
    this.runTriggers.length = 0;
    this.runCountById = {};
    this.totalBonusDamage = 0;
  }

  /** Reset wave-local tracking while keeping run stats intact. */
  resetWave() {
    this._activeObjects.clear();
    this._pendingEchoes.length = 0;
    this._recentDistinctHits.length = 0;
    this._lastGrabSlamTime = -999;
    this._lastExhaustedTime = -999;
    this._lastHealInterceptTime = -999;
  }

  /**
   * Attach directly to the canonical EventBus (`src/contracts/events.js`).
   * All handlers are fault-tolerant and non-throwing.
   * @param {any} bus
   * @param {Record<string, Function>} [simHooks]
   */
  attachEventBus(bus, simHooks) {
    this.detachEventBus();
    if (simHooks) this.setSimHooks(simHooks);
    if (!bus || typeof bus.on !== 'function') return () => {};
    this._bus = bus;

    const sub = (ev, fn) => {
      const off = bus.on(ev, (payload) => {
        try { fn(payload || {}); } catch { /* isolate synergy hook */ }
      });
      this._unsubs.push(off);
    };

    sub(EVENTS.RUN_STARTED, () => this.resetRun());
    sub(EVENTS.WAVE_STARTED, () => this.resetWave());
    sub(EVENTS.BOSS_ATTACK_WINDUP, (p) => this.onBossAttackWindup(p));
    sub(EVENTS.BOSS_ATTACK_ACTIVE, (p) => this.onBossAttackActive(p));
    sub(EVENTS.BOSS_ATTACK_FEINT, (p) => this.onBossAttackFeint(p));
    sub(EVENTS.BOSS_GRAB_SLAM, (p) => this.onBossGrabSlam(p));
    sub(EVENTS.BOSS_PHASE_SHIFT_TRIGGERED, (p) => this.onPhase2Shift(p));
    sub(EVENTS.EMP_HIT, (p) => this.onEmployeeHit(p));
    sub(EVENTS.EMP_EXHAUSTED, (p) => this.onEmployeeExhausted(p));
    sub(EVENTS.EMP_HEAL_INTERRUPTED, (p) => this.onEmployeeHealInterrupted(p));
    sub(EVENTS.HAZARD_SPAWN, (p) => this.onHazardSpawn(p));
    sub(EVENTS.HAZARD_EXPIRE, (p) => this.onHazardExpire(p));
    sub(EVENTS.HAZARD_DETONATE, (p) => this.onHazardExpire(p));
    sub(EVENTS.PROJECTILE_SPAWN, (p) => this.onProjectileSpawn(p));
    sub(EVENTS.PROJECTILE_EXPIRE, (p) => this.onProjectileExpire(p));
    sub(EVENTS.PROJECTILE_HIT, (p) => this.onProjectileExpire(p));

    return () => this.detachEventBus();
  }

  detachEventBus() {
    for (const off of this._unsubs) {
      try { off(); } catch { /* ignore */ }
    }
    this._unsubs.length = 0;
    this._bus = null;
  }

  /**
   * Fixed-timestep update (60Hz). Expires world anchors and fires delayed phantom echoes.
   * @param {number} dt
   * @param {any} [boss]
   * @param {any} [employee]
   * @returns {Array<any>} triggered synergy records this tick
   */
  step(dt, boss = null, employee = null) {
    this.simTime += Math.max(0, Number(dt) || 0);
    const triggered = [];

    // Expire tracked arena/attack objects
    for (const [id, obj] of this._activeObjects) {
      if (this.simTime >= obj.expiresAt) {
        this._activeObjects.delete(id);
      }
    }

    // Expire flow window entries older than 11s
    while (this._recentDistinctHits.length > 0 && this.simTime - this._recentDistinctHits[0].time > 11.0) {
      this._recentDistinctHits.shift();
    }

    // Fire delayed synergy echoes (e.g. 5th Hallucinated Frame)
    for (let i = this._pendingEchoes.length - 1; i >= 0; i--) {
      const echo = this._pendingEchoes[i];
      if (this.simTime >= echo.triggerAt) {
        this._pendingEchoes.splice(i, 1);
        const pos = employee ? { x: employee.x, y: 1.0, z: employee.z } : echo.pos;
        const canHit = !employee || (!employee.isInvulnerable && distXZ(echo.origin.x, echo.origin.z, employee.x, employee.z) <= echo.radius);
        if (this._simHooks.spawnSynergyHazard) {
          this._simHooks.spawnSynergyHazard({
            kind: 'phantom_5th_slash',
            x: pos.x,
            z: pos.z,
            radius: echo.radius,
            duration: 0.16,
            damage: echo.damage,
            staminaDamage: echo.staminaDamage,
            isDelayedRollCatch: true,
          });
        } else if (canHit && this._simHooks.applyBonusDamage) {
          this._simHooks.applyBonusDamage({
            amount: echo.damage,
            reason: 'SYNERGY_PHANTOM_5TH',
            poiseDamage: echo.poiseDamage,
            staminaDamage: echo.staminaDamage,
            pos,
          });
        } else if (canHit && this._simHooks.damageEmployee) {
          this._simHooks.damageEmployee(echo.damage);
        }
        this._emitBus(EVENTS.VFX_BURST, {
          kind: 'synergy_phantom_5th_impact',
          pos,
          scale: 1.35,
          color: '#a8ff60',
          meta: { synergyId: 'phantom_5th_frame' },
        });
        this._emitBus(EVENTS.SFX_TRIGGER, { id: 'synergy_frame_slash', pos, volume: 0.9, pitch: 1.15 });
        triggered.push({ type: 'delayed_echo', synergyId: echo.synergyId });
      }
    }

    return triggered;
  }

  // --- Event Handlers ---

  onHazardSpawn(payload = {}) {
    const sig = `${normText(payload.kind)} ${normText(payload.visualTag)} ${normText(payload.id)}`;
    const pos = payload.pos || { x: payload.x || 0, z: payload.z || 0 };
    const id = payload.id || `syn_haz_${this._nextAutoId++}`;
    const duration = Math.max(1.0, Number(payload.duration ?? 6.0));
    const radius = Math.max(1.2, Number(payload.radius ?? 3.0));

    if (/coolant|puddle|spill/.test(sig)) {
      this._activeObjects.set(id, { id, kind: 'coolant', x: pos.x, z: pos.z, radius, expiresAt: this.simTime + duration });
    } else if (/rack|monolith|prison|pillar/.test(sig)) {
      this._activeObjects.set(id, { id, kind: 'rack', x: pos.x, z: pos.z, radius, expiresAt: this.simTime + duration });
    } else if (/halo|prism_core|sawblade|wafer/.test(sig)) {
      this._activeObjects.set(id, { id, kind: 'refractor', x: pos.x, z: pos.z, radius: Math.max(2.0, radius), expiresAt: this.simTime + duration });
    }
  }

  onHazardExpire(payload = {}) {
    if (payload.id) this._activeObjects.delete(payload.id);
  }

  onProjectileSpawn(payload = {}) {
    const sig = `${normText(payload.kind)} ${normText(payload.visualTag)} ${normText(payload.id)}`;
    if (/wafer|discus|halo|sawblade/.test(sig)) {
      const pos = payload.pos || { x: payload.x || 0, z: payload.z || 0 };
      const id = payload.id || `syn_proj_${this._nextAutoId++}`;
      this._activeObjects.set(id, {
        id,
        kind: 'refractor',
        x: pos.x,
        z: pos.z,
        radius: Math.max(1.5, Number(payload.radius ?? 1.8)),
        expiresAt: this.simTime + 4.5,
      });
    }
  }

  onProjectileExpire(payload = {}) {
    if (payload.id) this._activeObjects.delete(payload.id);
  }

  onPhase2Shift(payload = {}) {
    const boss = payload.boss || { x: 0, z: 0 };
    // Register orbiting shattered-chair chrome fragments for dramatic P2 synergy flavor
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const id = `chair_shard_${i}`;
      this._activeObjects.set(id, {
        id,
        kind: 'chair_shard',
        x: (boss.x || 0) + Math.cos(ang) * 4.0,
        z: (boss.z || 0) + Math.sin(ang) * 4.0,
        radius: 1.0,
        expiresAt: this.simTime + 90.0,
      });
    }
  }

  onBossAttackWindup(payload = {}) {
    const cls = classifyAttack(payload);
    if (cls.isFastCheck) {
      this._lastFastCheckTime = this.simTime;
    }
  }

  onBossAttackFeint() {
    this._lastFeintTime = this.simTime;
  }

  onBossGrabSlam(payload = {}) {
    this._lastGrabSlamTime = this.simTime;
    const emp = payload.employee || payload.boss || {};
    this._lastGrabSlamPos = { x: emp.x || 0, z: emp.z || 0 };
  }

  onEmployeeExhausted() {
    this._lastExhaustedTime = this.simTime;
  }

  onEmployeeHealInterrupted() {
    this._lastHealInterceptTime = this.simTime;
  }

  /**
   * Evaluate spatial/resource/overclock synergies when any Boss attack enters ACTIVE frames.
   * @param {any} payload
   * @returns {Array<any>} triggered synergies
   */
  onBossAttackActive(payload = {}) {
    const triggered = [];
    const boss = payload.boss || { x: 0, y: 0, z: 0, yaw: 0, heat: 0, overclock: 0, phase: 1 };
    const bx = boss.x || 0;
    const bz = boss.z || 0;
    const yaw = boss.yaw || 0;
    const fx = Math.sin(yaw);
    const fz = Math.cos(yaw);
    const heat = Number(boss.heat ?? boss.overclock ?? 0);
    const cls = classifyAttack(payload);

    // Auto-register spatial anchors even if an attack plugin didn't emit HAZARD_SPAWN
    if (cls.isCoolant) {
      const id = `auto_coolant_${this._nextAutoId++}`;
      this._activeObjects.set(id, { id, kind: 'coolant', x: bx + fx * 4.2, z: bz + fz * 4.2, radius: 3.4, expiresAt: this.simTime + 6.5 });
    }
    if (cls.isRack) {
      const id = `auto_rack_${this._nextAutoId++}`;
      this._activeObjects.set(id, { id, kind: 'rack', x: bx + fx * 5.0, z: bz + fz * 5.0, radius: 2.2, expiresAt: this.simTime + 7.5 });
    }
    if (cls.isRefractor) {
      const id = `auto_refractor_${this._nextAutoId++}`;
      this._activeObjects.set(id, { id, kind: 'refractor', x: bx + fx * 4.0, z: bz + fz * 4.0, radius: 2.5, expiresAt: this.simTime + 5.0 });
    }

    // 1. THERMAL FLASH-BOIL: Thermal/Laser/Oven hits near an active Coolant puddle
    if (cls.isThermal && !cls.isCoolant) {
      const impactX = bx + fx * 4.5;
      const impactZ = bz + fz * 4.5;
      const endX = bx + fx * 14.0;
      const endZ = bz + fz * 14.0;
      const puddle = this._findObject('coolant', (o) =>
        distXZ(o.x, o.z, impactX, impactZ) <= o.radius + 4.0 ||
        (cls.isLaser && pointToSegmentDistXZ(o.x, o.z, bx, bz, endX, endZ) <= o.radius + 2.2)
      );
      if (puddle) {
        const res = this._trigger('thermal_flash_boil', {
          pos: { x: puddle.x, y: 0.4, z: puddle.z },
          sourceAttackId: payload.attackId,
          boss,
          hazardSpawn: {
            kind: 'steam_flash_nova',
            x: puddle.x,
            z: puddle.z,
            radius: Math.max(5.2, puddle.radius + 1.8),
            duration: 0.35,
            damage: SYNERGY_CATALOG.thermal_flash_boil.bonusDamage,
            staminaDamage: SYNERGY_CATALOG.thermal_flash_boil.staminaDamage,
          },
        });
        if (res) {
          this._activeObjects.delete(puddle.id);
          if (this._simHooks.consumeHazard) this._simHooks.consumeHazard(puddle.id);
          triggered.push(res);
        }
      }
    }

    // 2. BUSBAR RAILGUN: Drift / Quake / Wafer / Cleave smashes through an active Server Rack
    if (cls.isImpactDrift && !cls.isRack) {
      const strikeX = bx + fx * 3.8;
      const strikeZ = bz + fz * 3.8;
      const rack = this._findObject('rack', (o) => distXZ(o.x, o.z, strikeX, strikeZ) <= o.radius + 4.5);
      if (rack) {
        const res = this._trigger('busbar_railgun', {
          pos: { x: rack.x, y: 1.1, z: rack.z },
          dir: { x: fx, y: 0, z: fz },
          sourceAttackId: payload.attackId,
          boss,
          hazardSpawn: {
            kind: 'busbar_shrapnel_cone',
            x: rack.x,
            z: rack.z,
            yaw,
            radius: 9.5,
            angle: 0.95,
            duration: 0.25,
            damage: SYNERGY_CATALOG.busbar_railgun.bonusDamage,
            staminaDamage: SYNERGY_CATALOG.busbar_railgun.staminaDamage,
            forceGuardBreak: true,
          },
        });
        if (res) {
          this._activeObjects.delete(rack.id);
          if (this._simHooks.consumeHazard) this._simHooks.consumeHazard(rack.id);
          triggered.push(res);
        }
      }
    }

    // 3. PRISM REFRACTION SPLIT: Laser/Sky-Beam sweeps through an active Wafer or Prism-Core Halo
    if (cls.isLaser) {
      const endX = bx + fx * 16.0;
      const endZ = bz + fz * 16.0;
      const refractor = this._findObject('refractor', (o) =>
        pointToSegmentDistXZ(o.x, o.z, bx, bz, endX, endZ) <= o.radius + 3.0
      );
      if (refractor) {
        const res = this._trigger('prism_refraction', {
          pos: { x: refractor.x, y: 1.2, z: refractor.z },
          dir: { x: fx, y: 0, z: fz },
          sourceAttackId: payload.attackId,
          boss,
          hazardSpawn: {
            kind: 'prism_refracted_tribeam',
            x: refractor.x,
            z: refractor.z,
            yaw,
            radius: 13.0,
            spreadCount: 3,
            angle: 0.49, // ~28 deg per split beam
            duration: 0.30,
            damage: SYNERGY_CATALOG.prism_refraction.bonusDamage,
            staminaDamage: SYNERGY_CATALOG.prism_refraction.staminaDamage,
          },
        });
        if (res) triggered.push(res);
      }
    }

    // 4. CENTRIFUGAL HEAT VENT: High-RPM Spin while riding hot (Heat >= 65%, not throttled)
    if (cls.isSpin && heat >= 65 && !boss.thermalThrottled) {
      const res = this._trigger('cryo_vent_spin', {
        pos: { x: bx, y: 1.0, z: bz },
        sourceAttackId: payload.attackId,
        boss,
        skipDirectDamage: true,
        hazardSpawn: {
          kind: 'cryo_vent_ring',
          x: bx,
          z: bz,
          radius: 4.8,
          duration: 0.22,
          damage: SYNERGY_CATALOG.cryo_vent_spin.bonusDamage,
          staminaDamage: SYNERGY_CATALOG.cryo_vent_spin.staminaDamage,
        },
      });
      if (res) triggered.push(res);
    }

    // 5. 5x HALLUCINATED FRAME: Phase 2 4x Frame-Gen Combo while Overclocked (Heat 75..99)
    if (cls.isFrameGen && (boss.phase === 2 || payload.phase === 2) && heat >= 75 && heat < 100 && !boss.thermalThrottled) {
      const res = this._trigger('phantom_5th_frame', {
        pos: { x: bx + fx * 3.2, y: 1.3, z: bz + fz * 3.2 },
        sourceAttackId: payload.attackId,
        boss,
        skipDirectDamage: true, // dealt via delayed +0.52s 5th echo!
      });
      if (res) {
        this._pendingEchoes.push({
          synergyId: 'phantom_5th_frame',
          triggerAt: this.simTime + 0.52,
          origin: { x: bx + fx * 3.2, z: bz + fz * 3.2 },
          pos: { x: bx + fx * 3.2, y: 1.2, z: bz + fz * 3.2 },
          radius: 4.8,
          damage: SYNERGY_CATALOG.phantom_5th_frame.bonusDamage,
          staminaDamage: SYNERGY_CATALOG.phantom_5th_frame.staminaDamage,
          poiseDamage: SYNERGY_CATALOG.phantom_5th_frame.poiseDamage,
        });
        triggered.push(res);
      }
    }

    return triggered;
  }

  /**
   * Evaluate tactical soulslike mind-game & flow combos when a Boss attack connects on an Employee!
   * @param {any} payload
   * @returns {Array<any>} triggered synergies
   */
  onEmployeeHit(payload = {}) {
    const triggered = [];
    const attackId = String(payload.attackId || 'unknown');
    const pos = payload.pos || { x: 0, y: 1.0, z: 0 };
    const cls = classifyAttack(payload);

    // 6. EXIT INTERVIEW OKI: Grab Slam -> Heavy/Delayed/Cleave wake-up punish within 2.6s
    if (!cls.isGrab && cls.isHeavyDelayed && (this.simTime - this._lastGrabSlamTime) <= 2.6) {
      const res = this._trigger('exit_interview_oki', { pos, sourceAttackId: attackId });
      if (res) {
        this._lastGrabSlamTime = -999;
        triggered.push(res);
      }
    }

    // 7. QUARTERLY FRAME TRAP: Feint or Fast Check -> Roll-Catch / Counter hit within 3.2s
    const isRollCatch = Boolean(payload.isRollCatch || payload.reason === 'ROLL_CATCH' || payload.isCounter);
    const primedMindgame = (this.simTime - this._lastFeintTime) <= 3.2 || (this.simTime - this._lastFastCheckTime) <= 3.0;
    if (isRollCatch && primedMindgame) {
      const res = this._trigger('margit_quarterly_review', {
        pos,
        sourceAttackId: attackId,
        confidenceTarget: attackId,
      });
      if (res) {
        this._lastFeintTime = -999;
        triggered.push(res);
      }
    }

    // 8. HOSTILE ACQUISITION: Stamina Exhaustion -> Grab or Heavy Slam within 2.5s
    const empExhausted = Boolean(payload.reason === 'EXHAUSTED_PUNISH') || (this.simTime - this._lastExhaustedTime) <= 2.5;
    if (empExhausted && (cls.isGrab || cls.isHeavyDelayed)) {
      const res = this._trigger('hostile_acquisition', { pos, sourceAttackId: attackId });
      if (res) {
        this._lastExhaustedTime = -999;
        triggered.push(res);
      }
    }

    // 9. COVERAGE DENIED: Heal Interrupt (<0.85s) -> Immediate Follow-Up within 2.4s
    const isHealIntercept = Boolean(payload.reason === 'HEAL_INTERCEPT');
    if (!isHealIntercept && (this.simTime - this._lastHealInterceptTime) <= 2.4) {
      const res = this._trigger('coverage_denied', { pos, sourceAttackId: attackId });
      if (res) {
        this._lastHealInterceptTime = -999;
        triggered.push(res);
      }
    }

    // 10. KEYNOTE FLOW STATE: 4 distinct attackIds landed within 11.0s with zero consecutive repeats
    if (attackId && attackId !== 'unknown' && !attackId.startsWith('synergy_')) {
      const last = this._recentDistinctHits[this._recentDistinctHits.length - 1];
      if (last && last.attackId === attackId) {
        // Repeating breaks flow streak cleanly!
        this._recentDistinctHits = [{ attackId, time: this.simTime }];
      } else {
        this._recentDistinctHits.push({ attackId, time: this.simTime });
        const unique = new Set(this._recentDistinctHits.map((h) => h.attackId));
        if (unique.size >= 4) {
          const res = this._trigger('full_keynote_flow', {
            pos,
            sourceAttackId: attackId,
            confidenceTarget: '__ALL__',
            meta: { chainIds: Array.from(unique) },
          });
          if (res) {
            this._recentDistinctHits.length = 0;
            triggered.push(res);
          }
        }
      }
    }

    return triggered;
  }

  // --- Core Synergy Execution & Persistent Codex ---

  _findObject(kind, predicate) {
    for (const obj of this._activeObjects.values()) {
      if (obj.kind === kind && this.simTime < obj.expiresAt && predicate(obj)) {
        return obj;
      }
    }
    return null;
  }

  _trigger(synergyId, ctx = {}) {
    const def = SYNERGY_CATALOG[synergyId];
    if (!def) return null;

    const readyAt = this._cooldowns.get(synergyId) ?? -999;
    if (this.simTime < readyAt) return null;
    this._cooldowns.set(synergyId, this.simTime + def.cooldownSec);

    // Update persistent codex
    const prevEntry = this.codex.discovered[synergyId];
    const isNewDiscovery = !prevEntry;
    if (isNewDiscovery) {
      this.codex.discovered[synergyId] = { firstAt: Date.now(), count: 1 };
    } else {
      prevEntry.count += 1;
    }
    this.codex.totalTriggers += 1;
    this._saveCodex();

    // Update run telemetry
    this.runCountById[synergyId] = (this.runCountById[synergyId] || 0) + 1;
    this.totalBonusDamage += def.bonusDamage;
    const record = {
      id: def.id,
      name: def.name,
      category: def.category,
      recipe: def.recipe,
      badge: def.badge,
      color: def.color,
      bonusDamage: def.bonusDamage,
      heatDelta: def.heatDelta,
      overclockDelta: def.overclockDelta,
      isNewDiscovery,
      discoveredCount: Object.keys(this.codex.discovered).length,
      totalCatalog: SYNERGY_LIST.length,
      time: Number(this.simTime.toFixed(2)),
      pos: ctx.pos || { x: 0, y: 1, z: 0 },
      sourceAttackId: ctx.sourceAttackId || null,
    };
    this.runTriggers.push(record);

    // Execute mechanical gameplay payoffs via simHooks (supports both canonical & extras-hub aliases!)
    if (ctx.hazardSpawn && this._simHooks.spawnSynergyHazard) {
      this._simHooks.spawnSynergyHazard(ctx.hazardSpawn);
    } else if (!ctx.skipDirectDamage && def.bonusDamage > 0) {
      if (this._simHooks.applyBonusDamage) {
        this._simHooks.applyBonusDamage({
          amount: def.bonusDamage,
          reason: `SYNERGY_${def.id.toUpperCase()}`,
          poiseDamage: def.poiseDamage,
          staminaDamage: def.staminaDamage,
          forceGuardBreak: Boolean(def.forceGuardBreak),
          pos: record.pos,
        });
      } else if (this._simHooks.damageEmployee) {
        this._simHooks.damageEmployee(def.bonusDamage, record);
      }
    }
    if (def.heatDelta) {
      if (this._simHooks.modifyBossHeat) {
        this._simHooks.modifyBossHeat(def.heatDelta);
      } else if (def.heatDelta < 0 && this._simHooks.coolBossHeat) {
        this._simHooks.coolBossHeat(Math.abs(def.heatDelta));
      }
    }
    if (def.overclockDelta) {
      if (this._simHooks.modifyBossOverclock) {
        this._simHooks.modifyBossOverclock(def.overclockDelta);
      } else if (def.overclockDelta > 0 && this._simHooks.grantBossOverclock) {
        this._simHooks.grantBossOverclock(def.overclockDelta);
      }
    }
    if (def.confidenceDelta && this._simHooks.adjustCallConfidence) {
      this._simHooks.adjustCallConfidence(ctx.confidenceTarget || '__ALL__', def.confidenceDelta);
    }
    if (this._simHooks.applyMarketShock) {
      this._simHooks.applyMarketShock(def.marketDeltaT, `${def.name}: ${def.badge}`, 'bull', def.id, def.ratingPts);
    }
    if (this._simHooks.onSynergyTriggered) {
      this._simHooks.onSynergyTriggered(record);
    }

    // Emit canonical visual/audio/WorkLink/HUD events
    this._emitBus(SYNERGY_EVENTS.TRIGGERED, record);
    if (isNewDiscovery) {
      this._emitBus(SYNERGY_EVENTS.DISCOVERED, record);
    }
    this._emitBus(EVENTS.VFX_BURST, {
      kind: def.vfxKind,
      pos: record.pos,
      dir: ctx.dir || { x: 0, y: 1, z: 0 },
      scale: 1.35,
      color: def.color,
      meta: { synergyId: def.id, name: def.name },
    });
    this._emitBus(EVENTS.SFX_TRIGGER, { id: def.sfxId, pos: record.pos, volume: 0.92, pitch: 1.0 });
    this._emitBus(EVENTS.CAMERA_TRAUMA, { amount: def.trauma, fovKick: 3.5 });
    if (def.hitstopSec > 0) {
      this._emitBus(EVENTS.HITSTOP, { duration: def.hitstopSec });
    }
    this._emitBus(EVENTS.WORKLINK_CHAT_MSG, {
      speakerId: 'worklink_crowd',
      speakerName: 'All-Hands Chat',
      role: 'Engineering',
      text: def.chatLine,
      tag: 'synergy',
    });

    // Check codex milestone achievements
    if (isNewDiscovery) {
      const count = record.discoveredCount;
      for (const ach of CODEX_ACHIEVEMENTS) {
        if (count >= ach.count && !this.codex.achievements[ach.id]) {
          this.codex.achievements[ach.id] = Date.now();
          this._saveCodex();
          this._emitBus(EVENTS.ACHIEVEMENT_UNLOCKED, {
            id: ach.id,
            title: ach.title,
            desc: ach.desc,
          });
        }
      }
    }

    return record;
  }

  _emitBus(event, payload) {
    if (this._bus && typeof this._bus.emit === 'function') {
      this._bus.emit(event, payload);
    }
  }

  _loadCodex() {
    const empty = { version: 1, totalTriggers: 0, discovered: {}, achievements: {} };
    if (!this._persist) return empty;
    try {
      const raw = this._storage.getItem(SYNERGY_STORAGE_KEY);
      if (!raw) return empty;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return empty;
      return {
        version: 1,
        totalTriggers: Number(parsed.totalTriggers || 0),
        discovered: parsed.discovered && typeof parsed.discovered === 'object' ? parsed.discovered : {},
        achievements: parsed.achievements && typeof parsed.achievements === 'object' ? parsed.achievements : {},
      };
    } catch {
      return empty;
    }
  }

  _saveCodex() {
    if (!this._persist) return;
    try {
      this._storage.setItem(SYNERGY_STORAGE_KEY, JSON.stringify(this.codex));
    } catch {
      // Ignore quota errors
    }
  }

  /** Snapshot for UI codex, Post-Mortem, and window.__QA__ telemetry. */
  getSnapshot() {
    const discoveredIds = Object.keys(this.codex.discovered);
    return {
      discoveredCount: discoveredIds.length,
      totalCatalog: SYNERGY_LIST.length,
      discoveredIds,
      runTriggerCount: this.runTriggers.length,
      runCountById: { ...this.runCountById },
      totalBonusDamage: this.totalBonusDamage,
      activeAnchors: this._activeObjects.size,
      entries: SYNERGY_LIST.map((def) => ({
        id: def.id,
        name: def.name,
        category: def.category,
        recipe: def.recipe,
        hint: def.hint,
        badge: def.badge,
        color: def.color,
        discovered: Boolean(this.codex.discovered[def.id]),
        count: this.codex.discovered[def.id]?.count || 0,
      })),
    };
  }
}

export function createAttackSynergyEngine(options = {}) {
  return new AttackSynergyEngine(options);
}

export default AttackSynergyEngine;
