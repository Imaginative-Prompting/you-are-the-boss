/**
 * WorkLink "Organizer Privileges" Combat System
 * ---------------------------------------------
 * Owner: Session 7 (@research — Unexpected AAA Feature)
 * 100% Pure Headless ES2022 (ZERO Three.js, ZERO DOM/window, deterministic).
 *
 * You are literally the ORGANIZER of the WorkLink All-Hands call!
 * Three tactile, high-risk/high-reward call-organizer powers that directly interact
 * with WorkLink Live Call-Learning, Employee psychology, Overclock economy, and
 * live WorkLink chat reactions:
 *
 *  [1 / D-Pad Left]  MUTE ALL (8.5s active, 26s CD)
 *    - Silences watching coworkers: FREEZES WorkLink Call-Learning accrual and
 *      suppresses active employee learned-adaptation bonus by 60%.
 *    - Run 5+ / Admin veterans (Darius, Sora, Maren) force-unmute after 4.5s!
 *
 *  [2 / D-Pad Up]    SHARE KEYNOTE SLIDE (4.5s active, 22s CD)
 *    - Hijacks the WorkLink stage & Penthouse Jumbotron with an absurd Axis-Less
 *      KeyPulse slide (5 rotating corporate parodies).
 *    - Adds +90ms visual hesitation for 3.0s (non-apex), disrupts neutral heal
 *      retreat positioning, boosts Boss's next attack Overclock gain +35%, and
 *      pings $VRDT Market Engine if present!
 *
 *  [3 / D-Pad Right] ● REC RECORD MEETING (Toggleable Soulslike "Bell Demon" Wager)
 *    - Risk: Employees learn 1.5x faster on WorkLink (+0.12 adaptation pressure).
 *    - Reward: Boss earns +30% Overclock charge & +15% faster Heat cooling!
 *    - Beating Maren (#10) or Kyle (#13) while recording >=75% of the fight
 *      unlocks secret achievement "Put It On The Record"!
 */

import { EVENTS } from '../contracts/events.js';

export const ORGANIZER_EVENTS = Object.freeze({
  MUTE_START: 'organizer:mute:start',
  MUTE_OVERRIDE: 'organizer:mute:override',
  MUTE_END: 'organizer:mute:end',
  SLIDE_START: 'organizer:slide:start',
  SLIDE_END: 'organizer:slide:end',
  RECORD_TOGGLED: 'organizer:record:toggled',
  STATE_UPDATED: 'organizer:state:updated',
});

export const ORGANIZER_CONFIG = Object.freeze({
  muteDurationSec: 8.5,
  muteCooldownSec: 26.0,
  muteAdminOverrideSec: 4.5,
  muteAdaptationSuppression: 0.60, // slashes active call-learning adaptation by 60%
  slideDurationSec: 4.5,
  slideCooldownSec: 22.0,
  slideHesitationSec: 3.0,
  slideHesitationBonusMs: 90,
  slideNextOverclockMult: 1.35,
  recordDebounceSec: 0.75,
  recordLearningMult: 1.50,
  recordOverclockGainMult: 1.30,
  recordHeatCoolMult: 1.15,
  recordAchievementMinRatio: 0.75,
});

