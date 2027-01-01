/**
 * src/attacks/p1/combo-matrix.js
 * Phase 1 Boss "Executive Cadence" — Signature Soulslike Flow-Cancel Chains,
 * Keynote Variety Streak & Anti-Spam Fatigue Engine for Jett Mercer.
 *
 * Owner: Session 25 (@attacks1 Lead)
 * 100% Pure Native ES Module — ZERO top-level Three.js or DOM imports (Node 24 + Browser safe).
 *
 * Design Philosophy (Gabe Newell's Law):
 *   "The degree to which the game recognizes and responds to players' choices and actions."
 * Great soulslike bosses don't just trigger 12 isolated buttons — they weave devastating
 * multi-move patterns that branch dynamically based on what the player chooses next,
 * reward mastering the full kit, and naturally punish mindless single-move spam.
 */

import { ATTACK_SLOTS } from '../../contracts/constants.js';

export const P1_CADENCE_EVENTS = Object.freeze({
  FLOW_CHAIN: 'p1:flow_chain',
  VARIETY_STREAK: 'p1:variety_streak',
  SPAM_FATIGUE: 'p1:spam_fatigue',
  FOLLOWUPS_CHANGED: 'p1:followups_changed',
});

/**
 * 8 Named Phase 1 Boss Flow-Cancel Chains.
 * Triggered when chaining `from` -> `to` within `windowSec` after `from` enters late active / recovery.
 * Bonuses are calibrated strictly inside notes/soulslike-combat-spec.md (@6) so flow chains feel
 * exhilarating & skill-expressive without breaking fair human reaction or stamina counterplay!
 */
