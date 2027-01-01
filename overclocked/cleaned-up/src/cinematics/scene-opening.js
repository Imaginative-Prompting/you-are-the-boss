/**
 * src/cinematics/scene-opening.js
 * THE OPENING DIRECTED SCENE (Word-Synced Full Opening + 2.6s Fast Rematch)
 *
 * Millisecond-Synced to Real Generated Voice Assets (assets/audio/voice/boss/*.json):
 *   - Run 1 (`boss_open_01.json` = 7.22s, `boss_open_02.json` = 4.45s):
 *       0.25s       Jett starts speaking: "Good morning, Verdant Silicon..."
 *       2.75s-4.15s "To reach a ten trillion valuation" -> $VRDT hockey-stick rockets to $10T!
 *       4.35s-5.35s "effective immediately" -> tight push-in + rimless glasses emerald glint!
 *       5.79s       EXACT word "laying off" -> desk click pulse, HEADCOUNT crashes 10 -> 1!
 *       6.35s       "entire company" -> WorkLink SHOCK WAVE + emoji/chat explosion!
 *       7.55s       Voice 1 cleanly finishes -> Raised Hands -> Employees STAND UP & WALK OUT
 *                   of their webcams as camera cranes back into the Prism Penthouse!
 *       7.65s-10.4s Jett drifts his chrome rolly chair around the East desk flank (zero clip!)
 *                   throwing golden-emerald caster sparks in a weighted 360° executive spin!
 *       8.80s       Voice 2 (`boss_open_02`): "Please leave your badges at the elevator."
 *       10.85s      EXACTLY in the 0.20s breath pause (8.80 + 2.05s) -> ELEVATOR DING!
 *                   Storm lightning cracks, West Glass Elevator doors hiss open w/ fog-gate mist!
 *       11.02s      "Oh, looks like someone brought theirs up." -> Challenger strides onto marble
 *                   -> Iconic low-angle Showdown Poster Frame!
 *       11.85s-13.8s Continuous cubic-Bezier crane sweep behind Jett's shoulders converging
 *                   mathematically (0.000m error) onto camera.computeGameplayPose(...)!
 *   - Run 2 / Run 5 / Run 10+ dynamically tighten timeline to exact `boss_run_02/05/10.json`!
 *   - Zero voice collisions, zero desk clipping, 100% skip-safe, 100% disposable VFX!
 *
 * Native ES Module (.js) — Owned by Session 83 (@cinematics).
 */

import {
  SCENE_IDS,
  EASE,
  clamp,
  lerp,
  smoothstep,
  lerpAngle,
  lerpVec3,
  catmullRom3,
} from './sequencer.js';
import { createOpeningVFX } from './opening-vfx.js';
import * as DIALOGUE_FALLBACK from '../data/dialogue.js';

// ---------------------------------------------------------------------------
// Exact Voice Timing Profiles (Verified against assets/audio/voice/boss/*.json)
// ---------------------------------------------------------------------------

function resolveOpeningTimingProfile(runNumber) {
  if (runNumber >= 10) {
    return {
      voiceId: 'boss_run_10',
      voiceDuration: 4.55,
      fallbackText: 'Ten all-hands in a row. At this point I am paying overtime.',
      voiceStart: 0.25,
      chartRiseStart: 1.0,
      chartRiseEnd: 2.8,
      layoffPunch: 3.15,
      shockWave: 3.65,
      handsWave: 4.45,
      pullbackStart: 4.75,
      driftStart: 4.95,
      walkout: 5.25,
      voice2Start: 5.95, // 5.95 + 2.05 = 8.00s DING!
      elevatorDing: 8.0,
      driftEnd: 7.85,
      posterShotStart: 9.05,
      sweepStart: 9.85,
      duration: 11.75,
    };
  }
  if (runNumber === 5) {
    return {
      voiceId: 'boss_run_05',
      voiceDuration: 5.01,
      fallbackText: 'Five runs and they still show up to the all-hands. Incredible culture.',
      voiceStart: 0.25,
      chartRiseStart: 1.2,
      chartRiseEnd: 3.1,
      layoffPunch: 3.45,
      shockWave: 4.0,
      handsWave: 4.8,
      pullbackStart: 5.1,
      driftStart: 5.3,
      walkout: 5.6,
      voice2Start: 6.3, // 6.30 + 2.05 = 8.35s DING!
      elevatorDing: 8.35,
      driftEnd: 8.2,
      posterShotStart: 9.4,
      sweepStart: 10.2,
      duration: 12.1,
    };
  }
  if (runNumber === 2) {
    return {
      voiceId: 'boss_run_02',
      voiceDuration: 3.9,
      fallbackText: 'Wait—are you wearing my spare jacket? Get out of my chair.',
      voiceStart: 0.25,
      chartRiseStart: 0.9,
      chartRiseEnd: 2.35,
      layoffPunch: 2.65,
      shockWave: 3.15,
      handsWave: 3.85,
      pullbackStart: 4.15,
      driftStart: 4.35,
      walkout: 4.65,
      voice2Start: 5.35, // 5.35 + 2.05 = 7.40s DING!
      elevatorDing: 7.4,
      driftEnd: 7.25,
      posterShotStart: 8.45,
      sweepStart: 9.25,
      duration: 11.15,
    };
  }

  // Run 1 Canonical Director's Cut — synced to exact ms of boss_open_01.json (7.22s) + boss_open_02.json (4.45s)!
  return {
    voiceId: 'boss_open_01',
    voiceDuration: 7.22,
    fallbackText:
      'Good morning, Verdant Silicon. To reach a $10T valuation, effective immediately, I am laying off the entire company.',
    voiceStart: 0.25,
    chartRiseStart: 2.65, // "ten trillion valuation" (0.25 + 2.54)
    chartRiseEnd: 4.15,
    layoffPunch: 5.79, // EXACT ms of "laying off" (0.25 + 5.54)
    shockWave: 6.35, // EXACT ms of "entire company" (0.25 + 6.14)
    handsWave: 7.25, // right as Voice 1 finishes
    pullbackStart: 7.45,
    driftStart: 7.65,
    walkout: 8.05,
    voice2Start: 8.8, // 8.80 + 2.05s breath pause -> 10.85s DING!
    elevatorDing: 10.85, // EXACT pause before "Oh, looks like someone brought theirs up."!
    driftEnd: 10.6,
    posterShotStart: 11.85,
    sweepStart: 12.25,
    duration: 14.0,
  };
}

// ---------------------------------------------------------------------------
// Safe Helpers (Dual-Signature Normalization + Null-Safe Cross-Dept Bridges)
// ---------------------------------------------------------------------------

function normalizeArgs(a, b) {
  const looksLikeCtx = (obj) =>
    Boolean(
      obj &&
        typeof obj === 'object' &&
        (obj.camera || obj.scene || obj.THREE || obj.arena || obj.worklink || obj.bus)
    );
  if (looksLikeCtx(a) && !looksLikeCtx(b)) {
    return { params: b || {}, ctx: a || {} };
  }
  return { params: a || {}, ctx: b || {} };
}

function getVec3(src, fallback) {
  if (!src) return fallback.slice();
  if (Array.isArray(src)) return [src[0] ?? fallback[0], src[1] ?? fallback[1], src[2] ?? fallback[2]];
  if (src.pos) return getVec3(src.pos, fallback);
  return [src.x ?? fallback[0], src.y ?? fallback[1], src.z ?? fallback[2]];
}

