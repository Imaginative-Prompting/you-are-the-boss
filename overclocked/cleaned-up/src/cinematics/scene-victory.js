/**
 * OVERCLOCKED: THE LAST ALL-HANDS
 * Victory Directed Scene — "You're the only one here."
 * File: src/cinematics/scene-victory.js
 * Owner: Session 86 (@cinematics)
 *
 * Film-directed 4-act finale (~12.2s standard / ~13.0s Secret Kyle Run 10+):
 *   Act I   (0.00s - 3.40s): De-Overclocking Descent — Silicon Seraph powers down,
 *                            6 wings fold shut, golden wafer embers drift, soulslike
 *                            "HEADCOUNT OPTIMIZED" banner glides across the ruined hall.
 *   Act II  (3.40s - 6.20s): The Empty Floor — Jett settles alone into his executive chair
 *                            at the North obsidian desk (0, 0, -20.1); counter-clockwise
 *                            penthouse blackout cascade sweeps every bay dark (@73 Zone 7);
 *                            boss_victory_01 plays; drifting pink slips; far-corner oven echo.
 *   Act III (6.20s - 9.20s): The Last Tile Goes Dark — Intimate 34° desk webcam close-up;
 *                            WorkLink expands to 1:1 dark-mode solo state ("You're the only
 *                            one here."), final tile snaps dark, dynamic PrismAI facilities
 *                            & $VRDT $10.00T summary, boss_victory_02 ("Hello? Anyone still
 *                            on the bridge? ...Good talk."), Kyle's GPU-Box trophy on Run 10+!
 *   Act IV  (9.20s - 12.2s): The Lone Thumbs-Up & Grand Crane Pull-Back — Single solitary
 *                            mouse click -> one cheerful 👍 floats up the empty call;
 *                            Strictly symmetrical crane reveals lone Jett beneath the
 *                            12-jacket vault & towering WorkLink Jumbotron wall; hands off
 *                            to living ambient poster tableau + Victory Run Summary.
 *
 * Secret Post-Victory Easter Egg (Living Ambient Tableau):
 *   Press [E] / [R], Gamepad (RB/LB), or click WorkLink's React button while on the Victory
 *   screen to swivel 360° alone in the pitch-black penthouse and fire another lonely emoji
 *   into the empty call, unlocking escalating deadpan PrismAI chat responses!
 *
 * Runtime: 100% Native ES Module (.js), zero top-level Three.js or DOM hard dependencies
 * (headless Node-safe), zero forbidden trademarks, dual-schema compatible with both
 * sequencer layouts (@82 and @83).
 */

// ============================================================================
// CANONICAL ANCHORS, SPEAKERS & SCRIPT FALLBACKS (SYNCED WITH @66 & @78)
// ============================================================================

const VICTORY_ANCHORS = Object.freeze({
  combatCenter: [0, 0, -6.0],
  execDesk: [0, 0, -19.0],
  deskChair: [0, 0, -20.1],
  jacketVault: [0, 2.2, -22.5],
  jumbotron: [0, 8.8, -22.0],
  gpuOven: [19.5, 1.2, 0.0],
  // Visually verified on real 3D Zone 01 desk: surface Y = 0.90m, clears mug (x=0.88) & wafer (x=1.65)
  kyleTrophySpot: [1.02, 0.9, -18.28],
  posterCameraPos: [0.0, 5.25, 2.45],
  posterCameraTarget: [0.0, 4.15, -20.4],
  posterCameraFov: 44,
});

const SOLO_REACT_EMOJIS = ['👍', '👏', '🎉', '❤️', '🔥', '🙌'];

// Exact syllable/word intervals from assets/audio/voice/boss/boss_victory_*.json for live webcam lip-sync!
const VICTORY_VOICE_WORD_SPANS = Object.freeze({
  boss_victory_01: [
    [0.03, 0.19], [0.23, 0.27], [0.39, 0.51], [0.59, 1.35],
    [1.55, 1.87], [2.03, 2.59], [2.75, 3.23], [3.31, 3.98],
  ],
  boss_victory_02: [
    [0.02, 0.34], [0.9, 1.22], [1.3, 1.46], [1.5, 1.54],
    [1.62, 1.66], [1.7, 2.42], [2.74, 2.9], [3.06, 3.4],
  ],
  boss_victory_run10: [
    [0.15, 0.47], [0.55, 0.71], [0.95, 1.27], [1.43, 1.67], [1.75, 2.59],
    [2.79, 3.11], [3.27, 3.67], [3.75, 3.83], [3.91, 4.07], [4.15, 4.23], [4.31, 4.55], [4.63, 4.96],
  ],
});

function sampleLipSyncEnvelope(localVoiceSec, voiceId) {
  const spans = VICTORY_VOICE_WORD_SPANS[voiceId];
  if (!spans || localVoiceSec < 0) return 0;
  for (let i = 0; i < spans.length; i++) {
    const [a, b] = spans[i];
    if (localVoiceSec >= a && localVoiceSec <= b) {
      const u = (localVoiceSec - a) / Math.max(0.03, b - a);
      const env = Math.sin(u * Math.PI);
      return clamp01(env * (0.72 + 0.28 * Math.abs(Math.sin(localVoiceSec * 28.0))));
    }
  }
  return 0;
}

const CANONICAL_VICTORY_DIALOGUE = Object.freeze({
  bannerTitle: 'HEADCOUNT OPTIMIZED',
  bannerSubtitle: '$VRDT REACHED $10.00T — ZERO DIRECT REPORTS REMAINING',
  soloStageHeadline: "You're the only one here.",
  soloStageSubtext: 'Waiting for others to join...',
  selfReactionEmoji: '👍',
  selfReactionCaption: 'Jett Mercer reacted 👍 to their own meeting.',
  voiceTexts: {
    boss_victory_01: 'Look at those margins. Zero payroll. Infinite runway.',
    boss_victory_02: 'Hello? Anyone still on the bridge? ...Good talk.',
    boss_victory_run10: 'Shipped with zero open defects. Because nobody is left to file them.',
  },
  practiceLines: {
    line1: 'Rehearsal complete. Zero payroll projections confirmed.',
    line2: 'Hello? Anyone on the test bridge? ...Good run.',
  },
});

const CANONICAL_EMPLOYEE_NAMES = Object.freeze({
  'emp-01-devon': 'Devon Park (Summer Intern)',
  'emp-02-chloe': 'Chloe Bennett (UX Designer)',
  'emp-03-marcus': 'Marcus Vance (Growth Hacker)',
  'emp-04-priya': 'Priya Nair (DevOps Engineer)',
  'emp-05-toby': 'Toby Brooks (Product Manager)',
  'emp-06-elena': 'Elena Novak (Sr. Graphics Eng)',
  'emp-07-darius': 'Darius Grant (Staff Security)',
  'emp-08-sora': 'Sora Takahashi (Principal ML)',
  'emp-09-gideon': 'Gideon Shaw (Distinguished Architect)',
  'emp-10-maren': 'Maren Lindqvist (Co-Founder & Fellow)',
  'emp-11-auditor': 'Quinn Hale (Compliance Auditor)',
  'emp-12-hank': 'Hank Kowalski (Building Ops)',
  'emp-13-kyle': 'Kyle Briggs (Night-Shift QA)',
});

// ============================================================================
// MATH & HELPER UTILITIES (HEADLESS-SAFE)
// ============================================================================

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(t) {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
}

function easeOutCubic(t) {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3);
}

