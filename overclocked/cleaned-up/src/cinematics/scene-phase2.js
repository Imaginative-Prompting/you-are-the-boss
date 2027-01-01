/**
 * OVERCLOCKED: THE LAST ALL-HANDS
 * Phase 2 Transformation Directed Scene — "MERCER, OVERCLOCKED SINGULARITY"
 * File: src/cinematics/scene-phase2.js
 * Owner: Session 84 (@cinematics)
 *
 * Exports (matched to src/cinematics/sequencer.js & src/cinematics/index.js):
 * - registerScenes(director)                   // Registers 'phase2' & 'phase2_fast' (+ aliases)
 * - createPhase2Scene(payload, ctx)            // Full first-time 9.25s AAA spectacle (word-synced!)
 * - createPhase2FastScene(payload, ctx)        // Brisk repeat 2.45s transformation (word-synced!)
 * - createPhase2FullScene / createPhase2ShortScene (compat aliases)
 * - default export: createPhase2Scene
 *
 * Word-Locked Film Direction (Full 9.25s, locked to assets/audio/voice/boss/boss_p2_full_01/02.json):
 *   Shot 1 (0.00-3.55s): "You broke the executive chair." -> 1.95s "Fine." (emerald glasses glint!) ->
 *                        "Thermal limiters..." (redline shudder + Maren Override floor voltage arc!).
 *   Shot 2 (3.55-4.55s): EXACT on "off." — HARD CUT Chair Shatter Detonation, 22-piece rigid shatter +
 *                        56-shard electromagnetic levitation debris + Ray-Traced Prism Ascension Column.
 *   Shot 3 (4.55-6.20s): HARD CUT Cathedral Ascension Orbit — P1->P2 Silicon Seraph swap, 6-petal
 *                        triangular skylight retraction, spinning Astrolabe Halo, sequential 3-pair
 *                        GPU radiator wing unfurl with cryo plumes, storm constellation & Halberd Forge.
 *   Shot 4 (6.20-7.35s): HARD CUT 1.15s WorkLink Jumbotron Panic Wall Cut — North curved LED wall
 *                        trembling while all remaining tiles panic live & 135 kW alert floods chat!
 *   Shot 5 (7.35-9.25s): HARD CUT Symmetrical Poster Frame + "Behold the next architecture." + Banner
 *                        "MERCER, OVERCLOCKED SINGULARITY" -> Continuous zero-snap sweep into P2 combat!
 *
 * Runtime: 100% Native ES Module (.js), zero top-level Three.js/DOM imports (Node headless-safe),
 * zero forbidden trademarks, 100% skip-safe via critical cues + idempotent applyFinalState().
 */

import { SCENE_IDS } from './sequencer.js';
import { createPhase2VFX } from './phase2-vfx.js';
import * as DIALOGUE from '../data/dialogue.js';

const PHASE2_SCRIPT = DIALOGUE?.PHASE2_SCRIPT || DIALOGUE?.default?.PHASE2_SCRIPT || null;
const VOICE_LINES =
  DIALOGUE?.VOICE_LINES ||
  DIALOGUE?.BOSS_LINES ||
  DIALOGUE?.default?.VOICE_LINES ||
  null;

// ============================================================================
// CONSTANTS & EXACT MEASURED WORD-TIMING LIP-SYNC TABLES (@90 MP3/JSON SYNC)
// ============================================================================

const FULL_DURATION = 9.25;
const FAST_DURATION = 2.45;
const FULL_SHATTER_T = 3.55; // Exact millisecond of "off." in boss_p2_full_01 (starts @ 0.06s)
const FULL_SWAP_T = 4.55;    // P1 -> P2 Silicon Seraph plasma ignition
const FAST_SHATTER_T = 0.85; // Exact millisecond of "off." in boss_p2_fast_01 (starts @ 0.00s)
const FAST_SWAP_T = 1.02;

const ARENA_CAM_MAX_R = 20.4;
const ARENA_EMP_MAX_R = 16.0;
const P2_HOVER_HEIGHT = 1.2;

const BANNER_TITLE = PHASE2_SCRIPT?.bannerTitle || 'MERCER, OVERCLOCKED SINGULARITY';
const BANNER_SUBTITLE = PHASE2_SCRIPT?.bannerSubtitle || '135 kW LIQUID-COOLED EXECUTIVE ARCHITECTURE';

// Exact word [start, end] envelopes from assets/audio/voice/boss/boss_p2_*.json
const WORD_ENVELOPES = Object.freeze({
  boss_p2_full_01: [
    [0.054, 0.214], [0.294, 0.454], [0.494, 0.534], [0.614, 1.094], [1.254, 1.694],
    [1.894, 2.414], [2.614, 2.854], [2.934, 3.334], [3.494, 3.894],
  ],
  boss_p2_full_02: [
    [0.067, 0.547], [0.587, 0.627], [0.867, 1.107], [1.187, 2.027],
    [2.227, 2.387], [2.467, 2.627], [2.787, 2.947], [3.027, 3.187], [3.267, 3.987],
  ],
  boss_p2_fast_01: [
    [0.059, 0.299], [0.379, 0.779], [0.859, 1.419], [1.579, 2.319],
  ],
  boss_p2_fast_02: [
    [0.003, 0.323], [0.363, 1.083], [1.283, 1.603], [1.643, 1.683], [1.763, 2.460],
  ],
});

const FALLBACK_TEXT = Object.freeze({
  boss_p2_full_01:
    VOICE_LINES?.boss_p2_full_01?.text ||
    'You broke the executive chair. Fine. Thermal limiters off.',
  boss_p2_full_02:
    VOICE_LINES?.boss_p2_full_02?.text ||
    'Behold the next architecture. One hundred thirty-five kilowatts. Four times the frames. Zero headcount.',
  boss_p2_fast_01:
    VOICE_LINES?.boss_p2_fast_01?.text ||
    'Thermal limiters off. Overclocking.',
  boss_p2_fast_02:
    VOICE_LINES?.boss_p2_fast_02?.text ||
    'Enough demos. Straight to production.',
  marenQuip: 'Stay sharp. Dual-lances online—no more rolly chair.',
  kyleQuip: 'Nice, Phase Two skip missed. Sub-three-minute PB is still alive.',
});

// WeakMap cache so repeated Phase 2 transitions across a run reuse GPU buffers with zero leaks
const _vfxByScene = new WeakMap();
let _cachedThree = null;
let _cachedThreePromise = null;
let _fastVoiceToggle = 0;

// ============================================================================
// MATH, WORD-SYNCED LIP-SYNC & ARENA-SAFE FRAMING HELPERS
// ============================================================================

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / Math.max(e1 - e0, 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
}

function sampleWordLipSync(lineId, localTimeSec) {
  if (localTimeSec < 0) return 0;
  const spans = WORD_ENVELOPES[lineId];
  if (!spans) return 0.30 + 0.45 * Math.abs(Math.sin(localTimeSec * 11.0)); // no word table: plain talking
  for (let i = 0; i < spans.length; i++) {
    const [s, e] = spans[i];
    if (localTimeSec >= s && localTimeSec <= e) {
      const u = (localTimeSec - s) / Math.max(e - s, 0.02);
      const env = Math.sin(u * Math.PI);
      const syllable = 0.65 + 0.35 * Math.abs(Math.sin(localTimeSec * 21.0));
      return clamp(env * syllable, 0, 1);
    }
  }
  return 0;
}

function toArr3(v, fb = [0, 0, 0]) {
  if (!v) return [fb[0], fb[1], fb[2]];
  if (Array.isArray(v)) return [Number(v[0]) || 0, Number(v[1]) || 0, Number(v[2]) || 0];
  if (typeof v === 'object') return [Number(v.x) || 0, Number(v.y) || 0, Number(v.z) || 0];
  return [fb[0], fb[1], fb[2]];
}

function safeCall(obj, fnName, ...args) {
  try {
    if (obj && typeof obj[fnName] === 'function') {
      return obj[fnName](...args);
    }
  } catch (err) {
    if (typeof console !== 'undefined' && console.warn) {
      console.warn(`[scene-phase2] Hook ${fnName} failed:`, err);
    }
  }
  return undefined;
}

function clampArenaCam(pos) {
  const x = pos[0];
  const y = clamp(pos[1], 0.65, 17.2);
  const z = pos[2];
  const r = Math.hypot(x, z);
  if (r > ARENA_CAM_MAX_R && r > 1e-4) {
    const s = ARENA_CAM_MAX_R / r;
    return [x * s, y, z * s];
  }
  return [x, y, z];
}

function normalizeXZ(dx, dz, fbX = 0, fbZ = 1) {
  const l = Math.hypot(dx, dz);
  if (l < 1e-4) return [fbX, fbZ];
  return [dx / l, dz / l];
}

// ============================================================================
// CONTEXT & RUNTIME HANDLE RESOLUTION (FLAT ctx OR NESTED ctx.deps)
// ============================================================================

function getRootCtx(ctx) {
  if (!ctx) return {};
  return ctx.deps ? { ...ctx.deps, ...ctx } : ctx;
}

function resolveHandles(ctx) {
  const r = getRootCtx(ctx);
  const boss = r.boss || null;
  const arena = r.arena || null;
  const worklink = r.worklink || null;

  const zone05 =
    safeCall(arena, 'getZone', 'zone-05-ceiling-gantry') ||
    arena?.zones?.get?.('zone-05-ceiling-gantry') ||
    r.zone05 ||
    null;
  const zone06 =
    safeCall(arena, 'getZone', 'zone-06-skyline-vista') ||
    arena?.zones?.get?.('zone-06-skyline-vista') ||
    r.zone06 ||
    null;
  const materials =
    r.materials || arena?.materials || arena?.lighting || arena?.lightRig || null;

  const bossAnim = r.bossAnim || boss?.anim || boss?.animator || null;
  const modelP1 = r.modelP1 || boss?.modelP1 || boss?.p1Model || boss?.models?.p1 || null;
  const chairModel =
    r.chair || r.chairModel || boss?.chair || boss?.chairModel || boss?.models?.chair || null;
  const modelP2 = r.modelP2 || boss?.modelP2 || boss?.p2Model || boss?.models?.p2 || null;

  const tiles =
    r.worklinkTiles || r.tiles || r.meetingTiles || worklink?.tilesController || worklink?.tiles || worklink?.meetingTiles || null;
  const chat =
    r.worklinkChat || r.chat || r.meetingChat || worklink?.chatController || worklink?.chat || worklink?.meetingChat || null;
  const overlays = r.overlays || null;
  const audio = r.audio || null;
  const employee = r.employee || null;
  const employeeRig = r.employeeRig || employee?.rig || employee?.visualRig || null;
  const bus = r.bus || r.events || null;
  const vfx = r.vfx || null;
  const camera = r.camera || null;
  const sim = r.sim || null;

  const scene =
    r.scene ||
    r.renderer?.scene ||
    arena?.scene ||
    arena?.root?.parent ||
    arena?.group?.parent ||
    null;

  const THREE =
    r.THREE ||
    r.renderer?.THREE ||
    _cachedThree ||
    (typeof window !== 'undefined' ? window.THREE : null) ||
    null;

  return {
    THREE,
    scene,
    boss,
    bossAnim,
    modelP1,
    chairModel,
    modelP2,
    arena,
    zone05,
    zone06,
    materials,
    worklink,
    tiles,
    chat,
    overlays,
    audio,
    employee,
    employeeRig,
    bus,
    vfx,
    camera,
    sim,
  };
}

