/**
 * Employee #11 — Secret Boss A: Quinn Hale, Chief Compliance Auditor (Internal Audit)
 * Owner: Session 62 (@62) · Dept 6 (@employees)
 *
 * Trigger: Run 3+ guaranteed mid-gauntlet intervention OR live behavioral trigger
 *          when the Boss lands >= 3 grabs (or >= 4 grab attempts) in a run, or Practice Mode.
 *
 * Archetype: "The Rules-Lawyer Soulslike PvP Veteran"
 *   - Dual-mode iconic kit: Red-Tape Chains (mid-range whip + physical chair tether) &
 *     The Policy Hammer (1,400-page burgundy compliance binder gavel-maul).
 *   - Anti-Grab Subpoena Counter ("Section 4.2 Violation"): punishes reckless neutral grabs
 *     strictly AFTER fair 185ms visual reaction delay (ZERO frame-0 input reading!).
 *     Counterplay: grab while exhausted, chain-snap staggered, in Policy Hammer recovery,
 *     during Clipboard Check, or hold a Delayed Grab past their learned cadence to roll-catch!
 *   - Interactive Red-Tape Tether ("Cease & Desist"): lassoes the Boss's chair/chassis,
 *     restricting turn & drift speed for 2.6s while Quinn commits to an overhead Policy Hammer.
 *     UNEXPECTED COUNTERPLAY: executing ANY Heavy, Spin, Drift, or AoE attack SNAPS the Red-Tape
 *     Chain in a burst of shredded crimson tape, whiplash-staggering Quinn for 1.25s (1.35x dmg)
 *     and unlocking the "Unchained" KPI achievement!
 *   - Exhibit A/B/C Audit Seals ("Resting My Case"): Subpoena Writs & Citations stamp glowing
 *     crimson-gold seals on the marble floor; at 2+ seals Quinn triggers a 0.62s telegraphed
 *     gavel slam detonating all Exhibits (interruptible for a full seal wipe!).
 *   - Exploitable Human Flaws:
 *       1) Overconfident Tether -> Policy Hammer follow-up (snapping the chain blows them open).
 *       2) Compulsive 0.48s "Clipboard Check" micro-habit right after issuing a Citation.
 *       3) Rigid procedural reliance on WorkLink call transcripts -> conditioning a move then
 *          shifting hold-delay or revealing an unseen attack triggers "Procedural Exception"!
 *
 * STRICT PURE HEADLESS ES MODULE:
 *   - ZERO Three.js, DOM, window, or document imports.
 *   - ZERO HP inflation across Run 1–10+ or Acting CEO Nemesis (escalates via tactics & moves!).
 *   - ZERO real vendor trademarks (100% original Verdant Silicon / WorkLink parody).
 */

// ---------------------------------------------------------------------------
// Constants & Tuning Knobs (Locked to notes/soulslike-combat-spec.md & @4/@51)
// ---------------------------------------------------------------------------

export const AUDITOR_CONSTANTS = Object.freeze({
  ID: 'emp_11_auditor',
  LEGACY_ID: 'emp-11-auditor',
  GRAB_SPAM_TRIGGER_COUNT: 3,
  GRAB_ATTEMPTS_TRIGGER_COUNT: 4,
  GUARANTEED_TRIGGER_RUN: 3,
  MAX_EXHIBITS: 3,
  EXHIBIT_LABELS: Object.freeze(['EXHIBIT A', 'EXHIBIT B', 'EXHIBIT C']),
  EXHIBIT_LIFETIME_SEC: 18.0,
  EXHIBIT_DETONATE_RADIUS: 2.85,
  EXHIBIT_DETONATE_DAMAGE: 62,
  TETHER_DURATION_SEC: 2.6,
  TETHER_MAX_RADIUS: 5.5,
  TETHER_BREAK_POISE: 110,
  TETHER_MAX_RANGE: 10.5,
  TETHER_PULL_SPEED: 1.85,
  TETHER_TURN_PENALTY: 0.65,
  TETHER_MOVE_PENALTY: 0.68,
  TETHER_SNAP_STAGGER_SEC: 1.25,
  TETHER_SNAP_COUNTER_MULT: 1.35,
  CLIPBOARD_CHECK_DURATION_SEC: 0.36,
  PROCEDURAL_EXCEPTION_SEC: 0.36,
  ANTI_GRAB_COOLDOWN_SEC: 3.2,
  ANTI_GRAB_REACTION_FLOOR_SEC: 0.185, // Exact 185ms fair human visual reaction floor!
  ANTI_GRAB_BACKHOP_DIST: 2.8,
  ANTI_GRAB_DAMAGE: 76,
  SPAM_CITATION_THRESHOLD: 3,
  SPAM_CITATION_THRESHOLD_R6: 2,
});

// Heavy / wide / burst attack categories capable of snapping Red-Tape Chains.
const CHAIN_SNAP_CATEGORIES = new Set([
  'heavy',
  'slam',
  'aoe',
  'spin',
  'cleave',
  'drift',
  'ultimate',
  'ult',
  'quake',
  'supernova',
  'maelstrom',
  'delayed_heavy',
  'arena_wrecker',
]);

// Canonical underscore boss attack IDs mapped to dry corporate compliance citations.
// ZERO real trademarks anywhere!
const ATTACK_SPECIFIC_CITATIONS = Object.freeze({
  p1_oven_pull: 'Unpermitted 135-kilowatt kitchen appliance in a commercial penthouse. Logged as Exhibit.',
  p1_chair_cleave: 'Ergonomic seating operated above workplace rotational velocity limits.',
  p1_wafer_discus: 'Uncontained 300mm prototype silicon projectile. Export-control violation.',
  p1_hockey_stick: 'Bar chart omits Y-axis scale. Class-2 investor disclosure violation.',
  p1_buy_more_barrage: 'Promotional pricing claim fails basic arithmetic audit.',
  p1_pink_slip_grab: 'Section 4.2: Unsolicited off-calendar physical offboarding. Citation issued.',
  p1_caster_drift: 'Reckless operation of Class-A office furniture in a pedestrian corridor.',
  p1_coolant_spill: 'Unreported direct-to-chip coolant discharge. Environmental form opened.',
  p1_flat_org_combo: 'Sixty direct reports with zero documented one-on-ones. Governance red flag.',
  p1_laser_sweep: 'Class-3B keynote presentation laser aimed without safety eyewear.',
  p1_rack_drop: 'Unanchored VGX-7200 server monolith deployed above occupied floor.',
  p1_table_quake: 'Structural resonance exceeds Prism Campus lease covenant.',
  p2_frame_gen_combo: 'Three of those four slashes were synthetic Phantom Frames. Material misrepresentation.',
  p2_prism_cataclysm: 'Unshielded optical caustic web violates commercial glazing code.',
  p2_fan_maelstrom: 'Acoustic output and six-wing intake suction violate building HVAC bylaws.',
  p2_wafer_judgment: 'Dual-die floor fissures are NOT covered under standard tenant insurance.',
  p2_matrix_meteor: 'Unscheduled Matrix-Core payload dropped through retracted skylight.',
  p2_reorg_grab: 'PrismVerse wireframe containment without signed arbitration waiver. Cited.',
  p2_monolith_prison: 'Fire egress obstructed by liquid-cooled server monoliths. Major violation.',
  p2_prism_halos: 'Unshielded orbital Prism-Core sawblades lack mandatory guard rails.',
  p2_thermal_floor: 'Sub-floor thermal load exceeds commercial marble rating.',
  p2_bandwidth_blink: 'Optical-fiber workplace transit exceeds posted hallway speed limit.',
  p2_stock_skybeam: 'Forward-looking ten-trillion valuation guidance lacks safe-harbor disclaimer.',
  p2_sovereign_supernova: 'Catastrophic unauthorized keynote climax. Escalating directly to receivership.',
});

