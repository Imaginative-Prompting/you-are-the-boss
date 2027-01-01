/**
 * Employee #01 — Devon Park, Summer Intern (Tenure: 2 weeks)
 * Owner: Session 52 (@employees)
 *
 * Pure headless Native ES Module (ZERO Three.js / DOM / window imports).
 * Synced to:
 *   - notes/soulslike-combat-spec.md (@6 1-Page Combat Bible: 280 HP, 310ms react,
 *     Med roll, 0% stam reserve, 1 cold-brew flask 1.70s / +45% @ 0.85s, 0.10 learn)
 *   - notes/employee-ai-architecture.md v2 (@51) & src/contracts/employee.js (@11)
 *   - notes/balance-replayability-charter.md (@4: ZERO HP bloat in runOverrides!)
 *   - notes/employee-appearance-bible.md (@65) & notes/ceo-parody-bible.md (@6/@9)
 *
 * Vertical Slice Priority #1 & Onboarding Duel:
 *   Teaches the player — purely through gameplay, with zero tutorial walls —
 *   that employees dodge single predictable swings, panic-roll backward into
 *   crystal-clear Stamina Exhaustion against delayed/combo pressure, and sprint
 *   back to slurp their Iced Oat Cold Brew in neutral (teaching Heal-Punishing!).
 *
 * Unexpected Signature Twists:
 *   1. Escalating Panic-Roll Chain (tight roll -> wild tumble -> desperate dive +
 *      flying onboarding sticky notes -> hands-on-knees stamina bankruptcy).
 *   2. Retractable Reel Zip-Flank ('lanyard_zip_snag') — DIY grapple-arc flank;
 *      emptying stamina mid-whip jams & tangles his lanyard for a comedic fumble!
 *   3. Empty-Cup "Unpaid Overtime" Desperation — once his 1 Iced Oat Cold Brew
 *      flask is consumed OR spilled by a Heal-Intercept below 50% HP, he rattles
 *      the empty plastic cup and switches to frantic close-range rushdown!
 *   4. Phase-2 Shock ("Recording For The Intern Chat!") — if Boss triggers P2
 *      against Devon (Practice P2 or sandbagging), Devon drops his badge & pulls
 *      out his phone to film Mercer's six liquid-cooled wings!
 *   5. Run 2 / Run 5 / Run 10 & Acting-CEO Nemesis tactical evolutions (ZERO HP
 *      inflation — new Inner moves, tighter reads, & hilarious corporate grit!).
 */

// Deterministic tiny PRNG fallback if a caller invokes hooks without ctx.rng
function nextRand(state, ctx) {
  if (ctx && typeof ctx.rng === 'function') return ctx.rng();
  if (ctx && ctx.rng && typeof ctx.rng.next === 'function') return ctx.rng.next();
  const s = ((state._fallbackSeed ?? 0x52d3f01) * 1664525 + 1013904223) >>> 0;
  state._fallbackSeed = s;
  return s / 4294967296;
}

function pickLine(list, state, ctx) {
  if (!Array.isArray(list) || list.length === 0) return '';
  const idx = Math.floor(nextRand(state, ctx) * list.length) % list.length;
  return list[idx];
}

function pushEvent(ctx, event) {
  if (!ctx || !event) return;
  if (typeof ctx.emit === 'function') {
    const { type, ...payload } = event;
    if (type) ctx.emit(type, payload);
  } else if (Array.isArray(ctx.events)) {
    ctx.events.push(event);
  }
}

function ensureDevonState(state) {
  const bag = state.custom || state.customState || (state.custom = {});
  state.custom = bag;
  state.customState = bag;
  if (bag.initialized) return bag;
  bag.initialized = true;
  bag.panicRollChain = 0;
  bag.lastRollTime = -99;
  bag.lastCalloutTime = -99;
  bag.lastTangleTime = -99;
  bag.lastObservedAttackId = null;
  bag.lastObservedCueTime = -99;
  bag.pendingExtraPanicRoll = false;
  bag.panicRollBufferUntil = -99;
  bag.lanyardTangleTimer = 0;
  bag.overtimeTriggered = false;
  bag.phoneRecordTimer = 0;
  bag.prevState = state.state || 'idle';
  bag.prevAttackId = null;
  bag.healInterruptsSuffered = 0;
  bag.timesExhausted = 0;
  bag.timesTangled = 0;
  bag.usedGuideJump = false;
  bag.usedCeoOpener = false;
  bag.runNumber = 1;
  bag.isActingCeo = false;
  bag.seenBossMoves = Object.create(null);
  bag.intimidationTimer = 0;
  bag.lastIntimidationFlinch = -99;
  bag.lastBossX = null;
  bag.lastBossZ = null;
  bag.swagSpillCount = 0;
  bag.firstRollCatchEchoed = false;
  bag.firstExhaustPunishEchoed = false;
  return bag;
}

function ensureVisualFlags(state) {
  if (!state.visualFlags) state.visualFlags = {};
  return state.visualFlags;
}

function distXZ(a, b) {
  const dx = (a.x || 0) - (b.x || 0);
  const dz = (a.z || 0) - (b.z || 0);
  return Math.hypot(dx, dz);
}

function emitStateEvent(state, ctx, now, subtype, detail = {}) {
  pushEvent(ctx, {
    type: 'employee:state',
    subtype,
    employeeId: 'emp-01-devon',
    employeeName: 'Devon',
    x: Number(state.x ?? 0),
    z: Number(state.z ?? 0),
    time: now,
    detail,
  });
}

function emitCallout(state, ctx, now, text, category = 'bark', minGap = 2.6, extra = null) {
  const d = ensureDevonState(state);
  if (!text || now - d.lastCalloutTime < minGap) return false;
  d.lastCalloutTime = now;
  pushEvent(ctx, {
    type: 'employee_callout',
    employeeId: 'emp-01-devon',
    speaker: 'Devon',
    category,
    text,
    time: now,
    ...(extra || {}),
  });
  return true;
}