export const P1_FLOW_CHAINS = Object.freeze([
  Object.freeze({
    id: 'flow_restructuring',
    name: 'THE RESTRUCTURING',
    from: 'p1_flat_org_combo',
    to: 'p1_pink_slip_grab',
    toSlot: ATTACK_SLOTS.EXEC_TAP,
    windowSec: 0.95,
    windupDeltaSec: -0.10, // still >= 0.52s fair human reaction!
    damageMult: 1.08,
    poiseMult: 1.15,
    heatDelta: -4,
    overclockBonus: 10,
    cooldownRefundSec: 0.6,
    color: '#FF3B5C',
    synergyHint: 'Breaks shield turtles & parry-fishers expecting Hit 3!',
    chatLine: 'HE CANCELED THE COMBO RIGHT INTO A GRAB—DON\'T BLOCK!',
    bossBark: 'Let\'s skip the third review and take this offline.',
  }),
  Object.freeze({
    id: 'flow_quarterly_beat',
    name: 'QUARTERLY BEAT',
    from: 'p1_oven_pull',
    to: 'p1_hockey_stick',
    toSlot: ATTACK_SLOTS.SLAM_HOLD,
    windowSec: 1.15,
    windupDeltaSec: -0.10,
    damageMult: 1.10,
    poiseMult: 1.12,
    heatDelta: -4,
    overclockBonus: 10,
    cooldownRefundSec: 0.7,
    color: '#4CFF1A',
    synergyHint: 'Punishes backward panic-rollers escaping the Oven thermal ring!',
    chatLine: 'Oven slam straight into the Q4 guidance chart?!',
    bossBark: 'Fresh out of the oven—and straight up the curve!',
  }),
  Object.freeze({
    id: 'flow_channel_stuffing',
    name: 'CHANNEL STUFFING',
    from: 'p1_wafer_discus',
    to: 'p1_buy_more_barrage',
    toSlot: ATTACK_SLOTS.OVERCLOCK_TAP,
    windowSec: 1.25,
    windupDeltaSec: -0.10,
    damageMult: 1.08,
    poiseMult: 1.10,
    heatDelta: -5,
    overclockBonus: 12,
    cooldownRefundSec: 1.0,
    color: '#E6B84C',
    synergyHint: 'Layers homing GPU crates over the returning golden wafer arc!',
    chatLine: 'Wafer return + twelve crates at once—where do you even roll?!',
    bossBark: 'Clean yield—now double the allocation!',
  }),
  Object.freeze({
    id: 'flow_hostile_takeover',
    name: 'HOSTILE TAKEOVER',
    from: 'p1_caster_drift',
    to: 'p1_chair_cleave',
    toSlot: ATTACK_SLOTS.STRIKE_HOLD,
    windowSec: 1.10,
    windupDeltaSec: -0.12,
    damageMult: 1.10,
    poiseMult: 1.15,
    heatDelta: -4,
    overclockBonus: 10,
    cooldownRefundSec: 0.6,
    color: '#FFB547',
    synergyHint: 'Channels Akira drift momentum into a hyper-torqued 360° flank-shredder!',
    chatLine: 'Watch the chair torque—he didn\'t stop spinning after the drift!',
    bossBark: 'Full three-sixty pivot—zero friction.',
  }),
  Object.freeze({
    id: 'flow_thermal_runaway',
    name: 'THERMAL RUNAWAY',
    from: 'p1_coolant_spill',
    to: 'p1_laser_sweep',
    toSlot: ATTACK_SLOTS.KEYNOTE_HOLD,
    windowSec: 1.35,
    windupDeltaSec: -0.10,
    damageMult: 1.10,
    poiseMult: 1.10,
    heatDelta: -5,
    overclockBonus: 12,
    cooldownRefundSec: 0.8,
    color: '#00F0A8',
    synergyHint: 'Sweeps the PrismTrace laser across conductive coolant pools for flash-boil detonation!',
    chatLine: 'THE LASER JUST IGNITED THE ENTIRE COOLANT FLOOR!',
    bossBark: 'Ray-traced phase-change cooling—watch your footing.',
  }),
  Object.freeze({
    id: 'flow_all_hands_closer',
    name: 'ALL-HANDS CLOSER',
    from: 'p1_rack_drop',
    to: 'p1_table_quake',
    toSlot: ATTACK_SLOTS.OVERCLOCK_HOLD,
    windowSec: 1.45,
    windupDeltaSec: -0.12,
    damageMult: 1.12,
    poiseMult: 1.20,
    heatDelta: -6,
    overclockBonus: 0,
    cooldownRefundSec: 1.2,
    color: '#4CFF1A',
    synergyHint: 'Drops the hydraulic throne while VGX-7200 racks stand—chain-shatters the entire cage!',
    chatLine: 'THREE RACKS DOWN AND HE\'S PUMPING THE CHAIR PISTON—BRACE!!',
    bossBark: 'Ship it today. Rebalance guidance tomorrow.',
  }),
  Object.freeze({
    id: 'flow_speed_of_light',
    name: 'SPEED OF LIGHT',
    from: 'p1_laser_sweep',
    to: 'p1_caster_drift',
    toSlot: ATTACK_SLOTS.EXEC_HOLD,
    windowSec: 1.15,
    windupDeltaSec: -0.10,
    damageMult: 1.08,
    poiseMult: 1.12,
    heatDelta: -4,
    overclockBonus: 10,
    cooldownRefundSec: 0.6,
    color: '#38F8C4',
    synergyHint: 'Punishes employees who rolled inward under the Keynote Laser close blindspot!',
    chatLine: 'Rolled inside the beam and walked straight into five steel casters!',
    bossBark: 'You dodge at bureaucratic speed. I drift at the speed of light.',
  }),
  Object.freeze({
    id: 'flow_executive_exit',
    name: 'EXECUTIVE EXIT',
    from: 'p1_pink_slip_grab',
    to: 'p1_oven_pull',
    toSlot: ATTACK_SLOTS.SLAM_TAP,
    windowSec: 1.40,
    windupDeltaSec: -0.08,
    damageMult: 1.10,
    poiseMult: 1.15,
    heatDelta: -4,
    overclockBonus: 10,
    cooldownRefundSec: 0.6,
    color: '#FF5A1F',
    synergyHint: 'Brutal wake-up okizeme: TERMINATED slam straight into an oven-baked GPU slab!',
    chatLine: 'Badge revoked AND fresh out of the oven on wake-up?!',
    bossBark: 'One more thing before security escorts you out.',
  }),
]);

