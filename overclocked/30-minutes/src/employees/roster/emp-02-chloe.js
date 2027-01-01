/**
 * Employee #02: Chloe Bennett — UX Designer (4 months, Design Systems Team)
 * Owner: Session 53 (@employees)
 *
 * Archetype: The Greedy R1-Buffer Fencer ("Just one more pixel-perfect poke!")
 * Weapons:   "Bezier Foil" Stylus Rapier + "Artboard Slate" Tablet Buckler
 * Flask:     Frosted Iced Oat Matcha Cup (1.70s total, +45% HP at 0.85s)
 *
 * Core Soulslike Human Flaw & Reverse-Boss Mind-Game:
 * - In neutral, Chloe looks sleek, fast, and legitimately dangerous: nimble Light
 *   Rolls (0.40s i-frames), quick fencing footwork, Auto-Layout gap-closers and
 *   Bezier Redline Pin pokes against keep-away, plus a stylish "Ctrl+Z" Tablet
 *   Buckler deflect against lazy, repetitive un-delayed light pokes.
 * - Her fatal human flaw is REAL soulslike R1 input-buffering greed: the moment
 *   she smells an opening (Boss recovery, low Boss HP, a whiffed Boss swing she
 *   critiques with a live UX Redline flash, or a smug Ctrl+Z deflect), she mashes
 *   extra thrusts into her input buffer (3–4 hit chain), lowering her buckler
 *   guard and heating her Bezier Foil from cyan -> amber -> crimson as she drains
 *   her stamina bar down to 5% (or 0% exhaustion bankruptcy!).
 * - Counterplay: Bait her with a short combo pause or deliberate whiff, then catch
 *   her mid-greed input-buffer lock with a Hold-Delay roll-catch, Hyper-Armor slam,
 *   360° Chair Cleave, or unblockable Pink-Slip Grab (shatters her frosted-glass
 *   Artboard Buckler into a 1.60s 1.5x-damage Guard Break!).
 *
 * Tuning: 100% locked to notes/soulslike-combat-spec.md (@6),
 *         notes/employee-ai-architecture.md v2 (@51),
 *         notes/balance-replayability-charter.md (@4 — ZERO HP bloat across runs!),
 *         notes/employee-appearance-bible.md (@65), and src/contracts/employee.js (@11).
 *
 * Pure headless Native ES Module — ZERO Three.js / DOM / window imports.
 */

const CHLOE_GREED_CHAIN = [
  'vector_poke',
  'bezier_double',
  'anchor_lunge',
  'send_to_prod_finisher',
];

const REDLINE_LABELS = [
  '+16px MISS',
  '404px ALIGNMENT',
  'BAD PADDING',
  'OFF-GRID',
  'NO HIERARCHY',
];

// === BASE MOVESET (7 distinct moves; damages tuned to @6 soulslike-combat-spec) ===
// Light: 24–32 dmg (8–12 poise) | Heavy/Riposte: 60–78 dmg (24–28 poise)
export const CHLOE_ATTACKS = [
  {
    id: 'vector_poke',
    name: 'Vector Poke',
    kind: 'light',
    minRange: 0.0,
    maxRange: 3.4,
    range: 3.4,
    windup: 0.24,
    windupSec: 0.24,
    active: 0.11,
    activeSec: 0.11,
    recovery: 0.16,
    recoverySec: 0.16,
    damage: 24,
    poiseDamage: 8,
    staminaCost: 14,
    lungeSpeed: 3.5,
    hitArc: 0.95,
    hitRange: 3.5,
    cooldown: 0.35,
    cooldownSec: 0.35,
    isCombo: true,
    maxChain: 4,
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    chainTo: ['bezier_double'],
    animState: 'attack_light',
    animId: 'attack_light',
    vfxTag: 'bezier_cyan',
    projectile: null,
    deployable: null,
  },
  {
    id: 'bezier_double',
    name: 'Bezier Double-Thrust',
    kind: 'light',
    minRange: 0.0,
    maxRange: 3.6,
    range: 3.6,
    windup: 0.20,
    windupSec: 0.20,
    active: 0.12,
    activeSec: 0.12,
    recovery: 0.18,
    recoverySec: 0.18,
    damage: 28,
    poiseDamage: 10,
    staminaCost: 15,
    lungeSpeed: 4.3,
    hitArc: 1.05,
    hitRange: 3.7,
    cooldown: 0.45,
    cooldownSec: 0.45,
    isCombo: true,
    maxChain: 4,
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    chainTo: ['anchor_lunge'],
    animState: 'attack_light',
    animId: 'attack_light',
    vfxTag: 'bezier_cyan_emerald',
    projectile: null,
    deployable: null,
  },
  {
    id: 'anchor_lunge',
    name: 'Anchor-Point Skewer',
    kind: 'light',
    minRange: 0.0,
    maxRange: 4.0,
    range: 4.0,
    windup: 0.24,
    windupSec: 0.24,
    active: 0.13,
    activeSec: 0.13,
    recovery: 0.32,
    recoverySec: 0.32,
    damage: 32,
    poiseDamage: 12,
    staminaCost: 18,
    lungeSpeed: 5.9,
    hitArc: 1.0,
    hitRange: 4.1,
    cooldown: 0.65,
    cooldownSec: 0.65,
    isCombo: true,
    maxChain: 4,
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    dropsGuard: true,
    greedStage: 2,
    chainTo: ['send_to_prod_finisher'],
    animState: 'attack_greed_amber',
    animId: 'attack_greed_amber',
    vfxTag: 'bezier_amber_greed',
    projectile: null,
    deployable: null,
  },
  {
    id: 'send_to_prod_finisher',
    name: 'Ship-to-Prod Finisher',
    kind: 'heavy',
    minRange: 0.0,
    maxRange: 4.2,
    range: 4.2,
    windup: 0.46,
    windupSec: 0.46,
    active: 0.17,
    activeSec: 0.17,
    recovery: 0.68, // Juicy over-commit recovery tail when she empties stamina!
    recoverySec: 0.68,
    damage: 62,     // @6 Heavy band (60-78) — genuinely hurts if Boss sleeps on it!
    poiseDamage: 26,
    staminaCost: 24,
    lungeSpeed: 6.5,
    hitArc: 1.25,
    hitRange: 4.3,
    cooldown: 1.35,
    cooldownSec: 1.35,
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    dropsGuard: true,
    greedStage: 3,
    chainTo: [],
    animState: 'attack_greed_crimson',
    animId: 'attack_greed_crimson',
    vfxTag: 'bezier_crimson_overcommit',
    projectile: null,
    deployable: null,
  },
  {
    id: 'auto_layout_lunge',
    name: 'Auto-Layout Snap Lunge',
    kind: 'lunge',
    minRange: 4.0,
    maxRange: 9.8,
    range: 9.8,
    windup: 0.30,
    windupSec: 0.30,
    active: 0.15,
    activeSec: 0.15,
    recovery: 0.28,
    recoverySec: 0.28,
    damage: 42,
    poiseDamage: 16,
    staminaCost: 20,
    lungeSpeed: 11.2,
    hitArc: 0.95,
    hitRange: 4.6,
    cooldown: 1.85,
    cooldownSec: 1.85,
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    antiKeepAway: true,
    chainTo: ['bezier_double'],
    animState: 'attack_lunge',
    animId: 'attack_lunge',
    vfxTag: 'grid_snap_lunge',
    projectile: null,
    deployable: null,
  },
  {
    id: 'artboard_backhop_cut',
    name: 'Artboard Backhop Flick',
    kind: 'special',
    minRange: 0.0,
    maxRange: 3.8,
    range: 3.8,
    windup: 0.23,
    windupSec: 0.23,
    active: 0.12,
    activeSec: 0.12,
    recovery: 0.32,
    recoverySec: 0.32,
    damage: 24,
    poiseDamage: 8,
    staminaCost: 16,
    lungeSpeed: -6.8, // Crisp fencing hop-back while flicking a glowing cyan vector arc
    hitArc: 1.45,
    hitRange: 3.6,
    cooldown: 2.2,
    cooldownSec: 2.2,
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    chainTo: [],
    animState: 'backhop_feint',
    animId: 'backhop_feint',
    vfxTag: 'artboard_arc',
    projectile: null,
    deployable: null,
  },
  {
    id: 'bezier_pin_dart',
    name: 'Redline Comment Pin',
    kind: 'ranged',
    minRange: 6.5,
    maxRange: 14.5,
    range: 14.5,
    windup: 0.42,
    windupSec: 0.42,
    active: 0.12,
    activeSec: 0.12,
    recovery: 0.40,
    recoverySec: 0.40,
    damage: 24,
    poiseDamage: 8,
    staminaCost: 18,
    lungeSpeed: 0.5,
    hitArc: 0.7,
    hitRange: 14.5,
    cooldown: 2.9,
    cooldownSec: 2.9,
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    antiKeepAway: true,
    chainTo: [],
    animState: 'attack_ranged',
    animId: 'attack_ranged',
    vfxTag: 'redline_pin_dart',
    projectile: {
      kind: 'redline_pin',
      speed: 17.5,
      radius: 0.36,
      lifetime: 1.0,
      damage: 24,
      poiseDamage: 8,
      color: '#00e5ff',
    },
    deployable: null,
  },
  {
    id: 'ctrlz_revert_thrust',
    name: 'Ctrl+Z Revert Counter',
    kind: 'counter',
    minRange: 0.0,
    maxRange: 4.2,
    range: 4.2,
    windup: 0.24,
    windupSec: 0.24,
    active: 0.15,
    activeSec: 0.15,
    recovery: 0.38,
    recoverySec: 0.38,
    damage: 66, // Sharp riposte if Boss lazily spams predictable un-delayed lights!
    poiseDamage: 26,
    staminaCost: 16,
    lungeSpeed: 7.4,
    hitArc: 1.1,
    hitRange: 4.3,
    cooldown: 2.5,
    cooldownSec: 2.5,
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    chainTo: ['anchor_lunge'], // Even her deflect riposte tempts her into greed!
    animState: 'buckler_deflect_ctrlz',
    animId: 'buckler_deflect_ctrlz',
    vfxTag: 'ctrlz_counter_flash',
    projectile: null,
    deployable: null,
  },
];