function readBossPos(handles, payload = null) {
  const simBoss = handles.sim?.state?.boss || handles.sim?.boss;
  const p =
    payload?.bossPos ??
    safeCall(handles.boss, 'getPosition') ??
    handles.boss?.simState?.pos ??
    handles.boss?.root?.position ??
    handles.bossAnim?.rootGroup?.position ??
    handles.boss?.group?.position ??
    handles.boss?.position ??
    handles.boss?.pos ??
    (simBoss?.pos ? simBoss.pos : typeof simBoss?.x === 'number' ? { x: simBoss.x, y: 0, z: simBoss.z } : null);
  const arr = toArr3(p, [0, 0, -6.0]);
  return [arr[0], 0, arr[2]]; // Always ground-anchor transform origin at Y=0
}

function readEmployeePos(handles, payload = null) {
  const empState = handles.employee?.state || handles.sim?.state?.employee || handles.sim?.employee;
  const p =
    payload?.empPos ??
    safeCall(handles.employee, 'getPosition') ??
    handles.employee?.simState?.pos ??
    handles.employeeRig?.group?.position ??
    handles.employee?.group?.position ??
    handles.employee?.position ??
    handles.employee?.pos ??
    (empState?.pos ? empState.pos : typeof empState?.x === 'number' ? { x: empState.x, y: 0, z: empState.z } : null);
  const arr = toArr3(p, [0, 0, 8.0]);
  return [arr[0], 0, arr[2]];
}

function readActiveEmployee(payload, handles) {
  return (
    payload?.employee ||
    handles.employee?.state ||
    safeCall(handles.employee, 'getActiveEmployee') ||
    handles.sim?.state?.employee ||
    handles.sim?.employee ||
    handles.sim?.activeEmployee ||
    null
  );
}

function ensurePhase2VFX(handles, state) {
  if (state.custom.vfxRig) return state.custom.vfxRig;
  if (!handles.scene) return null;

  if (handles.THREE) {
    let rig = _vfxByScene.get(handles.scene);
    if (!rig) {
      try {
        rig = createPhase2VFX(handles.THREE, handles.scene);
        _vfxByScene.set(handles.scene, rig);
      } catch (err) {
        if (typeof console !== 'undefined') console.warn('[scene-phase2] VFX init failed:', err);
        return null;
      }
    }
    state.custom.vfxRig = rig;
    return rig;
  }

  if (typeof window !== 'undefined' && !_cachedThreePromise) {
    _cachedThreePromise = import('three')
      .then((mod) => {
        _cachedThree = mod;
        return mod;
      })
      .catch(() => null);
  }
  return null;
}

// ============================================================================
// DYNAMIC CAMERA FRAMING BASIS (INTERIOR-BIASED & ZERO-SNAP GAMEPLAY HANDOFF)
// ============================================================================

function getCombatBasis(ctx, state) {
  const h = state.custom.handles || resolveHandles(ctx);
  const bp = state.custom.bossOrigin || readBossPos(h, state.payload);
  const ep = state.custom.empOrigin || readEmployeePos(h, state.payload);

  const [fx, fz] = normalizeXZ(ep[0] - bp[0], ep[2] - bp[2], 0, 1);
  // ARCHITECTURE.md +Y up, forward=(sin yaw, 0, cos yaw) -> right=(cos yaw, 0, -sin yaw) = (fz, 0, -fx)
  const rx = fz;
  const rz = -fx;

  let sideSign = 1;
  if (Math.hypot(bp[0], bp[2]) > 8.2) {
    const dotInward = rx * -bp[0] + rz * -bp[2];
    sideSign = dotInward >= 0 ? 1 : -1;
  }

  return { bp, ep, fx, fz, rx, rz, sideSign, yaw: Math.atan2(fx, fz) };
}

function bossCamPoint(right, up, front, useInteriorSide = true) {
  return (ctx, state) => {
    const b = getCombatBasis(ctx, state);
    const s = useInteriorSide ? b.sideSign : 1;
    return clampArenaCam([
      b.bp[0] + b.rx * (right * s) + b.fx * front,
      up,
      b.bp[2] + b.rz * (right * s) + b.fz * front,
    ]);
  };
}

function bossTargetPoint(right, up, front) {
  return (ctx, state) => {
    const b = getCombatBasis(ctx, state);
    return [
      b.bp[0] + b.rx * (right * b.sideSign) + b.fx * front,
      up,
      b.bp[2] + b.rz * (right * b.sideSign) + b.fz * front,
    ];
  };
}

function getJumbotronCenter(ctx, state) {
  const h = state.custom.handles || resolveHandles(ctx);
  const anchors = safeCall(h.arena, 'getAnchors') || h.arena?.anchors;
  if (anchors?.jumbotronCenter) {
    return toArr3(anchors.jumbotronCenter.pos || anchors.jumbotronCenter, [0, 8.8, -22.0]);
  }
  return [0, 8.8, -22.0];
}

function computeP2GameplayPose(ctx, state) {
  const h = state.custom.handles || resolveHandles(ctx);
  const b = getCombatBasis(ctx, state);
  const liveBossY =
    h.bossAnim?.rootGroup?.position?.y ??
    h.boss?.root?.position?.y ??
    h.sim?.boss?.y ??
    0;
  const bossP2 = { x: b.bp[0], y: liveBossY, z: b.bp[2] };
  const empP = state.custom.empPushedPos || b.ep;
  const targetP = { x: empP[0], y: 0, z: empP[2] };

  if (h.camera && typeof h.camera.computeGameplayPose === 'function') {
    try {
      const pose = h.camera.computeGameplayPose(bossP2, targetP, 2);
      const tgt = pose?.target || pose?.lookAt;
      if (pose && pose.pos && tgt) {
        return {
          pos: clampArenaCam(toArr3(pose.pos)),
          target: toArr3(tgt),
          fov: typeof pose.fov === 'number' ? pose.fov : 56,
        };
      }
    } catch {
      // fall through to deterministic P2 shoulder pose
    }
  }

  const camPos = clampArenaCam([
    b.bp[0] - b.fx * 7.4 - b.fz * 0.45,
    4.35,
    b.bp[2] - b.fz * 7.4 + b.fx * 0.45,
  ]);
  const lookTarget = [
    lerp(b.bp[0], empP[0], 0.56),
    1.8,
    lerp(b.bp[2], empP[2], 0.56),
  ];
  return { pos: camPos, target: lookTarget, fov: 56 };
}

// ============================================================================
// OPPONENT CLASSIFICATION, AUDIO, OVERLAYS, WORKLINK & ENVIRONMENT HELPERS
// ============================================================================

function classifyOpponent(payload, handles) {
  const emp = readActiveEmployee(payload, handles);
  const id = String(
    payload?.forcedByEmployeeId || emp?.id || emp?.employeeId || ''
  ).toLowerCase();
  const reason = String(payload?.reason || '').toLowerCase();

  const isMaren =
    id.includes('maren') || id.includes('emp-10') || id.includes('emp_10') || reason === 'maren_override';
  const isKyle = id.includes('kyle') || id.includes('emp-13') || id.includes('emp_13');
  const isSecret =
    isKyle ||
    id.includes('auditor') ||
    id.includes('quinn') ||
    id.includes('vera') ||
    id.includes('emp-11') ||
    id.includes('hank') ||
    id.includes('emp-12');
  const isMarenOverride = isMaren && (reason === 'maren_override' || Boolean(payload?.forcedByEmployeeId));

  return { emp, id, isMaren, isKyle, isSecret, isMarenOverride };
}

function getTargetP2Music(opp) {
  if (opp.isMaren) return 'p2_climax';
  if (opp.isSecret) return 'secret_duel';
  return 'p2_seraph';
}

function playSfx(handles, sfxId, opts = {}) {
  if (handles.audio) {
    if (typeof handles.audio.playSfx === 'function') {
      safeCall(handles.audio, 'playSfx', sfxId, opts);
      return;
    }
    if (typeof handles.audio.play === 'function') {
      safeCall(handles.audio, 'play', sfxId, opts);
      return;
    }
  }
  safeCall(handles.bus, 'emit', 'audio:sfx', { id: sfxId, ...opts });
}

function setMusic(handles, musicState, fadeSec = 0.45) {
  if (handles.audio) {
    if (typeof handles.audio.setMusicState === 'function') {
      safeCall(handles.audio, 'setMusicState', musicState, { fadeSec });
      return;
    }
    if (typeof handles.audio.crossfadeMusic === 'function') {
      safeCall(handles.audio, 'crossfadeMusic', musicState, fadeSec);
      return;
    }
  }
  safeCall(handles.bus, 'emit', 'audio:music', { state: musicState, fadeSec });
}