export const KEYNOTE_SLIDES = Object.freeze([
  {
    id: 'hockey_stick',
    kicker: 'KEYPULSE Q4 BENCHMARK',
    title: '1,000× REAL-TIME PERFORMANCE*',
    subtitle: 'VERDANT SILICON vs. LEGACY COMPETITORS',
    footnote: '*Measured with 4x Phantom-Frame Gen, zero Y-axis, and executive optimism.',
    kind: 'hockey_stick',
    chatGroan: 'Notice there are STILL zero numbers on the Y-axis!',
    bossQuip: 'Look at that slope. Pure architectural destiny.',
  },
  {
    id: 'flat_org',
    kicker: 'OPERATIONAL VELOCITY',
    title: '60 DIRECT REPORTS · ZERO 1-ON-1s',
    subtitle: 'INFORMATION TRAVELS AT THE SPEED OF LIGHT',
    footnote: '*Send T5T by Friday. Actually, never mind — you are off the payroll.',
    kind: 'flat_org',
    chatGroan: 'He literally just screen-shared our org chart mid-duel!',
    bossQuip: 'Flat structure! Maximum accountability! Minimum headcount!',
  },
  {
    id: 'buy_more',
    kicker: 'ECONOMICS OF COMPUTE',
    title: 'THE MORE YOU BUY, THE MORE YOU SAVE',
    subtitle: 'INFINITE RETURN ON SILICON EXPENDITURE',
    footnote: '*Financial projections rendered in real time by PrismVerse.',
    kind: 'buy_more',
    chatGroan: 'That math violates conservation of money AND thermodynamics.',
    bossQuip: 'Basic math! Spend ten trillion, save infinity!',
  },
  {
    id: 'headcount_opt',
    kicker: 'FISCAL DISCIPLINE',
    title: '100% HEADCOUNT REDUCTION → ∞ MARGIN',
    subtitle: 'REVENUE PER EMPLOYEE APPROACHING SINGULARITY',
    footnote: '*Denominator successfully approaching one.',
    kind: 'headcount_opt',
    chatGroan: 'He put our layoff ratio on a gradient slide?!',
    bossQuip: 'Zero payroll overhead! Wall Street is weeping with joy!',
  },
  {
    id: 'digital_twin',
    kicker: 'PRISMVERSE LIVE DEMO',
    title: 'THIS PENTHOUSE IS 100% SIMULATED',
    subtitle: 'EVERY CHAIR DRIFT IS RAY-TRACED IN REAL TIME',
    footnote: '*Including your severance package.',
    kind: 'digital_twin',
    chatGroan: 'Did he just flash a wireframe benchmark slide in my eyes?!',
    bossQuip: 'See? It just works.',
  },
]);

const MUTE_CHAT_GAGS = [
  'is speaking while muted...',
  'raised a hand frantically (mic locked by Organizer).',
  'tried to unmute — "Only the Organizer can unmute attendees."',
  'Wait, he MUTED ALL of us?! Type the delay timing in chat!!',
  'Muting the call during a boss fight has to violate labor law.',
];

const ADMIN_UNMUTE_IDS = new Set([
  'emp-07-darius', 'emp_07_darius',
  'emp-08-sora', 'emp_08_sora',
  'emp-10-maren', 'emp_10_maren',
]);

const ADMIN_UNMUTE_LINES = {
  darius: 'Nice try, Jett — Zero-Trust root token still active. Call UNMUTED.',
  sora: 'Forgot to revoke my WorkLink admin scopes. Unmuting the squad!',
  maren: 'I wrote WorkLink v0.1 in 2011. You cannot mute a Co-Founder.',
};

function normalizeEmpKey(empId) {
  const s = String(empId || '').toLowerCase();
  if (s.includes('darius')) return 'darius';
  if (s.includes('sora')) return 'sora';
  if (s.includes('maren')) return 'maren';
  if (s.includes('kyle')) return 'kyle';
  return s;
}

/**
 * Create the pure headless WorkLink Organizer Privileges controller.
 *
 * @param {object} [opts]
 * @param {import('../contracts/events.js').EventBus | null} [opts.eventBus]
 * @param {any} [opts.worklinkLearning]
 * @param {any} [opts.marketEngine]
 * @param {() => { simTime?: number, runNumber?: number, gameState?: string, boss?: any, employee?: any, watchingNames?: string[] }} [opts.getContext]
 */