function resolveAnchors(ctx) {
  const raw = ctx?.arena?.getAnchors?.() || {};
  const zone03 =
    ctx?.arena?.getZone?.('zone-03-elevator-atrium') ||
    ctx?.arena?.getZone?.('zone_03_elevator_atrium');
  const zone01 =
    ctx?.arena?.getZone?.('zone-01-exec-desk') ||
    ctx?.arena?.getZone?.('zone_01_exec_desk');

  const deskChair = getVec3(
    raw.cinematicDeskChair || zone01?.anchors?.cinematicDeskChair,
    [0, 0, -20.1]
  );
  const deskCenter = getVec3(raw.execDeskCenter, [0, 0, -19.0]);
  const bossSpawn = getVec3(raw.bossCombatSpawn, [0, 0, -6.0]);
  const empSpawn = getVec3(raw.empCombatSpawn, [0, 0, 8.0]);
  const elevCab = getVec3(
    zone03?.getCabInteriorPoint?.() || zone03?.hooks?.getCabInteriorPoint?.() || raw.elevatorInside,
    [-20.8, 0, 0]
  );
  const elevDoor = getVec3(raw.elevatorDoor, [-18.9, 0, 0]);
  const elevPad = getVec3(
    zone03?.getSpawnPoint?.() || zone03?.hooks?.getSpawnPoint?.() || raw.elevatorExit,
    [-16.8, 0, 0]
  );

  const elevCamRaw = zone03?.getCameraAnchor?.() || zone03?.hooks?.getCameraAnchor?.();
  const elevCamPos = getVec3(elevCamRaw?.pos || elevCamRaw, [-11.5, 2.35, 3.6]);
  const elevCamTarget = getVec3(elevCamRaw?.target || elevCamRaw?.lookAt, [-19.4, 2.2, 0]);

  return {
    deskChair,
    deskCenter,
    bossSpawn,
    empSpawn,
    elevCab,
    elevDoor,
    elevPad,
    elevCamPos,
    elevCamTarget,
  };
}

function resolveGameplayHandoffPose(ctx, bossPos, empPos) {
  try {
    const computed = ctx?.camera?.computeGameplayPose?.(bossPos, empPos, 1);
    if (computed && computed.pos && computed.target) {
      return {
        pos: getVec3(computed.pos, [0.65, 3.25, -13.4]),
        target: getVec3(computed.target, [0, 1.514, -1.24]),
        fov: computed.fov ?? 54,
        roll: computed.roll ?? 0,
        shake: 0,
      };
    }
  } catch {
    // mathematical fallback below matches @14 camera.js P1 pose 1:1
  }

  const dx = bossPos[0] - empPos[0];
  const dz = bossPos[2] - empPos[2];
  const len = Math.hypot(dx, dz) || 1;
  const bx = dx / len;
  const bz = dz / len;
  const rx = -bz;
  const rz = bx;

  return {
    pos: [
      bossPos[0] + bx * 7.4 + rx * 0.65,
      bossPos[1] + 3.25,
      bossPos[2] + bz * 7.4 + rz * 0.65,
    ],
    target: [
      lerp(bossPos[0], empPos[0], 0.34),
      lerp(bossPos[1] + 1.65, empPos[1] + 1.25, 0.34),
      lerp(bossPos[2], empPos[2], 0.34),
    ],
    fov: 54,
    roll: 0,
    shake: 0,
  };
}

function resolveBossAnimator(ctx) {
  return ctx?.bossAnim || ctx?.boss?.animator || ctx?.boss?.anim || null;
}

function resolveChairModel(ctx) {
  return ctx?.boss?.chair || ctx?.chairModel || ctx?.bossAnim?.chairRig?.model || null;
}

function resolveTiles(ctx) {
  return ctx?.meetingTiles || ctx?.worklink?.tiles || null;
}

function resolveChat(ctx) {
  return ctx?.meetingChat || ctx?.worklink?.chat || null;
}

function setBossTransform(ctx, x, y, z, yaw, animHint = null, extra = null) {
  try {
    // CRITICAL LIVE SYNC: Update sim.boss & bossController state so src/main.js's
    // bossAnim.update(dt, sim.boss) reads our exact choreographed pose every frame!
    const simBoss = ctx?.sim?.boss || ctx?.boss?.sim || ctx?.boss?.state || null;
    if (simBoss) {
      simBoss.x = x;
      simBoss.y = y;
      simBoss.z = z;
      simBoss.yaw = yaw;
      if (extra?.vx !== undefined) simBoss.vx = extra.vx;
      if (extra?.vz !== undefined) simBoss.vz = extra.vz;
    }
    const ctrl = ctx?.boss?.controller || ctx?.sim?.bossController || null;
    if (ctrl) {
      if (ctrl.pos) {
        ctrl.pos.x = x;
        ctrl.pos.y = y;
        ctrl.pos.z = z;
      }
      if (typeof ctrl.x === 'number') ctrl.x = x;
      if (typeof ctrl.y === 'number') ctrl.y = y;
      if (typeof ctrl.z === 'number') ctrl.z = z;
      if (typeof ctrl.yaw === 'number') ctrl.yaw = yaw;
      if (ctrl.state && typeof ctrl.state === 'object') {
        ctrl.state.x = x;
        ctrl.state.y = y;
        ctrl.state.z = z;
        ctrl.state.yaw = yaw;
      }
    }

    if (ctx?.boss?.setPose) {
      ctx.boss.setPose(x, y, z, yaw);
    } else if (ctx?.boss?.setTransform) {
      ctx.boss.setTransform({ x, y, z, yaw });
    } else {
      const grp = ctx?.boss?.group || ctx?.boss?.root || ctx?.boss?.mesh || ctx?.bossAnim?.rootGroup;
      if (grp?.position) grp.position.set(x, y, z);
      if (grp?.rotation) grp.rotation.y = yaw;
    }
    if (animHint && ctx?.boss?.setAnimState) {
      ctx.boss.setAnimState(animHint);
    }

    const anim = resolveBossAnimator(ctx);
    if (anim) {
      if (extra?.cinematicMode !== undefined && typeof anim.setCinematicOverride === 'function') {
        anim.setCinematicOverride(
          extra.cinematicMode,
          extra.cinematicProgress ?? 0,
          extra.cinematicParams ?? null
        );
      }
      if (extra?.lipSync !== undefined && typeof anim.setLipSync === 'function') {
        anim.setLipSync(extra.lipSync);
      }
      if (extra?.expression !== undefined && typeof anim.setExpression === 'function') {
        anim.setExpression(extra.expression);
      }
    }

    const chair = resolveChairModel(ctx);
    if (chair && typeof chair.setTilt === 'function' && extra?.chairTilt) {
      chair.setTilt(extra.chairTilt[0] || 0, extra.chairTilt[1] || 0);
    }
  } catch {
    // non-fatal
  }
}

function setEmployeeTransform(ctx, x, y, z, yaw, animHint = null, visible = true, extra = null) {
  try {
    const emp = ctx?.employee;
    const empState = emp?.state || emp?.sim || ctx?.sim?.employee || null;
    const rig = emp?.rig || ctx?.employeeRig || (typeof emp?.setEntrancePose === 'function' ? emp : null);
    const grp = emp?.group || emp?.root || rig?.group || null;

    // CRITICAL LIVE SYNC: Update sim.employee so src/main.js's empRig.update(sim.employee, dt)
    // animates Devon striding out of the West Glass Elevator instead of snapping to (0,0,8)!
    if (empState) {
      empState.x = x;
      empState.y = y;
      empState.z = z;
      empState.yaw = yaw;
      if (extra?.vx !== undefined) empState.vx = extra.vx;
      if (extra?.vz !== undefined) empState.vz = extra.vz;
      if (animHint) {
        empState.state =
          animHint === 'sprint' ? 'SPRINT' : animHint === 'walk_determined' ? 'STRAFE' : 'IDLE';
      }
    }

    if (emp?.setVisible) emp.setVisible(visible);
    else if (grp) grp.visible = visible;

    if (emp?.setPose) {
      emp.setPose(x, y, z, yaw);
    } else if (emp?.setTransform) {
      emp.setTransform({ x, y, z, yaw });
    } else if (grp) {
      if (grp.position) grp.position.set(x, y, z);
      if (grp.rotation) grp.rotation.y = yaw;
    }
    if (animHint && emp?.setAnimState) {
      emp.setAnimState(animHint);
    }
    if (rig && visible) {
      if (extra?.entranceProgress !== undefined && typeof rig.setEntrancePose === 'function') {
        rig.setEntrancePose(extra.entranceProgress);
      } else if (!ctx?.sim && typeof rig.update === 'function' && extra?.dt) {
        // Only tick rig directly when running standalone without src/main.js loop
        rig.update(
          {
            x,
            y,
            z,
            yaw,
            vx: extra.vx || 0,
            vz: extra.vz || 0,
            state: animHint === 'sprint' ? 'SPRINT' : animHint === 'walk_determined' ? 'STRAFE' : 'IDLE',
          },
          extra.dt
        );
      }
    }
  } catch {
    // non-fatal
  }
}

