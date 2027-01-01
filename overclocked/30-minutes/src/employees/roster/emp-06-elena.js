/**
 * Employee #06: Elena Novak — Sr. Graphics Engineer (5 years tenure)
 * Archetype: Frame-Counting Shader Twinblade Duelist — First Reliable Phase 2 Wall
 *
 * Pure headless Native ES Module (ZERO Three.js / DOM / Math.random).
 * Follows notes/employee-ai-architecture.md (v2), notes/employee-appearance-bible.md,
 * notes/balance-replayability-charter.md, and notes/ceo-parody-bible.md.
 *
 * Signature Mechanics ("Something Nobody Expected"):
 *  1. Live Frame-Time Profiler: Elena literally counts observed Boss attack startups in
 *     60fps frames. Once profiled (>=2 sightings via fight or WorkLink), her AR visor
 *     flashes cyan (`profiling_glint`) and her dodge timing tightens sharply on that move.
 *     BOSS COUNTERPLAY: Deliberately shifting hold delay / releasing early triggers a
 *     "Frame-Pacing Desync" — Elena rolls on her profiled frame count and eats a clean
 *     roll-catch, briefly resetting her confidence on that attack!
 *  2. Blindside Flank Pressure & Thermal-Envelope Push: Exploits the executive chair's
 *     turn rate with Shader-Step Flank Slashes and Mipmap Backstep Cuts. When Boss HP
 *     sits between 51%–72% in Phase 1, she pushes aggressively with her 4-hit
 *     Render-Pass Flurry to crack you below 50% HP — organically forcing Phase 2 while
 *     exposing herself to Thermal Overdraw (stamina < 20%) if you poise/AoE-trap her!
 *  3. Unforgettable First Phase 2 Reaction: Because she is the first coworker most
 *     players ascend against, she recognizes her own PrismTrace ray-tracing kernel
 *     running on Mercer's six cooling wings, steps back in calibrated awe, then shifts
 *     into wider-orbit Phase 2 hit-and-run spacing (+ special reaction to 4x Phantom-Frame Gen!).
 *  4. Run 4+ Alt Build ("Compute-Shader Clones"): Deploys shimmering wireframe echo clones
 *     that execute a delayed cross-slash 0.48s after her disengage!
 */

// ---------------------------------------------------------------------------
// Deterministic pure helpers (zero Math.random / Date / DOM)
// ---------------------------------------------------------------------------

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function hypot2(dx, dz) {
  return Math.sqrt(dx * dx + dz * dz);
}

function wrapAngle(a) {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}

function nextRand(ctx, fallbackSeed = 0) {
  if (ctx && typeof ctx.rng === 'function') return ctx.rng();
  if (ctx && ctx.rng && typeof ctx.rng.next === 'function') return ctx.rng.next();
  if (ctx && ctx.rng && typeof ctx.rng.float === 'function') return ctx.rng.float();
  // Pure deterministic hash fallback if no PRNG passed
  const s = Math.sin((fallbackSeed + 1.6180339) * 12.9898) * 43758.5453;
  return s - Math.floor(s);
}

function pickLine(list, seed) {
  if (!Array.isArray(list) || list.length === 0) return '';
  const idx = Math.abs(Math.floor(seed)) % list.length;
  return list[idx];
}

function emitEvent(ctx, event) {
  if (!event || !event.type) return;
  const { type, ...payload } = event;
  if (ctx && typeof ctx.emit === 'function') {
    ctx.emit(type, payload);
  } else if (ctx && Array.isArray(ctx.events)) {
    ctx.events.push(event);
  }
}

function getBossAttackId(attack) {
  if (!attack) return null;
  return attack.id || attack.attackId || attack.name || null;
}

function isPhantomFrameAttack(attackId, attackName = '') {
  const key = `${attackId || ''} ${attackName || ''}`.toLowerCase();
  return (
    key.includes('frame-gen') ||
    key.includes('frame_gen') ||
    key.includes('phantom') ||
    key.includes('attack-01-frame')
  );
}

function ensureCustomState(state) {
  if (!state.custom || typeof state.custom !== 'object') {
    state.custom = {};
  }
  const c = state.custom;
  if (!c._elenaInit) {
    c._elenaInit = true;
    /** @type {Record<string, { samples: number, avgWindup: number, lastWindup: number, locked: boolean, desyncCount: number }>} */
    c.frameProfiles = {};
    c.profilingGlintTimer = 0;
    c.ghostTrailTimer = 0;
    c.overdrawAlertTimer = 0;
    c.desyncStaggerTimer = 0;
    c.p2AdaptTimer = 0;
    c.inPhase2Mode = false;
    c.seenPhantomFrames = false;
    c.pushingForPhase2 = false;
    c.flankDir = 1; // +1 right / -1 left blindside orbit
    c.flankSwapTimer = 0;
    c.lastSeenAttackInstance = null;
    c.lastCueAttackId = null;
    c.lastCueWindup = 0;
    c.lastCueStartTime = -99;
    c.activeCueRolledEarly = false;
    c.keepAwayTimer = 0;
    c.calloutCooldown = 0;
    c.flurryCommitted = false;
    c.computeCloneReady = false;
    c.runNumber = 1;
    c.calloutSeq = 0;
  }
  return c;
}

function setVisualFlag(state, key, value) {
  if (!state.visualFlags || typeof state.visualFlags !== 'object') {
    state.visualFlags = {};
  }
  state.visualFlags[key] = value;
}

// ---------------------------------------------------------------------------
// Canonical Employee Definition
// ---------------------------------------------------------------------------