// Safe keyword fallback matching (zero real trademarks) in case an attack uses an alternate slug.
const KEYWORD_CITATIONS = Object.freeze([
  ['oven', ATTACK_SPECIFIC_CITATIONS.p1_oven_pull],
  ['cleave', ATTACK_SPECIFIC_CITATIONS.p1_chair_cleave],
  ['discus', ATTACK_SPECIFIC_CITATIONS.p1_wafer_discus],
  ['hockey', ATTACK_SPECIFIC_CITATIONS.p1_hockey_stick],
  ['barrage', ATTACK_SPECIFIC_CITATIONS.p1_buy_more_barrage],
  ['pink_slip', ATTACK_SPECIFIC_CITATIONS.p1_pink_slip_grab],
  ['drift', ATTACK_SPECIFIC_CITATIONS.p1_caster_drift],
  ['coolant', ATTACK_SPECIFIC_CITATIONS.p1_coolant_spill],
  ['flat_org', ATTACK_SPECIFIC_CITATIONS.p1_flat_org_combo],
  ['laser', ATTACK_SPECIFIC_CITATIONS.p1_laser_sweep],
  ['rack_drop', ATTACK_SPECIFIC_CITATIONS.p1_rack_drop],
  ['quake', ATTACK_SPECIFIC_CITATIONS.p1_table_quake],
  ['frame_gen', ATTACK_SPECIFIC_CITATIONS.p2_frame_gen_combo],
  ['cataclysm', ATTACK_SPECIFIC_CITATIONS.p2_prism_cataclysm],
  ['maelstrom', ATTACK_SPECIFIC_CITATIONS.p2_fan_maelstrom],
  ['judgment', ATTACK_SPECIFIC_CITATIONS.p2_wafer_judgment],
  ['meteor', ATTACK_SPECIFIC_CITATIONS.p2_matrix_meteor],
  ['reorg_grab', ATTACK_SPECIFIC_CITATIONS.p2_reorg_grab],
  ['monolith', ATTACK_SPECIFIC_CITATIONS.p2_monolith_prison],
  ['halo', ATTACK_SPECIFIC_CITATIONS.p2_prism_halos],
  ['sawblade', ATTACK_SPECIFIC_CITATIONS.p2_prism_halos],
  ['thermal_floor', ATTACK_SPECIFIC_CITATIONS.p2_thermal_floor],
  ['blink', ATTACK_SPECIFIC_CITATIONS.p2_bandwidth_blink],
  ['skybeam', ATTACK_SPECIFIC_CITATIONS.p2_stock_skybeam],
  ['supernova', ATTACK_SPECIFIC_CITATIONS.p2_sovereign_supernova],
]);

// ---------------------------------------------------------------------------
// Pure Helpers (Zero DOM / Zero Three.js / Deterministic)
// ---------------------------------------------------------------------------

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function distXZ(ax, az, bx, bz) {
  return Math.hypot((bx || 0) - (ax || 0), (bz || 0) - (az || 0));
}

function normalizeIdKey(raw) {
  return String(raw || '').trim().toLowerCase().replace(/-/g, '_');
}

function lookupCitationLine(attackId, attackName) {
  const norm = normalizeIdKey(attackId);
  if (norm && ATTACK_SPECIFIC_CITATIONS[norm]) {
    return ATTACK_SPECIFIC_CITATIONS[norm];
  }
  for (const [needle, line] of KEYWORD_CITATIONS) {
    if (norm.includes(needle)) return line;
  }
  const cleanName = attackName || 'that maneuver';
  return `Logged repeat violation: ${cleanName}. Entering into the compliance ledger.`;
}

function ensureCustomState(empState) {
  if (!empState.customState || typeof empState.customState !== 'object') {
    empState.customState = {};
  }
  // Alias `empState.custom` -> `empState.customState` so both @51 v2 and custom scripts share one bag.
  empState.custom = empState.customState;

  const cs = empState.customState;
  if (cs._auditorInit) return cs;

  cs._auditorInit = true;
  cs.runNumber = 1;
  cs.isActingCeo = false;
  cs.tetherActive = false;
  cs.tetherRemaining = 0;
  cs.tetherAnchorX = 0;
  cs.tetherAnchorZ = 0;
  cs.tetherSnapBonusArmed = false;
  cs.tetherFollowupQueued = false;
  cs.tetherSnapsThisFight = 0;
  cs.antiGrabCooldown = 0;
  cs.lastCounteredAttackUid = null;
  cs.grabCounterCount = 0;
  cs.pendingSubpoenaRiposte = false;
  cs.clipboardTimer = 0;
  cs.proceduralExceptionTimer = 0;
  cs.citationStacks = 0;
  cs.citedAttackIds = {};
  cs.exhibits = []; // [{ id, label, x, z, radius, createdAt, expiresAt, reason }]
  cs.nextExhibitSerial = 1;
  cs.detonateWindup = null; // { triggerAt, seals }
  cs.lastObservedBossAttackId = null;
  cs.spamThreshold = AUDITOR_CONSTANTS.SPAM_CITATION_THRESHOLD;
  cs.phase2Logged = false;
  cs.pendingEvents = [];
  return cs;
}

function ensureVisualFlags(empState) {
  if (!empState.visualFlags || typeof empState.visualFlags !== 'object') {
    empState.visualFlags = {};
  }
  return empState.visualFlags;
}

function emitHookEvent(empState, ctx, type, payload) {
  const evt = {
    type,
    employeeId: AUDITOR_CONSTANTS.ID,
    employeeName: employeeDef.fullName,
    ...payload,
  };
  if (ctx && typeof ctx.emit === 'function') {
    ctx.emit(evt);
  } else if (ctx && ctx.eventBus && typeof ctx.eventBus.emit === 'function') {
    ctx.eventBus.emit(type, evt);
  } else if (ctx && Array.isArray(ctx.events)) {
    ctx.events.push(evt);
  } else {
    const cs = ensureCustomState(empState);
    cs.pendingEvents.push(evt);
  }
}

function readWorkLinkSeenCount(wl, attackId) {
  if (!wl || !attackId) return 0;
  const norm = normalizeIdKey(attackId);
  if (wl.attacks && typeof wl.attacks.get === 'function') {
    const rec = wl.attacks.get(attackId) || wl.attacks.get(norm);
    if (rec && typeof rec.timesSeen === 'number') return rec.timesSeen;
  }
  if (wl.seenCount) {
    if (typeof wl.seenCount[attackId] === 'number') return wl.seenCount[attackId];
    if (typeof wl.seenCount[norm] === 'number') return wl.seenCount[norm];
  }
  if (wl.uses) {
    if (typeof wl.uses[attackId] === 'number') return wl.uses[attackId];
    if (typeof wl.uses[norm] === 'number') return wl.uses[norm];
  }
  if (typeof wl.getAttackStats === 'function') {
    const st = wl.getAttackStats(attackId) || wl.getAttackStats(norm);
    if (st) return Number(st.timesSeen ?? st.count ?? 0);
  }
  return 0;
}

function stampExhibitSeal(empState, x, z, now, ctx, reason = 'subpoena') {
  const cs = ensureCustomState(empState);
  let sx = Number(x || 0);
  let sz = Number(z || 0);
  const r = Math.hypot(sx, sz);
  if (r > 16.4) {
    const scale = 16.4 / r;
    sx *= scale;
    sz *= scale;
  }

  if (cs.exhibits.length >= AUDITOR_CONSTANTS.MAX_EXHIBITS) {
    cs.exhibits.shift();
  }
  const labelIndex = cs.exhibits.length % AUDITOR_CONSTANTS.EXHIBIT_LABELS.length;
  const seal = {
    id: `exhibit_${cs.nextExhibitSerial++}`,
    label: AUDITOR_CONSTANTS.EXHIBIT_LABELS[labelIndex],
    x: sx,
    z: sz,
    radius: AUDITOR_CONSTANTS.EXHIBIT_DETONATE_RADIUS,
    createdAt: now,
    expiresAt: now + AUDITOR_CONSTANTS.EXHIBIT_LIFETIME_SEC,
    reason,
  };
  cs.exhibits.push(seal);

  emitHookEvent(empState, ctx, 'employee_deploy', {
    kind: 'red_tape_seal', // what employee-deployables-vfx.js draws
    deployKind: 'red_tape_seal',
    id: seal.id,
    label: seal.label,
    x: seal.x,
    z: seal.z,
    radius: seal.radius,
    duration: AUDITOR_CONSTANTS.EXHIBIT_LIFETIME_SEC,
    color: '#c81e3a',
  });
  return seal;
}

function isChainSnapAttack(activeAttack) {
  if (!activeAttack) return false;
  const cat = normalizeIdKey(activeAttack.category || activeAttack.slot || '');
  const id = normalizeIdKey(activeAttack.id || '');
  if (CHAIN_SNAP_CATEGORIES.has(cat)) return true;
  if (activeAttack.isUnblockable || activeAttack.breaksGuard || activeAttack.snapsTether) {
    return true;
  }
  return (
    id.includes('cleave') ||
    id.includes('oven') ||
    id.includes('drift') ||
    id.includes('quake') ||
    id.includes('hockey') ||
    id.includes('rack') ||
    id.includes('maelstrom') ||
    id.includes('judgment') ||
    id.includes('supernova') ||
    id.includes('monolith') ||
    id.includes('halo') ||
    id.includes('sawblade')
  );
}

