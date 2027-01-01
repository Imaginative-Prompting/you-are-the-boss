/**
 * src/attacks/p2/singularity-flow.js
 * Phase 2 Boss Combo-Branch Cancel & Singularity Resonance System ("Mercer, Overclocked Singularity").
 *
 * Owner: Session 38 (Lead: Dept 5 — Phase 2 Attacks, @attacks2)
 * PURE NATIVE ES MODULE (.js) — ZERO top-level Three.js or DOM imports (Node 24 + Browser safe).
 *
 * Design Pillar (Gabe Newell): "The degree to which the game recognizes and responds to players'
 * choices and actions."
 *
 * What this adds to Phase 2:
 * 1. 8 Curated Boss Combo-Branch Cancels (P2_COMBO_ROUTES): chaining specific Phase 2 attack pairs
 *    cancels the final ~38% of recovery seamlessly into terrifying multi-layer soulslike boss patterns
 *    (e.g., Frame-Gen Combo -> Wafer Cross-Judgment, Monolith Prison -> $10T Sky-Beam,
 *    Bandwidth Blink -> Singularity Grab) with dry Mercer keynote quips & WorkLink panic chat!
 * 2. Singularity Resonance (Tiers 0..4) — Organic Anti-Spam Reward:
 *    - Varying unique Phase 2 attacks builds Resonance (up to Tier 4: OVERCLOCKED SINGULARITY),
 *      trimming Heat buildup (-6%..-18%), accelerating cadence slightly (+4%..+10%), and flaring
 *      Mercer's 6 Seraph wings & dorsal core.
 *    - Repeating the same move twice collapses Resonance to 0 ("REDUNDANT SKU!") and hands
 *      watching employees an immediate WorkLink call-learning read spike (+0.16), naturally
 *      punishing spam without artificial locks.
 * 3. Optional 2-draw-call GLSL Resonance Halo visual controller (createSingularityAuraVisuals).
 */

import { EVENTS } from '../../contracts/events.js';

export const SINGULARITY_EVENTS = Object.freeze({
  ROUTE_TRIGGERED: 'p2:singularity:route',
  RESONANCE_CHANGED: 'p2:singularity:resonance',
  SPAM_COLLAPSE: 'p2:singularity:spam_collapse',
});

export const RESONANCE_TIERS = Object.freeze([
  Object.freeze({ tier: 0, label: 'BASELINE CLOCK', heatMult: 1.0, windupMult: 1.0, auraIntensity: 0.0, color: '#4cff1a' }),
  Object.freeze({ tier: 1, label: 'CLOCK SYNC', heatMult: 0.94, windupMult: 0.98, auraIntensity: 0.3, color: '#4cff1a' }),
  Object.freeze({ tier: 2, label: 'PIPELINE LOCK', heatMult: 0.88, windupMult: 0.95, auraIntensity: 0.6, color: '#00ffaa' }),
  Object.freeze({ tier: 3, label: 'HYPER-THREADED', heatMult: 0.84, windupMult: 0.92, auraIntensity: 0.85, color: '#38f8c4' }),
  Object.freeze({ tier: 4, label: 'OVERCLOCKED SINGULARITY', heatMult: 0.80, windupMult: 0.89, auraIntensity: 1.25, color: '#e6b84c' }),
]);

/**
 * 8 Curated Phase 2 Boss Combo-Branch Patterns.
 * Every route stays fair: recovery cancel opens only after `minRecoveryRatio` (never instant frame-0),
 * preserves full telegraphs on the chained attack, and rewards expressive pattern design.
 */