// === DEVON'S BASE HERO MOVESET (5 DISTINCT LANYARD-WHIP MOVES) ===
// Calibrated to notes/soulslike-combat-spec.md (Light 24-32 / 8 poise / 0.26s,
// Heavy 60-78 / 26 poise / 0.55s). Includes dual contract fields (windup + windupSec).
export const DEVON_ATTACKS = [
  {
    id: 'lanyard_snap',
    name: 'Badge Flick',
    kind: 'light',
    minRange: 0.0,
    maxRange: 4.2,
    range: 4.2,
    windup: 0.26,
    windupSec: 0.26,
    active: 0.13,
    activeSec: 0.13,
    recovery: 0.34,
    recoverySec: 0.34,
    damage: 24,
    poiseDamage: 8,
    staminaCost: 14,
    lungeSpeed: 3.2,
    hitArc: 1.35,
    hitRange: 4.3,
    cooldown: 0.55,
    cooldownSec: 0.55,
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    isCombo: true,
    maxChain: 2,
    chainTo: ['lanyard_double'],
    animState: 'attack_light',
    animId: 'attack_light',
    projectile: null,
    deployable: null,
    tags: ['whip', 'mid_poke', 'interruptible'],
  },
  {
    id: 'lanyard_double',
    name: 'Return-Offer Flurry',
    kind: 'light',
    minRange: 0.0,
    maxRange: 4.4,
    range: 4.4,
    windup: 0.24,
    windupSec: 0.24,
    active: 0.16,
    activeSec: 0.16,
    recovery: 0.42,
    recoverySec: 0.42,
    damage: 30,
    poiseDamage: 10,
    staminaCost: 16,
    lungeSpeed: 4.2,
    hitArc: 1.55,
    hitRange: 4.5,
    cooldown: 1.10,
    cooldownSec: 1.10,
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    isCombo: true,
    maxChain: 2,
    chainTo: [],
    animState: 'attack_light_chain',
    animId: 'attack_light_chain',
    projectile: null,
    deployable: null,
    tags: ['whip', 'combo_followup', 'post_panic_retreat'],
  },
  {
    id: 'lanyard_zip_snag',
    name: 'Retractable Reel Zip-Flank',
    kind: 'lunge',
    minRange: 3.6,
    maxRange: 7.4,
    range: 7.4,
    windup: 0.42,
    windupSec: 0.42,
    active: 0.22,
    activeSec: 0.22,
    recovery: 0.50,
    recoverySec: 0.50,
    damage: 44,
    poiseDamage: 18,
    staminaCost: 24,
    lungeSpeed: 11.2,
    flankAngle: 0.42,
    hitArc: 1.45,
    hitRange: 3.6,
    cooldown: 3.6,
    cooldownSec: 3.6,
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    chainTo: [],
    animState: 'lanyard_zip_snag',
    animId: 'lanyard_zip_snag',
    projectile: null,
    deployable: null,
    tags: ['signature', 'gap_closer', 'flank', 'can_tangle'],
  },
  {
    id: 'badge_sling',
    name: 'Temp-Badge Boomerang Sling',
    kind: 'ranged',
    minRange: 5.8,
    maxRange: 15.2,
    range: 15.2,
    windup: 0.44,
    windupSec: 0.44,
    active: 0.14,
    activeSec: 0.14,
    recovery: 0.44,
    recoverySec: 0.44,
    damage: 30,
    poiseDamage: 10,
    staminaCost: 18,
    lungeSpeed: 0.6,
    hitArc: 0.85,
    hitRange: 15.0,
    cooldown: 2.4,
    cooldownSec: 2.4,
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    chainTo: [],
    animState: 'attack_ranged',
    animId: 'attack_ranged',
    projectile: {
      kind: 'lanyard_badge_boomerang',
      speed: 15.2,
      radius: 0.44,
      lifetime: 1.15,
      damage: 28,
      poiseDamage: 10,
      color: '#00f088',
      homing: 0.12,
      boomerang: true,
    },
    deployable: null,
    tags: ['anti_passive', 'ranged', 'keep_away_counter'],
  },
  {
    id: 'caffeine_overhead',
    name: 'Overtime Carabiner Crack',
    kind: 'heavy',
    minRange: 1.2,
    maxRange: 5.0,
    range: 5.0,
    windup: 0.55,
    windupSec: 0.55,
    active: 0.18,
    activeSec: 0.18,
    recovery: 0.62,
    recoverySec: 0.62,
    damage: 62,
    poiseDamage: 26,
    staminaCost: 26,
    lungeSpeed: 4.8,
    hitArc: 1.25,
    hitRange: 5.1,
    cooldown: 4.4,
    cooldownSec: 4.4,
    hyperArmor: false,
    clearsHazards: false,
    tethersBoss: false,
    chainTo: [],
    animState: 'attack_heavy',
    animId: 'attack_heavy',
    projectile: null,
    deployable: null,
    tags: ['heavy', 'punish', 'can_tangle'],
  },
];

// === EXTRA TACTICAL ATTACKS UNLOCKED ON RUN 2+ / RUN 10+ / ACTING-CEO (ZERO HP BLOAT!) ===
const GUIDE_JUMP_SLAM_ATTACK = {
  id: 'guide_jump_slam',
  name: 'Boss-Guide Jump Whip Plunge',
  kind: 'lunge',
  minRange: 3.2,
  maxRange: 7.8,
  range: 7.8,
  windup: 0.54,
  windupSec: 0.54,
  active: 0.20,
  activeSec: 0.20,
  recovery: 0.64,
  recoverySec: 0.64,
  damage: 68,
  poiseDamage: 28,
  staminaCost: 28,
  lungeSpeed: 10.6,
  hitArc: 1.55,
  hitRange: 4.2,
  cooldown: 5.0,
  cooldownSec: 5.0,
  hyperArmor: false,
  clearsHazards: false,
  tethersBoss: false,
  chainTo: [],
  animState: 'guide_jump_slam',
  animId: 'guide_jump_slam',
  projectile: null,
  deployable: null,
  tags: ['run2_alt', 'telegraphed_plunge', 'can_tangle'],
};

const CAFFEINE_FEINT_WHIP_ATTACK = {
  id: 'caffeine_feint_whip',
  name: 'Return-Offer Whip-Step',
  kind: 'light',
  minRange: 1.0,
  maxRange: 4.6,
  range: 4.6,
  windup: 0.25,
  windupSec: 0.25,
  active: 0.14,
  activeSec: 0.14,
  recovery: 0.30,
  recoverySec: 0.30,
  damage: 32,
  poiseDamage: 12,
  staminaCost: 16,
  lungeSpeed: 6.0,
  flankAngle: -0.35,
  hitArc: 1.4,
  hitRange: 4.6,
  cooldown: 2.2,
  cooldownSec: 2.2,
  hyperArmor: false,
  clearsHazards: false,
  tethersBoss: false,
  chainTo: ['lanyard_zip_snag'],
  animState: 'attack_light_chain',
  animId: 'attack_light_chain',
  projectile: null,
  deployable: null,
  tags: ['run10_alt', 'flank_chain'],
};

const EXECUTIVE_BADGE_DECREE_ATTACK = {
  id: 'executive_badge_decree',
  name: 'Acting-CEO Keynote Whip Sweep',
  kind: 'special',
  minRange: 1.5,
  maxRange: 5.6,
  range: 5.6,
  windup: 0.48,
  windupSec: 0.48,
  active: 0.22,
  activeSec: 0.22,
  recovery: 0.52,
  recoverySec: 0.52,
  damage: 64,
  poiseDamage: 24,
  staminaCost: 26,
  lungeSpeed: 5.6,
  hitArc: 2.35,
  hitRange: 5.6,
  cooldown: 4.2,
  cooldownSec: 4.2,
  hyperArmor: false,
  clearsHazards: false,
  tethersBoss: false,
  chainTo: ['lanyard_double'],
  animState: 'attack_special',
  animId: 'attack_special',
  projectile: null,
  deployable: null,
  tags: ['acting_ceo', 'wide_sweep'],
};

// === BESPOKE REACTIONS TO SPECIFIC ICONIC BOSS ATTACKS (SAFE SATIRE!) ===
// Fires once per move per fight (after honest 310ms visual perception) so every button
// the player tries in Fight #1 gets an instant, tailored, hilarious reaction!
export const DEVON_BOSS_MOVE_REACTIONS = Object.freeze({
  oven: 'WAIT—IS THAT A LITERAL KITCHEN OVEN?! WHY IS IT GLOWING GREEN?!',
  chair_cleave: 'HOLD ON WHY ARE YOU STILL SPINNING?! STOP HOLDING THE RELEASE!!',
  wafer: 'IS THAT A 300-MILLIMETER WAFER?! THAT COSTS MORE THAN MY TUITION!!',
  hockey: 'WAIT THERE ARE NOT EVEN NUMBERS ON THE Y-AXIS!!',
  buy_more: 'THAT MATH STILL DOES NOT MAKE SENSE—WHOA WHOA WHOA!!',
  pink_slip: 'NO NO NO I DO NOT WANT A ONE-ON-ONE!!',
  caster_drift: 'WHY DO YOUR CHAIR CASTERS HAVE SPARKS?! IS THIS OSHA COMPLIANT?!',
  coolant: 'WAIT—IS THAT DIRECT-TO-CHIP LIQUID COOLANT ON THE MARBLE?!',
  flat_org: 'SIXTY DIRECT REPORTS AND YOU ARE SWINGING A CURVED MONITOR AT ME?!',
  laser: 'IS THAT A CLASS-FOUR KEYNOTE POINTER?! MY RETINAS!!',
  rack_drop: 'NOT THE VGX-7200 RACKS!! I JUST FINISHED RACKING THOSE!!',
  table_quake: 'OH NO THE WHOLE FLOOR GRID IS LIGHTING UP—',
  frame_gen: 'WAIT—THREE OF THOSE SLASHES ARE HALLUCINATED PHANTOM FRAMES!!',
  prism_cataclysm: 'RAY-TRACED CAUSTICS?! MY LAPTOP WOULD MELT RENDERING THIS!!',
  supernova: 'OKAY THAT IS DEFINITELY PULLING ONE HUNDRED THIRTY-FIVE KILOWATTS!!',
});