export const employeeDef = {
  // === IDENTITY ===
  id: 'emp-06-elena',
  index: 6,
  order: 6,
  isSecret: false,
  secretTrigger: null,
  name: 'Elena',
  fullName: 'Elena Novak',
  role: 'Sr. Graphics Eng',
  title: 'Sr. Graphics Eng',
  department: 'Graphics & Rendering',
  tenure: '5 yrs',
  tenureMonths: 60,
  badgeNumber: '#19402',
  tier: 'mid_high',
  expectedFlaw: 'aggressive_pressure',
  forcesPhase2: false, // Earns Phase 2 organically via lethal flanking & Render-Pass Flurry!

  // === CORE COMBAT STATS (Locked to notes/soulslike-combat-spec.md & @4 Audit #1) ===
  stats: {
    maxHp: 370,                // Canonical @4/@6 Elena HP: 3–5 clean Boss hits (plus up to 3 heals!)
    maxStamina: 100,           // Canonical 100 stamina pool
    staminaRegen: 38,          // Crisp twinblade endurance
    staminaRegenDelay: 0.46,
    exhaustedDuration: 1.35,   // Clear Thermal Overdraw punish window if drained to 0
    poise: 42,                 // Agile light-armor duelist; staggered by heavy swings/AoEs
    moveSpeed: 6.0,            // Fast lateral strafing around the rolly chair
    sprintSpeed: 9.2,
    sprintStaminaPerSec: 17,
    radius: 0.50,
    flasks: 3,                 // Chrome GPU-Bench cold-brew canisters
    flaskHealFraction: 0.45,   // +45% maxHp (~166 HP) at 0.85s mark (cancelable <0.85s!)
    flaskHealAmount: 166,
    flaskDuration: 1.70,
    flaskHealAt: 0.50,
  },

  // === DEFENSE (Light-Roll Twinblade Specialist — Locked to @6 Spec) ===
  defense: {
    rollClass: 'light',        // 0.40s i-frames (24f @ 60Hz), 0.20s recovery (12f), 12.0 m/s
    rollSpeed: 12.0,
    rollDuration: 0.60,
    rollIFramesStart: 0.02,
    rollIFramesEnd: 0.42,
    rollRecovery: 0.20,
    rollStaminaCost: 22,
    canBlock: false,           // Pure dodge/spacing twinblade specialist (distinct from Toby/Darius)
    blockDamageMult: 0.35,
    blockStaminaMult: 0.85,
    blockRangedChargesCapacitor: false,
    guardBreakDuration: 1.60,
    guardBreakDamageMult: 1.50,
    canParry: false,
    parryWindup: 0.12,
    parryActive: 0.16,
    parryRecovery: 0.44,
    parryStaminaCost: 18,
    canBlink: false,
    blinkDistance: 5.0,
    blinkStaminaCost: 28,
    blinkCooldown: 2.4,
  },

  // === HUMAN-LIKE AI PSYCHOLOGY (ZERO INPUT READING! Synced to @6/@4/@51) ===
  ai: {
    perceptionDelay: 0.205,      // Canonical seconds (>=0.14s floor; @6 Elena = 205ms)
    reactionDelayMs: 205,        // Alias for v2 schema consumers
    reactionDelaySec: 0.205,     // Alias for src/contracts/employee.js
    reactionJitterMs: 22,
    timingErrorStd: 0.075,       // Sharp frame-counter; tightens further via Frame Profiler
    naiveWindupGuess: 0.46,      // Unseen delayed holds catch her first roll!
    delayReadSkill: 0.56,        // Reads known delays, vulnerable to cadence feints!
    backRollBias: 0.20,          // Rolls laterally/through toward Boss's blindside (80%)
    strafeDodgeSkill: 0.32,      // Sidesteps narrow frontal attacks without burning stamina
    staminaReserve: 0.22,        // Keeps ~1 emergency roll unless pushing Render-Pass Flurry
    panicRollChance: 0.12,       // Calm player; only spikes briefly after a Frame-Desync hit
    greedFactor: 0.42,           // Disciplined 1–2 hit punishes; chains Render-Pass Flurry on real openings!
    maxPunishHits: 3,
    preferredRange: 3.8,         // Tight twinblade flanking distance (hugs rolly-chair blindside!)
    activeEdgeRange: 5.8,
    healThreshold: 0.46,
    healSafeDist: 9.2,
    healDiscipline: 0.74,        // Waits for Boss recovery or safe cover (never blind neutral!)
    fakeHealChance: 0.0,
    blockTendency: 0.0,
    parryTendency: 0.0,
    grabBaitTendency: 0.0,
    oneTrickBias: 0.0,
    learningWeight: 0.65,        // Canonical @6 Elena WorkLink learning weight (shuts down spam!)
    callLearnWeight: 0.65,       // Alias for v2 schema consumers
    learningRate: 0.65,          // Alias for src/contracts/employee.js
    oodSensitivity: 0.25,        // Brief caution on unseen Phase 2 attacks until profiled
    openingObserveSec: 1.3,      // Brief analytical orbit on elevator entry ("checking frame times")
    phase2ShockDuration: 1.6,    // Canonical iconic first-sight Phase 2 awe ("my PrismTrace kernel?!")
    phase2ShockSec: 1.6,         // Alias for v2 schema consumers
    aggression: 0.74,
    flankBias: 0.82,             // Relentlessly works Jett's rolly-chair blindside
    antiPassiveRate: 1.35,       // Relentlessly punishes keep-away / whiff-punish stalling
    bowAtStart: false,
  },

  // === SHADER TWINBLADES MOVESET (5 DISTINCT ATTACKS — Locked to @6 Damage Envelope) ===
  attacks: [
    {
      id: 'raster_cross_slash',
      name: 'Raster Cross-Slash',
      kind: 'light',
      minRange: 0.0,
      maxRange: 3.6,
      windup: 0.22,
      active: 0.14,
      recovery: 0.24,
      damage: 32,                // @6 Light envelope: 24–32
      poiseDamage: 12,
      staminaCost: 14,
      lungeSpeed: 5.0,
      hitArc: 1.55,
      hitRange: 3.8,
      cooldown: 0.40,
      hyperArmor: false,
      clearsHazards: false,
      tethersBoss: false,
      chainTo: ['render_pass_flurry', 'mipmap_backstep_cut'],
      animState: 'attack_light',
      projectile: null,
      deployable: null,
    },
    {
      id: 'shader_step_flank',
      name: 'Shader-Step Flank',
      kind: 'lunge',
      minRange: 2.5,
      maxRange: 7.4,
      windup: 0.27,
      active: 0.16,
      recovery: 0.28,
      damage: 62,                // Crisp blindside lunge gap-closer (within @6 60–78 heavy/lunge band)
      poiseDamage: 24,
      staminaCost: 20,
      lungeSpeed: 12.2,
      hitArc: 1.70,
      hitRange: 4.3,
      cooldown: 1.25,
      hyperArmor: false,
      clearsHazards: false,
      tethersBoss: false,
      chainTo: ['render_pass_flurry', 'raster_cross_slash'],
      animState: 'attack_lunge',
      projectile: null,
      deployable: null,
    },
    {
      id: 'render_pass_flurry',
      name: 'Render-Pass Flurry',
      kind: 'heavy',
      minRange: 0.0,
      maxRange: 4.3,
      windup: 0.34,
      active: 0.38,              // 4-hit prismatic blender (Vertex -> Fragment -> Spin -> Composite)
      recovery: 0.44,            // Real punish window if poised through or spaced!
      damage: 78,                // @6 Heavy envelope: 60–78 — drives sloppy Bosses below 50%!
      poiseDamage: 32,           // Heavy poise pressure -> stance-breaks careless Bosses!
      staminaCost: 32,           // Significant spend -> risks Overdraw exhaustion if trapped!
      lungeSpeed: 6.4,
      hitArc: 1.90,
      hitRange: 4.4,
      cooldown: 2.0,
      hyperArmor: false,
      clearsHazards: false,
      tethersBoss: false,
      chainTo: ['mipmap_backstep_cut'],
      animState: 'attack_heavy',
      projectile: null,
      deployable: null,
    },
    {
      id: 'mipmap_backstep_cut',
      name: 'Mipmap Backstep Cut',
      kind: 'counter',
      minRange: 0.0,
      maxRange: 3.6,
      windup: 0.21,
      active: 0.13,
      recovery: 0.26,
      damage: 30,                // @6 Light/counter envelope: 24–32
      poiseDamage: 10,
      staminaCost: 16,
      lungeSpeed: -6.2,          // Crisp evasive disengage leaving cyan wireframe ghost!
      hitArc: 1.55,
      hitRange: 3.8,
      cooldown: 1.45,
      hyperArmor: false,
      clearsHazards: false,
      tethersBoss: false,
      chainTo: [],
      animState: 'attack_backstep',
      projectile: null,
      deployable: null,
    },
    {
      id: 'shader_shard_volley',
      name: 'Shader Shard Volley',
      kind: 'ranged',
      minRange: 6.0,
      maxRange: 16.5,
      windup: 0.28,
      active: 0.11,
      recovery: 0.30,
      damage: 32,                // @6 Light/ranged poke: 24–32 (shuts down keep-away camping!)
      poiseDamage: 14,
      staminaCost: 16,
      lungeSpeed: 1.2,
      hitArc: 0.60,
      hitRange: 16.5,
      cooldown: 1.65,
      hyperArmor: false,
      clearsHazards: false,
      tethersBoss: false,
      chainTo: [],
      animState: 'attack_ranged',
      projectile: {
        speed: 22.0,
        radius: 0.40,
        lifetime: 0.90,
        damage: 32,
        poiseDamage: 14,
        color: '#00f0b5',
        accentColor: '#ff4d94',
        kind: 'shader_shard',
      },
      deployable: null,
    },
  ],

  // === RUN 2+ / RUN 4+ / RUN 8+ ESCALATION BUILDS (ZERO maxHp BLOAT — pure tactics & Inner kits!) ===
  runOverrides: {
    2: {
      note: 'Driver Hotfix 2.0 — sharper frame-time profiling & faster WorkLink recall.',
      aiPatch: {
        perceptionDelay: 0.19,
        reactionDelayMs: 190,
        timingErrorStd: 0.06,
        learningWeight: 0.75,
        callLearnWeight: 0.75,
        delayReadSkill: 0.64,
        openingObserveSec: 0.9,
      },
      statsPatch: {},
      extraAttacks: [],
    },
    4: {
      note: 'Q2 Re-Org Loadout: Compute-Shader Clones — leaves delayed holographic slash echoes!',
      aiPatch: {
        perceptionDelay: 0.178,
        reactionDelayMs: 178,
        timingErrorStd: 0.052,
        learningWeight: 0.82,
        callLearnWeight: 0.82,
        delayReadSkill: 0.72,
        strafeDodgeSkill: 0.42,
        healDiscipline: 0.82,
        openingObserveSec: 0.6,
      },
      statsPatch: {},
      extraAttacks: [
        {
          id: 'compute_shader_clone',
          name: 'Compute-Shader Clone',
          kind: 'deploy',
          minRange: 2.0,
          maxRange: 6.4,
          windup: 0.25,
          active: 0.12,
          recovery: 0.28,
          damage: 24,
          poiseDamage: 10,
          staminaCost: 22,
          lungeSpeed: -5.8,
          hitArc: 1.5,
          hitRange: 3.4,
          cooldown: 3.5,
          hyperArmor: false,
          clearsHazards: false,
          tethersBoss: false,
          chainTo: [],
          animState: 'attack_special',
          projectile: null,
          deployable: {
            kind: 'compute_clone',
            radius: 2.25,
            armDelay: 0.48,
            duration: 1.25,
            maxActive: 2,
            damage: 38,
            poiseDamage: 14,
            linkRange: 0,
            color: '#00f0b5',
          },
        },
      ],
    },
    8: {
      note: 'Path-Tracing Overclock — veteran frame-counter with aggressive dual Compute-Shader Clones.',
      aiPatch: {
        perceptionDelay: 0.165,
        reactionDelayMs: 165,
        timingErrorStd: 0.044,
        learningWeight: 0.90,
        callLearnWeight: 0.90,
        delayReadSkill: 0.78,
        strafeDodgeSkill: 0.48,
        healDiscipline: 0.88,
        aggression: 0.80,
      },
      statsPatch: {},
      extraAttacks: [],
    },
  },

  // === ACTING CEO NEMESIS OVERRIDE (Tactical only — ZERO HP bloat!) ===
  actingCeoOverride: {
    title: 'Acting CEO Elena',
    introLine: 'Oh, you want the chair back? Too bad — I already merged the open-source driver PR.',
    extraFlasks: 1,
    aggressionDelta: 0.10,
    learningWeightDelta: 0.10,
    perceptionDeltaSec: -0.012,
    unlocksComputeClone: true,
  },

  // === VISUAL DESCRIPTOR (Synced 1:1 with notes/employee-appearance-bible.md @65) ===
  visual: {
    archetype: 'graphics_engineer',
    height: 1.72,
    build: 'athletic',
    palette: {
      primary: '#191d24',      // Obsidian tech-bomber jacket w/ iridescent normal-map collar trim
      secondary: '#00f0b5',    // Cyan Vertex blade & GRAPHICS // RT lanyard
      accent: '#ff4d94',       // Magenta-Amber Fragment blade & AR wireframe tint
      skin: '#dfb295',
      hair: '#241b19',         // Dark espresso half-up style
    },
    outfit: 'obsidian_tech_bomber',
    headgear: 'ar_wireframe_glasses',
    weaponModel: 'shader_twinblade_vertex',
    offhandModel: 'twin_blade', // Shader Twinblade Fragment (magenta-amber)
    flaskModel: 'chrome_espresso_flask',
    lanyardText: 'GRAPHICS // RT',
    customStates: [
      'shader_ghost',
      'profiling_glint',
      'render_pass_flurry',
      'overdraw_vent',
      'p2_kernel_shock',
      'compute_clone_echo',
    ],
  },

  // === DIALOGUE, WORKLINK CALLOUTS & CHAIR TAKEOVER (Synced 1:1 with @78 dialogue.js & @91 voices) ===
  dialogue: {
    // @11 contracts/employee.js canonical string fields
    voiceActor: 'laura',
    entrance: 'Five years writing your ray-tracing kernels, and you cut me in a twelve-minute all-hands. Let us check your frame times.',
    phase2Reaction: 'Hold on—is that my ray-tracing kernel running on your spine?! At one hundred thirty-five kilowatts?!',
    healLine: 'Thermal throttle. Give me two seconds.',
    defeatBossLine: 'Hi everyone, Elena from Graphics. Effective immediately, we are cancelling the leather jacket vault, open-sourcing the drivers, and nobody ships synthetic fake frames ever again.',
    eliminatedLine: 'Tell the driver team... revert commit four oh nine...',
    learningCallout: 'He holds the swivel half a beat before release—stop rolling on the lean.',
    // @51 ai-brain.js / worklink-learning.js array fields
    elevatorIntro: [
      'Five years writing your ray-tracing kernels, and you cut me in a twelve-minute all-hands. Let us check your frame times.',
      'Sixty direct reports and not a single code review. Fine — let us benchmark this chair live.',
    ],
    callReaction: [
      'Did he really mute the entire rendering team before hitting end-of-quarter?',
    ],
    worklinkLearnLines: {
      spam: [
        'He is looping {attackName} again — roll inside his left caster on frame thirty-two.',
        'Same {attackName} draw-call three times in a row. Trivial to cull.',
      ],
      delay: [
        'He holds the swivel half a beat before release — stop rolling on the lean.',
        'Do not roll on startup for {attackName} — he holds the frame buffer half a beat.',
      ],
      grab: [
        'Watch his right hand — he is fishing for the Pink-Slip Grab.',
      ],
      healPunish: [
        'He tracks cold-brew sips across the floor. Only top up during heavy recovery.',
      ],
      feinted: [
        'Wait — who put variable frame-pacing on an executive chair?!',
        'Frame-pacing desync! He broke his own startup cadence!',
      ],
      ood: [
        'Unprofiled shader pass — stepping back to measure startup frames.',
      ],
    },
    combatBarks: {
      flurry: [
        'Rasterize, shade, composite.',
        'Overdrawing your entire viewport!',
      ],
      profiled: [
        'Profiled that windup — clean frame window.',
        'Same startup cadence. Reading you at sixty hertz.',
      ],
      phantomFrames: [
        'Four interpolated frames?! You are shipping hallucinations in production!',
      ],
      computeClone: [
        'Spawning compute shader — watch your blindside.',
      ],
      keepAway: [
        'Rolling backward does not fix your frame rate, Jett.',
      ],
    },
    phase2Shock: [
      'Hold on—is that my ray-tracing kernel running on your spine?! At one hundred thirty-five kilowatts?!',
      'Six cooling wings without a driver update?! You are going to melt the skylight!',
    ],
    exhaustedBark: [
      'Draw-call budget... blown.',
      'Thermal throttle... give me a second...',
    ],
    healBark: [
      'Thermal throttle. Give me two seconds.',
      'Flushing the frame buffer.',
    ],
    defeated: [
      'Tell the driver team... revert commit four oh nine...',
      'Fine... but those frames were still interpolated...',
    ],
    chairTakeover: [
      'Hi everyone, Elena from Graphics. Effective immediately, we are cancelling the leather jacket vault, open-sourcing the drivers, and nobody ships synthetic fake frames ever again.',
    ],
  },

  // === PURE-SIM SIGNATURE HOOKS (Zero Three.js / DOM / Math.random) ===
  hooks: {
    /**
     * Initialize Elena's live Frame-Time Profiler, Run-level flags, and blindside orbit.
     */
    onInit(state, ctx) {
      const c = ensureCustomState(state);
      const runNum = (ctx && (ctx.runCount || ctx.runNumber || ctx.run)) || 1;
      c.runNumber = runNum;
      c.computeCloneReady = runNum >= 4;
      c.flankDir = nextRand(ctx, 601) < 0.5 ? 1 : -1;

      // Seed Frame Profiler directly from WorkLinkLearning (Fights 1–5 live VOD memory!)
      // Unseen/withheld moves are intentionally NOT seeded (OOD advantage for clever Bosses!).
      const wl = ctx && (ctx.worklink || ctx.worklinkMemory);
      if (wl) {
        if (wl.attacks instanceof Map) {
          for (const [atkId, rec] of wl.attacks.entries()) {
            if (!rec) continue;
            const seen = rec.timesSeen || 0;
            const avg = rec.avgRelease || 0;
            const variance = rec.releaseVariance ?? 0.15;
            if (seen >= 2 && avg > 0.14) {
              c.frameProfiles[atkId] = {
                samples: seen,
                avgWindup: avg,
                lastWindup: avg,
                locked: variance < 0.16,
                desyncCount: rec.feintedCount || 0,
              };
            }
          }
        } else if (typeof wl.getSnapshot === 'function') {
          const snap = wl.getSnapshot();
          const tracked = (snap && Array.isArray(snap.trackedMoves) && snap.trackedMoves) || [];
          for (const rec of tracked) {
            if (!rec || !rec.id) continue;
            if ((rec.seen || 0) >= 2 && (rec.avgRelease || 0) > 0.14) {
              c.frameProfiles[rec.id] = {
                samples: rec.seen,
                avgWindup: rec.avgRelease,
                lastWindup: rec.avgRelease,
                locked: (rec.confidence || 0) >= 0.45,
                desyncCount: rec.feinted || 0,
              };
            }
          }
        }
      }

      const preLocked = Object.values(c.frameProfiles).filter((p) => p.locked).length;
      setVisualFlag(state, 'confidenceLevel', clamp(0.25 + preLocked * 0.12, 0.25, 0.85));
      setVisualFlag(state, 'customState', null);
    },

    /**
     * Per-tick pure simulation update:
     *  - Tracks Boss HP Thermal-Envelope Push (51%–72% P1 -> aggressive P2 break!)
     *  - Tracks Boss passive keep-away distance -> triggers Shader Shard Volley
     *  - Updates diegetic visualFlags (profiling_glint, shader_ghost, overdraw_vent, p2_kernel_shock)
     *  - Observes Boss active attacks to update Elena's Frame-Time Profiler & 4x Phantom-Frame reaction
     */
    onUpdate(state, worldView, dt, ctx) {
      const c = ensureCustomState(state);
      const safeDt = clamp(dt || 1 / 60, 0, 0.1);
      const boss = worldView && worldView.boss;
      if (!boss) return;

      // Tick internal timers
      if (c.profilingGlintTimer > 0) c.profilingGlintTimer = Math.max(0, c.profilingGlintTimer - safeDt);
      if (c.ghostTrailTimer > 0) c.ghostTrailTimer = Math.max(0, c.ghostTrailTimer - safeDt);
      if (c.overdrawAlertTimer > 0) c.overdrawAlertTimer = Math.max(0, c.overdrawAlertTimer - safeDt);
      if (c.desyncStaggerTimer > 0) c.desyncStaggerTimer = Math.max(0, c.desyncStaggerTimer - safeDt);
      if (c.p2AdaptTimer > 0) c.p2AdaptTimer = Math.max(0, c.p2AdaptTimer - safeDt);
      if (c.calloutCooldown > 0) c.calloutCooldown = Math.max(0, c.calloutCooldown - safeDt);

      c.flankSwapTimer += safeDt;
      if (c.flankSwapTimer >= 3.4) {
        c.flankSwapTimer = 0;
        // Periodically reverse blindside orbit direction so Boss can't blindly spin one way
        if (nextRand(ctx, (worldView.time || 0) * 17 + 6.1) < 0.62) {
          c.flankDir = -c.flankDir;
        }
      }

      const dx = boss.x - state.x;
      const dz = boss.z - state.z;
      const dist = hypot2(dx, dz);
      const bossHpRatio = boss.maxHp > 0 ? boss.hp / boss.maxHp : 1;
      const stamRatio = state.maxStamina > 0 ? state.stamina / state.maxStamina : 1;

      // Track passive keep-away camping (> 7.8m with Boss not actively closing)
      if (dist > 7.8 && !boss.activeAttack) {
        c.keepAwayTimer += safeDt;
      } else {
        c.keepAwayTimer = Math.max(0, c.keepAwayTimer - safeDt * 1.6);
      }

      // 1) Thermal-Envelope Push: In P1 when Boss is 51%..72% HP, Elena aggressively hunts
      //    the Phase 2 break! This naturally achieves the 50–75% P2 trigger rate without cheating.
      c.pushingForPhase2 = boss.phase === 1 && bossHpRatio > 0.505 && bossHpRatio <= 0.72;

      // Sync Phase 2 state even if battle started directly in ?phase=2
      if (boss.phase === 2 && !c.inPhase2Mode) {
        c.inPhase2Mode = true;
        c.p2AdaptTimer = 1.6;
      }

      // 2) Live Frame-Time Profiling of Boss's active attack (purely observational!)
      const activeAtk = boss.activeAttack;
      if (activeAtk) {
        const atkId = getBossAttackId(activeAtk);
        const elapsed = Number(activeAtk.elapsed ?? 0);
        const baseWindup = Number(activeAtk.windupSec ?? activeAtk.windup ?? 0);
        const heldDelay = Number(activeAtk.delayHeldSec ?? 0);
        const windup = baseWindup + heldDelay;
        const startStamp = Math.round(((worldView.time || 0) - elapsed) * 10);
        const atkKey = `${atkId}@${activeAtk.startTime ?? startStamp}`;

        // Special Easter-Egg reaction the first time she witnesses P2 4x Phantom-Frame Gen!
        if (
          !c.seenPhantomFrames &&
          boss.phase === 2 &&
          isPhantomFrameAttack(atkId, activeAtk.name)
        ) {
          c.seenPhantomFrames = true;
          c.calloutCooldown = 3.2;
          emitEvent(ctx, {
            type: 'worklink:adapt',
            reason: 'phantom_frames',
            attackId: atkId,
            attackName: activeAtk.name || '4x Phantom-Frame Gen',
            speakerId: employeeDef.id,
            speakerName: employeeDef.name,
            text: employeeDef.dialogue.combatBarks.phantomFrames[0],
            confidence: 0.72,
            dodgeBoost: 0.14,
          });
        }

        // Record actual windup duration once the swing transitions from windup -> active frames
        const enteredActive = activeAtk.stage === 'ACTIVE' || (windup > 0.14 && elapsed >= windup);
        if (atkId && windup > 0.14 && enteredActive && c.lastSeenAttackInstance !== atkKey) {
          c.lastSeenAttackInstance = atkKey;
          const prof = c.frameProfiles[atkId] || {
            samples: 0,
            avgWindup: windup,
            lastWindup: windup,
            locked: false,
            desyncCount: 0,
          };
          const prevAvg = prof.avgWindup;
          const wasLocked = prof.locked;

          // Detect Conditioning / Delay-Feint Frame-Pacing Desync!
          if (wasLocked && Math.abs(windup - prevAvg) >= 0.22) {
            prof.desyncCount += 1;
            prof.locked = false; // Boss broke her cadence model — she must re-profile!
            prof.avgWindup = prevAvg * 0.5 + windup * 0.5;
            c.desyncStaggerTimer = 0.28;
            if (c.calloutCooldown <= 0) {
              c.calloutCooldown = 3.0;
              c.calloutSeq += 1;
              emitEvent(ctx, {
                type: 'worklink:feinted',
                reason: 'timing_feint',
                attackId: atkId,
                attackName: activeAtk.name || atkId,
                victimId: employeeDef.id,
                victimName: employeeDef.name,
                text: pickLine(employeeDef.dialogue.worklinkLearnLines.feinted, c.calloutSeq),
              });
            }
          } else {
            prof.samples += 1;
            prof.avgWindup =
              prof.samples === 1 ? windup : prof.avgWindup * 0.65 + windup * 0.35;
            if (prof.samples >= 2 && !prof.locked) {
              prof.locked = true;
              c.profilingGlintTimer = 0.85;
              if (c.calloutCooldown <= 0) {
                c.calloutCooldown = 3.2;
                c.calloutSeq += 1;
                const frames = Math.round(prof.avgWindup * 60);
                emitEvent(ctx, {
                  type: 'worklink:adapt',
                  reason: 'delay',
                  attackId: atkId,
                  attackName: activeAtk.name || atkId,
                  speakerId: employeeDef.id,
                  speakerName: employeeDef.name,
                  text: `Profiled ${activeAtk.name || 'that swing'} — ${frames}-frame startup. Rolling clean.`,
                  confidence: clamp(0.45 + prof.samples * 0.14, 0, 0.95),
                  dodgeBoost: 0.18,
                });
              }
            }
          }
          prof.lastWindup = windup;
          c.frameProfiles[atkId] = prof;
        }
      }

      // 3) Track Mipmap Backstep / Shader-Step ghost trail & Overdraw heat shimmer tells
      const curAtkId = state.activeAttack && (state.activeAttack.id || state.activeAttack);
      if (
        curAtkId === 'mipmap_backstep_cut' ||
        curAtkId === 'shader_step_flank' ||
        curAtkId === 'compute_shader_clone'
      ) {
        c.ghostTrailTimer = Math.max(c.ghostTrailTimer, 0.55);
      }
      if (curAtkId === 'render_pass_flurry') {
        c.flurryCommitted = true;
      } else if (c.flurryCommitted && stamRatio < 0.22) {
        // Post-flurry low-stamina thermal overdraw tell!
        c.overdrawAlertTimer = 0.95;
        c.flurryCommitted = false;
      } else if (stamRatio > 0.38) {
        c.flurryCommitted = false;
      }

      // 4) Update visualFlags cleanly for @65 visual-rig.js
      const lockedCount = Object.values(c.frameProfiles).filter((p) => p.locked).length;
      const confidence = clamp(0.2 + lockedCount * 0.18, 0.2, 0.95);
      setVisualFlag(state, 'confidenceLevel', confidence);
      setVisualFlag(state, 'speedGhosts', c.ghostTrailTimer > 0 || state.state === 'roll');
      setVisualFlag(state, 'oodGlitch', c.desyncStaggerTimer > 0);

      let customState = null;
      if (state.state === 'phase2_shock' || c.p2AdaptTimer > 1.1) {
        customState = 'p2_kernel_shock';
      } else if (state.isExhausted || c.overdrawAlertTimer > 0) {
        customState = 'overdraw_vent';
      } else if (curAtkId === 'render_pass_flurry') {
        customState = 'render_pass_flurry';
      } else if (curAtkId === 'compute_shader_clone') {
        customState = 'compute_clone_echo';
      } else if (c.ghostTrailTimer > 0) {
        customState = 'shader_ghost';
      } else if (c.profilingGlintTimer > 0) {
        customState = 'profiling_glint';
      }
      setVisualFlag(state, 'customState', customState);
    },

    /**
     * Signature decision hook:
     *  - Punishes passive keep-away camping with Shader Shard Volley
     *  - Exploits Boss chair blindside with Shader-Step Flank
     *  - Triggers Render-Pass Flurry on juicy recovery windows (especially pushing Boss <50% HP!)
     *  - Uses Mipmap Backstep Cut / Run 4+ Compute-Shader Clone to disengage cleanly
     */
    evaluateCustomAction(state, worldView, ctx) {
      const c = ensureCustomState(state);
      const boss = worldView && worldView.boss;
      if (!boss) return null;

      // Respect stun/exhaustion/heal/phase2 shock states — let ai-brain handle them
      if (
        state.isExhausted ||
        state.isHealing ||
        state.isGrabbed ||
        state.state === 'phase2_shock' ||
        state.state === 'staggered' ||
        state.state === 'guard_broken'
      ) {
        return null;
      }

      // During first 1.6s of Phase 2 adaptation, keep cautious spacing and let Boss shine!
      if (c.p2AdaptTimer > 0) {
        return null;
      }

      const dx = boss.x - state.x;
      const dz = boss.z - state.z;
      const dist = hypot2(dx, dz);
      const stam = state.stamina || 0;
      const maxStam = state.maxStamina || 100;
      const stamRatio = stam / maxStam;

      // Compute angle between Boss's facing direction and vector from Boss -> Elena
      const bossForwardX = Math.sin(boss.yaw || 0);
      const bossForwardZ = Math.cos(boss.yaw || 0);
      const toElenaX = dist > 0.001 ? -dx / dist : 0;
      const toElenaZ = dist > 0.001 ? -dz / dist : 1;
      const dotFront = bossForwardX * toElenaX + bossForwardZ * toElenaZ;
      const isOnBossFlank = dotFront < 0.35; // Side or behind the executive chair!

      const cooldowns = state.moveCooldowns || state.attackCooldowns || {};
      const isReady = (id) => !cooldowns[id] || cooldowns[id] <= 0;

      // 1) Anti-Keep-Away Punish: Boss backing off / stalling > 1.1s at 6.2–16.0m -> Shader Shard Volley!
      if (
        c.keepAwayTimer >= 1.1 &&
        dist >= 6.2 &&
        dist <= 16.0 &&
        stam >= 30 &&
        isReady('shader_shard_volley')
      ) {
        c.keepAwayTimer = 0.25;
        if (c.calloutCooldown <= 0 && nextRand(ctx, (worldView.time || 0) * 11) < 0.35) {
          c.calloutCooldown = 4.0;
          emitEvent(ctx, {
            type: 'employee:state',
            subtype: 'callout',
            employeeId: employeeDef.id,
            employeeName: employeeDef.name,
            x: state.x,
            z: state.z,
            detail: employeeDef.dialogue.combatBarks.keepAway[0],
          });
        }
        return { type: 'attack', attackId: 'shader_shard_volley' };
      }

      // 2) Signature Render-Pass Flurry (4-Hit Burst):
      //    Triggered on Boss recovery (>=0.28s) OR flank openings OR post-roll punish!
      //    Drives sloppy Bosses cleanly across 50% HP into Phase 2, while exposing Elena
      //    to Overdraw / hyper-armor trades if the Boss reads her commitment!
      const recoveryRem = boss.recoveryRemaining || 0;
      const postRollWindow = (state.postRollPunishTimer || 0) > 0;
      const juicyOpening = (boss.isRecovering && recoveryRem >= 0.28) || postRollWindow;
      const pushOpening = (c.pushingForPhase2 || isOnBossFlank) && !boss.activeAttack;

      if (
        dist <= 4.3 &&
        (juicyOpening || pushOpening) &&
        stam >= (c.pushingForPhase2 ? 36 : 44) &&
        isReady('render_pass_flurry')
      ) {
        const rollChance = c.pushingForPhase2 ? 0.86 : juicyOpening ? 0.72 : c.inPhase2Mode ? 0.45 : 0.60;
        if (nextRand(ctx, (worldView.time || 0) * 23 + 3.7) < rollChance) {
          if (c.calloutCooldown <= 0) {
            c.calloutCooldown = 3.5;
            c.calloutSeq += 1;
            emitEvent(ctx, {
              type: 'employee:state',
              subtype: 'callout',
              employeeId: employeeDef.id,
              employeeName: employeeDef.name,
              x: state.x,
              z: state.z,
              detail: pickLine(employeeDef.dialogue.combatBarks.flurry, c.calloutSeq),
            });
          }
          return { type: 'attack', attackId: 'render_pass_flurry' };
        }
      }

      // 3) Run 4+ Alt Build ("Compute-Shader Clones"):
      //    When Boss recovers or winds up close after Elena's poke, hop back dropping a delayed echo!
      if (
        c.computeCloneReady &&
        dist >= 2.1 &&
        dist <= 5.6 &&
        stam >= 46 &&
        isReady('compute_shader_clone') &&
        !boss.isRecovering &&
        nextRand(ctx, (worldView.time || 0) * 31 + 1.3) < 0.28
      ) {
        c.ghostTrailTimer = 0.65;
        if (c.calloutCooldown <= 0) {
          c.calloutCooldown = 4.2;
          emitEvent(ctx, {
            type: 'employee:state',
            subtype: 'callout',
            employeeId: employeeDef.id,
            employeeName: employeeDef.name,
            x: state.x,
            z: state.z,
            detail: employeeDef.dialogue.combatBarks.computeClone[0],
          });
        }
        return { type: 'attack', attackId: 'compute_shader_clone' };
      }

      // 4) Shader-Step Flank Slash:
      //    Exploits Jett's slow rolly-chair turn rate from 3.2–6.4m when Boss finishes a swing or faces away!
      if (
        dist >= 3.1 &&
        dist <= 6.5 &&
        stamRatio >= 0.40 &&
        isReady('shader_step_flank') &&
        (boss.isRecovering || isOnBossFlank) &&
        !boss.activeAttack
      ) {
        const flankChance = c.inPhase2Mode ? 0.36 : 0.54;
        if (nextRand(ctx, (worldView.time || 0) * 19 + 9.2) < flankChance) {
          c.ghostTrailTimer = 0.5;
          return { type: 'attack', attackId: 'shader_step_flank' };
        }
      }

      // 5) Mipmap Backstep Cut:
      //    In Phase 2 (or after closing tight <2.9m with medium stamina), nick and disengage cleanly
      //    leaving a cyan wireframe ghost — avoids trading with Mercer's massive P2 close-range AoEs!
      if (
        dist <= 3.1 &&
        stamRatio >= 0.30 &&
        stamRatio <= 0.58 &&
        isReady('mipmap_backstep_cut') &&
        !boss.activeAttack &&
        nextRand(ctx, (worldView.time || 0) * 29 + 5.1) < (c.inPhase2Mode ? 0.58 : 0.34)
      ) {
        c.ghostTrailTimer = 0.60;
        return { type: 'attack', attackId: 'mipmap_backstep_cut' };
      }

      return null;
    },

    /**
     * Frame-Profiled Reaction Hook (strictly called AFTER human reactionDelayMs by ai-brain.js —
     * ZERO frame-0 input reading!):
     *  - If Elena has profiled this attack (`locked === true`), she computes her roll delay from
     *    her remembered frame count (`prof.avgWindup`).
     *  - If Boss conditioned her and NOW delays longer than `prof.avgWindup`, she rolls EARLY on
     *    her profiled cadence -> genuine Boss-earned ROLL-CATCH!
     *  - Otherwise rolls sharply *into/past* Boss's blindside flank rather than rolling backward!
     */
    onBossCue(state, cue, worklink, ctx) {
      const c = ensureCustomState(state);
      if (!cue || state.isExhausted) return null;

      const atkId = cue.attackId || cue.id || cue.name || null;
      const prof = atkId ? c.frameProfiles[atkId] : null;
      const apparentWindup = cue.apparentWindup || cue.windup || 0.5;
      const simTime = (ctx && ctx.time) || state.time || 0;
      // CRITICAL TIMING MATH: ai-brain calls onBossCue AFTER perceptionDelay (~0.205s) has already elapsed!
      // Subtract elapsedSinceStart so `delay` schedules the roll relative to NOW, centering i-frames on impact!
      const elapsedSinceStart =
        Number.isFinite(cue.startedAt) ? Math.max(0, simTime - cue.startedAt) : 0.205;

      // Query shared WorkLinkLearning intel if available (strictly observational!)
      const intel =
        atkId && worklink && typeof worklink.getAttackIntel === 'function'
          ? worklink.getAttackIntel(atkId, employeeDef.ai.learningWeight, simTime)
          : null;

      // Calculate directional flank roll vector relative to Boss position
      const originX = (cue.origin && cue.origin.x) ?? cue.originX ?? (cue.dangerOrigin && cue.dangerOrigin.x) ?? 0;
      const originZ = (cue.origin && cue.origin.z) ?? cue.originZ ?? (cue.dangerOrigin && cue.dangerOrigin.z) ?? 0;
      const toBossAngle = Math.atan2(originX - state.x, originZ - state.z);

      // Pick smart roll angle based on WorkLink knownSafeZone (anti-spam!)
      let flankAngleOffset = 1.08; // Default: diagonal forward-flank (~62 deg) into chair blindside
      if (intel && intel.knownSafeZone === 'behind') {
        flankAngleOffset = 0.72;   // Tight roll THROUGH the frontal swing straight behind the chair!
      } else if (intel && intel.knownSafeZone === 'out_of_range') {
        flankAngleOffset = 2.45;   // Crisp diagonal-back escape out of short-radius AoE
      } else if (intel && intel.knownSafeZone === 'lateral_roll') {
        flankAngleOffset = 1.48;   // Perpendicular side-roll out of beams / grabs
      }
      const flankRollYaw = wrapAngle(toBossAngle + c.flankDir * flankAngleOffset);
      const dir = { x: Math.sin(flankRollYaw), z: Math.cos(flankRollYaw) };

      // Against P2 4x Phantom-Frame Gen, once seen, roll wider laterally to clear interpolated echoes
      if (c.seenPhantomFrames && isPhantomFrameAttack(atkId, cue.name)) {
        const wideYaw = wrapAngle(toBossAngle + c.flankDir * 1.42);
        const rem = Math.max(0, apparentWindup - elapsedSinceStart - 0.16);
        return {
          overrideResponse: 'roll',
          dir: { x: Math.sin(wideYaw), z: Math.cos(wideYaw) },
          delay: clamp(rem, 0.0, 0.72),
        };
      }

      // Unseen / OOD move: Elena has ZERO frame profile yet -> fall back to natural human
      // visual read (naiveWindupGuess), rewarding Bosses who withhold secret attacks!
      if (intel && intel.isOOD && !(prof && prof.locked)) {
        return null;
      }

      // Anti-Spam Counter: Boss looped the same move >=3x -> Elena reads the safe pocket cleanly!
      if (intel && intel.isSpamAlert && intel.expectedRelease) {
        c.profilingGlintTimer = Math.max(c.profilingGlintTimer, 0.55);
        const delayFromNow = clamp(intel.expectedRelease - elapsedSinceStart - 0.16, 0.0, 0.85);
        return {
          overrideResponse: 'roll',
          dir,
          delay: delayFromNow,
        };
      }

      // If Elena has locked a Frame Profile (or WorkLink conditioned read) on this attack,
      // she commits to her profiled frame count!
      // -> Repeated identical cadence: crisp, formidable Soulslike dodge centered on impact!
      // -> Boss breaks cadence (holds longer / releases early): rolls on OLD timing -> ROLL-CATCH!
      const learnedWindup =
        (prof && prof.locked && prof.avgWindup > 0.15 ? prof.avgWindup : null) ??
        (intel && intel.isConditioned && intel.expectedRelease > 0.15 ? intel.expectedRelease : null);

      if (learnedWindup !== null) {
        c.profilingGlintTimer = Math.max(c.profilingGlintTimer, 0.45);
        const delayFromNow = clamp(learnedWindup - elapsedSinceStart - 0.16, 0.0, 0.85);
        c.lastCueAttackId = atkId;
        c.lastCueWindup = learnedWindup;
        return {
          overrideResponse: 'roll',
          dir,
          delay: delayFromNow,
        };
      }

      return null;
    },

    /**
     * React cleanly to taking damage:
     *  - If hit during a roll recovery (roll-caught by a delayed hold!), wipe profile lock
     *    on that attack so the Boss's mind-game visibly pays off!
     */
    onTakeDamage(state, hitInfo, ctx) {
      const c = ensureCustomState(state);
      const atkId = hitInfo && (hitInfo.attackId || hitInfo.id || null);

      if (hitInfo && (hitInfo.isRollCatch || hitInfo.wasCounterHit || state.state === 'roll')) {
        if (atkId && c.frameProfiles[atkId]) {
          c.frameProfiles[atkId].locked = false;
          c.frameProfiles[atkId].desyncCount += 1;
        }
        c.desyncStaggerTimer = 0.35;
        // Swap flank direction after eating a roll-catch so she adapts organically
        c.flankDir = -c.flankDir;
      }

      // If interrupted out of Render-Pass Flurry, show Overdraw shimmer
      if (c.flurryCommitted) {
        c.overdrawAlertTimer = 0.75;
        c.flurryCommitted = false;
      }
    },

    /**
     * When Elena lands a hit on Jett, briefly swap flank pressure or queue disengage feel.
     */
    onDealDamage(state, hitInfo, ctx) {
      const c = ensureCustomState(state);
      if (hitInfo && hitInfo.attackId === 'mipmap_backstep_cut') {
        c.ghostTrailTimer = 0.65;
      }
    },

    /**
     * If Boss cleaves/destroys one of Elena's Run 4+ Compute-Shader Clones, emit crisp feedback!
     */
    onHazardDestroyed(state, hazard, ctx) {
      const c = ensureCustomState(state);
      if (hazard && hazard.kind === 'compute_clone') {
        c.desyncStaggerTimer = Math.max(c.desyncStaggerTimer, 0.18);
      }
    },

    /**
     * UNFORGETTABLE FIRST PHASE 2 MOMENT:
     * Elena recognizes her own PrismTrace ray-tracing kernel running on Mercer's six cooling wings!
     * She takes a dramatic beat of calibrated awe, widens her orbit for P2, and prepares to survive.
     */
    onPhase2Shift(state, worldView, ctx) {
      const c = ensureCustomState(state);
      c.inPhase2Mode = true;
      c.p2AdaptTimer = 2.1; // Gives player 2s to revel in Phase 2 spectacle before she rallies!
      c.pushingForPhase2 = false;
      c.calloutCooldown = 3.5;

      // Clear P1 frame profiles — Phase 2 is a brand-new body & moveset she must learn fresh!
      c.frameProfiles = {};

      setVisualFlag(state, 'phase2Shock', true);
      setVisualFlag(state, 'customState', 'p2_kernel_shock');

      emitEvent(ctx, {
        type: 'employee:state',
        subtype: 'phase2_shock',
        employeeId: employeeDef.id,
        employeeName: employeeDef.name,
        x: state.x,
        z: state.z,
        detail: employeeDef.dialogue.phase2Shock[0],
      });
    },
  },
};

export default employeeDef;