export const P2_COMBO_ROUTES = Object.freeze([
  Object.freeze({
    id: 'interpolated_verdict',
    name: 'INTERPOLATED VERDICT',
    fromId: 'p2_frame_gen_combo',
    toId: 'p2_wafer_judgment',
    toSlot: 'SLAM_TAP',
    minRecoveryRatio: 0.56,
    windupMult: 0.90,
    heatMult: 0.82,
    overclockBonus: 8,
    color: '#e6b84c',
    sfxCue: 'p2_04_wafer_split_charge',
    bossBark: 'Three generated frames—and one real termination.',
    chatLine: 'THE PHANTOMS ARE STILL SWINGING WHILE HE SPLITS THE WAFER!!',
    hint: 'Chain 4x Frame-Gen Combo into Wafer-Halberd Cross-Judgment during late recovery.',
  }),
  Object.freeze({
    id: 'thermal_lock_in',
    name: 'THERMAL LOCK-IN',
    fromId: 'p2_fan_maelstrom',
    toId: 'p2_thermal_floor',
    toSlot: 'SLAM_HOLD',
    minRecoveryRatio: 0.60,
    windupMult: 0.88,
    heatMult: 0.80,
    overclockBonus: 10,
    color: '#ff5a1f',
    sfxCue: 'p2_09_thermal_plunge',
    bossBark: 'Pull them into the chassis—then raise the junction temp.',
    chatLine: 'He sucked them to center and lit the whole floor grid!!',
    hint: 'Chain Six-Wing Cooling Maelstrom directly into Thermal Throttling Floor.',
  }),
  Object.freeze({
    id: 'global_illumination',
    name: 'GLOBAL ILLUMINATION',
    fromId: 'p2_prism_halos',
    toId: 'p2_prism_cataclysm',
    toSlot: 'KEYNOTE_HOLD',
    minRecoveryRatio: 0.50,
    windupMult: 0.88,
    heatMult: 0.84,
    overclockBonus: 10,
    color: '#38f8c4',
    sfxCue: 'p2_02_prism_charge',
    bossBark: 'Six orbiting mirrors. Real-time path tracing.',
    chatLine: 'Look at the bounce count—who approved this shader budget?!',
    hint: 'Deploy Prism-Core Orbital Sawblades and immediately follow with Ray-Traced Prism Cataclysm.',
  }),
  Object.freeze({
    id: 'zero_latency_restructuring',
    name: 'ZERO-LATENCY RESTRUCTURING',
    fromId: 'p2_bandwidth_blink',
    toId: 'p2_reorg_grab',
    toSlot: 'EXEC_TAP',
    minRecoveryRatio: 0.58,
    windupMult: 0.90,
    heatMult: 0.85,
    overclockBonus: 12,
    color: '#ff2a4b',
    sfxCue: 'p2_06_grab_glint',
    bossBark: 'End-to-end fiber straight into your exit interview.',
    chatLine: 'WAIT—HE BLINK-CANCELED INTO THE CAGE GRAB?!',
    hint: 'Follow Bandwidth Blink Triple-Pierce with Overclock Singularity Grab to catch panic-rolls.',
  }),
  Object.freeze({
    id: 'guidance_lockdown',
    name: 'GUIDANCE LOCKDOWN',
    fromId: 'p2_monolith_prison',
    toId: 'p2_stock_skybeam',
    toSlot: 'DEPLOY_HOLD',
    minRecoveryRatio: 0.55,
    windupMult: 0.88,
    heatMult: 0.82,
    overclockBonus: 10,
    color: '#4cff1a',
    sfxCue: 'p2_11_skybeam_lock',
    bossBark: 'Quarterly guidance locked in—now watch the breakout.',
    chatLine: 'He boxed them in eight server racks and called an orbital $10T beam!!',
    hint: 'Trap the employee with Rack-Scale Monolith Prison, then drop Stock-Split Sky-Beam.',
  }),
  Object.freeze({
    id: 'systolic_convergence',
    name: 'SYSTOLIC CONVERGENCE',
    fromId: 'p2_matrix_meteor',
    toId: 'p2_fan_maelstrom',
    toSlot: 'STRIKE_HOLD',
    minRecoveryRatio: 0.54,
    windupMult: 0.90,
    heatMult: 0.82,
    overclockBonus: 10,
    color: '#00ffaa',
    sfxCue: 'p2_03_maelstrom_spool',
    bossBark: 'Outer matrix rainfall. Inner vortex compression.',
    chatLine: 'You cannot stand outside AND you cannot stand inside!!',
    hint: 'Call Matrix-Core Meteor Rain, then pull them inward with Six-Wing Cooling Maelstrom.',
  }),
  Object.freeze({
    id: 'tape_out_severance',
    name: 'TAPE-OUT SEVERANCE',
    fromId: 'p2_wafer_judgment',
    toId: 'p2_bandwidth_blink',
    toSlot: 'EXEC_HOLD',
    minRecoveryRatio: 0.60,
    windupMult: 0.90,
    heatMult: 0.85,
    overclockBonus: 9,
    color: '#4cff1a',
    sfxCue: 'p2_10_blink_charge',
    bossBark: 'Tape-out complete. Shipping at optical speed.',
    chatLine: 'Dodge the magma fissures AND three teleports?! Come on!',
    hint: 'Chain Wafer-Halberd Cross-Judgment straight into Bandwidth Blink Triple-Pierce.',
  }),
  Object.freeze({
    id: 'keynote_finale',
    name: 'KEYNOTE FINALE',
    fromId: '*',
    toId: 'p2_sovereign_supernova',
    toSlot: 'OVERCLOCK_HOLD',
    requiresResonanceTier: 3,
    minRecoveryRatio: 0.62,
    windupMult: 0.86,
    heatMult: 0.82,
    overclockBonus: 0,
    color: '#e6b84c',
    sfxCue: 'p2_12_supernova_charge',
    bossBark: 'One more thing.',
    chatLine: 'OH NO—HE SAID "ONE MORE THING"!! EVERYBODY RUN!!',
    hint: 'Reach Resonance Tier 3+ (3 unique P2 moves) and cancel into Sovereign Supernova.',
  }),
]);