function syncVisualFlags(empState, worldView) {
  const cs = ensureCustomState(empState);
  const vf = ensureVisualFlags(empState);
  const boss = worldView && worldView.boss ? worldView.boss : null;

  vf.weaponMode = cs.tetherActive ? 'tether' : 'dual_audit';
  vf.tethersBoss = cs.tetherActive;
  vf.tetherActive = cs.tetherActive;
  vf.tetherTarget = cs.tetherActive && boss ? { x: boss.x, y: 1.05, z: boss.z } : null;
  vf.tetherRatio = cs.tetherActive
    ? clamp(cs.tetherRemaining / AUDITOR_CONSTANTS.TETHER_DURATION_SEC, 0, 1)
    : 0;
  vf.clipboardCheck = cs.clipboardTimer > 0;
  vf.proceduralException = cs.proceduralExceptionTimer > 0;
  vf.glassesFlash =
    cs.clipboardTimer > 0.24 ||
    cs.antiGrabCooldown > AUDITOR_CONSTANTS.ANTI_GRAB_COOLDOWN_SEC - 0.55;
  vf.citationStacks = cs.citationStacks;
  vf.exhibitCount = cs.exhibits.length;
  vf.exhibits = cs.exhibits.map((e) => ({
    id: e.id,
    label: e.label,
    x: e.x,
    z: e.z,
    radius: e.radius,
  }));
  vf.restingCaseGlow = Boolean(cs.detonateWindup);
  vf.phase2AuditMode = Boolean(cs.phase2Logged);
  vf.customState = cs.clipboardTimer > 0
    ? 'clipboard_check'
    : cs.proceduralExceptionTimer > 0
      ? 'procedural_exception'
      : cs.tetherActive
        ? 'tether_active'
        : cs.detonateWindup
          ? 'gavel_detonate'
          : null;
}

/**
 * Pure deterministic trigger evaluator for @17 (progression.js), @51 (roster/index.js), & @100 (QA).
 * @param {object} runTelemetry - { runCount, grabsLanded, grabAttempts }
 * @returns {{ triggered: boolean, reason: string|null, variant: 'spot_audit'|'full_audit'|'class_action'|'hostile_audit' }}
 */
export function checkAuditorSecretTrigger(runTelemetry = {}) {
  const runCount = Math.max(1, Number(runTelemetry.runCount || 1));
  const grabsLanded = Number(runTelemetry.grabsLanded || 0);
  const grabAttempts = Number(runTelemetry.grabAttempts || 0);

  let variant = 'full_audit';
  if (runCount >= 9) variant = 'hostile_audit';
  else if (runCount >= 6) variant = 'class_action';
  else if (runCount < AUDITOR_CONSTANTS.GUARANTEED_TRIGGER_RUN) variant = 'spot_audit';

  if (grabsLanded >= AUDITOR_CONSTANTS.GRAB_SPAM_TRIGGER_COUNT) {
    return { triggered: true, reason: 'grab_spam', variant };
  }
  if (grabAttempts >= AUDITOR_CONSTANTS.GRAB_ATTEMPTS_TRIGGER_COUNT) {
    return { triggered: true, reason: 'excessive_grab_fishing', variant };
  }
  if (runCount >= AUDITOR_CONSTANTS.GUARANTEED_TRIGGER_RUN) {
    return { triggered: true, reason: 'run_3_compliance_audit', variant };
  }
  return { triggered: false, reason: null, variant };
}

// ---------------------------------------------------------------------------
// Moveset (Tuned Strictly to @6 soulslike-combat-spec.md: Light 24-32, Heavy 60-78)
// ---------------------------------------------------------------------------

export const AUDITOR_ATTACKS = [
  {
    id: 'red_tape_lash',
    name: 'Red-Tape Lash',
    kind: 'light',
    minRange: 0.0,
    maxRange: 5.8,
    range: 5.8,
    windup: 0.24,
    windupSec: 0.24,
    active: 0.16,
    activeSec: 0.16,
    recovery: 0.28,
    recoverySec: 0.28,
    damage: 32,
    poiseDamage: 12,
    staminaCost: 14,
    lungeSpeed: 4.2,
    hitArc: 1.75,
    hitRange: 5.6,
    cooldown: 0.48,
    cooldownSec: 0.48,
    isCombo: true,
    maxChain: 3,
    chainTo: ['policy_hammer_slam', 'cease_and_desist_tether'],
    animState: 'attack_light',
    animId: 'attack_light',
    vfxCue: 'red_tape_whip_arc',
    sfxCue: 'auditor_chain_lash',
    projectile: null,
    deployable: null,
  },
  {
    id: 'cease_and_desist_tether',
    name: 'Cease & Desist Tether',
    kind: 'special',
    minRange: 2.6,
    maxRange: 9.2,
    range: 9.2,
    windup: 0.36,
    windupSec: 0.36,
    active: 0.20,
    activeSec: 0.20,
    recovery: 0.36,
    recoverySec: 0.36,
    damage: 32,
    poiseDamage: 18,
    staminaCost: 20,
    lungeSpeed: 3.4,
    hitArc: 0.95,
    hitRange: 9.0,
    cooldown: 3.8,
    cooldownSec: 3.8,
    tethersBoss: true,
    appliesTether: true,
    chainTo: ['policy_hammer_slam'],
    animState: 'tether_cast',
    animId: 'tether_cast',
    vfxCue: 'red_tape_tether_cast',
    sfxCue: 'auditor_tether_latch',
    projectile: null,
    deployable: null,
  },
  {
    id: 'policy_hammer_slam',
    name: 'Motion Granted (Policy Hammer)',
    kind: 'heavy',
    minRange: 0.0,
    maxRange: 5.2,
    range: 5.2,
    windup: 0.44,
    windupSec: 0.44,
    active: 0.20,
    activeSec: 0.20,
    recovery: 0.56, // Juicy boss punish window when whiffed or chain-snapped!
    recoverySec: 0.56,
    damage: 76,
    poiseDamage: 34,
    staminaCost: 24,
    lungeSpeed: 7.4,
    hitArc: 1.55,
    hitRange: 5.0,
    cooldown: 1.5,
    cooldownSec: 1.5,
    hyperArmor: true,
    chainTo: ['red_tape_lash'],
    animState: 'attack_heavy',
    animId: 'attack_heavy',
    vfxCue: 'policy_hammer_pages_burst',
    sfxCue: 'auditor_gavel_slam',
    projectile: null,
    deployable: null,
  },
  {
    id: 'subpoena_writ_throw',
    name: 'Serve Subpoena',
    kind: 'ranged',
    minRange: 5.2,
    maxRange: 16.5,
    range: 16.5,
    windup: 0.30,
    windupSec: 0.30,
    active: 0.14,
    activeSec: 0.14,
    recovery: 0.32,
    recoverySec: 0.32,
    damage: 32,
    poiseDamage: 14,
    staminaCost: 16,
    lungeSpeed: 1.2,
    hitArc: 0.65,
    hitRange: 15.8,
    cooldown: 2.1,
    cooldownSec: 2.1,
    chainTo: ['red_tape_lash'],
    animState: 'attack_ranged',
    animId: 'attack_ranged',
    vfxCue: 'subpoena_writ_toss',
    sfxCue: 'auditor_stamp_snap',
    projectile: {
      kind: 'subpoena_writ',
      speed: 17.5,
      radius: 0.75,
      lifetime: 1.6,
      damage: 32,
      poiseDamage: 14,
      color: '#c81e3a',
      homing: 0.22,
      dropsExhibitSeal: true,
    },
    deployable: {
      kind: 'red_tape_seal',
      radius: AUDITOR_CONSTANTS.EXHIBIT_DETONATE_RADIUS,
      armDelay: 0.6,
      duration: AUDITOR_CONSTANTS.EXHIBIT_LIFETIME_SEC,
      maxActive: AUDITOR_CONSTANTS.MAX_EXHIBITS,
      damage: AUDITOR_CONSTANTS.EXHIBIT_DETONATE_DAMAGE,
    },
  },
  {
    id: 'resting_my_case_audit',
    name: 'Resting My Case (Exhibit Detonation)',
    kind: 'special',
    // Only chosen by handleEvaluateCustomAction, when seals lie (never out of the blue by distance).
    minRange: 99,
    maxRange: 0,
    range: 0,
    area: true, // she stands and stamps; the seals do the hitting
    windup: 0.56, // Clearly telegraphed & interruptible by Boss ranged/heavy!
    windupSec: 0.56,
    active: 0.26,
    activeSec: 0.26,
    recovery: 0.52,
    recoverySec: 0.52,
    damage: 74,
    poiseDamage: 28,
    staminaCost: 24,
    lungeSpeed: 0,
    hitArc: 0.01,
    hitRange: 0.01, // no blow around her: what hurts is a seal under Jett (see the detonation in handleUpdate)
    cooldown: 4.8,
    cooldownSec: 4.8,
    requiresExhibits: 2,
    animState: 'gavel_detonate',
    animId: 'gavel_detonate',
    vfxCue: 'exhibit_seals_detonate',
    sfxCue: 'auditor_gavel_verdict',
    projectile: null,
    deployable: null,
  },
  {
    id: 'subpoena_counter_strike',
    name: 'Section 4.2 Riposte',
    kind: 'counter',
    minRange: 0.0,
    maxRange: 7.2,
    range: 7.2,
    windup: 0.22,
    windupSec: 0.22,
    active: 0.18,
    activeSec: 0.18,
    recovery: 0.34,
    recoverySec: 0.34,
    damage: 76,
    poiseDamage: 32,
    staminaCost: 18,
    lungeSpeed: 8.6,
    hitArc: 1.7,
    hitRange: 6.8,
    cooldown: 2.5,
    cooldownSec: 2.5,
    chainTo: ['policy_hammer_slam'],
    animState: 'subpoena_counter',
    animId: 'subpoena_counter',
    vfxCue: 'subpoena_stamp_burst',
    sfxCue: 'auditor_stamp_snap',
    projectile: null,
    deployable: null,
  },
];