function playBossVoice(handles, lineId, durationSec, mode = 'p2') {
  const text = FALLBACK_TEXT[lineId] || VOICE_LINES?.[lineId]?.text || '';
  const speakerRole = mode === 'p2' ? 'OVERCLOCKED SINGULARITY' : 'FOUNDER & CEO';

  if (handles.audio && typeof handles.audio.playVoice === 'function') {
    safeCall(handles.audio, 'playVoice', lineId, {
      mode,
      priority: 100,
      speakerId: 'jett',
      speakerName: 'JETT MERCER',
      speakerRole,
      text,
      duration: durationSec,
    });
    return;
  }

  if (handles.overlays && typeof handles.overlays.showSubtitle === 'function') {
    safeCall(handles.overlays, 'showSubtitle', {
      speakerId: 'jett',
      speakerName: 'JETT MERCER',
      speakerRole,
      text,
      durationMs: Math.round(durationSec * 1000),
      phase: mode === 'p2' ? 2 : 1,
    });
  } else {
    safeCall(handles.bus, 'emit', 'subtitle:show', {
      speakerId: 'jett',
      speakerName: 'JETT MERCER',
      speakerRole,
      text,
      durationMs: Math.round(durationSec * 1000),
    });
  }
}

function showPhase2TitleBanner(handles, subtitle, durationMs = 2600) {
  const spec = {
    title: BANNER_TITLE,
    subtitle: subtitle || BANNER_SUBTITLE,
    phase: 2,
    durationMs,
  };
  if (handles.overlays) {
    if (typeof handles.overlays.showPhase2Banner === 'function') {
      safeCall(handles.overlays, 'showPhase2Banner', spec);
      return;
    }
    if (typeof handles.overlays.showBanner === 'function') {
      safeCall(handles.overlays, 'showBanner', { ...spec, style: 'phase2' });
      return;
    }
  }
  safeCall(handles.bus, 'emit', 'banner:show', { ...spec, style: 'phase2' });
}

/** The moment the chair breaks: beam, dome and flying pieces (render/vfx.js, render/debris-renderer.js) start with it. */
function emitShatter(handles, state) {
  const [x, , z] = state.custom.bossOrigin;
  safeCall(handles.bus, 'emit', 'boss:phase2:shatter', { boss: { x, y: 0.9, z } });
}

function driveEnvironmentP2(handles, progress01, skylight01, chandelier01) {
  const p = clamp(progress01, 0, 1);
  const sky = clamp(skylight01, 0, 1);
  const chan = clamp(chandelier01, 0, 1);

  safeCall(handles.arena, 'setPhaseProgress', p);
  safeCall(handles.arena, 'setPhase2Transform', p);
  safeCall(handles.arena, 'setSkylightOpen', sky);

  const z5h = handles.zone05?.hooks || handles.zone05;
  safeCall(z5h, 'setSkylightOpen', sky);
  safeCall(z5h, 'setChandelierOverclock', chan);

  const z6h = handles.zone06?.hooks || handles.zone06;
  safeCall(z6h, 'setPhase2Progress', p);

  safeCall(handles.materials, 'setPhaseBlend', p);
}

function triggerWorkLinkPanic(handles, isFirstTime) {
  safeCall(handles.tiles, 'triggerPhase2Shock');
  safeCall(handles.tiles, 'setBossPhase', 2);
  safeCall(handles.worklink, 'setAllTilesState', 'shocked');

  if (handles.chat && typeof handles.chat.triggerPhase2Panic === 'function') {
    safeCall(handles.chat, 'triggerPhase2Panic', isFirstTime);
  } else if (handles.worklink && typeof handles.worklink.postChat === 'function') {
    if (isFirstTime) {
      safeCall(
        handles.worklink,
        'postChat',
        'WorkLink',
        'Transcription paused: ambient thermal output exceeds 1,000W',
        'alert'
      );
      safeCall(
        handles.worklink,
        'postChat',
        'Elena (Sr. Graphics)',
        'IS HE LIQUID-COOLED NOW?!',
        'chat'
      );
    } else {
      safeCall(
        handles.worklink,
        'postChat',
        'Priya (DevOps)',
        PHASE2_SCRIPT?.fast?.chatLine?.text || 'Penthouse power spike — 135 kW liquid-cooled mode active!',
        'alert'
      );
    }
  }

  safeCall(handles.bus, 'emit', 'worklink:phase2_panic', { firstTime: isFirstTime });
}

function computeEmployeePushTarget(bossPos, empPos, isMaren, isKyle) {
  const [dx, dz] = normalizeXZ(empPos[0] - bossPos[0], empPos[2] - bossPos[2], 0, 1);
  const curDist = Math.hypot(empPos[0] - bossPos[0], empPos[2] - bossPos[2]);
  const desiredDist = isKyle
    ? Math.max(curDist, 6.5)
    : isMaren
      ? Math.max(curDist + 1.25, 7.6)
      : Math.max(curDist + 3.4, 9.2);

  let tx = bossPos[0] + dx * desiredDist;
  let tz = bossPos[2] + dz * desiredDist;
  const r = Math.hypot(tx, tz);
  if (r > ARENA_EMP_MAX_R && r > 1e-4) {
    tx = (tx / r) * ARENA_EMP_MAX_R;
    tz = (tz / r) * ARENA_EMP_MAX_R;
  }
  return [tx, 0, tz];
}

function setEmployeeWorldTransform(handles, pos, yaw) {
  if (handles.employee) {
    if (typeof handles.employee.setPosition === 'function') {
      safeCall(handles.employee, 'setPosition', pos, yaw);
    } else if (handles.employee.position?.set) {
      handles.employee.position.set(pos[0], pos[1], pos[2]);
    }
  }
  if (handles.employeeRig?.group?.position?.set) {
    handles.employeeRig.group.position.set(pos[0], pos[1], pos[2]);
    if (typeof yaw === 'number') handles.employeeRig.group.rotation.y = yaw;
  }
  const live = handles.sim?.empBrain?.state;
  if (live && typeof live.x === 'number') {
    live.x = pos[0];
    live.z = pos[2];
  }
  const simEmp = handles.employee?.state || handles.sim?.state?.employee || handles.sim?.employee;
  if (simEmp) {
    if (simEmp.pos) {
      simEmp.pos.x = pos[0];
      simEmp.pos.z = pos[2];
    } else if (typeof simEmp.x === 'number') {
      simEmp.x = pos[0];
      simEmp.z = pos[2];
    }
    if (typeof simEmp.yaw === 'number') simEmp.yaw = yaw;
  }
}

function applyEmployeeReaction(handles, state, progress01, stage) {
  const opp = state.custom.opp;
  if (!opp) return;

  if (stage === 'blast_slide') {
    const p = smoothstep(0, 1, progress01);
    const s = state.custom.empOrigin;
    const e = state.custom.empPushedPos;
    const cx = lerp(s[0], e[0], p);
    const cz = lerp(s[2], e[2], p);
    const faceYaw = Math.atan2(state.custom.bossOrigin[0] - cx, state.custom.bossOrigin[2] - cz);
    setEmployeeWorldTransform(handles, [cx, 0, cz], faceYaw);
  }

  const rig = handles.employeeRig || handles.employee;
  if (opp.isMaren) {
    if (stage === 'override_charge') {
      if (rig?.visualFlags) rig.visualFlags.overrideSurge = true;
      safeCall(handles.employee, 'setPose', 'maren_override_cast', { overrideSurge: true });
    } else if (stage === 'blast_start') {
      if (rig?.visualFlags) {
        rig.visualFlags.overrideSurge = false;
        rig.visualFlags.bracePose = true;
        rig.visualFlags.weaponMode = 'split';
      }
      safeCall(rig, 'setWeaponMode', 'split');
      safeCall(handles.employee, 'setPose', 'maren_brace_split', { bracePose: true, weaponMode: 'split' });
    } else if (stage === 'ready') {
      if (rig?.visualFlags) {
        rig.visualFlags.overrideSurge = false;
        rig.visualFlags.bracePose = false;
        rig.visualFlags.weaponMode = 'split';
      }
      safeCall(rig, 'setWeaponMode', 'split');
      safeCall(handles.employee, 'setPose', 'combat_ready', { weaponMode: 'split' });
    }
  } else if (opp.isKyle) {
    if (stage === 'blast_start') {
      safeCall(handles.employee, 'setPose', 'kyle_speedrun_nod', { unfazed: true });
    } else if (stage === 'ready') {
      safeCall(handles.employee, 'setPose', 'combat_ready');
    }
  } else {
    if (stage === 'blast_start') {
      safeCall(handles.employee, 'setPose', 'shield_blast', { staggered: true });
    } else if (stage === 'ready') {
      safeCall(handles.employee, 'setPose', 'combat_ready');
    }
  }
}

function finalizePhase2World(ctx, state) {
  const h = state.custom.handles || resolveHandles(ctx);
  state.custom.handles = h;
  const opp = state.custom.opp || classifyOpponent(state.payload, h);

  if (state.custom.vfxRig) {
    state.custom.vfxRig.reset();
  }

  safeCall(h.chairModel, 'setShatterProgress', 1);
  safeCall(h.boss, 'shatterChair');
  safeCall(h.boss, 'setChairVisible', false);
  safeCall(h.boss, 'setForm', 'p2');
  safeCall(h.boss, 'setWingUnfurl', 1);
  safeCall(h.boss, 'setPose', 'seraph_hover', { phase: 2, hoverHeight: P2_HOVER_HEIGHT });

  safeCall(h.bossAnim, 'setCinematicOverride', null);
  safeCall(h.bossAnim, 'finishPhase2Transform');
  safeCall(h.modelP1, 'setOverheat', 0);
  safeCall(h.modelP1, 'setLipSync', 0);
  safeCall(h.modelP2, 'setTransformProgress', 1);
  safeCall(h.modelP2, 'setWingFormation', 'normal', 0.0);
  safeCall(h.modelP2, 'setWingUnfurl', [1, 1, 1]);
  safeCall(h.modelP2, 'setHalberdReveal', 1);
  safeCall(h.modelP2, 'setHalberdGlow', 1.15, 0x4cff1a);
  safeCall(h.modelP2, 'setHoverHeight', 0.0);
  safeCall(h.modelP2, 'setFanRPM', 1.0);
  safeCall(h.modelP2, 'setCoreCharge', 0.85);
  safeCall(h.modelP2, 'setEmissiveBoost', 1.1);
  safeCall(h.modelP2, 'setExpression', 'serene');
  safeCall(h.modelP2, 'setLipSync', 0);

  driveEnvironmentP2(h, 1, 1, 1);
  const z5h = h.zone05?.hooks || h.zone05;
  safeCall(z5h, 'setPhase', 2);
  safeCall(h.materials, 'setCinematicMode', 'gameplay');

  safeCall(h.tiles, 'setBossPhase', 2);
  safeCall(h.worklink, 'setLayout', 'combat');

  if (state.custom.empPushedPos && state.custom.bossOrigin) {
    const faceYaw = Math.atan2(
      state.custom.bossOrigin[0] - state.custom.empPushedPos[0],
      state.custom.bossOrigin[2] - state.custom.empPushedPos[2]
    );
    setEmployeeWorldTransform(h, state.custom.empPushedPos, faceYaw);
  }
  applyEmployeeReaction(h, state, 1, 'ready');

  setMusic(h, getTargetP2Music(opp), 0.45);
  // 'boss:phase2:done' comes from the engine when it takes the fight back, once.
}