/**
 * Variety Streak tiers ("KEYNOTE FLOW") — rewards weaving distinct P1 moves!
 */
export const VARIETY_TIERS = Object.freeze([
  Object.freeze({ uniqueCount: 3, label: 'KEYNOTE MOMENTUM', overclockMult: 1.10, heatCool: 3, damageMult: 1.04 }),
  Object.freeze({ uniqueCount: 5, label: 'FULL-STACK DOMINANCE', overclockMult: 1.20, heatCool: 5, damageMult: 1.08 }),
  Object.freeze({ uniqueCount: 8, label: 'SOVEREIGN KEYNOTE', overclockMult: 1.32, heatCool: 8, damageMult: 1.12 }),
]);

/**
 * Anti-Spam Diminishing Returns ("REPETITIVE SLIDE DECK") — prevents single-move spam cheese!
 */
export const SPAM_FATIGUE_CONFIG = Object.freeze({
  thresholdRepeats: 3,         // kicks in on 3rd consecutive cast of identical attackId
  recoveryAddPerStack: 0.08,   // +80ms extra punish window per spam stack
  maxRecoveryAdd: 0.24,        // capped +240ms
  extraHeatPerStack: 5,        // +5 heat per stack
  maxExtraHeat: 15,
  damageScalePerStack: 0.92,   // gentle -8% dmg decay on 3rd+ identical repeat
  minDamageScale: 0.78,
});

const CHAINS_BY_FROM = new Map();
const CHAIN_PAIR_MAP = new Map();
for (const chain of P1_FLOW_CHAINS) {
  if (!CHAINS_BY_FROM.has(chain.from)) CHAINS_BY_FROM.set(chain.from, []);
  CHAINS_BY_FROM.get(chain.from).push(chain);
  CHAIN_PAIR_MAP.set(`${chain.from}->${chain.to}`, chain);
}

/**
 * Get all signature Phase 1 flow follow-ups from a given attackId (for HUD highlights & AI).
 * @param {string} attackId
 */
export function getP1FlowFollowups(attackId) {
  return CHAINS_BY_FROM.get(attackId) || [];
}

/**
 * Look up a specific named flow chain between two P1 attacks.
 * @param {string} prevAttackId
 * @param {string} nextAttackId
 */
export function findP1FlowChain(prevAttackId, nextAttackId) {
  if (!prevAttackId || !nextAttackId) return null;
  return CHAIN_PAIR_MAP.get(`${prevAttackId}->${nextAttackId}`) || null;
}

/**
 * Stateful, deterministic Phase 1 Executive Cadence tracker (1 instance per duel/sim).
 * Zero DOM/Three.js dependencies; works identically in Node 24 balance sims and live browser.
 */
export class P1ComboMatrix {
  constructor(eventBus = null) {
    this.eventBus = eventBus;
    this.reset();
  }

  reset() {
    this.lastAttackId = null;
    this.lastAttackEndTime = -999;
    this.lastAttackHitConnected = false;
    this.recentUnique = [];          // rolling unique attack IDs in current variety streak
    this.consecutiveId = null;
    this.consecutiveCount = 0;
    this.discoveredChains = new Set();
    this.stats = {
      flowChainsTriggered: 0,
      maxVarietyStreak: 0,
      spamFatigueTriggered: 0,
      uniqueUsedThisFight: new Set(),
    };
  }