// ---------------------------------------------------------------------------
// Pure Hook Handlers (Unified across @51 ai-brain v2 & @11 contract aliases)
// ---------------------------------------------------------------------------

function handleInit(empState, ctx = {}) {
  const cs = ensureCustomState(empState);
  const runNumber = Math.max(1, Number(ctx.runCount || ctx.runNumber || 1));
  cs.runNumber = runNumber;
  cs.isActingCeo = Boolean(ctx.isActingCeo);
  cs.spamThreshold = runNumber >= 6
    ? AUDITOR_CONSTANTS.SPAM_CITATION_THRESHOLD_R6
    : AUDITOR_CONSTANTS.SPAM_CITATION_THRESHOLD;

  emitHookEvent(empState, ctx, 'worklink_compliance_banner', {
    text: employeeDef.secretTrigger.worklinkBanner,
    severity: 'crimson',
    auditorName: employeeDef.fullName,
  });

  emitHookEvent(empState, ctx, 'employee_callout', {
    channel: 'worklink_chat',
    speaker: employeeDef.fullName,
    text: cs.isActingCeo
      ? employeeDef.dialogue.actingCeoIntro[0]
      : employeeDef.dialogue.worklinkJoinToast[0],
  });

  // Run 9+ Hostile Board Receivership: enters with Exhibit A already pre-filed!
  if (runNumber >= 9) {
    const now = Number(ctx.time || 0);
    stampExhibitSeal(empState, 0, 2.5, now, ctx, 'prior_run_transcript');
    cs.citationStacks = 1;
    emitHookEvent(empState, ctx, 'employee_callout', {
      channel: 'worklink_chat',
      speaker: employeeDef.fullName,
      text: 'Prior run transcript entered as Exhibit A. Audit commencing.',
    });
  }

  syncVisualFlags(empState, null);
}

function handleUpdate(empState, worldView, dt, ctx = {}) {
  const cs = ensureCustomState(empState);
  const now = Number((worldView && worldView.time) || 0);
  const boss = worldView && worldView.boss ? worldView.boss : null;

  if (cs.antiGrabCooldown > 0) cs.antiGrabCooldown = Math.max(0, cs.antiGrabCooldown - dt);
  if (cs.clipboardTimer > 0) cs.clipboardTimer = Math.max(0, cs.clipboardTimer - dt);
  if (cs.proceduralExceptionTimer > 0) {
    cs.proceduralExceptionTimer = Math.max(0, cs.proceduralExceptionTimer - dt);
  }

  // Expire timed-out Exhibit floor seals cleanly.
  if (cs.exhibits.length > 0) {
    cs.exhibits = cs.exhibits.filter((seal) => seal.expiresAt > now);
  }

  // Resolve scheduled Exhibit Detonation ("Resting My Case") unless interrupted!
  if (cs.detonateWindup) {
    const interrupted =
      empState.state === 'staggered' ||
      empState.state === 'grabbed' ||
      empState.state === 'guard_broken' ||
      empState.state === 'exhausted' ||
      empState.state === 'dead';
    if (interrupted) {
      cs.detonateWindup = null;
      cs.exhibits = [];
      emitHookEvent(empState, ctx, 'auditor_case_dismissed', {
        reason: 'interrupted_gavel',
        text: 'Objection sustained! Exhibit seals cleared.',
      });
    } else if (now >= cs.detonateWindup.triggerAt) {
      const sealsToPop = cs.detonateWindup.seals;
      cs.detonateWindup = null;
      cs.exhibits = [];
      // One blow, however many seals he stands on: as strong as the stamp always was (74 x 1.25 for a veteran).
      let blowLeft = 93;
      for (const seal of sealsToPop) {
        const hitBoss = boss
          ? distXZ(seal.x, seal.z, boss.x, boss.z) <= seal.radius + 0.9
          : false;
        emitHookEvent(empState, ctx, 'world:hazard:detonate', {
          id: seal.id,
          owner: 'employee',
          kind: 'red_tape_seal',
          x: seal.x,
          z: seal.z,
          radius: seal.radius,
          hitBoss,
          damage: hitBoss ? blowLeft : 0,
          poiseDamage: 28,
        });
        if (hitBoss) blowLeft = 0;
        emitHookEvent(empState, ctx, 'auditor_exhibit_detonate', {
          id: seal.id,
          label: seal.label,
          x: seal.x,
          z: seal.z,
          radius: seal.radius,
          damage: AUDITOR_CONSTANTS.EXHIBIT_DETONATE_DAMAGE,
          poiseDamage: 24,
          hitBoss,
        });
      }
    }
  }

  // Active Red-Tape Chain Tether simulation + Chain-Snap counterplay!
  if (cs.tetherActive && boss) {
    cs.tetherRemaining -= dt;
    const d = distXZ(empState.x, empState.z, boss.x, boss.z);
    const bossAtk = boss.activeAttack;
    const bossSwingingSnapMove =
      bossAtk &&
      bossAtk.elapsed >= Math.max(0.18, (bossAtk.windup || 0.35) * 0.72) &&
      isChainSnapAttack(bossAtk);

    if (bossSwingingSnapMove) {
      // PLAYER OUTPLAY: Heavy/Spin/Drift/AoE SNAPS the Red-Tape Chain!
      cs.tetherActive = false;
      cs.tetherRemaining = 0;
      cs.tetherFollowupQueued = false;
      cs.tetherSnapBonusArmed = true;
      cs.tetherSnapsThisFight += 1;

      empState.state = 'staggered';
      empState.stateTimer = AUDITOR_CONSTANTS.TETHER_SNAP_STAGGER_SEC;
      empState.animState = 'chain_snapped_stagger';
      empState.stamina = Math.max(0, (empState.stamina || 0) - 24);

      const bark =
        employeeDef.dialogue.tetherSnappedBark[
          cs.tetherSnapsThisFight % employeeDef.dialogue.tetherSnappedBark.length
        ];

      // Canonical replayability-spec.md §3.1 event + KPI achievement trigger!
      emitHookEvent(empState, ctx, 'emp:tether_break', {
        source: AUDITOR_CONSTANTS.ID,
        staggerDuration: AUDITOR_CONSTANTS.TETHER_SNAP_STAGGER_SEC,
        counterDamageMult: AUDITOR_CONSTANTS.TETHER_SNAP_COUNTER_MULT,
        snapsCount: cs.tetherSnapsThisFight,
        achievementId: 'unchained',
        vfxCue: 'red_tape_confetti_snap',
        sfxCue: 'auditor_chain_snap',
        bark,
      });

      emitHookEvent(empState, ctx, 'auditor_chain_snapped', {
        staggerDuration: AUDITOR_CONSTANTS.TETHER_SNAP_STAGGER_SEC,
        counterDamageMult: AUDITOR_CONSTANTS.TETHER_SNAP_COUNTER_MULT,
        snapsCount: cs.tetherSnapsThisFight,
        achievementId: 'unchained',
        bark,
      });
    } else if (
      cs.tetherRemaining <= 0 ||
      d > AUDITOR_CONSTANTS.TETHER_MAX_RANGE + 3.2 ||
      empState.state === 'staggered' ||
      empState.state === 'grabbed' ||
      empState.state === 'dead'
    ) {
      cs.tetherActive = false;
      cs.tetherRemaining = 0;
      emitHookEvent(empState, ctx, 'auditor_tether_end', { reason: 'expired_or_broken' });
    } else {
      const dirX = d > 0.01 ? (empState.x - boss.x) / d : 0;
      const dirZ = d > 0.01 ? (empState.z - boss.z) / d : 0;
      emitHookEvent(empState, ctx, 'boss_tether_drag', {
        pullX: dirX * AUDITOR_CONSTANTS.TETHER_PULL_SPEED,
        pullZ: dirZ * AUDITOR_CONSTANTS.TETHER_PULL_SPEED,
        anchorX: cs.tetherAnchorX,
        anchorZ: cs.tetherAnchorZ,
        maxRadius: AUDITOR_CONSTANTS.TETHER_MAX_RADIUS,
        moveSpeedMult: AUDITOR_CONSTANTS.TETHER_MOVE_PENALTY,
        turnRateMult: AUDITOR_CONSTANTS.TETHER_TURN_PENALTY,
        remaining: cs.tetherRemaining,
      });
    }
  }

  // Live WorkLink Spam Citation monitoring (strictly after human 185ms visual perception delay!).
  const wl = worldView && worldView.worklinkMemory ? worldView.worklinkMemory : null;
  if (boss && boss.activeAttack && wl) {
    const atkId = boss.activeAttack.id;
    if (
      atkId &&
      atkId !== cs.lastObservedBossAttackId &&
      (boss.activeAttack.elapsed || 0) >= AUDITOR_CONSTANTS.ANTI_GRAB_REACTION_FLOOR_SEC
    ) {
      cs.lastObservedBossAttackId = atkId;
      const seenCount = readWorkLinkSeenCount(wl, atkId);
      const normKey = normalizeIdKey(atkId);

      if (seenCount >= cs.spamThreshold && !cs.citedAttackIds[normKey]) {
        cs.citedAttackIds[normKey] = true;
        cs.citationStacks += 1;
        cs.clipboardTimer = AUDITOR_CONSTANTS.CLIPBOARD_CHECK_DURATION_SEC;

        stampExhibitSeal(empState, boss.x, boss.z, now, ctx, `spam_citation:${normKey}`);

        emitHookEvent(empState, ctx, 'worklink:adapt', {
          reason: 'spam',
          attackId: atkId,
          attackName: boss.activeAttack.name || atkId,
          speakerId: AUDITOR_CONSTANTS.ID,
          speakerName: employeeDef.fullName,
          text: lookupCitationLine(atkId, boss.activeAttack.name),
        });
      }
    }
  }

  syncVisualFlags(empState, worldView);
}