function triggerVoiceBeat(ctx, lineId, fallbackText, opts = {}) {
  const dlg = ctx?.dialogue || DIALOGUE_FALLBACK;
  const line = dlg?.VOICE_LINES?.[lineId] || dlg?.getLine?.(lineId) || null;
  const text = line?.text || fallbackText;
  const speakerId = opts.speakerId || line?.speaker || 'jett';
  const speakerObj = dlg?.getSpeaker?.(speakerId) || null;
  const speakerName = opts.speakerName || line?.speakerName || speakerObj?.name || 'Jett Mercer';
  const speakerRole = opts.speakerRole || speakerObj?.title || 'Founder & CEO';
  const speakerColor = opts.speakerColor || speakerObj?.accentColor || '#76B900';

  let handledByAudio = false;
  try {
    if (ctx?.audio?.playVoice) {
      ctx.audio.playVoice(lineId, {
        mode: opts.eq || 'normal',
        priority: 100,
        text,
        speakerId,
        speakerName,
        speakerRole,
        speakerColor,
      });
      handledByAudio = true;
    }
  } catch {
    // fallback below
  }

  try {
    ctx?.bus?.emit?.('dialogue:line', {
      speakerId,
      lineId,
      text,
      voiceKey: lineId,
      priority: 100,
    });
  } catch {
    // ignore
  }

  if (!handledByAudio) {
    try {
      ctx?.overlays?.showSubtitle?.({
        speakerId,
        speakerName,
        speakerRole,
        speakerColor,
        text,
        duration: opts.duration || 4.0,
      });
    } catch {
      // ignore
    }
  }
}

function triggerSFX(ctx, id, opts = {}) {
  try {
    ctx?.audio?.playSFX?.(id, opts);
  } catch {
    // ignore
  }
  try {
    ctx?.bus?.emit?.('audio:sfx', { id, ...opts });
  } catch {
    // ignore
  }
}

function pushWorkLinkChat(ctx, speakerId, text, kind = 'chat') {
  const dlg = ctx?.dialogue || DIALOGUE_FALLBACK;
  const sp = dlg?.getSpeaker?.(speakerId);
  const msg = {
    senderId: speakerId,
    speakerId,
    senderName: sp?.name || (speakerId === 'system' ? 'WorkLink' : speakerId),
    speakerName: sp?.name || (speakerId === 'system' ? 'WorkLink' : speakerId),
    role: sp?.title || '',
    text,
    kind,
  };
  let pushedDirect = false;
  try {
    const chat = resolveChat(ctx);
    if (kind === 'system' && chat?.postSystemEvent) {
      chat.postSystemEvent(text);
      pushedDirect = true;
    } else if (chat?.pushMessage) {
      chat.pushMessage(msg);
      pushedDirect = true;
    } else if (chat?.postMessage) {
      chat.postMessage(msg);
      pushedDirect = true;
    }
  } catch {
    // ignore
  }
  if (!pushedDirect) {
    try {
      ctx?.bus?.emit?.('worklink:chat', msg);
    } catch {
      // ignore
    }
  }
  // Mirror live revolt chat onto the 3D North Curved WorkLink Jumbotron LED wall!
  try {
    const z01 =
      ctx?.arena?.getZone?.('zone-01-exec-desk') || ctx?.arena?.getZone?.('zone_01_exec_desk');
    z01?.hooks?.pushChatLine?.(msg.senderName, msg.text, false);
  } catch {
    // ignore
  }
}

function triggerOpeningWave(ctx, beat) {
  try {
    ctx?.worklink?.triggerOpeningWave?.(beat);
  } catch {
    // ignore
  }
  try {
    ctx?.worklink?.tiles?.triggerOpeningWave?.(beat);
    ctx?.meetingTiles?.triggerOpeningWave?.(beat);
  } catch {
    // ignore
  }
  try {
    ctx?.bus?.emit?.('worklink:openingWave', { beat });
  } catch {
    // ignore
  }
}

function resolveFirstEmployeeMeta(params, ctx) {
  const dlg = ctx?.dialogue || DIALOGUE_FALLBACK;
  const fromParam = params?.firstEmployee || params?.employee || params?.roster?.[0];
  const fromCtx = ctx?.employee?.state || ctx?.sim?.employee || ctx?.employee;
  const id = fromParam?.id || fromCtx?.id || 'emp_01';
  const sp = dlg?.getSpeaker?.(id);
  return {
    id,
    name: fromParam?.name || fromCtx?.name || sp?.name || 'Devon Park',
    role: fromParam?.title || fromParam?.role || fromCtx?.role || sp?.title || 'Summer Intern',
    tenure: fromParam?.tenure || fromCtx?.tenure || sp?.tenure || '2 wks',
    badge: sp?.badge || '#88412',
    isUsurper: Boolean(params?.usurperId && params.usurperId === id),
  };
}

/**
 * Sample Jett's smooth, ZERO-CLIPPING executive chair arc around the East flank of the
 * triangular obsidian desk (desk spans X=-3.5..+3.5, Z=-17.6..-19.3) out to bossCombatSpawn!
 */
function sampleBossOpeningMotion(t, anchors, timing) {
  const dc = anchors.deskChair;
  const bs = anchors.bossSpawn;

  // Phase A: Seated at North Executive Desk delivering layoff announcement
  if (t <= timing.driftStart) {
    const keynoteSway =
      Math.sin(t * 1.45) * 0.075 +
      smoothstep(timing.layoffPunch - 0.35, timing.layoffPunch + 0.35, t) * 0.11 -
      smoothstep(timing.pullbackStart - 0.4, timing.driftStart, t) * 0.14;
    const zPush = smoothstep(timing.driftStart - 0.55, timing.driftStart, t) * -0.44;
    return {
      pos: [dc[0], 0, dc[2] + zPush],
      yaw: keynoteSway,
      spinning: false,
      anim: Math.abs(t - timing.layoffPunch) < 0.4 ? 'keynote_click' : 'keynote_speak',
    };
  }

  // Phase B: Smooth East-flank chair drift around desk -> weighted 360° executive spin -> Boss Spawn!
  if (t < timing.driftEnd) {
    const rawU = clamp((t - timing.driftStart) / Math.max(0.1, timing.driftEnd - timing.driftStart), 0, 1);
    const u = EASE.inOutCubic(rawU);

    // Waypoints keep Jett >= 1.35m clear of the triangular desk edge (X = +3.5, Z = -17.6..-19.3)
    const pts = [
      [dc[0], 0, dc[2] - 0.44],
      [dc[0] + 2.45, 0, dc[2] - 0.55],
      [4.9, 0, -18.3],
      [4.75, 0, -13.8],
      [2.15, 0, -9.4],
      [bs[0], 0, bs[2]],
    ];

    const segCount = pts.length - 1;
    const scaled = u * segCount;
    const idx = Math.min(segCount - 1, Math.floor(scaled));
    const localU = scaled - idx;
    const p0 = pts[Math.max(0, idx - 1)];
    const p1 = pts[idx];
    const p2 = pts[idx + 1];
    const p3 = pts[Math.min(segCount, idx + 2)];
    const pos = catmullRom3(p0, p1, p2, p3, localU);

    // Weighted 360° executive power-spin finishing angled smugly toward the West Elevator!
    const spinU = smoothstep(0.2, 0.88, rawU);
    const targetWestYaw = -0.92;
    const yaw = spinU * (Math.PI * 2 + targetWestYaw);

    return {
      pos,
      yaw,
      spinning: rawU > 0.16 && rawU < 0.86,
      anim: 'chair_drift_spin',
    };
  }

  // Phase C: Settled on throne at bossCombatSpawn, pivoting calmly from Elevator -> Challenger
  const pivotU = smoothstep(timing.driftEnd, timing.duration - 0.75, t);
  const yaw = lerpAngle(-0.92, 0.0, pivotU);
  return {
    pos: [bs[0], 0, bs[2]],
    yaw,
    spinning: false,
    anim: t > timing.duration - 1.1 ? 'combat_ready' : 'chair_idle_smug',
  };
}