  /**
   * Notify when a Phase 1 attack completes active frames or enters recovery, opening its flow window.
   */
  markAttackWindowOpen(attackId, simTime, hitConnected = false) {
    if (!attackId) return;
    this.lastAttackId = attackId;
    this.lastAttackEndTime = simTime;
    this.lastAttackHitConnected = Boolean(hitConnected);

    const followups = getP1FlowFollowups(attackId);
    if (followups.length > 0 && this.eventBus?.emit) {
      this.eventBus.emit(P1_CADENCE_EVENTS.FOLLOWUPS_CHANGED, {
        fromAttackId: attackId,
        followups: followups.map((c) => ({ id: c.id, name: c.name, to: c.to, toSlot: c.toSlot, color: c.color })),
        expiresAt: simTime + Math.max(...followups.map((c) => c.windowSec)),
      });
    }
  }

  /**
   * Evaluate & record a new Phase 1 attack cast.
   * Returns exact modifiers (windupDeltaSec, recoveryDeltaSec, damageMult, poiseMult,
   * heatDelta, overclockBonus, cooldownRefundSec, flowChain, varietyTier, spamStacks)
   * that BossController / GameEngine can apply directly without mutating the attack definition!
   */
  onAttackCast(attackId, simTime = 0) {
    const out = {
      attackId,
      flowChain: null,
      varietyTier: null,
      uniqueStreak: 0,
      spamStacks: 0,
      windupDeltaSec: 0,
      recoveryDeltaSec: 0,
      damageMult: 1.0,
      poiseMult: 1.0,
      heatDelta: 0,
      overclockBonus: 0,
      overclockMult: 1.0,
      cooldownRefundSec: 0,
    };
    if (!attackId) return out;

    this.stats.uniqueUsedThisFight.add(attackId);

    // 1. Check Named Signature Flow Chain!
    if (this.lastAttackId) {
      const chain = findP1FlowChain(this.lastAttackId, attackId);
      const dtSincePrev = simTime - this.lastAttackEndTime;
      if (chain && dtSincePrev >= 0 && dtSincePrev <= chain.windowSec) {
        out.flowChain = chain;
        out.windupDeltaSec += chain.windupDeltaSec;
        out.damageMult *= chain.damageMult;
        out.poiseMult *= chain.poiseMult;
        out.heatDelta += chain.heatDelta;
        out.overclockBonus += chain.overclockBonus;
        out.cooldownRefundSec += chain.cooldownRefundSec;
        this.stats.flowChainsTriggered++;
        const firstDiscovery = !this.discoveredChains.has(chain.id);
        this.discoveredChains.add(chain.id);
        this.eventBus?.emit?.(P1_CADENCE_EVENTS.FLOW_CHAIN, {
          chain,
          from: this.lastAttackId,
          to: attackId,
          firstDiscovery,
          simTime,
        });
      }
    }

    // 2. Track Consecutive Repeat vs Keynote Variety Streak
    if (this.consecutiveId === attackId) {
      this.consecutiveCount++;
      this.recentUnique = [attackId]; // repeating resets variety streak
    } else {
      this.consecutiveId = attackId;
      this.consecutiveCount = 1;
      if (!this.recentUnique.includes(attackId)) {
        this.recentUnique.push(attackId);
      } else {
        // Soft slide: keep distinct tail up to current cast
        const idx = this.recentUnique.indexOf(attackId);
        this.recentUnique = [...this.recentUnique.slice(idx + 1), attackId];
      }
    }

    out.uniqueStreak = this.recentUnique.length;
    if (out.uniqueStreak > this.stats.maxVarietyStreak) {
      this.stats.maxVarietyStreak = out.uniqueStreak;
    }

    // Apply Keynote Variety Streak rewards
    let activeTier = null;
    for (const tier of VARIETY_TIERS) {
      if (out.uniqueStreak >= tier.uniqueCount) activeTier = tier;
    }
    if (activeTier) {
      out.varietyTier = activeTier;
      out.overclockMult *= activeTier.overclockMult;
      out.heatDelta -= activeTier.heatCool;
      out.damageMult *= activeTier.damageMult;
      if (out.uniqueStreak === activeTier.uniqueCount) {
        this.eventBus?.emit?.(P1_CADENCE_EVENTS.VARIETY_STREAK, {
          tier: activeTier,
          uniqueStreak: out.uniqueStreak,
          simTime,
        });
      }
    }

    // 3. Apply Anti-Spam Fatigue on 3rd+ consecutive identical move
    if (this.consecutiveCount >= SPAM_FATIGUE_CONFIG.thresholdRepeats) {
      const stacks = this.consecutiveCount - SPAM_FATIGUE_CONFIG.thresholdRepeats + 1;
      out.spamStacks = stacks;
      out.recoveryDeltaSec += Math.min(
        SPAM_FATIGUE_CONFIG.maxRecoveryAdd,
        stacks * SPAM_FATIGUE_CONFIG.recoveryAddPerStack
      );
      out.heatDelta += Math.min(
        SPAM_FATIGUE_CONFIG.maxExtraHeat,
        stacks * SPAM_FATIGUE_CONFIG.extraHeatPerStack
      );
      out.damageMult *= Math.max(
        SPAM_FATIGUE_CONFIG.minDamageScale,
        Math.pow(SPAM_FATIGUE_CONFIG.damageScalePerStack, stacks)
      );
      this.stats.spamFatigueTriggered++;
      this.eventBus?.emit?.(P1_CADENCE_EVENTS.SPAM_FATIGUE, {
        attackId,
        stacks,
        recoveryDeltaSec: out.recoveryDeltaSec,
        extraHeat: Math.min(SPAM_FATIGUE_CONFIG.maxExtraHeat, stacks * SPAM_FATIGUE_CONFIG.extraHeatPerStack),
        simTime,
      });
    }

    // Clamp combined damage multiplier safely so no stack ever breaks soulslike combat law
    out.damageMult = Math.max(0.75, Math.min(1.25, out.damageMult));

    // Update last attack anchor for subsequent flow checks
    this.lastAttackId = attackId;
    this.lastAttackEndTime = simTime;
    return out;
  }