function matchBossAttackReaction(attackId) {
  const k = String(attackId || '').toLowerCase();
  if (!k) return null;
  if (k.includes('oven')) return ['oven', DEVON_BOSS_MOVE_REACTIONS.oven];
  if (k.includes('chair') || k.includes('cleave')) return ['chair_cleave', DEVON_BOSS_MOVE_REACTIONS.chair_cleave];
  if (k.includes('wafer')) return ['wafer', DEVON_BOSS_MOVE_REACTIONS.wafer];
  if (k.includes('hockey')) return ['hockey', DEVON_BOSS_MOVE_REACTIONS.hockey];
  if (k.includes('buy') || k.includes('barrage') || k.includes('missile')) return ['buy_more', DEVON_BOSS_MOVE_REACTIONS.buy_more];
  if (k.includes('pink') || k.includes('grab') || k.includes('reorg')) return ['pink_slip', DEVON_BOSS_MOVE_REACTIONS.pink_slip];
  if (k.includes('caster') || k.includes('drift')) return ['caster_drift', DEVON_BOSS_MOVE_REACTIONS.caster_drift];
  if (k.includes('coolant')) return ['coolant', DEVON_BOSS_MOVE_REACTIONS.coolant];
  if (k.includes('flat') || k.includes('swivel')) return ['flat_org', DEVON_BOSS_MOVE_REACTIONS.flat_org];
  if (k.includes('laser')) return ['laser', DEVON_BOSS_MOVE_REACTIONS.laser];
  if (k.includes('rack') || k.includes('monolith')) return ['rack_drop', DEVON_BOSS_MOVE_REACTIONS.rack_drop];
  if (k.includes('quake') || k.includes('thermal_floor')) return ['table_quake', DEVON_BOSS_MOVE_REACTIONS.table_quake];
  if (k.includes('frame')) return ['frame_gen', DEVON_BOSS_MOVE_REACTIONS.frame_gen];
  if (k.includes('prism')) return ['prism_cataclysm', DEVON_BOSS_MOVE_REACTIONS.prism_cataclysm];
  if (k.includes('supernova')) return ['supernova', DEVON_BOSS_MOVE_REACTIONS.supernova];
  return null;
}

// === DIALOGUE & WORKLINK CHAT LINES (SAFE CORPORATE SATIRE ONLY) ===
export const DEVON_DIALOGUE = {
  elevatorIntro: [
    'Wait—my badge still works on the penthouse elevator? Does this count toward my return offer?!',
    'Hi Mr. Mercer! I sent my T5T at 3 AM—please tell me this is just a surprise onboarding exercise!',
    'Hold on, I literally just figured out where the Floor 4 cold-brew tap is!',
  ],
  run2Intro: [
    'Okay, I watched a four-minute boss guide on the elevator ride up! Jump attacks break poise, right?!',
  ],
  run5Intro: [
    'Double-shot oat cold brew. Fresh lanyard. I am NOT panic-rolling on the first glow this time!',
  ],
  run10Intro: [
    'Thrift-store leather vest, memorized frame data—honestly I feel practically full-time now!',
  ],
  actingCeoIntro: [
    'First of all—do you like YOUR jacket? Look, the sleeves are huge, but I am the Acting CEO now!',
  ],
  callReaction: [
    'Bro he literally muted the whole org before the second slide.',
    'Wait—did the stock just go up four percent when he started talking?',
    'Is anyone screenshotting this for the intern group chat?!',
  ],
  worklinkLearnLines: {
    spam: [
      'Uh—guys, he keeps doing {attackName}! I think you roll sideways? Maybe?!',
      'He did {attackName} again! I wrote it down in my onboarding notes!',
    ],
    delay: [
      'WAIT—{attackName} has a pause! Why is he holding the chair spin?!',
      'Do NOT press dodge on the first flash for {attackName}—learn from my mistakes!',
    ],
    grab: [
      'He is lunging for a Pink-Slip Grab—run away, run away!!',
    ],
    healPunish: [
      'He sniped my cold brew from across the room! Hide behind the desk first!',
    ],
    feinted: [
      'WAIT—HE RELEASED EARLY?! THAT WAS NOT IN THE RECORDING!!',
      'Hold on, he changed the timing! Is that even allowed under HR policy?!',
    ],
    ood: [
      'WAIT WHAT MOVE WAS THAT?! NOBODY TOLD ME ABOUT THAT ONE!!',
    ],
  },
  panicRollBarks: [
    'WHOA WHOA TOO SOON—',
    'WHY IS THE CHAIR STILL WINDING UP?!',
    'STOP ROLLING STOP ROLLING—I HIT THE BUTTON TWICE!!',
  ],
  tangleBarks: [
    'WAIT MY BADGE REEL SNAGGED ON MY HOODIE!!',
    'HOLD ON, BREAKAWAY LANYARD DID NOT BREAK AWAY!!',
  ],
  overtimeBarks: [
    'No... out of oat cold brew... UNPAID OVERTIME MODE!!',
  ],
  guideJumpBarks: [
    'THE GUIDE SAID JUMP ATTACKS BREAK POISE!!',
  ],
  phase2Shock: [
    'WAIT—YOU HAVE SIX COOLING FANS?! THAT WAS NOT IN THE ONBOARDING DOCS!!',
    'HOLD STILL I NEED A PHOTO OF THE COPPER BUSBARS FOR THE INTERN CHAT!!',
  ],
  exhaustedBark: [
    'I skipped cardio for whiteboard drills... give me one second...',
    'Need... oat cold brew... legs stopped working...',
  ],
  healBark: [
    'Excuse me—quick cold-brew break!',
    'Do NOT look at me, just sipping my oat milk!',
  ],
  defeated: [
    'Can I still... put Verdant Silicon on my resume...',
    'Wait—my badge just turned red... do I have to give back the backpack?!',
  ],
  chairTakeover: [
    'Uh, hi everyone... so I guess I am the CEO now? First order of business: interns are getting paid, no more 3 AM T5Ts, and we are fixing the Floor 4 cold-brew tap.',
    'Testing, testing—is this mic live? Cool. Effective immediately, everyone keeps their badge, the jacket vault is now a coat rack, and snacks are back.',
  ],
  // src/contracts/employee.js canonical string aliases
  entrance: 'Wait—my badge still works on the penthouse elevator? Does this count toward my return offer?!',
  combatBarks: [
    'WHOA WHOA TOO SOON—',
    'I sent my T5T at 3 AM!!',
    'Wait—that actually hit?! Sorry! Not sorry!!',
  ],
  phase2Reaction: 'WAIT—YOU HAVE SIX COOLING FANS?! THAT WAS NOT IN THE ONBOARDING DOCS!!',
  healLine: 'Excuse me—quick cold-brew break!',
  defeatBossLine:
    'Uh, hi everyone... so I guess I am the CEO now? First order of business: interns are getting paid, no more 3 AM T5Ts, and we are fixing the Floor 4 cold-brew tap.',
  eliminatedLine: 'Can I still... put Verdant Silicon on my resume...',
  learningCallout: 'WAIT—he holds the chair windup! Do NOT press dodge on the first flash!',
  voiceActor: 'will',
};