function handleEvaluateCustomAction(empState, worldView, brainCtx = {}) {
  const cs = ensureCustomState(empState);
  const boss = worldView && worldView.boss ? worldView.boss : null;
  if (
    !boss ||
    empState.state === 'dead' ||
    empState.state === 'staggered' ||
    empState.state === 'grabbed'
  ) {
    return null;
  }

  const d = distXZ(empState.x, empState.z, boss.x, boss.z);
  const stamina = Number(empState.stamina || 0);
  const now = Number(worldView.time || 0);

  // Real Anti-Grab Subpoena Counter Riposte! Punishes whiffed reckless grabs immediately!
  if (cs.pendingSubpoenaRiposte && d <= 7.2 && stamina >= 22) {
    cs.pendingSubpoenaRiposte = false;
    return {
      type: 'attack',
      kind: 'attack',
      attackId: 'subpoena_counter_strike',
      reason: 'anti_grab_subpoena_riposte',
    };
  }

  // Exploitable Human Flaw #1: Compulsive Clipboard Check ONLY in safe neutral (never suicides into active swings!).
  if (
    cs.clipboardTimer > 0 &&
    !boss.activeAttack &&
    empState.state !== 'attack' &&
    empState.state !== 'roll'
  ) {
    return {
      type: 'hold_pose',
      state: 'idle',
      animState: 'clipboard_check',
      moveX: 0,
      moveZ: 0,
      faceBoss: true,
      duration: cs.clipboardTimer,
    };
  }

  // Exploitable Human Flaw #2: Procedural Exception double-take on WorkLink feint / cadence break.
  if (
    cs.proceduralExceptionTimer > 0 &&
    empState.state !== 'attack' &&
    empState.state !== 'roll'
  ) {
    return {
      type: 'hold_pose',
      state: 'idle',
      animState: 'procedural_exception',
      moveX: 0,
      moveZ: 0,
      faceBoss: true,
      duration: cs.proceduralExceptionTimer,
    };
  }

  // Committed Tether Follow-up: marches in & swings Policy Hammer (sets up Chain-Snap outplay!).
  if (cs.tetherActive && cs.tetherFollowupQueued && d <= 5.4 && stamina >= 26) {
    cs.tetherFollowupQueued = false;
    return {
      type: 'attack',
      kind: 'attack',
      attackId: 'policy_hammer_slam',
      reason: 'tether_gavel_followup',
    };
  }

  // Heavy Policy Hammer punish whenever Boss is recovering or staggered in melee reach!
  if (
    (boss.isRecovering || boss.actionState === 'RECOVERY' || boss.actionState === 'STAGGERED') &&
    d <= 5.2 &&
    stamina >= 32
  ) {
    return {
      type: 'attack',
      kind: 'attack',
      attackId: 'policy_hammer_slam',
      reason: 'recovery_policy_hammer',
    };
  }

  // Signature Special: Detonate active Exhibit A/B/C seals if >=2 are placed!
  if (
    cs.exhibits.length >= 2 &&
    !cs.detonateWindup &&
    stamina >= 28 &&
    d >= 2.4 &&
    d <= 11.5 &&
    (!boss.activeAttack || boss.isRecovering)
  ) {
    cs.detonateWindup = {
      triggerAt: now + 0.56,
      seals: cs.exhibits.slice(),
    };
    emitHookEvent(empState, brainCtx, 'employee_callout', {
      channel: 'combat_bark',
      speaker: employeeDef.fullName,
      text: employeeDef.dialogue.restingCaseBark[0],
    });
    return {
      type: 'attack',
      kind: 'attack',
      attackId: 'resting_my_case_audit',
      reason: 'exhibit_detonation',
    };
  }

  // Anti-Keep-Away Pressure: serves Subpoena Writ if Boss camps or backs away!
  if (d >= 7.0 && ((boss.passiveTimer || 0) >= 0.9 || !boss.activeAttack) && stamina >= 30) {
    return {
      type: 'attack',
      kind: 'attack',
      attackId: 'subpoena_writ_throw',
      reason: 'anti_passive_subpoena',
    };
  }

  return null;
}