const ROUTES_BY_PAIR = new Map();
const ROUTES_BY_FROM = new Map();
for (const r of P2_COMBO_ROUTES) {
  ROUTES_BY_PAIR.set(`${r.fromId}->${r.toId}`, r);
  if (r.fromId !== '*') {
    if (!ROUTES_BY_FROM.has(r.fromId)) ROUTES_BY_FROM.set(r.fromId, []);
    ROUTES_BY_FROM.get(r.fromId).push(r);
  }
}

const RESONANCE_DECAY_SEC = 7.5;
const ROUTE_CHAIN_MAX_GAP_SEC = 3.2;

/**
 * Pure-sim Phase 2 Singularity Flow & Anti-Spam Resonance Engine.
 * Zero DOM/Three.js dependencies — runs identically in Node 24 balance sims and browser!
 */
export class SingularityFlowController {
  /**
   * @param {{ bus?: any }} [opts]
   */
  constructor(opts = {}) {
    this.bus = opts.bus || null;
    this.discoveredRoutes = new Set();
    this.resetForFight();
  }

  resetForFight() {
    this.resonanceTier = 0;
    this.maxResonanceReached = 0;
    this.lastAttackId = null;
    this.lastAttackTime = -999;
    this.decayTimer = 0;
    this.recentWindow = []; // last 4 attack IDs
    this.routesTriggeredCount = 0;
    this.spamCollapses = 0;
    this.lastRoute = null;
    this.lastCollapseTime = -999;
    this.simTime = 0;
  }

  /** Step passive Resonance decay during Phase 2 idle time. */
  tick(dt) {
    const step = Math.max(0, Number(dt || 0));
    this.simTime += step;
    if (this.resonanceTier > 0) {
      this.decayTimer += step;
      if (this.decayTimer >= RESONANCE_DECAY_SEC) {
        this.decayTimer = 0;
        this.resonanceTier = Math.max(0, this.resonanceTier - 1);
        this.bus?.emit?.(SINGULARITY_EVENTS.RESONANCE_CHANGED, this.getSnapshot());
      }
    }
  }