  /**
   * Read-only HUD / QA telemetry snapshot.
   */
  getSnapshot(simTime = 0) {
    const activeFollowups = this.lastAttackId
      ? getP1FlowFollowups(this.lastAttackId).filter((c) => simTime - this.lastAttackEndTime <= c.windowSec)
      : [];
    return {
      lastAttackId: this.lastAttackId,
      uniqueStreak: this.recentUnique.length,
      consecutiveId: this.consecutiveId,
      consecutiveCount: this.consecutiveCount,
      activeFollowupSlots: activeFollowups.map((c) => c.toSlot),
      activeFollowupNames: activeFollowups.map((c) => c.name),
      flowChainsTriggered: this.stats.flowChainsTriggered,
      discoveredChains: Array.from(this.discoveredChains),
      uniqueUsedCount: this.stats.uniqueUsedThisFight.size,
      maxVarietyStreak: this.stats.maxVarietyStreak,
    };
  }
}

/**
 * Optional browser-only 2-draw-call GLSL Executive Cadence Caster Aura around Jett's chair!
 * Glows Verdant Emerald -> Gold -> Overclock Cyan as Keynote Variety Streak climbs (3/5/8),
 * pulses crimson-emerald during active Flow-Cancel Chain windows, and auto-culls (0 DC) when idle.
 * Pure Node-safe: NEVER imports Three.js at top level (receives THREE dynamically).
 */