// === CORE EMPLOYEE DEFINITION (100% ALIGNED WITH @51 v2 + @6 SPEC + @11 CONTRACT) ===
export const employeeDef = {
  // === IDENTITY ===
  id: 'emp-01-devon',
  shortId: 'emp-01',
  slug: 'emp-01-devon',
  shortSlug: 'devon',
  voiceId: 'emp_01',
  voiceActor: 'will',
  index: 1,
  order: 1,
  isSecret: false,
  secretTrigger: null,
  name: 'Devon',
  fullName: 'Devon Park',
  role: 'Summer Intern',
  title: 'Summer Intern',
  department: 'Platform Engineering (Intern Cohort)',
  tenure: '2 wks',
  tenureMonths: 0.5,
  badgeNumber: '#9482',
  badgeLabel: 'INTERN / TEMP',
  tier: 'early',
  expectedFlaw: 'panic_roll',
  forcesPhase2: false,

  // Top-level aliases for src/contracts/employee.js (@11)
  maxHp: 280,
  maxStamina: 100,
  moveSpeed: 5.8,
  sprintSpeed: 8.5,
  flasks: 1,

  // === STATS (BINDING: notes/soulslike-combat-spec.md @6) ===
  stats: {
    maxHp: 280,                // Exact @6 spec: 3-4 clean Boss hits to KO!
    maxStamina: 100,
    staminaRegen: 34,          // Exact @6 spec baseline
    staminaRegenDelay: 0.55,   // Exact @6 spec baseline
    exhaustedDuration: 1.40,   // Crystal-clear hands-on-knees teaching window (~1.35s spec)
    poise: 30,
    moveSpeed: 5.8,            // Agile intern jog
    sprintSpeed: 8.5,          // Exact @6 spec sprint
    sprintStaminaPerSec: 18,
    radius: 0.50,
    flasks: 1,                 // Exact @6 spec: 1 Iced Oat Cold Brew -> triggers Empty-Cup Overtime!
    flaskHealFraction: 0.45,   // Exact @6 spec: +45% maxHp (+126 HP)
    flaskHealAmount: 126,
    flaskDuration: 1.70,       // Exact @6 spec: 1.70s total
    flaskHealAt: 0.50,         // Exact @6 spec: heal applies at 0.85s (0..0.85s cancels heal!)
  },

  // === DEFENSE (BINDING: @51 v2 rollClass & @6 spec) ===
  defense: {
    rollClass: 'medium',       // 0.35s i-frames + 0.27s vulnerable tail = prime roll-catch bait!
    rollSpeed: 10.6,
    rollDuration: 0.64,
    rollIFramesStart: 0.02,
    rollIFramesEnd: 0.37,
    rollRecovery: 0.27,
    rollStaminaCost: 22,       // 3-4 panic rolls + 1 swing = instant stamina bankruptcy!
    canBlock: false,
    blockDamageMult: 0.50,
    blockStaminaMult: 1.0,
    blockRangedChargesCapacitor: false,
    guardBreakDuration: 1.60,
    guardBreakDamageMult: 1.50,
    canParry: false,
    parryWindup: 0.14,
    parryActive: 0.14,
    parryRecovery: 0.48,
    parryStaminaCost: 20,
    canBlink: false,
    blinkDistance: 0,
    blinkStaminaCost: 0,
    blinkCooldown: 0,
  },

  // === HUMAN-LIKE AI PSYCHOLOGY (STRICTLY ZERO INPUT READING!) ===
  ai: {
    // @51 v2 + @6 Combat Bible canonical fields
    reactionDelayMs: 310,      // Exact @6 spec: 310ms honest novice visual reaction!
    reactionJitterMs: 25,
    timingErrorStd: 0.15,
    naiveWindupGuess: 0.44,    // Assumes fast swing -> panic-rolls EARLY into held delays!
    delayReadSkill: 0.10,      // Terrible patience on Margit delayed swings
    backRollBias: 0.65,        // Exact @8/@51 spec: rolls backward along Boss forward arc!
    strafeDodgeSkill: 0.05,    // Rarely strafe-dodges; relies on B-button panic rolls
    staminaReserve: 0.0,       // Exact @6 spec: burns straight to 0% stamina!
    panicRollChance: 0.78,     // SIGNATURE FLAW: chains 2-3 buffered panic rolls!
    greedFactor: 0.35,         // Nervous tap-and-flee, occasional clumsy follow-up
    maxPunishHits: 2,
    preferredRange: 4.5,       // Hovers nervously at mid lanyard-whip spacing
    activeEdgeRange: 6.2,
    healThreshold: 0.54,       // Panics early right after taking 1 solid Boss hit!
    healSafeDist: 8.8,         // Sprints backward to ~8.8m
    healDiscipline: 0.12,      // Chugs openly in neutral -> teaches Laser/Wafer heal-punish!
    fakeHealChance: 0.0,
    blockTendency: 0.0,
    parryTendency: 0.0,
    grabBaitTendency: 0.0,
    oneTrickBias: 0.15,
    callLearnWeight: 0.10,     // Exact @6 spec: 0.10 (too panicked to follow WorkLink notes)
    oodSensitivity: 0.15,
    openingObserveSec: 0.0,    // Rushes right into mid-range nervously
    phase2ShockSec: 1.50,      // Drops badge & films on phone if Boss triggers P2!
    phase2ShockDuration: 1.50, // Alias for v1/ai-brain readers
    aggression: 0.56,
    flankBias: 0.42,
    bowAtStart: false,

    // Compatibility aliases for src/contracts/employee.js (@11) & v1 readers
    skillTier: 1,
    perceptionDelay: 0.31,
    reactionDelaySec: 0.31,
    dodgeAccuracy: 0.46,
    delayVulnerability: 0.88,
    panicRollTendency: 0.78,
    greedTendency: 0.35,
    learningRate: 0.10,
    learningWeight: 0.10,
    feintSusceptibility: 0.82,
    primaryFlaw: 'panic_roller',
    antiPassiveRate: 1.15,
  },

  // === HERO MOVESET ===
  attacks: DEVON_ATTACKS,
  moves: DEVON_ATTACKS,

  // === RUN 2+ / RUN 5+ / RUN 10+ ESCALATIONS (STRICTLY ZERO HP BLOAT PER @4!) ===
  runOverrides: {
    2: {
      label: 'Boss-Guide Viewer',
      note: 'Watched a 4-minute boss guide on the elevator up — adds telegraphed Jump Whip Plunge!',
      aiPatch: {
        reactionDelayMs: 275,
        perceptionDelay: 0.275,
        reactionDelaySec: 0.275,
        panicRollChance: 0.66,
        delayReadSkill: 0.18,
        callLearnWeight: 0.22,
        learningWeight: 0.22,
      },
      statsPatch: {
        // ZERO maxHp bloat! Pure tactical escalation.
        staminaRegen: 36,
      },
      extraAttacks: [GUIDE_JUMP_SLAM_ATTACK],
      addAttacks: [GUIDE_JUMP_SLAM_ATTACK],
      introLines: DEVON_DIALOGUE.run2Intro,
    },
    5: {
      label: 'Return-Offer Devon',
      note: 'Double-shot oat cold brew (+1 flask) & calmer first dodge before relapsing under multi-hit pressure.',
      aiPatch: {
        reactionDelayMs: 250,
        perceptionDelay: 0.25,
        reactionDelaySec: 0.25,
        panicRollChance: 0.56,
        delayReadSkill: 0.28,
        healDiscipline: 0.24,
        callLearnWeight: 0.34,
        learningWeight: 0.34,
      },
      statsPatch: {
        // ZERO maxHp bloat!
        flasks: 2,
        staminaRegen: 38,
      },
      extraAttacks: [GUIDE_JUMP_SLAM_ATTACK],
      addAttacks: [GUIDE_JUMP_SLAM_ATTACK],
      introLines: DEVON_DIALOGUE.run5Intro,
    },
    10: {
      label: 'Honorary Full-Time Devon',
      note: 'Thrift-store pleather vest, faster Whip-Step flank chains & sharper reads — still 280 HP & weak to held delays!',
      aiPatch: {
        reactionDelayMs: 220,
        perceptionDelay: 0.22,
        reactionDelaySec: 0.22,
        panicRollChance: 0.46,
        delayReadSkill: 0.34,
        healDiscipline: 0.32,
        aggression: 0.68,
        callLearnWeight: 0.45,
        learningWeight: 0.45,
      },
      statsPatch: {
        // ZERO maxHp bloat!
        flasks: 2,
        staminaRegen: 40,
        moveSpeed: 6.1,
      },
      visualPatch: {
        accessory: 'thrift_pleather_vest',
        badgeLabel: 'INTERN (HONORARY FT)',
      },
      extraAttacks: [GUIDE_JUMP_SLAM_ATTACK, CAFFEINE_FEINT_WHIP_ATTACK],
      addAttacks: [GUIDE_JUMP_SLAM_ATTACK, CAFFEINE_FEINT_WHIP_ATTACK],
      introLines: DEVON_DIALOGUE.run10Intro,
    },
  },

  // Acting CEO Nemesis Override (if Devon beat you last run — tactical boost, ZERO HP bloat!)
  actingCeoOverride: {
    role: 'Acting CEO (Formerly Intern)',
    title: 'Acting CEO (Formerly Intern)',
    statsPatch: {
      flasks: 2,
      staminaRegen: 38,
    },
    aiPatch: {
      reactionDelayMs: 260,
      perceptionDelay: 0.26,
      reactionDelaySec: 0.26,
      aggression: 0.70,
      panicRollChance: 0.56,
      callLearnWeight: 0.28,
      learningWeight: 0.28,
    },
    visualPatch: {
      outfit: 'oversized_spare_leather_jacket',
      aura: 'acting_ceo_gold',
      badgeLabel: 'ACTING CEO (TEMP)',
    },
    extraAttacks: [EXECUTIVE_BADGE_DECREE_ATTACK],
    addAttacks: [EXECUTIVE_BADGE_DECREE_ATTACK],
    introLines: DEVON_DIALOGUE.actingCeoIntro,
  },

  // === VISUAL DESCRIPTOR (1:1 MATCH WITH notes/employee-appearance-bible.md @65) ===
  visual: {
    archetype: 'intern',
    height: 1.74,
    heightScale: 0.99,
    build: 'lean',
    palette: {
      primary: '#23282e',      // Oversized charcoal NEW HIRE hoodie
      secondary: '#9a8b74',    // Khaki chinos
      accent: '#00c46a',       // Backwards emerald cap + hoodie trim + neon lanyard
      lanyard: '#b8ff3c',      // Neon-yellow/emerald INTERN / TEMP strap
      skin: '#d8a684',
      hair: '#3b2a20',
    },
    outfit: 'oversized_hoodie_lanyard',
    outfitStyle: 'intern_hoodie',
    primaryColor: '#23282e',
    accentColor: '#00c46a',
    hairColor: '#3b2a20',
    headgear: 'backwards_cap',
    weaponModel: 'lanyard_whip',
    weaponType: 'lanyard_whip',
    offhandModel: 'none',
    offhandType: 'none',
    flaskModel: 'cold_brew_cup',
    props: ['swag_backpack', 'rolled_welcome_poster', 'sticky_notes', 'phone_recorder'],
    customStates: [
      'panic_roll_chain',
      'lanyard_zip_snag',
      'lanyard_tangled',
      'guide_jump_slam',
      'empty_cup_rattle',
      'phone_recording',
    ],
  },

  // === DIALOGUE ===
  dialogue: DEVON_DIALOGUE,

  // === PURE-SIM SIGNATURE BEHAVIOR HOOKS (ZERO THREE.JS / DOM) ===
  // Implements @51 v2 hook names (+ v1 aliases) safely wrapped for headless Node sims!
  hooks: {
    onInit(state, ctx) {
      const d = ensureDevonState(state);
      const vf = ensureVisualFlags(state);
      d.runNumber = Math.max(1, Number(ctx?.runNumber ?? ctx?.runCount ?? state.runNumber ?? 1) || 1);
      d.isActingCeo = Boolean(ctx?.isActingCeo || state.isActingCeo);

      vf.panicRollChain = 0;
      vf.sweatDrops = false;
      vf.stickyNoteBurst = false;
      vf.lanyardTangled = false;
      vf.emptyCupRattle = false;
      vf.phoneRecording = false;
      vf.overtimeMode = false;
      vf.actingCeoJacket = d.isActingCeo;
      vf.swagSpillCount = 0;
      vf.intimidated = false;
      vf.customState = null;
    },

    onBossCue(state, cue, worklink, ctx) {
      const d = ensureDevonState(state);
      const vf = ensureVisualFlags(state);
      const now = Number(ctx?.time ?? state.time ?? 0);
      const bossAttackId = cue?.attackId || cue?.id || 'unknown';
      const apparentWindup = Number(cue?.apparentWindup ?? cue?.windup ?? 0.45);
      const isDelayed = Boolean(cue?.isDelayed || apparentWindup >= 0.60);
      const isGrab = Boolean(cue?.isGrab);

      if (d.lastObservedAttackId !== bossAttackId || now - d.lastObservedCueTime > 0.4) {
        d.lastObservedAttackId = bossAttackId;
        d.lastObservedCueTime = now;

        // First time Devon sees an iconic Boss move (post-310ms human perception!), fire a bespoke reaction!
        const matched = matchBossAttackReaction(bossAttackId);
        if (matched && !d.seenBossMoves[matched[0]]) {
          d.seenBossMoves[matched[0]] = true;
          emitCallout(state, ctx, now, matched[1], 'boss_move_react', 2.4, {
            reactedAttackKey: matched[0],
          });
        }
      }

      const stamina = Number(state.stamina ?? 0);
      const canRoll =
        !state.isExhausted &&
        !state.isGrabbed &&
        state.state !== 'dead' &&
        state.state !== 'staggered' &&
        state.state !== 'phase2_shock' &&
        stamina >= 6;

      if (!canRoll) return null;

      // Return-Offer Devon (Run 5+) briefly resists panicking on his VERY FIRST unseen delay
      const resistChance = d.runNumber >= 5 ? 0.28 : 0.05;
      const basePanic = state.ai?.panicRollChance ?? employeeDef.ai.panicRollChance;
      const panicChance = d.overtimeTriggered
        ? Math.min(0.45, basePanic)
        : Math.max(0.45, basePanic - (d.runNumber >= 5 ? 0.14 : 0));

      if ((isDelayed || isGrab) && nextRand(d, ctx) > resistChance && nextRand(d, ctx) < panicChance) {
        // Queue buffered follow-up panic rolls if Boss is STILL holding the windup!
        d.pendingExtraPanicRoll = isDelayed;
        d.panicRollBufferUntil = now + 1.05;
        if (isDelayed && d.runNumber < 5 && typeof state.panicRollsQueued === 'number') {
          // Authentic B-button mashing on delayed Margit swings -> visibly empties stamina!
          state.panicRollsQueued = Math.max(state.panicRollsQueued, 2);
        }
        vf.sweatDrops = true;

        // Classic novice flaw: rolls straight BACKWARD along Boss's forward sweep arc!
        const backBias = state.ai?.backRollBias ?? employeeDef.ai.backRollBias;
        const mode = nextRand(d, ctx) < backBias ? 'back' : 'lateral';

        return {
          overrideResponse: 'roll',
          mode,
          isPanic: true,
          delay: 0.02, // Fires right after human perceptionDelay -> rolls EARLY into held swings!
          reason: 'devon_early_panic_roll',
        };
      }

      return null;
    },

    evaluateCustomAction(state, worldView, ctx) {
      const d = ensureDevonState(state);
      const vf = ensureVisualFlags(state);
      const now = Number(worldView?.time ?? ctx?.time ?? 0);
      const boss = worldView?.boss;
      if (!boss || state.state === 'dead' || state.isGrabbed || state.isExhausted) {
        return null;
      }

      const dist = distXZ(state, boss);
      const stamina = Number(state.stamina ?? 0);
      const maxHp = Math.max(1, Number(state.maxHp ?? employeeDef.stats.maxHp));
      const hpRatio = Number(state.hp ?? maxHp) / maxHp;
      // STRICT FAIRNESS: Only treat Boss's activeAttack as perceived after Devon's
      // honest human visual reaction delay (>= 285ms = 310ms - 25ms jitter; ZERO input reading!).
      const bossElapsed = Number(boss.activeAttack?.elapsed ?? 0);
      const bossWindup = Number(boss.activeAttack?.windupSec ?? boss.activeAttack?.windup ?? 0.55);
      const bossPerceivedWindingUp = Boolean(
        boss.activeAttack &&
          bossElapsed >= 0.285 &&
          bossElapsed < bossWindup
      );
      const bossAttackIdNow = boss.activeAttack?.attackId || boss.activeAttack?.id || null;

      // 1) ACTING CEO OPENER: Clumsy keynote boast sweep if Devon beat you last run!
      if (d.isActingCeo && !d.usedCeoOpener && dist <= 5.6 && stamina >= 28 && !bossPerceivedWindingUp) {
        d.usedCeoOpener = true;
        emitCallout(state, ctx, now, DEVON_DIALOGUE.actingCeoIntro[0], 'acting_ceo', 1.0);
        return {
          type: 'attack',
          action: 'attack',
          attackId: 'executive_badge_decree',
          reason: 'devon_acting_ceo_opener',
        };
      }

      // 2) SIGNATURE FLAW: Buffered 2nd / 3rd Panic-Roll ONLY while the ALREADY-PERCEIVED Boss windup is still held!
      if (
        d.pendingExtraPanicRoll &&
        now <= d.panicRollBufferUntil &&
        bossPerceivedWindingUp &&
        bossAttackIdNow &&
        bossAttackIdNow === d.lastObservedAttackId &&
        stamina > 0 &&
        d.panicRollChain < 3 &&
        (state.state === 'idle' || state.state === 'strafe' || state.state === 'retreat')
      ) {
        d.pendingExtraPanicRoll = d.panicRollChain < 2 && nextRand(d, ctx) < 0.58;
        vf.sweatDrops = true;
        vf.stickyNoteBurst = true;
        vf.customState = 'panic_roll_chain';
        emitCallout(
          state,
          ctx,
          now,
          pickLine(DEVON_DIALOGUE.panicRollBarks, d, ctx),
          'panic_roll',
          3.4
        );
        const mode = nextRand(d, ctx) < 0.68 ? 'back' : 'lateral';
        return {
          type: 'roll',
          isPanic: true,
          mode,
          reason: 'devon_panic_roll_chain',
        };
      }

      // 3) PANICKED EARLY COLD-BREW HEAL IN NEUTRAL (teaches Heal-Punishing!)
      const flasks = Number(state.flasks ?? 0);
      if (
        !d.overtimeTriggered &&
        flasks > 0 &&
        hpRatio <= (state.ai?.healThreshold ?? employeeDef.ai.healThreshold) &&
        dist >= 8.2 &&
        !bossPerceivedWindingUp &&
        state.state !== 'heal'
      ) {
        emitCallout(state, ctx, now, pickLine(DEVON_DIALOGUE.healBark, d, ctx), 'heal', 4.0);
        return {
          type: 'heal',
          action: 'heal',
          reason: 'devon_panic_cold_brew',
        };
      }

      // 4) ANTI-PASSIVE KEEP-AWAY COUNTER: Boss camping across the room? Sling the Temp Badge!
      const bossPassiveTimer = Number(boss.passiveTimer ?? state.passiveBossTimer ?? 0);
      if (dist >= 6.0 && dist <= 15.0 && bossPassiveTimer >= 1.2 && stamina >= 20) {
        return {
          type: 'attack',
          action: 'attack',
          attackId: 'badge_sling',
          reason: 'devon_anti_passive_badge_sling',
        };
      }

      // 5) RUN 2+ SIGNATURE: "THE GUIDE SAID JUMP ATTACKS BREAK POISE!"
      if (
        d.runNumber >= 2 &&
        !d.usedGuideJump &&
        dist >= 3.4 &&
        dist <= 7.5 &&
        stamina >= 30 &&
        boss.isRecovering &&
        (boss.recoveryRemaining ?? 0) >= 0.35
      ) {
        d.usedGuideJump = true;
        vf.customState = 'guide_jump_slam';
        emitCallout(state, ctx, now, pickLine(DEVON_DIALOGUE.guideJumpBarks, d, ctx), 'combat', 2.0);
        return {
          type: 'attack',
          action: 'attack',
          attackId: 'guide_jump_slam',
          reason: 'devon_youtube_guide_plunge',
        };
      }

      // 6) UNEXPECTED SIGNATURE: Executive Intimidation Flinch ("Aura-Farming Roll-Bait")!
      // If Jett slowly rolls his heavy executive chair steadily closer within 1.8m..6.5m without
      // even attacking, the terrified 2-week intern spooks himself into a nervous early back-roll!
      if (
        !d.overtimeTriggered &&
        d.intimidationTimer >= 1.15 &&
        now - d.lastIntimidationFlinch >= 7.5 &&
        dist >= 1.6 &&
        dist <= 6.5 &&
        stamina >= 26 &&
        !boss.activeAttack &&
        (state.state === 'idle' || state.state === 'strafe' || state.state === 'approach')
      ) {
        d.intimidationTimer = 0;
        d.lastIntimidationFlinch = now;
        vf.sweatDrops = true;
        vf.intimidated = true;
        vf.customState = 'panic_roll_chain';
        emitCallout(
          state,
          ctx,
          now,
          'OKAY OKAY DO NOT ROLL AT ME IN COMPLETE SILENCE LIKE THAT—',
          'intimidation_flinch',
          2.0,
          { telemetryTag: 'devon_intimidated' }
        );
        emitStateEvent(state, ctx, now, 'intimidation_flinch', { dist: Number(dist.toFixed(2)) });
        return {
          type: 'roll',
          isPanic: true,
          mode: 'back',
          reason: 'devon_executive_intimidation_flinch',
        };
      }

      // 7) UNEXPECTED SIGNATURE: Retractable Reel Zip-Flank from mid-range!
      if (
        dist >= 4.0 &&
        dist <= 7.2 &&
        stamina >= 28 &&
        !bossPerceivedWindingUp &&
        nextRand(d, ctx) < (d.overtimeTriggered ? 0.34 : 0.16)
      ) {
        vf.customState = 'lanyard_zip_snag';
        return {
          type: 'attack',
          action: 'attack',
          attackId: 'lanyard_zip_snag',
          reason: 'devon_retractable_zip_flank',
        };
      }

      return null;
    },

    onUpdate(state, worldView, dt, ctx) {
      const d = ensureDevonState(state);
      const vf = ensureVisualFlags(state);
      const now = Number(worldView?.time ?? ctx?.time ?? 0);
      const curState = state.state || 'idle';

      // Track menacing slow chair approach for Executive Intimidation Flinch
      // Measure Boss's OWN motion vector toward Devon (works even while Devon strafes!)
      const boss = worldView?.boss;
      if (boss) {
        const toEmpX = (state.x || 0) - (boss.x || 0);
        const toEmpZ = (state.z || 0) - (boss.z || 0);
        const curDist = Math.hypot(toEmpX, toEmpZ);
        let bossMovingTowardDevon = false;
        if (curDist > 0.01) {
          const nx = toEmpX / curDist;
          const nz = toEmpZ / curDist;
          const velToward = (boss.vx || 0) * nx + (boss.vz || 0) * nz;
          let posToward = 0;
          if (d.lastBossX !== null && d.lastBossZ !== null) {
            posToward = ((boss.x || 0) - d.lastBossX) * nx + ((boss.z || 0) - d.lastBossZ) * nz;
          }
          bossMovingTowardDevon = velToward > 0.45 || posToward > 0.006;
        }
        d.lastBossX = boss.x || 0;
        d.lastBossZ = boss.z || 0;

        const bossIdleAdvance =
          !boss.activeAttack &&
          !boss.isRecovering &&
          curDist >= 1.6 &&
          curDist <= 6.8 &&
          bossMovingTowardDevon;
        if (bossIdleAdvance) {
          d.intimidationTimer = Math.min(2.5, d.intimidationTimer + dt);
        } else {
          d.intimidationTimer = Math.max(0, d.intimidationTimer - dt * 0.6);
        }
        vf.intimidated = d.intimidationTimer >= 0.70;
      }

      // Track escalating panic-roll chain & sticky-note swag-bag spill visual flag
      if (curState === 'roll' && d.prevState !== 'roll') {
        d.panicRollChain = now - d.lastRollTime <= 1.35 ? d.panicRollChain + 1 : 1;
        d.lastRollTime = now;
        vf.panicRollChain = d.panicRollChain;
        vf.sweatDrops = d.panicRollChain >= 2;
        vf.stickyNoteBurst = d.panicRollChain >= 2;
        if (d.panicRollChain >= 2) {
          d.swagSpillCount += 1;
          vf.swagSpillCount = d.swagSpillCount;
          vf.customState = 'panic_roll_chain';
          emitStateEvent(state, ctx, now, 'swag_spill', {
            source: 'panic_roll',
            panicChain: d.panicRollChain,
            spillCount: d.swagSpillCount,
          });
          emitCallout(
            state,
            ctx,
            now,
            pickLine(DEVON_DIALOGUE.panicRollBarks, d, ctx),
            'panic_roll',
            3.6,
            { panicChain: d.panicRollChain }
          );
        }
      } else if (now - d.lastRollTime > 1.8 && curState !== 'roll') {
        d.panicRollChain = 0;
        vf.panicRollChain = 0;
        vf.stickyNoteBurst = false;
        if (vf.customState === 'panic_roll_chain') vf.customState = null;
      }

      // Track last executed attack ID to detect Lanyard Self-Tangle on 0-stamina exhaustion
      if (curState === 'attack' && state.activeAttack?.id) {
        d.prevAttackId = state.activeAttack.id;
      }

      // Detect entering EXHAUSTED -> emit telemetry + comedic Lanyard Self-Tangle!
      const enteredExhausted =
        (curState === 'exhausted' || state.isExhausted) && d.prevState !== 'exhausted';

      if (enteredExhausted) {
        d.timesExhausted += 1;
        vf.sweatDrops = true;

        const tangleEligible =
          d.prevAttackId === 'lanyard_zip_snag' ||
          d.prevAttackId === 'caffeine_overhead' ||
          d.prevAttackId === 'guide_jump_slam';

        if (tangleEligible && now - d.lastTangleTime > 4.0) {
          d.lastTangleTime = now;
          d.timesTangled += 1;
          d.lanyardTangleTimer = 0.42;
          vf.lanyardTangled = true;
          vf.customState = 'lanyard_tangled';
          if (typeof state.stateTimer === 'number') state.stateTimer += 0.35;
          if (typeof state.exhaustedTimer === 'number') state.exhaustedTimer += 0.35;
          emitCallout(
            state,
            ctx,
            now,
            pickLine(DEVON_DIALOGUE.tangleBarks, d, ctx),
            'tangle',
            1.5,
            { telemetryTag: 'devon_tangled' }
          );
          emitStateEvent(state, ctx, now, 'lanyard_tangled', {
            tangled: true,
            attackId: d.prevAttackId,
          });
        } else {
          emitCallout(
            state,
            ctx,
            now,
            pickLine(DEVON_DIALOGUE.exhaustedBark, d, ctx),
            'exhausted',
            2.8,
            { telemetryTag: 'devon_panic_exhausted', panicChain: d.panicRollChain }
          );
        }
      }

      // Decay lanyard tangle visual flag cleanly
      if (d.lanyardTangleTimer > 0) {
        d.lanyardTangleTimer = Math.max(0, d.lanyardTangleTimer - dt);
        if (d.lanyardTangleTimer === 0 && !state.isExhausted) {
          vf.lanyardTangled = false;
          if (vf.customState === 'lanyard_tangled') vf.customState = null;
        }
      } else if (!state.isExhausted) {
        vf.lanyardTangled = false;
      }

      // Decay Phase-2 phone-recording visual tell
      if (d.phoneRecordTimer > 0) {
        d.phoneRecordTimer = Math.max(0, d.phoneRecordTimer - dt);
        vf.phoneRecording = d.phoneRecordTimer > 0;
        if (!vf.phoneRecording && vf.customState === 'phone_recording') {
          vf.customState = null;
        }
      }

      // Empty-Cup "Unpaid Overtime" Desperation Trigger!
      // With 1 flask in Run 1, drinking OR spilling his single cold brew triggers this naturally!
      const flasks = Number(state.flasks ?? 0);
      const maxHp = Math.max(1, Number(state.maxHp ?? employeeDef.stats.maxHp));
      const hpRatio = Number(state.hp ?? maxHp) / maxHp;
      if (!d.overtimeTriggered && flasks <= 0 && hpRatio > 0 && hpRatio <= 0.52 && curState !== 'dead') {
        d.overtimeTriggered = true;
        vf.emptyCupRattle = true;
        vf.overtimeMode = true;
        vf.customState = 'empty_cup_rattle';
        if (state.ai) {
          state.ai.preferredRange = 3.2;
          state.ai.aggression = Math.min(0.90, (state.ai.aggression ?? 0.56) + 0.28);
          state.ai.panicRollChance = Math.max(0.45, (state.ai.panicRollChance ?? 0.78) - 0.20);
        }
        emitCallout(
          state,
          ctx,
          now,
          pickLine(DEVON_DIALOGUE.overtimeBarks, d, ctx),
          'overtime_desperation',
          0.5,
          { telemetryTag: 'devon_unpaid_overtime' }
        );
      }

      d.prevState = curState;
    },

    onTakeDamage(state, hitInfo, ctx) {
      const d = ensureDevonState(state);
      const vf = ensureVisualFlags(state);
      const now = Number(hitInfo?.time ?? ctx?.time ?? 0);
      const reason = String(hitInfo?.outcome || hitInfo?.reason || '').toUpperCase();
      const dmg = Number(hitInfo?.damageApplied ?? hitInfo?.damage ?? 0);
      const wasHealing = Boolean(
        hitInfo?.isHealIntercept || hitInfo?.wasHealing || reason === 'HEAL_INTERCEPT' || state.isHealing
      );
      const wasRollCatch = Boolean(hitInfo?.isRollCatch || reason === 'ROLL_CATCH');

      // Heavy slam bursts onboarding sticky-notes out of his bulging swag backpack!
      if (dmg >= 85) {
        d.swagSpillCount += 1;
        vf.swagSpillCount = d.swagSpillCount;
        vf.stickyNoteBurst = true;
        emitStateEvent(state, ctx, now, 'swag_spill', {
          source: 'heavy_hit',
          damage: dmg,
          spillCount: d.swagSpillCount,
        });
      }

      if (wasHealing) {
        d.healInterruptsSuffered += 1;
        emitStateEvent(state, ctx, now, 'heal_cancelled', {
          count: d.healInterruptsSuffered,
          drink: 'iced_oat_cold_brew',
        });
        emitCallout(
          state,
          ctx,
          now,
          'MY ONLY OAT COLD BREW!! THAT WAS SIX DOLLARS AT THE MICRO-KITCHEN!!',
          'heal_intercepted',
          1.0
        );
      } else if (wasRollCatch && !d.firstRollCatchEchoed) {
        d.firstRollCatchEchoed = true;
        emitCallout(
          state,
          ctx,
          now,
          'HEY!! I PRESSED DODGE!! MY CONTROLLER ATE THE INPUT!!',
          'roll_catch_excuse',
          1.0,
          { telemetryTag: 'devon_roll_caught' }
        );
      } else if ((reason === 'EXHAUSTED_PUNISH' || state.isExhausted) && !d.firstExhaustPunishEchoed) {
        d.firstExhaustPunishEchoed = true;
        emitCallout(
          state,
          ctx,
          now,
          'UNFAIR!! MY STAMINA BAR WAS EMPTY!!',
          'exhausted_excuse',
          1.0,
          { telemetryTag: 'devon_exhausted_punished' }
        );
      } else if (reason === 'GRABBED') {
        emitCallout(
          state,
          ctx,
          now,
          'NOT A ONE-ON-ONE!! MY SKIP-LEVEL IS WATCHING ON WORKLINK!!',
          'grabbed_react',
          1.5
        );
      }

      // Getting clipped startles Devon into panic-rolling right after hitstun!
      if ((state.hp ?? 0) > 0 && (state.stamina ?? 0) >= 14) {
        d.pendingExtraPanicRoll = true;
        d.panicRollBufferUntil = now + 0.85;
        vf.sweatDrops = true;
      }
    },

    onDealDamage(state, hitInfo, ctx) {
      const d = ensureDevonState(state);
      const now = Number(hitInfo?.time ?? ctx?.time ?? 0);
      if (nextRand(d, ctx) < 0.45) {
        emitCallout(
          state,
          ctx,
          now,
          d.isActingCeo
            ? 'See?! Executive presence!!'
            : 'Wait—that actually worked?! Sorry! Not sorry!!',
          'hit_boss',
          5.0
        );
      }
    },

    onHazardDestroyed(state, hazard, ctx) {
      const d = ensureDevonState(state);
      const now = Number(hazard?.time ?? ctx?.time ?? 0);
      if (hazard?.kind === 'oven_ring' || hazard?.kind === 'coolant_puddle' || hazard?.kind === 'kitchen_oven') {
        emitCallout(
          state,
          ctx,
          now,
          'WHY IS THERE A WORKING OVEN IN THE PENTHOUSE?!',
          'hazard_react',
          6.0
        );
      }
    },

    onPhase2Shift(state, worldView, ctx) {
      const d = ensureDevonState(state);
      const vf = ensureVisualFlags(state);
      const now = Number(worldView?.time ?? ctx?.time ?? 0);
      d.phoneRecordTimer = 2.0;
      vf.phoneRecording = true;
      vf.phase2Shock = true;
      vf.sweatDrops = true;
      vf.customState = 'phone_recording';
      if (state.ai) {
        state.ai.panicRollChance = 0.92;
      }
      emitStateEvent(state, ctx, now, 'phase2_shock', { recordingOnPhone: true });
      emitCallout(
        state,
        ctx,
        now,
        pickLine(DEVON_DIALOGUE.phase2Shock, d, ctx),
        'phase2_shock',
        0.0,
        { telemetryTag: 'devon_saw_phase2' }
      );
    },
  },
};