function handleBossCue(empState, cue, worklinkOrCtx = {}, maybeCtx = null) {
  const cs = ensureCustomState(empState);
  if (!cue) return null;

  const ctx = maybeCtx || worklinkOrCtx || {};
  // Enforce strict human visual reaction floor (185ms) — ZERO frame-0 input reading!
  const elapsed = Number(cue.elapsed ?? cue.age ?? 0);
  if (elapsed < AUDITOR_CONSTANTS.ANTI_GRAB_REACTION_FLOOR_SEC) {
    return null;
  }

  const now = Number(ctx.time || cue.time || 0);
  const boss = ctx.worldView && ctx.worldView.boss ? ctx.worldView.boss : null;

  // Check for WorkLink Feint / Cadence Shift -> Exploitable "Procedural Exception"!
  if (cue.wasFeinted || Number(cue.cadenceShiftSec || 0) >= 0.25) {
    cs.proceduralExceptionTimer = AUDITOR_CONSTANTS.PROCEDURAL_EXCEPTION_SEC;
    emitHookEvent(empState, ctx, 'worklink:feinted', {
      reason: 'timing_feint',
      attackId: cue.id || cue.attackId,
      attackName: cue.name || cue.attackName || 'delayed swing',
      victimId: AUDITOR_CONSTANTS.ID,
      victimName: employeeDef.fullName,
      text: employeeDef.dialogue.worklinkLearnLines.feinted[0],
    });
    return null; // Let the Boss earn the conditioned roll-catch!
  }

  // Signature Anti-Grab Subpoena Counter ("Section 4.2 Violation")!
  const isGrabCue = Boolean(
    cue.isGrab ||
      cue.category === 'grab' ||
      normalizeIdKey(cue.id || cue.attackId).includes('grab')
  );

  if (
    isGrabCue &&
    cs.antiGrabCooldown <= 0 &&
    cs.clipboardTimer <= 0 &&
    !empState.isExhausted &&
    !empState.isGuardBroken &&
    empState.state !== 'staggered' &&
    empState.state !== 'attack' &&
    (empState.stamina || 0) >= 22
  ) {
    // Fair Counterplay: Holding a Delayed Grab past expected release baits an early flinch!
    const isHeldDelayGrab = Boolean(cue.isDelayed && Number(cue.chargeRatio || 0) >= 0.45);
    if (isHeldDelayGrab) {
      cs.proceduralExceptionTimer = 0.26;
      return null;
    }

    const atkUid = `${cue.id || cue.attackId || 'grab'}_${Math.floor((cue.startedAt || now) * 10)}`;
    if (cs.lastCounteredAttackUid === atkUid) return null;
    cs.lastCounteredAttackUid = atkUid;
    cs.antiGrabCooldown = AUDITOR_CONSTANTS.ANTI_GRAB_COOLDOWN_SEC;
    cs.grabCounterCount += 1;
    cs.citationStacks += 1;

    const bx = boss ? boss.x : Number(cue.originX ?? 0);
    const bz = boss ? boss.z : Number(cue.originZ ?? 0);
    const dx = (empState.x || 0) - bx;
    const dz = (empState.z || 0) - bz;
    const dist = Math.hypot(dx, dz) || 1;
    const nx = dx / dist;
    const nz = dz / dist;

    stampExhibitSeal(empState, bx, bz, now, ctx, 'anti_grab_citation');

    // Queue immediate Section 4.2 Riposte strike right after evading the reckless grab!
    cs.pendingSubpoenaRiposte = true;
    // Brief Clipboard Check triggers AFTER riposte (exploitable human habit!).
    cs.clipboardTimer = AUDITOR_CONSTANTS.CLIPBOARD_CHECK_DURATION_SEC * 0.75;

    const bark =
      employeeDef.dialogue.subpoenaCounterBark[
        (cs.grabCounterCount - 1) % employeeDef.dialogue.subpoenaCounterBark.length
      ];

    emitHookEvent(empState, ctx, 'auditor_subpoena_counter', {
      damage: AUDITOR_CONSTANTS.ANTI_GRAB_DAMAGE,
      poiseDamage: 24,
      citationStacks: cs.citationStacks,
      backhopX: nx * AUDITOR_CONSTANTS.ANTI_GRAB_BACKHOP_DIST,
      backhopZ: nz * AUDITOR_CONSTANTS.ANTI_GRAB_BACKHOP_DIST,
      vfxCue: 'subpoena_stamp_burst',
      sfxCue: 'auditor_stamp_snap',
      bark,
    });

    emitHookEvent(empState, ctx, 'employee_callout', {
      channel: 'worklink_chat',
      speaker: employeeDef.fullName,
      text: bark,
    });

    return {
      overrideResponse: 'roll',
      citationCounter: true,
      kind: 'evade_counter',
      animState: 'subpoena_counter',
      dir: { x: nx, z: nz },
      delay: 0,
      iFramesSec: 0.36,
      moveDirX: nx,
      moveDirZ: nz,
      moveDistance: AUDITOR_CONSTANTS.ANTI_GRAB_BACKHOP_DIST,
      staminaCost: 22,
      counterDamage: AUDITOR_CONSTANTS.ANTI_GRAB_DAMAGE,
    };
  }

  return null;
}

function handleDealDamage(empState, hitInfo = {}, ctx = {}) {
  const cs = ensureCustomState(empState);
  const now = Number(hitInfo.time || ctx.time || 0);
  const attackId = hitInfo.attackId || '';

  if (attackId === 'cease_and_desist_tether') {
    cs.tetherActive = true;
    cs.tetherRemaining = AUDITOR_CONSTANTS.TETHER_DURATION_SEC;
    cs.tetherAnchorX = Number(empState.x || 0);
    cs.tetherAnchorZ = Number(empState.z || 0);
    cs.tetherFollowupQueued = true;

    // Canonical replayability-spec.md §3.1 event!
    emitHookEvent(empState, ctx, 'emp:tether_apply', {
      source: AUDITOR_CONSTANTS.ID,
      anchorX: cs.tetherAnchorX,
      anchorZ: cs.tetherAnchorZ,
      maxRadius: AUDITOR_CONSTANTS.TETHER_MAX_RADIUS,
      breakPoise: AUDITOR_CONSTANTS.TETHER_BREAK_POISE,
      duration: AUDITOR_CONSTANTS.TETHER_DURATION_SEC,
      hint: 'Use a Heavy, Spin, or Drift attack to SNAP the Red-Tape Chain!',
      vfxCue: 'red_tape_tether_latch',
      sfxCue: 'auditor_tether_latch',
      bark: employeeDef.dialogue.tetherCastBark[0],
    });

    // Canonical @51 v2 employee:state milestone!
    emitHookEvent(empState, ctx, 'employee:state', {
      subtype: 'tether_boss',
      x: empState.x,
      z: empState.z,
      detail: { duration: AUDITOR_CONSTANTS.TETHER_DURATION_SEC },
    });
  }

  if (attackId === 'subpoena_writ_throw' || attackId === 'injunction_cross_lash') {
    const tx = Number(hitInfo.targetX ?? empState.x);
    const tz = Number(hitInfo.targetZ ?? empState.z);
    stampExhibitSeal(empState, tx, tz, now, ctx, attackId);
  }

  if (attackId === 'policy_hammer_slam' && cs.tetherActive) {
    cs.tetherActive = false;
    cs.tetherRemaining = 0;
  }

  syncVisualFlags(empState, ctx.worldView || null);
}

function handleTakeDamage(empState, hitInfo = {}, ctx = {}) {
  const cs = ensureCustomState(empState);

  if (cs.tetherSnapBonusArmed) {
    cs.tetherSnapBonusArmed = false;
    if (hitInfo && typeof hitInfo.damage === 'number') {
      hitInfo.bonusMult = (hitInfo.bonusMult || 1.0) * AUDITOR_CONSTANTS.TETHER_SNAP_COUNTER_MULT;
      hitInfo.callout = 'UNCHAINED COUNTER!';
    }
  }

  if (cs.clipboardTimer > 0) {
    cs.clipboardTimer = 0;
    if (hitInfo) {
      hitInfo.callout = hitInfo.callout || 'PAPERWORK PUNISH!';
    }
  }

  if (
    cs.tetherActive &&
    (hitInfo.isGrab || hitInfo.poiseBroken || Number(hitInfo.damage || 0) >= 85)
  ) {
    cs.tetherActive = false;
    cs.tetherRemaining = 0;
    emitHookEvent(empState, ctx, 'emp:tether_break', {
      source: AUDITOR_CONSTANTS.ID,
      reason: 'heavy_hit_break',
      achievementId: 'unchained',
    });
  }

  syncVisualFlags(empState, ctx.worldView || null);
}

function handleHazardEvent(empState, hazardEvent = {}, ctx = {}) {
  if (!hazardEvent) return;
  const kind = hazardEvent.kind || hazardEvent.deployKind;
  if (
    kind === 'subpoena_writ' &&
    (!hazardEvent.event || hazardEvent.event === 'impact' || hazardEvent.event === 'expired')
  ) {
    const now = Number(hazardEvent.time || ctx.time || 0);
    stampExhibitSeal(
      empState,
      Number(hazardEvent.x || 0),
      Number(hazardEvent.z || 0),
      now,
      ctx,
      'writ_landed'
    );
  }
}

function handlePhase2Shift(empState, worldView, ctx = {}) {
  const cs = ensureCustomState(empState);
  cs.phase2Logged = true;
  cs.tetherActive = false;
  cs.tetherRemaining = 0;
  cs.citationStacks += 1;

  const vf = ensureVisualFlags(empState);
  vf.phase2AuditMode = true;
  vf.glassesFlash = true;

  emitHookEvent(empState, ctx, 'employee_callout', {
    channel: 'worklink_chat',
    speaker: employeeDef.fullName,
    text: employeeDef.dialogue.phase2Shock[0],
  });

  emitHookEvent(empState, ctx, 'auditor_osha_logged', {
    vfxCue: 'p2_clipboard_flash',
    citationStacks: cs.citationStacks,
  });

  syncVisualFlags(empState, worldView);
}

// ---------------------------------------------------------------------------
// Canonical Employee Definition (Dual-compatible: @51 v2 + @11 contracts)
// ---------------------------------------------------------------------------