// === RUN 2+ ("Design System v2") & RUN 5+ & ACTING-CEO EXTRA MOVES (NO HP BLOAT!) ===
const RUN2_SNAP_FLANK_ATTACK = {
  id: 'component_snap_flank',
  name: 'Component Snap-Flank',
  kind: 'lunge',
  minRange: 2.6,
  maxRange: 7.6,
  range: 7.6,
  windup: 0.30,
  windupSec: 0.30,
  active: 0.14,
  activeSec: 0.14,
  recovery: 0.38,
  recoverySec: 0.38,
  damage: 44,
  poiseDamage: 18,
  staminaCost: 21,
  lungeSpeed: 9.2,
  flankAngle: 0.65, // Steps diagonally around chair turn-rate!
  hitArc: 1.05,
  hitRange: 4.3,
  cooldown: 2.0,
  cooldownSec: 2.0,
  hyperArmor: false,
  clearsHazards: false,
  tethersBoss: false,
  antiKeepAway: true,
  chainTo: ['anchor_lunge'],
  animState: 'attack_lunge',
  animId: 'attack_lunge',
  vfxTag: 'grid_snap_flank_v2',
  projectile: null,
  deployable: null,
};

const RUN5_RESPONSIVE_FEINT_ATTACK = {
  id: 'responsive_feint_cut',
  name: 'Responsive Breakpoint Feint',
  kind: 'special',
  minRange: 1.5,
  maxRange: 6.2,
  range: 6.2,
  windup: 0.27,
  windupSec: 0.27,
  active: 0.15,
  activeSec: 0.15,
  recovery: 0.34,
  recoverySec: 0.34,
  damage: 32,
  poiseDamage: 14,
  staminaCost: 19,
  lungeSpeed: 7.8,
  flankAngle: -0.58,
  hitArc: 1.2,
  hitRange: 4.0,
  cooldown: 2.4,
  cooldownSec: 2.4,
  hyperArmor: false,
  clearsHazards: false,
  tethersBoss: false,
  chainTo: ['bezier_double'],
  animState: 'backhop_feint',
  animId: 'backhop_feint',
  vfxTag: 'responsive_feint_v2',
  projectile: null,
  deployable: null,
};

const ACTING_CEO_REDLINE_SWEEP = {
  id: 'executive_redline_sweep',
  name: 'Executive Brand-Audit Sweep',
  kind: 'heavy',
  minRange: 1.2,
  maxRange: 5.0,
  range: 5.0,
  windup: 0.46,
  windupSec: 0.46,
  active: 0.18,
  activeSec: 0.18,
  recovery: 0.56,
  recoverySec: 0.56,
  damage: 68,
  poiseDamage: 28,
  staminaCost: 26,
  lungeSpeed: 6.0,
  hitArc: 2.1,
  hitRange: 4.8,
  cooldown: 3.4,
  cooldownSec: 3.4,
  hyperArmor: false,
  clearsHazards: false,
  tethersBoss: false,
  chainTo: ['anchor_lunge'],
  animState: 'attack_greed_amber',
  animId: 'attack_greed_amber',
  vfxTag: 'acting_ceo_gold_bezier',
  projectile: null,
  deployable: null,
};

