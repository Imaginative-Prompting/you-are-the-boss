/**
 * OVERCLOCKED: THE LAST ALL-HANDS
 * Directed Fight Beats Cinematics (src/cinematics/scene-fight-beats.js)
 * Owner: Session 85 (@cinematics)
 *
 * Film-directed in-engine micro-cinematics that punctuate every challenger:
 *   1. createEntranceScene(params, ctx)  — West Glass Elevator arrival, bespoke
 *      per-employee walkout choreography (all 13 employees + Acting CEO Nemesis),
 *      @69 Zone 03 backlight/mist/flicker/marquee cues, @89 'secret_reveal' stinger,
 *      @80 Challenger Plate + word-timed subtitles, WorkLink live call feed, and
 *      zero-snap Catmull-Rom spline handoff to @14's exact behind-boss gameplay cam.
 *   2. createFinisherScene(params, ctx)  — Context-aware slow-mo Last-Blow Finisher
 *      (Melee / Grab / AoE / Ranged / Phase 2), impact freeze & hero orbit, custom
 *      3D tumbling "ACCESS REVOKED" badge + golden silicon shards + fluttering pink
 *      slips (<= 5 draw calls, pooled, zero per-frame GC), @89 'emp_down' stinger,
 *      @80 Soulslike "SEVERANCE DELIVERED" banner, @75/@76 WorkLink tile snapping
 *      dark + coworker reactions, crane-up framing @73's specific mezzanine bay
 *      cascading dark in 3 synchronized @93 'env_breaker_off' / 'env_monitor_pop'
 *      beats, and P2 -> P1 thermal cool-down chair reassembly!
 *   3. triggerMidFightBroadcastBeat(...) — Non-blocking Pokemon-Stadium Jumbotron
 *      camera cuts on guard breaks, heal punishes, conditioned roll-catches & grabs.
 *
 * Runtime: 100% Native ES Module (.js), headless-safe (ZERO top-level Three.js or DOM
 * imports), dual-schema compatible with @82/@83 unified sequencer.js, zero external
 * assets, zero forbidden trademarks.
 */

import {
  ARENA_ANCHORS,
  ARENA_WALL_RADIUS,
} from '../arena/arena-layout.js';

// ============================================================================
// PURE MATH & ARENA-SAFE CAMERA HELPERS
// ============================================================================

const MAX_CAM_RADIUS = ARENA_WALL_RADIUS - 1.6; // 16.0m safe interior rail (leaves room for Catmull-Rom arc + impact shake!)
const MIN_CAM_Y = 0.72;
const MAX_CAM_Y = 12.6;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / Math.max(edge1 - edge0, 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
}

function easeOutCubic(t) {
  const u = 1 - clamp(t, 0, 1);
  return 1 - u * u * u;
}