  /**
   * Check whether a Phase 2 attack can branch-cancel out of the active attack's late recovery.
   * @param {string | null} fromAttackId
   * @param {string | null} toAttackId
   * @param {number} recoveryProgress - 0..1 progress through current attack's RECOVERY stage
   */
  canBranchCancel(fromAttackId, toAttackId, recoveryProgress = 1.0) {
    if (!fromAttackId || !toAttackId || fromAttackId === toAttackId) {
      return { allowed: false, route: null };
    }
    let route = ROUTES_BY_PAIR.get(`${fromAttackId}->${toAttackId}`) || null;
    if (!route && toAttackId === 'p2_sovereign_supernova' && this.resonanceTier >= 3) {
      route = ROUTES_BY_PAIR.get('*->p2_sovereign_supernova') || null;
    }
    if (!route) return { allowed: false, route: null };
    if (route.requiresResonanceTier && this.resonanceTier < route.requiresResonanceTier) {
      return { allowed: false, route: null };
    }
    const allowed = Number(recoveryProgress) >= route.minRecoveryRatio;
    return {
      allowed,
      route,
      windupMult: route.windupMult,
      heatMult: route.heatMult,
      overclockBonus: route.overclockBonus,
    };
  }

  /**
   * List valid branch-cancel target attacks from the currently active Phase 2 attack
   * (used by @24 Boss HUD to highlight chainable buttons!).
   */
  getAvailableBranches(activeAttackId) {
    if (!activeAttackId) return [];
    const list = [...(ROUTES_BY_FROM.get(activeAttackId) || [])];
    if (this.resonanceTier >= 3 && activeAttackId !== 'p2_sovereign_supernova') {
      const finale = ROUTES_BY_PAIR.get('*->p2_sovereign_supernova');
      if (finale) list.push(finale);
    }
    return list.map((r) => ({
      routeId: r.id,
      routeName: r.name,
      toId: r.toId,
      toSlot: r.toSlot,
      minRecoveryRatio: r.minRecoveryRatio,
      color: r.color,
    }));
  }