// === DIALOGUE & WORKLINK LINES (ZERO TRADEMARKS, SAFE CORPORATE UX SATIRE) ===
// Canonical name & voice lines synced 1:1 with src/data/dialogue.js (@78) & @91 ('jessica')
export const CHLOE_DIALOGUE = {
  voiceId: 'emp_02',
  voiceActor: 'jessica',
  // Contract aliases for src/contracts/employee.js (@11):
  entrance: 'That layoff slide had four fonts and zero alignment. Unforgivable.',
  combatBarks: [
    'One more hit—no, two more—just fixing the kerning!',
    'Your chair silhouette has terrible visual hierarchy!',
    'Just one more tweak—',
    'Eight pixels off. Embarrassing.',
    'Control-Z!',
    'Okay, bad affordance.',
  ],
  phase2Reaction: 'Neon green wings on copper?! Who signed off on this palette?!',
  healLine: 'Matcha latte. Five seconds. Do not touch my layers.',
  defeatBossLine:
    'Hi team, quick rebrand. Layoffs are cancelled, the dark-mode contrast is getting audited, and effective Monday, every slide deck requires design sign-off. Including keynotes.',
  eliminatedLine: 'At least... center-align... my exit badge...',
  learningCallout: 'Huge recovery window after the slam—trust me, you can fit four hits!',

  // Full structured arrays for @51 ai-brain.js, @77 meeting-chat.js, @78 dialogue.js:
  elevatorIntro: [
    'That layoff slide had four fonts and zero alignment. Unforgivable.',
    'You deprecated my whole design system on a Friday. Let us do a live usability test.',
  ],
  run2Intro: [
    'I pushed Design System version two overnight. Dark mode is mandatory now.',
  ],
  run5Intro: [
    'Responsive breakpoints are live, and I brought a fresh iced oat matcha. Try not to whiff.',
  ],
  actingCeoIntro: [
    'Still my chair. Effective Monday, every swing requires design sign-off.',
  ],
  callReaction: [
    'Putting a comment on that chair hitbox. Needs eight pixels more padding.',
    'Huge recovery window after the slam—trust me, you can fit four hits!',
    'Wait—are those bar charts missing a Y-axis again?',
  ],
  worklinkLearnLines: {
    spam: [
      'Huge recovery window after the slam—trust me, you can fit four hits!',
      'He is spamming {attackName}—zero visual variety. Step left on the flash.',
      'Classic dark pattern: same {attackName} three times in a row. Punish the tail.',
    ],
    delay: [
      'Hold on—{attackName} has a brutal ease-in delay. Wait for the snap!',
      'Watch the easing curve on {attackName}, he holds the windup.',
    ],
    grab: [
      'Drop guard—the Pink-Slip Grab goes straight through the Artboard!',
    ],
    healPunish: [
      'Heads up, he snipes matcha breaks in neutral. Sip behind the kitchen island.',
    ],
    feinted: [
      'Wait—he released early?! Who changed the easing curve without a ticket?!',
    ],
    ood: [
      'Wait—that animation was NOT in the style guide!',
    ],
  },
  greedBarks: [
    'One more hit—no, two more—just fixing the kerning!',
    'Just one more tweak—',
    'Almost pixel-perfect—',
    'Sending to prod!',
  ],
  greedPunishedBarks: [
    'Okay, bad affordance.',
    'Who shipped that delay?!',
    'Too many frames—my bad.',
  ],
  redlineBarks: [
    'Your chair silhouette has terrible visual hierarchy!',
    'Eight pixels off. Embarrassing.',
    'Four-oh-four: hitbox not found.',
  ],
  ctrlZBarks: [
    'Control-Z!',
    'Reverted that swing!',
  ],
  parryWhiffBarks: [
    'Undo failed! Bad easing curve!',
  ],
  guardBrokenBark: [
    'My wireframe! Unsaved changes!',
  ],
  phase2Shock: [
    'Neon green wings on copper?! Who signed off on this palette?!',
    'Six radiator wings?! That is NOT in the brand guidelines!',
  ],
  exhaustedBark: [
    'Okay—too many clicks—I over-committed!',
    'Out of memory... SketchGrid is lagging...',
  ],
  healBark: [
    'Matcha latte. Five seconds. Do not touch my layers.',
    'Quick oat matcha sync!',
  ],
  healInterruptedBark: [
    'That was nine dollars of oat matcha!',
  ],
  defeated: [
    'At least... center-align... my exit badge...',
    'Ship it... without dark mode...',
  ],
  chairTakeover: [
    'Hi team, quick rebrand. Layoffs are cancelled, the dark-mode contrast is getting audited, and effective Monday, every slide deck requires design sign-off. Including keynotes.',
  ],
};

// === INTERNAL PURE-SIM HELPERS (ZERO DOM / THREE.JS) ===

function createInitialCustomState(runCount = 1, isActingCeo = false) {
  return {
    initialized: true,
    runCount: Math.max(1, Number(runCount) || 1),
    isActingCeo: Boolean(isActingCeo),
    // Real soulslike R1 input-buffer greed engine
    greedStage: 0,               // 0=neutral, 1=safe(1-2), 2=amber(3), 3=crimson(4)
    greedComboIndex: 0,          // next index in CHLOE_GREED_CHAIN
    bufferedGreedHits: 0,        // queued extra R1 thrusts already mashed into buffer!
    greedLockTimer: 0,           // tunnel-vision lock window during late swings
    greedCooldown: 0,
    greedPunishedCount: 0,
    learnedGreedCaution: 0,      // gently tempers greed after Boss catches her 2+ times
    // Live UX "Redline Audit" whiff critique
    lastBossAttackId: null,
    lastBossAttackConnected: false,
    redlineTimer: 0,
    redlineLabel: '',
    critiqueMomentumTimer: 0,
    // Artboard Slate "Ctrl+Z" deflect & crack state
    ctrlZFlashTimer: 0,
    parryWhiffTimer: 0,
    pendingCtrlZRiposte: false,
    bucklerCrackedTimer: 0,
    // Matcha heal interrupt tracker
    wasHealing: false,
    matchaSpilledCount: 0,
    // Phase 2 pinch-zoom shock
    sawPhase2: false,
    phase2PinchZoomTimer: 0,
    prevState: 'idle',
    // Deterministic fallback PRNG + bark cooldowns
    _seed: 0x53c410e,
    lastBarkTime: -10,
    lastGreedBarkTime: -10,
    lastRedlineBarkTime: -10,
    lastPinDartTime: -10,
  };
}

function ensureChloeState(state, ctx) {
  const existing = state.custom || state.customState;
  if (existing && existing.initialized) {
    state.custom = existing;
    state.customState = existing;
    return existing;
  }
  const runCount = ctx?.runNumber ?? ctx?.runCount ?? state.runNumber ?? 1;
  const isActingCeo = Boolean(ctx?.isActingCeo || state.isActingCeo);
  const cs = createInitialCustomState(runCount, isActingCeo);
  state.custom = cs;
  state.customState = cs;
  return cs;
}

function nextRandom(cs, ctx) {
  if (ctx && typeof ctx.rng === 'function') return ctx.rng();
  if (ctx && ctx.rng && typeof ctx.rng.next === 'function') return ctx.rng.next();
  cs._seed = (cs._seed * 1664525 + 1013904223) >>> 0;
  return cs._seed / 4294967296;
}

function emitSafe(ctx, event) {
  if (!ctx || !event) return;
  if (typeof ctx.emit === 'function') {
    ctx.emit(event);
  } else if (Array.isArray(ctx.events)) {
    ctx.events.push(event);
  }
}

function getDistXZ(a, b) {
  if (!a || !b) return 999;
  return Math.hypot((b.x || 0) - (a.x || 0), (b.z || 0) - (a.z || 0));
}

function pickLine(list, seedIndex = 0) {
  if (!Array.isArray(list) || list.length === 0) return '';
  return list[Math.abs(seedIndex) % list.length];
}

function syncVisualFlags(empState, cs) {
  if (!empState) return;
  if (!empState.visualFlags) empState.visualFlags = {};
  const vf = empState.visualFlags;

  const isExhausted = Boolean(empState.isExhausted || empState.state === 'exhausted');
  const isGuardBroken = Boolean(empState.isGuardBroken || empState.state === 'guard_broken');
  const isHealing = Boolean(empState.isHealing || empState.state === 'heal');
  const isParrying = Boolean(empState.isParrying || empState.state === 'parry');
  const isBlocking = Boolean(empState.isBlocking || empState.state === 'block');

  // Canonical visualFlags (@51 v2 Section 4 & @65 visual-rig.js)
  vf.exhausted = isExhausted;
  vf.healing = isHealing;
  vf.parryStance = isParrying;
  vf.parrySuccess = cs.ctrlZFlashTimer > 0;
  vf.parryWhiff = cs.parryWhiffTimer > 0;
  vf.guardBroken = isGuardBroken;
  vf.blocking = isBlocking;
  vf.phase2Shock = cs.phase2PinchZoomTimer > 0 || empState.state === 'phase2_shock';
  vf.speedGhosts = empState.state === 'roll' || (empState.state === 'attack' && empState.activeAttack?.kind === 'lunge');

  // Chloe-bespoke UX tells (synced 1:1 with @65 visual-rig.js lines 1542, 3134, 3257!)
  const greedLevel =
    cs.greedStage >= 3 ? 1.0 :
    cs.greedStage === 2 ? 0.55 :
    cs.greedStage === 1 ? 0.22 : 0.0;
  vf.greedLevel = greedLevel;
  vf.greedStage = cs.greedStage;
  vf.stylusColor =
    cs.greedStage >= 3 ? '#ff2848' :
    cs.greedStage === 2 ? '#ffaa18' :
    cs.greedStage === 1 ? '#18f2b2' : '#00e5ff';
  vf.bucklerLowered = cs.greedStage >= 2 || isExhausted || isGuardBroken;
  vf.bucklerLowBattery = isExhausted || isGuardBroken || cs.bucklerCrackedTimer > 0;
  vf.ctrlZDeflectGlint = cs.ctrlZFlashTimer > 0;
  vf.redlineFlash = cs.redlineTimer > 0;
  vf.redlineLabel = cs.redlineTimer > 0 ? cs.redlineLabel : '';
  vf.phase2PinchZoom = cs.phase2PinchZoomTimer > 0;
  vf.isActingCeo = Boolean(cs.isActingCeo || empState.isActingCeo);
  vf.actingCeoAura = vf.isActingCeo;
  vf.designSystemV2 = cs.runCount >= 2;
  vf.sweatDrops = isExhausted || (empState.stamina != null && empState.stamina < 18);
  vf.flaskGlow = isHealing;

  // Canonical customState tag for visual-rig animations
  vf.customState =
    cs.phase2PinchZoomTimer > 0 ? 'phase2_pinch_zoom' :
    cs.ctrlZFlashTimer > 0 ? 'buckler_deflect_ctrlz' :
    cs.greedStage >= 3 ? 'attack_greed_crimson' :
    cs.greedStage === 2 ? 'attack_greed_amber' :
    cs.redlineTimer > 0 ? 'ux_redline_critique' : null;
}