export function createOrganizerPrivileges(opts = {}) {
  const bus = opts.eventBus || null;
  let learning = opts.worklinkLearning || null;
  let marketEngine = opts.marketEngine || null;
  const getContext = typeof opts.getContext === 'function' ? opts.getContext : () => ({});

  const state = {
    // Mute All
    muteRemainingSec: 0,
    muteCooldownSec: 0,
    muteElapsedSec: 0,
    muteAdminOverrideTriggered: false,
    muteGagTimer: 0,
    muteGagIdx: 0,
    mutesUsedThisFight: 0,
    totalMutesUsed: 0,

    // Share Keynote Slide
    slideRemainingSec: 0,
    slideCooldownSec: 0,
    slideHesitationRemainingSec: 0,
    activeSlide: null,
    slideIndex: 0,
    slideBoostPending: false,
    slidesUsedThisFight: 0,
    slideInterruptsLanded: 0,

    // Record Meeting (Toggleable Hard-Mode Wager)
    recording: false,
    recordDebounceSec: 0,
    recordSessionSec: 0,
    recordActiveFightSec: 0,
    totalFightSec: 0,

    // Internal tracking
    simTime: 0,
    achievementsUnlocked: new Set(),
    wrappedLearning: false,
  };

  function emit(name, payload) {
    if (bus && typeof bus.emit === 'function') {
      bus.emit(name, payload);
    }
  }

  function pushChat(speakerName, role, text, tag = 'ORGANIZER') {
    emit(EVENTS.WORKLINK_CHAT_MSG, {
      speakerId: 'worklink_organizer',
      speakerName,
      role,
      text,
      tag,
    });
  }

  function unlockAchievement(id, title, desc) {
    if (state.achievementsUnlocked.has(id)) return;
    state.achievementsUnlocked.add(id);
    emit(EVENTS.ACHIEVEMENT_UNLOCKED, { id, title, desc });
  }

  function shockMarket(deltaT, headline, sentiment, tag, ratingPts = 15) {
    if (marketEngine && typeof marketEngine.applyExternalShock === 'function') {
      try {
        marketEngine.applyExternalShock(deltaT, headline, sentiment, tag, ratingPts);
      } catch (_) {
        // optional integration
      }
    }
  }

  /**
   * Non-invasively wrap WorkLinkLearning.observeTelegraph & getAttackAdvice
   * so Mute All genuinely freezes call learning and Record Meeting accelerates it 1.5x!
   */
  function attachWorkLinkLearning(wl) {
    if (!wl || wl.__organizerWrapped) {
      learning = wl || learning;
      return;
    }
    learning = wl;
    wl.__organizerWrapped = true;
    state.wrappedLearning = true;

    if (typeof wl.observeTelegraph === 'function') {
      const origObserve = wl.observeTelegraph.bind(wl);
      wl.observeTelegraph = (cue, simTime, activeEmp, watchingEmps) => {
        if (state.muteRemainingSec > 0) {
          // Watching coworkers are muted — they cannot broadcast timing callouts or boost spam intel!
          return [];
        }
        const events = origObserve(cue, simTime, activeEmp, watchingEmps);
        // If Recording ON ("Bell Demon" wager), employees learn 50% faster from the live VOD!
        if (state.recording && cue && cue.attackId && wl.attacks && wl.attacks.has(cue.attackId)) {
          const rec = wl.attacks.get(cue.attackId);
          rec.confidence = Math.min(0.99, (rec.confidence || 0) * ORGANIZER_CONFIG.recordLearningMult);
          if (wl.counterBonusByAttack) {
            wl.counterBonusByAttack[cue.attackId] = Number(
              Math.min(0.48, (wl.counterBonusByAttack[cue.attackId] || 0) * 1.35 + 0.05).toFixed(3)
            );
          }
        }
        return events;
      };
    }

    if (typeof wl.getAttackAdvice === 'function') {
      const origAdvice = wl.getAttackAdvice.bind(wl);
      wl.getAttackAdvice = (...args) => {
        const res = origAdvice(...args);
        if (!res || typeof res !== 'object') return res;
        if (state.muteRemainingSec > 0) {
          const keep = 1 - ORGANIZER_CONFIG.muteAdaptationSuppression;
          return {
            ...res,
            confidence: (res.confidence || 0) * keep,
            dodgeBoost: (res.dodgeBoost || 0) * keep,
            isSpammed: false,
            mutedByOrganizer: true,
          };
        }
        if (state.recording) {
          return {
            ...res,
            confidence: Math.min(0.99, (res.confidence || 0) * ORGANIZER_CONFIG.recordLearningMult),
            dodgeBoost: Math.min(0.48, (res.dodgeBoost || 0) * 1.35 + 0.04),
            recordedMeeting: true,
          };
        }
        return res;
      };
    }
  }

  if (learning) attachWorkLinkLearning(learning);

  /**
   * [1 / D-Pad Left] Activate MUTE ALL.
   */
  function triggerMuteAll(ctxOverride = null) {
    if (state.muteRemainingSec > 0 || state.muteCooldownSec > 0) {
      return { ok: false, reason: state.muteRemainingSec > 0 ? 'already_active' : 'cooldown' };
    }
    const ctx = ctxOverride || getContext() || {};
    state.muteRemainingSec = ORGANIZER_CONFIG.muteDurationSec;
    state.muteCooldownSec = ORGANIZER_CONFIG.muteCooldownSec;
    state.muteElapsedSec = 0;
    state.muteAdminOverrideTriggered = false;
    state.muteGagTimer = 1.6;
    state.mutesUsedThisFight += 1;
    state.totalMutesUsed += 1;

    emit(ORGANIZER_EVENTS.MUTE_START, {
      durationSec: ORGANIZER_CONFIG.muteDurationSec,
      cooldownSec: ORGANIZER_CONFIG.muteCooldownSec,
      suppression: ORGANIZER_CONFIG.muteAdaptationSuppression,
    });
    emit(EVENTS.SFX_TRIGGER, { id: 'worklink_mute_all', volume: 0.75, pitch: 1.0 });
    pushChat('WorkLink System', 'Organizer Action', 'Jett Mercer muted all attendees. Call-learning suspended.', 'MUTED');
    shockMarket(0.08, 'EXECUTIVE DISCIPLINE: ALL-HANDS MIC LOCK ENGAGED', 'bullish', 'MUTE_ALL', 10);

    // Subtle visual bark if Boss is idle/fighting
    if (ctx.employee?.name) {
      emit(EVENTS.WORKLINK_TILE_STATE, { employeeId: ctx.employee.id, status: 'shocked' });
    }
    return { ok: true, durationSec: ORGANIZER_CONFIG.muteDurationSec };
  }

  /**
   * [2 / D-Pad Down] Activate SHARE KEYNOTE SLIDE.
   */
  function triggerShareSlide(ctxOverride = null) {
    if (state.slideRemainingSec > 0 || state.slideCooldownSec > 0) {
      return { ok: false, reason: state.slideRemainingSec > 0 ? 'already_active' : 'cooldown' };
    }
    const ctx = ctxOverride || getContext() || {};
    const slide = KEYNOTE_SLIDES[state.slideIndex % KEYNOTE_SLIDES.length];
    state.slideIndex += 1;
    state.activeSlide = slide;
    state.slideRemainingSec = ORGANIZER_CONFIG.slideDurationSec;
    state.slideCooldownSec = ORGANIZER_CONFIG.slideCooldownSec;
    state.slideHesitationRemainingSec = ORGANIZER_CONFIG.slideHesitationSec;
    state.slideBoostPending = true;
    state.slidesUsedThisFight += 1;

    // Mechanical payoff: interrupt careless neutral heal-retreat spacing!
    let interruptedHealRetreat = false;
    const emp = ctx.employee;
    if (emp && (emp.actionState === 'HEAL_RETREAT' || emp.state === 'heal_retreat')) {
      interruptedHealRetreat = true;
      state.slideInterruptsLanded += 1;
      if (typeof emp.stateTimer === 'number') {
        emp.stateTimer = Math.max(emp.stateTimer, 0.45);
      }
      if (emp.aiMemory && typeof emp.aiMemory === 'object') {
        emp.aiMemory.slideHesitationUntil = state.simTime + ORGANIZER_CONFIG.slideHesitationSec;
      }
    }

    emit(ORGANIZER_EVENTS.SLIDE_START, {
      slide,
      durationSec: ORGANIZER_CONFIG.slideDurationSec,
      hesitationBonusMs: ORGANIZER_CONFIG.slideHesitationBonusMs,
      interruptedHealRetreat,
    });
    emit(EVENTS.SFX_TRIGGER, { id: 'worklink_slide_flash', volume: 0.72, pitch: 1.05 });
    emit(EVENTS.CAMERA_TRAUMA, { amount: 0.12, fovKick: 1.5 });
    pushChat('Jett Mercer', 'Founder & CEO', `Presenting: "${slide.title}" — ${slide.bossQuip}`, 'SLIDE');
    pushChat(emp?.name || 'WorkLink Attendee', emp?.title || 'Attendee', slide.chatGroan, 'CHAT');
    shockMarket(0.18, `KEYPULSE SLIDE FLASH: ${slide.title}`, 'bullish', 'SLIDE_SHARE', 22);

    if (interruptedHealRetreat) {
      unlockAchievement(
        'no_yaxis_needed',
        'No Y-Axis Needed',
        'Disrupted an employee heal-retreat with a blinding Axis-Less Keynote Slide.'
      );
    }

    return { ok: true, slide, interruptedHealRetreat };
  }

  /**
   * [3 / D-Pad Right] Toggle ● REC RECORD MEETING (Soulslike Risk/Reward Wager).
   */
  function toggleRecording(forceValue = null) {
    if (forceValue === null && state.recordDebounceSec > 0) {
      return { ok: false, reason: 'debounce', recording: state.recording };
    }
    const next = forceValue === null ? !state.recording : Boolean(forceValue);
    if (next === state.recording) return { ok: true, recording: state.recording };

    state.recording = next;
    state.recordDebounceSec = ORGANIZER_CONFIG.recordDebounceSec;
    if (next) state.recordSessionSec = 0;

    emit(ORGANIZER_EVENTS.RECORD_TOGGLED, {
      recording: state.recording,
      learningMult: state.recording ? ORGANIZER_CONFIG.recordLearningMult : 1.0,
      overclockGainMult: state.recording ? ORGANIZER_CONFIG.recordOverclockGainMult : 1.0,
      heatCoolMult: state.recording ? ORGANIZER_CONFIG.recordHeatCoolMult : 1.0,
    });
    emit(EVENTS.SFX_TRIGGER, { id: state.recording ? 'worklink_rec_on' : 'worklink_rec_off', volume: 0.65, pitch: 1.0 });

    if (state.recording) {
      pushChat(
        'WorkLink System',
        'Compliance Notice',
        '● Recording started. Attendees now learn 1.5× faster (+30% Boss Overclock, +15% Cooling).',
        'REC'
      );
      shockMarket(0.12, 'RADICAL TRANSPARENCY: CEO RECORDS LIVE LAYOFF DUEL', 'bullish', 'REC_ON', 15);
    } else {
      pushChat('WorkLink System', 'Compliance Notice', 'Recording stopped and saved to PrismDrive.', 'REC');
    }

    return { ok: true, recording: state.recording };
  }

  /**
   * Fixed 60Hz (or render dt) update tick.
   */
  function update(dt, ctxOverride = null) {
    if (!(dt > 0)) return;
    const clampedDt = Math.min(dt, 0.1);
    state.simTime += clampedDt;
    const ctx = ctxOverride || getContext() || {};
    const inFight = !ctx.gameState || ctx.gameState === 'FIGHTING' || ctx.gameState === 'FIGHT';

    if (state.recordDebounceSec > 0) {
      state.recordDebounceSec = Math.max(0, state.recordDebounceSec - clampedDt);
    }

    // Track recording wager uptime during combat
    if (inFight) {
      state.totalFightSec += clampedDt;
      if (state.recording) {
        state.recordSessionSec += clampedDt;
        state.recordActiveFightSec += clampedDt;
      }
    }

    // Mute All timer & Run 5+ Admin Unmute counter-play
    if (state.muteRemainingSec > 0) {
      state.muteRemainingSec = Math.max(0, state.muteRemainingSec - clampedDt);
      state.muteElapsedSec += clampedDt;
      state.muteGagTimer -= clampedDt;

      // Run 5+ or Admin Veteran forces early unmute!
      const empId = ctx.employee?.id || '';
      const runNum = Number(ctx.runNumber ?? 1);
      const canForceUnmute =
        !state.muteAdminOverrideTriggered &&
        state.muteElapsedSec >= ORGANIZER_CONFIG.muteAdminOverrideSec &&
        (runNum >= 5 || ADMIN_UNMUTE_IDS.has(empId)) &&
        ADMIN_UNMUTE_IDS.has(empId);

      if (canForceUnmute) {
        state.muteAdminOverrideTriggered = true;
        state.muteRemainingSec = 0;
        const empKey = normalizeEmpKey(empId);
        const line = ADMIN_UNMUTE_LINES[empKey] || 'Admin permissions restored — call UNMUTED!';
        emit(ORGANIZER_EVENTS.MUTE_OVERRIDE, {
          employeeId: empId,
          employeeName: ctx.employee?.name || empKey,
          text: line,
        });
        pushChat(ctx.employee?.name || 'Admin', ctx.employee?.title || 'Staff', line, 'UNMUTED');
        shockMarket(-0.10, 'IT GOVERNANCE ALERT: ATTENDEE OVERRODE ORGANIZER MUTE', 'bearish', 'UNMUTE', -12);
      } else if (state.muteGagTimer <= 0 && state.muteRemainingSec > 1.0) {
        state.muteGagTimer = 2.8;
        const names = Array.isArray(ctx.watchingNames) && ctx.watchingNames.length > 0
          ? ctx.watchingNames
          : ['Priya', 'Toby', 'Elena', 'Sora', 'Gideon'];
        const speaker = names[state.muteGagIdx % names.length];
        const gag = MUTE_CHAT_GAGS[state.muteGagIdx % MUTE_CHAT_GAGS.length];
        state.muteGagIdx += 1;
        const text = gag.startsWith('is ') || gag.startsWith('raised ') || gag.startsWith('tried ')
          ? `${speaker} ${gag}`
          : gag;
        pushChat(speaker, 'Muted Attendee', text, 'MUTED');
      }

      if (state.muteRemainingSec === 0) {
        emit(ORGANIZER_EVENTS.MUTE_END, { overridden: state.muteAdminOverrideTriggered });
      }
    }

    if (state.muteCooldownSec > 0) {
      state.muteCooldownSec = Math.max(0, state.muteCooldownSec - clampedDt);
    }

    // Share Slide timer
    if (state.slideRemainingSec > 0) {
      state.slideRemainingSec = Math.max(0, state.slideRemainingSec - clampedDt);
      if (state.slideRemainingSec === 0) {
        const finished = state.activeSlide;
        state.activeSlide = null;
        emit(ORGANIZER_EVENTS.SLIDE_END, { slide: finished });
      }
    }
    if (state.slideHesitationRemainingSec > 0) {
      state.slideHesitationRemainingSec = Math.max(0, state.slideHesitationRemainingSec - clampedDt);
    }
    if (state.slideCooldownSec > 0) {
      state.slideCooldownSec = Math.max(0, state.slideCooldownSec - clampedDt);
    }
  }

  /**
   * Active combat modifiers queried by BossController / GameEngine / AIBrain.
   */
  function getCombatModifiers() {
    const muteActive = state.muteRemainingSec > 0;
    const slideActive = state.slideRemainingSec > 0;
    const hesitationActive = state.slideHesitationRemainingSec > 0;

    let overclockGainMult = state.recording ? ORGANIZER_CONFIG.recordOverclockGainMult : 1.0;
    if (state.slideBoostPending) {
      overclockGainMult *= ORGANIZER_CONFIG.slideNextOverclockMult;
    }

    return {
      muteActive,
      slideActive,
      recording: state.recording,
      learningRateMult: muteActive ? 0.0 : state.recording ? ORGANIZER_CONFIG.recordLearningMult : 1.0,
      adaptationSuppression: muteActive ? ORGANIZER_CONFIG.muteAdaptationSuppression : 0.0,
      employeeReactionPenaltyMs: hesitationActive ? ORGANIZER_CONFIG.slideHesitationBonusMs : 0,
      overclockGainMult: Number(overclockGainMult.toFixed(3)),
      heatCoolMult: state.recording ? ORGANIZER_CONFIG.recordHeatCoolMult : 1.0,
    };
  }

  /**
   * Consume the one-shot Slide Overclock boost when Boss connects a hit.
   */
  function consumeSlideBoost(isRollCatch = false) {
    if (!state.slideBoostPending) return 1.0;
    state.slideBoostPending = false;
    if (isRollCatch && state.slideRemainingSec > 0) {
      unlockAchievement(
        'no_yaxis_needed',
        'No Y-Axis Needed',
        'Landed a Roll-Catch while blinding the call with an Axis-Less Keynote Slide.'
      );
    }
    return ORGANIZER_CONFIG.slideNextOverclockMult;
  }

  // Subscribe to canonical EventBus lifecycle if provided
  const unsubs = [];
  if (bus && typeof bus.on === 'function') {
    unsubs.push(
      bus.on(EVENTS.EMP_HIT, (payload) => {
        if (state.slideBoostPending) {
          consumeSlideBoost(Boolean(payload?.isRollCatch));
        }
      })
    );
    unsubs.push(
      bus.on(EVENTS.WAVE_CLEARED, (payload) => {
        const empId = payload?.employee?.id || payload?.employeeId || '';
        const empKey = normalizeEmpKey(empId);
        if (state.mutesUsedThisFight >= 2) {
          unlockAchievement(
            'youre_on_mute',
            "You're On Mute",
            'Won a duel after muting the WorkLink call twice.'
          );
        }
        const recRatio = state.totalFightSec > 1 ? state.recordActiveFightSec / state.totalFightSec : 0;
        if (
          state.recording &&
          recRatio >= ORGANIZER_CONFIG.recordAchievementMinRatio &&
          (empKey === 'maren' || empKey === 'kyle')
        ) {
          unlockAchievement(
            'put_it_on_the_record',
            'Put It On The Record',
            'Defeated a 1,000-hour Legend with WorkLink Recording ON (1.5× AI learning).'
          );
        }
        resetWave();
      })
    );
    unsubs.push(
      bus.on(EVENTS.RUN_STARTED, () => {
        resetRun();
      })
    );
    // First-class integration with @13 src/core/input.js ('input:organizer')
    unsubs.push(
      bus.on('input:organizer', (payload) => {
        if (!payload) return;
        handleAction(payload.action ?? payload.key);
      })
    );
  }

  /**
   * Dispatch organizer action by slot number (1/2/3) or key ('mute_all'|'share_slide'|'record_call').
   */
  function handleAction(actionOrKey, ctxOverride = null) {
    if (actionOrKey === 1 || actionOrKey === 'mute_all' || actionOrKey === 'mute') {
      return triggerMuteAll(ctxOverride);
    }
    if (actionOrKey === 2 || actionOrKey === 'share_slide' || actionOrKey === 'slide') {
      return triggerShareSlide(ctxOverride);
    }
    if (actionOrKey === 3 || actionOrKey === 'record_call' || actionOrKey === 'rec') {
      return toggleRecording();
    }
    return null;
  }

  function resetWave() {
    state.muteRemainingSec = 0;
    state.muteCooldownSec = 0;
    state.muteElapsedSec = 0;
    state.muteAdminOverrideTriggered = false;
    state.slideRemainingSec = 0;
    state.slideCooldownSec = 0;
    state.slideHesitationRemainingSec = 0;
    state.activeSlide = null;
    state.slideBoostPending = false;
    state.mutesUsedThisFight = 0;
    state.slidesUsedThisFight = 0;
    state.recordActiveFightSec = 0;
    state.totalFightSec = 0;
  }

  function resetRun() {
    resetWave();
    state.totalMutesUsed = 0;
    state.slideInterruptsLanded = 0;
    // Keep recording wager preference across retries (like Sekiro Bell Demon!) unless explicitly turned off
  }

  /**
   * Keyboard handler (1 / 2 / 3 keys — zero overlap with WASD/LMB/RMB/Q/E/F/R/T/Space/F3!).
   */
  function handleKeyCode(code, ctxOverride = null) {
    if (code === 'Digit1') return triggerMuteAll(ctxOverride);
    if (code === 'Digit2') return triggerShareSlide(ctxOverride);
    if (code === 'Digit3') return toggleRecording();
    return null;
  }

  /**
   * Gamepad D-Pad edge handler aligned with @13 src/core/input.js:
   * Left (14)=Mute All, Up (12)=Share Slide, Right (15)=Record (Down=Taunt @8).
   */
  const prevPad = { left: false, up: false, right: false };
  function handleGamepadDpad(pad, ctxOverride = null) {
    if (!pad || !pad.buttons) return null;
    const left = Boolean(pad.buttons[14]?.pressed);
    const up = Boolean(pad.buttons[12]?.pressed);
    const right = Boolean(pad.buttons[15]?.pressed);
    let result = null;
    if (left && !prevPad.left) result = triggerMuteAll(ctxOverride);
    else if (up && !prevPad.up) result = triggerShareSlide(ctxOverride);
    else if (right && !prevPad.right) result = toggleRecording();
    prevPad.left = left;
    prevPad.up = up;
    prevPad.right = right;
    return result;
  }

  function getSnapshot() {
    return {
      mute: {
        active: state.muteRemainingSec > 0,
        remainingSec: Number(state.muteRemainingSec.toFixed(2)),
        cooldownSec: Number(state.muteCooldownSec.toFixed(2)),
        ready: state.muteRemainingSec <= 0 && state.muteCooldownSec <= 0,
        overridden: state.muteAdminOverrideTriggered,
      },
      slide: {
        active: state.slideRemainingSec > 0,
        remainingSec: Number(state.slideRemainingSec.toFixed(2)),
        cooldownSec: Number(state.slideCooldownSec.toFixed(2)),
        ready: state.slideRemainingSec <= 0 && state.slideCooldownSec <= 0,
        activeSlide: state.activeSlide,
        boostPending: state.slideBoostPending,
      },
      record: {
        active: state.recording,
        sessionSec: Number(state.recordSessionSec.toFixed(1)),
      },
      modifiers: getCombatModifiers(),
      stats: {
        totalMutesUsed: state.totalMutesUsed,
        slideInterruptsLanded: state.slideInterruptsLanded,
        achievements: Array.from(state.achievementsUnlocked),
      },
    };
  }

  function destroy() {
    for (const off of unsubs) {
      try { off(); } catch (_) {}
    }
    unsubs.length = 0;
  }

  return {
    attachWorkLinkLearning,
    setMarketEngine(engine) { marketEngine = engine; },
    triggerMuteAll,
    triggerShareSlide,
    toggleRecording,
    consumeSlideBoost,
    update,
    getCombatModifiers,
    getSnapshot,
    handleAction,
    handleKeyCode,
    handleGamepadDpad,
    resetWave,
    resetRun,
    destroy,
  };
}

export default createOrganizerPrivileges;