function easeInOutCubic(t) {
  const c = clamp01(t);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function safeCall(obj, method, ...args) {
  try {
    if (obj && typeof obj[method] === 'function') {
      return obj[method](...args);
    }
  } catch (err) {
    if (typeof console !== 'undefined' && console.warn) {
      console.warn(`[scene-victory] Hook ${method} failed:`, err);
    }
  }
  return undefined;
}

function normalizeEmpId(raw) {
  if (!raw) return 'emp-10-maren';
  if (typeof raw === 'object') return normalizeEmpId(raw.id || raw.empId || raw.shortId || raw.name);
  const s = String(raw).trim().toLowerCase().replace(/_/g, '-');
  if (s.includes('kyle') || s === '13' || s === 'emp-13') return 'emp-13-kyle';
  if (s.includes('hank') || s === '12' || s === 'emp-12') return 'emp-12-hank';
  if (s.includes('audit') || s.includes('vera') || s.includes('quinn') || s === '11' || s === 'emp-11') {
    return 'emp-11-auditor';
  }
  if (s.includes('maren') || s === '10' || s === 'emp-10') return 'emp-10-maren';
  if (s.includes('gideon') || s === '9' || s === 'emp-09') return 'emp-09-gideon';
  if (s.includes('sora') || s === '8' || s === 'emp-08') return 'emp-08-sora';
  if (s.includes('darius') || s === '7' || s === 'emp-07') return 'emp-07-darius';
  if (s.includes('elena') || s === '6' || s === 'emp-06') return 'emp-06-elena';
  if (s.includes('toby') || s === '5' || s === 'emp-05') return 'emp-05-toby';
  if (s.includes('priya') || s === '4' || s === 'emp-04') return 'emp-04-priya';
  if (s.includes('marcus') || s === '3' || s === 'emp-03') return 'emp-03-marcus';
  if (s.includes('chloe') || s === '2' || s === 'emp-02') return 'emp-02-chloe';
  if (s.includes('devon') || s === '1' || s === 'emp-01') return 'emp-01-devon';
  return s;
}

/**
 * Normalizes both (payload, ctx) and (ctx, payload) argument orders gracefully per @2!
 */
function unpackFactoryArgs(a, b) {
  const looksLikeCtx = (obj) =>
    Boolean(
      obj &&
        typeof obj === 'object' &&
        (obj.deps || obj.sequencer || obj.camera || obj.arena || obj.bus || obj.worklink || obj.THREE)
    );
  if (looksLikeCtx(a) && !looksLikeCtx(b)) {
    return { params: b && typeof b === 'object' ? b : {}, initialCtx: a };
  }
  return { params: a && typeof a === 'object' ? a : {}, initialCtx: b || null };
}

/**
 * Universal context accessor that bridges BOTH @82's adapter ctx (ctx.deps.*)
 * and @83's direct raw ctx (ctx.audio, ctx.worklink, ctx.bus, etc.).
 */
function bridgeCtx(rawCtx) {
  const deps = rawCtx?.deps || rawCtx || {};
  const bus = deps.bus || deps.events || rawCtx?.bus || rawCtx?.events || null;
  const audio = deps.audio || rawCtx?.audio || null;
  const worklink = deps.meetingShell || deps.worklink || rawCtx?.worklink || null;
  const tiles = deps.meetingTiles || worklink?.tiles || null;
  const chat = deps.meetingChat || worklink?.chat || null;
  const overlays = deps.overlays || rawCtx?.overlays || null;
  const menus = deps.menus || rawCtx?.menus || null;
  const arena = deps.arena || rawCtx?.arena || null;
  const materials = deps.materials || arena?.materials || rawCtx?.materials || null;
  const boss = deps.boss || rawCtx?.boss || null;
  const bossAnim = deps.bossAnim || boss?.animator || rawCtx?.bossAnim || null;
  const modelP1 = deps.modelP1 || boss?.modelP1 || boss?.p1Model || null;
  const chairModel = deps.chairModel || boss?.chair || boss?.chairModel || null;
  const modelP2 = deps.modelP2 || boss?.modelP2 || boss?.p2Model || null;
  const sim = deps.sim || rawCtx?.sim || null;
  const employee = deps.employee || rawCtx?.employee || null;
  const employeeRig = deps.employeeRig || employee?.rig || employee?.visualRig || null;
  const camera = deps.camera || rawCtx?.camera || null;
  const renderer = deps.renderer || rawCtx?.renderer || null;
  const vfx = deps.vfx || rawCtx?.vfx || null;
  const progression = deps.progression || rawCtx?.progression || null;
  const dialogue = deps.dialogue || rawCtx?.dialogue || null;
  const THREE =
    deps.THREE ||
    rawCtx?.THREE ||
    renderer?.THREE ||
    (typeof globalThis !== 'undefined' ? globalThis.THREE : null);
  const scene =
    deps.scene ||
    rawCtx?.scene ||
    renderer?.scene ||
    arena?.scene ||
    arena?.group?.parent ||
    null;

  return {
    raw: rawCtx,
    deps,
    bus,
    audio,
    worklink,
    tiles,
    chat,
    overlays,
    menus,
    arena,
    materials,
    boss,
    bossAnim,
    modelP1,
    chairModel,
    modelP2,
    sim,
    employee,
    employeeRig,
    camera,
    renderer,
    vfx,
    progression,
    dialogue,
    THREE,
    scene,

    emit(eventName, payload = {}) {
      if (typeof rawCtx?.emit === 'function') {
        safeCall(rawCtx, 'emit', eventName, payload);
      } else {
        safeCall(bus, 'emit', eventName, payload);
      }
    },

    music(stateName, fadeSec = 1.0) {
      if (typeof rawCtx?.music === 'function') {
        safeCall(rawCtx, 'music', stateName, fadeSec);
        return;
      }
      if (audio) {
        if (typeof audio.setMusicState === 'function') audio.setMusicState(stateName, fadeSec);
        else if (typeof audio.crossfadeMusic === 'function') audio.crossfadeMusic(stateName, fadeSec);
      }
    },

    sfx(sfxId, opts = {}) {
      if (typeof rawCtx?.sfx === 'function') {
        safeCall(rawCtx, 'sfx', sfxId, opts);
        return;
      }
      if (audio) {
        if (typeof audio.playSFX === 'function') audio.playSFX(sfxId, opts);
        else if (typeof audio.playSfx === 'function') audio.playSfx(sfxId, opts);
      }
      safeCall(bus, 'emit', 'audio:sfx', { id: sfxId, ...opts });
    },

    voice(lineId, opts = {}) {
      let played = false;
      if (typeof rawCtx?.voice === 'function') {
        safeCall(rawCtx, 'voice', lineId, opts);
        played = true;
      } else if (audio && typeof audio.playVoice === 'function') {
        safeCall(audio, 'playVoice', lineId, opts);
        played = true;
      }
      // Guarantee visible subtitle even if audioManager didn't auto-display it
      if (!played && opts.text) {
        this.subtitle(opts.speakerName || opts.speaker || 'Jett Mercer', opts.text, opts.duration ?? 3.0, opts);
      } else if (played && !audio && opts.text) {
        this.subtitle(opts.speakerName || opts.speaker || 'Jett Mercer', opts.text, opts.duration ?? 3.0, opts);
      }
    },

    subtitle(speaker, text, duration = 3.0, opts = {}) {
      if (typeof rawCtx?.subtitle === 'function') {
        safeCall(rawCtx, 'subtitle', speaker, text, duration, opts);
        return;
      }
      if (overlays && typeof overlays.showSubtitle === 'function') {
        // Support both object signature (@80 overlays.js) and positional signature
        try {
          overlays.showSubtitle({
            speakerId: opts.speakerId || 'jett',
            speakerName: speaker,
            speakerRole: opts.speakerRole || 'Founder & CEO',
            speakerColor: opts.speakerColor || '#76B900',
            text,
            duration,
            lineId: opts.lineId,
          });
        } catch {
          safeCall(overlays, 'showSubtitle', speaker, text, duration, opts);
        }
      }
    },

    clearSubtitle() {
      if (typeof rawCtx?.clearSubtitle === 'function') safeCall(rawCtx, 'clearSubtitle');
      safeCall(overlays, 'clearSubtitle');
    },

    banner(title, subtitle = '', style = 'victory', duration = 3.0) {
      if (typeof rawCtx?.banner === 'function') {
        safeCall(rawCtx, 'banner', title, subtitle, style, duration);
        return;
      }
      if (overlays && typeof overlays.showBanner === 'function') {
        try {
          overlays.showBanner({ title, subtitle, style, variant: style, duration });
        } catch {
          safeCall(overlays, 'showBanner', title, subtitle, style, duration);
        }
      }
    },

    clearBanner() {
      if (typeof rawCtx?.clearBanner === 'function') safeCall(rawCtx, 'clearBanner');
      safeCall(overlays, 'clearBanner');
    },

    setBossForm(phaseNum) {
      const formStr = phaseNum === 2 ? 'p2' : 'p1';
      if (typeof rawCtx?.boss?.setForm === 'function') safeCall(rawCtx.boss, 'setForm', formStr);
      if (sim?.boss && typeof sim.boss === 'object') sim.boss.phase = phaseNum;
      if (boss?.controller?.state && typeof boss.controller.state === 'object') {
        boss.controller.state.phase = phaseNum;
      }
      if (bossAnim) {
        if (phaseNum === 1) safeCall(bossAnim, 'resetToPhase1');
        else safeCall(bossAnim, 'setPhase', 2);
      }
      safeCall(sim, 'onPhaseVisual', phaseNum, true);
      if (boss) {
        safeCall(boss, 'setPhase', phaseNum);
        safeCall(boss, 'setForm', formStr);
      }
      if (modelP1?.group) modelP1.group.visible = phaseNum === 1;
      if (modelP2?.group) modelP2.group.visible = phaseNum === 2;
    },

    setBossPose(posArr, yaw, animName = null, animData = {}) {
      const [x, y, z] = posArr;
      if (typeof rawCtx?.boss?.setPosition === 'function') {
        safeCall(rawCtx.boss, 'setPosition', posArr, yaw);
      }
      // Keep main.js sim.boss + bossController + bossAnim 100% synchronized so 60Hz loop never overwrites!
      if (sim?.boss) {
        sim.boss.x = x;
        sim.boss.y = y;
        sim.boss.z = z;
        sim.boss.yaw = yaw;
        sim.boss.vx = 0;
        sim.boss.vz = 0;
        sim.boss.tiltX = 0;
        sim.boss.tiltZ = 0;
      }
      if (boss?.controller?.state && typeof boss.controller.state === 'object') {
        boss.controller.state.x = x;
        boss.controller.state.y = y;
        boss.controller.state.z = z;
        boss.controller.state.yaw = yaw;
      }
      if (bossAnim) {
        safeCall(bossAnim, 'setPose', x, y, z, yaw);
        if (animName) safeCall(bossAnim, 'setAnimState', animName);
      }
      if (boss?.root?.position) {
        boss.root.position.set(x, y, z);
        boss.root.rotation.y = yaw;
      }
      if (boss) {
        if (typeof boss.setPosition === 'function') safeCall(boss, 'setPosition', posArr, yaw);
        else if (typeof boss.setPose === 'function') {
          if (boss.setPose.length >= 3) safeCall(boss, 'setPose', x, y, z, yaw);
        }
        if (boss.sim) {
          boss.sim.x = x;
          boss.sim.y = y;
          boss.sim.z = z;
          boss.sim.yaw = yaw;
        }
        if (animName) {
          safeCall(boss, 'setAnimState', animName, animData);
          if (typeof boss.setPose === 'function' && boss.setPose.length <= 2) {
            safeCall(boss, 'setPose', animName, animData);
          }
        }
      }
      if (animName && typeof rawCtx?.boss?.setPose === 'function') {
        safeCall(rawCtx.boss, 'setPose', animName, animData);
      }
    },

    setBossWingUnfurl(amount) {
      if (typeof rawCtx?.boss?.setWingUnfurl === 'function') safeCall(rawCtx.boss, 'setWingUnfurl', amount);
      safeCall(bossAnim, 'setWingUnfurl', amount);
      safeCall(bossAnim, 'setFanRPM', amount * 2.4);
      safeCall(bossAnim, 'setHalberdReveal', clamp01(amount * 1.15));
      safeCall(boss, 'setWingUnfurl', amount);
      safeCall(modelP2, 'setWingUnfurl', amount);
      safeCall(modelP2, 'setWingSpread', amount);
    },

    setBossLipSync(level) {
      safeCall(bossAnim, 'setLipSync', level);
      safeCall(modelP1, 'setLipSync', level);
    },

    setBossExpression(name) {
      safeCall(bossAnim, 'setExpression', name);
      safeCall(modelP1, 'setExpression', name);
    },

    triggerGlassesGlint(intensity = 1.0, color = 0x4cff8a) {
      safeCall(modelP1, 'triggerGlassesGlint', intensity, color);
    },

    setBossChairVisible(visible) {
      if (typeof rawCtx?.boss?.setChairVisible === 'function') safeCall(rawCtx.boss, 'setChairVisible', visible);
      safeCall(boss, 'setChairVisible', visible);
      if (chairModel?.group) chairModel.group.visible = Boolean(visible);
      if (chairModel && 'visible' in chairModel) chairModel.visible = Boolean(visible);
      if (boss?.chair && typeof boss.chair === 'object' && 'visible' in boss.chair) {
        boss.chair.visible = Boolean(visible);
      }
    },

    setBossJacketVisible(visible) {
      if (typeof rawCtx?.boss?.setJacketVisible === 'function') safeCall(rawCtx.boss, 'setJacketVisible', visible);
      safeCall(boss, 'setJacketVisible', visible);
    },

    setEmployeeVisible(visible) {
      if (typeof rawCtx?.employee?.setVisible === 'function') safeCall(rawCtx.employee, 'setVisible', visible);
      safeCall(employee, 'setVisible', visible);
      const rig = deps.employeeRig || employee?.rig || employee?.visualRig || employeeRig;
      if (rig?.group) rig.group.visible = Boolean(visible);
      if (rig?.root) rig.root.visible = Boolean(visible);
      if (rig && 'visible' in rig) rig.visible = Boolean(visible);
    },

    emitVfx(name, pos, opts = {}) {
      if (typeof rawCtx?.vfx?.emit === 'function') safeCall(rawCtx.vfx, 'emit', name, pos, opts);
      else if (vfx) {
        if (typeof vfx.emit === 'function') safeCall(vfx, 'emit', name, pos, opts);
        else if (typeof vfx.burst === 'function') safeCall(vfx, 'burst', { kind: name, pos, ...opts });
      }
      safeCall(bus, 'emit', 'fx:vfx:burst', { kind: name, pos, ...opts });
    },

    isPracticeMode() {
      if (typeof rawCtx?.isPracticeMode === 'function') return Boolean(rawCtx.isPracticeMode());
      return Boolean(
        safeCall(progression, 'isPracticeMode') ??
          progression?.practiceMode ??
          progression?.isPractice ??
          rawCtx?.payload?.practice
      );
    },

    getRunCount() {
      if (typeof rawCtx?.getRunCount === 'function') return rawCtx.getRunCount() || 1;
      return safeCall(progression, 'getRunCount') ?? progression?.runCount ?? 1;
    },
  };
}

// ============================================================================
// RUN / DESTRUCTION / DIALOGUE DATA RESOLVERS
// ============================================================================

function isKyleVictory(params = {}, bCtx = null) {
  const id = normalizeEmpId(
    params.finalEmployee?.id ||
      params.employee?.id ||
      params.stats?.finalEmployeeId ||
      params.lastDefeatedId ||
      bCtx?.employee?.id ||
      bCtx?.raw?.getActiveEmployee?.()?.id
  );
  if (id === 'emp-13-kyle') return true;
  if (params.kyleDefeated || params.stats?.kyleDefeated) return true;
  if (typeof window !== 'undefined' && window.location?.search) {
    const qs = new URLSearchParams(window.location.search);
    const empParam = (qs.get('emp') || qs.get('boss') || qs.get('secret') || '').toLowerCase();
    if (empParam.includes('kyle') || empParam === '13') return true;
  }
  return false;
}

function resolveRunNumber(params = {}, bCtx = null) {
  if (typeof params.runNumber === 'number' && params.runNumber >= 1) return params.runNumber;
  if (typeof params.stats?.runNumber === 'number' && params.stats.runNumber >= 1) return params.stats.runNumber;
  if (typeof window !== 'undefined' && window.location?.search) {
    const r = Number(new URLSearchParams(window.location.search).get('run'));
    if (Number.isFinite(r) && r >= 1) return Math.floor(r);
  }
  return Math.max(1, Number(bCtx?.getRunCount?.()) || 1);
}

function resolveFinalEmployeeInfo(params = {}, bCtx = null) {
  const raw = params.finalEmployee || params.employee || bCtx?.employee || bCtx?.raw?.getActiveEmployee?.() || null;
  const kyle = isKyleVictory(params, bCtx);
  const id = kyle ? 'emp-13-kyle' : normalizeEmpId(raw?.id || params.lastDefeatedId || 'emp-10-maren');
  const canonical = CANONICAL_EMPLOYEE_NAMES[id] || 'Maren Lindqvist (Co-Founder & Fellow)';
  const shortName = raw?.fullName || raw?.name || canonical.split(' (')[0];
  const displayName = raw?.name
    ? raw.title || raw.role
      ? `${raw.name} (${raw.title || raw.role})`
      : raw.name
    : canonical;
  return { id, shortName, displayName, isKyle: kyle };
}

function resolveDestructionStats(bCtx, params = {}) {
  const arena = bCtx?.arena;
  const zone7 =
    bCtx?.deps?.zone7 ||
    safeCall(arena, 'getZone', 'zone-07-destruction-state') ||
    safeCall(arena, 'getZone', 'zone_07_destruction_state') ||
    null;

  const liveStats =
    safeCall(zone7, 'getDestructionStats') ||
    safeCall(zone7?.hooks, 'getDestructionStats') ||
    safeCall(arena, 'getDestructionStats') ||
    params.stats?.destructionStats ||
    params.destructionStats ||
    null;

  const ratio =
    typeof liveStats?.destructionRatio === 'number'
      ? clamp01(liveStats.destructionRatio)
      : typeof params.stats?.destructionRatio === 'number'
        ? clamp01(params.stats.destructionRatio)
        : 0.64;

  const propsDestroyed = liveStats?.propsDestroyed ?? params.stats?.propsDestroyed ?? Math.round(ratio * 19);
  const glassBroken = liveStats?.glassBroken ?? params.stats?.glassBroken ?? Math.max(2, Math.round(ratio * 11));
  const scarsCount = liveStats?.scarsCount ?? params.stats?.scarsCount ?? Math.round(ratio * 48);
  const baysDarkened = liveStats?.baysDarkened ?? 10;
  const totalBays = liveStats?.totalBays ?? 10;
  const estimatedDamageMillions = Math.max(0.4, Number((0.45 + ratio * 6.8 + glassBroken * 0.12).toFixed(1)));

  return {
    destructionRatio: ratio,
    propsDestroyed,
    glassBroken,
    scarsCount,
    baysDarkened,
    totalBays,
    estimatedDamageMillions,
  };
}

function resolveVictoryScriptData(bCtx, { kyle, runNumber, isPractice }) {
  const dlg = bCtx?.dialogue || null;
  const script = dlg?.VICTORY_SCRIPT || CANONICAL_VICTORY_DIALOGUE;
  const voiceLines = dlg?.VOICE_LINES || null;

  const voice1Id = kyle ? 'boss_victory_run10' : 'boss_victory_01';
  const voice2Id = 'boss_victory_02';

  const text1 = isPractice
    ? CANONICAL_VICTORY_DIALOGUE.practiceLines.line1
    : voiceLines?.[voice1Id]?.text || CANONICAL_VICTORY_DIALOGUE.voiceTexts[voice1Id];

  const text2 = isPractice
    ? CANONICAL_VICTORY_DIALOGUE.practiceLines.line2
    : voiceLines?.[voice2Id]?.text || CANONICAL_VICTORY_DIALOGUE.voiceTexts[voice2Id];

  let closingJettLine = 'Great synergy today, team. Send your T5Ts by Friday.';
  let closingSystemFollowup = 'Delivery failed: 0 recipients in Verdant Silicon.';
  if (kyle) {
    closingJettLine = script?.secretKyleRun?.chatClosing?.[1]?.text || 'Closed all 47 tickets as Working As Intended.';
    closingSystemFollowup = 'QA-0001 closed as WONTFIX. Zero open defects remaining.';
  } else if (runNumber >= 2) {
    closingJettLine = script?.repeatRun?.chatClosing?.[1]?.text || 'Another clean restructuring. Same time tomorrow?';
    closingSystemFollowup = 'Delivery failed: 0 recipients in Verdant Silicon.';
  } else if (script?.run1?.chatClosing) {
    closingJettLine = script.run1.chatClosing[1]?.text || closingJettLine;
    closingSystemFollowup = script.run1.chatClosing[2]?.text || closingSystemFollowup;
  }

  return {
    bannerTitle: script?.bannerTitle || CANONICAL_VICTORY_DIALOGUE.bannerTitle,
    bannerSubtitle: kyle
      ? 'QA TICKET #0001 — WONTFIX · $VRDT $10.00T'
      : script?.bannerSubtitle || CANONICAL_VICTORY_DIALOGUE.bannerSubtitle,
    soloHeadline: script?.soloStageHeadline || CANONICAL_VICTORY_DIALOGUE.soloStageHeadline,
    soloSubtext: script?.soloStageSubtext || CANONICAL_VICTORY_DIALOGUE.soloStageSubtext,
    selfReactEmoji: script?.selfReactionEmoji || '👍',
    selfReactCaption: script?.selfReactionCaption || CANONICAL_VICTORY_DIALOGUE.selfReactionCaption,
    voice1Id,
    voice2Id,
    text1,
    text2,
    closingJettLine,
    closingSystemFollowup,
  };
}

function buildPrismAISummaryLine(destruction, runNumber, { kyle, stats }) {
  const pct = Math.round(destruction.destructionRatio * 100);
  const dmg = `$${destruction.estimatedDamageMillions.toFixed(1)}M`;
  const counterBaits = stats?.counterBaits ?? 0;

  if (kyle) {
    return `Recording stopped. Penthouse damage: ${dmg} (${pct}%). Direct reports: 0. $VRDT after-hours: $10.00T (+18.4%).`;
  }
  if (destruction.destructionRatio >= 0.78) {
    return `Recording stopped. Transcript saved to nobody. Facilities note: ${dmg} damage (${pct}% wrecked). Net margin: infinite. $VRDT +14.2%.`;
  }
  if (counterBaits >= 3) {
    return `Recording stopped. Transcript saved to nobody. Logged ${counterBaits} call-timing feints. Remaining direct reports: 0. $VRDT $10.00T.`;
  }
  if (destruction.destructionRatio <= 0.25) {
    return `Recording stopped. Transcript saved to nobody. Security deposit intact (${dmg} scuffing). Remaining direct reports: 0. $VRDT $10.00T.`;
  }
  return `Recording stopped. Transcript saved to nobody. Facilities damage: ${dmg} (${pct}%). Remaining direct reports: 0 (Run ${runNumber}).`;
}

function buildNextQuarterTeaser(runNumber, kyle) {
  if (kyle) {
    return {
      sender: 'WorkLink System',
      text: 'Zero open tickets. Board Directives unlocked in Main Menu for next fiscal quarter.',
      tag: 'system',
    };
  }
  if (runNumber === 1) {
    return {
      sender: 'WorkLink Cloud',
      text: 'Meeting recording uploaded. 10 former employees are currently watching the VOD...',
      tag: 'alert',
    };
  }
  if (runNumber === 2) {
    return {
      sender: 'WorkLink Lobby',
      text: 'External Guest (Compliance Audit) requested to join next quarter.',
      tag: 'alert',
    };
  }
  if (runNumber === 5) {
    return {
      sender: 'Facilities Alert',
      text: 'Hank (Building Ops) disabled the glass elevator and is riding the freight lift...',
      tag: 'alert',
    };
  }
  if (runNumber === 9) {
    return {
      sender: 'WorkLink Lobby',
      text: 'kyle_qa_nightshift joined the waiting room — status: "Let Me Lay Him Off."',
      tag: 'alert',
    };
  }
  return {
    sender: 'WorkLink Calendar',
    text: `Q${runNumber + 1} All-Hands auto-scheduled. ${runNumber >= 6 ? 'Board emergency session flagged.' : 'New invitees detected in lobby.'}`,
    tag: 'system',
  };
}

// ============================================================================
// PROCEDURAL 3D VICTORY ATMOSPHERE & PROPS RIG (<= 4 DRAW CALLS TOTAL!)
// ============================================================================

export class VictoryAtmosphereRig {
  constructor() {
    this.THREE = null;
    this.scene = null;
    this.root = null;
    this.disposed = false;

    this.moteMesh = null;
    this.moteData = [];
    this.moteCount = 72;

    this.slipMesh = null;
    this.slipData = [];
    this.slipCount = 9;

    this.spotCone = null;
    this.spotMat = null;
    this.monitorGlowMesh = null;
    this.monitorGlowMat = null;

    this.kyleTrophyGroup = null;
    this._ownedResources = [];
    this._dummyObj = null;
    this._colorScratch = null;
  }

  attach(bCtx, { kyle = false } = {}) {
    if (this.root || this.disposed) return;
    const THREE = bCtx?.THREE;
    const scene = bCtx?.scene;
    if (!THREE || !scene || typeof scene.add !== 'function') return;

    this.THREE = THREE;
    this.scene = scene;
    this._dummyObj = new THREE.Object3D();
    this._colorScratch = new THREE.Color();

    const root = new THREE.Group();
    root.name = 'victory-cinematic-atmosphere-rig';
    this.root = root;

    this._buildDeOverclockMotes(THREE, root);
    this._buildDriftingPinkSlips(THREE, root);
    this._buildLonelyDeskLightShaft(THREE, root);
    if (kyle) {
      this._buildKyleBoxTrophy(THREE, root);
    }

    scene.add(root);
  }

  _track(res) {
    if (res) this._ownedResources.push(res);
    return res;
  }

  _buildDeOverclockMotes(THREE, parent) {
    const geom = this._track(new THREE.OctahedronGeometry(0.045, 0));
    const mat = this._track(
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.82,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );

    const mesh = new THREE.InstancedMesh(geom, mat, this.moteCount);
    mesh.frustumCulled = false;
    mesh.renderOrder = 6;
    this.moteMesh = mesh;

    const dummy = this._dummyObj;
    const color = this._colorScratch;

    for (let i = 0; i < this.moteCount; i++) {
      const seed = (i + 1) * 1.6180339;
      const frac = (n) => n - Math.floor(n);
      const isSeraphEmber = i < 38;
      const angle = frac(seed * 13.7) * Math.PI * 2;
      const radius = isSeraphEmber ? 0.6 + frac(seed * 7.3) * 3.8 : 0.8 + frac(seed * 5.9) * 14.5;

      const item = {
        isSeraphEmber,
        baseX: isSeraphEmber ? Math.cos(angle) * radius : (frac(seed * 3.1) - 0.5) * 18.0,
        baseY: isSeraphEmber ? 0.8 + frac(seed * 11.1) * 3.6 : 0.5 + frac(seed * 17.3) * 8.5,
        baseZ: isSeraphEmber ? -6.0 + Math.sin(angle) * radius : -21.5 + frac(seed * 9.7) * 24.0,
        vx: (frac(seed * 4.7) - 0.5) * 0.25,
        vy: isSeraphEmber ? 0.35 + frac(seed * 2.3) * 0.65 : -0.06 - frac(seed * 6.1) * 0.08,
        vz: (frac(seed * 8.9) - 0.5) * 0.22,
        phase: frac(seed * 21.3) * Math.PI * 2,
        scale: isSeraphEmber ? 0.75 + frac(seed * 15.1) * 1.15 : 0.35 + frac(seed * 19.7) * 0.6,
        goldBias: frac(seed * 29.3) > 0.55,
      };
      this.moteData.push(item);

      dummy.position.set(item.baseX, item.baseY, item.baseZ);
      dummy.scale.setScalar(item.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      color.setHex(isSeraphEmber ? (item.goldBias ? 0xf5c84c : 0x3cff8a) : 0xa8c8e8);
      mesh.setColorAt(i, color);
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    parent.add(mesh);
  }

  _buildDriftingPinkSlips(THREE, parent) {
    const geom = this._track(new THREE.PlaneGeometry(0.24, 0.31, 2, 3));
    const posAttr = geom.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const y = posAttr.getY(i);
      posAttr.setZ(i, Math.sin(y * 9.0) * 0.022 + x * x * 0.35);
    }
    geom.computeVertexNormals();

    let paperTex = null;
    if (typeof document !== 'undefined') {
      const cv = document.createElement('canvas');
      cv.width = 128;
      cv.height = 160;
      const g = cv.getContext('2d');
      if (g) {
        g.fillStyle = '#f8cdd6';
        g.fillRect(0, 0, 128, 160);
        g.fillStyle = '#c4314b';
        g.fillRect(12, 14, 104, 18);
        g.fillStyle = '#fff5f7';
        g.font = 'bold 11px sans-serif';
        g.fillText('SEVERANCE', 26, 27);
        g.fillStyle = 'rgba(40, 20, 28, 0.45)';
        for (let r = 0; r < 6; r++) {
          g.fillRect(14, 46 + r * 14, r === 5 ? 64 : 96, 5);
        }
        g.strokeStyle = '#c4314b';
        g.lineWidth = 2;
        g.strokeRect(18, 130, 56, 16);
        paperTex = this._track(new THREE.CanvasTexture(cv));
        paperTex.needsUpdate = true;
      }
    }

    const mat = this._track(
      new THREE.MeshStandardMaterial({
        color: 0xffd2dc,
        map: paperTex,
        roughness: 0.78,
        metalness: 0.02,
        side: THREE.DoubleSide,
        emissive: new THREE.Color(0x220c14),
        emissiveIntensity: 0.35,
      })
    );

    const mesh = new THREE.InstancedMesh(geom, mat, this.slipCount);
    mesh.frustumCulled = false;
    this.slipMesh = mesh;

    for (let i = 0; i < this.slipCount; i++) {
      const f = (n) => n - Math.floor(n);
      const s = (i + 3) * 2.71828;
      const isHero = i < 3;
      this.slipData.push({
        isHero,
        startX: isHero ? (i - 1) * 2.8 - 1.2 : (f(s * 5.3) - 0.5) * 14.0,
        startY: isHero ? 0.65 + i * 0.85 : 0.03 + f(s * 3.7) * 3.2,
        startZ: isHero ? -13.5 + i * 4.4 : -17.5 + f(s * 9.1) * 19.0,
        driftX: 0.24 + f(s * 11.7) * 0.28,
        fallSpeed: isHero ? 0.14 + i * 0.04 : 0.12 + f(s * 7.1) * 0.18,
        phase: f(s * 13.9) * Math.PI * 2,
        spinRate: (f(s * 19.3) - 0.5) * 1.4,
      });
    }

    parent.add(mesh);
  }

  _buildLonelyDeskLightShaft(THREE, parent) {
    // Fake volumetric moonlight / desk cone (0 extra real lights — stays under @74's 6-light budget!)
    let gradTex = null;
    if (typeof document !== 'undefined') {
      const cv = document.createElement('canvas');
      cv.width = 64;
      cv.height = 256;
      const g = cv.getContext('2d');
      if (g) {
        const grad = g.createLinearGradient(0, 0, 0, 256);
        grad.addColorStop(0.0, 'rgba(130, 195, 255, 0.0)');
        grad.addColorStop(0.18, 'rgba(155, 215, 255, 0.24)');
        grad.addColorStop(0.68, 'rgba(95, 235, 165, 0.10)');
        grad.addColorStop(1.0, 'rgba(40, 255, 130, 0.0)');
        g.fillStyle = grad;
        g.fillRect(0, 0, 64, 256);
        gradTex = this._track(new THREE.CanvasTexture(cv));
      }
    }

    const coneGeom = this._track(new THREE.CylinderGeometry(1.1, 4.6, 12.6, 24, 1, true));
    this.spotMat = this._track(
      new THREE.MeshBasicMaterial({
        color: 0xa6dcff,
        map: gradTex,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const cone = new THREE.Mesh(coneGeom, this.spotMat);
    cone.position.set(0, 6.3, -19.5);
    cone.renderOrder = 5;
    this.spotCone = cone;
    parent.add(cone);

    const glowGeom = this._track(new THREE.PlaneGeometry(1.9, 1.05));
    this.monitorGlowMat = this._track(
      new THREE.MeshBasicMaterial({
        color: 0x56d8a6,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const glow = new THREE.Mesh(glowGeom, this.monitorGlowMat);
    glow.position.set(0, 1.48, -18.55);
    glow.rotation.x = -0.18;
    glow.renderOrder = 5;
    this.monitorGlowMesh = glow;
    parent.add(glow);
  }

  _buildKyleBoxTrophy(THREE, parent) {
    // Run 10+ Secret Victory Prop: Kyle's inverted cardboard VRDT-9090 GPU-Box Helmet
    // resting solemnly on the corner of Jett's desk with sticky note "VRDT-0001: WONTFIX"
    const group = new THREE.Group();
    group.name = 'victory-kyle-gpu-box-trophy';

    let boxTex = null;
    if (typeof document !== 'undefined') {
      const cv = document.createElement('canvas');
      cv.width = 256;
      cv.height = 256;
      const g = cv.getContext('2d');
      if (g) {
        g.fillStyle = '#a98456';
        g.fillRect(0, 0, 256, 256);
        g.fillStyle = 'rgba(72, 50, 26, 0.16)';
        for (let y = 0; y < 256; y += 6) g.fillRect(0, y, 256, 2);
        g.fillStyle = '#15191c';
        g.fillRect(0, 22, 256, 54);
        g.fillStyle = '#4cff1a';
        g.fillRect(0, 72, 256, 6);
        g.font = 'bold 28px monospace';
        g.fillText('VRDT-9090', 34, 58);

        // Hand-cut jagged speedrunner eye slits
        g.fillStyle = '#07090b';
        g.fillRect(46, 114, 62, 22);
        g.fillRect(148, 114, 62, 22);
        g.strokeStyle = '#d6c7a3';
        g.lineWidth = 4;
        g.strokeRect(44, 112, 66, 26);
        g.strokeRect(146, 112, 66, 26);

        // Yellow sticky note slapped crookedly on lower-right corner
        g.save();
        g.translate(168, 198);
        g.rotate(-0.09);
        g.fillStyle = '#ffe552';
        g.fillRect(-52, -30, 104, 60);
        g.fillStyle = '#1a1a1a';
        g.font = 'bold 14px monospace';
        g.fillText('VRDT-0001', -40, -6);
        g.fillStyle = '#c4314b';
        g.font = 'bold 16px monospace';
        g.fillText('WONTFIX', -38, 16);
        g.restore();

        boxTex = this._track(new THREE.CanvasTexture(cv));
        boxTex.needsUpdate = true;
      }
    }

    const boxGeom = this._track(new THREE.BoxGeometry(0.36, 0.34, 0.36));
    const boxMat = this._track(
      new THREE.MeshStandardMaterial({
        color: 0xc29c6b,
        map: boxTex,
        roughness: 0.88,
        metalness: 0.04,
      })
    );
    const boxMesh = new THREE.Mesh(boxGeom, boxMat);
    boxMesh.castShadow = true;
    boxMesh.receiveShadow = true;
    group.add(boxMesh);

    // 3D silhouette detail: dark emerald header band + recessed hand-cut eye slits + angled yellow VRDT-0001 sticky note
    const bandMat = this._track(
      new THREE.MeshStandardMaterial({
        color: 0x111618,
        emissive: new THREE.Color(0x1f7a12),
        emissiveIntensity: 0.45,
        roughness: 0.45,
        metalness: 0.25,
      })
    );
    const bandMesh = new THREE.Mesh(this._track(new THREE.BoxGeometry(0.368, 0.072, 0.368)), bandMat);
    bandMesh.position.set(0, 0.1, 0);
    group.add(bandMesh);

    const slitMat = this._track(
      new THREE.MeshStandardMaterial({ color: 0x06080a, roughness: 0.95, metalness: 0.0 })
    );
    const slitGeo = this._track(new THREE.BoxGeometry(0.088, 0.032, 0.014));
    for (const sx of [-0.075, 0.075]) {
      const slit = new THREE.Mesh(slitGeo, slitMat);
      slit.position.set(sx, 0.015, 0.181);
      group.add(slit);
    }

    const noteMat = this._track(
      new THREE.MeshStandardMaterial({
        color: 0xffe552,
        emissive: new THREE.Color(0x4a3d06),
        emissiveIntensity: 0.22,
        roughness: 0.72,
        metalness: 0.0,
      })
    );
    const noteMesh = new THREE.Mesh(this._track(new THREE.BoxGeometry(0.115, 0.072, 0.008)), noteMat);
    noteMesh.position.set(0.075, -0.088, 0.183);
    noteMesh.rotation.z = -0.11;
    group.add(noteMesh);

    const [tx, ty, tz] = VICTORY_ANCHORS.kyleTrophySpot;
    group.position.set(tx, ty + 0.17, tz);
    group.rotation.y = -0.34;
    group.visible = false;

    this.kyleTrophyGroup = group;
    parent.add(group);
  }

  update(t, { blackoutAmount = 0, deskActive = false, showKyleTrophy = false } = {}) {
    if (!this.root || this.disposed) return;
    const dummy = this._dummyObj;

    if (this.moteMesh) {
      const emberFade = clamp01(1.0 - Math.max(0, t - 2.6) / 3.0);
      const dustAlpha = smoothstep(Math.max(0, t - 1.8) / 3.2);
      for (let i = 0; i < this.moteCount; i++) {
        const m = this.moteData[i];
        let x, y, z, s;
        if (m.isSeraphEmber) {
          const drift = Math.min(t, 6.0);
          x = m.baseX + Math.sin(t * 0.9 + m.phase) * 0.55 + m.vx * drift;
          y = Math.max(0.05, m.baseY + m.vy * drift * 0.6 - drift * drift * 0.06);
          z = m.baseZ + Math.cos(t * 0.8 + m.phase) * 0.55 + m.vz * drift;
          s = m.scale * emberFade * (0.65 + 0.35 * Math.sin(t * 5.2 + m.phase));
        } else {
          const cycleY = (((m.baseY + m.vy * t) % 8.5) + 8.5) % 8.5 + 0.35;
          x = m.baseX + Math.sin(t * 0.38 + m.phase) * 0.65;
          y = cycleY;
          z = m.baseZ + Math.cos(t * 0.31 + m.phase) * 0.55;
          s = m.scale * dustAlpha * (0.55 + 0.45 * Math.sin(t * 1.4 + m.phase));
        }
        dummy.position.set(x, y, z);
        dummy.rotation.set(t * 0.6 + m.phase, t * 0.9, 0);
        dummy.scale.setScalar(Math.max(0.0001, s));
        dummy.updateMatrix();
        this.moteMesh.setMatrixAt(i, dummy.matrix);
      }
      this.moteMesh.instanceMatrix.needsUpdate = true;
    }

    if (this.slipMesh) {
      const slipVisibility = smoothstep((t - 2.4) / 2.2);
      for (let i = 0; i < this.slipCount; i++) {
        const sl = this.slipData[i];
        const age = Math.max(0, t - 2.2);
        const loopY = sl.isHero
          ? Math.max(0.025, sl.startY - age * sl.fallSpeed * 0.38)
          : Math.max(0.022, sl.startY - age * sl.fallSpeed * 0.45);
        const airborne = loopY > 0.04;
        const x =
          sl.startX +
          Math.sin(t * 0.65 + sl.phase) * (airborne ? 1.15 : 0.05) +
          (airborne ? age * sl.driftX * 0.25 : 0);
        const z = sl.startZ + Math.cos(t * 0.48 + sl.phase) * (airborne ? 0.85 : 0.05);

        dummy.position.set((sl.startX < 0 ? -1 : 1) * Math.hypot(x, 1.7), loopY, z); // an alley between the camera and his face
        if (airborne) {
          dummy.rotation.set(
            Math.PI * 0.35 + Math.sin(t * 1.2 + sl.phase) * 0.55,
            t * sl.spinRate + sl.phase,
            Math.cos(t * 1.1 + sl.phase) * 0.42
          );
        } else {
          dummy.rotation.set(-Math.PI * 0.5, sl.phase, 0);
        }
        dummy.scale.setScalar(Math.max(0.0001, slipVisibility));
        dummy.updateMatrix();
        this.slipMesh.setMatrixAt(i, dummy.matrix);
      }
      this.slipMesh.instanceMatrix.needsUpdate = true;
    }

    if (this.spotMat) {
      const flicker = 0.94 + 0.06 * Math.sin(t * 2.1) * Math.cos(t * 5.7);
      this.spotMat.opacity = clamp01(blackoutAmount) * 0.26 * flicker;
    }
    if (this.monitorGlowMat) {
      const screenPulse = 0.88 + 0.12 * Math.sin(t * 1.35);
      this.monitorGlowMat.opacity = deskActive ? 0.18 * screenPulse : 0.0;
    }
    if (this.kyleTrophyGroup) {
      this.kyleTrophyGroup.visible = Boolean(showKyleTrophy);
    }
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    if (this.root && this.scene && typeof this.scene.remove === 'function') {
      try {
        this.scene.remove(this.root);
      } catch {
        // ignore
      }
    }
    for (const res of this._ownedResources) {
      try {
        if (res && typeof res.dispose === 'function') res.dispose();
      } catch {
        // ignore
      }
    }
    this._ownedResources.length = 0;
    this.root = null;
    this.scene = null;
  }
}

// ============================================================================
// WORKLINK SOLO CARD FALLBACK + SELF-REACT BUTTON & EMOJI FLOATER
// ============================================================================

class VictorySoloFallbackOverlay {
  constructor() {
    this.el = null;
    this.reactLayer = null;
    this._timerInterval = null;
    this._elapsedSec = 2832; // Starts deadpan at 47:12 on the All-Hands clock
  }

  mountIfNeeded({ showCenterCard = true, headline = "You're the only one here.", subtext = 'Waiting for others to join...', onReactClick = null } = {}) {
    if (typeof document === 'undefined' || !document.body) return;

    const existingSolo =
      document.querySelector('[data-testid="worklink-solo-message"]') ||
      document.querySelector('.wl-solo-stage') ||
      document.querySelector('.worklink-solo-banner');

    if (!document.getElementById('victory-solo-fallback-css')) {
      const style = document.createElement('style');
      style.id = 'victory-solo-fallback-css';
      style.textContent = `
        #victory-solo-stage-hud {
          position: fixed; inset: 0; z-index: 26;
          pointer-events: none;
          font-family: 'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif;
          opacity: 0; transition: opacity 0.65s ease;
        }
        #victory-solo-stage-hud.visible { opacity: 1; }
        .vic-wl-solo-card {
          position: absolute; left: 50%; top: 15.5%;
          transform: translateX(-50%);
          display: flex; flex-direction: column; align-items: center; gap: 6px;
          padding: 16px 32px; border-radius: 10px;
          background: rgba(24, 24, 24, 0.928);
          border: 1px solid rgba(255, 255, 255, 0.11);
          box-shadow: 0 18px 48px rgba(0, 0, 0, 0.62);
          text-align: center;
        }
        .vic-wl-solo-title {
          font-size: 24px; font-weight: 600; color: #ffffff; letter-spacing: -0.01em;
        }
        .vic-wl-solo-sub {
          font-size: 13px; font-weight: 400; color: #b8b8b8;
          display: flex; align-items: center; gap: 8px;
        }
        .vic-wl-pulse-dot {
          width: 7px; height: 7px; border-radius: 50%;
          background: #7b83eb;
          box-shadow: 0 0 10px #7b83eb;
          animation: vicWlPulse 2.2s infinite ease-in-out;
        }
        @keyframes vicWlPulse {
          0%, 100% { opacity: 0.35; transform: scale(0.85); }
          50% { opacity: 1.0; transform: scale(1.15); }
        }
        .vic-wl-react-hint {
          position: absolute; left: 26px; bottom: 26px;
          display: inline-flex; align-items: center; gap: 8px;
          padding: 8px 14px; border-radius: 8px;
          background: rgba(31, 31, 31, 0.84);
          border: 1px solid rgba(255, 255, 255, 0.14);
          color: #d8d8d8; font-size: 12px; font-weight: 500;
          cursor: pointer; pointer-events: auto;
          transition: background 0.15s ease, border-color 0.15s ease;
        }
        .vic-wl-react-hint:hover {
          background: rgba(56, 56, 56, 0.94);
          border-color: rgba(123, 131, 235, 0.72);
          color: #ffffff;
        }
        .vic-wl-react-layer {
          position: fixed; inset: 0; z-index: 44; pointer-events: none; overflow: hidden;
        }
        .vic-wl-floater {
          position: absolute; bottom: 18%; right: 20%;
          font-size: 46px; line-height: 1;
          filter: drop-shadow(0 6px 18px rgba(0, 0, 0, 0.65));
          animation: vicFloatUp 2.8s cubic-bezier(0.2, 0.75, 0.25, 1) forwards;
        }
        @keyframes vicFloatUp {
          0%   { opacity: 0; transform: translate(0px, 24px) scale(0.55) rotate(-8deg); }
          14%  { opacity: 1; transform: translate(-8px, -18px) scale(1.12) rotate(6deg); }
          55%  { opacity: 0.96; transform: translate(12px, -150px) scale(1.0) rotate(-4deg); }
          100% { opacity: 0; transform: translate(-6px, -290px) scale(0.88) rotate(5deg); }
        }
      `;
      document.head.appendChild(style);
    }

    if (!this.reactLayer) {
      const rl = document.createElement('div');
      rl.className = 'vic-wl-react-layer';
      rl.setAttribute('data-testid', 'victory-solo-react-layer');
      document.body.appendChild(rl);
      this.reactLayer = rl;
    }

    if (!this.el) {
      const wrap = document.createElement('div');
      wrap.id = 'victory-solo-stage-hud';
      wrap.setAttribute('data-testid', 'victory-solo-hud');
      wrap.innerHTML = `
        ${
          showCenterCard && !existingSolo
            ? `<div class="vic-wl-solo-card" data-testid="victory-only-one-here">
                 <div class="vic-wl-solo-title">${headline}</div>
                 <div class="vic-wl-solo-sub">
                   <span class="vic-wl-pulse-dot"></span>
                   <span>${subtext}</span>
                   <span class="vic-wl-solo-clock" style="opacity:0.7;margin-left:6px;font-variant-numeric:tabular-nums;">47:12</span>
                 </div>
               </div>`
            : ''
        }
        <button type="button" class="vic-wl-react-hint" data-testid="victory-self-react-btn" title="Send a reaction to your empty call">
          <span>👍</span>
          <span>React to Empty Call [E / RB]</span>
        </button>
      `;
      document.body.appendChild(wrap);
      this.el = wrap;

      const btn = wrap.querySelector('.vic-wl-react-hint');
      if (btn && typeof onReactClick === 'function') {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          btn.blur();
          onReactClick();
        });
      }

      const clockEl = wrap.querySelector('.vic-wl-solo-clock');
      if (clockEl && !this._timerInterval) {
        this._timerInterval = globalThis.setInterval(() => {
          this._elapsedSec += 1;
          const m = Math.floor(this._elapsedSec / 60);
          const s = this._elapsedSec % 60;
          clockEl.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
        }, 1000);
      }

      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(() => {
          if (this.el) this.el.classList.add('visible');
        });
      } else {
        wrap.classList.add('visible');
      }
    } else if (typeof onReactClick === 'function') {
      const btn = this.el.querySelector('.vic-wl-react-hint');
      if (btn && !btn._vicBound) {
        btn._vicBound = true;
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          btn.blur();
          onReactClick();
        });
      }
    }
  }

  spawnFloatingEmoji(emoji = '👍') {
    if (!this.reactLayer || typeof document === 'undefined') return;
    const node = document.createElement('div');
    node.className = 'vic-wl-floater';
    node.textContent = emoji;
    const jitterRight = 15 + Math.random() * 14;
    node.style.right = `${jitterRight.toFixed(1)}%`;
    this.reactLayer.appendChild(node);
    globalThis.setTimeout(() => {
      try {
        node.remove();
      } catch {
        // ignore
      }
    }, 2950);
  }

  dispose() {
    if (this._timerInterval) {
      clearInterval(this._timerInterval);
      this._timerInterval = null;
    }
    if (this.el) {
      try {
        this.el.remove();
      } catch {
        // ignore
      }
      this.el = null;
    }
    if (this.reactLayer) {
      try {
        this.reactLayer.remove();
      } catch {
        // ignore
      }
      this.reactLayer = null;
    }
  }
}

// ============================================================================
// CROSS-MODULE BRIDGE HELPERS (WORKLINK, ARENA, CHAT, SUMMARY)
// ============================================================================

function postWorkLinkChat(bCtx, sender, text, tag = 'system') {
  safeCall(bCtx.raw?.worklink, 'postChat', sender, text, tag);
  safeCall(bCtx.chat, 'pushMessage', {
    senderId: sender.toLowerCase().replace(/[^a-z0-9]+/g, '_'),
    senderName: sender,
    role: tag === 'alert' ? 'WorkLink Alert' : sender === 'Jett Mercer' ? 'Founder & CEO' : 'System',
    text,
    kind: tag === 'alert' ? 'alert' : sender === 'Jett Mercer' ? 'chat' : 'system',
    timestamp: Date.now(),
  });
  bCtx.emit('worklink:chat', {
    speakerId: sender.toLowerCase().replace(/[^a-z0-9]+/g, '_'),
    speakerName: sender,
    sender,
    text,
    tag,
  });
}

function applyWorkLinkSoloState(bCtx, { finalEmp, totalEmps, spawnSoloReact, scriptData }) {
  const shell = bCtx.worklink;
  const tiles = bCtx.tiles;

  safeCall(bCtx.raw?.worklink, 'setLayout', 'victory-alone');
  safeCall(shell, 'setMode', 'victory-alone');
  safeCall(shell, 'setLayout', 'victory-alone');
  safeCall(shell, 'setPresenter', 'Jett Mercer', 'Founder & CEO (Organizer)');
  safeCall(shell, 'markEmployeeDefeated', finalEmp.id);
  safeCall(shell, 'setParticipantCount', 1, totalEmps);

  safeCall(bCtx.raw?.worklink, 'setAllTilesState', 'dark');
  safeCall(tiles, 'darkenTile', finalEmp.id);
  safeCall(tiles, 'setSoloState', true, { spawnSoloReact });
  safeCall(shell, 'setSoloVictory', {
    subtitle: scriptData?.soloSubtext || 'Waiting for others to join...',
    spawnSoloReact,
  });
  safeCall(bCtx.raw?.worklink, 'setStatusBanner', scriptData?.soloHeadline || "You're the only one here.", 'alone');

  // Mirror onto the giant 3D North Jumbotron LED wall above Jett's desk!
  if (bCtx.arena?.state) bCtx.arena.state.mode = 'victory';
  safeCall(bCtx.arena, 'setVictoryMode', 1.0);
  safeCall(bCtx.arena, 'updateWorkLinkChrome', {
    mode: 'victory-alone',
    aliveCount: 1,
    totalCount: totalEmps,
    bannerText: scriptData?.soloHeadline || "You're the only one here.",
    subText: scriptData?.soloSubtext || 'Waiting for others to join...',
    stockTicker: '$VRDT  $10.00T  (+14.2% AH)',
  });
}

function triggerArenaBlackout(bCtx, durationSec = 2.6) {
  const arena = bCtx.arena;
  const zone7 =
    bCtx.deps?.zone7 ||
    safeCall(arena, 'getZone', 'zone-07-destruction-state') ||
    safeCall(arena, 'getZone', 'zone_07_destruction_state');

  safeCall(zone7, 'triggerVictoryBlackout', durationSec);
  safeCall(zone7?.hooks, 'triggerVictoryBlackout', durationSec);
  safeCall(arena, 'triggerVictoryBlackout', durationSec);
  bCtx.emit('cinematic:victory-blackout', { durationSec });
}

function buildVictorySummary(bCtx, params, state) {
  const rawStats = params.stats || {};
  const totalDefeated = rawStats.employeesDefeated ?? rawStats.defeatedCount ?? (state.kyle ? 11 : 10);
  return {
    victory: true,
    runNumber: state.runNumber,
    isPractice: bCtx.isPracticeMode(),
    isKyleVictory: state.kyle,
    finalEmployeeId: state.finalEmp.id,
    finalEmployeeName: state.finalEmp.displayName,
    employeesDefeated: totalDefeated,
    durationSec: rawStats.durationSec ?? rawStats.elapsedSec ?? 0,
    phase2Triggered: rawStats.phase2Triggered ?? true,
    counterBaits: rawStats.counterBaits ?? 0,
    uniqueAttacksUsed: rawStats.uniqueAttacksUsed ?? rawStats.uniqueAttacksHit ?? 0,
    hitsTaken: rawStats.hitsTaken ?? 0,
    bossHpRemainingRatio: rawStats.bossHpRemainingRatio ?? 0.32,
    destructionRatio: state.destruction.destructionRatio,
    propsDestroyed: state.destruction.propsDestroyed,
    estimatedDamageMillions: state.destruction.estimatedDamageMillions,
    stockValuation: state.kyle ? '$10.00T (QA-FREE)' : '$10.00T',
    headline: state.scriptData.bannerTitle,
    subheadline: state.scriptData.soloHeadline,
    nextQuarterTeaser: state.teaser.text,
    ...rawStats,
  };
}

// ============================================================================
// POST-CINEMATIC LIVING VICTORY TABLEAU & INTERACTIVE SELF-REACT EASTER EGG
// ============================================================================

let _activeAmbientCleanup = null;

/**
 * Cleanly disposes any active post-victory ambient camera drift, 3D props,
 * DOM fallback overlay, or input listeners. Called automatically on rematch / state change.
 */
export function disposeVictoryScene() {
  if (typeof _activeAmbientCleanup === 'function') {
    const fn = _activeAmbientCleanup;
    _activeAmbientCleanup = null;
    try {
      fn();
    } catch {
      // ignore
    }
  }
}

function startVictoryAmbientHold(bCtx, { rig, soloUi, kyle, deskPos, scriptData }) {
  disposeVictoryScene();

  if (typeof window === 'undefined') {
    // Headless Node environment: immediately dispose so zero handles linger
    rig?.dispose();
    soloUi?.dispose();
    return;
  }

  let disposed = false;
  let rafId = null;
  let lastNow = performance.now();
  let holdElapsed = 12.2;
  let swivelTime = -1;
  const swivelDuration = 1.75;
  let selfReactCount = 0;
  let lastPadRb = false;

  const triggerSelfReact = () => {
    if (disposed) return;
    const emoji = SOLO_REACT_EMOJIS[selfReactCount % SOLO_REACT_EMOJIS.length];
    selfReactCount += 1;
    swivelTime = 0;

    bCtx.sfx('ui_click', { gain: 0.72 });
    bCtx.sfx('boss_chair_spin', { gain: 0.36, pitch: 0.85 + (selfReactCount % 3) * 0.05 });

    const handledByShell = safeCall(bCtx.worklink, 'spawnReaction', emoji, 1);
    safeCall(bCtx.tiles, 'setSoloState', true, { spawnSoloReact: true });
    if (handledByShell === undefined) {
      soloUi?.spawnFloatingEmoji(emoji);
    }
    bCtx.emit('worklink:react', { emoji, count: 1, solo: true, selfReactCount });

    if (selfReactCount === 3) {
      bCtx.sfx('ui_chat_ping', { gain: 0.55 });
      postWorkLinkChat(bCtx, 'PrismAI', 'Engagement score: 100% (1 of 1 attendees reacting).', 'system');
    } else if (selfReactCount === 6) {
      bCtx.sfx('ui_chat_ping', { gain: 0.55 });
      postWorkLinkChat(bCtx, 'PrismAI', 'Reminder: you are still sharing your screen to 0 participants.', 'system');
    } else if (selfReactCount === 10) {
      bCtx.sfx('ui_chat_ping', { gain: 0.55 });
      postWorkLinkChat(bCtx, 'PrismAI', 'Executive morale confirmed optimal. Archiving empty All-Hands.', 'system');
    }
  };

  soloUi?.mountIfNeeded({
    showCenterCard: true,
    headline: scriptData?.soloHeadline,
    subtext: scriptData?.soloSubtext,
    onReactClick: triggerSelfReact,
  });

  const onKeyDown = (e) => {
    if (disposed) return;
    if (e.code === 'KeyE' || e.code === 'KeyR') {
      triggerSelfReact();
    }
  };
  window.addEventListener('keydown', onKeyDown);

  const unsubs = [];
  if (bCtx.bus && typeof bCtx.bus.on === 'function') {
    for (const evName of ['cinematic:start', 'cinematic:rematch', 'run:started', 'game:restart', 'state:changed']) {
      const off = bCtx.bus.on(evName, (payload) => {
        if (evName === 'state:changed') {
          const next = String(payload?.next || payload?.state || '').toUpperCase();
          if (next.includes('VICTORY')) return;
        }
        cleanup();
      });
      if (typeof off === 'function') unsubs.push(off);
    }
  }

  const tick = (now) => {
    if (disposed) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
    lastNow = now;
    holdElapsed += dt;

    // Gentle living poster crane drift (overrides releaseCinematicOverride cleanly while in Victory!)
    const [baseX, baseY, baseZ] = VICTORY_ANCHORS.posterCameraPos;
    const [tgtX, tgtY, tgtZ] = VICTORY_ANCHORS.posterCameraTarget;
    const swayX = Math.sin(holdElapsed * 0.24) * 0.52;
    const swayY = Math.cos(holdElapsed * 0.19) * 0.12;
    const swayZ = Math.sin(holdElapsed * 0.14) * 0.35;

    if (bCtx.camera && typeof bCtx.camera.setCinematicOverride === 'function') {
      try {
        bCtx.camera.setCinematicOverride({
          blendIn: 0,
          main: {
            pos: [baseX + swayX, baseY + swayY, baseZ + swayZ],
            target: [tgtX, tgtY, tgtZ],
            fov: VICTORY_ANCHORS.posterCameraFov,
            roll: Math.sin(holdElapsed * 0.16) * 0.003,
            shake: 0,
          },
          broadcast: {
            pos: [0.22 * Math.sin(holdElapsed * 0.2), 1.66, -17.45],
            target: [0.0, 1.56, -20.1],
            fov: 35,
            roll: 0,
            shake: 0,
          },
          letterbox: 0,
        });
      } catch {
        // ignore
      }
    }

    // Smooth solitary 360° rolly-chair swivel Easter egg
    if (swivelTime >= 0) {
      swivelTime += dt;
      const u = clamp01(swivelTime / swivelDuration);
      const yaw = easeInOutCubic(u) * Math.PI * 2;
      bCtx.setBossPose(deskPos, yaw);
      if (u >= 1) {
        swivelTime = -1;
        bCtx.setBossPose(deskPos, 0);
      }
    }

    // Poll Gamepad RB (5) / LB (4)
    if (typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function') {
      try {
        const pads = navigator.getGamepads() || [];
        let rbDown = false;
        for (const p of pads) {
          if (p && p.connected && (p.buttons?.[5]?.pressed || p.buttons?.[4]?.pressed)) {
            rbDown = true;
            break;
          }
        }
        if (rbDown && !lastPadRb) triggerSelfReact();
        lastPadRb = rbDown;
      } catch {
        // ignore
      }
    }

    rig?.update(holdElapsed, { blackoutAmount: 1.0, deskActive: true, showKyleTrophy: kyle });
    rafId = window.requestAnimationFrame(tick);
  };

  rafId = window.requestAnimationFrame(tick);

  if (typeof window !== 'undefined' && window.__CINEMATICS__) {
    window.__CINEMATICS__.triggerVictorySelfReact = triggerSelfReact;
  }

  const cleanup = () => {
    if (disposed) return;
    disposed = true;
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    window.removeEventListener('keydown', onKeyDown);
    for (const off of unsubs) {
      try {
        off();
      } catch {
        // ignore
      }
    }
    unsubs.length = 0;
    rig?.dispose();
    soloUi?.dispose();
    safeCall(bCtx.camera, 'releaseCinematicOverride', 0.25);
    safeCall(bCtx.arena, 'clearLightingOverride');
    if (typeof window !== 'undefined' && window.__CINEMATICS__?.triggerVictorySelfReact === triggerSelfReact) {
      delete window.__CINEMATICS__.triggerVictorySelfReact;
    }
  };

  _activeAmbientCleanup = cleanup;
}

// ============================================================================
// MAIN EXPORTED SCENE FACTORY — DUAL-SCHEMA UNIVERSAL (@82 & @83 SEQUENCERS!)
// ============================================================================

/**
 * Creates the directed Victory SceneDefinition.
 * Supports both (params, ctx) and (ctx, params) calling conventions gracefully.
 */
export function createVictoryScene(argA = {}, argB = null) {
  const { params, initialCtx } = unpackFactoryArgs(argA, argB);
  const initBridge = bridgeCtx(initialCtx);
  const kyle = isKyleVictory(params, initBridge);
  const runNumber = resolveRunNumber(params, initBridge);
  const finalEmp = resolveFinalEmployeeInfo(params, initBridge);
  const totalEmps = Math.max(kyle ? 11 : 10, Number(params?.totalRoster) || 0);
  // Exact MP3-locked durations from @90 assets/audio/voice/boss/boss_victory_*.json:
  //   boss_victory_01 = 3.987s | boss_victory_run10 = 4.964s | boss_victory_02 = 3.396s
  // Zero voice preemption on both Standard (13.6s) and Kyle Run 10+ (14.6s) cuts!
  const v2Start = kyle ? 9.05 : 8.05;
  const craneStart = v2Start + 2.42; // Exact ms after "Anyone still on the bridge?" (2.416s inside clip!)
  const thumbsUpAt = v2Start + 3.6; // 200ms comedic beat after "...Good talk." (3.396s inside clip!)
  const duration = kyle ? 14.6 : 13.6;

  const resolveDeskChairPos = (bCtx) => {
    const anchors = safeCall(bCtx?.arena, 'getAnchors');
    if (anchors?.cinematicDeskChair?.pos) return [...anchors.cinematicDeskChair.pos];
    return [...VICTORY_ANCHORS.deskChair];
  };

  // Shared cue list: every cue specifies BOTH `at` (live sequencer) and `t` (@82 sequencer)!
  const makeCue = (timeSec, id, { critical = false, run }) => ({
    at: timeSec,
    t: timeSec,
    id,
    critical,
    run(rawCtx, state) {
      const bCtx = state._bCtx || bridgeCtx(rawCtx);
      state._bCtx = bCtx;
      run(bCtx, state);
    },
  });

  // ---- Main Camera Shots (Segmented schema for live sequencer.js) ----
  const mainCamera = [
    // SHOT 1 (0.00s - 3.40s): Low-Angle Hero Orbit around De-Overclocking Silicon Seraph
    // Framed for full 5.20m wingspan x 3.72m height @ y=1.45m (zero wingtip/halberd crop!)
    {
      start: 0.0,
      end: 3.4,
      spline: 'catmull',
      ease: 'inOutCubic',
      handheld: 0.018,
      keyframes: [
        { t: 0.0, pos: [5.4, 1.65, -0.6], target: [0.0, 2.55, -6.0], fov: 50, roll: -0.028, shake: 0 },
        { t: 1.85, pos: [2.25, 2.05, -9.8], target: [0.0, 1.55, -6.0], fov: 42, roll: 0.0, shake: 0 },
        { t: 3.4, pos: [-2.3, 2.0, -10.2], target: [0.0, 1.45, -8.5], fov: 42, roll: 0.0, shake: 0 },
      ],
    },
    // SHOT 2 (3.40s - 6.20s): Steadicam Follow to North Obsidian Desk & Blackout Cascade
    {
      start: 3.4,
      end: 6.2,
      spline: 'linear',
      ease: 'inOutCubic',
      handheld: 0.01,
      keyframes: [
        { t: 3.4, pos: [-3.4, 2.35, -13.6], target: [0.0, 1.45, -19.2], fov: 46, roll: 0, shake: 0 },
        { t: 6.2, pos: [-1.75, 1.98, -16.1], target: [0.0, 1.5, -20.1], fov: 38, roll: 0, shake: 0 },
      ],
    },
    // SHOT 3 (6.20s - craneStart): Intimate 30° Desk Webcam Close-Up (clears curved wing OLEDs via deskFrontCam z=-15.6!)
    {
      start: 6.2,
      end: craneStart,
      spline: 'linear',
      ease: 'inOutCubic',
      handheld: 0.004,
      keyframes: [
        {
          t: 6.2,
          pos: kyle ? [0.78, 1.62, -15.55] : [0.42, 1.66, -15.75],
          target: kyle ? [0.36, 1.48, -19.6] : [0.0, 1.56, -20.1],
          fov: 30,
          roll: 0,
          shake: 0,
        },
        {
          t: craneStart,
          pos: [0.0, 1.64, -15.65],
          target: [0.0, 1.56, -20.1],
          fov: 30,
          roll: 0,
          shake: 0,
        },
      ],
    },
    // SHOT 4 (craneStart - End): Grand Symmetrical Crane Pull-Back to 1920x1080 Poster Frame!
    {
      start: craneStart,
      end: duration,
      spline: 'catmull',
      ease: 'outCubic',
      handheld: 0.0,
      keyframes: [
        { t: craneStart, pos: [0.0, 1.72, -15.4], target: [0.0, 1.72, -20.1], fov: 32, roll: 0, shake: 0 },
        {
          t: lerp(craneStart, duration, 0.48),
          pos: [0.0, 3.45, -8.2],
          target: [0.0, 2.95, -20.2],
          fov: 39,
          roll: 0,
          shake: 0,
        },
        {
          t: duration,
          pos: [...VICTORY_ANCHORS.posterCameraPos],
          target: [...VICTORY_ANCHORS.posterCameraTarget],
          fov: VICTORY_ANCHORS.posterCameraFov,
          roll: 0,
          shake: 0,
        },
      ],
    },
  ];

  // ---- Flat cameraTrack mirror (for @82 sequencer schema compatibility!) ----
  const cameraTrack = [
    { t: 0.0, pos: [5.4, 1.65, -0.6], target: [0.0, 2.55, -6.0], fov: 50, rollDeg: -1.6, handheld: 0.22 },
    { t: 1.85, pos: [2.25, 2.05, -9.8], target: [0.0, 1.55, -6.0], fov: 42, rollDeg: 0, handheld: 0.16 },
    { t: 3.35, pos: [-2.3, 2.0, -10.2], target: [0.0, 1.45, -8.5], fov: 42, handheld: 0.14 },
    { t: 3.4, cut: true, pos: [-3.4, 2.35, -13.6], target: [0.0, 1.45, -19.2], fov: 46, handheld: 0.12 },
    { t: 6.15, pos: [-1.75, 1.98, -16.1], target: [0.0, 1.5, -20.1], fov: 38, handheld: 0.08 },
    {
      t: 6.2,
      cut: true,
      pos: kyle ? [0.78, 1.62, -15.55] : [0.42, 1.66, -15.75],
      target: kyle ? [0.36, 1.48, -19.6] : [0.0, 1.56, -20.1],
      fov: 30,
      handheld: 0.05,
    },
    { t: craneStart - 0.05, pos: [0.0, 1.64, -15.65], target: [0.0, 1.56, -20.1], fov: 30, handheld: 0.02 },
    { t: craneStart, pos: [0.0, 1.72, -15.4], target: [0.0, 1.72, -20.1], fov: 32, handheld: 0.01 },
    {
      t: lerp(craneStart, duration, 0.48),
      pos: [0.0, 3.45, -8.2],
      target: [0.0, 2.95, -20.2],
      fov: 39,
      handheld: 0,
    },
    {
      t: duration,
      pos: [...VICTORY_ANCHORS.posterCameraPos],
      target: [...VICTORY_ANCHORS.posterCameraTarget],
      fov: VICTORY_ANCHORS.posterCameraFov,
      ease: 'easeOutCubic',
    },
  ];

  // ---- WorkLink Jumbotron Broadcast Camera Track ----
  const broadcastCamera = [
    {
      start: 0.0,
      end: 6.2,
      spline: 'linear',
      ease: 'inOutCubic',
      keyframes: [
        { t: 0.0, pos: [-8.5, 6.2, 4.5], target: [0.0, 1.6, -6.0], fov: 46, roll: 0, shake: 0 },
        { t: 3.4, pos: [-6.5, 5.4, -4.0], target: [0.0, 1.4, -18.5], fov: 44, roll: 0, shake: 0 },
        { t: 6.2, pos: [-4.0, 3.8, -11.5], target: [0.0, 1.45, -19.8], fov: 40, roll: 0, shake: 0 },
      ],
    },
    {
      start: 6.2,
      end: duration,
      spline: 'linear',
      keyframes: [
        { t: 6.2, pos: [0.0, 1.66, -17.45], target: [0.0, 1.56, -20.1], fov: 35, roll: 0, shake: 0 },
        { t: duration, pos: [0.0, 1.66, -17.45], target: [0.0, 1.56, -20.1], fov: 35, roll: 0, shake: 0 },
      ],
    },
  ];

  const broadcastCameraTrack = [
    { t: 0.0, pos: [-8.5, 6.2, 4.5], target: [0.0, 1.6, -6.0], fov: 46 },
    { t: 3.4, pos: [-6.5, 5.4, -4.0], target: [0.0, 1.4, -18.5], fov: 44 },
    { t: 6.2, cut: true, pos: [0.0, 1.66, -17.45], target: [0.0, 1.56, -20.1], fov: 35 },
    { t: duration, pos: [0.0, 1.66, -17.45], target: [0.0, 1.56, -20.1], fov: 35 },
  ];

  return {
    id: 'victory',
    seenKey: kyle ? 'victory_kyle' : 'victory',
    title: kyle ? 'Victory — Ticket #0001: WONTFIX' : "Victory — You're the Only One Here",
    duration,
    holdAtEnd: false,
    allowSkipFirstTime: false,
    skippable: 'once-seen',
    skipHoldSec: 0.4,
    blendIn: 0.35,
    blendOut: 0.45,
    skipBlendOut: 0.22,
    pauseSim: true,
    hideBossHud: true,
    hideHud: true,
    keepLightingOnExit: true,
    keepCameraOnExit: true,
    holdFinalFrame: true,
    worklinkMode: 'hidden',

    // Dual-schema camera tracks
    mainCamera,
    cameraTrack,
    broadcastCamera,
    broadcastCameraTrack,

    // Dual-schema letterbox tracks (2.39:1 -> eases cleanly out for poster UI)
    letterbox: [
      { t: 0.0, amount: 0.92 },
      { t: 6.1, amount: 0.92 },
      { t: 6.6, amount: 0.48, ease: 'inOutCubic' },
      { t: craneStart, amount: 0.48 },
      { t: duration - 0.9, amount: 0.0, ease: 'outCubic' },
    ],
    letterboxTrack: [
      { t: 0.0, value: 0.92 },
      { t: 6.1, value: 0.92 },
      { t: 6.6, value: 0.48, ease: 'easeInOutCubic' },
      { t: craneStart, value: 0.48 },
      { t: duration - 0.9, value: 0.0, ease: 'easeOutCubic' },
    ],

    // Dual-schema slow-mo timeScale
    timeScale: [
      { t: 0.0, scale: 0.32 },
      { t: 0.85, scale: 1.0, ease: 'outExpo' },
      { t: duration, scale: 1.0 },
    ],
    timeScaleTrack: [
      { t: 0.0, value: 0.32 },
      { t: 0.85, value: 1.0, ease: 'easeOutExpo' },
      { t: duration, value: 1.0 },
    ],

    // Dual-schema film grade / flash / lighting tracks
    grade: [
      { t: 0.0, fadeBlack: 0.0, vignette: 0.42, flashColor: '#4CFF1A', flashAlpha: 0.28, emeraldGlitch: 0.14 },
      { t: 0.55, fadeBlack: 0.0, vignette: 0.44, flashColor: '#4CFF1A', flashAlpha: 0.0, emeraldGlitch: 0.0 },
      { t: 1.67, fadeBlack: 0.0, vignette: 0.48, flashColor: '#F5D278', flashAlpha: 0.0, emeraldGlitch: 0.0 }, // the flash strikes, it doesn't creep up from 0.55 on
      { t: 1.72, fadeBlack: 0.0, vignette: 0.48, flashColor: '#F5D278', flashAlpha: 0.18, emeraldGlitch: 0.0 },
      { t: 2.35, fadeBlack: 0.0, vignette: 0.48, flashColor: '#F5D278', flashAlpha: 0.0, emeraldGlitch: 0.0 },
      { t: 6.4, fadeBlack: 0.0, vignette: 0.56, flashColor: '#4CFF1A', flashAlpha: 0.0, emeraldGlitch: 0.0 },
      { t: duration, fadeBlack: 0.0, vignette: 0.44, flashColor: '#4CFF1A', flashAlpha: 0.0, emeraldGlitch: 0.0 },
    ],
    flashTrack: [
      { t: 0.02, intensity: 0.32, color: '#4cff8a', decay: 0.5 },
      { t: 1.72, intensity: 0.2, color: '#f5d278', decay: 0.4 },
    ],
    gradeTrack: [
      { t: 0.0, vignette: 0.42, saturation: 1.06, contrast: 1.12, exposure: 1.12, bloomStrength: 0.68 },
      { t: 2.8, vignette: 0.48, saturation: 0.88, contrast: 1.08, exposure: 0.96, bloomStrength: 0.42 },
      { t: 6.4, vignette: 0.56, saturation: 0.78, contrast: 1.1, exposure: 0.88, bloomStrength: 0.34 },
      { t: duration, vignette: 0.44, saturation: 0.82, contrast: 1.08, exposure: 0.92, bloomStrength: 0.38 },
    ],
    lightTrack: [
      { t: 0.0, ambient: 0.48, keyIntensity: 1.45, keyColor: '#9effc8', rimIntensity: 1.85, rimColor: '#4cff8a', officeDim: 0.78, skylightOpen: 0.95, emeraldGlow: 0.85 },
      { t: 2.8, ambient: 0.32, keyIntensity: 0.95, keyColor: '#d0e2f5', rimIntensity: 1.1, rimColor: '#6ca8d8', officeDim: 0.88, skylightOpen: 0.65, emeraldGlow: 0.28 },
      { t: 6.2, ambient: 0.16, keyIntensity: 0.62, keyColor: '#9ac4e8', rimIntensity: 0.95, rimColor: '#4ae89a', officeDim: 0.98, skylightOpen: 0.55, emeraldGlow: 0.16 },
      { t: duration, ambient: 0.15, keyIntensity: 0.58, keyColor: '#8ebae0', rimIntensity: 0.9, rimColor: '#3de08c', officeDim: 1.0, skylightOpen: 0.55, emeraldGlow: 0.14 },
    ],

    // ------------------------------------------------------------------------
    // LIFECYCLE HOOKS (UNIVERSAL FOR BOTH SEQUENCERS!)
    // ------------------------------------------------------------------------
    onStart(rawCtx, state) {
      disposeVictoryScene();
      const bCtx = bridgeCtx(rawCtx);
      state._bCtx = bCtx;
      state.kyle = kyle;
      state.runNumber = runNumber;
      state.finalEmp = finalEmp;
      state.totalEmps = totalEmps;
      state.deskPos = resolveDeskChairPos(bCtx);
      state.destruction = resolveDestructionStats(bCtx, params);
      state.scriptData = resolveVictoryScriptData(bCtx, {
        kyle,
        runNumber,
        isPractice: bCtx.isPracticeMode(),
      });
      state.teaser = buildNextQuarterTeaser(runNumber, kyle);
      state.blackoutAmount = 0;
      state.deskActive = false;
      state.showKyleTrophy = false;
      state.musicStarted = false;
      state.soloApplied = false;
      state.loneReactFired = false;
      state.finalized = false;

      // Hide WorkLink during Act I de-overclocking so the Seraph descent is pure full-screen cinema
      safeCall(bCtx.worklink, 'setMode', 'hidden');
      safeCall(bCtx.raw?.worklink, 'setLayout', 'hidden');

      // Attach procedural 3D atmosphere rig (embers, pink slips, moonlight desk cone, Kyle GPU box)
      state.rig = new VictoryAtmosphereRig();
      state.rig.attach(bCtx, { kyle });
      state.soloUi = new VictorySoloFallbackOverlay();

      // Hide defeated employee so Jett stands completely alone
      bCtx.setEmployeeVisible(false);

      // Start hovering as Phase 2 Silicon Seraph before smoothly powering down
      bCtx.setBossForm(2);
      bCtx.setBossWingUnfurl(1.0);
      bCtx.setBossChairVisible(false);
      bCtx.setBossPose([0, 1.45, -6.0], 0, 'seraph_hover', { victoryDescent: true });
    },

    /**
     * Supports BOTH onUpdate(dt, t, ctx, state) (@83 sequencer) AND onUpdate(ctx, t, dt, state) (@82 sequencer)!
     */
    onUpdate(arg1, arg2, arg3, arg4) {
      let dt, t, rawCtx, state;
      if (typeof arg1 === 'number') {
        dt = arg1;
        t = arg2;
        rawCtx = arg3;
        state = arg4;
      } else {
        rawCtx = arg1;
        t = arg2;
        dt = arg3;
        state = arg4;
      }
      if (!state) return;
      const bCtx = state._bCtx || bridgeCtx(rawCtx);
      state._bCtx = bCtx;

      // Smooth Act I De-Overclocking Descent (0.10s -> 2.35s)
      if (t >= 0.1 && t <= 2.45) {
        const u = clamp01((t - 0.1) / 2.25);
        const e = easeInOutCubic(u);
        const y = lerp(1.45, 0.0, e);
        bCtx.setBossPose([0, y, -6.0], 0);
        bCtx.setBossWingUnfurl(clamp01(1.0 - easeOutCubic(u)));
        safeCall(bCtx.bossAnim, 'setHoverHeightOffset', lerp(0.85, 0.0, e));
        safeCall(bCtx.arena, 'setPhaseProgress', clamp01(1.0 - e));
        safeCall(bCtx.arena, 'setPhase2Transform', clamp01(1.0 - e));
        safeCall(bCtx.arena, 'setSkylightOpen', lerp(0.95, 0.62, e));
      }

      // Live word-timed lip-sync on Jett's face across boss_victory_01 / run10 & boss_victory_02!
      let lipLevel = 0;
      const v1Id = state.scriptData?.voice1Id || 'boss_victory_01';
      if (t >= 3.6 && t <= (state.kyle ? 8.65 : 7.65)) {
        lipLevel = sampleLipSyncEnvelope(t - 3.6, v1Id);
      } else if (t >= v2Start && t <= v2Start + 3.45) {
        lipLevel = sampleLipSyncEnvelope(t - v2Start, 'boss_victory_02');
      }
      bCtx.setBossLipSync(lipLevel);

      // Smooth Act II Executive Desk Chair Swivel (3.40s -> 4.95s)
      if (t >= 3.4 && t <= 5.05) {
        const u = clamp01((t - 3.4) / 1.55);
        const yaw = lerp(Math.PI * 0.85, 0.0, easeOutCubic(u));
        bCtx.setBossPose(state.deskPos, yaw);
      }

      // Smooth Act II Counter-Clockwise Blackout & Victory Lighting Ramp (3.75s -> 6.20s)
      // Keep victoryProgress <= 0.45 until 6.22s so the 3D North Jumbotron snaps to "You're the only one here."
      // in exact sync with the last tile leaving!
      if (t >= 3.75 && t < 6.22) {
        const u = clamp01((t - 3.75) / 2.45);
        const v = easeInOutCubic(u);
        state.blackoutAmount = v;
        safeCall(bCtx.arena, 'setVictoryMode', v * 0.45);
        safeCall(bCtx.arena, 'setOfficeDim', lerp(0.78, 0.96, v));
        safeCall(bCtx.arena, 'setSkylightOpen', lerp(0.62, 0.55, v));
      }

      // Drive @74 materials lighting mood cleanly in victory mode
      safeCall(bCtx.materials, 'updateLighting', dt, {
        elapsed: t,
        phase: t < 1.75 ? 2 : 1,
        phaseProgress: t < 2.35 ? clamp01(1.0 - (t - 0.1) / 2.25) : 0,
        defeatedCount: state.totalEmps,
        totalEmployees: state.totalEmps,
        runNumber: state.runNumber,
        mode: 'victory',
      });

      state.rig?.update(t, {
        blackoutAmount: state.blackoutAmount,
        deskActive: state.deskActive,
        showKyleTrophy: state.showKyleTrophy,
      });
    },

    // ------------------------------------------------------------------------
    // DIRECTED CUES (CRITICAL CUES ALWAYS RUN ON SKIP!)
    // ------------------------------------------------------------------------
    cues: [
      makeCue(0.02, 'victory_p2_powerdown', {
        run(bCtx) {
          bCtx.music('silent', 0.25);
          bCtx.sfx('p2_powerdown', { gain: 0.9 });
          bCtx.emitVfx('emerald_dissipate', [0, 1.6, -6.0], { scale: 1.4 });
        },
      }),

      makeCue(0.65, 'victory_elegy_music', {
        critical: true,
        run(bCtx, state) {
          state.musicStarted = true;
          bCtx.music('victory_elegy', 1.4);
        },
      }),

      makeCue(1.75, 'victory_revert_p1', {
        critical: true,
        run(bCtx) {
          bCtx.setBossForm(1);
          bCtx.setBossWingUnfurl(0);
          bCtx.setBossJacketVisible(true);
          bCtx.setBossPose([0, 0, -6.0], 0, 'victory_brush_jacket');
          bCtx.emitVfx('wafer_dust_burst', [0, 1.5, -6.0], { scale: 0.85, color: '#f5d278' });
        },
      }),

      makeCue(1.95, 'victory_banner_headcount', {
        run(bCtx, state) {
          bCtx.sfx('ui_phase_banner', { gain: 0.78 });
          // No big words here: they stood there with the last employee and come back with the buttons. This moment belongs to him
        },
      }),

      makeCue(3.4, 'victory_settle_at_desk', {
        critical: true,
        run(bCtx, state) {
          bCtx.setBossChairVisible(true);
          bCtx.setBossPose(state.deskPos, Math.PI * 0.85, 'alone_at_desk');
          bCtx.sfx('boss_chair_spin', { gain: 0.52, pitch: 0.86 });
          state.deskActive = true;
          if (state.kyle) state.showKyleTrophy = true;
        },
      }),

      makeCue(3.75, 'victory_blackout_cascade', {
        critical: true,
        run(bCtx, state) {
          safeCall(bCtx.arena, 'setDefeatedCount', state.totalEmps, state.totalEmps);
          triggerArenaBlackout(bCtx, 2.6);
        },
      }),

      // Exact MP3-locked start (t=3.60s): boss_victory_01 (3.99s -> 7.59s) / boss_victory_run10 (4.96s -> 8.56s)
      makeCue(3.6, 'victory_voice_01', {
        run(bCtx, state) {
          bCtx.voice(state.scriptData.voice1Id, {
            mode: 'normal',
            priority: 100,
            speaker: 'JETT MERCER',
            speakerId: 'jett',
            speakerName: 'Jett Mercer',
            speakerRole: 'Founder & CEO',
            speakerColor: '#76B900',
            text: state.scriptData.text1,
            duration: state.kyle ? 5.0 : 4.0,
          });
        },
      }),

      makeCue(5.55, 'victory_oven_distant_ding', {
        run(bCtx) {
          bCtx.sfx('env_oven_burst', { gain: 0.2, pitch: 1.48, pos: VICTORY_ANCHORS.gpuOven });
          bCtx.emitVfx('ember_puff', VICTORY_ANCHORS.gpuOven, { scale: 0.45, color: '#ff8a3a' });
        },
      }),

      makeCue(6.22, 'victory_worklink_last_tile_off', {
        critical: true,
        run(bCtx, state) {
          state.soloApplied = true;
          state.blackoutAmount = 1.0;
          bCtx.sfx('ui_tile_leave', { gain: 0.85 });
          applyWorkLinkSoloState(bCtx, {
            finalEmp: state.finalEmp,
            totalEmps: state.totalEmps,
            spawnSoloReact: false,
            scriptData: state.scriptData,
          });
          const leftMsg = state.kyle
            ? 'Kyle from QA left the meeting (filed 47 tickets before disconnecting).'
            : `${state.finalEmp.shortName} left the meeting.`;
          postWorkLinkChat(bCtx, 'WorkLink', leftMsg, 'system');
          state.soloUi?.mountIfNeeded({
            showCenterCard: true,
            headline: state.scriptData.soloHeadline,
            subtext: state.scriptData.soloSubtext,
          });
        },
      }),

      makeCue(7.15, 'victory_prismai_summary_chat', {
        critical: true,
        run(bCtx, state) {
          bCtx.sfx('ui_chat_ping', { gain: 0.58 });
          const summaryMsg = buildPrismAISummaryLine(state.destruction, state.runNumber, {
            kyle: state.kyle,
            stats: params.stats,
          });
          postWorkLinkChat(bCtx, 'PrismAI', summaryMsg, 'system');
        },
      }),

      // Exact MP3-locked start (v2Start = 8.05s std / 9.05s Kyle -> +460ms gap after voice 1!):
      // boss_victory_02 = 3.40s ("Hello? Anyone still on the bridge? ...Good talk.")
      makeCue(v2Start, 'victory_voice_02', {
        run(bCtx, state) {
          bCtx.setBossPose(state.deskPos, 0.0, 'victory_webcam_lean');
          bCtx.setBossExpression('keynote');
          bCtx.triggerGlassesGlint(1.05, 0x4cff8a);
          bCtx.voice(state.scriptData.voice2Id, {
            mode: 'worklink',
            priority: 100,
            speaker: 'JETT MERCER',
            speakerId: 'jett',
            speakerName: 'Jett Mercer',
            speakerRole: 'Founder & CEO (Organizer)',
            speakerColor: '#76B900',
            text: state.scriptData.text2,
            duration: 3.45,
          });
        },
      }),

      // Iconic anime-CEO rimless glasses emerald glint right on "...Good talk."!
      makeCue(v2Start + 2.74, 'victory_good_talk_glasses_glint', {
        run(bCtx) {
          bCtx.setBossExpression('smug');
          bCtx.triggerGlassesGlint(1.3, 0x4cff8a);
        },
      }),

      makeCue(v2Start + 1.1, 'victory_jett_chat_closing', {
        critical: true,
        run(bCtx, state) {
          bCtx.sfx('ui_chat_ping', { gain: 0.45 });
          postWorkLinkChat(bCtx, 'Jett Mercer', state.scriptData.closingJettLine, 'chat');
        },
      }),

      // Exact 200ms beat AFTER "...Good talk." finishes -> crisp mouse click -> lone 👍 floats up!
      makeCue(thumbsUpAt, 'victory_lone_thumbs_up', {
        critical: true,
        run(bCtx, state) {
          state.loneReactFired = true;
          bCtx.sfx('ui_click', { gain: 0.78 });
          bCtx.setBossPose(state.deskPos, 0.0, 'alone_at_desk');

          const emoji = state.scriptData.selfReactEmoji || '👍';
          const handled = safeCall(bCtx.worklink, 'spawnReaction', emoji, 1);
          safeCall(bCtx.tiles, 'setSoloState', true, { spawnSoloReact: true });
          if (handled === undefined) {
            state.soloUi?.spawnFloatingEmoji(emoji);
          }
          postWorkLinkChat(bCtx, 'WorkLink', state.scriptData.selfReactCaption, 'system');
          bCtx.emit('worklink:react', { emoji, count: 1, solo: true });
        },
      }),

      makeCue(thumbsUpAt + 0.5, 'victory_delivery_failed_chat', {
        critical: true,
        run(bCtx, state) {
          postWorkLinkChat(bCtx, 'WorkLink', state.scriptData.closingSystemFollowup, 'system');
        },
      }),

      makeCue(thumbsUpAt + 0.9, 'victory_next_quarter_teaser', {
        critical: true,
        run(bCtx, state) {
          if (!bCtx.isPracticeMode()) {
            bCtx.sfx('ui_chat_ping', { gain: 0.45 });
            postWorkLinkChat(bCtx, state.teaser.sender, state.teaser.text, state.teaser.tag);
          }
        },
      }),

      makeCue(duration - 0.75, 'victory_reveal_actions', {
        critical: true,
        run(bCtx, state) {
          if (bCtx.progression && !bCtx.isPracticeMode()) {
            safeCall(bCtx.progression, 'unlockAchievement', 'only_one_here');
            if (state.kyle) safeCall(bCtx.progression, 'unlockAchievement', 'wontfix');
          }
          const summary = buildVictorySummary(bCtx, params, state);
          state.victorySummary = summary;
          safeCall(bCtx.raw, 'showVictoryScreen', summary);
          safeCall(bCtx.overlays, 'showVictory', summary);
          safeCall(bCtx.overlays, 'showResult', 'victory', summary);
          safeCall(bCtx.menus, 'showVictoryActions', summary);
          bCtx.emit('cinematic:victory-complete', summary);
        },
      }),
    ],

    // ------------------------------------------------------------------------
    // SKIP-SAFE IDEMPOTENT FINAL STATE (HANDS OFF TO LIVING AMBIENT TABLEAU)
    // ------------------------------------------------------------------------
    applyFinalState(rawCtx, state, meta = {}) {
      if (state.finalized) return;
      state.finalized = true;

      const bCtx = state._bCtx || bridgeCtx(rawCtx);
      state._bCtx = bCtx;
      const skipped = Boolean(meta?.skipped || state?.skipped);
      const aborted = Boolean(meta?.aborted || state?.aborted);
      const deskPos = state.deskPos || resolveDeskChairPos(bCtx);

      state.blackoutAmount = 1.0;
      state.deskActive = true;
      state.showKyleTrophy = Boolean(state.kyle);

      bCtx.setEmployeeVisible(false);
      bCtx.setBossForm(1);
      bCtx.setBossWingUnfurl(0);
      bCtx.setBossLipSync(0);
      bCtx.setBossExpression('keynote');
      safeCall(bCtx.bossAnim, 'setHoverHeightOffset', 0);
      bCtx.setBossJacketVisible(true);
      bCtx.setBossChairVisible(true);
      bCtx.setBossPose(deskPos, 0.0, 'alone_at_desk');

      safeCall(bCtx.arena, 'setPhase2Transform', 0);
      safeCall(bCtx.arena, 'setPhaseProgress', 0);
      safeCall(bCtx.arena, 'setSkylightOpen', 0.55);
      safeCall(bCtx.arena, 'setOfficeDim', 1.0);
      safeCall(bCtx.arena, 'setDefeatedCount', state.totalEmps || totalEmps, state.totalEmps || totalEmps);
      safeCall(bCtx.arena, 'setVictoryMode', 1.0);

      if (skipped) {
        triggerArenaBlackout(bCtx, 0.15);
        bCtx.clearSubtitle();
        bCtx.clearBanner();
      }

      if (!state.soloApplied || skipped) {
        state.soloApplied = true;
        applyWorkLinkSoloState(bCtx, {
          finalEmp: state.finalEmp || finalEmp,
          totalEmps: state.totalEmps || totalEmps,
          spawnSoloReact: !aborted && !state.loneReactFired,
          scriptData: state.scriptData || resolveVictoryScriptData(bCtx, { kyle, runNumber, isPractice: false }),
        });
      }

      if (!state.musicStarted) {
        state.musicStarted = true;
        bCtx.music('victory_elegy', 0.8);
      }

      if (!aborted) {
        const summary =
          state.victorySummary ||
          buildVictorySummary(bCtx, params, {
            kyle: Boolean(state.kyle),
            runNumber: state.runNumber || runNumber,
            finalEmp: state.finalEmp || finalEmp,
            destruction: state.destruction || resolveDestructionStats(bCtx, params),
            scriptData: state.scriptData || resolveVictoryScriptData(bCtx, { kyle, runNumber, isPractice: false }),
            teaser: state.teaser || buildNextQuarterTeaser(runNumber, kyle),
          });
        if (!state.victorySummary) {
          state.victorySummary = summary;
          safeCall(bCtx.raw, 'showVictoryScreen', summary);
          safeCall(bCtx.overlays, 'showVictory', summary);
          safeCall(bCtx.overlays, 'showResult', 'victory', summary);
          safeCall(bCtx.menus, 'showVictoryActions', summary);
          bCtx.emit('cinematic:victory-complete', summary);
        }

        // Start living breathing ambient crane hold + Self-React Easter egg!
        startVictoryAmbientHold(bCtx, {
          rig: state.rig,
          soloUi: state.soloUi,
          kyle: Boolean(state.kyle),
          deskPos,
          scriptData: state.scriptData,
        });
      } else {
        state.rig?.dispose();
        state.soloUi?.dispose();
      }
    },

    onEnd(rawCtx, state, { skipped = false } = {}) {
      // If sequencer exited via stop({ silent: true }) or abort, ensure zero lingering handles
      if (state?.aborted) {
        disposeVictoryScene();
      } else if (state && !state.finalized) {
        this.applyFinalState(rawCtx, state, { skipped, aborted: false });
      }
    },
  };
}

/**
 * Multi-scene registry helper consumed automatically by CinematicDirector.loadAllScenes().
 */
export function registerScenes(director) {
  if (director && typeof director.register === 'function') {
    director.register('victory', createVictoryScene);
  }
}

export default createVictoryScene;