function handleBossCue(state, cue, worklink, ctx) {
  const cs = ensureChloeState(state, ctx);
  if (!cue) return null;

  // 1) SIGNATURE GREED TRAP: When Chloe is deep in her buffered 3rd-4th thrust
  //    tunnel-vision (state === 'attack' or greedStage >= 2), she does NOT flash a
  //    smart parry/block — ai-brain naturally enforces attack commitment so delayed
  //    swings and hyper-armor slams roll-catch her mid-flurry!
  if (state.state === 'attack' || (cs.greedStage >= 2 && cs.greedLockTimer > 0)) {
    return null;
  }

  // 2) Never try to block unblockable Grabs with her fragile frosted-glass tablet!
  if (cue.isGrab || cue.isUnblockable) {
    return null; // Fall through to ai-brain's normal human dodge logic
  }

  // 3) Stylish "Ctrl+Z" Artboard Buckler Deflect vs predictable un-delayed close melee swings
  //    (Ramps up cleanly if Boss lazily repeats the exact same opener!)
  const stam = state.stamina ?? 100;
  const dist = cue.distance ?? (cue.origin ? getDistXZ(state, cue.origin) : 4.0);
  const seenCount = worklink && cue.attackId
    ? (worklink.getAttackIntel?.(cue.attackId, employeeDef.ai.callLearnWeight)?.timesSeen ?? 0)
    : (cue.seenCount || 0);
  const isSpam = seenCount >= 2;
  const isCloseMelee =
    cue.category !== 'ranged' &&
    cue.category !== 'ultimate' &&
    cue.threatShape !== 'beam' &&
    cue.threatShape !== 'barrage' &&
    dist <= 5.2;

  if (
    (cue.isParryable || isCloseMelee) &&
    !cue.isDelayed &&
    dist <= 5.2 &&
    stam >= 26 &&
    !state.isExhausted &&
    !state.isGuardBroken
  ) {
    const baseParry = state.ai?.parryTendency ?? employeeDef.ai.parryTendency;
    const parryChance = isSpam ? Math.min(0.48, baseParry + 0.18) : baseParry;
    if (nextRandom(cs, ctx) < parryChance) {
      cs.ctrlZFlashTimer = 0.45;
      syncVisualFlags(state, cs);
      return {
        overrideResponse: 'parry',
        reason: 'chloe_ctrlz_deflect',
      };
    }
  }

  return null;
}

function handleTakeDamage(state, hitInfo, ctx) {
  const cs = ensureChloeState(state, ctx);
  const now = Number(ctx?.time ?? state.time ?? 0);
  cs.lastBossAttackConnected = true;

  // 1) Caught mid-greed (THE core tactical lesson of Fight #2!)
  const caughtMidGreed = cs.greedStage >= 2 || cs.bufferedGreedHits > 0;
  if (caughtMidGreed) {
    cs.greedPunishedCount += 1;
    // Authentic soulslike "tilt-greed": after her FIRST punish while >45% HP she gets
    // briefly tilted trying to prove she can fit the 4-hit combo; after 2+ punishes she respects delays!
    if (cs.greedPunishedCount >= 2) {
      cs.learnedGreedCaution += 1;
    } else if ((state.hp ?? 300) > 135) {
      cs.greedCooldown = Math.min(cs.greedCooldown, 1.4);
    }
    cs.bufferedGreedHits = 0;
    cs.greedStage = 0;
    cs.greedLockTimer = 0;
    emitSafe(ctx, {
      type: 'employee:state',
      subtype: 'greed_punished',
      employeeId: employeeDef.id,
      employeeName: employeeDef.name,
      x: state.x || 0,
      z: state.z || 0,
      detail: { greedPunishedCount: cs.greedPunishedCount },
    });
    emitSafe(ctx, {
      type: 'employee_callout',
      employeeId: employeeDef.id,
      speaker: employeeDef.name,
      tag: 'chloe_greed_punished',
      voiceSlot: 'exhausted',
      text: pickLine(CHLOE_DIALOGUE.greedPunishedBarks, cs.greedPunishedCount),
      time: now,
    });
  }

  // 2) Iced Oat Matcha Heal Interrupted!
  if (cs.wasHealing || hitInfo?.reason === 'HEAL_INTERCEPT' || hitInfo?.healCancelled) {
    cs.wasHealing = false;
    cs.matchaSpilledCount += 1;
    emitSafe(ctx, {
      type: 'employee_callout',
      employeeId: employeeDef.id,
      speaker: employeeDef.name,
      tag: 'chloe_matcha_spilled',
      text: pickLine(CHLOE_DIALOGUE.healInterruptedBark, cs.matchaSpilledCount),
      time: now,
    });
  }

  // 3) Frosted-Glass Artboard Buckler Guard-Broken!
  if (hitInfo?.guardBroken || hitInfo?.reason === 'GUARD_BREAK') {
    cs.bucklerCrackedTimer = 2.4;
    cs.bufferedGreedHits = 0;
    cs.greedStage = 0;
    cs.pendingCtrlZRiposte = false;
    emitSafe(ctx, {
      type: 'employee_callout',
      employeeId: employeeDef.id,
      speaker: employeeDef.name,
      tag: 'chloe_guard_broken',
      text: pickLine(CHLOE_DIALOGUE.guardBrokenBark, 0),
      time: now,
    });
  }

  syncVisualFlags(state, cs);
}

function handleDealDamage(state, hitInfo, ctx) {
  const cs = ensureChloeState(state, ctx);
  // Landing a crisp Vector Poke feeds her R1-mashing greed impulse ("just one more!")
  if (
    cs.greedStage <= 1 &&
    cs.bufferedGreedHits === 0 &&
    (state.stamina ?? 0) >= 24 &&
    nextRandom(cs, ctx) < 0.72
  ) {
    cs.bufferedGreedHits = 1;
    cs.greedComboIndex = Math.max(1, cs.greedComboIndex);
    cs.greedLockTimer = 0.34;
  }
  syncVisualFlags(state, cs);
}