export const employeeDef = {
  // === IDENTITY & ROSTER ===
  id: AUDITOR_CONSTANTS.ID,           // Canonical underscore ID ('emp_11_auditor')
  legacyId: AUDITOR_CONSTANTS.LEGACY_ID,
  shortId: 'emp_11',
  voiceId: 'emp_11',
  index: 11,
  order: 11,
  isSecret: true,
  secretSlot: 'A',
  secretTrigger: {
    id: 'run>=3_or_grab_spam',
    minRun: AUDITOR_CONSTANTS.GUARANTEED_TRIGGER_RUN,
    orMetric: {
      grabsLanded: AUDITOR_CONSTANTS.GRAB_SPAM_TRIGGER_COUNT,
      grabAttempts: AUDITOR_CONSTANTS.GRAB_ATTEMPTS_TRIGGER_COUNT,
    },
    insertAfterIndex: 5,
    replacesIndex: null,
    worklinkBanner: 'THIS MEETING IS NOW BEING RECORDED FOR REGULATORY COMPLIANCE',
    unlockAchievement: 'audit_triggered',
    defeatAchievement: 'audit_passed',
    snapChainAchievement: 'unchained',
    evaluator: checkAuditorSecretTrigger,
  },

  name: 'Quinn',
  fullName: 'Quinn Hale',
  displayName: 'Quinn Hale — Compliance Auditor',
  role: 'Chief Compliance Auditor',
  title: 'Chief Compliance Auditor',
  department: 'Internal Audit & Regulatory Enforcement',
  tenure: 'External Retainer (7 yrs)',
  tenureMonths: 84,
  badgeNumber: '#AUD-409',
  tier: 'secret',
  expectedFlaw: 'procedural_tether_commit_and_clipboard_habit',
  voiceActor: 'river',
  forcesPhase2: false,

  // Top-level contract aliases (consumed by src/contracts/employee.js)
  maxHp: 380,
  maxStamina: 100,
  moveSpeed: 5.7,
  sprintSpeed: 9.0,
  flasks: 3,

  // === CORE COMBAT STATS (Locked 1:1 to notes/soulslike-combat-spec.md & @4 Audit) ===
  stats: {
    maxHp: 380,                 // Exact @6/@4/@95 locked spec (range 240–440; 3–5 clean Boss hits!)
    maxStamina: 100,
    staminaRegen: 38,
    staminaRegenDelay: 0.45,
    exhaustedDuration: 1.35,
    poise: 55,
    moveSpeed: 5.7,
    sprintSpeed: 9.0,
    sprintStaminaPerSec: 17,
    radius: 0.54,
    flasks: 3,                  // Battered brushed-steel Decaf Legal Thermos
    flaskHealFraction: 0.45,
    flaskHealAmount: 171,       // 45% of 380 HP
    flaskDuration: 1.70,        // Exact @6 spec: 1.70s total
    flaskHealAt: 0.50,          // Exact @6 spec: heals at 0.85s (cancelable before 0.85s!)
  },

  // === ROLL / GUARD / PARRY CAPABILITIES (Medium Roll per @8 & @51 v2) ===
  defense: {
    rollClass: 'medium',
    rollSpeed: 10.6,
    rollDuration: 0.64,
    rollIFramesStart: 0.02,
    rollIFramesEnd: 0.37,       // 0.35s medium i-frames
    rollStaminaCost: 22,
    rollRecovery: 0.27,         // Fair roll-catch tail!
    canBlock: true,             // Brief binder-guard vs stray projectiles (not a shield turtle!)
    blockDamageMult: 0.25,
    blockStaminaMult: 0.70,
    guardBreakDuration: 1.60,
    guardBreakDamageMult: 1.50,
    canParry: false,            // Uses signature Anti-Grab Subpoena Counter instead of Darius parry
    parryWindup: 0.14,
    parryActive: 0.16,
    parryRecovery: 0.44,
    parryStaminaCost: 20,
  },

  // === HUMAN-LIKE AI PSYCHOLOGY (ZERO INPUT READING — ALL ALIASES POPULATED) ===
  ai: {
    skillTier: 8,
    perceptionDelay: 0.185,     // 185ms exact match to @6/@8 spec!
    reactionDelayMs: 185,
    reactionDelaySec: 0.185,
    reactionJitterMs: 22,
    timingErrorStd: 0.065,
    dodgeAccuracy: 0.80,
    delayVulnerability: 0.32,
    naiveWindupGuess: 0.48,
    delayReadSkill: 0.74,       // Patient, yet genuinely catchable by Margit delays/feints!
    backRollBias: 0.20,
    strafeDodgeSkill: 0.55,
    staminaReserve: 0.25,
    panicRollChance: 0.08,
    panicRollTendency: 0.08,
    greedFactor: 0.18,
    greedTendency: 0.18,
    maxPunishHits: 3,
    preferredRange: 3.8,        // Inside Policy Hammer & Red-Tape Lash sweet spot!
    activeEdgeRange: 5.8,
    healThreshold: 0.48,
    healSafeDist: 9.2,
    healDiscipline: 0.85,
    fakeHealChance: 0.0,
    blockTendency: 0.14,
    parryTendency: 0.0,
    parrySkill: 0.0,
    grabBaitTendency: 0.55,
    oneTrickBias: 0.0,
    learningWeight: 0.85,       // Heavy WorkLink auditor — cites repeated Boss attacks!
    callLearnWeight: 0.85,
    learningRate: 0.85,
    feintSusceptibility: 0.45,  // Rigid procedural habits -> bites well-timed feints!
    oodSensitivity: 0.30,
    openingObserveSec: 1.0,
    phase2ShockDuration: 0.85,
    phase2ShockSec: 0.85,
    aggression: 0.80,
    flankBias: 0.62,
    antiPassiveRate: 1.40,
    primaryFlaw: 'tether_gavel_commit_and_clipboard_habit',
  },

  // === MOVESET (Both `attacks` for @51 ai-brain & `moves` for @11 contracts) ===
  attacks: AUDITOR_ATTACKS,
  moves: AUDITOR_ATTACKS,

  // === RUN ESCALATION / ALT BUILDS (STRICT ZERO HP BLOAT PER @4 AUDIT!) ===
  // Escalates strictly via tactics, Inner moves, WorkLink learning & flask discipline!
  runOverrides: {
    1: {
      buildName: 'Emergency HR Spot-Audit',
      note: 'Triggered early by reckless grabs; 2 flasks & slightly wider timing variance, SAME 380 HP.',
      statsPatch: { flasks: 2 },
      aiPatch: { perceptionDelay: 0.20, reactionDelayMs: 200, delayReadSkill: 0.68 },
    },
    3: {
      buildName: 'Mandatory External Audit',
      note: 'Full Run 3+ Compliance Audit intervention with 3 flasks and complete Exhibit detonation.',
      statsPatch: { flasks: 3 },
      aiPatch: { perceptionDelay: 0.185, reactionDelayMs: 185, delayReadSkill: 0.74, learningWeight: 0.85 },
    },
    6: {
      buildName: 'Forensic Receivership (Class-Action)',
      note: 'Run 6+ Inner alt build: cites repeat moves after 2 uses, tighter spacing, adds Injunction Cross-Lash (ZERO HP bloat!).',
      statsPatch: {},
      aiPatch: {
        perceptionDelay: 0.165,
        reactionDelayMs: 165,
        timingErrorStd: 0.052,
        delayReadSkill: 0.80,
        learningWeight: 0.92,
        callLearnWeight: 0.92,
      },
      extraAttacks: [
        {
          id: 'injunction_cross_lash',
          name: 'Injunction Cross-Lash',
          kind: 'light',
          minRange: 1.8,
          maxRange: 7.2,
          range: 7.2,
          windup: 0.26,
          windupSec: 0.26,
          active: 0.22,
          activeSec: 0.22,
          recovery: 0.36,
          recoverySec: 0.36,
          damage: 32,
          poiseDamage: 16,
          staminaCost: 18,
          lungeSpeed: 4.0,
          hitArc: 2.0,
          hitRange: 6.8,
          cooldown: 2.6,
          cooldownSec: 2.6,
          chainTo: ['policy_hammer_slam', 'resting_my_case_audit'],
          animState: 'attack_flurry',
          animId: 'attack_flurry',
          vfxCue: 'red_tape_cross_slash',
          sfxCue: 'auditor_chain_lash',
          dropsExhibitOnHit: true,
          projectile: null,
          deployable: null,
        },
      ],
    },
    9: {
      buildName: 'Hostile Board Receivership',
      note: 'Run 9+ ultimate regulatory build: enters arena with Exhibit A pre-filed from prior-run transcripts & sharpest WorkLink reads (ZERO HP bloat!).',
      statsPatch: { flasks: 4 },
      aiPatch: {
        perceptionDelay: 0.15,
        reactionDelayMs: 150,
        timingErrorStd: 0.045,
        delayReadSkill: 0.85,
        learningWeight: 0.96,
        callLearnWeight: 0.96,
      },
      startsWithPreFiledExhibit: true,
    },
  },

  // === VISUAL SPEC (Synced 1:1 with @65 visual-rig.js & @76 meeting-tiles.js) ===
  visual: {
    archetype: 'auditor',
    outfitStyle: 'charcoal_double_breasted_audit_blazer',
    height: 1.78,
    heightScale: 1.02,
    build: 'tall',
    primaryColor: '#202228',
    accentColor: '#c81e3a',
    hairColor: '#565a63',
    palette: {
      primary: '#202228',    // Tailored charcoal double-breasted blazer/trench
      secondary: '#c81e3a',  // Crisp regulatory crimson lapel stripe, tie & red tape
      accent: '#d4af37',     // Brushed gold-titanium glasses & subpoena wax-seal trim
      skin: '#e4baa0',
      hair: '#565a63',       // Pulled-back dark-silver chignon
    },
    outfit: 'charcoal_double_breasted_audit_blazer',
    headgear: 'glasses',
    glassesStyle: 'gold_titanium_rectangular',
    lanyardText: 'EXTERNAL AUDIT // LVL-9',
    lanyardColor: '#c81e3a',
    weaponModel: 'policy_hammer',
    weaponType: 'red_tape_hammer',
    offhandModel: 'red_tape_chains',
    offhandType: 'red_tape_chains',
    flaskModel: 'decaf_legal_thermos',
    hipProps: ['leather_clipboard_holster'],
    customStates: [
      'tether_cast',
      'tether_active',
      'subpoena_counter',
      'clipboard_check',
      'procedural_exception',
      'gavel_detonate',
      'chain_snapped_stagger',
      'p2_clipboard_flash',
    ],
  },

  // === VOICE / WORKLINK DIALOGUE / CHAIR TAKEOVER (Safe Satire Only; Voice: 'river') ===
  dialogue: {
    // Contract scalar fields (src/contracts/employee.js)
    entrance: 'Good afternoon, Jett. This call is now under mandatory compliance review.',
    combatBarks: [
      'Cease and desist. Motion to freeze assets.',
      'Section four point two. Unsolicited offboarding. Citation issued.',
      'Exhibits entered. Resting my case.',
      'Noting that maneuver for the Q4 compliance addendum.',
    ],
    phase2Reaction: 'Six uncertified liquid-cooling manifolds and exposed copper busbars. Opening OSHA Form 300.',
    healLine: 'Brief continuance. Black decaf.',
    defeatBossLine: 'Good afternoon. Pursuant to Emergency Bylaw nineteen, Verdant Silicon is now in external receivership. Please submit all twelve identical leather jackets to Evidence Locker B by five p.m.',
    eliminatedLine: 'I am... filing an addendum... from the elevator...',
    learningCallout: 'Pattern logged. Repeat maneuver entered as Exhibit B. Adjust defensive posture.',
    voiceActor: 'river',

    // Rich array fields (@51 ai-brain / @77 chat / @78 script / @91 voice)
    worklinkJoinToast: [
      'Quinn Hale (Internal Audit) joined the meeting. Recording is now mandatory.',
      'Automated Notice: Compliance Hold #409-B is now active on this call.',
    ],
    elevatorIntro: [
      'Good afternoon, Jett. This call is now under mandatory compliance review.',
      'Quinn Hale, Internal Audit. Your offboarding procedure has three open violations.',
      'Please remain seated in your executive chair while I serve Exhibit A.',
    ],
    actingCeoIntro: [
      'Welcome back, Jett. The receivership committee rejected your appeal.',
    ],
    callReaction: [
      'Noting for the transcript: zero severance disclosures were read prior to muting.',
      'Reminder to all attendees: deleting chat messages during an audit is spoliation.',
    ],
    worklinkLearnLines: {
      spam: [
        'Pattern logged. {attackName} has exceeded acceptable variance. Issuing citation.',
        'Repeat use of {attackName} entered as Exhibit B. Adjust defensive posture.',
      ],
      delay: [
        'Noted: {attackName} includes a deliberate non-standard windup cadence.',
        'Logging variable release timing on {attackName}. Hold evasion until motion commits.',
      ],
      grab: [
        'Section 4.2 breach: repeated physical offboarding attempts. Subpoena counter armed.',
        'Do not block at close range. Unsolicited Pink-Slip Grab pattern confirmed.',
      ],
      healPunish: [
        'He tracks beverage breaks with keynote optics. Sip only during recovery.',
      ],
      feinted: [
        'Procedural exception. That release cadence was not in the prior transcript.',
        'Amendment required—timing deviated from logged baseline.',
      ],
      ood: [
        'Unscheduled disclosure detected. Logging new maneuver.',
      ],
    },
    subpoenaCounterBark: [
      'Section four point two. Unsolicited offboarding. Citation issued.',
      'Subpoena served. Kindly keep your hands off audited personnel.',
      'Violation logged. Entering Pink-Slip attempt as Exhibit.',
    ],
    tetherCastBark: [
      'Cease and desist. Motion to freeze assets.',
      'Red tape applied. Please hold for regulatory review.',
    ],
    tetherSnappedBark: [
      'Destruction of compliance materials—noted!',
      'That chain was leased!',
    ],
    restingCaseBark: [
      'Exhibits entered. Resting my case.',
      'Motion granted. Summary judgment.',
    ],
    phase2Shock: [
      'Six uncertified liquid-cooling manifolds and exposed copper busbars. Opening OSHA Form 300.',
      'Note for the record: the executive chair has suffered catastrophic non-compliant disassembly.',
    ],
    exhaustedBark: [
      'Requesting... a five-minute recess...',
      'Documenting... acute fatigue...',
    ],
    healBark: [
      'Brief continuance. Black decaf.',
      'Off the record for two seconds.',
    ],
    defeated: [
      'I am... filing an addendum... from the elevator...',
      'This will appear... in the Q4 footnotes...',
    ],
    chairTakeover: [
      'Good afternoon. Pursuant to Emergency Bylaw nineteen, Verdant Silicon is now in external receivership. Please submit all twelve identical leather jackets to Evidence Locker B by five p.m.',
      'This all-hands is now a compliance briefing. Effective immediately, all future bar charts require a labeled Y-axis and a sworn affidavit.',
    ],
  },

  // === PURE-SIM SIGNATURE HOOKS (All @51 v2 & legacy aliases supported cleanly) ===
  hooks: {
    onInit: handleInit,
    onUpdate: handleUpdate,
    evaluateCustomAction: handleEvaluateCustomAction,
    onBossCue: handleBossCue,
    onBossTelegraph: handleBossCue,
    onDealDamage: handleDealDamage,
    onDealHit: handleDealDamage,
    onTakeDamage: handleTakeDamage, // the brain calls onTakeDamage and onTakeHit for every hit: one of them is enough
    onHazardDestroyed: handleHazardEvent,
    onHazardEvent: handleHazardEvent,
    onPhase2Shift: handlePhase2Shift,
  },

  // Top-level contract hook fallback (src/contracts/employee.js)
  customBehavior(aiCtx) {
    if (!aiCtx || !aiCtx.empState) return null;
    return handleEvaluateCustomAction(aiCtx.empState, aiCtx.worldView || {}, aiCtx);
  },
};