  /**
   * Record the start of a Phase 2 attack and return live Resonance/Route/Anti-Spam modifiers.
   * @param {string} attackId
   * @param {number} [simTime]
   * @param {{ wasBranchCancel?: boolean }} [opts]
   */
  recordAttackStart(attackId, simTime = this.simTime, opts = {}) {
    if (!attackId) return null;
    this.simTime = Math.max(this.simTime, Number(simTime || 0));
    const dtSinceLast = this.simTime - this.lastAttackTime;

    let triggeredRoute = null;
    let antiSpamCollapsed = false;
    let worklinkPenaltyBoost = 0;

    // 1. Check Anti-Spam Repeat Penalty (repeating exact same P2 move back-to-back!)
    const isDirectRepeat = this.lastAttackId === attackId;
    const recentHits = this.recentWindow.filter((id) => id === attackId).length;

    if (isDirectRepeat || recentHits >= 2) {
      if (this.resonanceTier > 0 || isDirectRepeat) {
        antiSpamCollapsed = true;
        this.spamCollapses++;
        this.resonanceTier = 0;
        this.lastCollapseTime = this.simTime;
        worklinkPenaltyBoost = isDirectRepeat ? 0.16 : 0.10;
      }
    } else {
      // Unique attack builds Singularity Resonance!
      const isFresh = !this.recentWindow.includes(attackId);
      const stepGain = isFresh ? 1 : 0;
      this.resonanceTier = Math.min(4, this.resonanceTier + stepGain);
      if (this.resonanceTier > this.maxResonanceReached) {
        this.maxResonanceReached = this.resonanceTier;
      }

      // Check curated Boss Combo Route!
      if (this.lastAttackId && dtSinceLast <= ROUTE_CHAIN_MAX_GAP_SEC) {
        const directRoute = ROUTES_BY_PAIR.get(`${this.lastAttackId}->${attackId}`) || null;
        const finaleRoute =
          !directRoute && attackId === 'p2_sovereign_supernova' && this.resonanceTier >= 3
            ? ROUTES_BY_PAIR.get('*->p2_sovereign_supernova')
            : null;
        triggeredRoute = directRoute || finaleRoute;
        if (triggeredRoute) {
          this.routesTriggeredCount++;
          this.discoveredRoutes.add(triggeredRoute.id);
          // Landing a named route guarantees at least Tier 2 Resonance!
          this.resonanceTier = Math.min(4, Math.max(2, this.resonanceTier + (opts.wasBranchCancel ? 1 : 0)));
          if (this.resonanceTier > this.maxResonanceReached) {
            this.maxResonanceReached = this.resonanceTier;
          }
        }
      }
    }

    this.decayTimer = 0;
    this.lastAttackId = attackId;
    this.lastAttackTime = this.simTime;
    this.lastRoute = triggeredRoute;
    this.recentWindow.push(attackId);
    if (this.recentWindow.length > 4) this.recentWindow.shift();

    const tierInfo = RESONANCE_TIERS[this.resonanceTier] || RESONANCE_TIERS[0];
    const heatMult = Number((tierInfo.heatMult * (triggeredRoute ? triggeredRoute.heatMult : 1.0)).toFixed(3));
    const windupMult = Number((tierInfo.windupMult * (triggeredRoute ? triggeredRoute.windupMult : 1.0)).toFixed(3));

    const result = {
      attackId,
      resonanceTier: this.resonanceTier,
      resonanceLabel: tierInfo.label,
      color: triggeredRoute ? triggeredRoute.color : antiSpamCollapsed ? '#ff4444' : tierInfo.color,
      heatMult,
      windupMult,
      overclockBonus: triggeredRoute ? triggeredRoute.overclockBonus : 0,
      seraphAuraIntensity: tierInfo.auraIntensity + (triggeredRoute ? 0.35 : 0),
      triggeredRoute,
      antiSpamCollapsed,
      worklinkPenaltyBoost,
      hudCallout: triggeredRoute
        ? `SINGULARITY CHAIN: ${triggeredRoute.name}`
        : antiSpamCollapsed
          ? 'REDUNDANT SKU — RESONANCE LOST!'
          : this.resonanceTier === 4
            ? 'OVERCLOCKED SINGULARITY (4x VARIETY)'
            : null,
      worklinkChat: triggeredRoute
        ? triggeredRoute.chatLine
        : antiSpamCollapsed
          ? 'Same move again! Everybody punish the recovery!'
          : null,
      bossBark: triggeredRoute ? triggeredRoute.bossBark : null,
      sfxCue: triggeredRoute ? triggeredRoute.sfxCue : null,
    };

    if (this.bus?.emit) {
      this.bus.emit(SINGULARITY_EVENTS.RESONANCE_CHANGED, this.getSnapshot());
      if (triggeredRoute) {
        this.bus.emit(SINGULARITY_EVENTS.ROUTE_TRIGGERED, {
          routeId: triggeredRoute.id,
          name: triggeredRoute.name,
          fromId: triggeredRoute.fromId,
          toId: triggeredRoute.toId,
          resonanceTier: this.resonanceTier,
          color: triggeredRoute.color,
        });
        this.bus.emit(EVENTS.WORKLINK_CHAT_MSG, {
          speakerId: 'worklink_crowd',
          speakerName: 'All-Hands Chat',
          role: 'Live Call',
          text: triggeredRoute.chatLine,
          tag: 'singularity_chain',
        });
      } else if (antiSpamCollapsed) {
        this.bus.emit(SINGULARITY_EVENTS.SPAM_COLLAPSE, {
          attackId,
          worklinkPenaltyBoost,
        });
      }
    }

    return result;
  }