/**
 * Sample Challenger #1's dramatic West Elevator emergence & bold stride to combat start!
 * Timed so Devon crosses the foreground hero mark right on posterShotStart!
 */
function sampleEmployeeOpeningMotion(t, anchors, timing) {
  const cab = anchors.elevCab;
  const pad = anchors.elevPad;
  const end = anchors.empSpawn;
  const appearT = timing.elevatorDing - 0.08;
  const exitPadT = timing.elevatorDing + 0.52;
  const posterMarkT = timing.sweepStart;
  const reachMarkT = timing.duration - 0.45;
  const posterPos = [-4.2, 0, 3.8];

  if (t < appearT) {
    return { visible: false, pos: cab.slice(), yaw: Math.PI * 0.5, anim: 'idle' };
  }

  // Step dramatically out of glowing glass elevator doors onto marble pad
  if (t < exitPadT) {
    const u = EASE.outCubic(clamp((t - appearT) / Math.max(0.1, exitPadT - appearT), 0, 1));
    return {
      visible: true,
      pos: lerpVec3(cab, pad, u),
      yaw: Math.PI * 0.5,
      anim: 'walk_determined',
    };
  }

  // Energetic soulslike dash/sprint from elevator pad into the Foreground Showdown Poster mark!
  if (t < posterMarkT) {
    const u = EASE.inOutCubic(clamp((t - exitPadT) / Math.max(0.1, posterMarkT - exitPadT), 0, 1));
    const pos = lerpVec3(pad, posterPos, u);
    const dx = anchors.bossSpawn[0] - pos[0];
    const dz = anchors.bossSpawn[2] - pos[2];
    return {
      visible: true,
      pos,
      yaw: Math.atan2(dx, dz),
      anim: 'sprint',
    };
  }

  // Final aggressive circle into exact duel combat spawn (0, 0, +8.0) facing Boss!
  const u = EASE.outCubic(clamp((t - posterMarkT) / Math.max(0.1, reachMarkT - posterMarkT), 0, 1));
  const finalPos = lerpVec3(posterPos, end, u);
  const dx = anchors.bossSpawn[0] - finalPos[0];
  const dz = anchors.bossSpawn[2] - finalPos[2];
  return {
    visible: true,
    pos: finalPos,
    yaw: u > 0.9 ? Math.PI : Math.atan2(dx, dz),
    anim: u > 0.9 ? 'combat_ready' : 'sprint',
  };
}

// ---------------------------------------------------------------------------
// FULL OPENING DIRECTED SCENE (Word-Synced to Real Voice Assets!)
// ---------------------------------------------------------------------------