export function createCadenceVisuals(THREE, ctx = {}) {
  if (!THREE) return null;
  const root = new THREE.Group();
  root.name = 'p1_executive_cadence_aura';
  root.visible = false;

  const parent = ctx.rootGroup || ctx.effectsGroup || ctx.scene;
  if (parent) parent.add(root);

  const ringGeo = new THREE.RingGeometry(1.05, 1.85, 36, 1);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
      uFlowPulse: { value: 0 },
      uColorA: { value: new THREE.Color('#4CFF1A') },
      uColorB: { value: new THREE.Color('#E6B84C') },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vPos;
      void main() {
        vUv = uv;
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uIntensity;
      uniform float uFlowPulse;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;
      varying vec3 vPos;
      void main() {
        float r = length(vPos.xz);
        float angle = atan(vPos.z, vPos.x);
        float ringMask = smoothstep(1.05, 1.24, r) * (1.0 - smoothstep(1.62, 1.85, r));
        float hexWave = 0.55 + 0.45 * sin(angle * 6.0 - uTime * (4.0 + uFlowPulse * 5.0));
        float radialPulse = 0.7 + 0.3 * sin(r * 14.0 - uTime * 8.0);
        vec3 col = mix(uColorA, uColorB, clamp(uFlowPulse * 0.75 + 0.25 * hexWave, 0.0, 1.0));
        float alpha = ringMask * hexWave * radialPulse * clamp(uIntensity, 0.0, 1.0) * 0.75;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col * (1.3 + uFlowPulse * 0.8), alpha);
      }
    `,
  });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.position.y = 0.035;
  root.add(ringMesh);

  // Outer hexagonal keynote telemetry ticks (1 draw call)
  const outerGeo = new THREE.RingGeometry(1.92, 2.08, 6, 1);
  outerGeo.rotateX(-Math.PI / 2);
  const outerMat = new THREE.MeshBasicMaterial({
    color: 0x4cff1a,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const outerMesh = new THREE.Mesh(outerGeo, outerMat);
  outerMesh.position.y = 0.04;
  root.add(outerMesh);

  let pulseDecay = 0;
  let elapsed = 0;

  return {
    root,
    triggerFlowPulse(hexColor = '#E6B84C') {
      pulseDecay = 1.0;
      ringMat.uniforms.uColorB.value.set(hexColor);
    },
    update(bossState, cadenceSnap, dt = 1 / 60) {
      elapsed += dt;
      pulseDecay = Math.max(0, pulseDecay - dt * 1.8);
      if (!bossState || bossState.phase === 2) {
        root.visible = false;
        return;
      }
      const streak = cadenceSnap?.uniqueStreak || 0;
      const hasFollowup = (cadenceSnap?.activeFollowupSlots?.length || 0) > 0;
      const targetIntensity = streak >= 3 ? Math.min(1, 0.35 + (streak - 2) * 0.14) : (hasFollowup ? 0.32 : 0);
      const totalVis = Math.max(targetIntensity, pulseDecay);
      if (totalVis < 0.02) {
        root.visible = false;
        return;
      }
      root.visible = true;
      root.position.set(bossState.x ?? bossState.pos?.x ?? 0, 0, bossState.z ?? bossState.pos?.z ?? 0);
      ringMat.uniforms.uTime.value = elapsed;
      ringMat.uniforms.uIntensity.value = totalVis;
      ringMat.uniforms.uFlowPulse.value = Math.max(pulseDecay, hasFollowup ? 0.45 : 0);
      ringMat.uniforms.uColorA.value.set(streak >= 8 ? '#00F0A8' : streak >= 5 ? '#E6B84C' : '#4CFF1A');
      outerMesh.rotation.y = elapsed * (0.9 + pulseDecay * 2.5);
      outerMesh.scale.setScalar(1.0 + pulseDecay * 0.25);
      outerMat.opacity = Math.min(0.85, totalVis * 0.65);
      outerMat.color.set(hasFollowup ? 0xffb547 : 0x4cff1a);
    },
    dispose() {
      if (root.parent) root.parent.remove(root);
      ringGeo.dispose();
      ringMat.dispose();
      outerGeo.dispose();
      outerMat.dispose();
    },
  };
}

export const p1ComboMatrix = new P1ComboMatrix();

export default p1ComboMatrix;