  getSnapshot() {
    const tierInfo = RESONANCE_TIERS[this.resonanceTier] || RESONANCE_TIERS[0];
    return {
      resonanceTier: this.resonanceTier,
      resonanceLabel: tierInfo.label,
      color: tierInfo.color,
      heatMult: tierInfo.heatMult,
      windupMult: tierInfo.windupMult,
      auraIntensity: tierInfo.auraIntensity,
      decayProgress: this.resonanceTier > 0 ? Math.min(1, this.decayTimer / RESONANCE_DECAY_SEC) : 0,
      availableBranches: this.getAvailableBranches(this.lastAttackId),
      lastRouteId: this.lastRoute?.id || null,
      routesTriggeredCount: this.routesTriggeredCount,
      discoveredRoutesCount: this.discoveredRoutes.size,
      totalRoutes: P2_COMBO_ROUTES.length,
      spamCollapses: this.spamCollapses,
      maxResonanceReached: this.maxResonanceReached,
    };
  }
}

// ---------------------------------------------------------------------------
// Optional Browser-Only GLSL Resonance Crown VFX (2 draw calls, zero GC!)
// ---------------------------------------------------------------------------

const RESONANCE_RING_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const RESONANCE_RING_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform float uTier;
  uniform float uFlash;
  uniform vec3 uSegs; // number of segments, how far they have turned (added up), 1 = blended into a closed ring
  uniform vec3 uColor;
  varying vec2 vUv;

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    float ang = atan(p.y, p.x);

    // Hexagonal silicon circuit ring + rotating tier segments
    float hex = cos(floor(0.5 + ang / 1.0471975) * 1.0471975 - ang) * r;
    float outerBand = smoothstep(0.92, 0.84, hex) * smoothstep(0.66, 0.75, hex);
    float innerPulse = smoothstep(0.52, 0.48, r) * smoothstep(0.38, 0.44, r);

    float at = fract((ang / 6.2831853 + uSegs.y) * uSegs.x);
    float segs = mix(smoothstep(0.13, 0.2, at) * smoothstep(1.0, 0.96, at), 0.8, uSegs.z);
    float scan = 0.65 + 0.35 * sin(ang * 12.0 - uTime * 8.0);
    float mask = outerBand * (0.45 + 0.55 * segs * scan) + innerPulse * 0.5;
    float alpha = mask * clamp(uIntensity + uFlash * 0.8, 0.0, 1.4);

    if (alpha < 0.02) discard;
    vec3 col = mix(uColor, vec3(1.0, 0.94, 0.72), clamp(uFlash * 0.45 + smoothstep(3.0, 4.0, uTier) * 0.35, 0.0, 1.0));
    gl_FragColor = vec4(col * (1.2 + uIntensity * 0.9 + uFlash * 0.9), clamp(alpha, 0.0, 0.95));
  }