export function createOpeningScene(arg1, arg2) {
  const { params, ctx: initialCtx } = normalizeArgs(arg1, arg2);
  const runNumber = Math.max(1, Number(params.runNumber || initialCtx?.progression?.runCount || 1));
  const firstEmp = resolveFirstEmployeeMeta(params, initialCtx);
  const T = resolveOpeningTimingProfile(runNumber);

  return {
    id: SCENE_IDS.OPENING,
    seenKey: SCENE_IDS.OPENING,
    duration: T.duration,
    holdAtEnd: false,
    blendIn: 0.0,
    blendOut: 0.35,
    allowSkipFirstTime: params.allowSkipFirstTime !== false, // the engine lets the opening be skipped at once, so the hint says so from the start
    skipHoldSec: 0.4,
    hideBossHud: true,

    // -----------------------------------------------------------------------
    // MAIN CINEMATIC CAMERA TRACK (4 Film Shots -> 0.000m Gameplay Handoff!)
    // -----------------------------------------------------------------------
    mainCamera: [
      // SHOT 1 (0.0s - pullbackStart): Commanding Executive Keynote Hero Angle at North Exec Desk!
      // Clears front desk props cleanly while framing seated Jett (P1MaxY=1.58m),
      // the symmetrical 12-Jacket Glass Vault behind him, AND the full $VRDT/Headcount holo slate!
      {
        start: 0.0,
        end: T.pullbackStart,
        spline: 'catmull',
        handheld: 0.007,
        keyframes: [
          {
            t: 0.0,
            pos: (_c, s) => {
              const a = s.custom.anchors;
              return [a.deskChair[0] + 0.42, 1.54, a.deskChair[2] + 3.65];
            },
            target: (_c, s) => {
              const a = s.custom.anchors;
              return [a.deskChair[0] + 0.32, 1.42, a.deskChair[2]];
            },
            fov: 40,
            roll: 0.0,
            shake: 0,
          },
          {
            // Tight dramatic push-in during "effective immediately..." for the anime glasses glint!
            t: T.layoffPunch - 0.6,
            pos: (_c, s) => {
              const a = s.custom.anchors;
              return [a.deskChair[0] - 0.1, 1.48, a.deskChair[2] + 2.88];
            },
            target: (_c, s) => {
              const a = s.custom.anchors;
              return [a.deskChair[0] + 0.1, 1.42, a.deskChair[2]];
            },
            fov: 35,
            roll: -0.008,
            shake: 0,
          },
          {
            // Punch cleanly on EXACT word "laying off" so Jett, full HEADCOUNT->1 slate & flanking pink slips pop!
            t: T.layoffPunch + 0.12,
            pos: (_c, s) => {
              const a = s.custom.anchors;
              return [a.deskChair[0] + 0.55, 1.58, a.deskChair[2] + 3.78];
            },
            target: (_c, s) => {
              const a = s.custom.anchors;
              return [a.deskChair[0] + 0.36, 1.44, a.deskChair[2]];
            },
            fov: 42,
            roll: 0.01,
            shake: 0.06,
          },
          {
            t: T.pullbackStart,
            pos: (_c, s) => {
              const a = s.custom.anchors;
              return [a.deskChair[0] + 1.35, 1.98, a.deskChair[2] + 5.25];
            },
            target: (_c, s) => {
              const a = s.custom.anchors;
              return [a.deskChair[0] + 0.4, 1.5, a.deskChair[2] - 0.3];
            },
            fov: 45,
            roll: 0.0,
            shake: 0,
          },
        ],
      },

      // SHOT 2 (pullbackStart - elevatorDing): Grand Crane Pull-Back into Penthouse + Chair Drift Reveal!
      // Rule-of-thirds framing showing BOTH the Giant Curved WorkLink Jumbotron AND Jett drifting around East flank!
      {
        start: T.pullbackStart,
        end: T.elevatorDing - 0.05,
        spline: 'catmull',
        handheld: 0.012,
        keyframes: [
          {
            t: T.pullbackStart,
            pos: (_c, s) => {
              const a = s.custom.anchors;
              return [a.deskChair[0] + 1.35, 1.98, a.deskChair[2] + 5.25];
            },
            target: (_c, s) => {
              const a = s.custom.anchors;
              return [a.deskChair[0] + 0.4, 1.5, a.deskChair[2] - 0.3];
            },
            fov: 45,
            roll: 0.0,
            shake: 0,
          },
          {
            t: lerp(T.pullbackStart, T.elevatorDing, 0.46),
            pos: [7.8, 3.9, -10.8],
            target: [2.3, 2.35, -18.0],
            fov: 52,
            roll: 0.014,
            shake: 0.02,
          },
          {
            t: T.elevatorDing - 0.05,
            pos: [5.2, 2.5, -5.8],
            target: [1.0, 1.35, -8.2],
            fov: 50,
            roll: -0.01,
            shake: 0.025,
          },
        ],
      },

      // SHOT 3 (elevatorDing - sweepStart): West Elevator DING! -> Challenger Arrival -> Over-Shoulder Poster Frame!
      {
        start: T.elevatorDing - 0.05,
        end: T.sweepStart,
        spline: 'catmull',
        handheld: 0.014,
        keyframes: [
          {
            t: T.elevatorDing - 0.05,
            pos: [-12.1, 2.02, 3.25],
            target: [-18.9, 1.65, 0.0],
            fov: 42,
            roll: -0.01,
            shake: 0.14,
          },
          {
            t: lerp(T.elevatorDing, T.sweepStart, 0.48),
            pos: [-11.4, 1.72, 4.1],
            target: [-14.2, 1.35, 0.8],
            fov: 46,
            roll: 0.0,
            shake: 0.02,
          },
          {
            // ICONIC SHOWDOWN POSTER FRAME:
            // Framed tightly over Devon's shoulder (-4.2, 0, 3.8) looking UP at Jett (0, 0, -6) + Jumbotron behind!
            t: T.sweepStart,
            pos: [-5.75, 1.48, 6.25],
            target: (_c, s) => {
              const b = s.custom.anchors.bossSpawn;
              return [b[0] - 0.85, 1.45, b[2] + 1.2];
            },
            fov: 44,
            roll: 0.016,
            shake: 0,
          },
        ],
      },

      // SHOT 4 (sweepStart - duration): Continuous Cubic-Bezier Sweep Behind Jett -> EXACT Gameplay Cam!
      {
        start: T.sweepStart,
        end: T.duration,
        eval(c, s, localT, _u, globalT) {
          const span = Math.max(0.1, T.duration - T.sweepStart);
          const rawU = clamp(localT / span, 0, 1);
          const u = EASE.inOutCubic(rawU);
          const anchors = s.custom.anchors;
          const handoff = resolveGameplayHandoffPose(c, anchors.bossSpawn, anchors.empSpawn);

          const pStart = [-5.75, 1.48, 6.25];
          const pMid1 = [4.9, 2.15, 1.8];
          const pMid2 = [4.2, 3.15, -8.8];
          const pEnd = handoff.pos;

          const inv = 1 - u;
          const b0 = inv * inv * inv;
          const b1 = 3 * inv * inv * u;
          const b2 = 3 * inv * u * u;
          const b3 = u * u * u;

          const pos = [
            b0 * pStart[0] + b1 * pMid1[0] + b2 * pMid2[0] + b3 * pEnd[0],
            b0 * pStart[1] + b1 * pMid1[1] + b2 * pMid2[1] + b3 * pEnd[1],
            b0 * pStart[2] + b1 * pMid1[2] + b2 * pMid2[2] + b3 * pEnd[2],
          ];

          const tStart = [anchors.bossSpawn[0] - 0.85, 1.45, anchors.bossSpawn[2] + 1.2];
          const tMid = [0, 1.5, -0.5];
          const tEnd = handoff.target;
          const tU = EASE.inOutQuad(rawU);
          const target =
            tU < 0.5
              ? lerpVec3(tStart, tMid, tU * 2)
              : lerpVec3(tMid, tEnd, (tU - 0.5) * 2);

          const settleStart = T.duration - 0.55;
          const settleShake =
            globalT > settleStart && globalT < settleStart + 0.3
              ? 0.035 * (1 - (globalT - settleStart) / 0.3)
              : 0;

          return {
            pos,
            target,
            fov: lerp(44, handoff.fov, u),
            roll: lerp(0.016, handoff.roll, EASE.outCubic(rawU)),
            shake: settleShake,
          };
        },
      },
    ],

    // -----------------------------------------------------------------------
    // WORKLINK JUMBOTRON BROADCAST CAMERA (Secondary Live Feed!)
    // -----------------------------------------------------------------------
    broadcastCamera: [
      {
        start: 0.0,
        end: T.pullbackStart,
        spline: 'linear',
        keyframes: [
          {
            t: 0.0,
            pos: (_c, s) => [s.custom.anchors.deskChair[0], 1.56, s.custom.anchors.deskChair[2] + 3.2],
            target: (_c, s) => [s.custom.anchors.deskChair[0], 1.48, s.custom.anchors.deskChair[2]],
            fov: 36,
          },
          {
            t: T.pullbackStart,
            pos: (_c, s) => [s.custom.anchors.deskChair[0] + 0.15, 1.58, s.custom.anchors.deskChair[2] + 3.1],
            target: (_c, s) => [s.custom.anchors.deskChair[0], 1.48, s.custom.anchors.deskChair[2]],
            fov: 38,
          },
        ],
      },
      {
        start: T.pullbackStart,
        end: T.duration,
        spline: 'catmull',
        keyframes: [
          { t: T.pullbackStart, pos: [-8.5, 6.2, -10.5], target: [0, 1.3, -10.0], fov: 48 },
          { t: T.elevatorDing + 0.5, pos: [-9.2, 5.2, 7.8], target: [-6.5, 1.4, -1.5], fov: 46 },
          { t: T.duration, pos: [10.5, 5.8, 2.5], target: [0, 1.4, 1.0], fov: 48 },
        ],
      },
    ],

    letterbox: [
      { t: 0.0, amount: 0.78 },
      { t: T.sweepStart + 0.25, amount: 0.78 },
      { t: T.duration - 0.22, amount: 0.0, ease: 'outCubic' },
    ],

    timeScale: [
      { t: 0.0, scale: 1.0 },
      { t: T.posterShotStart - 0.15, scale: 1.0 },
      { t: T.posterShotStart, scale: 0.74 },
      { t: T.sweepStart + 0.15, scale: 1.0 },
    ],

    grade: [
      { t: 0.0, fadeBlack: 0.22, vignette: 0.44, flashColor: '#4CFF1A', flashAlpha: 0.0, emeraldGlitch: 0.0 },
      { t: 0.4, fadeBlack: 0.0, vignette: 0.36, flashColor: '#4CFF1A', flashAlpha: 0.0, emeraldGlitch: 0.0 },
      { t: T.layoffPunch - 0.03, fadeBlack: 0.0, vignette: 0.36, flashColor: '#4CFF1A', flashAlpha: 0.0, emeraldGlitch: 0.0 },
      { t: T.layoffPunch + 0.05, fadeBlack: 0.0, vignette: 0.44, flashColor: '#4CFF1A', flashAlpha: 0.18, emeraldGlitch: 0.2 },
      { t: T.layoffPunch + 0.42, fadeBlack: 0.0, vignette: 0.38, flashColor: '#4CFF1A', flashAlpha: 0.0, emeraldGlitch: 0.0 },
      { t: T.elevatorDing - 0.05, fadeBlack: 0.0, vignette: 0.38, flashColor: '#C8FFE0', flashAlpha: 0.0, emeraldGlitch: 0.0 },
      { t: T.elevatorDing + 0.05, fadeBlack: 0.0, vignette: 0.45, flashColor: '#C8FFE0', flashAlpha: 0.26, emeraldGlitch: 0.08 },
      { t: T.elevatorDing + 0.48, fadeBlack: 0.0, vignette: 0.34, flashColor: '#C8FFE0', flashAlpha: 0.0, emeraldGlitch: 0.0 },
      { t: T.sweepStart + 0.4, fadeBlack: 0.0, vignette: 0.22, flashColor: '#4CFF1A', flashAlpha: 0.0, emeraldGlitch: 0.0 },
      { t: T.duration - 0.18, fadeBlack: 0.0, vignette: 0.0, flashColor: '#4CFF1A', flashAlpha: 0.0, emeraldGlitch: 0.0 },
    ],

    // -----------------------------------------------------------------------
    // MILLISECOND-SYNCED CUES (Critical cues ALWAYS fire on skip!)
    // -----------------------------------------------------------------------
    cues: [
      {
        at: 0.0,
        id: 'open_music_and_worklink',
        critical: true,
        run(c) {
          c.audio?.setMusicState?.('opening_layoff');
          triggerSFX(c, 'ui_call_join');
          c.worklink?.setMeetingTitle?.(
            c.dialogue?.OPENING_SCRIPT?.meetingTitle || 'Q4 Mandatory All-Hands — Verdant Silicon'
          );
          c.worklink?.setPresenter?.('Jett Mercer', 'Organizer · CEO');
          c.worklink?.setParticipantCount?.(10, 10);
          c.worklink?.setMode?.('opening');
          resolveTiles(c)?.setLayout?.('top'); // one row in the strip; 'grid' made two rows on top of each other
          c.worklink?.setTranscriptionBanner?.(true); // its own text; the chat line already says that both have started
          resolveChat(c)?.triggerOpeningRevolt?.('call_start');
          c.arena?.getZone?.('zone-04-boardroom-stage')?.hooks?.setTeleprompterMode?.('layoff');
        },
      },
      {
        at: 0.25,
        id: 'voice_layoff_announcement',
        critical: false,
        run(c) {
          triggerOpeningWave(c, 'calm');
          resolveTiles(c)?.setSpeaking?.('jett', true);
          triggerVoiceBeat(c, T.voiceId, T.fallbackText, { duration: T.voiceDuration });
          const dlg = c.dialogue || DIALOGUE_FALLBACK;
          const runLine = dlg?.RUN_ESCALATION_LINES?.[Math.min(10, runNumber)]?.chatOpener;
          if (runLine) pushWorkLinkChat(c, runLine.speaker, runLine.text);
        },
      },
      {
        at: T.layoffPunch,
        id: 'desk_layoff_click_pulse',
        critical: false,
        run(c, s) {
          s.custom.vfx?.triggerDeskPulse?.();
          c.materials?.flashImpact?.(0x4cff1a, 2.2, s.custom.anchors.deskCenter);
          c.addTrauma?.(0.18);
          triggerSFX(c, 'ui_click');
          resolveChat(c)?.triggerOpeningRevolt?.('layoff_drop');
          const z01 =
            c.arena?.getZone?.('zone-01-exec-desk') || c.arena?.getZone?.('zone_01_exec_desk');
          z01?.hooks?.setStockTickerPulse?.(138, '$VRDT +138% — HEADCOUNT OPTIMIZED TO 1');
        },
      },
      {
        at: T.shockWave,
        id: 'worklink_shock_wave',
        critical: false,
        run(c) {
          triggerOpeningWave(c, 'shock');
          triggerSFX(c, 'ui_chat_ping');
          c.worklink?.spawnReaction?.('😱', 6);
          resolveChat(c)?.burstReactions?.(['😮', '😡', '✋']);
          pushWorkLinkChat(c, 'emp_01', 'Wait—my internship started last Tuesday?!');
          pushWorkLinkChat(c, 'emp_04', 'You fired on-call. The keynote cluster dies in 12 minutes.');
        },
      },
      {
        at: T.handsWave,
        id: 'worklink_hands_wave',
        critical: false,
        run(c) {
          triggerOpeningWave(c, 'hands');
          triggerSFX(c, 'ui_hand_raise');
          const tiles = resolveTiles(c);
          tiles?.setHandRaised?.('emp_01', true, 1);
          tiles?.setHandRaised?.('emp_02', true, 2);
          tiles?.setHandRaised?.('emp_03', true, 3);
          c.worklink?.spawnReaction?.('✋', 5);
          resolveChat(c)?.triggerOpeningRevolt?.('revolt_burst');
          pushWorkLinkChat(c, 'emp_05', '✋ Raised hand — did we align with stakeholders on this?');
          pushWorkLinkChat(c, 'emp_10', 'Keep the call open, Jett. We are taking the elevator.');
        },
      },
      {
        at: T.driftStart,
        id: 'chair_drift_launch_sfx',
        critical: false,
        run(c, s) {
          triggerSFX(c, 'boss_chair_spin', { pos: s.custom.anchors.deskChair });
          s.custom.vfx?.setSkylightIntensity?.(0.95);
          const z03 =
            c.arena?.getZone?.('zone-03-elevator-atrium') ||
            c.arena?.getZone?.('zone_03_elevator_atrium');
          z03?.summonElevator?.(firstEmp);
          z03?.setMarquee?.('EXPRESS · 46 → 49 → PH');
        },
      },
      {
        at: T.walkout,
        id: 'worklink_walkout_and_rail_collapse',
        critical: true,
        run(c) {
          triggerOpeningWave(c, 'walkout');
          triggerSFX(c, 'ui_tile_leave');
          const tiles = resolveTiles(c);
          tiles?.setReaction?.(firstEmp.id, 'stand_up');
          c.worklink?.setTranscriptionBanner?.(false);
          c.worklink?.setMode?.('combat');
          tiles?.setLayout?.('rail');
        },
      },
      {
        at: T.voice2Start,
        id: 'voice_elevator_quip',
        critical: false,
        run(c) {
          triggerVoiceBeat(
            c,
            'boss_open_02',
            'Please leave your badges at the elevator. Oh—looks like someone brought theirs up.',
            { duration: 4.45 }
          );
        },
      },
      {
        at: T.elevatorDing,
        id: 'elevator_ding_and_doors_open',
        critical: false,
        run(c, s) {
          triggerSFX(c, 'env_elevator_ding', { pos: s.custom.anchors.elevDoor });
          triggerSFX(c, 'env_elevator_doors', { pos: s.custom.anchors.elevDoor });
          c.addTrauma?.(0.28);
          c.arena?.triggerLightning?.(0.95);
          c.arena?.openElevator?.(firstEmp);
          const z03 =
            c.arena?.getZone?.('zone-03-elevator-atrium') ||
            c.arena?.getZone?.('zone_03_elevator_atrium');
          z03?.openElevator?.(firstEmp, 0.65);
          z03?.pulseMist?.(1.0);
          z03?.setBacklight?.(1.0);
          z03?.setMarquee?.(`PH · ${firstEmp.name.toUpperCase()}`);
          c.materials?.flashImpact?.(0xc8ffe0, 2.5, s.custom.anchors.elevDoor);
          s.custom.vfx?.triggerElevatorGate?.(0.92);
          resolveChat(c)?.triggerOpeningRevolt?.('elevator');
        },
      },
      {
        at: T.elevatorDing + 0.65,
        id: 'elevator_arrival_chat_notice',
        critical: false,
        run(c) {
          const arrivalMsg = firstEmp.isUsurper
            ? `${firstEmp.name} (ACTING CEO) breached the Penthouse elevator.`
            : `${firstEmp.name} (${firstEmp.role}) is at the Penthouse doors.`;
          pushWorkLinkChat(c, 'system', arrivalMsg, 'system');
          resolveTiles(c)?.setReaction?.(firstEmp.id, 'empty_desk');
          c.bus?.emit?.('worklink:tile', { employeeId: firstEmp.id, status: 'fighting' });
        },
      },
      {
        at: T.sweepStart + 0.1,
        id: 'elevator_close_and_tiles_settle',
        critical: true,
        run(c, s) {
          triggerOpeningWave(c, 'settle');
          s.custom.vfx?.triggerElevatorGate?.(0.0);
          s.custom.vfx?.setSkylightIntensity?.(0.0);
          c.arena?.closeElevator?.();
          const z03 =
            c.arena?.getZone?.('zone-03-elevator-atrium') ||
            c.arena?.getZone?.('zone_03_elevator_atrium');
          z03?.closeElevator?.();
          z03?.setBacklight?.(0.35);
        },
      },
      {
        at: T.duration - 0.9,
        id: 'combat_music_and_challenger_plate',
        critical: true,
        run(c) {
          c.audio?.setMusicState?.('p1_base');
          c.worklink?.tiles?.setSpeaking?.('jett', false);
          c.overlays?.showChallengerPlate?.({
            id: firstEmp.id,
            name: firstEmp.name,
            title: firstEmp.role,
            tenure: firstEmp.tenure,
            badge: firstEmp.badge,
            isUsurper: firstEmp.isUsurper,
          });
        },
      },
      {
        at: T.duration - 0.55,
        id: 'chair_settle_clunk',
        critical: false,
        run(c, s) {
          triggerSFX(c, 'boss_chair_brake', { pos: s.custom.anchors.bossSpawn });
          c.addTrauma?.(0.12);
        },
      },
    ],

    // -----------------------------------------------------------------------
    // LIFECYCLE HOOKS
    // -----------------------------------------------------------------------
    onStart(c, state) {
      const anchors = resolveAnchors(c);
      state.custom.anchors = anchors;
      state.custom.lastBossPos = anchors.deskChair.slice();
      state.custom.sparkAccum = 0;

      const vfx = createOpeningVFX(c.THREE, c.scene, {
        runNumber,
        isUsurper: firstEmp.isUsurper,
        usurperName: firstEmp.name,
        deskCenter: anchors.deskCenter,
        bossSpawn: anchors.bossSpawn,
        elevatorDoor: anchors.elevDoor,
      });
      state.custom.vfx = vfx;
      state.disposables.push(() => vfx.dispose());

      setBossTransform(c, anchors.deskChair[0], 0, anchors.deskChair[2], 0, 'keynote_speak', {
        cinematicMode: 'opening_speech',
        cinematicProgress: 0,
        cinematicParams: { autoSwivel: false, speechEnergy: 0.2 },
      });
      setEmployeeTransform(c, anchors.elevCab[0], 0, anchors.elevCab[2], Math.PI * 0.5, 'idle', false);
    },

    onUpdate(dt, t, c, state) {
      const anchors = state.custom.anchors;
      const vfx = state.custom.vfx;

      // 1. Boss executive chair choreography + @23 BossAnimator keynote gestures & glasses glint
      const bossMotion = sampleBossOpeningMotion(t, anchors, T);
      let finalYaw = bossMotion.yaw;

      // Subtle input anticipation during final 1.2s sweep into combat
      if (t > T.duration - 1.2 && c.input) {
        const moveX = c.input.moveX || c.input.axes?.moveX || 0;
        if (Math.abs(moveX) > 0.15) {
          finalYaw += clamp(moveX, -1, 1) * 0.14 * smoothstep(T.duration - 1.2, T.duration - 0.1, t);
        }
      }

      const isKeynote = t < T.driftStart;
      const speech1Active = t >= T.voiceStart && t <= T.voiceStart + T.voiceDuration;
      const speech2Active = t >= T.voice2Start && t <= T.voice2Start + 4.45;
      const speechEnergy = speech1Active || speech2Active ? 0.45 + 0.45 * Math.abs(Math.sin(t * 11.4)) : 0.05;

      // Map keynote progress so @23's iconic glassesGlint (0.52..0.62) hits RIGHT before layoffPunch!
      const keynoteProg = clamp((t / Math.max(0.1, T.layoffPunch)) * 0.62, 0, 1);

      const bossExtra = isKeynote
        ? {
            cinematicMode: 'opening_speech',
            cinematicProgress: keynoteProg,
            cinematicParams: { autoSwivel: false, speechEnergy },
            lipSync: speechEnergy,
            chairTilt: [Math.sin(t * 1.4) * 0.04, Math.cos(t * 1.1) * 0.03],
          }
        : {
            cinematicMode: null,
            lipSync: speech2Active ? speechEnergy * 0.75 : 0,
            expression: t > T.elevatorDing ? 'focused' : 'smug',
            chairTilt: bossMotion.spinning ? [-0.14, 0.18] : [0, 0],
          };

      setBossTransform(
        c,
        bossMotion.pos[0],
        bossMotion.pos[1],
        bossMotion.pos[2],
        finalYaw,
        bossMotion.anim,
        bossExtra
      );

      if (isKeynote) {
        try {
          const z04 =
            c.arena?.getZone?.('zone-04-boardroom-stage') ||
            c.arena?.getZone?.('zone_04_boardroom_stage');
          z04?.hooks?.setSpeechScroll?.(clamp(t / Math.max(0.1, T.voiceDuration), 0, 1));
        } catch {
          // ignore
        }
      }

      // Caster sparks during East-flank chair drift & 360° executive spin
      if (bossMotion.spinning && vfx) {
        const last = state.custom.lastBossPos;
        const vx = bossMotion.pos[0] - last[0];
        const vz = bossMotion.pos[2] - last[2];
        state.custom.sparkAccum += dt * 44;
        if (state.custom.sparkAccum >= 1) {
          const n = Math.min(5, Math.floor(state.custom.sparkAccum));
          state.custom.sparkAccum -= n;
          vfx.emitCasterSparks(bossMotion.pos[0], bossMotion.pos[2], vx || 0.2, vz || 1.0, n);
        }
      }
      state.custom.lastBossPos[0] = bossMotion.pos[0];
      state.custom.lastBossPos[1] = bossMotion.pos[1];
      state.custom.lastBossPos[2] = bossMotion.pos[2];

      // 2. First Challenger emerging from West Elevator -> striding to duel start!
      const empMotion = sampleEmployeeOpeningMotion(t, anchors, T);
      const prevEmp = state.custom.lastEmpPos || empMotion.pos;
      const empVx = dt > 1e-4 ? (empMotion.pos[0] - prevEmp[0]) / dt : 0;
      const empVz = dt > 1e-4 ? (empMotion.pos[2] - prevEmp[2]) / dt : 0;
      state.custom.lastEmpPos = empMotion.pos.slice();

      setEmployeeTransform(
        c,
        empMotion.pos[0],
        empMotion.pos[1],
        empMotion.pos[2],
        empMotion.yaw,
        empMotion.anim,
        empMotion.visible,
        {
          dt,
          vx: empVx,
          vz: empVz,
          entranceProgress:
            t >= T.elevatorDing - 0.1 && t < T.elevatorDing + 1.0
              ? clamp((t - (T.elevatorDing - 0.1)) / 1.1, 0, 1)
              : undefined,
        }
      );

      // 3. Holographic $VRDT + Headcount Slate: rises cleanly on "ten trillion", slashes crimson on "laying off"!
      if (vfx) {
        const valRise = smoothstep(T.chartRiseStart, T.chartRiseEnd, t) * 0.34;
        const layoffCrash = smoothstep(T.layoffPunch - 0.1, T.layoffPunch + 1.1, t) * 0.66;
        const slateVis = 1.0 - smoothstep(T.walkout, T.walkout + 0.8, t);
        vfx.setChartProgress(clamp(valRise + layoffCrash, 0, 1), slateVis);
        vfx.update(dt);
      }
    },

    applyFinalState(c, state) {
      const anchors = state.custom.anchors || resolveAnchors(c);

      setBossTransform(c, anchors.bossSpawn[0], 0, anchors.bossSpawn[2], 0, 'combat_ready', {
        cinematicMode: null,
        lipSync: null,
        expression: null,
        chairTilt: [0, 0],
      });
      setEmployeeTransform(c, anchors.empSpawn[0], 0, anchors.empSpawn[2], Math.PI, 'combat_ready', true);

      c.worklink?.setTranscriptionBanner?.(false);
      c.worklink?.setMode?.('combat');
      resolveTiles(c)?.setLayout?.('rail');
      resolveTiles(c)?.setSpeaking?.('jett', false);
      triggerOpeningWave(c, 'settle');

      c.arena?.closeElevator?.();
      c.audio?.setMusicState?.('p1_base');
    },

    onEnd(c, state, { skipped }) {
      try {
        state.custom.vfx?.dispose?.();
      } catch {
        // ignore
      }
      state.custom.vfx = null;

      if (skipped) {
        try {
          c.overlays?.clearSubtitles?.();
        } catch {
          // ignore
        }
      }
    },
  };
}