// === CANONICAL EMPLOYEE DEFINITION ===
export const employeeDef = {
  // === IDENTITY & ROSTER ===
  id: 'emp-02-chloe',
  shortId: 'emp-02',
  slug: 'emp-02-chloe',
  shortSlug: 'chloe',
  sfxKey: 'emp_02_chloe',
  voiceId: 'emp_02',
  voiceActor: 'jessica',
  index: 2,
  order: 2, // src/contracts/employee.js compatibility
  isSecret: false,
  secretTrigger: null,
  name: 'Chloe',
  fullName: 'Chloe Bennett',
  role: 'UX Designer',
  title: 'UX Designer',
  department: 'Design Systems',
  tenure: '4 mos',
  tenureMonths: 4,
  badgeNumber: '#4812',
  badgeLabel: 'DESIGN SYS',
  tier: 'early',
  expectedFlaw: 'greedy_punish',
  forcesPhase2: false,

  // === TOP-LEVEL CONTRACT MIRRORS (for src/contracts/employee.js normalizeEmployeeDefinition) ===
  maxHp: 300,
  maxStamina: 100,
  moveSpeed: 6.0,
  sprintSpeed: 8.6,
  flasks: 2,

  // === CORE COMBAT STATS (EXACT @6 soulslike-combat-spec.md TABLE!) ===
  stats: {
    maxHp: 300,                // Exact @6 Chloe table: 300 HP (3–5 clean Boss hits!)
    maxStamina: 100,
    staminaRegen: 34,          // @6 baseline: 34/s
    staminaRegenDelay: 0.55,   // @6 baseline: 0.55s
    exhaustedDuration: 1.35,   // @6 baseline: 1.35s panting lock
    poise: 34,                 // Nimble fencer — heavy boss slams stagger cleanly
    moveSpeed: 6.0,            // @6 baseline jog: 6.0 m/s
    sprintSpeed: 8.6,          // @6 baseline sprint: 8.5–8.6 m/s
    sprintStaminaPerSec: 18,   // @6 baseline: 18/s
    radius: 0.48,
    flasks: 2,                 // Exact @6 Chloe table: 2 Iced Oat Matcha flasks
    flaskHealFraction: 0.45,   // @6 baseline: +45% maxHp (= 135 HP)
    flaskHealAmount: 135,
    flaskDuration: 1.70,       // @6 baseline: 1.70s total
    flaskHealAt: 0.50,         // @6 baseline: 0.85s heal tick (cancelable < 0.85s!)
  },

  // === DEFENSE (Light Roll + Artboard Buckler + Ctrl+Z Deflect) ===
  defense: {
    rollClass: 'light',        // Exact @6/@8 Chloe table: Light Roll (0.40s i-frames + 0.20s vuln)
    rollType: 'light',
    rollSpeed: 12.0,
    rollDuration: 0.62,
    rollIFramesStart: 0.02,
    rollIFramesEnd: 0.42,      // 0.40s i-frames
    rollRecovery: 0.20,        // 0.20s vulnerable roll-catch tail
    rollStaminaCost: 22,       // @6 baseline: 22 stamina
    canBlock: true,
    blockDamageMult: 0.30,     // Frosted-glass tablet leaks moderate chip
    blockStaminaMult: 0.88,    // Heavy boss slams guard-break her fast!
    blockRangedChargesCapacitor: false,
    guardBreakDuration: 1.60,  // @51 v2: 1.60s kneeling stagger
    guardBreakDamageMult: 1.50,// @51 v2: 1.5x damage during guard break!
    canParry: true,            // Stylish "Ctrl+Z" Artboard deflect vs lazy light spam
    parryWindup: 0.11,
    parryActive: 0.18,
    parryRecovery: 0.44,       // Juicy amber whiff-punish window if baited by a delay!
    parryStaminaCost: 18,
    canBlink: false,
    blinkDistance: 0,
    blinkStaminaCost: 0,
    blinkCooldown: 0,
  },

  // === HUMAN-LIKE AI PSYCHOLOGY (ZERO INPUT READING — EXACT @6/@8/@51 TABLE!) ===
  ai: {
    skillTier: 2,
    reactionDelayMs: 280,      // Exact @6/@8 Chloe table: 280ms human visual latency!
    reactionJitterMs: 25,
    perceptionDelay: 0.28,     // v1 alias (seconds)
    reactionDelaySec: 0.28,    // src/contracts alias (seconds)
    timingErrorStd: 0.12,      // Shrinks via WorkLink learning on spammed moves
    naiveWindupGuess: 0.45,    // Expects standard swings -> delayed holds catch her!
    delayReadSkill: 0.22,
    delayVulnerability: 0.72,  // src/contracts alias
    dodgeAccuracy: 0.62,
    backRollBias: 0.35,        // More lateral/fencer-like than Devon's 0.65 back-rolling
    strafeDodgeSkill: 0.18,
    staminaReserve: 0.05,      // Exact @6/@8 Chloe table: burns down to 5% chasing greed!
    panicRollChance: 0.24,     // Low panic-roll (unlike Devon): her flaw is GREED!
    panicRollTendency: 0.24,
    greedFactor: 0.88,         // SIGNATURE FLAW: buffers 3–4 hit flurries on openings!
    greedTendency: 0.88,
    maxPunishHits: 4,          // Exact @8 table: 3–4 hits
    preferredRange: 3.4,       // Crisp rapier fencing range
    activeEdgeRange: 6.0,
    healThreshold: 0.45,       // Exact @8 table: neutral <45%
    healSafeDist: 9.0,
    healDiscipline: 0.28,      // Heals in neutral at range -> teaches ranged heal-snipes!
    fakeHealChance: 0.0,
    blockTendency: 0.22,
    parryTendency: 0.18,
    parrySkill: 0.20,
    grabBaitTendency: 0.0,
    oneTrickBias: 0.08,
    callLearnWeight: 0.25,     // Exact @6/@8 Chloe table: 0.25
    learningWeight: 0.25,
    learningRate: 0.25,
    feintSusceptibility: 0.72,
    oodSensitivity: 0.15,
    openingObserveSec: 0.4,
    phase2ShockSec: 1.25,
    phase2ShockDuration: 1.25,
    aggression: 0.72,
    flankBias: 0.58,
    antiPassiveRate: 1.20,
    bowAtStart: false,
    primaryFlaw: 'greedy_punisher',
  },

  // === MOVESET (exposed under both `attacks` and `moves` for dual-schema parity!) ===
  attacks: CHLOE_ATTACKS,
  moves: CHLOE_ATTACKS,

  // === RUN 2+ ESCALATIONS & ACTING CEO NEMESIS (STRICT ZERO HP BLOAT PER @4!) ===
  runOverrides: {
    2: {
      buildName: 'Design System v2 (Dark Mode Patch)',
      note: 'Run 2 All-Hands VOD Review: adds diagonal Component Snap-Flank, sharper visual reads, tighter WorkLink adaptation. ZERO HP bloat.',
      aiPatch: {
        reactionDelayMs: 235,
        perceptionDelay: 0.235,
        reactionDelaySec: 0.235,
        delayReadSkill: 0.36,
        greedFactor: 0.78,
        callLearnWeight: 0.42,
        learningWeight: 0.42,
        parryTendency: 0.20,
        aggression: 0.78,
      },
      statsPatch: {}, // Strictly ZERO maxHp inflation!
      extraAttacks: [RUN2_SNAP_FLANK_ATTACK],
      addAttacks: [RUN2_SNAP_FLANK_ATTACK],
      introLines: CHLOE_DIALOGUE.run2Intro,
    },
    5: {
      buildName: 'Responsive Breakpoint v2.4',
      note: 'Run 5 Board Session: adds Responsive Breakpoint Feint, disciplined matcha healing, sharper delay reads. ZERO HP bloat.',
      aiPatch: {
        reactionDelayMs: 205,
        perceptionDelay: 0.205,
        reactionDelaySec: 0.205,
        delayReadSkill: 0.48,
        greedFactor: 0.70,
        callLearnWeight: 0.56,
        learningWeight: 0.56,
        healDiscipline: 0.48,
        parryTendency: 0.24,
        strafeDodgeSkill: 0.30,
      },
      statsPatch: {
        flasks: 3, // Tactical resource upgrade only — ZERO maxHp inflation!
      },
      extraAttacks: [RUN2_SNAP_FLANK_ATTACK, RUN5_RESPONSIVE_FEINT_ATTACK],
      addAttacks: [RUN2_SNAP_FLANK_ATTACK, RUN5_RESPONSIVE_FEINT_ATTACK],
      introLines: CHLOE_DIALOGUE.run5Intro,
    },
    nemesis: {
      buildName: 'Acting CEO Chloe (Design-Led Takeover)',
      note: 'She won the executive chair last run. Sharper Ctrl+Z reads and relentless pressure — ZERO HP bloat.',
      aiPatch: {
        reactionDelayMs: 215,
        perceptionDelay: 0.215,
        reactionDelaySec: 0.215,
        aggression: 0.84,
        parryTendency: 0.24,
        callLearnWeight: 0.45,
        learningWeight: 0.45,
        antiPassiveRate: 1.35,
      },
      statsPatch: {},
    },
  },

  // Applied by roster/index.js if Chloe beat the player on the previous run!
  // Strictly tactical promotion (faster reads, +1 flask, Executive Brand-Audit Sweep) — ZERO HP bloat!
  actingCeoOverride: {
    title: 'Acting CEO (Design-Led Takeover)',
    buildName: 'Acting CEO Chloe',
    statsPatch: {
      flasks: 3,
      poise: 40,
    },
    aiPatch: {
      reactionDelayMs: 215,
      perceptionDelay: 0.215,
      reactionDelaySec: 0.215,
      aggression: 0.84,
      callLearnWeight: 0.45,
      learningWeight: 0.45,
      antiPassiveRate: 1.35,
    },
    visualPatch: {
      outfit: 'spare_leather_jacket_over_mockneck',
      aura: 'acting_ceo_gold',
      badgeLabel: 'ACTING CEO // UX',
    },
    extraAttacks: [RUN2_SNAP_FLANK_ATTACK, ACTING_CEO_REDLINE_SWEEP],
    addAttacks: [RUN2_SNAP_FLANK_ATTACK, ACTING_CEO_REDLINE_SWEEP],
    introLines: CHLOE_DIALOGUE.actingCeoIntro,
  },

  // === VISUAL DESCRIPTOR (1:1 WITH @65 notes/employee-appearance-bible.md & @76 tiles) ===
  visual: {
    archetype: 'ux_designer',
    outfitStyle: 'ux_turtleneck',
    height: 1.72,
    heightScale: 0.98,
    build: 'lean',
    primaryColor: '#d9ddd4',
    accentColor: '#00e5ff',
    hairColor: '#4a2820',
    palette: {
      primary: '#d9ddd4',     // Matte cream/sage cropped mock-neck sweater
      secondary: '#262930',   // Wide pleated charcoal studio trousers
      accent: '#00e5ff',      // Bezier Foil cyan (heats -> #ffaa22 amber -> #ff2a4b crimson!)
      lanyard: '#10b981',     // Verdant emerald DESIGN SYS lanyard over shoulder
      skin: '#e8bfa0',
      hair: '#4a2820',        // Dark-auburn high bun pinned with spare silver stylus
      glasses: '#6b4423',     // Round tortoiseshell glasses
    },
    outfit: 'cropped_mockneck_pleated_trousers',
    headgear: 'glasses',
    weaponModel: 'stylus_rapier',     // "Bezier Foil"
    weaponType: 'stylus_rapier',
    offhandModel: 'buckler',          // "Artboard Slate" frosted drawing tablet
    offhandType: 'buckler',
    flaskModel: 'oat_matcha_cup',     // Frosted Iced Oat Matcha cup w/ emerald straw
    props: ['spare_hair_stylus', 'artboard_slate_tablet', 'oat_matcha_cup'],
    customStates: [
      'attack_greed_amber',
      'attack_greed_crimson',
      'backhop_feint',
      'buckler_deflect_ctrlz',
      'phase2_pinch_zoom',
      'ux_redline_critique',
    ],
  },

  // === DIALOGUE & WORKLINK TEXT ===
  dialogue: CHLOE_DIALOGUE,

  // === OPTIONAL PURE-SIM SIGNATURE HOOKS (v2 canonical + v1 safe aliases, ZERO Three/DOM!) ===
  hooks: {
    onInit(state, ctx) {
      const cs = ensureChloeState(state, ctx);
      syncVisualFlags(state, cs);
    },

    onUpdate(state, worldView, dt, ctx) {
      const cs = ensureChloeState(state, ctx);
      const now = Number(worldView?.time ?? ctx?.time ?? 0);
      const boss = worldView?.boss;

      // Decay short timers cleanly
      if (cs.greedLockTimer > 0) cs.greedLockTimer = Math.max(0, cs.greedLockTimer - dt);
      if (cs.greedCooldown > 0) cs.greedCooldown = Math.max(0, cs.greedCooldown - dt);
      if (cs.redlineTimer > 0) cs.redlineTimer = Math.max(0, cs.redlineTimer - dt);
      if (cs.critiqueMomentumTimer > 0) cs.critiqueMomentumTimer = Math.max(0, cs.critiqueMomentumTimer - dt);
      if (cs.ctrlZFlashTimer > 0) cs.ctrlZFlashTimer = Math.max(0, cs.ctrlZFlashTimer - dt);
      if (cs.parryWhiffTimer > 0) cs.parryWhiffTimer = Math.max(0, cs.parryWhiffTimer - dt);
      if (cs.bucklerCrackedTimer > 0) cs.bucklerCrackedTimer = Math.max(0, cs.bucklerCrackedTimer - dt);
      if (cs.phase2PinchZoomTimer > 0) cs.phase2PinchZoomTimer = Math.max(0, cs.phase2PinchZoomTimer - dt);

      // Sync greedStage directly from active attack & comboCount so BOTH ai-brain native
      // combo chaining AND Chloe's buffered greed queue drive @65 visual-rig's greedLevel!
      if (state.state === 'attack' && state.activeAttack) {
        const aid = state.activeAttack.id;
        if (aid === 'send_to_prod_finisher' || (state.comboCount ?? 0) >= 3) {
          cs.greedStage = 3;
          cs.greedLockTimer = Math.max(cs.greedLockTimer, 0.35);
        } else if (aid === 'anchor_lunge' || (state.comboCount ?? 0) === 2) {
          cs.greedStage = Math.max(cs.greedStage, 2);
          cs.greedLockTimer = Math.max(cs.greedLockTimer, 0.25);
        } else if (aid === 'vector_poke' || aid === 'bezier_double') {
          cs.greedStage = Math.max(cs.greedStage, 1);
        }
      } else if (state.state !== 'attack' && cs.bufferedGreedHits === 0) {
        cs.greedStage = 0;
        cs.greedComboIndex = 0;
      }

      // Detect Guard-Break transition directly (ai-brain returns early on GUARD_BREAK before onTakeDamage!)
      if (state.state === 'guard_broken' && cs.prevState !== 'guard_broken') {
        cs.bucklerCrackedTimer = 2.4;
        cs.bufferedGreedHits = 0;
        cs.greedStage = 0;
        cs.pendingCtrlZRiposte = false;
        emitSafe(ctx, {
          type: 'employee_callout',
          employeeId: employeeDef.id,
          speaker: employeeDef.name,
          tag: 'chloe_guard_broken',
          text: pickLine(CHLOE_DIALOGUE.guardBrokenBark, 0),
          time: now,
        });
      }

      // Detect Exhausted transition for crisp UX overload bark
      if (state.state === 'exhausted' && cs.prevState !== 'exhausted') {
        cs.bufferedGreedHits = 0;
        cs.greedStage = 0;
        if (now - cs.lastBarkTime > 4.5) {
          cs.lastBarkTime = now;
          emitSafe(ctx, {
            type: 'employee_callout',
            employeeId: employeeDef.id,
            speaker: employeeDef.name,
            tag: 'chloe_exhausted',
            voiceSlot: 'exhausted',
            text: pickLine(CHLOE_DIALOGUE.exhaustedBark, Math.floor(now)),
            time: now,
          });
        }
      }

      cs.prevState = state.state || 'idle';

      // Track heal transitions to detect Matcha Heal Interrupts!
      const healingNow = Boolean(state.isHealing || state.state === 'heal');
      if (healingNow) {
        cs.wasHealing = true;
      } else if (cs.wasHealing && state.state !== 'staggered' && state.state !== 'grabbed') {
        cs.wasHealing = false;
      }

      // Live UX "Redline Audit" Whiff Detection (100% observational on visible boss recovery!)
      if (boss) {
        const activeAtk = boss.activeAttack;
        if (activeAtk && activeAtk.id && activeAtk.id !== cs.lastBossAttackId) {
          cs.lastBossAttackId = activeAtk.id;
          cs.lastBossAttackConnected = false;
        }
        const dist = getDistXZ(state, boss);
        if (
          boss.isRecovering &&
          cs.lastBossAttackId &&
          !cs.lastBossAttackConnected &&
          dist < 8.2 &&
          state.state !== 'dead' &&
          state.state !== 'staggered' &&
          state.state !== 'grabbed'
        ) {
          cs.lastBossAttackConnected = true;
          cs.redlineTimer = 1.15;
          cs.critiqueMomentumTimer = 2.1;
          const pxGap = Math.max(8, Math.round(dist * 16));
          cs.redlineLabel =
            nextRandom(cs, ctx) < 0.5
              ? `+${pxGap}px MISS`
              : pickLine(REDLINE_LABELS, Math.floor(now * 7));

          emitSafe(ctx, {
            type: 'employee:state',
            subtype: 'ux_redline_critique',
            employeeId: employeeDef.id,
            employeeName: employeeDef.name,
            x: state.x || 0,
            z: state.z || 0,
            detail: { label: cs.redlineLabel, bossAttackId: cs.lastBossAttackId },
          });

          if (now - cs.lastRedlineBarkTime > 6.5) {
            cs.lastRedlineBarkTime = now;
            emitSafe(ctx, {
              type: 'employee_callout',
              employeeId: employeeDef.id,
              speaker: employeeDef.name,
              tag: 'chloe_ux_redline',
              redlineLabel: cs.redlineLabel,
              text: pickLine(CHLOE_DIALOGUE.redlineBarks, Math.floor(now * 3)),
              time: now,
            });
          }
        }
      }

      syncVisualFlags(state, cs);
    },

    /**
     * Signature Human-Like Greed & Fencing Decision Hook:
     * 1) Ctrl+Z Riposte follow-up after a successful Artboard deflect (tempts her into greed!).
     * 2) Buffered R1 Greed Chain Continuation (commits hits 2 -> 3 -> 4 even into stamina bankruptcy!).
     * 3) Smell Blood on Boss Recovery -> queues 3–4 hit R1 flurry (higher odds after Redline Critique
     *    or when Boss HP drops below 65%!).
     * 4) Anti-Keep-Away Pressure: Auto-Layout Snap Lunge (4.8–9.5m) or Redline Comment Pin Dart
     *    (8.5–14.2m) so passive backing bosses CANNOT stall or whiff-punish cheese her!
     */
    evaluateCustomAction(state, worldView, ctx) {
      const cs = ensureChloeState(state, ctx);
      if (!worldView || !worldView.boss) return null;
      if (
        state.isExhausted ||
        state.isGuardBroken ||
        state.isGrabbed ||
        state.isHealing ||
        state.state === 'dead' ||
        state.state === 'exhausted' ||
        state.state === 'guard_broken' ||
        state.state === 'staggered' ||
        state.state === 'phase2_shock'
      ) {
        cs.bufferedGreedHits = 0;
        cs.greedStage = 0;
        cs.pendingCtrlZRiposte = false;
        return null;
      }

      const boss = worldView.boss;
      const dist = getDistXZ(state, boss);
      const now = Number(worldView.time ?? ctx?.time ?? 0);
      const stam = Number(state.stamina ?? 100);
      const hpRatio = (state.hp ?? 300) / Math.max(1, state.maxHp ?? 300);
      const healThresh = state.ai?.healThreshold ?? employeeDef.ai.healThreshold;

      // 0) If hurt below healThreshold with Iced Oat Matcha flasks left (and not locked mid-greed),
      //    yield cleanly to ai-brain's heal-retreat tree so Chloe ACTUALLY retreats & sips her Matcha!
      if (
        (state.flasks ?? 0) > 0 &&
        hpRatio <= healThresh &&
        cs.bufferedGreedHits === 0 &&
        cs.greedStage < 2 &&
        !cs.pendingCtrlZRiposte
      ) {
        return null;
      }

      // 1) Smug Ctrl+Z Revert Riposte immediately after deflecting a lazy Boss light poke!
      if (cs.pendingCtrlZRiposte && state.state !== 'attack' && dist <= 4.6 && stam >= 16) {
        cs.pendingCtrlZRiposte = false;
        // Smugness triggers greed — queues follow-up Anchor Skewer + Ship-to-Prod!
        cs.bufferedGreedHits = stam >= 44 ? 2 : 1;
        cs.greedComboIndex = 2;
        cs.greedStage = 2;
        cs.greedLockTimer = 0.40;
        syncVisualFlags(state, cs);
        return {
          type: 'attack',
          action: 'attack',
          attackId: 'ctrlz_revert_thrust',
          reason: 'chloe_ctrlz_riposte',
        };
      }

      // 2) Continue an active input-buffered Greed Chain (real soulslike R1 mashing!)
      if (cs.bufferedGreedHits > 0 && state.state !== 'attack') {
        const nextIdx = Math.min(cs.greedComboIndex, CHLOE_GREED_CHAIN.length - 1);
        const attackId = CHLOE_GREED_CHAIN[nextIdx];
        const nextCost = nextIdx >= 3 ? 24 : nextIdx === 2 ? 18 : 15;
        // Require enough stamina to actually throw the strike (keeps exhaustion authentic AFTER over-commit, not frame-0 cancel!)
        if (dist <= 4.5 && stam >= nextCost) {
          cs.bufferedGreedHits = Math.max(0, cs.bufferedGreedHits - 1);
          cs.greedComboIndex = Math.min(nextIdx + 1, CHLOE_GREED_CHAIN.length - 1);
          cs.greedStage = nextIdx >= 3 ? 3 : nextIdx === 2 ? 2 : 1;
          cs.greedLockTimer = cs.greedStage >= 2 ? 0.44 : 0.22;

          if (cs.greedStage >= 2 && now - cs.lastGreedBarkTime > 5.0) {
            cs.lastGreedBarkTime = now;
            emitSafe(ctx, {
              type: 'employee_callout',
              employeeId: employeeDef.id,
              speaker: employeeDef.name,
              tag: 'chloe_greed_commit',
              greedStage: cs.greedStage,
              text: pickLine(CHLOE_DIALOGUE.greedBarks, cs.greedComboIndex + Math.floor(now)),
              time: now,
            });
          }

          syncVisualFlags(state, cs);
          return {
            type: 'attack',
            action: 'attack',
            attackId,
            reason: 'chloe_greed_buffer',
            greedStage: cs.greedStage,
          };
        } else {
          cs.bufferedGreedHits = 0;
          cs.greedStage = 0;
        }
      }

      // 3) Smell Blood on Boss Recovery -> Queue Greedy 3–4 Hit R1 Flurry!
      if (
        boss.isRecovering &&
        dist <= 4.3 &&
        stam >= 30 &&
        cs.greedCooldown <= 0 &&
        state.state !== 'attack'
      ) {
        const bossHpRatio = boss.maxHp > 0 ? boss.hp / boss.maxHp : 1;
        let greedChance = state.ai?.greedFactor ?? employeeDef.ai.greedFactor;
        if (cs.critiqueMomentumTimer > 0) greedChance += 0.10;
        if (bossHpRatio < 0.65) greedChance += 0.06;
        if (bossHpRatio < 0.25) greedChance += 0.08; // Classic soulslike low-HP greed relapse!
        if (cs.sawPhase2) greedChance -= 0.16;
        greedChance -= Math.min(0.24, cs.learnedGreedCaution * 0.10);

        if (nextRandom(cs, ctx) < Math.max(0.35, Math.min(0.95, greedChance))) {
          // Queue 2 or 3 extra thrusts after vector_poke (3–4 hits total!)
          const wantsFullFour = stam >= 62 && (bossHpRatio < 0.65 || nextRandom(cs, ctx) < 0.65);
          cs.bufferedGreedHits = wantsFullFour ? 3 : 2;
          cs.greedComboIndex = 1;
          cs.greedStage = 1;
          cs.greedLockTimer = 0.28;
          cs.greedCooldown = 2.5;
          syncVisualFlags(state, cs);
          return {
            type: 'attack',
            action: 'attack',
            attackId: 'vector_poke',
            reason: 'chloe_greed_opener',
            greedStage: 1,
          };
        }
      }

      // 4) Anti-Keep-Away Pressure (defeats passive backing/whiff-punish bots!)
      const passiveSec = Number(boss.passiveTimer || 0);
      const bossWindingUp = Boolean(boss.activeAttack && boss.activeAttack.elapsed < (boss.activeAttack.windup ?? 0.5));
      if (!bossWindingUp && state.state !== 'attack') {
        // Long-range Redline Comment Pin poke if Boss camps across the penthouse
        if (dist >= 8.2 && dist <= 14.2 && passiveSec >= 1.5 && stam >= 24 && now - cs.lastPinDartTime >= 3.2) {
          cs.lastPinDartTime = now;
          return {
            type: 'attack',
            action: 'attack',
            attackId: 'bezier_pin_dart',
            reason: 'chloe_anti_keepaway_pin',
          };
        }

        // Mid-range Auto-Layout Snap Lunge (or Run 2+ Component Snap-Flank!)
        if (dist >= 4.6 && dist <= 9.5 && stam >= 34 && (passiveSec >= 1.2 || cs.critiqueMomentumTimer > 0.35 || boss.isRecovering)) {
          const useRun2Flank = cs.runCount >= 2 && dist <= 7.4 && nextRandom(cs, ctx) < 0.58;
          const useActingCeoSweep = cs.isActingCeo && dist <= 4.9 && nextRandom(cs, ctx) < 0.45;
          // If she's gap-closing into a Boss recovery or whiff critique, seed her greed follow-ups!
          if (boss.isRecovering || cs.critiqueMomentumTimer > 0.35) {
            cs.bufferedGreedHits = stam >= 58 ? 3 : 2;
            cs.greedComboIndex = 1;
            cs.greedStage = 1;
            cs.greedLockTimer = 0.28;
            syncVisualFlags(state, cs);
          }
          return {
            type: 'attack',
            action: 'attack',
            attackId: useActingCeoSweep
              ? 'executive_redline_sweep'
              : useRun2Flank
                ? 'component_snap_flank'
                : 'auto_layout_lunge',
            reason: 'chloe_anti_keepaway_lunge',
          };
        }

        // Agile Artboard Backhop Flick after eating close pressure when stamina is moderate
        if (dist <= 2.4 && stam >= 24 && stam <= 42 && cs.greedStage === 0 && nextRandom(cs, ctx) < 0.22) {
          return {
            type: 'attack',
            action: 'attack',
            attackId: cs.runCount >= 5 && nextRandom(cs, ctx) < 0.5 ? 'responsive_feint_cut' : 'artboard_backhop_cut',
            reason: 'chloe_fencing_spacing_reset',
          };
        }
      }

      return null;
    },

    // v2 canonical cue hook (@51 ai-brain.js)
    onBossCue(state, cue, worklink, ctx) {
      return handleBossCue(state, cue, worklink, ctx);
    },

    // v2 canonical active-attack hook (@51 ai-brain.js line 1356)
    onAttackActive(state, atk, worldView, ctx) {
      const cs = ensureChloeState(state, ctx);
      const now = Number(worldView?.time ?? ctx?.time ?? 0);
      if (atk?.id === 'anchor_lunge' || atk?.id === 'send_to_prod_finisher') {
        cs.greedStage = atk.id === 'send_to_prod_finisher' ? 3 : 2;
        if (now - cs.lastGreedBarkTime > 4.5) {
          cs.lastGreedBarkTime = now;
          emitSafe(ctx, {
            type: 'employee_callout',
            employeeId: employeeDef.id,
            speaker: employeeDef.name,
            tag: 'chloe_greed_commit',
            voiceSlot: 'combat_1',
            greedStage: cs.greedStage,
            text: pickLine(CHLOE_DIALOGUE.greedBarks, cs.greedStage - 2 + Math.floor(now)),
            time: now,
          });
        }
      }
      syncVisualFlags(state, cs);
    },

    // v2 canonical parry outcome hook (@51 ai-brain.js)
    onParryResult(state, success, bossAttack, ctx) {
      const cs = ensureChloeState(state, ctx);
      const now = Number(ctx?.time ?? state.time ?? 0);
      if (success) {
        cs.ctrlZFlashTimer = 0.65;
        cs.pendingCtrlZRiposte = true;
        cs.critiqueMomentumTimer = 2.0;
        if (now - cs.lastBarkTime > 3.5) {
          cs.lastBarkTime = now;
          emitSafe(ctx, {
            type: 'employee_callout',
            employeeId: employeeDef.id,
            speaker: employeeDef.name,
            tag: 'chloe_ctrlz_success',
            sfxCue: 'emp_parry',
            text: pickLine(CHLOE_DIALOGUE.ctrlZBarks, Math.floor(now)),
            time: now,
          });
        }
      } else {
        cs.parryWhiffTimer = 0.55;
        cs.pendingCtrlZRiposte = false;
        if (now - cs.lastBarkTime > 4.0) {
          cs.lastBarkTime = now;
          emitSafe(ctx, {
            type: 'employee_callout',
            employeeId: employeeDef.id,
            speaker: employeeDef.name,
            tag: 'chloe_ctrlz_whiff',
            text: pickLine(CHLOE_DIALOGUE.parryWhiffBarks, 0),
            time: now,
          });
        }
      }
      syncVisualFlags(state, cs);
    },

    // v2 canonical damage hooks (single-binding — zero double-firing inside ai-brain.js!)
    onTakeDamage(state, hitInfo, ctx) {
      handleTakeDamage(state, hitInfo, ctx);
    },
    onDealDamage(state, hitInfo, ctx) {
      handleDealDamage(state, hitInfo, ctx);
    },

    onPhase2Shift(state, worldView, ctx) {
      const cs = ensureChloeState(state, ctx);
      const now = Number(worldView?.time ?? ctx?.time ?? 0);
      cs.sawPhase2 = true;
      cs.phase2PinchZoomTimer = 1.55;
      cs.bufferedGreedHits = 0;
      cs.greedStage = 0;
      cs.pendingCtrlZRiposte = false;
      emitSafe(ctx, {
        type: 'employee_callout',
        employeeId: employeeDef.id,
        speaker: employeeDef.name,
        tag: 'chloe_phase2_shock',
        text: pickLine(CHLOE_DIALOGUE.phase2Shock, 0),
        time: now,
      });
      syncVisualFlags(state, cs);
    },
  },
};

export default employeeDef;