/**
 * Build a resolved, run-scaled copy of Quinn Hale for headless sims,
 * Practice Mode selectors, or Run 1–10+ gauntlet builders without mutating `employeeDef`.
 * ZERO HP bloat across runs or Acting CEO promotion!
 */
export function getAuditorBuildForRun(runNumber = 1, options = {}) {
  const run = Math.max(1, Number(runNumber || 1));
  const stats = { ...employeeDef.stats };
  const ai = { ...employeeDef.ai };
  const attacks = employeeDef.attacks.map((a) => ({ ...a }));
  let buildName = 'Mandatory External Audit';

  const overrideKeys = Object.keys(employeeDef.runOverrides)
    .map(Number)
    .sort((a, b) => a - b);

  for (const key of overrideKeys) {
    if (run >= key) {
      const ov = employeeDef.runOverrides[key];
      if (ov.buildName) buildName = ov.buildName;
      if (ov.statsPatch) {
        // Guardrail: never allow HP inflation via run overrides!
        const { maxHp: _ignoredHp, ...safeStats } = ov.statsPatch;
        Object.assign(stats, safeStats);
      }
      if (ov.aiPatch) Object.assign(ai, ov.aiPatch);
      if (Array.isArray(ov.extraAttacks)) {
        for (const extra of ov.extraAttacks) {
          if (!attacks.some((a) => a.id === extra.id)) {
            attacks.push({ ...extra });
          }
        }
      }
    }
  }

  // Acting CEO Nemesis promotion: tactical only (+1 flask, sharper reaction & aggression, ZERO HP bloat!)
  if (options.isActingCeo) {
    stats.flasks = Math.min(4, (stats.flasks || 3) + 1);
    ai.perceptionDelay = Math.max(0.14, +(ai.perceptionDelay - 0.015).toFixed(3));
    ai.reactionDelayMs = Math.round(ai.perceptionDelay * 1000);
    ai.reactionDelaySec = ai.perceptionDelay;
    ai.aggression = Math.min(0.85, +(ai.aggression + 0.10).toFixed(2));
    buildName = `Acting CEO — ${buildName}`;
  }

  return {
    ...employeeDef,
    buildName,
    maxHp: stats.maxHp,
    flasks: stats.flasks,
    stats,
    ai,
    attacks,
    moves: attacks,
  };
}

export const employee = employeeDef;
export default employeeDef;