// ---------------------------------------------------------------------------
// FAST REMATCH / QUICK-ENTRY OPENING SCENE (~2.5s)
// Keeps instant rematch snappy ("If you lose, you're fighting again seconds later.")
// ---------------------------------------------------------------------------

export function createFastOpeningScene(arg1, arg2) {
  const { params, ctx: initialCtx } = normalizeArgs(arg1, arg2);
  const firstEmp = resolveFirstEmployeeMeta(params, initialCtx);

  return {
    id: SCENE_IDS.OPENING_FAST,
    seenKey: SCENE_IDS.OPENING,
    duration: 2.5,
    holdAtEnd: false,
    blendIn: 0.0,
    blendOut: 0.25,
    allowSkipFirstTime: true,
    skipHoldSec: 0.2,
    hideBossHud: true,

    mainCamera: [
      {
        start: 0.0,
        end: 2.5,
        eval(c, s, localT) {
          const rawU = clamp(localT / 2.5, 0, 1);
          const u = EASE.inOutCubic(rawU);
          const anchors = s.custom.anchors;
          const handoff = resolveGameplayHandoffPose(c, anchors.bossSpawn, anchors.empSpawn);

          const pStart = [4.6, 2.25, -2.4];
          const pMid = [3.6, 3.0, -9.8];
          const pEnd = handoff.pos;

          const inv = 1 - u;
          const pos = [
            inv * inv * pStart[0] + 2 * inv * u * pMid[0] + u * u * pEnd[0],
            inv * inv * pStart[1] + 2 * inv * u * pMid[1] + u * u * pEnd[1],
            inv * inv * pStart[2] + 2 * inv * u * pMid[2] + u * u * pEnd[2],
          ];
          const target = lerpVec3([anchors.bossSpawn[0], 1.45, anchors.bossSpawn[2]], handoff.target, u);

          return {
            pos,
            target,
            fov: lerp(46, handoff.fov, u),
            roll: lerp(0.015, handoff.roll, u),
            shake: rawU < 0.2 ? 0.06 * (1 - rawU / 0.2) : 0,
          };
        },
      },
    ],

    letterbox: [
      { t: 0.0, amount: 0.55 },
      { t: 1.6, amount: 0.4 },
      { t: 2.4, amount: 0.0 },
    ],

    cues: [
      {
        at: 0.0,
        id: 'fast_open_setup',
        critical: true,
        run(c) {
          c.audio?.setMusicState?.('p1_base');
          triggerSFX(c, 'boss_chair_spin');
          c.worklink?.setMode?.('combat');
          c.worklink?.tiles?.setLayout?.('rail');
          triggerOpeningWave(c, 'settle');
          triggerVoiceBeat(
            c,
            'boss_open_short',
            'Quick recap: everyone is laid off, the jacket stays on, send the first badge up.',
            { duration: 4.85 }
          );
          pushWorkLinkChat(c, 'emp_06', 'He rolled the chair back to center. Here we go again.');
        },
      },
      {
        at: 0.8,
        id: 'fast_open_ding',
        critical: false,
        run(c, s) {
          triggerSFX(c, 'env_elevator_ding', { pos: s.custom.anchors.elevDoor });
          c.arena?.openElevator?.(firstEmp);
        },
      },
      {
        at: 2.05,
        id: 'fast_open_plate',
        critical: true,
        run(c) {
          c.arena?.closeElevator?.();
          c.overlays?.showChallengerPlate?.({
            id: firstEmp.id,
            name: firstEmp.name,
            title: firstEmp.role,
            tenure: firstEmp.tenure,
          });
        },
      },
    ],

    onStart(c, state) {
      const anchors = resolveAnchors(c);
      state.custom.anchors = anchors;
      const vfx = createOpeningVFX(c.THREE, c.scene, {
        deskCenter: anchors.deskCenter,
        bossSpawn: anchors.bossSpawn,
        elevatorDoor: anchors.elevDoor,
      });
      vfx.setChartProgress(1, 0);
      vfx.setSkylightIntensity(0.65);
      state.custom.vfx = vfx;
      state.disposables.push(() => vfx.dispose());
    },

    onUpdate(dt, t, c, state) {
      const anchors = state.custom.anchors;
      const u = EASE.outCubic(clamp(t / 1.6, 0, 1));
      const bx = anchors.bossSpawn[0];
      const bz = lerp(anchors.bossSpawn[2] - 3.2, anchors.bossSpawn[2], u);
      const yaw = (1 - u) * Math.PI * 2;
      setBossTransform(c, bx, 0, bz, yaw, u < 0.85 ? 'chair_drift_spin' : 'combat_ready', {
        chairTilt: u < 0.85 ? [-0.12, 0.14] : [0, 0],
      });

      const eu = EASE.outCubic(clamp((t - 0.35) / 1.8, 0, 1));
      const ePos = lerpVec3(anchors.elevPad, anchors.empSpawn, eu);
      setEmployeeTransform(c, ePos[0], 0, ePos[2], Math.PI, eu < 0.9 ? 'sprint' : 'combat_ready', true, {
        dt,
        vx: 4.5,
        vz: 2.5,
      });

      if (state.custom.vfx) {
        if (u < 0.8) state.custom.vfx.emitCasterSparks(bx, bz, 0, 1, 2);
        state.custom.vfx.setSkylightIntensity(0.65 * (1 - smoothstep(1.5, 2.4, t)));
        state.custom.vfx.update(dt);
      }
    },

    applyFinalState(c, state) {
      const anchors = state.custom.anchors || resolveAnchors(c);
      setBossTransform(c, anchors.bossSpawn[0], 0, anchors.bossSpawn[2], 0, 'combat_ready', {
        cinematicMode: null,
        lipSync: null,
        expression: null,
        chairTilt: [0, 0],
      });
      setEmployeeTransform(c, anchors.empSpawn[0], 0, anchors.empSpawn[2], Math.PI, 'combat_ready', true);
      c.worklink?.setMode?.('combat');
      c.worklink?.tiles?.setLayout?.('rail');
      c.arena?.closeElevator?.();
      c.audio?.setMusicState?.('p1_base');
    },

    onEnd(_c, state) {
      try {
        state.custom.vfx?.dispose?.();
      } catch {
        // ignore
      }
      state.custom.vfx = null;
    },
  };
}

export function registerScenes(director) {
  if (!director?.register) return;
  director.register(SCENE_IDS.OPENING, createOpeningScene);
  director.register(SCENE_IDS.OPENING_FAST, createFastOpeningScene);
}

export default createOpeningScene;