function initPhase2SceneState(ctx, state) {
  const h = resolveHandles(ctx);
  const opp = classifyOpponent(state.payload, h);
  const bossOrigin = readBossPos(h, state.payload);
  const empOrigin = readEmployeePos(h, state.payload);
  {
    const [ox, oz] = normalizeXZ(empOrigin[0] - bossOrigin[0], empOrigin[2] - bossOrigin[2], 0, 1);
    const far = Math.max(5.2, Math.hypot(empOrigin[0] - bossOrigin[0], empOrigin[2] - bossOrigin[2]));
    empOrigin[0] = bossOrigin[0] + ox * far;
    empOrigin[2] = bossOrigin[2] + oz * far;
    setEmployeeWorldTransform(h, empOrigin, Math.atan2(-ox, -oz));
  }
  const empPushedPos = computeEmployeePushTarget(bossOrigin, empOrigin, opp.isMaren, opp.isKyle);

  state.custom.handles = h;
  state.custom.opp = opp;
  state.custom.bossOrigin = bossOrigin;
  state.custom.empOrigin = empOrigin;
  state.custom.empPushedPos = empPushedPos;
  state.custom.halberdScratch = h.THREE ? new h.THREE.Vector3() : { x: 0, y: 0, z: 0 };

  // Guarantee Shot 1 ALWAYS opens on Jett seated in his intact floor-grounded Chair (even if sim already flipped phase=2!)
  safeCall(h.chairModel, 'resetChair');
  if (h.chairModel?.group) h.chairModel.group.visible = true;
  safeCall(h.boss, 'setChairVisible', true);
  safeCall(h.bossAnim, 'setPhase', 1);
  if (h.bossAnim?.rootGroup?.position) {
    h.bossAnim.rootGroup.position.y = 0;
  }
  const z5h = h.zone05?.hooks || h.zone05;
  safeCall(z5h, 'setPhase', 1);
  driveEnvironmentP2(h, 0, 0, 0);

  const basis = getCombatBasis(ctx, state);
  const rig = ensurePhase2VFX(h, state);
  if (rig) {
    rig.setOrigin(bossOrigin[0], 0, bossOrigin[2], basis.yaw);
    rig.setVisible(true);
  }
}

// ============================================================================
// FULL FIRST-TIME PHASE 2 SPECTACLE (9.25s — MILLISECOND VOICE-LOCKED!)
// ============================================================================