// Canonical @51 v2 hooks only (avoiding duplicate v1 aliases since ai-brain.js invokes both!)

/**
 * Pure helper to resolve Devon's effective config for a given run number & nemesis status.
 * Strictly preserves ZERO HP inflation across all runs & Acting-CEO overrides.
 */
export function getDevonBuildForRun(runNumber = 1, { isActingCeo = false } = {}) {
  const stats = { ...employeeDef.stats };
  const defense = { ...employeeDef.defense };
  const ai = { ...employeeDef.ai };
  const visual = {
    ...employeeDef.visual,
    palette: { ...employeeDef.visual.palette },
    props: [...employeeDef.visual.props],
    customStates: [...employeeDef.visual.customStates],
  };
  const attacks = employeeDef.attacks.map((a) => ({ ...a }));
  let role = employeeDef.role;
  let introLines = [...employeeDef.dialogue.elevatorIntro];

  const milestones = Object.keys(employeeDef.runOverrides)
    .map(Number)
    .sort((a, b) => a - b);

  for (const m of milestones) {
    if (runNumber >= m) {
      const ov = employeeDef.runOverrides[m];
      if (ov.statsPatch) {
        const { maxHp: _ignoredHp, ...safeStats } = ov.statsPatch;
        Object.assign(stats, safeStats);
      }
      if (ov.aiPatch) Object.assign(ai, ov.aiPatch);
      if (ov.visualPatch) Object.assign(visual, ov.visualPatch);
      if (ov.introLines) introLines = [...ov.introLines];
      const extras = ov.extraAttacks || ov.addAttacks;
      if (Array.isArray(extras)) {
        for (const atk of extras) {
          if (!attacks.some((a) => a.id === atk.id)) {
            attacks.push({ ...atk });
          }
        }
      }
    }
  }

  if (isActingCeo && employeeDef.actingCeoOverride) {
    const ceo = employeeDef.actingCeoOverride;
    role = ceo.role || ceo.title || role;
    if (ceo.statsPatch) {
      const { maxHp: _ignoredHp, ...safeStats } = ceo.statsPatch;
      Object.assign(stats, safeStats);
    }
    if (ceo.aiPatch) Object.assign(ai, ceo.aiPatch);
    if (ceo.visualPatch) Object.assign(visual, ceo.visualPatch);
    if (ceo.introLines) introLines = [...ceo.introLines];
    const extras = ceo.extraAttacks || ceo.addAttacks;
    if (Array.isArray(extras)) {
      for (const atk of extras) {
        if (!attacks.some((a) => a.id === atk.id)) {
          attacks.push({ ...atk });
        }
      }
    }
  }

  return {
    ...employeeDef,
    role,
    title: role,
    maxHp: stats.maxHp,
    maxStamina: stats.maxStamina,
    moveSpeed: stats.moveSpeed,
    sprintSpeed: stats.sprintSpeed,
    flasks: stats.flasks,
    stats,
    defense,
    ai,
    visual,
    attacks,
    moves: attacks,
    dialogue: {
      ...employeeDef.dialogue,
      elevatorIntro: introLines,
      entrance: introLines[0] || employeeDef.dialogue.entrance,
    },
    isActingCeo,
    resolvedRunNumber: runNumber,
  };
}

export const employee = employeeDef;
export default employeeDef;