`;

/**
 * Create a featherweight 2-draw-call GLSL Singularity Resonance crown/floor glyph
 * that orbits Mercer during Phase 2 and visibly celebrates variety & named combo routes.
 * @param {any} THREE
 * @param {{ scene?: any, rootGroup?: any }} ctx
 */
export function createSingularityAuraVisuals(THREE, ctx = {}) {
  const root = new THREE.Group();
  root.name = 'p2-singularity-resonance-aura';
  root.visible = false;

  const uniforms = {
    uTime: { value: 0 },
    uIntensity: { value: 0 },
    uTier: { value: 0 },
    uFlash: { value: 0 },
    uSegs: { value: new THREE.Vector3(4, 0, 0) },
    uColor: { value: new THREE.Color('#4cff1a') },
  };

  const mat = new THREE.ShaderMaterial({
    vertexShader: RESONANCE_RING_VERT,
    fragmentShader: RESONANCE_RING_FRAG,
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  // 1. Dorsal Hex Halo (behind Mercer's Silicon Seraph shoulders)
  const dorsalGeo = new THREE.PlaneGeometry(3.4, 3.4);
  const dorsalMesh = new THREE.Mesh(dorsalGeo, mat);
  dorsalMesh.position.set(0, 2.25, -0.55);
  root.add(dorsalMesh);

  // 2. Ground Singularity Compass Ring (projected cleanly under hovering Mercer)
  const floorGeo = new THREE.PlaneGeometry(4.4, 4.4);
  floorGeo.rotateX(-Math.PI / 2);
  const floorMesh = new THREE.Mesh(floorGeo, mat);
  floorMesh.position.set(0, 0.05, 0);
  root.add(floorMesh);

  const parent = ctx.rootGroup || ctx.scene;
  if (parent && typeof parent.add === 'function') {
    parent.add(root);
  }

  let flashTimer = 0;
  // What is drawn follows what is true: up in about five pictures, down in about twenty
  const color = uniforms.uColor.value.clone();
  let turn = 0;
  const ease = (from, to, dt) => from + (to - from) * (1 - Math.exp(-dt * (to > from ? 15 : 7)));

  return {
    root,
    uniforms,
    triggerFlash(hexColor = '#e6b84c', duration = 0.55) {
      flashTimer = Math.max(flashTimer, duration);
      color.set(hexColor);
    },
    update(dt, simState, flowSnapshot) {
      const step = Math.min(0.05, Math.max(0, Number(dt || 0)));
      const boss = simState?.boss;
      if (!boss || boss.phase !== 2) {
        root.visible = false;
        return;
      }

      const tier = Number(flowSnapshot?.resonanceTier ?? 0);
      flashTimer = Math.max(0, flashTimer - step);
      const active = tier > 0 || flashTimer > 0;
      const u = uniforms;
      u.uIntensity.value = ease(u.uIntensity.value, active ? Number(flowSnapshot?.auraIntensity ?? tier * 0.28) : 0, step);
      u.uFlash.value = ease(u.uFlash.value, Math.min(1, flashTimer * 2.2), step);
      root.visible = active || u.uIntensity.value + u.uFlash.value > 0.02;
      if (!root.visible) return;

      u.uTime.value += step;
      const shown = (u.uTier.value = ease(u.uTier.value, tier, step));
      // A new number of segments comes in while the ring is closed for a moment
      const segs = u.uSegs.value;
      const change = segs.x !== 4 + tier * 2;
      segs.y = (segs.y + step * (0.25 + shown * 0.12)) % 1;
      segs.z = ease(segs.z, change ? 1 : 0, step);
      if (change && segs.z > 0.95) segs.x = 4 + tier * 2;
      if (flashTimer <= 0 && flowSnapshot?.color) color.set(flowSnapshot.color);
      u.uColor.value.lerp(color, 1 - Math.exp(-step * 10));

      root.position.set(boss.x || 0, 0, boss.z || 0);
      dorsalMesh.position.y = (boss.y || 0.6) + 1.65;
      dorsalMesh.rotation.y = boss.yaw || 0;
      turn = (turn + step * (0.4 + shown * 0.25)) % (Math.PI * 2);
      dorsalMesh.rotation.z = turn;
      const scale = 0.92 + shown * 0.08 + uniforms.uFlash.value * 0.22;
      dorsalMesh.scale.setScalar(scale);
      floorMesh.scale.setScalar(0.95 + shown * 0.09);
    },
    dispose() {
      dorsalGeo.dispose();
      floorGeo.dispose();
      mat.dispose();
      if (root.parent) root.parent.remove(root);
    },
  };
}

export default {
  SINGULARITY_EVENTS,
  RESONANCE_TIERS,
  P2_COMBO_ROUTES,
  SingularityFlowController,
  createSingularityAuraVisuals,
};