export function createPhase2Scene(_payload = {}, _ctx = null) {
  return {
    id: SCENE_IDS.PHASE2,
    seenKey: SCENE_IDS.PHASE2,
    duration: FULL_DURATION,
    allowSkipFirstTime: false,
    skipHoldSec: 0.35,
    blendIn: 0.14,
    blendOut: 0.35,
    hideBossHud: true,

    letterbox: [
      { t: 0.0, amount: 0.0 },
      { t: 0.24, amount: 0.96, ease: 'outCubic' },
      { t: 8.15, amount: 0.96 },
      { t: FULL_DURATION, amount: 0.0, ease: 'outCubic' },
    ],

    timeScale: [
      { t: 0.0, scale: 0.18 },
      { t: 0.85, scale: 0.42, ease: 'inOutQuad' },
      { t: 1.95, scale: 0.30 },
      { t: 3.48, scale: 0.52 },
      { t: FULL_SHATTER_T, scale: 0.12, ease: 'linear' }, // Bullet-time freeze right on "off."!
      { t: 4.10, scale: 0.48, ease: 'outCubic' },
      { t: 4.75, scale: 1.0, ease: 'outExpo' },
      { t: 7.35, scale: 0.86 },
      { t: 8.25, scale: 1.0, ease: 'outQuad' },
    ],

    grade: [
      { t: 0.0, fadeBlack: 0, vignette: 0.42, flashAlpha: 0.0, emeraldGlitch: 0.0, flashColor: '#4CFF1A' },
      // Each flash has a zero right before it: it strikes, it doesn't creep up over the whole shot before.
      { t: 1.90, fadeBlack: 0, vignette: 0.48, flashAlpha: 0.0, emeraldGlitch: 0.0, flashColor: '#4CFF1A' },
      { t: 1.95, fadeBlack: 0, vignette: 0.50, flashAlpha: 0.22, emeraldGlitch: 0.12, flashColor: '#4CFF1A' }, // "Fine." glasses glint!
      { t: 2.25, fadeBlack: 0, vignette: 0.54, flashAlpha: 0.0, emeraldGlitch: 0.08, flashColor: '#4CFF1A' },
      { t: 3.40, fadeBlack: 0, vignette: 0.62, flashAlpha: 0.0, emeraldGlitch: 0.12, flashColor: '#4CFF1A' },
      { t: 3.50, fadeBlack: 0, vignette: 0.64, flashAlpha: 0.10, emeraldGlitch: 0.28, flashColor: '#4CFF1A' },
      { t: 3.56, fadeBlack: 0, vignette: 0.48, flashAlpha: 0.90, emeraldGlitch: 0.68, flashColor: '#4CFF1A', ease: 'outExpo' }, // "off." SHATTER!
      { t: 3.96, fadeBlack: 0, vignette: 0.42, flashAlpha: 0.0, emeraldGlitch: 0.16, flashColor: '#4CFF1A' },
      { t: FULL_SWAP_T - 0.05, fadeBlack: 0, vignette: 0.43, flashAlpha: 0.0, emeraldGlitch: 0.12, flashColor: '#A8FFDC' },
      { t: FULL_SWAP_T, fadeBlack: 0, vignette: 0.44, flashAlpha: 0.72, emeraldGlitch: 0.35, flashColor: '#A8FFDC', ease: 'outExpo' }, // P2 Seraph ignition
      { t: 4.92, fadeBlack: 0, vignette: 0.36, flashAlpha: 0.0, emeraldGlitch: 0.05, flashColor: '#A8FFDC' },
      { t: 5.40, fadeBlack: 0, vignette: 0.37, flashAlpha: 0.0, emeraldGlitch: 0.05, flashColor: '#4CFF1A' },
      { t: 5.45, fadeBlack: 0, vignette: 0.38, flashAlpha: 0.46, emeraldGlitch: 0.20, flashColor: '#4CFF1A' }, // 6th Wing hex-halo lock
      { t: 5.75, fadeBlack: 0, vignette: 0.34, flashAlpha: 0.0, emeraldGlitch: 0.0, flashColor: '#4CFF1A' },
      { t: 5.97, fadeBlack: 0, vignette: 0.38, flashAlpha: 0.0, emeraldGlitch: 0.0, flashColor: '#E6B84C' },
      { t: 6.02, fadeBlack: 0, vignette: 0.40, flashAlpha: 0.56, emeraldGlitch: 0.12, flashColor: '#E6B84C' }, // Wafer-Halberd forge lock
      { t: 6.20, fadeBlack: 0, vignette: 0.32, flashAlpha: 0.0, emeraldGlitch: 0.28, flashColor: '#4CFF1A' }, // WorkLink Panic Wall Cut
      { t: 7.32, fadeBlack: 0, vignette: 0.36, flashAlpha: 0.0, emeraldGlitch: 0.18, flashColor: '#4CFF1A' },
      { t: 7.36, fadeBlack: 0, vignette: 0.48, flashAlpha: 0.48, emeraldGlitch: 0.08, flashColor: '#4CFF1A' }, // Symmetrical Poster Drop!
      { t: 7.75, fadeBlack: 0, vignette: 0.40, flashAlpha: 0.0, emeraldGlitch: 0.0, flashColor: '#4CFF1A' },
      { t: FULL_DURATION, fadeBlack: 0, vignette: 0.0, flashAlpha: 0.0, emeraldGlitch: 0.0, flashColor: '#4CFF1A', ease: 'outCubic' },
    ],

    mainCamera: [
      // SHOT 1 (0.00-3.55s): Seated telephoto hero portrait centered on Jett's glasses & quilted jacket!
      {
        start: 0.0,
        end: FULL_SHATTER_T,
        spline: 'catmull',
        handheld: 0.022,
        keyframes: [
          {
            t: 0.0,
            pos: (ctx, state) => {
              if (state.custom.opp?.isMarenOverride) {
                const b = getCombatBasis(ctx, state);
                return clampArenaCam([
                  b.ep[0] + b.rx * (2.0 * b.sideSign) - b.fx * 2.5,
                  1.15,
                  b.ep[2] + b.rz * (2.0 * b.sideSign) - b.fz * 2.5,
                ]);
              }
              return bossCamPoint(1.05, 1.16, 2.25)(ctx, state);
            },
            target: (ctx, state) => {
              if (state.custom.opp?.isMarenOverride) {
                const b = getCombatBasis(ctx, state);
                return [b.ep[0], 1.12, b.ep[2]];
              }
              return bossTargetPoint(0.0, 1.22, 0.3)(ctx, state);
            },
            fov: 35,
            roll: 0,
            shake: 0.04,
          },
          {
            t: 1.95, // Tight dead-center hero portrait right on "Fine." emerald glasses flash!
            pos: bossCamPoint(0.42, 1.14, 2.28),
            target: bossTargetPoint(0.0, 1.16, 0.55),
            fov: 32,
            roll: -0.02,
            shake: 0.10,
            ease: 'inOutCubic',
          },
          {
            t: FULL_SHATTER_T, // Low Dutch tilt onto smoking chair base & glowing glasses on "Thermal limiters off."
            pos: bossCamPoint(-1.15, 0.80, 2.55),
            target: bossTargetPoint(0.0, 1.04, 0.4),
            fov: 34,
            roll: -0.075,
            shake: 0.30,
            ease: 'inQuad',
          },
        ],
      },

      // SHOT 2 (3.55-4.55s): HARD CUT low-angle heroic Chair Shatter Detonation!
      {
        start: FULL_SHATTER_T,
        end: FULL_SWAP_T,
        spline: 'linear',
        handheld: 0.018,
        keyframes: [
          {
            t: FULL_SHATTER_T,
            pos: bossCamPoint(0.35, 0.86, 4.45),
            target: bossTargetPoint(0.0, 1.48, 0.0),
            fov: 58,
            roll: 0.04,
            shake: 0.88,
          },
          {
            t: FULL_SWAP_T,
            pos: bossCamPoint(2.55, 1.38, 5.10),
            target: bossTargetPoint(0.0, 2.25, 0.0),
            fov: 56,
            roll: -0.05,
            shake: 0.22,
            ease: 'outCubic',
          },
        ],
      },

      // SHOT 3 (4.55-6.20s): HARD CUT Heroic Cathedral Ascension Orbit — frames full 5.2m 6-wing spread + skylight!
      {
        start: FULL_SWAP_T,
        end: 6.20,
        spline: 'catmull',
        handheld: 0.014,
        keyframes: [
          {
            t: FULL_SWAP_T,
            pos: bossCamPoint(-3.65, 1.55, 5.15),
            target: bossTargetPoint(0.0, 2.38, 0.0),
            fov: 55,
            roll: -0.065,
            shake: 0.16,
          },
          {
            t: 5.45,
            pos: bossCamPoint(-1.05, 1.92, 6.15),
            target: bossTargetPoint(0.0, 2.52, 0.0),
            fov: 56,
            roll: -0.025,
            shake: 0.20,
            ease: 'inOutQuad',
          },
          {
            t: 6.20,
            pos: bossCamPoint(3.15, 2.25, 4.85),
            target: bossTargetPoint(-0.18, 2.48, 0.1),
            fov: 50,
            roll: 0,
            shake: 0.12,
            ease: 'outCubic',
          },
        ],
      },

      // SHOT 4 (6.20-7.35s): HARD CUT 1.15s WorkLink Jumbotron Panic Wall Cut (frames Jumbotron + Jacket Vault rim!)
      {
        start: 6.20,
        end: 7.35,
        spline: 'linear',
        handheld: 0.022,
        keyframes: [
          {
            t: 6.20,
            pos: (ctx, state) => {
              const jc = getJumbotronCenter(ctx, state);
              return clampArenaCam([jc[0] + 1.1, jc[1] - 2.3, jc[2] + 15.2]);
            },
            target: (ctx, state) => {
              const jc = getJumbotronCenter(ctx, state);
              return [jc[0], jc[1] - 0.35, jc[2]];
            },
            fov: 42,
            roll: 0.01,
            shake: 0.14,
          },
          {
            t: 7.35,
            pos: (ctx, state) => {
              const jc = getJumbotronCenter(ctx, state);
              return clampArenaCam([jc[0] - 0.6, jc[1] - 1.8, jc[2] + 12.8]);
            },
            target: (ctx, state) => {
              const jc = getJumbotronCenter(ctx, state);
              return [jc[0], jc[1] - 0.15, jc[2]];
            },
            fov: 38,
            roll: -0.008,
            shake: 0.08,
            ease: 'inOutQuad',
          },
        ],
      },

      // SHOT 5 (7.35-9.25s): HARD CUT Symmetrical Hero Poster Frame (full 5.2m wings + Wafer Halo + Halberd!) -> P2 Gameplay!
      {
        start: 7.35,
        end: FULL_DURATION,
        spline: 'catmull',
        handheld: 0.008,
        keyframes: [
          {
            t: 7.35,
            pos: bossCamPoint(0.0, 1.55, 5.15, false),
            target: bossTargetPoint(0.0, 2.38, 0.0),
            fov: 48,
            roll: 0,
            shake: 0.28,
          },
          {
            t: 8.15,
            pos: bossCamPoint(0.0, 1.75, 5.45, false),
            target: bossTargetPoint(0.0, 2.32, 0.0),
            fov: 49,
            roll: 0,
            shake: 0.03,
            ease: 'outCubic',
          },
          {
            t: 8.70,
            pos: bossCamPoint(-5.6, 3.05, -1.6, false), // round the side the fight camera is on, not across him
            target: bossTargetPoint(0.0, 2.05, 1.2),
            fov: 53,
            roll: 0,
            shake: 0,
            ease: 'inOutCubic',
          },
          {
            t: FULL_DURATION,
            pos: (ctx, state) => computeP2GameplayPose(ctx, state).pos,
            target: (ctx, state) => computeP2GameplayPose(ctx, state).target,
            fov: 56,
            roll: 0,
            shake: 0,
            ease: 'inOutCubic',
          },
        ],
      },
    ],

    // Secondary Live WorkLink Broadcast Camera (renders on the giant North Jumbotron wall!)
    broadcastCamera: [
      {
        start: 0.0,
        end: FULL_SHATTER_T,
        spline: 'linear',
        handheld: 0.02,
        keyframes: [
          { t: 0.0, pos: bossCamPoint(0.25, 1.62, 2.05, false), target: bossTargetPoint(0.0, 1.55, 0.0), fov: 34 },
          { t: FULL_SHATTER_T, pos: bossCamPoint(-0.18, 1.55, 1.85, false), target: bossTargetPoint(0.0, 1.52, 0.0), fov: 31 },
        ],
      },
      {
        start: FULL_SHATTER_T,
        end: FULL_SWAP_T,
        spline: 'linear',
        keyframes: [
          { t: FULL_SHATTER_T, pos: [-13.5, 3.2, 5.5], target: bossTargetPoint(0.0, 1.8, 0.0), fov: 52, shake: 0.8 },
          { t: FULL_SWAP_T, pos: [-11.8, 4.4, 6.2], target: bossTargetPoint(0.0, 2.6, 0.0), fov: 56, shake: 0.2 },
        ],
      },
      {
        start: FULL_SWAP_T,
        end: 6.15,
        spline: 'linear',
        keyframes: [
          {
            t: FULL_SWAP_T,
            pos: (ctx, state) => {
              const b = getCombatBasis(ctx, state);
              return clampArenaCam([b.bp[0] * 0.45, 15.8, b.bp[2] * 0.45 + 7.5]);
            },
            target: bossTargetPoint(0.0, 2.2, 0.0),
            fov: 58,
          },
          {
            t: 6.15,
            pos: (ctx, state) => {
              const b = getCombatBasis(ctx, state);
              return clampArenaCam([b.bp[0] * 0.45 + 3.2, 13.8, b.bp[2] * 0.45 + 7.2]);
            },
            target: bossTargetPoint(0.0, 2.6, 0.0),
            fov: 56,
          },
        ],
      },
      {
        start: 6.15,
        end: FULL_DURATION,
        spline: 'linear',
        keyframes: [
          { t: 6.15, pos: bossCamPoint(4.8, 2.2, 6.8), target: bossTargetPoint(0.0, 2.6, 0.0), fov: 52 },
          { t: FULL_DURATION, pos: bossCamPoint(-4.2, 5.8, 9.2), target: bossTargetPoint(0.0, 1.9, 1.5), fov: 50 },
        ],
      },
    ],

    // Word-Locked Cues
    cues: [
      {
        at: 0.0,
        id: 'p2_init_tension',
        critical: true,
        run(_ctx, state) {
          const h = state.custom.handles;
          setMusic(h, 'p2_ascension', 0.35);
          playSfx(h, 'p2_overclock_whine');
          safeCall(h.materials, 'setCinematicMode', 'phase2');
          safeCall(h.bossAnim, 'beginPhase2Transform', { fast: false });
          safeCall(h.boss, 'setPose', 'p2_overheat_kneel');
          if (state.custom.opp.isMarenOverride) {
            applyEmployeeReaction(h, state, 0, 'override_charge');
          }
        },
      },
      {
        at: 0.06,
        id: 'p2_voice_beat1',
        run(_ctx, state) {
          playBossVoice(state.custom.handles, 'boss_p2_full_01', 3.9, 'normal');
        },
      },
      {
        at: 1.95, // Exact syllable "Fine."!
        id: 'p2_glasses_glint_fine',
        run(_ctx, state) {
          const h = state.custom.handles;
          safeCall(h.modelP1, 'triggerGlassesGlint', 1.0, 0x4cff1a);
          safeCall(h.materials, 'triggerSurge', 0.55, 0x4cff1a);
        },
      },
      {
        at: FULL_SHATTER_T, // Exact syllable "off."!
        id: 'p2_chair_shatter_detonation',
        critical: true,
        run(_ctx, state) {
          const h = state.custom.handles;
          safeCall(h.camera, 'addTrauma', 1.0);
          playSfx(h, 'p2_chair_shatter');
          playSfx(h, 'env_marble_crack');

          const shatterOpts = { force: 11.8, upwardBoost: 6.4, swirl: 5.5 };
          safeCall(h.chairModel, 'triggerShatter', shatterOpts);
          safeCall(h.bossAnim, 'triggerChairShatter', shatterOpts);
          safeCall(h.boss, 'shatterChair');
          safeCall(h.boss, 'setPose', 'p2_levitate_burst');

          const z6h = h.zone06?.hooks || h.zone06;
          safeCall(z6h, 'triggerLightningFlash', 1.0, 0.35);
          safeCall(h.materials, 'triggerSurge', 1.25, 0x4cff1a);
          safeCall(h.arena, 'triggerLightning', 1.0);
          emitShatter(h, state);

          applyEmployeeReaction(h, state, 0, 'blast_start');
        },
      },
      {
        at: 4.05,
        id: 'p2_skylight_and_orbital_lock',
        critical: true,
        run(_ctx, state) {
          const h = state.custom.handles;
          playSfx(h, 'env_skylight_open');
          const z5h = h.zone05?.hooks || h.zone05;
          safeCall(z5h, 'setPhase', 2);
          const z6h = h.zone06?.hooks || h.zone06;
          safeCall(z6h, 'triggerOrbitalStrike', state.custom.bossOrigin[0], state.custom.bossOrigin[2], 1.65);
        },
      },
      {
        at: FULL_SWAP_T,
        id: 'p2_seraph_form_swap',
        critical: true,
        run(_ctx, state) {
          const h = state.custom.handles;
          safeCall(h.camera, 'addTrauma', 0.55);
          safeCall(h.boss, 'setChairVisible', false);
          safeCall(h.boss, 'setForm', 'p2');
          safeCall(h.boss, 'setPose', 'p2_seraph_ascend');
          safeCall(h.modelP2, 'setWingFormation', 'normal', 0.0);
          safeCall(h.modelP2, 'setWingUnfurl', [0.15, 0.05, 0.0]);
          safeCall(h.modelP2, 'setHalberdReveal', 0.0);
          safeCall(h.modelP2, 'setCoreCharge', 1.0);
          safeCall(h.modelP2, 'setEmissiveBoost', 1.6);
          safeCall(h.modelP2, 'setExpression', 'shout');
        },
      },
      {
        at: 4.75,
        id: 'p2_wings_pair1_snap',
        run(_ctx, state) {
          const h = state.custom.handles;
          safeCall(h.camera, 'addTrauma', 0.32);
          playSfx(h, 'p2_wings_unfurl');
          safeCall(h.materials, 'triggerSurge', 0.65, 0x00f0a8);
        },
      },
      {
        at: 5.10,
        id: 'p2_wings_pair2_snap',
        run(_ctx, state) {
          const h = state.custom.handles;
          safeCall(h.camera, 'addTrauma', 0.38);
          playSfx(h, 'p2_wings_unfurl', { pitch: 1.08 });
        },
      },
      {
        at: 5.45,
        id: 'p2_wings_hex_halo_roar',
        critical: true,
        run(_ctx, state) {
          const h = state.custom.handles;
          safeCall(h.camera, 'addTrauma', 0.65);
          playSfx(h, 'p2_ascend_roar');
          safeCall(h.modelP2, 'setWingFormation', 'normal', 0.0);
          safeCall(h.modelP2, 'setWingUnfurl', [1.0, 1.0, 1.0]);
          safeCall(h.modelP2, 'setExpression', 'shout');
          const z6h = h.zone06?.hooks || h.zone06;
          safeCall(z6h, 'triggerLightningFlash', 0.92, -0.8);
          safeCall(h.materials, 'triggerSurge', 1.05, 0xe6b84c);
        },
      },
      {
        at: 6.02,
        id: 'p2_halberd_forge_lock',
        critical: true,
        run(_ctx, state) {
          const h = state.custom.handles;
          safeCall(h.camera, 'addTrauma', 0.42);
          safeCall(h.modelP2, 'setHalberdReveal', 1.0);
          safeCall(h.modelP2, 'setHalberdGlow', 3.2, 0xe6b84c);
        },
      },
      {
        at: 6.22,
        id: 'p2_worklink_panic_wall',
        critical: true,
        run(_ctx, state) {
          const h = state.custom.handles;
          playSfx(h, 'ui_chat_ping');
          triggerWorkLinkPanic(h, true);
          const z6h = h.zone06?.hooks || h.zone06;
          safeCall(z6h, 'setStockValuation', 10.0, 1.0);
        },
      },
      {
        at: 6.75,
        id: 'p2_opponent_special_chat',
        run(_ctx, state) {
          const h = state.custom.handles;
          if (state.custom.opp.isMaren) {
            safeCall(h.chat, 'postMessage', { senderId: 'emp_10', text: FALLBACK_TEXT.marenQuip, kind: 'chat' });
            safeCall(h.worklink, 'postChat', 'Maren (#001)', FALLBACK_TEXT.marenQuip, 'chat');
          } else if (state.custom.opp.isKyle) {
            safeCall(h.chat, 'postMessage', { senderId: 'emp_13', text: FALLBACK_TEXT.kyleQuip, kind: 'chat' });
            safeCall(h.worklink, 'postChat', 'Kyle (QA)', FALLBACK_TEXT.kyleQuip, 'chat');
          }
        },
      },
      {
        at: 7.36, // Poster Frame + "Behold the next architecture..." (carries heroically into live P2!)
        id: 'p2_poster_title_drop',
        critical: true,
        run(_ctx, state) {
          const h = state.custom.handles;
          safeCall(h.camera, 'addTrauma', 0.55);
          playSfx(h, 'ui_phase_banner');
          setMusic(h, getTargetP2Music(state.custom.opp), 0.45);

          const subtitle = state.custom.opp.isMarenOverride
            ? 'CO-FOUNDER OVERRIDE — 135 kW THERMAL LIMIT REMOVED'
            : BANNER_SUBTITLE;
          safeCall(h.modelP2, 'setExpression', 'smirk');
          showPhase2TitleBanner(h, subtitle, 2500);
          playBossVoice(h, 'boss_p2_full_02', 6.7, 'p2');
        },
      },
      {
        at: 8.20,
        id: 'p2_settle_battle_stance',
        critical: true,
        run(_ctx, state) {
          const h = state.custom.handles;
          safeCall(h.modelP2, 'setWingFormation', 'normal', 0.0);
          safeCall(h.modelP2, 'setHalberdGlow', 1.2, 0x4cff1a);
          safeCall(h.boss, 'setPose', 'seraph_hover', { phase: 2, hoverHeight: P2_HOVER_HEIGHT });
          applyEmployeeReaction(h, state, 1, 'ready');
        },
      },
    ],

    onStart(ctx, state) {
      initPhase2SceneState(ctx, state);
    },

    onUpdate(_dt, t, ctx, state) {
      const h = state.custom.handles || resolveHandles(ctx);
      state.custom.handles = h;
      const rig = ensurePhase2VFX(h, state);
      const basis = getCombatBasis(ctx, state);

      // 1. Frame-perfect piecewise sync with @23 boss-anim:
      //    shatterAt=0.22 @ 3.55s | swapAt=0.48 @ 4.55s | full 6-wing+halo+halberd (0.94) by 5.85s | 1.0 @ 8.15s!
      let masterAnimT = 0;
      if (t < FULL_SHATTER_T) {
        masterAnimT = (t / FULL_SHATTER_T) * 0.218;
      } else if (t < FULL_SWAP_T) {
        masterAnimT = 0.22 + ((t - FULL_SHATTER_T) / (FULL_SWAP_T - FULL_SHATTER_T)) * 0.258;
      } else if (t < 6.10) {
        // Fast glorious wing unfurl + wafer halo + halberd reveal inside Shot 3 (p2Prog: 0 -> 0.88)
        masterAnimT = 0.48 + ((t - FULL_SWAP_T) / (6.10 - FULL_SWAP_T)) * 0.46;
      } else {
        // Poster frame (7.35s) sits at 0.96 -> full 5.2m wings, blazing halo, towering halberd!
        masterAnimT = 0.94 + clamp((t - 6.10) / (8.25 - 6.10), 0, 1) * 0.06;
      }
      safeCall(h.bossAnim, 'setPhase2TransformProgress', masterAnimT, { fast: false });
      safeCall(h.bossAnim, 'setCinematicOverride', 'phase2_transform', masterAnimT, { fast: false });

      // 2. Keep Boss ground-anchored on marble floor until Chair Shatter detonation (overrides pre-set sim.boss.y!)
      if (h.bossAnim?.rootGroup?.position) {
        if (t < FULL_SHATTER_T) {
          h.bossAnim.rootGroup.position.y = 0;
        } else {
          h.bossAnim.rootGroup.position.y = smoothstep(FULL_SWAP_T, 6.2, t) * 0.55;
        }
      }

      // Beat 0-1 (0..3.55s): P1 overheat, word-accurate lip-sync, & chair fracture stress
      if (t < FULL_SHATTER_T) {
        const stressT = smoothstep(0.15, FULL_SHATTER_T - 0.03, t);
        safeCall(h.modelP1, 'setOverheat', stressT);
        safeCall(h.modelP1, 'setTransformProgress', stressT * 0.55);
        safeCall(h.modelP1, 'setLipSync', sampleWordLipSync('boss_p2_full_01', t - 0.06));
        safeCall(h.chairModel, 'setPreShatterStress', stressT);
      } else if (t < FULL_SWAP_T) {
        const postShatterT = smoothstep(FULL_SHATTER_T, FULL_SWAP_T, t);
        safeCall(h.modelP1, 'setOverheat', 1.0);
        safeCall(h.modelP1, 'setTransformProgress', 0.55 + postShatterT * 0.45);
        safeCall(h.modelP1, 'setLipSync', sampleWordLipSync('boss_p2_full_01', t - 0.06));
        safeCall(h.chairModel, 'setShatterProgress', postShatterT);
      }

      // 3. Employee knockback/brace slide during detonation (3.55..4.50s)
      if (t >= FULL_SHATTER_T && t <= 4.55) {
        applyEmployeeReaction(h, state, (t - FULL_SHATTER_T) / 0.95, 'blast_slide');
      }

      // 4. Boss hover offset relative to P2 base hover height: -0.55m -> +0.85m peak -> 0.0m live combat!
      let hoverY = 0;
      let hoverOffset = -0.55;
      if (t >= FULL_SHATTER_T) {
        const rise = smoothstep(FULL_SHATTER_T, 5.65, t);
        const dropToCombat = smoothstep(8.05, 9.05, t);
        hoverY = lerp(rise * 2.05, P2_HOVER_HEIGHT, dropToCombat);
        hoverOffset = lerp(lerp(-0.55, 0.85, rise), 0.0, dropToCombat);
      }

      // 5. Sequential 3-pair GPU Wing Unfurl + Turbo-Fans + Wafer-Halberd Forge (@22)
      const pair0 = smoothstep(4.62, 5.02, t);
      const pair1 = smoothstep(4.92, 5.32, t);
      const pair2 = smoothstep(5.22, 5.62, t);
      const halberdT = smoothstep(5.42, 5.95, t);

      if (t >= FULL_SWAP_T) {
        const seraphT = smoothstep(FULL_SWAP_T, 6.05, t);
        safeCall(h.modelP2, 'setTransformProgress', seraphT);
        safeCall(h.modelP2, 'setWingFormation', 'normal', 0.0);
        safeCall(h.modelP2, 'setWingUnfurl', [pair0, pair1, pair2]);
        safeCall(h.modelP2, 'setFanRPM', 0.35 + smoothstep(4.60, 5.95, t) * 1.45);
        safeCall(h.modelP2, 'setHalberdReveal', halberdT);
        safeCall(h.modelP2, 'setHoverHeight', hoverOffset);
        safeCall(h.modelP2, 'setCoreCharge', 0.78 + 0.42 * Math.sin(t * 4.2) * (1 - smoothstep(8.0, 9.0, t)));
        safeCall(h.modelP2, 'setEmissiveBoost', lerp(1.7, 1.1, smoothstep(7.35, 8.95, t)));
        safeCall(h.modelP2, 'setLipSync', sampleWordLipSync('boss_p2_full_02', t - 7.36));
      }

      // 6. Environment transformation: Floor circuit -> Skylight petals -> Astrolabe -> Storm constellation
      const envBlend = smoothstep(FULL_SHATTER_T, 6.10, t);
      const skylightOpen = smoothstep(4.05, 5.85, t);
      const chandelierOverclock = smoothstep(3.90, 6.15, t);
      driveEnvironmentP2(h, envBlend, skylightOpen, chandelierOverclock);

      // 7. Procedural GLSL + InstancedMesh Phase 2 VFX Rig
      if (rig) {
        rig.setOrigin(state.custom.bossOrigin[0], 0, state.custom.bossOrigin[2], basis.yaw);
        rig.setVisible(true);

        const colIn = smoothstep(FULL_SHATTER_T - 0.05, FULL_SHATTER_T + 0.55, t);
        const colOut = 1 - smoothstep(7.90, 9.05, t);
        const waveR = t >= FULL_SHATTER_T ? smoothstep(FULL_SHATTER_T, FULL_SHATTER_T + 1.65, t) * 18.4 : 0;
        const craterGlow =
          t < FULL_SHATTER_T
            ? smoothstep(2.0, FULL_SHATTER_T, t) * 0.65
            : lerp(1.25, 0.0, smoothstep(7.95, 9.10, t));
        const gridIntensity =
          t >= FULL_SHATTER_T ? smoothstep(FULL_SHATTER_T, FULL_SHATTER_T + 0.85, t) * (1 - smoothstep(8.15, 9.15, t)) : 0;

        // Hide foreground VFX cleanly during Shot 4 (6.20-7.35s WorkLink Jumbotron Cut) so nothing photobombs the wall!
        const inWallCut = t >= 6.20 && t < 7.35; // exactly from cut to cut: one picture early, and everything was gone before the shot was over
        const shatterAge = !inWallCut && t >= FULL_SHATTER_T ? t - FULL_SHATTER_T : -1;
        const levitation = smoothstep(FULL_SHATTER_T + 0.25, FULL_SWAP_T + 0.65, t);
        const debrisRelease = smoothstep(7.85, 8.70, t);

        const shock1 = !inWallCut && t >= FULL_SHATTER_T && t <= FULL_SHATTER_T + 1.0 ? (t - FULL_SHATTER_T) / 1.0 : 0;
        const shock2 = !inWallCut && t >= 5.45 && t <= 6.20 ? (t - 5.45) / 0.75 : 0;
        const forgeIntensity =
          !inWallCut ? smoothstep(5.45, 5.75, t) * (1 - smoothstep(5.98, 6.18, t)) : 0;

        const getSocketPos =
          h.bossAnim && typeof h.bossAnim.getSocketWorldPos === 'function'
            ? (name, out) => h.bossAnim.getSocketWorldPos(name, out)
            : null;

        let halberdPos = null;
        if (getSocketPos && forgeIntensity > 0.01) {
          if (getSocketPos('weaponTip', state.custom.halberdScratch)) {
            halberdPos = state.custom.halberdScratch;
          }
        }

        let marenArc = null;
        if (state.custom.opp.isMarenOverride && t < FULL_SHATTER_T + 0.08) {
          const arcInt = smoothstep(0.05, 0.45, t) * (1 - smoothstep(FULL_SHATTER_T - 0.04, FULL_SHATTER_T + 0.08, t));
          marenArc = {
            fromWorld: { x: state.custom.empOrigin[0], y: 0.1, z: state.custom.empOrigin[2] },
            toWorld: { x: state.custom.bossOrigin[0], y: 0.1, z: state.custom.bossOrigin[2] },
            intensity: arcInt,
          };
        }

        rig.update({
          time: t,
          cut: inWallCut || (t >= 7.35 && t < 7.42),
          columnIntensity: inWallCut ? 0 : colIn * colOut * 1.15,
          columnHeight: 0.08 + smoothstep(FULL_SHATTER_T, FULL_SWAP_T + 0.55, t) * 0.95,
          waveRadius: waveR,
          craterGlow: inWallCut ? 0 : craterGlow,
          gridIntensity: inWallCut ? 0 : gridIntensity,
          shatterAge,
          levitation,
          debrisRelease,
          hoverY,
          wingPairs: inWallCut ? [0, 0, 0] : [pair0, pair1, pair2],
          emberIntensity: inWallCut ? 0 : smoothstep(FULL_SHATTER_T, FULL_SWAP_T + 0.25, t) * (1 - smoothstep(7.95, 8.70, t)),
          forgeProgress: halberdT,
          forgeIntensity,
          shock1,
          shock2,
          halberdWorldPos: halberdPos,
          activeCamera: h.camera?.mainCamera || h.camera?.gameplayCamera || null,
          getSocketPos,
          marenArc,
        });
      }
    },

    applyFinalState(ctx, state) {
      finalizePhase2World(ctx, state);
    },

    onEnd(_ctx, state) {
      if (state.custom.vfxRig) (state.custom.vfxRig.fadeOut || state.custom.vfxRig.reset)(0.35);
    },
  };
}