function easeInOutCubic(t) {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function toVec3(v, fallback = [0, 0, 0]) {
  if (!v) return [fallback[0], fallback[1], fallback[2]];
  if (Array.isArray(v)) {
    return [Number(v[0]) || 0, Number(v[1]) || 0, Number(v[2]) || 0];
  }
  if (typeof v === 'object') {
    if (Array.isArray(v.pos)) {
      return [Number(v.pos[0]) || 0, Number(v.pos[1]) || 0, Number(v.pos[2]) || 0];
    }
    return [Number(v.x) || 0, Number(v.y) || 0, Number(v.z) || 0];
  }
  return [fallback[0], fallback[1], fallback[2]];
}

function lerpVec3(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function clampCamPos(pos, maxR = MAX_CAM_RADIUS) {
  let x = Number(pos[0]) || 0;
  let y = clamp(Number(pos[1]) || 1.8, MIN_CAM_Y, MAX_CAM_Y);
  let z = Number(pos[2]) || 0;
  const r = Math.hypot(x, z);
  if (r > maxR && r > 1e-5) {
    const s = maxR / r;
    x *= s;
    z *= s;
  }
  return [x, y, z];
}

function safeCall(obj, method, ...args) {
  try {
    if (obj && typeof obj[method] === 'function') {
      return obj[method](...args);
    }
  } catch (err) {
    if (typeof console !== 'undefined' && console.warn) {
      console.warn(`[scene-fight-beats] Hook ${method} failed:`, err);
    }
  }
  return undefined;
}

function resolveStateArg(a, b) {
  return a && typeof a === 'object' ? a : (b && typeof b === 'object' ? b : null);
}

/** Deterministic fast hash in [0, 1) for reproducible slow-mo shards & pink slips */
function hash01(seed) {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

// ============================================================================
// UNIFIED CROSS-DEPARTMENT CONTEXT BRIDGE (FLAT ctx + WRAPPED ctx.deps SAFE!)
// ============================================================================

function getRawDep(ctx, key, validator = null) {
  if (!ctx) return null;
  const fromDeps = ctx.deps?.[key];
  const fromTop = ctx[key];
  if (validator) {
    if (fromDeps && validator(fromDeps)) return fromDeps;
    if (fromTop && validator(fromTop)) return fromTop;
  }
  return fromDeps || fromTop || null;
}

function getCameraSys(ctx) {
  return getRawDep(ctx, 'camera', (c) => typeof c.computeGameplayPose === 'function');
}

function getArenaManager(ctx) {
  return getRawDep(ctx, 'arena', (a) => typeof a.getZone === 'function' || typeof a.setDefeatedCount === 'function');
}

function getZone03(ctx) {
  const arena = getArenaManager(ctx);
  if (!arena) return null;
  const z =
    safeCall(arena, 'getZone', 'zone-03-elevator-atrium') ||
    safeCall(arena, 'getZone', 'zone_03_elevator_atrium') ||
    arena.zones?.get?.('zone-03-elevator-atrium') ||
    arena.elevatorZone ||
    null;
  return z?.hooks ? { ...z, ...z.hooks } : z;
}

function getZone07(ctx) {
  const arena = getArenaManager(ctx);
  if (!arena) return null;
  const z =
    safeCall(arena, 'getZone', 'zone-07-destruction-state') ||
    safeCall(arena, 'getZone', 'zone_07_destruction_state') ||
    arena.zones?.get?.('zone-07-destruction-state') ||
    arena.destructionZone ||
    null;
  return z?.hooks ? { ...z, ...z.hooks } : z;
}

function getMeetingShell(ctx) {
  return (
    getRawDep(ctx, 'meetingShell') ||
    getRawDep(ctx, 'worklink', (w) => typeof w.markEmployeeDefeated === 'function' || typeof w.setMode === 'function')
  );
}

function getMeetingTiles(ctx) {
  const shell = getMeetingShell(ctx);
  return (
    getRawDep(ctx, 'meetingTiles') ||
    getRawDep(ctx, 'tiles') ||
    shell?.tiles ||
    shell?.controllers?.tiles ||
    null
  );
}

function getMeetingChat(ctx) {
  const shell = getMeetingShell(ctx);
  return (
    getRawDep(ctx, 'meetingChat') ||
    getRawDep(ctx, 'chat') ||
    shell?.chat ||
    shell?.controllers?.chat ||
    null
  );
}

function getOverlays(ctx) {
  return getRawDep(ctx, 'overlays', (o) => typeof o.showBanner === 'function' || typeof o.showChallengerPlate === 'function');
}

function getAudio(ctx) {
  return getRawDep(ctx, 'audio', (a) => typeof a.playSfx === 'function' || typeof a.playStinger === 'function');
}

function getEventBus(ctx) {
  return getRawDep(ctx, 'bus') || getRawDep(ctx, 'events');
}

function getEmployeeRig(ctx) {
  const emp = getRawDep(ctx, 'employee');
  return getRawDep(ctx, 'employeeRig') || emp?.rig || emp || null;
}

function getBossPos(ctx) {
  if (typeof ctx?.getBossPos === 'function') {
    const p = safeCall(ctx, 'getBossPos');
    if (p) return toVec3(p, ARENA_ANCHORS.bossCombatSpawn.pos);
  }
  const boss = getRawDep(ctx, 'boss');
  const sim = getRawDep(ctx, 'sim');
  const p =
    safeCall(boss, 'getPosition') ??
    boss?.controller?.pos ??
    boss?.root?.position ??
    boss?.position ??
    boss?.sim?.pos ??
    sim?.boss?.pos ??
    sim?.boss;
  return toVec3(p, ARENA_ANCHORS.bossCombatSpawn.pos);
}

function getEmployeePos(ctx) {
  if (typeof ctx?.getEmployeePos === 'function') {
    const p = safeCall(ctx, 'getEmployeePos');
    if (p) return toVec3(p, ARENA_ANCHORS.empCombatSpawn.pos);
  }
  const emp = getRawDep(ctx, 'employee');
  const sim = getRawDep(ctx, 'sim');
  const p =
    safeCall(emp, 'getPosition') ??
    emp?.state ??
    emp?.rig?.group?.position ??
    emp?.position ??
    emp?.sim?.pos ??
    sim?.employee?.pos ??
    sim?.employee;
  return toVec3(p, ARENA_ANCHORS.empCombatSpawn.pos);
}

function emitEvent(ctx, eventName, payload = {}) {
  const bus = getEventBus(ctx);
  if (bus && typeof bus.emit === 'function') {
    safeCall(bus, 'emit', eventName, payload);
  } else if (typeof ctx?.emit === 'function') {
    safeCall(ctx, 'emit', eventName, payload);
  }
}

function playSfxSafe(ctx, sfxId, opts = {}) {
  const audio = getAudio(ctx);
  const gain = opts.gain ?? opts.volume ?? 0.9;
  const payload = { ...opts, gain, volume: gain };
  if (audio && typeof audio.playSfx === 'function') {
    safeCall(audio, 'playSfx', sfxId, payload);
  } else if (audio && typeof audio.playSFX === 'function') {
    safeCall(audio, 'playSFX', sfxId, payload);
  } else if (typeof ctx?.sfx === 'function') {
    safeCall(ctx, 'sfx', sfxId, payload);
  } else {
    emitEvent(ctx, 'audio:sfx', { id: sfxId, ...payload });
  }
}

function playStingerSafe(ctx, stingerId, opts = {}) {
  const audio = getAudio(ctx);
  if (audio && typeof audio.playStinger === 'function') {
    safeCall(audio, 'playStinger', stingerId, opts);
  } else if (typeof ctx?.music === 'function') {
    safeCall(ctx, 'music', stingerId, 0.2);
  } else {
    emitEvent(ctx, 'audio:stinger', { id: stingerId, ...opts });
  }
}

function playVoiceAndSubtitle(ctx, voiceId, { speakerId, speakerName, text, jsonUrl = null, duration = 2.4, accentColor = '#4cff1a', priority = 65 } = {}) {
  const audio = getAudio(ctx);
  let playedAudio = false;
  if (audio && typeof audio.playVoice === 'function') {
    safeCall(audio, 'playVoice', voiceId, { speakerId, speakerName, text, priority });
    playedAudio = true;
  } else if (typeof ctx?.voice === 'function') {
    safeCall(ctx, 'voice', voiceId, { speaker: speakerName, speakerId, text, duration, accent: accentColor });
    playedAudio = true;
  }

  // A spoken line brings its own subtitle, word by word; one that isn't spoken (somebody else is talking) shows none.
  const overlays = getOverlays(ctx);
  if (!playedAudio && overlays && typeof overlays.showSubtitle === 'function' && text) {
    safeCall(overlays, 'showSubtitle', {
      id: voiceId,
      lineId: voiceId,
      speakerId: speakerId || 'emp_01',
      speakerName,
      text,
      jsonUrl,
      duration,
      mode: 'cinematic',
      priority,
    });
  } else if (!playedAudio && typeof ctx?.subtitle === 'function' && text) {
    safeCall(ctx, 'subtitle', speakerName, text, duration, { accent: accentColor });
  }

  emitEvent(ctx, 'dialogue:line', {
    speakerId: speakerId || 'emp_01',
    lineId: voiceId,
    text,
    voiceKey: voiceId,
    priority,
  });
}

function showBannerSafe(ctx, { variant = 'boss', eyebrow = '', title = '', subtitle = '', meta = '', accentColor = '#4cff1a', durationSec = 2.2 } = {}) {
  const overlays = getOverlays(ctx);
  if (overlays && typeof overlays.showBanner === 'function') {
    safeCall(overlays, 'showBanner', {
      variant,
      eyebrow,
      title,
      subtitle,
      meta,
      accentColor,
      durationMs: Math.round(durationSec * 1000),
    });
    return;
  }
  if (typeof ctx?.banner === 'function') {
    safeCall(ctx, 'banner', title, subtitle, variant, durationSec);
  }
}

function setEmployeePositionSafe(ctx, pos, yaw) {
  if (ctx?.employee && typeof ctx.employee.setPosition === 'function') {
    safeCall(ctx.employee, 'setPosition', pos, yaw);
  }
  const rawEmp = getRawDep(ctx, 'employee');
  if (rawEmp && typeof rawEmp.setPosition === 'function') {
    safeCall(rawEmp, 'setPosition', pos, yaw);
  } else if (rawEmp && typeof rawEmp.setPose === 'function') {
    // Support @83 spec's setPose(x, y, z, yaw) signature as well as (poseName, data)
    if (rawEmp.setPose.length >= 3) {
      safeCall(rawEmp, 'setPose', pos[0], pos[1], pos[2], yaw);
    }
  }
  const rig = getEmployeeRig(ctx);
  if (rig?.group?.position) {
    rig.group.position.set(pos[0], pos[1], pos[2]);
    if (rig.group.rotation && Number.isFinite(yaw)) {
      rig.group.rotation.y = yaw;
    }
  }
}

function setEmployeePoseSafe(ctx, poseName, data = {}) {
  if (ctx?.employee && typeof ctx.employee.setPose === 'function' && ctx.employee.setPose.length <= 2) {
    safeCall(ctx.employee, 'setPose', poseName, data);
  }
  const rawEmp = getRawDep(ctx, 'employee');
  if (rawEmp && typeof rawEmp.setAnimState === 'function') {
    safeCall(rawEmp, 'setAnimState', poseName, data);
  }
  emitEvent(ctx, 'employee:pose', { pose: poseName, data });
}

function setEmployeeVisibleSafe(ctx, visible) {
  safeCall(ctx?.employee, 'setVisible', visible);
  const rig = getEmployeeRig(ctx);
  if (rig?.group) rig.group.visible = Boolean(visible);
}

function setBossPoseSafe(ctx, poseName, data = {}) {
  if (ctx?.boss && typeof ctx.boss.setPose === 'function' && ctx.boss.setPose.length <= 2) {
    safeCall(ctx.boss, 'setPose', poseName, data);
  }
  const rawBoss = getRawDep(ctx, 'boss');
  if (rawBoss && typeof rawBoss.setAnimState === 'function') {
    safeCall(rawBoss, 'setAnimState', poseName, data);
  }
  emitEvent(ctx, 'boss:pose', { pose: poseName, data });
}

function setBossPhaseSafe(ctx, phaseNum) {
  const form = phaseNum >= 2 ? 'p2' : 'p1';
  safeCall(ctx?.boss, 'setForm', form);
  const rawBoss = getRawDep(ctx, 'boss');
  safeCall(rawBoss, 'setForm', form);
  safeCall(rawBoss, 'setPhase', phaseNum);
  safeCall(ctx?.boss, 'setWingUnfurl', phaseNum >= 2 ? 1 : 0);
  safeCall(ctx?.boss, 'setChairVisible', phaseNum < 2);
  emitEvent(ctx, 'boss:form', { form, phase: phaseNum });
}

function addTraumaSafe(ctx, amount = 0.5) {
  if (typeof ctx?.addTrauma === 'function') {
    safeCall(ctx, 'addTrauma', amount);
  } else if (typeof ctx?.sequencer?.addTrauma === 'function') {
    safeCall(ctx.sequencer, 'addTrauma', amount);
  }
  emitEvent(ctx, 'fx:camera:trauma', { amount });
}

function pushWorkLinkChat(ctx, senderName, text, opts = {}) {
  if (!text) return;
  const chat = getMeetingChat(ctx);
  if (chat && typeof chat.pushMessage === 'function') {
    safeCall(chat, 'pushMessage', {
      senderId: opts.senderId || 'worklink',
      senderName,
      role: opts.role || '',
      text,
      kind: opts.kind || 'chat',
      badge: opts.badge || null,
    });
  } else if (ctx?.worklink && typeof ctx.worklink.postChat === 'function') {
    safeCall(ctx.worklink, 'postChat', senderName, text, opts.kind || 'chat');
  } else {
    emitEvent(ctx, 'worklink:chat', {
      speakerId: opts.senderId || 'worklink',
      speakerName: senderName,
      role: opts.role || '',
      text,
      tag: opts.kind || 'chat',
    });
  }
}

/**
 * Resolves @14's exact behind-boss gameplay camera pose so Entrance & Finisher
 * hand off into live combat with ZERO pop/snap. Falls back to ARCHITECTURE.md math.
 */
function resolveGameplayHandoffPose(ctx, bossPos, empPos, phase = 1) {
  const cam = getCameraSys(ctx);
  if (cam && typeof cam.computeGameplayPose === 'function') {
    try {
      const pose = cam.computeGameplayPose(bossPos, empPos, phase);
      if (pose && pose.pos && pose.target) {
        return {
          pos: toVec3(pose.pos, ARENA_ANCHORS.defaultGameplayCamera.pos),
          target: toVec3(pose.target, ARENA_ANCHORS.defaultGameplayCamera.lookAt),
          fov: Number(pose.fov) || (phase >= 2 ? 56 : 52),
        };
      }
    } catch {
      // fall through to math fallback
    }
  }
  const bp = toVec3(bossPos, ARENA_ANCHORS.bossCombatSpawn.pos);
  const ep = toVec3(empPos, ARENA_ANCHORS.empCombatSpawn.pos);
  const dx = ep[0] - bp[0];
  const dz = ep[2] - bp[2];
  const dist = Math.hypot(dx, dz);
  const yaw = dist > 0.05 ? Math.atan2(dx, dz) : 0;
  const fx = Math.sin(yaw);
  const fz = Math.cos(yaw);
  const rx = -fz;
  const rz = fx;
  const distance = phase >= 2 ? 8.6 : 7.6;
  const height = phase >= 2 ? 5.1 : 4.5;
  const shoulder = phase >= 2 ? 0.55 : 0.45;
  const camPos = clampCamPos([
    bp[0] - fx * distance + rx * shoulder,
    bp[1] + height,
    bp[2] - fz * distance + rz * shoulder,
  ]);
  const target = [
    lerp(bp[0], ep[0], 0.62),
    lerp(bp[1] + (phase >= 2 ? 2.2 : 1.55), ep[1] + 1.35, 0.55),
    lerp(bp[2], ep[2], 0.62),
  ];
  return { pos: camPos, target, fov: phase >= 2 ? 56 : 52 };
}

// ============================================================================
// 13 BESPOKE EMPLOYEE DIRECTOR PROFILES (CANONICAL NAMES SYNCED WITH @78!)
// ============================================================================

export const FIGHT_BEAT_PROFILES = Object.freeze({
  emp_01: {
    key: 'emp_01',
    id: 'emp-01-devon',
    simId: 'emp_01_devon',
    index: 1,
    name: 'Devon',
    fullName: 'Devon Park',
    title: 'Summer Intern',
    tenure: '2 wks',
    department: 'Platform Engineering',
    weapon: 'Lanyard Whip',
    badgeCode: 'VRDT-INT-042',
    isSecret: false,
    accentHex: '#00c46a',
    backlightHex: '#4cff1a',
    backlightIntensity: 1.45,
    mistHex: '#66ffaa',
    doorFlickerSec: 0,
    entranceDuration: 2.35,
    repeatEntranceDuration: 1.4,
    marqueeText: 'PENTHOUSE · FLOOR 64 · VISITOR BADGE',
    walkStyle: 'nervous_fumble',
    cameraStyle: { fovStart: 46, fovEnd: 36, rollDeg: 1.6, handheld: 0.38 },
    introQuip: 'Wait—my badge still works?! Do I still get the return offer if I win?',
    defeatQuip: 'Tell my university advisor... I gave it a hundred and ten percent...',
    worklinkJoinChat: 'Wait, Devon is actually going up?! He started twelve days ago!',
    worklinkDefeatChat: 'The stock just went up 4.2% because the summer intern got fired.',
    finisherBanner: 'SEVERANCE DELIVERED',
    finisherSub: 'INTERNSHIP CONCLUDED · SWAG RECLAIMED',
    finisherVariant: 'severance',
    reactEmotion: 'wince',
    reactEmoji: '😱',
  },
  emp_02: {
    key: 'emp_02',
    id: 'emp-02-chloe',
    simId: 'emp_02_chloe',
    index: 2,
    name: 'Chloe',
    fullName: 'Chloe Bennett',
    title: 'UX Designer',
    tenure: '4 mos',
    department: 'Design Systems',
    weapon: 'Stylus Rapier & Buckler',
    badgeCode: 'VRDT-UX-219',
    isSecret: false,
    accentHex: '#38d9a9',
    backlightHex: '#38f2c2',
    backlightIntensity: 1.4,
    mistHex: '#7efce0',
    doorFlickerSec: 0,
    entranceDuration: 2.3,
    repeatEntranceDuration: 1.35,
    marqueeText: 'PENTHOUSE · DESIGN CRITIQUE · CHLOE',
    walkStyle: 'poised',
    cameraStyle: { fovStart: 38, fovEnd: 33, rollDeg: 0, handheld: 0.1 },
    introQuip: 'Your layoff slide had four mismatched fonts, Jett. Unacceptable.',
    defeatQuip: 'At least... fix the kerning on my termination notice...',
    worklinkJoinChat: 'Chloe brought her stylus foil. Somebody hold her oat matcha.',
    worklinkDefeatChat: 'He completely ignored her spacing grid.',
    finisherBanner: 'SEVERANCE DELIVERED',
    finisherSub: 'DESIGN SYSTEM DEPRECATED',
    finisherVariant: 'severance',
    reactEmotion: 'wince',
    reactEmoji: '💀',
  },
  emp_03: {
    key: 'emp_03',
    id: 'emp-03-marcus',
    simId: 'emp_03_marcus',
    index: 3,
    name: 'Marcus',
    fullName: 'Marcus Vance',
    title: 'Growth Hacker',
    tenure: '11 mos',
    department: 'Demand Gen & Funnel',
    weapon: 'Dual Dash Blades',
    badgeCode: 'VRDT-GRW-308',
    isSecret: false,
    accentHex: '#ffae2b',
    backlightHex: '#ffae2b',
    backlightIntensity: 1.6,
    mistHex: '#ffd166',
    doorFlickerSec: 0,
    entranceDuration: 2.25,
    repeatEntranceDuration: 1.35,
    marqueeText: 'PENTHOUSE · 10X FUNNEL DISRUPTION',
    walkStyle: 'dash_step',
    cameraStyle: { fovStart: 52, fovEnd: 34, rollDeg: -5.2, handheld: 0.34 },
    introQuip: "Let's disrupt this Q4 headcount funnel—at ten-X velocity!",
    defeatQuip: 'Churn rate... spiked to a hundred percent...',
    worklinkJoinChat: 'Marcus is literally sprinting out of the elevator. Classic.',
    worklinkDefeatChat: 'Turns out one lunge trick does not scale linearly.',
    finisherBanner: 'SEVERANCE DELIVERED',
    finisherSub: 'FUNNEL OPTIMIZED TO ZERO',
    finisherVariant: 'severance',
    reactEmotion: 'wince',
    reactEmoji: '💀',
  },
  emp_04: {
    key: 'emp_04',
    id: 'emp-04-priya',
    simId: 'emp_04_priya',
    index: 4,
    name: 'Priya',
    fullName: 'Priya Nair',
    title: 'DevOps Engineer',
    tenure: '2 yrs',
    department: 'Site Reliability',
    weapon: 'Server Halberd & Pager Mines',
    badgeCode: 'VRDT-SRE-404',
    isSecret: false,
    accentHex: '#20c997',
    backlightHex: '#20f0b5',
    backlightIntensity: 1.5,
    mistHex: '#6fffe9',
    doorFlickerSec: 0,
    entranceDuration: 2.4,
    repeatEntranceDuration: 1.4,
    marqueeText: 'PENTHOUSE · SEV-0 INCIDENT · ON-CALL',
    walkStyle: 'heavy_drag',
    cameraStyle: { fovStart: 40, fovEnd: 34, rollDeg: 1.2, handheld: 0.16 },
    introQuip: 'Sev-zero alert: rogue executive process hogging all the compute.',
    defeatQuip: 'Fine... page the next shift... I am clocking out...',
    worklinkJoinChat: 'Priya unplugged a live 1U rack blade for this. Respect.',
    worklinkDefeatChat: 'Wait—who has the root SSH keys now that Priya is offline?!',
    finisherBanner: 'SEVERANCE DELIVERED',
    finisherSub: 'ON-CALL ROTATION TERMINATED',
    finisherVariant: 'severance',
    reactEmotion: 'dread',
    reactEmoji: '😱',
  },
  emp_05: {
    key: 'emp_05',
    id: 'emp-05-toby',
    simId: 'emp_05_toby',
    index: 5,
    name: 'Toby',
    fullName: 'Toby Brooks',
    title: 'Product Manager',
    tenure: '3.5 yrs',
    department: 'Core Roadmap',
    weapon: 'Roadmap Greatshield & Sprint Spear',
    badgeCode: 'VRDT-PM-512',
    isSecret: false,
    accentHex: '#4dabf7',
    backlightHex: '#4dabf7',
    backlightIntensity: 1.5,
    mistHex: '#8ecae6',
    doorFlickerSec: 0,
    entranceDuration: 2.45,
    repeatEntranceDuration: 1.4,
    marqueeText: 'PENTHOUSE · Q4 ROADMAP ALIGNMENT',
    walkStyle: 'shield_plant',
    cameraStyle: { fovStart: 39, fovEnd: 35, rollDeg: 0, handheld: 0.12 },
    introQuip: 'Before we proceed, I need to block this layoff on the Q4 roadmap.',
    defeatQuip: 'Let us... put a pin in this... and circle back never...',
    worklinkJoinChat: 'Toby brought the actual glass roadmap wall as a shield.',
    worklinkDefeatChat: 'Roadmap officially deprioritized. Watch out for his command grab!',
    finisherBanner: 'SEVERANCE DELIVERED',
    finisherSub: 'ROADMAP BACKLOG ARCHIVED',
    finisherVariant: 'severance',
    reactEmotion: 'dread',
    reactEmoji: '😱',
  },
  emp_06: {
    key: 'emp_06',
    id: 'emp-06-elena',
    simId: 'emp_06_elena',
    index: 6,
    name: 'Elena',
    fullName: 'Elena Novak',
    title: 'Sr. Graphics Engineer',
    tenure: '5 yrs',
    department: 'PrismTrace Architecture',
    weapon: 'Shader Twinblades',
    badgeCode: 'VRDT-GFX-609',
    isSecret: false,
    accentHex: '#22d3ee',
    backlightHex: '#00f5d4',
    backlightIntensity: 1.75,
    mistHex: '#72efdd',
    doorFlickerSec: 0,
    entranceDuration: 2.5,
    repeatEntranceDuration: 1.45,
    marqueeText: 'PENTHOUSE · PRISMTRACE PIPELINE · ELENA',
    walkStyle: 'blade_cross',
    cameraStyle: { fovStart: 42, fovEnd: 33, rollDeg: -2.5, handheld: 0.18 },
    introQuip: 'I wrote the shaders on that leather jacket, Jett. I know every frame.',
    defeatQuip: 'Dropped... below sixty... for the first time...',
    worklinkJoinChat: 'Elena knows his exact frame timings. Push him past fifty percent!',
    worklinkDefeatChat: 'He actually cleared Elena?! Okay, everyone pay attention to his delays.',
    finisherBanner: 'HEADCOUNT OPTIMIZED',
    finisherSub: 'SHADER PIPELINE FLUSHED',
    finisherVariant: 'severance',
    reactEmotion: 'shock',
    reactEmoji: '😱',
  },
  emp_07: {
    key: 'emp_07',
    id: 'emp-07-darius',
    simId: 'emp_07_darius',
    index: 7,
    name: 'Darius',
    fullName: 'Darius Grant',
    title: 'Staff Security Engineer',
    tenure: '7 yrs',
    department: 'Zero-Trust Threat Ops',
    weapon: 'Zero-Trust Katana & Parry',
    badgeCode: 'VRDT-SEC-700',
    isSecret: false,
    accentHex: '#06b6d4',
    backlightHex: '#00d4ff',
    backlightIntensity: 1.8,
    mistHex: '#5ce1e6',
    doorFlickerSec: 0.18,
    entranceDuration: 2.6,
    repeatEntranceDuration: 1.45,
    marqueeText: 'PENTHOUSE · ZERO-TRUST LOCKDOWN',
    walkStyle: 'katana_draw',
    cameraStyle: { fovStart: 33, fovEnd: 28, rollDeg: 0, handheld: 0.06 },
    introQuip: 'Executive privilege revoked. Zero trust. Show me your credentials.',
    defeatQuip: 'Handshake... terminated... watch his delayed third swing...',
    worklinkJoinChat: 'Darius muted himself and unsheathed the TLS blade. It is over.',
    worklinkDefeatChat: 'Darius just dropped off the call... who is even left?!',
    finisherBanner: 'HEADCOUNT OPTIMIZED',
    finisherSub: 'CREDENTIALS PERMANENTLY REVOKED',
    finisherVariant: 'severance',
    reactEmotion: 'shock',
    reactEmoji: '😱',
  },
  emp_08: {
    key: 'emp_08',
    id: 'emp-08-sora',
    simId: 'emp_08_sora',
    index: 8,
    name: 'Sora',
    fullName: 'Sora Takahashi',
    title: 'Principal ML Researcher',
    tenure: '9 yrs',
    department: 'Foundation Models',
    weapon: 'Gradient Scythe & Blink',
    badgeCode: 'VRDT-ML-808',
    isSecret: false,
    accentHex: '#a855f7',
    backlightHex: '#b366ff',
    backlightIntensity: 1.85,
    mistHex: '#d4a5ff',
    doorFlickerSec: 0.16,
    entranceDuration: 2.65,
    repeatEntranceDuration: 1.45,
    marqueeText: 'PENTHOUSE · MODEL CONVERGED · SORA',
    walkStyle: 'analytical_scan',
    cameraStyle: { fovStart: 40, fovEnd: 32, rollDeg: 2.2, handheld: 0.1 },
    introQuip: 'I trained on every swing from this call. Surprise me, Jett.',
    defeatQuip: 'Out-of-distribution... sample... well played...',
    worklinkJoinChat: 'Sora has been logging his attack distribution since Devon.',
    worklinkDefeatChat: "He broke Sora's policy model... my vested RSUs are trembling.",
    finisherBanner: 'HEADCOUNT OPTIMIZED',
    finisherSub: 'WEIGHTS PRUNED TO ZERO',
    finisherVariant: 'severance',
    reactEmotion: 'shock',
    reactEmoji: '😱',
  },
  emp_09: {
    key: 'emp_09',
    id: 'emp-09-gideon',
    simId: 'emp_09_gideon',
    index: 9,
    name: 'Gideon',
    fullName: 'Gideon Shaw',
    title: 'Distinguished Architect',
    tenure: '12 yrs',
    department: 'Silicon Tape-Out',
    weapon: 'Wafer Greatsword',
    badgeCode: 'VRDT-ARC-012',
    isSecret: false,
    accentHex: '#eab308',
    backlightHex: '#f5b841',
    backlightIntensity: 1.9,
    mistHex: '#ffd166',
    doorFlickerSec: 0.22,
    entranceDuration: 2.75,
    repeatEntranceDuration: 1.5,
    marqueeText: 'PENTHOUSE · 300MM TAPE-OUT · GIDEON',
    walkStyle: 'architect_march',
    cameraStyle: { fovStart: 36, fovEnd: 29, rollDeg: 0, handheld: 0.08 },
    introQuip: 'Twelve years of lithography, and you replace us with a keynote.',
    defeatQuip: 'Yield dropped... Maren... finish the tape-out...',
    worklinkJoinChat: 'Gideon pulled an entire 300mm reference wafer off the wall.',
    worklinkDefeatChat: 'Gideon is down. Only #001 is left in the call.',
    finisherBanner: 'HEADCOUNT OPTIMIZED',
    finisherSub: 'ARCHITECTURAL LEGACY RETIRED',
    finisherVariant: 'severance',
    reactEmotion: 'shock',
    reactEmoji: '💀',
  },
  emp_10: {
    key: 'emp_10',
    id: 'emp-10-maren',
    simId: 'emp_10_maren',
    index: 10,
    name: 'Maren',
    fullName: 'Maren Lindqvist',
    title: 'Co-Founder & Fellow (#001)',
    tenure: '16 yrs',
    department: 'Employee #001',
    weapon: 'Prototype Twin-Spear',
    badgeCode: 'VRDT-REV0-001',
    isSecret: false,
    isBossKiller: true,
    accentHex: '#10b981',
    backlightHex: '#e6b84c',
    backlightIntensity: 2.3,
    mistHex: '#4cff1a',
    doorFlickerSec: 0.52,
    entranceDuration: 3.3,
    repeatEntranceDuration: 1.7,
    marqueeText: 'PENTHOUSE · FOUNDER OVERRIDE · #001',
    walkStyle: 'founder_stalk',
    cameraStyle: { fovStart: 35, fovEnd: 27, rollDeg: 0, handheld: 0.08 },
    introQuip: "Sixteen years since Booth Four, Jett. You didn't even mute your mic.",
    defeatQuip: 'An empire of one... enjoy the quiet, Jett.',
    worklinkJoinChat: 'Maren just muted everyone else. Badge #001 is stepping out.',
    worklinkDefeatChat: 'Maren Lindqvist has left the meeting.',
    finisherBanner: 'FOUNDER TRANSITIONED',
    finisherSub: 'BADGE #001 · ACCESS PERMANENTLY REVOKED',
    finisherVariant: 'victory',
    reactEmotion: 'shock',
    reactEmoji: '💀',
  },
  emp_11: {
    key: 'emp_11',
    id: 'emp-11-auditor',
    simId: 'emp_11_auditor',
    index: 11,
    name: 'Quinn Hale',
    fullName: 'Quinn Hale',
    title: 'Compliance Auditor',
    tenure: 'External',
    department: 'Internal Audit',
    weapon: 'Red-Tape Chains & Policy Hammer',
    badgeCode: 'EXT-AUDIT-LVL9',
    isSecret: true,
    accentHex: '#ff2a4b',
    backlightHex: '#ff2a4b',
    backlightIntensity: 2.15,
    mistHex: '#ff5d73',
    doorFlickerSec: 0.45,
    entranceDuration: 3.05,
    repeatEntranceDuration: 1.6,
    marqueeText: 'ALERT · EXTERNAL COMPLIANCE AUDIT',
    walkStyle: 'audit_stride',
    cameraStyle: { fovStart: 36, fovEnd: 30, rollDeg: 0, handheld: 0.05 },
    introQuip: 'Section 14-B: Unauthorized physical offboarding. You are being audited.',
    defeatQuip: 'Noted... as a... material weakness... in the filing...',
    worklinkJoinChat: 'WAIT—WHO INVITED EXTERNAL COMPLIANCE TO THE ALL-HANDS?!',
    worklinkDefeatChat: 'He literally fired the auditor. Legal is disconnecting.',
    finisherBanner: 'AUDIT TERMINATED',
    finisherSub: 'FINDINGS SEALED UNDER NDA',
    finisherVariant: 'secret',
    reactEmotion: 'shock',
    reactEmoji: '😱',
  },
  emp_12: {
    key: 'emp_12',
    id: 'emp-12-hank',
    simId: 'emp_12_hank',
    index: 12,
    name: 'Hank',
    fullName: 'Hank Kowalski',
    title: 'Building Ops Lead',
    tenure: '18 yrs',
    department: 'Prism Facilities',
    weapon: 'Floor Buffer Hammer & Breaker Shield',
    badgeCode: 'VRDT-OPS-018',
    isSecret: true,
    accentHex: '#d8f020',
    backlightHex: '#ffaa00',
    backlightIntensity: 2.0,
    mistHex: '#ffe066',
    doorFlickerSec: 0.3,
    entranceDuration: 2.95,
    repeatEntranceDuration: 1.6,
    marqueeText: 'SERVICE LIFT · FACILITIES LOCKDOWN',
    walkStyle: 'buffer_rev',
    cameraStyle: { fovStart: 42, fovEnd: 34, rollDeg: -2.0, handheld: 0.25 },
    introQuip: 'I waxed this obsidian marble at four AM. You are paying for the glass.',
    defeatQuip: 'Put out... the wet floor sign... at least...',
    worklinkJoinChat: 'Oh no. You broke the marble. Hank came up the freight elevator.',
    worklinkDefeatChat: 'Facilities is offline. Nobody knows how to turn off the oven.',
    finisherBanner: 'FACILITIES OUTSOURCED',
    finisherSub: 'DEPOSIT FORFEITED · MAINTENANCE SUSPENDED',
    finisherVariant: 'secret',
    reactEmotion: 'shock',
    reactEmoji: '🔥',
  },
  emp_13: {
    key: 'emp_13',
    id: 'emp-13-kyle',
    simId: 'emp_13_kyle',
    index: 13,
    name: 'Kyle',
    fullName: 'Kyle Briggs (QA)',
    title: 'Box-Head Speedrunner',
    tenure: '6 yrs · Night Shift',
    department: 'QA Night Shift',
    weapon: 'Dual 65% RGB Mechanical Keyboards',
    badgeCode: 'QA-ANY-WR',
    isSecret: true,
    isBossKiller: true,
    accentHex: '#00ff88',
    backlightHex: '#00ffaa',
    backlightIntensity: 2.35,
    mistHex: '#00ffdd',
    doorFlickerSec: 0.28,
    entranceDuration: 3.1,
    repeatEntranceDuration: 1.65,
    marqueeText: 'ANY% CEO-SKIP · SPLIT 00:00.00',
    walkStyle: 'speedrun_roll',
    cameraStyle: { fovStart: 50, fovEnd: 34, rollDeg: 4.5, handheld: 0.32 },
    introQuip: 'Let me lay him off. No armor, light rolls, sub-two-minute pace—let us go!',
    defeatQuip: 'Aw, bad RNG on the chair spin! Resetting the run!',
    worklinkJoinChat: 'Kyle joined from QA wearing an inverted VTX-9090 retail box?!',
    worklinkDefeatChat: 'Kyle disconnected — "GG, bad chair RNG, see you on Run 11."',
    finisherBanner: 'RUN INVALIDATED',
    finisherSub: 'PERSONAL BEST RESET · BOX-HEAD DETHRONED',
    finisherVariant: 'secret',
    reactEmotion: 'shock',
    reactEmoji: '🔥',
  },
});

const PROFILE_LOOKUP = (() => {
  const map = new Map();
  for (const p of Object.values(FIGHT_BEAT_PROFILES)) {
    map.set(p.key, p);
    map.set(p.id, p);
    map.set(p.simId, p);
    map.set(p.name.toLowerCase(), p);
    map.set(p.fullName.toLowerCase(), p);
    map.set(String(p.index), p);
    map.set(`emp-${String(p.index).padStart(2, '0')}`, p);
    map.set(`emp_${String(p.index).padStart(2, '0')}`, p);
  }
  map.set('auditor', FIGHT_BEAT_PROFILES.emp_11);
  map.set('quinn', FIGHT_BEAT_PROFILES.emp_11);
  map.set('compliance', FIGHT_BEAT_PROFILES.emp_11);
  map.set('boxhead', FIGHT_BEAT_PROFILES.emp_13);
  return map;
})();

export function normalizeEmployeeKey(empRef) {
  if (empRef == null) return 'emp_01';
  if (typeof empRef === 'number') {
    const p = PROFILE_LOOKUP.get(String(Math.round(empRef)));
    return p ? p.key : 'emp_01';
  }
  if (typeof empRef === 'object') {
    const candidate = empRef.id ?? empRef.empId ?? empRef.order ?? empRef.index ?? empRef.name;
    return normalizeEmployeeKey(candidate);
  }
  const raw = String(empRef).trim().toLowerCase();
  if (PROFILE_LOOKUP.has(raw)) return PROFILE_LOOKUP.get(raw).key;
  for (const [k, p] of PROFILE_LOOKUP.entries()) {
    if (raw.includes(k) && k.length >= 4) return p.key;
  }
  const numMatch = raw.match(/(\d{1,2})/);
  if (numMatch) {
    const p = PROFILE_LOOKUP.get(String(parseInt(numMatch[1], 10)));
    if (p) return p.key;
  }
  return 'emp_01';
}

export function resolveFightBeatProfile(empRef, extra = {}) {
  const key = normalizeEmployeeKey(empRef);
  const base = FIGHT_BEAT_PROFILES[key] || FIGHT_BEAT_PROFILES.emp_01;
  const obj = typeof empRef === 'object' && empRef ? empRef : {};
  const isActingCeo = Boolean(extra.isActingCeo || extra.isNemesis || obj.isActingCeo || obj.isNemesis);
  return {
    ...base,
    id: obj.id || base.id,
    name: obj.name || base.name,
    fullName: obj.fullName || obj.name || base.fullName,
    title: isActingCeo ? `Acting CEO · Former ${/acting ceo/i.test(obj.title || '') ? base.title : obj.title || base.title}` : (obj.title || base.title),
    tenure: obj.tenure || base.tenure,
    department: obj.department || base.department,
    weapon: obj.weapon || base.weapon,
    isActingCeo,
    introQuip: obj.dialogue?.entrance || obj.introLine || base.introQuip,
    defeatQuip: obj.dialogue?.eliminatedLine || obj.defeatLine || base.defeatQuip,
  };
}

/**
 * Resolves live spoken/written text from @78's dialogue module if available,
 * falling back cleanly to curated profile copy.
 */
function lookupDialogueText(ctx, profile, slot) {
  const dlg = getRawDep(ctx, 'dialogue');
  if (dlg) {
    const entry =
      safeCall(dlg, 'getEmployeeDialogue', profile.key) ||
      safeCall(dlg, 'getEmployeeDialogue', profile.id) ||
      dlg.EMPLOYEE_LINES?.[profile.key] ||
      dlg.EMPLOYEES_DIALOGUE?.[profile.id] ||
      null;
    if (entry) {
      const candidate =
        slot === 'intro'
          ? (entry.intro || entry.entrance)
          : (entry.defeat || entry.defeatedLine || entry.eliminatedLine);
      if (typeof candidate === 'string' && candidate.trim()) return candidate;
      if (candidate && typeof candidate.text === 'string' && candidate.text.trim()) return candidate.text;
    }
  }
  return slot === 'intro' ? profile.introQuip : profile.defeatQuip;
}

/**
 * Classifies how the killing blow landed so the slow-mo finisher picks a
 * poster-worthy camera angle & framing for every attack category!
 */
function classifyKillStyle(killerAttackId = '', phase = 1) {
  const id = String(killerAttackId || '').toLowerCase();
  if (id.includes('grab') || id.includes('pink_slip') || id.includes('reorg')) return 'grab';
  if (
    id.includes('quake') ||
    id.includes('supernova') ||
    id.includes('rack') ||
    id.includes('meteor') ||
    id.includes('maelstrom') ||
    id.includes('prison') ||
    id.includes('barrage')
  ) {
    return 'aoe';
  }
  if (
    id.includes('laser') ||
    id.includes('skybeam') ||
    id.includes('wafer') ||
    id.includes('prism') ||
    id.includes('discus') ||
    id.includes('halo')
  ) {
    return 'ranged';
  }
  return phase >= 2 ? 'phase2_melee' : 'melee';
}

// ============================================================================
// PROCEDURAL 3D FIGHT-BEAT VFX RIG (HEADLESS-SAFE, POOLED, <= 5 DRAW CALLS)
// ============================================================================

const SHARD_COUNT = 26;
const SLIP_COUNT = 14;

/**
 * Creates a procedural 128x192 CanvasTexture for a laminated Verdant Silicon
 * employee ID badge stamped with crimson "REVOKED" during the finisher!
 */
function createBadgeCanvasTexture(THREE, profile, revoked = true) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 192;
  const g = canvas.getContext('2d');
  if (!g) return null;

  g.fillStyle = '#12161c';
  g.fillRect(0, 0, 128, 192);

  g.fillStyle = revoked ? '#3a141c' : '#0f2d1e';
  g.fillRect(0, 0, 128, 34);
  g.fillStyle = revoked ? '#ff2a4b' : (profile.accentHex || '#4cff1a');
  g.fillRect(0, 31, 128, 3);

  // Original geometric Verdant triangle emblem
  g.beginPath();
  g.moveTo(16, 24);
  g.lineTo(24, 9);
  g.lineTo(32, 24);
  g.closePath();
  g.strokeStyle = revoked ? '#ff556e' : '#4cff1a';
  g.lineWidth = 2;
  g.stroke();

  g.fillStyle = '#e8f5ee';
  g.font = 'bold 10px sans-serif';
  g.fillText('VERDANT', 40, 21);

  g.fillStyle = '#1e242d';
  g.fillRect(28, 44, 72, 64);
  g.fillStyle = profile.accentHex || '#4cff1a';
  g.globalAlpha = 0.28;
  g.fillRect(28, 44, 72, 64);
  g.globalAlpha = 1.0;

  g.fillStyle = '#cfd8e3';
  g.beginPath();
  g.arc(64, 67, 13, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.arc(64, 108, 24, Math.PI, 0);
  g.fill();

  g.fillStyle = '#f0f6f4';
  g.font = 'bold 13px sans-serif';
  g.textAlign = 'center';
  g.fillText(String(profile.name || 'STAFF').toUpperCase().slice(0, 12), 64, 128);
  g.fillStyle = '#8fa3b0';
  g.font = '9px monospace';
  g.fillText(profile.badgeCode || 'VRDT-000', 64, 144);

  g.fillStyle = '#475569';
  for (let i = 0; i < 18; i++) {
    const w = i % 3 === 0 ? 3 : 1.5;
    g.fillRect(18 + i * 5.2, 156, w, 20);
  }

  if (revoked) {
    g.save();
    g.translate(64, 98);
    g.rotate(-0.34);
    g.fillStyle = 'rgba(20, 4, 8, 0.86)';
    g.fillRect(-56, -15, 112, 30);
    g.strokeStyle = '#ff2a4b';
    g.lineWidth = 3;
    g.strokeRect(-56, -15, 112, 30);
    g.fillStyle = '#ff3859';
    g.font = 'bold 14px sans-serif';
    g.textAlign = 'center';
    g.fillText('REVOKED', 0, 5);
    g.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Self-contained, pooled procedural 3D VFX rig for fight beats.
 * Attaches lazily to scene ONLY when Three.js & a scene exist.
 * Scrubbable & deterministic so skips/replays never leak geometry or memory.
 */
export class FightBeatVfxRig {
  constructor(THREE, scene) {
    this.THREE = THREE;
    this.scene = scene;
    this.disposed = false;

    this.root = new THREE.Group();
    this.root.name = 'FightBeatVfxRig';
    this.root.visible = false;

    // Pre-allocated scratch transforms (ZERO per-frame GC!)
    this._dummy = new THREE.Object3D();
    this._colorScratch = new THREE.Color();

    // 1. Tumbling Laminated Employee Badge + Lanyard Ribbon
    this.badgeGroup = new THREE.Group();
    const cardGeo = new THREE.BoxGeometry(0.16, 0.24, 0.012);
    this.badgeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.26,
      metalness: 0.25,
      emissive: new THREE.Color(0xff2a4b),
      emissiveIntensity: 0.45,
    });
    this.badgeCard = new THREE.Mesh(cardGeo, this.badgeMat);
    const lanyardGeo = new THREE.TorusGeometry(0.16, 0.012, 6, 16, Math.PI * 1.45);
    this.lanyardMat = new THREE.MeshStandardMaterial({
      color: 0x00e676,
      roughness: 0.55,
      metalness: 0.1,
      emissive: new THREE.Color(0x00c46a),
      emissiveIntensity: 0.25,
    });
    this.lanyardMesh = new THREE.Mesh(lanyardGeo, this.lanyardMat);
    this.lanyardMesh.position.set(0, 0.2, 0);
    this.badgeGroup.add(this.badgeCard, this.lanyardMesh);
    this.badgeGroup.visible = false;
    this.root.add(this.badgeGroup);
    this._badgeTexture = null;

    // 2. Golden Silicon Fracture Shards (InstancedMesh — 1 draw call)
    const shardGeo = new THREE.OctahedronGeometry(0.085, 0);
    shardGeo.scale(1.6, 0.35, 0.9);
    this.shardMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.shards = new THREE.InstancedMesh(shardGeo, this.shardMat, SHARD_COUNT);
    this.shards.frustumCulled = false;
    this.shards.visible = false;
    this.root.add(this.shards);

    // 3. Fluttering Severance Pink Slips (InstancedMesh — 1 draw call)
    const slipGeo = new THREE.PlaneGeometry(0.24, 0.32);
    this.slipMat = new THREE.MeshStandardMaterial({
      color: 0xffc8d2,
      emissive: new THREE.Color(0xff4d6d),
      emissiveIntensity: 0.22,
      roughness: 0.65,
      metalness: 0.05,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
    });
    this.slips = new THREE.InstancedMesh(slipGeo, this.slipMat, SLIP_COUNT);
    this.slips.frustumCulled = false;
    this.slips.visible = false;
    this.root.add(this.slips);

    // 4. Slow-Mo Impact Shock-Ring / P2 Thermal Vent Ring (1 draw call)
    const ringGeo = new THREE.RingGeometry(0.62, 1.0, 48);
    ringGeo.rotateX(-Math.PI * 0.5);
    this.ringMat = new THREE.MeshBasicMaterial({
      color: 0x4cff1a,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.shockRing = new THREE.Mesh(ringGeo, this.ringMat);
    this.shockRing.visible = false;
    this.root.add(this.shockRing);

    // 5. Entrance Threshold Backlight Spill (1 draw call)
    const beamGeo = new THREE.PlaneGeometry(4.4, 7.6);
    beamGeo.rotateX(-Math.PI * 0.5);
    this.beamMat = new THREE.MeshBasicMaterial({
      color: 0x4cff1a,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.thresholdBeam = new THREE.Mesh(beamGeo, this.beamMat);
    this.thresholdBeam.position.set(-15.0, 0.032, 0);
    this.thresholdBeam.visible = false;
    this.root.add(this.thresholdBeam);

    this._shardSeeds = Array.from({ length: SHARD_COUNT }, (_, i) => {
      const a = (i / SHARD_COUNT) * Math.PI * 2 + hash01(i * 3.1) * 0.35;
      return {
        vx: Math.cos(a) * (2.6 + hash01(i * 7.3) * 4.8),
        vy: 1.4 + hash01(i * 11.7) * 3.6,
        vz: Math.sin(a) * (2.6 + hash01(i * 5.9) * 4.8),
        rx: (hash01(i * 13.1) - 0.5) * 14,
        ry: (hash01(i * 17.3) - 0.5) * 14,
        scale: 0.65 + hash01(i * 19.7) * 1.15,
        isGold: i % 3 === 0,
      };
    });

    this._slipSeeds = Array.from({ length: SLIP_COUNT }, (_, i) => {
      const a = (i / SLIP_COUNT) * Math.PI * 2 + hash01(i * 4.7) * 0.5;
      return {
        vx: Math.cos(a) * (0.9 + hash01(i * 9.1) * 2.2),
        vy: 2.1 + hash01(i * 15.3) * 2.3,
        vz: Math.sin(a) * (0.9 + hash01(i * 6.3) * 2.2),
        phase: hash01(i * 23.1) * Math.PI * 2,
        wobble: 1.8 + hash01(i * 29.7) * 2.4,
        spin: (hash01(i * 31.3) - 0.5) * 5.2,
      };
    });

    if (scene && typeof scene.add === 'function') {
      scene.add(this.root);
    }
  }

  configureBadge(profile) {
    if (this.disposed) return;
    if (this._badgeTexture) {
      this._badgeTexture.dispose();
      this._badgeTexture = null;
    }
    const tex = createBadgeCanvasTexture(this.THREE, profile, true);
    if (tex) {
      this._badgeTexture = tex;
      this.badgeMat.map = tex;
      this.badgeMat.needsUpdate = true;
    }
    this.lanyardMat.color.set(profile.accentHex || '#00e676');
    this.lanyardMat.emissive.set(profile.accentHex || '#00c46a');
  }

  _ensureAttached() {
    if (this.disposed || !this.scene || typeof this.scene.add !== 'function') return;
    if (this.root.parent !== this.scene) {
      this.scene.add(this.root);
    }
  }

  updateEntranceLightSpill(t, duration, doorPos, hexColor = '#4cff1a') {
    if (this.disposed) return;
    this._ensureAttached();
    this.root.visible = true;
    this.badgeGroup.visible = false;
    this.shards.visible = false;
    this.slips.visible = false;
    this.shockRing.visible = false;

    const openIn = smoothstep(0.05, 0.55, t);
    const fadeOut = 1 - smoothstep(duration - 0.55, duration - 0.08, t);
    const opacity = openIn * fadeOut * 0.34;

    this.thresholdBeam.visible = opacity > 0.004;
    if (this.thresholdBeam.visible) {
      this.thresholdBeam.position.set(doorPos[0] + 2.4, 0.032, doorPos[2]);
      this.thresholdBeam.scale.set(0.35 + openIn * 0.85, 1, 0.4 + openIn * 0.65);
      this.beamMat.color.set(hexColor);
      this.beamMat.opacity = opacity;
    }
  }

  updateFinisher(t, originPos, towardCamDir, phase = 1, isCooldownReset = false, bossPos = [0, 0, -6]) {
    if (this.disposed) return;
    this._ensureAttached();
    this.root.visible = true;
    this.thresholdBeam.visible = false;

    // Stylized slow-mo physics age: hangs in air during Beat 1–2, settles in Beat 3
    const simT =
      t < 0.22
        ? t * 0.08
        : t < 1.35
          ? 0.0176 + (t - 0.22) * 0.26
          : 0.3114 + (t - 1.35) * 0.95;

    const ox = originPos[0];
    const oy = Math.max(1.05, originPos[1] + 1.15);
    const oz = originPos[2];

    // 1. Tumbling "REVOKED" Employee Badge
    this.badgeGroup.visible = t >= 0.02 && t <= 3.55;
    if (this.badgeGroup.visible) {
      const g = 6.2;
      const vx = towardCamDir[0] * 1.9 + 0.35;
      const vz = towardCamDir[2] * 1.9 - 0.25;
      const vy0 = 2.65;
      let bx = ox + vx * simT;
      let bz = oz + vz * simT;
      let by = oy + vy0 * simT - 0.5 * g * simT * simT;

      if (by < 0.035) {
        const floorHitT = (vy0 + Math.sqrt(vy0 * vy0 + 2 * g * (oy - 0.035))) / g;
        const post = Math.max(0, simT - floorHitT);
        const bounceH = Math.max(0, 0.72 * post - 0.5 * g * post * post);
        by = 0.035 + bounceH;
        const slide = Math.min(post, 0.35);
        bx = ox + vx * (floorHitT + slide * 0.35);
        bz = oz + vz * (floorHitT + slide * 0.35);
        this.badgeGroup.rotation.set(Math.PI * 0.5, floorHitT * 6.5 + slide * 2.2, 0.35);
      } else {
        this.badgeGroup.rotation.set(simT * 8.4, simT * 6.5, simT * 4.2);
      }
      this.badgeGroup.position.set(bx, by, bz);
      this.badgeMat.emissiveIntensity = 0.6 + 0.15 * Math.sin(t * 6);
    }

    // 2. Golden / Emerald Silicon Fracture Shards
    const shardFade = 1 - smoothstep(1.35, 2.35, t);
    this.shards.visible = shardFade > 0.01;
    if (this.shards.visible) {
      this.shardMat.opacity = shardFade * 0.95;
      for (let i = 0; i < SHARD_COUNT; i++) {
        const s = this._shardSeeds[i];
        const drag = 1 - Math.exp(-simT * 1.45);
        const x = ox + s.vx * drag * 0.92;
        const y = Math.max(0.05, oy + s.vy * simT - 2.9 * simT * simT);
        const z = oz + s.vz * drag * 0.92;
        this._dummy.position.set(x, y, z);
        this._dummy.rotation.set(s.rx * simT, s.ry * simT, i);
        const sc = s.scale * (0.4 + 0.6 * shardFade);
        this._dummy.scale.set(sc, sc, sc);
        this._dummy.updateMatrix();
        this.shards.setMatrixAt(i, this._dummy.matrix);
        if (phase >= 2) {
          this._colorScratch.setHex(s.isGold ? 0x00f5d4 : 0x4cff1a);
        } else {
          this._colorScratch.setHex(s.isGold ? 0xf5b841 : 0x4cff1a);
        }
        this.shards.setColorAt(i, this._colorScratch);
      }
      this.shards.instanceMatrix.needsUpdate = true;
      if (this.shards.instanceColor) this.shards.instanceColor.needsUpdate = true;
    }

    // 3. Fluttering Severance Pink Slips
    const slipFade = smoothstep(0.04, 0.16, t) * (1 - smoothstep(2.4, 3.45, t));
    this.slips.visible = slipFade > 0.01;
    if (this.slips.visible) {
      this.slipMat.opacity = slipFade * 0.92;
      for (let i = 0; i < SLIP_COUNT; i++) {
        const sl = this._slipSeeds[i];
        const flutterX = Math.sin(simT * sl.wobble + sl.phase) * 0.42;
        const flutterZ = Math.cos(simT * (sl.wobble * 0.85) + sl.phase) * 0.42;
        const x = ox + sl.vx * Math.min(simT, 1.2) + flutterX * Math.min(simT, 1.0);
        const y = Math.max(0.03, oy + sl.vy * simT - 1.55 * simT * simT);
        const z = oz + sl.vz * Math.min(simT, 1.2) + flutterZ * Math.min(simT, 1.0);
        this._dummy.position.set(x, y, z);
        if (y <= 0.035) {
          this._dummy.rotation.set(-Math.PI * 0.5, sl.phase, 0);
        } else {
          this._dummy.rotation.set(
            Math.sin(simT * 4.5 + sl.phase) * 0.9,
            sl.spin * simT + sl.phase,
            Math.cos(simT * 3.8 + sl.phase) * 0.7
          );
        }
        this._dummy.scale.set(1, 1, 1);
        this._dummy.updateMatrix();
        this.slips.setMatrixAt(i, this._dummy.matrix);
      }
      this.slips.instanceMatrix.needsUpdate = true;
    }

    // 4. Slow-Mo Impact Shock-Ring (or P2 -> P1 Thermal Vent Ring during Beat 4!)
    if (isCooldownReset && t >= 2.55) {
      const p = clamp((t - 2.55) / 0.95, 0, 1);
      const radius = lerp(4.6, 0.65, easeOutCubic(p));
      this.shockRing.visible = p < 0.98;
      this.shockRing.position.set(bossPos[0], 0.05 + (1 - p) * 1.4, bossPos[2]);
      this.shockRing.scale.set(radius, 1, radius);
      this.ringMat.color.setHex(0x00f0a8);
      this.ringMat.opacity = Math.sin(p * Math.PI) * 0.65;
    } else {
      const ringAge = clamp(t / 1.15, 0, 1);
      const radius = 0.45 + easeOutCubic(ringAge) * (phase >= 2 ? 6.4 : 4.8);
      this.shockRing.visible = ringAge < 0.99;
      this.shockRing.position.set(ox, 0.06, oz);
      this.shockRing.scale.set(radius, 1, radius);
      this.ringMat.color.setHex(phase >= 2 ? 0x00f5d4 : 0xf5b841);
      this.ringMat.opacity = (1 - ringAge) * (1 - ringAge) * 0.85;
    }
  }

  hide() {
    if (this.disposed) return;
    this.root.visible = false;
    this.badgeGroup.visible = false;
    this.shards.visible = false;
    this.slips.visible = false;
    this.shockRing.visible = false;
    this.thresholdBeam.visible = false;
    if (this.root.parent && typeof this.root.parent.remove === 'function') {
      this.root.parent.remove(this.root);
    }
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    if (this.scene && typeof this.scene.remove === 'function') {
      this.scene.remove(this.root);
    }
    if (this._badgeTexture) this._badgeTexture.dispose();
    this.badgeCard.geometry.dispose();
    this.badgeMat.dispose();
    this.lanyardMesh.geometry.dispose();
    this.lanyardMat.dispose();
    this.shards.geometry.dispose();
    this.shardMat.dispose();
    this.slips.geometry.dispose();
    this.slipMat.dispose();
    this.shockRing.geometry.dispose();
    this.ringMat.dispose();
    this.thresholdBeam.geometry.dispose();
    this.beamMat.dispose();
  }
}

const _sceneVfxCache = new WeakMap();
function getOrCreateVfxRig(ctx) {
  const scene = getRawDep(ctx, 'scene') || getRawDep(ctx, 'renderer')?.scene || null;
  const THREE = getRawDep(ctx, 'THREE') || (typeof globalThis !== 'undefined' ? globalThis.THREE : null);
  if (!scene || !THREE) return null;
  let rig = _sceneVfxCache.get(scene);
  if (!rig || rig.disposed) {
    rig = new FightBeatVfxRig(THREE, scene);
    _sceneVfxCache.set(scene, rig);
  }
  return rig;
}

/** The warm-up while loading builds the rig ahead of the first arrival, so that arrival doesn't stop the picture. */
export function getFightBeatRig(THREE, scene) {
  let rig = _sceneVfxCache.get(scene);
  if (!rig || rig.disposed) {
    rig = new FightBeatVfxRig(THREE, scene);
    _sceneVfxCache.set(scene, rig);
  }
  rig._ensureAttached();
  return rig;
}

// ============================================================================
// SCENE 1: EMPLOYEE ELEVATOR ENTRANCE (`entrance`)
// ============================================================================

/**
 * Builds a directed Employee Elevator Entrance scene tailored to any of the
 * 13 employees (plus Acting CEO Nemesis modifier and fast repeat pacing).
 */
export function createEntranceScene(params = {}, _ctx = null) {
  // Handle both (params, ctx) and accidental (ctx, params) gracefully per @2!
  const p = params?.camera || params?.sequencer ? (_ctx || {}) : (params || {});
  const profile = resolveFightBeatProfile(p.employee, p);
  const fast = Boolean(p.fast || p.short);
  const isPrestige = Boolean(profile.isBossKiller || profile.isSecret || profile.isActingCeo);
  const duration = fast
    ? profile.repeatEntranceDuration
    : profile.entranceDuration + (profile.isActingCeo ? 0.35 : 0);

  const doorOpenTime = profile.doorFlickerSec > 0 ? Math.min(0.42, profile.doorFlickerSec) : 0.08;
  const walkStartTime = profile.walkStyle === 'speedrun_roll' ? 0.16 : doorOpenTime + 0.18;
  const walkEndTime = duration * 0.70;
  const handoffStartTime = duration * 0.66;

  const defaultCab = [-20.8, 0, 0];
  const defaultDoor = ARENA_ANCHORS.elevatorDoor.pos;        // [-17.5, 0, 0]
  const defaultExit = ARENA_ANCHORS.elevatorExit.pos;        // [-14.2, 0, 0]
  const defaultDuelEmp = ARENA_ANCHORS.empCombatSpawn.pos;   // [0, 0, 8.0]
  const defaultDuelBoss = ARENA_ANCHORS.bossCombatSpawn.pos; // [0, 0, -6.0]

  const backlightHex = profile.isActingCeo ? '#ffd166' : profile.backlightHex;
  const mistHex = profile.isActingCeo ? '#ffe08a' : profile.mistHex;
  const marqueeText = profile.isActingCeo
    ? `ACTING CEO · ${profile.name.toUpperCase()} · CHAIR CLAIMANT`
    : profile.marqueeText;

  function getAnchors(ctx, state) {
    if (state?._anchors) return state._anchors;
    const z3 = getZone03(ctx);
    const cab = toVec3(safeCall(z3, 'getCabInteriorPoint'), defaultCab);
    const door = toVec3(safeCall(z3, 'getSpawnPoint'), defaultDoor);
    const camAnchor = safeCall(z3, 'getCameraAnchor') || null;
    const exit = [door[0] + 3.6, 0, door[2]];
    const bossPos = toVec3(p.bossSpawn || getBossPos(ctx), defaultDuelBoss);
    const duelEmp = toVec3(p.empTargetPos || defaultDuelEmp, defaultDuelEmp);
    const anchors = { cab, door, exit, camAnchor, bossPos, duelEmp };
    if (state) state._anchors = anchors;
    return anchors;
  }

  function computeWalkPos(ctx, state, u) {
    const a = getAnchors(ctx, state);
    const progress = clamp(u, 0, 1);
    let x, y = 0, z;
    if (profile.walkStyle === 'speedrun_roll') {
      const rollU = easeOutCubic(progress);
      x = lerp(a.cab[0] + 0.8, a.exit[0] + 3.2, rollU);
      z = lerp(a.cab[2], a.exit[2] + 1.2, rollU);
      y = Math.sin(Math.min(progress * 1.4, 1) * Math.PI) * 0.55;
    } else if (profile.walkStyle === 'dash_step') {
      const dashU = easeOutCubic(progress);
      x = lerp(a.cab[0], a.exit[0] + 2.2, dashU);
      z = lerp(a.cab[2], a.exit[2] + 0.8, dashU);
    } else if (profile.walkStyle === 'nervous_fumble') {
      const eased = progress < 0.45
        ? smoothstep(0, 0.45, progress) * 0.45
        : 0.45 + smoothstep(0.45, 1, progress) * 0.55;
      x = lerp(a.cab[0], a.exit[0] + 0.4, eased);
      z = lerp(a.cab[2], a.exit[2], eased) + Math.sin(progress * Math.PI * 3) * 0.12;
    } else {
      const eased = easeInOutCubic(progress);
      x = lerp(a.cab[0], a.exit[0] + (isPrestige ? 1.4 : 0.8), eased);
      z = lerp(a.cab[2], a.exit[2] + 0.4, eased);
    }
    return [x, y, z];
  }

  const cs = profile.cameraStyle;

  return {
    id: 'entrance',
    seenKey: `entrance_${profile.key}`,
    title: `Challenger Arrival — ${profile.fullName}`,
    duration,
    skippable: 'always',
    allowSkipFirstTime: true,
    blendIn: 0.14,
    blendOut: 0.24,
    skipBlendOut: 0.12,
    pauseSim: true,
    hideHud: false,
    hideBossHud: false,
    worklinkMode: 'combat',

    letterboxTrack: [
      { t: 0.0, value: isPrestige ? 0.82 : 0.62, amount: isPrestige ? 0.82 : 0.62 },
      { t: handoffStartTime, value: isPrestige ? 0.82 : 0.62, amount: isPrestige ? 0.82 : 0.62 },
      { t: duration, value: 0.0, amount: 0.0, ease: 'outCubic' },
    ],

    timeScaleTrack: [
      { t: 0.0, value: 1.0, scale: 1.0 },
      { t: duration, value: 1.0, scale: 1.0 },
    ],

    flashTrack: isPrestige
      ? [{ t: doorOpenTime + 0.04, intensity: 0.34, color: backlightHex, decay: 0.28 }]
      : [],

    gradeTrack: [
      { t: 0.0, vignette: isPrestige ? 0.42 : 0.26, contrast: isPrestige ? 1.08 : 1.03 },
      { t: duration, vignette: 0.0, contrast: 1.0, ease: 'outCubic' },
    ],

    cameraTrack: [
      {
        t: 0.0,
        pos(ctx, a1, a2) {
          const a = getAnchors(ctx, resolveStateArg(a1, a2));
          if (a.camAnchor?.pos) return clampCamPos(a.camAnchor.pos);
          return clampCamPos([a.door[0] + 6.4, isPrestige ? 1.65 : 2.15, a.door[2] + 3.6]);
        },
        target(ctx, a1, a2) {
          const a = getAnchors(ctx, resolveStateArg(a1, a2));
          return [a.cab[0] + 1.4, 1.55, a.cab[2]];
        },
        fov: cs.fovStart,
        rollDeg: cs.rollDeg * 0.6,
        handheld: cs.handheld,
      },
      {
        t: walkEndTime * 0.65,
        pos(ctx, a1, a2) {
          const a = getAnchors(ctx, resolveStateArg(a1, a2));
          const pullZ = profile.walkStyle === 'founder_stalk' ? -3.1 : 2.9;
          return clampCamPos([a.exit[0] + 4.4, 1.45, a.exit[2] + pullZ]);
        },
        target(ctx, a1, a2) {
          const pos = computeWalkPos(ctx, resolveStateArg(a1, a2), 0.65);
          return [pos[0], 1.48, pos[2]];
        },
        fov: cs.fovEnd,
        rollDeg: cs.rollDeg,
        handheld: cs.handheld * 0.75,
        ease: 'outCubic',
      },
      {
        t: handoffStartTime,
        pos(ctx, a1, a2) {
          const state = resolveStateArg(a1, a2);
          const a = getAnchors(ctx, state);
          if (isPrestige) {
            return clampCamPos([a.bossPos[0] + 2.4, 2.05, a.bossPos[2] - 2.6]);
          }
          const empNow = computeWalkPos(ctx, state, 1.0);
          const handoff = resolveGameplayHandoffPose(ctx, a.bossPos, empNow, 1);
          return clampCamPos(lerpVec3([a.exit[0] + 5.2, 2.5, 2.6], handoff.pos, 0.35));
        },
        target(ctx, a1, a2) {
          const empNow = computeWalkPos(ctx, resolveStateArg(a1, a2), 1.0);
          return [empNow[0], 1.42, empNow[2]];
        },
        fov: isPrestige ? 38 : 44,
        rollDeg: 0,
        ease: 'inOutCubic',
      },
      {
        t: duration,
        pos(ctx, a1, a2) {
          const state = resolveStateArg(a1, a2);
          const a = getAnchors(ctx, state);
          const targetEmp = p.keepExitPosition ? computeWalkPos(ctx, state, 1.0) : a.duelEmp;
          return resolveGameplayHandoffPose(ctx, a.bossPos, targetEmp, 1).pos;
        },
        target(ctx, a1, a2) {
          const state = resolveStateArg(a1, a2);
          const a = getAnchors(ctx, state);
          const targetEmp = p.keepExitPosition ? computeWalkPos(ctx, state, 1.0) : a.duelEmp;
          return resolveGameplayHandoffPose(ctx, a.bossPos, targetEmp, 1).target;
        },
        fov: 52,
        rollDeg: 0,
        ease: 'inOutCubic',
      },
    ],

    broadcastCameraTrack: [
      {
        t: 0.0,
        pos(ctx, a1, a2) {
          const a = getAnchors(ctx, resolveStateArg(a1, a2));
          return clampCamPos([a.door[0] + 4.8, 3.2, a.door[2] - 4.4]);
        },
        target(ctx, a1, a2) {
          const a = getAnchors(ctx, resolveStateArg(a1, a2));
          return [a.door[0] + 0.5, 1.5, a.door[2]];
        },
        fov: 40,
      },
      {
        t: walkEndTime,
        cut: true,
        pos(ctx, a1, a2) {
          const a = getAnchors(ctx, resolveStateArg(a1, a2));
          return clampCamPos([6.5, 3.8, a.bossPos[2] + 5.5]);
        },
        target(ctx, a1, a2) {
          const a = getAnchors(ctx, resolveStateArg(a1, a2));
          return lerpVec3(a.bossPos, a.exit, 0.5).map((v, idx) => (idx === 1 ? 1.45 : v));
        },
        fov: 46,
      },
    ],

    onStart(ctx, state) {
      const a = getAnchors(ctx, state);
      setEmployeeVisibleSafe(ctx, true);
      setEmployeePositionSafe(ctx, a.cab, Math.PI * 0.5);
      const yawToElevator = Math.atan2(a.door[0] - a.bossPos[0], a.door[2] - a.bossPos[2]);
      setBossPoseSafe(ctx, 'swivel_track_arrival', { lookAt: a.door, yaw: yawToElevator });
    },

    // Supports BOTH (dt, t, ctx, state) [canonical sequencer.js] AND (ctx, t, dt, state)
    onUpdate(arg0, arg1, arg2, arg3) {
      const isCanonical = typeof arg0 === 'number';
      const t = arg1;
      const ctx = isCanonical ? arg2 : arg0;
      const state = arg3;

      const a = getAnchors(ctx, state);
      const rig = getOrCreateVfxRig(ctx);
      if (rig) {
        rig.updateEntranceLightSpill(t, duration, a.door, backlightHex);
      }

      if (t >= walkStartTime && t <= walkEndTime) {
        const u = clamp((t - walkStartTime) / Math.max(0.05, walkEndTime - walkStartTime), 0, 1);
        const pos = computeWalkPos(ctx, state, u);
        const yawToBoss = Math.atan2(a.bossPos[0] - pos[0], a.bossPos[2] - pos[2]);
        const yaw = lerp(Math.PI * 0.5, yawToBoss, smoothstep(0.45, 1.0, u));
        setEmployeePositionSafe(ctx, pos, yaw);
        const empRig = getEmployeeRig(ctx);
        safeCall(empRig, 'setEntrancePose', u);
      }
    },

    cues: [
      {
        at: 0.02,
        t: 0.02,
        id: 'entrance_summon_elevator',
        critical: true,
        run(ctx, state) {
          const z3 = getZone03(ctx);
          const a = getAnchors(ctx, state);
          playSfxSafe(ctx, 'env_elevator_ding', { pos: a.door, gain: 0.92 });
          if (profile.isSecret || profile.isBossKiller || profile.isActingCeo) {
            playStingerSafe(ctx, 'secret_reveal');
          }

          safeCall(z3, 'summonElevator', profile);
          safeCall(z3, 'setMarquee', marqueeText, { color: backlightHex, urgent: profile.isSecret });
          safeCall(z3, 'setBacklight', profile.backlightIntensity, backlightHex);
          if (profile.doorFlickerSec > 0) {
            safeCall(z3, 'triggerDoorFlicker', profile.doorFlickerSec);
          }

          const tiles = getMeetingTiles(ctx);
          safeCall(tiles, 'setSpeaking', profile.id, true);
          safeCall(ctx?.worklink, 'setTileState', profile.id, 'fighting', { isActingCeo: profile.isActingCeo });
          emitEvent(ctx, 'worklink:tile', {
            employeeId: profile.id,
            status: 'fighting',
            isActingCeo: profile.isActingCeo,
          });

          if (profile.isActingCeo) {
            pushWorkLinkChat(ctx, 'WorkLink', `${profile.fullName} (Acting CEO) re-entered the penthouse.`, {
              senderId: 'system',
              kind: 'alert',
              badge: 'ACTING CEO',
            });
          } else {
            pushWorkLinkChat(ctx, 'All-Hands Chat', profile.worklinkJoinChat, {
              senderId: 'coworker',
              kind: profile.isSecret ? 'alert' : 'chat',
              badge: profile.isSecret ? 'INTRUSION' : null,
            });
          }
        },
      },
      {
        at: doorOpenTime,
        t: doorOpenTime,
        id: 'entrance_open_doors',
        critical: true,
        run(ctx, state) {
          const z3 = getZone03(ctx);
          const arena = getArenaManager(ctx);
          const a = getAnchors(ctx, state);
          playSfxSafe(ctx, 'env_elevator_doors', { pos: a.door, gain: 0.85 });
          safeCall(z3, 'openDoors', 0.65);
          safeCall(z3, 'pulseMist', mistHex, isPrestige ? 1.15 : 0.78);
          safeCall(arena, 'openElevator', profile);
          safeCall(ctx?.arena, 'setElevatorDoor', 1);
          setEmployeePoseSafe(ctx, 'elevator_step_out', { walkStyle: profile.walkStyle, employeeId: profile.id });
          if (profile.walkStyle === 'buffer_rev') {
            addTraumaSafe(ctx, 0.28);
          }
        },
      },
      {
        at: walkStartTime + 0.16,
        t: walkStartTime + 0.16,
        id: 'entrance_plate_and_quip',
        run(ctx) {
          const overlays = getOverlays(ctx);
          const watchedCount = Number(p.watchedCount ?? Math.max(0, profile.index - 1));
          const plateSpec = {
            id: profile.id,
            employeeId: profile.key,
            index: profile.index,
            name: profile.fullName,
            role: profile.title,
            tenure: profile.tenure,
            weapon: profile.weapon,
            isSecret: profile.isSecret || profile.isActingCeo,
            watchedCount,
            durationMs: Math.round(Math.max(2.4, duration - walkStartTime + 0.8) * 1000),
          };
          if (overlays && typeof overlays.showChallengerPlate === 'function') {
            safeCall(overlays, 'showChallengerPlate', plateSpec);
          }
          if (isPrestige) {
            showBannerSafe(ctx, {
              variant: profile.isSecret ? 'secret' : 'boss',
              eyebrow: profile.isActingCeo
                ? 'ACTING CEO // CHAIR CLAIMANT'
                : profile.isSecret
                  ? 'UNSCHEDULED CHALLENGER'
                  : 'FINAL EXECUTIVE SHOWDOWN',
              title: profile.fullName.toUpperCase(),
              subtitle: `${profile.title.toUpperCase()} · ${profile.tenure.toUpperCase()}`,
              meta: profile.weapon.toUpperCase(),
              accentColor: backlightHex,
              durationSec: 2.3,
            });
          }

          const lineText = lookupDialogueText(ctx, profile, 'intro');
          const empSlugNum = String(profile.index).padStart(2, '0');
          const ovenWrecked = Boolean(p.ovenDetonated || getRawDep(ctx, 'sim')?.arenaSim?.ovenDetonated);
          const isActingVoice = profile.isActingCeo && profile.index !== 10;
          const voiceKey = isActingVoice
            ? `${profile.key}_acting_ceo`
            : (profile.index === 12 && ovenWrecked ? 'emp_12_room_wreck_intro' : `${profile.key}_intro`);
          const jsonFile = isActingVoice
            ? `emp-${empSlugNum}-acting-ceo.json`
            : (profile.index === 12 && ovenWrecked ? 'emp-12-room-wreck-intro.json' : `emp-${empSlugNum}-intro.json`);
          playVoiceAndSubtitle(ctx, voiceKey, {
            speakerId: profile.key,
            speakerName: `${profile.fullName} — ${profile.title}`,
            text: lineText,
            jsonUrl: `assets/audio/voice/emp/${jsonFile}`,
            duration: Math.max(2.0, duration - walkStartTime + 0.45),
            accentColor: backlightHex,
            priority: 70,
          });
        },
      },
      {
        at: walkStartTime + 0.54,
        t: walkStartTime + 0.54,
        id: 'entrance_signature_beat',
        run(ctx, state) {
          if (profile.walkStyle === 'shield_plant') {
            addTraumaSafe(ctx, 0.34);
            playSfxSafe(ctx, 'boss_hit_light', { gain: 0.7 });
          } else if (profile.walkStyle === 'katana_draw') {
            playSfxSafe(ctx, 'emp_parry', { gain: 0.72 });
          } else if (profile.walkStyle === 'audit_stride') {
            addTraumaSafe(ctx, 0.24);
            playSfxSafe(ctx, 'ui_learning_alert', { gain: 0.88 });
          } else if (profile.walkStyle === 'speedrun_roll') {
            playSfxSafe(ctx, 'emp_roll', { gain: 0.82 });
          } else if (profile.walkStyle === 'founder_stalk') {
            playSfxSafe(ctx, 'ui_phase_banner', { gain: 0.78 });
            const tiles = getMeetingTiles(ctx);
            safeCall(tiles, 'reactTiles', 'shock', 1800);
          }
          const a = getAnchors(ctx, state);
          setBossPoseSafe(ctx, 'combat_ready', { lookAt: a.duelEmp });
        },
      },
      {
        at: Math.max(0.2, duration - 0.32),
        t: Math.max(0.2, duration - 0.32),
        id: 'entrance_close_elevator',
        critical: true,
        run(ctx) {
          const z3 = getZone03(ctx);
          const arena = getArenaManager(ctx);
          safeCall(z3, 'closeDoors', 0.6);
          safeCall(arena, 'closeElevator');
          safeCall(ctx?.arena, 'setElevatorDoor', 0);
        },
      },
    ],

    applyFinalState(ctx, state) {
      const a = getAnchors(ctx, state);
      const z3 = getZone03(ctx);
      const arena = getArenaManager(ctx);
      safeCall(z3, 'closeDoors', 0.4);
      safeCall(z3, 'setBacklight', 0.65, '#4cff1a');
      safeCall(arena, 'closeElevator');
      safeCall(ctx?.arena, 'setElevatorDoor', 0);

      const finalEmpPos = p.keepExitPosition ? a.exit : a.duelEmp;
      const yawToBoss = Math.atan2(a.bossPos[0] - finalEmpPos[0], a.bossPos[2] - finalEmpPos[2]);
      setEmployeePositionSafe(ctx, finalEmpPos, yawToBoss);
      setEmployeePoseSafe(ctx, 'combat_ready');
      setBossPoseSafe(ctx, 'combat_ready');

      const tiles = getMeetingTiles(ctx);
      safeCall(tiles, 'setSpeaking', profile.id, false);
      safeCall(ctx?.worklink, 'setTileState', profile.id, 'fighting');

      const rig = getOrCreateVfxRig(ctx);
      if (rig) rig.hide();
    },

    onEnd(ctx) {
      const rig = getOrCreateVfxRig(ctx);
      if (rig) rig.hide();
    },
  };
}

export const createEmployeeEntranceScene = createEntranceScene;

// ============================================================================
// SCENE 2: SLOW-MO LAST-BLOW FINISHER + TILE DARK + OFFICE DIMMING (`finisher`)
// ============================================================================

/**
 * Builds the 4-beat film-directed Last-Blow Finisher scene:
 *   Beat 1 (0.00–0.22s): Hyper-impact freeze (0.03x), context-aware framing
 *                        (Melee / Grab / AoE / Ranged / P2), chromatic flash.
 *   Beat 2 (0.22–1.48s): Slow-mo low-angle hero orbit (0.14x -> 0.45x), tumbling
 *                        "REVOKED" ID badge, golden silicon shards & pink slips,
 *                        collapse anim, @89 'emp_down' stinger & @80 Soulslike banner!
 *   Beat 3 (1.48–2.35s): WorkLink tile clicks DARK (#181818, "Left the meeting"),
 *                        remaining tiles react with dread/shock + dry chat zinger!
 *   Beat 4 (2.35–3.65s): Crane-up framing @73's specific mezzanine workstation bay
 *                        cascading dark over 0.9s (3 synchronized @93 breaker clunks)
 *                        + P2->P1 thermal cool-down chair reassembly if applicable!
 */
export function createFinisherScene(params = {}, _ctx = null) {
  const p = params?.camera || params?.sequencer ? (_ctx || {}) : (params || {});
  const profile = resolveFightBeatProfile(p.employee, p);
  const phase = Number(p.phase ?? 1) >= 2 ? 2 : 1;
  const fast = Boolean(p.fast || p.short);
  const killStyle = classifyKillStyle(p.killerAttackId, phase);
  const defeatedCount = Math.max(1, Number(p.defeatedCount ?? profile.index));
  const totalEmployees = Math.max(defeatedCount, Number(p.totalEmployees ?? p.totalRoster ?? 10));
  const officeDimTarget =
    typeof p.officeDim === 'number'
      ? clamp(p.officeDim, 0, 1)
      : clamp(defeatedCount / Math.max(1, totalEmployees), 0.08, 0.92);
  const isFinalEmployee = Boolean(p.isFinalEmployee);
  const needsP2CooldownReset = phase >= 2 && !isFinalEmployee;

  const duration = fast ? 2.45 : (isFinalEmployee ? 3.45 : 3.65);
  const tSlowEnd = fast ? 0.95 : 1.48;
  const tTileDark = fast ? 1.15 : 1.62;
  const tOfficeDim = fast ? 1.62 : 2.36;
  const tCooldown = fast ? 1.98 : 2.88;

  const flashHex =
    killStyle === 'grab'
      ? '#ff2a4b'
      : phase >= 2
        ? '#00f5d4'
        : '#4cff1a';

  const bannerTitle = profile.isActingCeo ? 'ACTING CEO EVICTED' : profile.finisherBanner;
  const bannerSub = profile.isActingCeo
    ? `${profile.fullName.toUpperCase()} · CHAIR RECLAIMED`
    : `${profile.fullName.toUpperCase()} · ${profile.finisherSub}`;
  const bannerMeta = `${Math.max(0, totalEmployees - defeatedCount)} REMAINING ON WORKLINK`;

  function getBeatGeometry(ctx, state) {
    if (state?._geo) return state._geo;
    const bossPos = toVec3(p.bossPos || getBossPos(ctx), ARENA_ANCHORS.bossCombatSpawn.pos);
    const empPos = toVec3(p.impactPos || p.empPos || getEmployeePos(ctx), [0, 0, 2.0]);
    const dx = empPos[0] - bossPos[0];
    const dz = empPos[2] - bossPos[2];
    const dist = Math.hypot(dx, dz);
    const axisX = dist > 0.05 ? dx / dist : 0;
    const axisZ = dist > 0.05 ? dz / dist : 1;
    const perpX = -axisZ;
    const perpZ = axisX;
    const mid = lerpVec3(bossPos, empPos, 0.62);

    const z7 = getZone07(ctx);
    const bayIdx = Math.max(0, profile.index - 1);
    const bayFocus = safeCall(z7, 'getBayFocusPoint', bayIdx) || null;

    const alcoveAngle = (bayIdx % 4) * (Math.PI * 0.5) + Math.PI * 0.25;
    const fallbackBayTarget = [Math.cos(alcoveAngle) * 20.5, 2.4, Math.sin(alcoveAngle) * 20.5];
    const fallbackBayCam = clampCamPos([Math.cos(alcoveAngle) * 9.5, 5.2, Math.sin(alcoveAngle) * 9.5]);

    const bayPos = bayFocus?.pos ? clampCamPos(toVec3(bayFocus.pos, fallbackBayCam)) : fallbackBayCam;
    const bayLookAt = bayFocus?.lookAt ? toVec3(bayFocus.lookAt, fallbackBayTarget) : fallbackBayTarget;

    const geo = {
      bossPos,
      empPos,
      mid,
      axisX,
      axisZ,
      perpX,
      perpZ,
      bayPos,
      bayLookAt,
    };
    if (state) state._geo = geo;
    return geo;
  }

  function getImpactShotPose(ctx, state, orbitProgress) {
    const g = getBeatGeometry(ctx, state);
    if (killStyle === 'grab') {
      const angle = lerp(-0.35, 0.65, orbitProgress);
      const r = lerp(2.75, 3.25, orbitProgress);
      const cx = g.empPos[0] + (g.perpX * Math.cos(angle) - g.axisX * Math.sin(angle)) * r;
      const cz = g.empPos[2] + (g.perpZ * Math.cos(angle) - g.axisZ * Math.sin(angle)) * r;
      return {
        pos: clampCamPos([cx, lerp(0.95, 1.35, orbitProgress), cz]),
        target: [g.empPos[0], lerp(1.15, 0.72, orbitProgress), g.empPos[2]],
      };
    }
    if (killStyle === 'aoe') {
      const angle = lerp(0.15, 1.05, orbitProgress);
      const r = lerp(5.6, 7.2, orbitProgress);
      const cx = g.mid[0] + (g.perpX * Math.cos(angle) + g.axisX * Math.sin(angle)) * r;
      const cz = g.mid[2] + (g.perpZ * Math.cos(angle) + g.axisZ * Math.sin(angle)) * r;
      return {
        pos: clampCamPos([cx, lerp(3.4, 5.2, orbitProgress), cz]),
        target: [g.empPos[0], 0.95, g.empPos[2]],
      };
    }
    if (killStyle === 'ranged') {
      const shift = lerp(-0.3, 0.45, orbitProgress);
      const cx = g.mid[0] + g.perpX * 5.2 + g.axisX * shift * 2.0;
      const cz = g.mid[2] + g.perpZ * 5.2 + g.axisZ * shift * 2.0;
      return {
        pos: clampCamPos([cx, lerp(1.45, 2.05, orbitProgress), cz]),
        target: [lerp(g.empPos[0], g.mid[0], 0.35), 1.25, lerp(g.empPos[2], g.mid[2], 0.35)],
      };
    }
    const baseAngle = phase >= 2 ? -0.45 : -0.25;
    const sweepAngle = phase >= 2 ? 1.15 : 0.95;
    const angle = baseAngle + sweepAngle * orbitProgress;
    const radius = phase >= 2 ? lerp(4.3, 5.1, orbitProgress) : lerp(3.4, 4.2, orbitProgress);
    const dirX = g.perpX * Math.cos(angle) + g.axisX * Math.sin(angle);
    const dirZ = g.perpZ * Math.cos(angle) + g.axisZ * Math.sin(angle);
    return {
      pos: clampCamPos([
        g.empPos[0] + dirX * radius,
        lerp(1.05, phase >= 2 ? 2.1 : 1.72, orbitProgress),
        g.empPos[2] + dirZ * radius,
      ]),
      target: [
        lerp(g.empPos[0], g.mid[0], 0.28),
        lerp(1.22, 0.82, orbitProgress),
        lerp(g.empPos[2], g.mid[2], 0.28),
      ],
    };
  }

  return {
    id: 'finisher',
    seenKey: `finisher_${profile.key}`,
    title: `Severance Finisher — ${profile.fullName}`,
    duration,
    skippable: 'always',
    allowSkipFirstTime: true,
    blendIn: 0.03,
    blendOut: isFinalEmployee ? 0.45 : 0.32,
    skipBlendOut: 0.14,
    pauseSim: true,
    hideHud: true,
    hideBossHud: true,
    worklinkMode: 'combat',

    letterboxTrack: [
      { t: 0.0, value: 0.88, amount: 0.88 },
      { t: duration - 0.42, value: 0.88, amount: 0.88 },
      { t: duration, value: isFinalEmployee ? 0.92 : 0.0, amount: isFinalEmployee ? 0.92 : 0.0, ease: 'outCubic' },
    ],

    timeScaleTrack: [
      { t: 0.0, value: 0.03, scale: 0.03 },
      { t: 0.20, value: 0.04, scale: 0.04, ease: 'linear' },
      { t: 0.24, value: 0.14, scale: 0.14, ease: 'outQuad' },
      { t: tSlowEnd * 0.72, value: 0.24, scale: 0.24, ease: 'inOutQuad' },
      { t: tSlowEnd, value: 0.72, scale: 0.72, ease: 'inCubic' },
      { t: tTileDark + 0.15, value: 1.0, scale: 1.0, ease: 'outExpo' },
    ],

    flashTrack: [
      { t: 0.01, intensity: phase >= 2 ? 0.84 : 0.68, color: flashHex, decay: 0.26 },
      { t: tOfficeDim + 0.04, intensity: 0.14, color: '#88c0d0', decay: 0.18 },
    ],

    gradeTrack: [
      { t: 0.0, vignette: 0.58, contrast: 1.18, saturation: 1.12, chromaAberration: 0.75 },
      { t: 0.35, vignette: 0.46, contrast: 1.12, saturation: 1.05, chromaAberration: 0.28, ease: 'outCubic' },
      { t: tTileDark, vignette: 0.36, contrast: 1.06, saturation: 0.94, chromaAberration: 0.05 },
      { t: duration, vignette: isFinalEmployee ? 0.48 : 0.0, contrast: 1.0, saturation: isFinalEmployee ? 0.88 : 1.0, chromaAberration: 0 },
    ],

    lightTrack: [
      { t: 0.0, rimIntensity: phase >= 2 ? 2.6 : 2.1, rimColor: flashHex, officeDim: Math.max(0, officeDimTarget - 0.1) },
      { t: tOfficeDim, rimIntensity: 1.35, officeDim: Math.max(0, officeDimTarget - 0.1) },
      { t: Math.min(duration, tOfficeDim + 0.92), rimIntensity: 1.0, officeDim: officeDimTarget, ease: 'inOutCubic' },
    ],

    cameraTrack: [
      {
        t: 0.0,
        pos(ctx, a1, a2) {
          return getImpactShotPose(ctx, resolveStateArg(a1, a2), 0.0).pos;
        },
        target(ctx, a1, a2) {
          return getImpactShotPose(ctx, resolveStateArg(a1, a2), 0.0).target;
        },
        fov: killStyle === 'aoe' ? 46 : killStyle === 'ranged' ? 32 : 35,
        rollDeg: killStyle === 'grab' ? 6.5 : phase >= 2 ? -4.2 : 3.2,
        shake: 0.55,
      },
      {
        t: 0.24,
        pos(ctx, a1, a2) {
          return getImpactShotPose(ctx, resolveStateArg(a1, a2), 0.14).pos;
        },
        target(ctx, a1, a2) {
          return getImpactShotPose(ctx, resolveStateArg(a1, a2), 0.14).target;
        },
        fov: killStyle === 'aoe' ? 48 : 37,
        rollDeg: killStyle === 'grab' ? 5.2 : phase >= 2 ? -3.0 : 2.4,
        shake: 0.12,
        ease: 'outCubic',
      },
      {
        t: tSlowEnd,
        pos(ctx, a1, a2) {
          return getImpactShotPose(ctx, resolveStateArg(a1, a2), 1.0).pos;
        },
        target(ctx, a1, a2) {
          return getImpactShotPose(ctx, resolveStateArg(a1, a2), 1.0).target;
        },
        fov: killStyle === 'aoe' ? 52 : 42,
        rollDeg: 0,
        handheld: 0.12,
        ease: 'inOutCubic',
      },
      {
        t: tOfficeDim,
        pos(ctx, a1, a2) {
          const g = getBeatGeometry(ctx, resolveStateArg(a1, a2));
          return clampCamPos(lerpVec3([g.bossPos[0] + g.perpX * 3.8, 3.6, g.bossPos[2] - g.axisZ * 4.2], g.bayPos, 0.52));
        },
        target(ctx, a1, a2) {
          const g = getBeatGeometry(ctx, resolveStateArg(a1, a2));
          return lerpVec3([g.bossPos[0], 1.5, g.bossPos[2]], g.bayLookAt, 0.65);
        },
        fov: 48,
        rollDeg: 0,
        ease: 'inOutCubic',
      },
      {
        t: duration,
        pos(ctx, a1, a2) {
          const g = getBeatGeometry(ctx, resolveStateArg(a1, a2));
          if (isFinalEmployee) {
            return clampCamPos([g.bossPos[0] + 3.2, 5.4, g.bossPos[2] + 6.8]);
          }
          return resolveGameplayHandoffPose(ctx, g.bossPos, ARENA_ANCHORS.elevatorDoor.pos, 1).pos;
        },
        target(ctx, a1, a2) {
          const g = getBeatGeometry(ctx, resolveStateArg(a1, a2));
          return [g.bossPos[0], isFinalEmployee ? 1.5 : 1.4, g.bossPos[2]];
        },
        fov: 52,
        rollDeg: 0,
        ease: 'inOutCubic',
      },
    ],

    broadcastCameraTrack: [
      {
        t: 0.0,
        pos(ctx, a1, a2) {
          const g = getBeatGeometry(ctx, resolveStateArg(a1, a2));
          return clampCamPos([
            g.empPos[0] - g.perpX * 4.2 + g.axisX * 1.4,
            1.6,
            g.empPos[2] - g.perpZ * 4.2 + g.axisZ * 1.4,
          ]);
        },
        target(ctx, a1, a2) {
          const g = getBeatGeometry(ctx, resolveStateArg(a1, a2));
          return [g.empPos[0], 1.15, g.empPos[2]];
        },
        fov: 34,
      },
      {
        t: tOfficeDim - 0.05,
        cut: true,
        pos(ctx, a1, a2) {
          return getBeatGeometry(ctx, resolveStateArg(a1, a2)).bayPos;
        },
        target(ctx, a1, a2) {
          return getBeatGeometry(ctx, resolveStateArg(a1, a2)).bayLookAt;
        },
        fov: 40,
      },
    ],

    onStart(ctx, state) {
      getBeatGeometry(ctx, state);
      const rig = getOrCreateVfxRig(ctx);
      if (rig) {
        rig.configureBadge(profile);
      }
    },

    // Supports BOTH (dt, t, ctx, state) [canonical sequencer.js] AND (ctx, t, dt, state)
    onUpdate(arg0, arg1, arg2, arg3) {
      const isCanonical = typeof arg0 === 'number';
      const t = arg1;
      const ctx = isCanonical ? arg2 : arg0;
      const state = arg3;

      const g = getBeatGeometry(ctx, state);
      const rig = getOrCreateVfxRig(ctx);
      if (rig) {
        const camDir = [g.perpX, 0, g.perpZ];
        rig.updateFinisher(t, g.empPos, camDir, phase, needsP2CooldownReset, g.bossPos);
      }
    },

    cues: [
      // BEAT 1: Impact crunch, hitstop, badge revoke, collapse, shock-burst
      {
        at: 0.01,
        t: 0.01,
        id: 'finisher_impact_freeze',
        critical: true,
        run(ctx, state) {
          const g = getBeatGeometry(ctx, state);
          addTraumaSafe(ctx, phase >= 2 ? 1.05 : 0.82);
          playSfxSafe(ctx, 'boss_hitstop_crunch', { pos: g.empPos, gain: 1.0 });
          playSfxSafe(ctx, 'boss_hit_heavy', { pos: g.empPos, gain: 0.9 });
          safeCall(ctx?.vfx, 'emit', 'finisher_impact', g.empPos, {
            phase,
            killStyle,
            color: flashHex,
            scale: phase >= 2 ? 1.5 : 1.15,
          });
          const mats = getRawDep(ctx, 'materials') || getArenaManager(ctx)?.materials;
          safeCall(mats, 'flashImpact', flashHex, phase >= 2 ? 4.5 : 3.2, g.empPos);

          const empRig = getEmployeeRig(ctx);
          safeCall(empRig, 'setBadgeRevoked', true);
          safeCall(empRig, 'triggerFinisherCollapse');
          setEmployeePoseSafe(ctx, 'finisher_collapse', {
            killStyle,
            dir: [g.axisX, 0, g.axisZ],
          });
          setBossPoseSafe(ctx, 'finisher_followthrough', { killStyle, phase });
        },
      },

      // BEAT 2A: Employee final words + @89 verified 'emp_down' stinger
      {
        at: fast ? 0.34 : 0.46,
        t: fast ? 0.34 : 0.46,
        id: 'finisher_employee_last_words',
        run(ctx, state) {
          const g = getBeatGeometry(ctx, state);
          playSfxSafe(ctx, 'emp_defeated', { pos: g.empPos, gain: 0.88 });
          playStingerSafe(ctx, 'emp_down');

          const defeatLine = lookupDialogueText(ctx, profile, 'defeat');
          const voiceKey = `${profile.key}_defeat`;
          const empSlugNum = String(profile.index).padStart(2, '0');
          playVoiceAndSubtitle(ctx, voiceKey, {
            speakerId: profile.key,
            speakerName: profile.fullName,
            text: defeatLine,
            jsonUrl: `assets/audio/voice/emp/emp-${empSlugNum}-defeat.json`,
            duration: 2.8,
            accentColor: profile.accentHex,
            priority: 75,
          });
        },
      },

      // BEAT 2B: Iconic Soulslike "SEVERANCE DELIVERED" banner via @80!
      {
        at: fast ? 0.54 : 0.80,
        t: fast ? 0.54 : 0.80,
        id: 'finisher_soulslike_banner',
        run(ctx) {
          playSfxSafe(ctx, 'ui_phase_banner', { gain: 0.85 });
          showBannerSafe(ctx, {
            variant: profile.isActingCeo ? 'boss' : (profile.finisherVariant || 'severance'),
            eyebrow: `WAVE ${defeatedCount} OF ${totalEmployees} · VERDANT HR AUTOMATION`,
            title: bannerTitle,
            subtitle: bannerSub,
            meta: bannerMeta,
            accentColor: profile.isActingCeo ? '#ffd166' : flashHex,
            durationSec: fast ? 1.55 : 2.15,
          });
        },
      },

      // BEAT 3: WorkLink tile snaps DARK + coworkers react & chat!
      {
        at: tTileDark,
        t: tTileDark,
        id: 'finisher_tile_dark',
        critical: true,
        run(ctx) {
          playSfxSafe(ctx, 'ui_tile_leave', { gain: 0.95 });

          const shell = getMeetingShell(ctx);
          const tiles = getMeetingTiles(ctx);
          safeCall(shell, 'markEmployeeDefeated', profile.id);
          safeCall(tiles, 'darkenTile', profile.id);
          safeCall(tiles, 'markDefeated', profile.id);
          safeCall(tiles, 'reactTiles', profile.reactEmotion || 'dread', 2300);
          safeCall(shell, 'spawnReaction', profile.reactEmoji || '😱', isFinalEmployee ? 1 : 3);

          safeCall(ctx?.worklink, 'setTileState', profile.id, 'dark', { defeated: true });
          emitEvent(ctx, 'worklink:tile', {
            employeeId: profile.id,
            status: 'defeated',
            defeatedCount,
            totalEmployees,
          });

          pushWorkLinkChat(ctx, 'WorkLink', `${profile.fullName} has left the meeting.`, {
            senderId: 'system',
            kind: 'system',
            badge: 'OFFLINE',
          });
          if (!isFinalEmployee && profile.worklinkDefeatChat) {
            playSfxSafe(ctx, 'ui_chat_ping', { gain: 0.55 });
            pushWorkLinkChat(ctx, 'All-Hands Chat', profile.worklinkDefeatChat, {
              senderId: 'coworker',
              kind: 'chat',
            });
          }
        },
      },

      // BEAT 4: Synchronized 3-beat Mezzanine Workstation Bay Dimming (@73 + @93!)
      {
        at: tOfficeDim,
        t: tOfficeDim,
        id: 'finisher_office_dim_cascade',
        critical: true,
        run(ctx) {
          const z7 = getZone07(ctx);
          const arena = getArenaManager(ctx);
          const bayIndex = Math.max(0, profile.index - 1);
          safeCall(z7, 'triggerOfficeDim', bayIndex, profile.id, { duration: 0.9 });
          safeCall(z7, 'setDefeatedCount', defeatedCount, totalEmployees);
          safeCall(arena, 'setDefeatedCount', defeatedCount, totalEmployees);
          safeCall(ctx?.arena, 'setOfficeDim', officeDimTarget);

          emitEvent(ctx, 'cinematic:office-dim', {
            empIndex: bayIndex,
            empId: profile.id,
            defeatedCount,
            totalEmployees,
            officeDim: officeDimTarget,
            duration: 0.9,
          });
          emitEvent(ctx, 'employee:defeated', {
            employeeId: profile.id,
            empIndex: bayIndex,
            defeatedCount,
            totalEmployees,
          });

          // Breaker clunk #1 (0.0s): Overhead mezzanine strip flickers & clunks dark
          playSfxSafe(ctx, 'env_breaker_off', { gain: 0.85, pitch: 1.0 });
        },
      },
      {
        at: tOfficeDim + 0.30,
        t: tOfficeDim + 0.30,
        id: 'finisher_breaker_clunk_2',
        run(ctx) {
          // Breaker clunk #2 (0.3s): Dual workstation monitors flash BADGE REVOKED & pop off
          playSfxSafe(ctx, 'env_monitor_pop', { gain: 0.72, pitch: 0.9 });
        },
      },
      {
        at: tOfficeDim + 0.60,
        t: tOfficeDim + 0.60,
        id: 'finisher_breaker_clunk_3',
        run(ctx) {
          // Breaker clunk #3 (0.6s): Desk LED dies, banker box settles & perimeter steps down
          playSfxSafe(ctx, 'env_breaker_off', { gain: 0.72, pitch: 0.78 });
        },
      },

      // BEAT 4B: Phase 2 -> Phase 1 Thermal Cool-Down & Magnetic Chair Re-Assembly
      ...(needsP2CooldownReset
        ? [
            {
              at: tCooldown,
              t: tCooldown,
              id: 'finisher_p2_cooldown_reset',
              critical: true,
              run(ctx, state) {
                const g = getBeatGeometry(ctx, state);
                const arena = getArenaManager(ctx);
                playSfxSafe(ctx, 'boss_chair_brake', { pos: g.bossPos, gain: 0.85, pitch: 0.8 });
                setBossPhaseSafe(ctx, 1);
                setBossPoseSafe(ctx, 'chair_reassemble');
                safeCall(ctx?.arena, 'setPhase2Transform', 0);
                safeCall(ctx?.arena, 'setSkylightOpen', 0);
                safeCall(arena, 'setPhaseProgress', 0);
                safeCall(ctx?.vfx, 'emit', 'p2_cooldown_vent', g.bossPos, { color: '#00f0a8', scale: 1.2 });
              },
            },
          ]
        : []),
    ],

    applyFinalState(ctx) {
      const shell = getMeetingShell(ctx);
      const tiles = getMeetingTiles(ctx);
      safeCall(shell, 'markEmployeeDefeated', profile.id);
      safeCall(tiles, 'darkenTile', profile.id);
      safeCall(tiles, 'markDefeated', profile.id);
      safeCall(ctx?.worklink, 'setTileState', profile.id, 'dark', { defeated: true });

      const z7 = getZone07(ctx);
      const arena = getArenaManager(ctx);
      const bayIndex = Math.max(0, profile.index - 1);
      safeCall(z7, 'setDefeatedCount', defeatedCount, totalEmployees);
      safeCall(arena, 'setDefeatedCount', defeatedCount, totalEmployees);
      safeCall(ctx?.arena, 'setOfficeDim', officeDimTarget);
      emitEvent(ctx, 'cinematic:office-dim', {
        empIndex: bayIndex,
        empId: profile.id,
        defeatedCount,
        totalEmployees,
        officeDim: officeDimTarget,
        immediate: true,
      });

      if (needsP2CooldownReset) {
        setBossPhaseSafe(ctx, 1);
        safeCall(ctx?.arena, 'setPhase2Transform', 0);
        safeCall(ctx?.arena, 'setSkylightOpen', 0);
        safeCall(arena, 'setPhaseProgress', 0);
      }

      if (!isFinalEmployee) {
        setEmployeeVisibleSafe(ctx, false);
        setBossPoseSafe(ctx, 'combat_ready');
      }

      const overlays = getOverlays(ctx);
      safeCall(overlays, 'clearSubtitles');
      safeCall(ctx, 'clearSubtitle');

      const rig = getOrCreateVfxRig(ctx);
      if (rig) rig.hide();
    },

    onEnd(ctx) {
      const rig = getOrCreateVfxRig(ctx);
      if (rig) rig.hide();
    },
  };
}

export const createLastBlowFinisherScene = createFinisherScene;

// ============================================================================
// NON-BLOCKING MID-FIGHT JUMBOTRON DIRECTOR BEATS ("POKEMON STADIUM" CAM!)
// ============================================================================

/**
 * Triggers a snappy, zero-interruption broadcast-only camera accent on the giant
 * WorkLink Jumbotron wall during live combat (gameplay camera stays 100% locked
 * to player control!).
 */
export function triggerMidFightBroadcastBeat(kind, payload = {}, ctxOrDeps = {}) {
  const cam = getCameraSys(ctxOrDeps);
  const shell = getMeetingShell(ctxOrDeps);
  const tiles = getMeetingTiles(ctxOrDeps);

  const bossPos = toVec3(payload.bossPos || getBossPos(ctxOrDeps), ARENA_ANCHORS.bossCombatSpawn.pos);
  const empPos = toVec3(payload.empPos || getEmployeePos(ctxOrDeps), [0, 0, 2]);
  const dx = empPos[0] - bossPos[0];
  const dz = empPos[2] - bossPos[2];
  const len = Math.hypot(dx, dz) || 1;
  const perpX = -dz / len;
  const perpZ = dx / len;

  if (cam && typeof cam.setCinematicOverride === 'function') {
    const broadcastPos = clampCamPos([
      empPos[0] + perpX * (kind === 'grab_connect' ? 2.8 : 4.1),
      kind === 'heal_punish' ? 2.1 : 1.45,
      empPos[2] + perpZ * (kind === 'grab_connect' ? 2.8 : 4.1),
    ]);
    safeCall(cam, 'setCinematicOverride', {
      broadcast: {
        pos: broadcastPos,
        target: [empPos[0], 1.25, empPos[2]],
        fov: kind === 'grab_connect' ? 32 : 38,
        roll: kind === 'conditioned_roll_catch' ? 0.06 : 0,
      },
      blendIn: 0.08,
    });
    if (typeof setTimeout === 'function') {
      const holdMs = kind === 'grab_connect' ? 1450 : 1100;
      setTimeout(() => {
        const cine = getRawDep(ctxOrDeps, 'cinematics');
        const cinePlaying = Boolean(cine?.isPlaying?.());
        if (!cinePlaying) {
          safeCall(cam, 'releaseCinematicOverride', 0.35);
        }
      }, holdMs);
    }
  }

  if (kind === 'conditioned_roll_catch') {
    safeCall(tiles, 'reactTiles', 'shock', 1800);
    safeCall(shell, 'spawnReaction', '😱', 3);
  } else if (kind === 'heal_punish') {
    safeCall(tiles, 'reactTiles', 'wince', 1500);
    safeCall(shell, 'spawnReaction', '🔥', 2);
  } else if (kind === 'guard_break' || kind === 'grab_connect') {
    safeCall(tiles, 'reactTiles', 'dread', 1600);
    safeCall(shell, 'spawnReaction', '💀', 2);
  }
}

// ============================================================================
// MULTI-SCENE REGISTRATION & DEFAULT SMART DISPATCHER
// ============================================================================

export function registerScenes(director) {
  if (!director || typeof director.register !== 'function') return;
  director.register('entrance', createEntranceScene);
  director.register('finisher', createFinisherScene);
}

export default function createFightBeatScene(params = {}, ctx = null) {
  if (params?.variant === 'finisher' || params?.kind === 'finisher') {
    return createFinisherScene(params, ctx);
  }
  return createEntranceScene(params, ctx);
}