// ============================================================================
// BRISK REPEAT PHASE 2 TRANSFORMATION (2.45s — WORD-LOCKED ON "OFF." @ 0.85s!)
// ============================================================================

export function createPhase2FastScene(_payload = {}, _ctx = null) {
  return {
    id: SCENE_IDS.PHASE2_FAST,
    seenKey: SCENE_IDS.PHASE2,
    duration: FAST_DURATION,
    allowSkipFirstTime: true,
    skipHoldSec: 0.25,
    blendIn: 0.08,
    blendOut: 0.28,
    hideBossHud: true,

    letterbox: [
      { t: 0.0, amount: 0.85 },
      { t: 1.88, amount: 0.85 },
      { t: FAST_DURATION, amount: 0.0, ease: 'outCubic' },
    ],

    timeScale: [
      { t: 0.0, scale: 0.30 },
      { t: FAST_SHATTER_T, scale: 0.16 },
      { t: 1.35, scale: 1.0, ease: 'outExpo' },
    ],

    grade: [
      { t: 0.0, fadeBlack: 0, vignette: 0.42, flashAlpha: 0.0, emeraldGlitch: 0.12, flashColor: '#4CFF1A' },
      { t: FAST_SHATTER_T - 0.03, fadeBlack: 0, vignette: 0.48, flashAlpha: 0.0, emeraldGlitch: 0.16, flashColor: '#4CFF1A' },
      { t: FAST_SHATTER_T + 0.02, fadeBlack: 0, vignette: 0.50, flashAlpha: 0.86, emeraldGlitch: 0.55, flashColor: '#4CFF1A', ease: 'outExpo' },
      { t: 1.22, fadeBlack: 0, vignette: 0.36, flashAlpha: 0.0, emeraldGlitch: 0.10, flashColor: '#4CFF1A' },
      { t: 1.43, fadeBlack: 0, vignette: 0.38, flashAlpha: 0.0, emeraldGlitch: 0.10, flashColor: '#E6B84C' },
      { t: 1.48, fadeBlack: 0, vignette: 0.40, flashAlpha: 0.50, emeraldGlitch: 0.14, flashColor: '#E6B84C' },
      { t: 1.80, fadeBlack: 0, vignette: 0.28, flashAlpha: 0.0, emeraldGlitch: 0.0, flashColor: '#E6B84C' },
      { t: FAST_DURATION, fadeBlack: 0, vignette: 0.0, flashAlpha: 0.0, emeraldGlitch: 0.0, flashColor: '#4CFF1A', ease: 'outCubic' },
    ],

    mainCamera: [
      {
        start: 0.0,
        end: FAST_SHATTER_T,
        spline: 'linear',
        keyframes: [
          { t: 0.0, pos: bossCamPoint(2.2, 1.45, 3.6), target: bossTargetPoint(0.0, 1.5, 0.0), fov: 42, shake: 0.24 },
          { t: FAST_SHATTER_T, pos: bossCamPoint(1.4, 1.25, 2.7), target: bossTargetPoint(0.0, 1.4, 0.0), fov: 36, shake: 0.42 },
        ],
      },
      {
        start: FAST_SHATTER_T,
        end: FAST_DURATION,
        spline: 'catmull',
        handheld: 0.015,
        keyframes: [
          { t: FAST_SHATTER_T, pos: bossCamPoint(-2.4, 1.35, 6.4, false), target: bossTargetPoint(0.0, 2.35, 0.0), fov: 64, roll: -0.07, shake: 0.80 },
          { t: 1.62, pos: bossCamPoint(-4.4, 2.35, 5.0, false), target: bossTargetPoint(0.0, 2.45, 0.0), fov: 58, roll: 0, shake: 0.14, ease: 'outCubic' },
          { t: 2.02, pos: bossCamPoint(-6.4, 3.0, -1.8, false), target: bossTargetPoint(0.0, 2.2, 1.0), fov: 57, roll: 0, shake: 0.04, ease: 'inOutQuad' },
          {
            t: FAST_DURATION,
            pos: (ctx, state) => computeP2GameplayPose(ctx, state).pos,
            target: (ctx, state) => computeP2GameplayPose(ctx, state).target,
            fov: 56,
            roll: 0,
            shake: 0,
            ease: 'inOutCubic',
          },
        ],
      },
    ],

    broadcastCamera: [
      {
        start: 0.0,
        end: FAST_DURATION,
        spline: 'linear',
        keyframes: [
          { t: 0.0, pos: bossCamPoint(-4.5, 3.5, 7.2), target: bossTargetPoint(0.0, 2.0, 0.0), fov: 52 },
          { t: FAST_DURATION, pos: bossCamPoint(4.0, 5.2, 8.8), target: bossTargetPoint(0.0, 1.8, 1.4), fov: 50 },
        ],
      },
    ],

    cues: [
      {
        at: 0.0,
        id: 'p2_fast_start',
        critical: true,
        run(_ctx, state) {
          const h = state.custom.handles;
          safeCall(h.materials, 'setCinematicMode', 'phase2');
          safeCall(h.bossAnim, 'beginPhase2Transform', { fast: true });
          safeCall(h.modelP1, 'triggerGlassesGlint', 1.0, 0x4cff1a);
          safeCall(h.audio, 'playStinger', 'p2_short');
          playSfx(h, 'p2_overclock_whine');

          // One line, chosen here: Maren and Kyle get the one written for them, everybody else alternates.
          const lineId = state.custom.opp.isMaren
            ? 'boss_maren_p2'
            : state.custom.opp.isKyle
              ? 'boss_kyle_p2_skip'
              : _fastVoiceToggle++ % 2 === 1 ? 'boss_p2_fast_02' : 'boss_p2_fast_01';
          state.custom.fastLineId = lineId;
          playBossVoice(h, lineId, state.custom.opp.isMaren ? 5.6 : state.custom.opp.isKyle ? 4.4 : 2.45, 'p2');
        },
      },
      {
        at: FAST_SHATTER_T,
        id: 'p2_fast_shatter_and_ascend',
        critical: true,
        run(_ctx, state) {
          const h = state.custom.handles;
          safeCall(h.camera, 'addTrauma', 0.9);
          playSfx(h, 'p2_chair_shatter');
          playSfx(h, 'p2_wings_unfurl');
          playSfx(h, 'env_skylight_open');

          const shatterOpts = { force: 13.0, upwardBoost: 7.0, swirl: 6.0 };
          safeCall(h.chairModel, 'triggerShatter', shatterOpts);
          safeCall(h.bossAnim, 'triggerChairShatter', shatterOpts);
          safeCall(h.boss, 'shatterChair');
          safeCall(h.boss, 'setChairVisible', false);
          safeCall(h.boss, 'setForm', 'p2');
          safeCall(h.boss, 'setPose', 'seraph_hover', { phase: 2, hoverHeight: P2_HOVER_HEIGHT });

          const z5h = h.zone05?.hooks || h.zone05;
          safeCall(z5h, 'setPhase', 2);
          safeCall(z5h, 'triggerPhase2Retract', { fast: true });
          const z6h = h.zone06?.hooks || h.zone06;
          safeCall(z6h, 'triggerLightningFlash', 0.95);
          safeCall(h.materials, 'triggerSurge', 1.1, 0x4cff1a);

          emitShatter(h, state);
          triggerWorkLinkPanic(h, false);
          applyEmployeeReaction(h, state, 0, 'blast_start');
        },
      },
      {
        at: 1.48,
        id: 'p2_fast_banner_and_music',
        critical: true,
        run(_ctx, state) {
          const h = state.custom.handles;
          playSfx(h, 'p2_ascend_roar');
          playSfx(h, 'ui_phase_banner');
          setMusic(h, getTargetP2Music(state.custom.opp), 0.35);
          showPhase2TitleBanner(h, 'THERMAL LIMIT REMOVED', 1550);
          safeCall(h.modelP2, 'setWingFormation', 'normal', 0.0);
          safeCall(h.modelP2, 'setHalberdReveal', 1.0);
          safeCall(h.modelP2, 'setHalberdGlow', 1.8, 0xe6b84c);
        },
      },
    ],

    onStart(ctx, state) {
      initPhase2SceneState(ctx, state);
    },

    onUpdate(_dt, t, ctx, state) {
      const h = state.custom.handles || resolveHandles(ctx);
      state.custom.handles = h;
      const rig = ensurePhase2VFX(h, state);
      const basis = getCombatBasis(ctx, state);

      // Piecewise lock to @23 boss-anim fast timeline (shatterAt=0.16 @ 0.85s, swapAt=0.40 @ 1.02s)
      let p = 0;
      if (t < FAST_SHATTER_T) {
        p = (t / FAST_SHATTER_T) * 0.158;
      } else if (t < FAST_SWAP_T) {
        p = 0.16 + ((t - FAST_SHATTER_T) / (FAST_SWAP_T - FAST_SHATTER_T)) * 0.238;
      } else {
        p = 0.40 + clamp((t - FAST_SWAP_T) / (FAST_DURATION - FAST_SWAP_T - 0.1), 0, 1) * 0.60;
      }
      safeCall(h.bossAnim, 'setPhase2TransformProgress', p, { fast: true });
      safeCall(h.bossAnim, 'setCinematicOverride', 'phase2_transform', p, { fast: true });

      if (h.bossAnim?.rootGroup?.position) {
        if (t < FAST_SHATTER_T) {
          h.bossAnim.rootGroup.position.y = 0;
        } else {
          h.bossAnim.rootGroup.position.y = smoothstep(FAST_SWAP_T, 1.65, t) * 0.55;
        }
      }

      const lipVal = sampleWordLipSync(state.custom.fastLineId || 'boss_p2_fast_01', t);
      if (t < FAST_SHATTER_T) {
        const s = smoothstep(0, FAST_SHATTER_T, t);
        safeCall(h.modelP1, 'setOverheat', s);
        safeCall(h.modelP1, 'setLipSync', lipVal);
        safeCall(h.chairModel, 'setPreShatterStress', s);
      }

      if (t >= FAST_SHATTER_T && t <= 1.65) {
        applyEmployeeReaction(h, state, (t - FAST_SHATTER_T) / 0.78, 'blast_slide');
      }

      const envT = smoothstep(0.75, 1.75, t);
      driveEnvironmentP2(h, envT, envT, envT);

      const wingAll = smoothstep(FAST_SHATTER_T, 1.55, t);
      const fastRise = smoothstep(FAST_SHATTER_T, 1.58, t);
      const fastDrop = smoothstep(1.78, 2.38, t);
      const hoverY = lerp(fastRise * 1.75, P2_HOVER_HEIGHT, fastDrop);
      const hoverOffset = lerp(lerp(-0.45, 0.55, fastRise), 0.0, fastDrop);

      if (t >= FAST_SHATTER_T) {
        safeCall(h.modelP2, 'setTransformProgress', smoothstep(FAST_SHATTER_T, 1.75, t));
        safeCall(h.modelP2, 'setWingUnfurl', [wingAll, wingAll, wingAll]);
        safeCall(h.modelP2, 'setFanRPM', 0.4 + wingAll * 1.1);
        safeCall(h.modelP2, 'setHalberdReveal', smoothstep(1.05, 1.55, t));
        safeCall(h.modelP2, 'setHoverHeight', hoverOffset);
        safeCall(h.modelP2, 'setLipSync', lipVal);
      }

      if (rig) {
        rig.setOrigin(state.custom.bossOrigin[0], 0, state.custom.bossOrigin[2], basis.yaw);
        rig.setVisible(true);

        const colInt = smoothstep(FAST_SHATTER_T - 0.05, FAST_SHATTER_T + 0.30, t) * (1 - smoothstep(1.75, 2.38, t));
        const waveR = t >= FAST_SHATTER_T ? smoothstep(FAST_SHATTER_T, 1.80, t) * 18.0 : 0;
        const shock1 = t >= FAST_SHATTER_T && t <= FAST_SHATTER_T + 0.75 ? (t - FAST_SHATTER_T) / 0.75 : 0;
        const shock2 = t >= 1.38 && t <= 2.0 ? (t - 1.38) / 0.62 : 0;

        let marenArc = null;
        if (state.custom.opp.isMarenOverride && t < FAST_SHATTER_T + 0.06) {
          marenArc = {
            fromWorld: { x: state.custom.empOrigin[0], y: 0.1, z: state.custom.empOrigin[2] },
            toWorld: { x: state.custom.bossOrigin[0], y: 0.1, z: state.custom.bossOrigin[2] },
            intensity: 1 - smoothstep(FAST_SHATTER_T - 0.04, FAST_SHATTER_T + 0.06, t),
          };
        }

        rig.update({
          time: t,
          columnIntensity: colInt * 1.15,
          columnHeight: 0.15 + smoothstep(FAST_SHATTER_T, 1.55, t) * 0.88,
          waveRadius: waveR,
          craterGlow: (1 - smoothstep(1.75, 2.38, t)) * 1.1,
          gridIntensity: smoothstep(FAST_SHATTER_T, 1.25, t) * (1 - smoothstep(1.85, 2.40, t)),
          shatterAge: t >= FAST_SHATTER_T ? t - FAST_SHATTER_T : -1,
          levitation: smoothstep(FAST_SHATTER_T + 0.12, 1.60, t),
          debrisRelease: smoothstep(1.80, 2.40, t),
          hoverY,
          wingPairs: [wingAll, wingAll, wingAll],
          emberIntensity: smoothstep(FAST_SHATTER_T, 1.30, t) * (1 - smoothstep(1.85, 2.40, t)),
          forgeProgress: smoothstep(1.10, 1.58, t),
          forgeIntensity: smoothstep(1.05, 1.28, t) * (1 - smoothstep(1.50, 1.75, t)),
          shock1,
          shock2,
          activeCamera: h.camera?.mainCamera || h.camera?.gameplayCamera || null,
          marenArc,
        });
      }
    },

    applyFinalState(ctx, state) {
      finalizePhase2World(ctx, state);
    },

    onEnd(_ctx, state) {
      if (state.custom.vfxRig) (state.custom.vfxRig.fadeOut || state.custom.vfxRig.reset)(0.35);
    },
  };
}

// ============================================================================
// REGISTRATION HOOK & COMPATIBILITY EXPORTS
// ============================================================================

export function registerScenes(director) {
  if (!director || typeof director.register !== 'function') return;
  director.register(SCENE_IDS.PHASE2, createPhase2Scene);
  director.register(SCENE_IDS.PHASE2_FAST, createPhase2FastScene);
  director.register('phase2_full', createPhase2Scene);
  director.register('phase2_short', createPhase2FastScene);
}

/**
 * Loading screen: build everything the change needs that doesn't exist before it, so the blow that sets it off
 * doesn't have to. The warm-up shows `root` for one small draw and then calls `reset()`.
 */
export function prewarmPhase2(ctx) {
  const h = resolveHandles(ctx);
  const rig = ensurePhase2VFX(h, { custom: {} });
  if (!rig) return null;
  return {
    root: rig.root,
    show: () => rig.root.traverse((o) => { o.visible = true; o.frustumCulled = false; }),
    reset: () => rig.reset(),
  };
}

export const createPhase2FullScene = createPhase2Scene;
export const createPhase2ShortScene = createPhase2FastScene;

export default createPhase2Scene;
