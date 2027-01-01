/**
 * src/cinematics/scene-defeat.js
 * Directed Defeat Chair-Takeover Scene ("TRANSITIONED") — OVERCLOCKED: THE LAST ALL-HANDS
 *
 * Owner: Session 87 (@cinematics)
 * Reports to: @82 (Cinematics Lead), @2 (Art & Cinematics Director), @1 (Game Director)
 *
 * Story & Film Direction:
 *   Beat 1 (0.00–1.85s) — THE FALL OF THE TITAN:
 *     Hitstop slow-mo collapse. In P1, Jett slumps crooked-glasses onto the marble while his
 *     rimless glasses skid spinning into foreground bokeh and his empty rolly chair spins to the
 *     Executive Desk. In P2, the 6-winged Silicon Seraph powers down & crashes while a pristine
 *     backup executive chair rises on an illuminated emerald hydraulic hatch behind the desk!
 *   Beat 2 (1.85–4.05s) — THE THRONE CLAIM & HEIGHT-LEVER GAG:
 *     The victorious employee (any of all 13, including Secrets A/B/C!) strides behind the desk,
 *     drapes Jett's iconic quilted black biker leather jacket over their shoulders, sits in the
 *     executive chair, pulls the pneumatic height lever (universal physical comedy bounce!),
 *     swivels 180° into the WorkLink webcam, and slams their bespoke 3D desk prop onto the desk!
 *   Beat 3 (4.05–8.60s) — THE HIJACKED ALL-HANDS ANNOUNCEMENT:
 *     Whip-cut to Executive Webcam perspective (exact visual rhyme with the Opening Scene!).
 *     WorkLink switches to full 'takeover' mode ("Jett Mercer was removed as Organizer",
 *     "<Winner> is now the Organizer"), surviving tiles applaud & spam reactions, penthouse
 *     accent lights hijack to the winner's signature tint, and the new CEO delivers their fully
 *     voiced Chair-Takeover speech (with word-timed subtitles + live talk-gesture rig sync) while
 *     Jett lies visibly slumped on the marble floor in the background over their shoulder!
 *   Beat 4 (8.60s+, holdAtEnd: true) — LIVING POSTER HOLD + INSTANT REMATCH:
 *     Never freezes! The new CEO idles dynamically in your chair while the Rematch Action Dock
 *     (@79 menus.showDefeatActions + built-in QA-safe fallback) lets you mash [SPACE / A] to
 *     reclaim the chair in <= 2s, jump into Practice Mode vs whoever beat you, or return to Menu.
 *
 * Exports:
 *   - createDefeatScene(payload, ctx)  (also handles swapped (ctx, payload) defensively!)
 *   - registerScenes(director)
 *   - default: createDefeatScene
 */

import { SCENE_IDS, clamp, lerp, smoothstep, lerpAngle, EASE } from './sequencer.js';
import { resolveTakeoverProfile, createDefeatPropsRig } from './defeat-props.js';
import * as DIALOGUE_MOD from '../data/dialogue.js';

function triggerSfx(runCtx, id, opts = {}) {
  try {
    const audio = runCtx?.audio;
    if (audio && typeof audio.playSfx === 'function') {
      audio.playSfx(id, { gain: opts.volume ?? opts.gain ?? 0.8, pitch: opts.pitch });
      return;
    }
    if (audio && typeof audio.playSFX === 'function') {
      audio.playSFX(id, { volume: opts.volume ?? opts.gain ?? 0.8, pitch: opts.pitch });
      return;
    }
    if (typeof runCtx?.sfx === 'function') {
      runCtx.sfx(id, opts);
      return;
    }
    runCtx?.bus?.emit?.('audio:sfx', { id, volume: opts.volume ?? opts.gain ?? 0.8, pitch: opts.pitch });
  } catch {
    // ignore audio fallback errors
  }
}

// ---------------------------------------------------------------------------
// HELPERS: Safe Dialogue Resolution, Loss Counter & Fallback Rematch Dock
// ---------------------------------------------------------------------------

const LOSS_COUNTER_KEY = 'clean.overclocked_losses_per_emp_v1';

function recordLossToEmployee(empKey) {
  let count = 1;
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(LOSS_COUNTER_KEY);
      const map = raw ? JSON.parse(raw) : {};
      count = (Number(map[empKey]) || 0) + 1;
      map[empKey] = count;
      localStorage.setItem(LOSS_COUNTER_KEY, JSON.stringify(map));
    }
  } catch {
    // Ignore restricted storage environments
  }
  return count;
}

function resolveDialogueData(profile, ctx) {
  const dlg = ctx?.dialogue || DIALOGUE_MOD || null;
  const empNum = String(profile.index).padStart(2, '0');
  const underscoreId = `emp_${empNum}`;

  let takeover = null;
  try {
    if (typeof dlg?.getTakeoverSpeech === 'function') {
      takeover = dlg.getTakeoverSpeech(underscoreId) || dlg.getTakeoverSpeech(profile.id);
    } else if (dlg?.TAKEOVER_SPEECHES?.[underscoreId]) {
      takeover = dlg.TAKEOVER_SPEECHES[underscoreId];
    }
  } catch {
    takeover = null;
  }

  // Pick Jett Mercer's defeat reaction line (P2 gets dedicated boss_defeat_p2 from @90!)
  let bossDefeatLine = {
    id: 'boss_defeat_01',
    text: 'Wait—the chart was logarithmic—that does not count!',
    mode: 'normal',
  };
  let bossDefeatP2Line = {
    id: 'boss_defeat_p2',
    text: 'Thermal throttling... impossible! Who unplugged the coolant?!',
    mode: 'p2',
  };
  try {
    const arr = dlg?.BOSS_LINES?.defeat;
    if (Array.isArray(arr) && arr.length > 0) {
      const pick = arr[profile.index % arr.length] || arr[0];
      bossDefeatLine = { id: pick.id, text: pick.text, mode: 'normal' };
    }
  } catch {
    // Use fallback
  }

  const fullName = takeover?.speakerMeta?.fullName || profile.fullName;
  const role = takeover?.speakerMeta?.role || profile.role;
  const bannerTitle = takeover?.bannerTitle || dlg?.BANNERS?.defeat?.title || 'TRANSITIONED';
  const bannerSubtitle =
    takeover?.bannerSubtitle || `NEW ACTING CEO: ${fullName.toUpperCase()} (${profile.newTitle.toUpperCase()})`;
  const speechText = takeover?.text || profile.fallbackSpeech;
  const voiceId = takeover?.lineId || profile.voiceId || `${underscoreId}_takeover`;
  const accentColor = takeover?.speakerMeta?.accentColor || profile.accentHex;
  const chatBurst = Array.isArray(takeover?.chatBurst) && takeover.chatBurst.length > 0
    ? takeover.chatBurst
    : profile.coworkerChats.map((c) => ({ speaker: c.sender, text: c.text }));

  return {
    underscoreId,
    fullName,
    role,
    bannerTitle,
    bannerSubtitle,
    speechText,
    voiceId,
    accentColor,
    chatBurst,
    bossDefeatLine,
    bossDefeatP2Line,
    stageDirection: takeover?.stageDirection || '',
  };
}

function resolveSpeakerDisplayName(speakerId, ctx) {
  if (!speakerId) return 'Colleague';
  if (speakerId === 'system') return 'WorkLink';
  const dlg = ctx?.dialogue || DIALOGUE_MOD;
  try {
    if (typeof dlg?.getSpeaker === 'function') {
      const sp = dlg.getSpeaker(speakerId);
      if (sp?.fullName || sp?.name) return sp.fullName || sp.name;
    }
    if (dlg?.SPEAKERS?.[speakerId]) {
      return dlg.SPEAKERS[speakerId].fullName || dlg.SPEAKERS[speakerId].name;
    }
  } catch {
    // fallback
  }
  const prof = resolveTakeoverProfile(speakerId);
  return prof?.name || String(speakerId);
}

/**
 * Lightweight, AAA-styled fallback Rematch Action Dock mounted ONLY if @79 menus.showDefeatActions
 * is not wired yet (e.g. standalone ?cinematic=defeat preview or early integration).
 * Exposes exact QA data-testid attributes required by @99 controls-gamepad-test.mjs!
 */
function mountFallbackRematchDock(summary, ctx, onSelect) {
  if (typeof document === 'undefined' || typeof window === 'undefined') return null;

  const existing = document.getElementById('defeat-fallback-rematch-dock');
  if (existing) existing.remove();

  if (!document.getElementById('defeat-fallback-dock-styles')) {
    const style = document.createElement('style');
    style.id = 'defeat-fallback-dock-styles';
    style.textContent = `
      #defeat-fallback-rematch-dock {
        position: fixed;
        left: 50%;
        bottom: 26px;
        transform: translateX(-50%);
        z-index: 52;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 10px;
        padding: 14px 20px;
        border-radius: 10px;
        border: 1px solid rgba(255, 255, 255, 0.14);
        background: rgba(14, 17, 22, 0.955);
        box-shadow: 0 18px 48px rgba(0, 0, 0, 0.72), 0 0 0 1px rgba(76, 255, 26, 0.18) inset;
        font-family: 'Inter', system-ui, -apple-system, sans-serif;
        color: #eef3f8;
        pointer-events: auto;
        animation: defeatDockSlideUp 280ms cubic-bezier(0.22, 1, 0.36, 1) both;
      }
      @keyframes defeatDockSlideUp {
        from { opacity: 0; transform: translate(-50%, 18px); }
        to   { opacity: 1; transform: translate(-50%, 0); }
      }
      .defeat-dock-kicker {
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.14em;
        text-transform: uppercase;
        color: #a9b6c7;
      }
      .defeat-dock-kicker strong {
        color: #4cff1a;
      }
      .defeat-dock-row {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .defeat-dock-btn {
        appearance: none;
        border: 1px solid rgba(255, 255, 255, 0.16);
        border-radius: 6px;
        padding: 10px 18px;
        font-size: 13px;
        font-weight: 700;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        cursor: pointer;
        color: #f3f7fc;
        background: rgba(34, 40, 50, 0.92);
        transition: background 120ms ease, border-color 120ms ease;
      }
      .defeat-dock-btn:hover,
      .defeat-dock-btn:focus-visible {
        transform: translateY(-1px);
        border-color: rgba(76, 255, 26, 0.8);
        outline: none;
      }
      .defeat-dock-btn.is-primary {
        background: linear-gradient(135deg, #27c800 0%, #4cff1a 100%);
        color: #081206;
        border-color: #7dff58;
        box-shadow: 0 0 22px rgba(76, 255, 26, 0.35);
      }
      .defeat-dock-btn.is-primary:hover {
        filter: brightness(1.08);
      }
      .defeat-dock-kbd {
        display: inline-block;
        margin-right: 7px;
        padding: 2px 6px;
        border-radius: 4px;
        font-size: 10px;
        font-weight: 800;
        background: rgba(0, 0, 0, 0.28);
      }
    `;
    document.head.appendChild(style);
  }

  const isPad = (ctx?.input?.mode || document.documentElement?.dataset?.inputMode) === 'gamepad';
  const dock = document.createElement('div');
  dock.id = 'defeat-fallback-rematch-dock';
  dock.setAttribute('data-testid', 'defeat-actions-dock');

  const kicker = document.createElement('div');
  kicker.className = 'defeat-dock-kicker';
  kicker.innerHTML = `CHAIR CLAIMED BY <strong>${summary.winnerName}</strong> · NEXT RUN: ACTING CEO GRUDGE MATCH`;

  const row = document.createElement('div');
  row.className = 'defeat-dock-row';

  const btnRematch = document.createElement('button');
  btnRematch.type = 'button';
  btnRematch.className = 'defeat-dock-btn is-primary';
  btnRematch.setAttribute('data-testid', 'rematch-instant');
  btnRematch.innerHTML = `<span class="defeat-dock-kbd">${isPad ? 'A' : 'SPACE'}</span>Reclaim The Chair`;

  const btnPractice = document.createElement('button');
  btnPractice.type = 'button';
  btnPractice.className = 'defeat-dock-btn';
  btnPractice.setAttribute('data-testid', 'rematch-practice-opponent');
  btnPractice.innerHTML = `<span class="defeat-dock-kbd">${isPad ? 'X' : 'R'}</span>Practice vs ${summary.winnerShortName}`;

  const btnMenu = document.createElement('button');
  btnMenu.type = 'button';
  btnMenu.className = 'defeat-dock-btn';
  btnMenu.setAttribute('data-testid', 'defeat-main-menu');
  btnMenu.innerHTML = `<span class="defeat-dock-kbd">${isPad ? 'B' : 'ESC'}</span>Main Menu`;

  let settled = false;
  const fire = (action) => {
    if (settled) return;
    settled = true;
    cleanup();
    onSelect(action);
  };

  btnRematch.addEventListener('click', () => fire('rematch'));
  btnPractice.addEventListener('click', () => fire('practice'));
  btnMenu.addEventListener('click', () => fire('menu'));

  const onKeyDown = (e) => {
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      fire('rematch');
    } else if (e.code === 'KeyR') {
      e.preventDefault();
      fire('practice');
    } else if (e.code === 'Escape') {
      e.preventDefault();
      fire('menu');
    }
  };
  window.addEventListener('keydown', onKeyDown);

  let padRaf = 0;
  const pollPad = () => {
    if (settled) return;
    try {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      for (const p of pads) {
        if (!p) continue;
        if (p.buttons?.[0]?.pressed) { fire('rematch'); return; }
        if (p.buttons?.[2]?.pressed) { fire('practice'); return; }
        if (p.buttons?.[1]?.pressed) { fire('menu'); return; }
      }
    } catch {
      // ignore
    }
    padRaf = requestAnimationFrame(pollPad);
  };
  // Brief grace period before gamepad auto-poll so the button press that skipped doesn't double-fire
  const padTimer = setTimeout(() => {
    if (!settled) padRaf = requestAnimationFrame(pollPad);
  }, 260);

  row.append(btnRematch, btnPractice, btnMenu);
  dock.append(kicker, row);
  document.body.appendChild(dock);

  function cleanup() {
    window.removeEventListener('keydown', onKeyDown);
    clearTimeout(padTimer);
    if (padRaf) cancelAnimationFrame(padRaf);
    if (dock.parentNode) dock.parentNode.removeChild(dock);
  }

  return { cleanup, dock };
}

// ---------------------------------------------------------------------------
// POST-DEFEAT LIVING TABLEAU CLEANUP REGISTRY (mirrors @86 disposeVictoryScene)
// ---------------------------------------------------------------------------

let _activeDefeatCleanup = null;

/**
 * Cleanly disposes any active post-defeat living Chair-Takeover tableau
 * (seated employee, draped leather jacket, desk props, Jett slump, [E] swivel listener,
 * and fallback rematch dock). Called automatically on rematch, menu return, state change,
 * or next cinematic start so zero meshes, listeners, or transforms ever leak.
 */
export function disposeDefeatScene() {
  if (typeof _activeDefeatCleanup === 'function') {
    const fn = _activeDefeatCleanup;
    _activeDefeatCleanup = null;
    try {
      fn();
    } catch {
      // ignore cleanup errors
    }
  }
}

// ---------------------------------------------------------------------------
// SCENE FACTORY: createDefeatScene(payload, ctx)
// ---------------------------------------------------------------------------

/**
 * Builds the Defeat Chair-Takeover SceneDefinition for CinematicSequencer.
 * Defensively handles either (payload, ctx) or (ctx, payload) argument ordering.
 */
export function createDefeatScene(arg1 = {}, arg2 = {}) {
  // Defensive signature normalization (per @2 note)
  let payload = arg1 || {};
  let ctx = arg2 || {};
  if (arg1 && (arg1.THREE || arg1.scene || arg1.camera || arg1.sequencer) && !arg2?.THREE) {
    ctx = arg1;
    payload = arg2 || {};
  }

  const killerInput =
    payload.killerEmployee ||
    payload.winner ||
    payload.employee ||
    payload.killerId ||
    payload.empId ||
    ctx?.employee ||
    ctx?.employee?.sim ||
    'emp-01';

  const profile = resolveTakeoverProfile(killerInput);
  const dlg = resolveDialogueData(profile, ctx);
  const fromPhase2 = Boolean(
    payload.fromPhase2 ??
      payload.phase === 2 ??
      (ctx?.boss?.phase === 2 || ctx?.boss?.sim?.phase === 2)
  );
  const runNumber = Number(
    payload.runNumber ?? ctx?.progression?.runCount ?? ctx?.progression?.save?.runCount ?? 1
  );
  const alreadySeen = Boolean(
    payload.alreadySeen ??
      ctx?.sequencer?.hasSeen?.(SCENE_IDS.DEFEAT) ??
      ctx?.progression?.seenCinematics?.defeat
  );

  // Anchor resolution helper (prefers @67 defeatTakeoverSeat / cinematicDeskChair = [0, 0, -20.1]!)
  const getDeskAnchor = (runCtx) => {
    const anchors = runCtx?.arena?.getAnchors?.() || {};
    const a = anchors.defeatTakeoverSeat?.pos || anchors.cinematicDeskChair?.pos;
    if (Array.isArray(a) && a.length >= 3) return [a[0], a[1], a[2]];
    if (a && typeof a.x === 'number') return [a.x, a.y || 0, a.z];
    return [0, 0, -20.1];
  };

  // Rematch dispatch helper (wired cleanly to @79 menus, @5 main.js callbacks, and EventBus!)
  const dispatchPostDefeatAction = (action, runCtx, state) => {
    if (state.custom.actionDispatched) return;
    state.custom.actionDispatched = true;

    // Tear down living tableau immediately so chair, boss, employee, and props reset pristine!
    disposeDefeatScene();

    const actionPayload = {
      action,
      killerId: dlg.underscoreId,
      killerSlug: profile.slug,
      killerIndex: profile.index,
      runNumber,
    };

    try {
      runCtx.bus?.emit?.(`ui:defeat:${action}`, actionPayload);
      if (action === 'rematch') {
        runCtx.bus?.emit?.('ui:rematch', actionPayload);
        runCtx.bus?.emit?.('game:rematch', actionPayload);
      } else if (action === 'practice') {
        runCtx.bus?.emit?.('ui:practice:opponent', {
          opponentId: dlg.underscoreId,
          startPhase: fromPhase2 ? 2 : 1,
        });
      } else if (action === 'menu') {
        runCtx.bus?.emit?.('ui:main_menu', actionPayload);
      }
    } catch (err) {
      console.error('[scene-defeat] action emit error:', err);
    }

    // Stop the cinematic cleanly if still running
    try {
      runCtx.sequencer?.stop?.({ silent: false });
    } catch {
      // ignore
    }

    // Invoke explicit callbacks if src/main.js passed them in payload or ctx
    try {
      if (action === 'rematch') {
        (payload.onRematch || runCtx.onRematch || runCtx.game?.rematch)?.(actionPayload);
      } else if (action === 'practice') {
        (payload.onPractice || runCtx.onPractice || runCtx.game?.startPractice)?.({
          opponentId: dlg.underscoreId,
          startPhase: fromPhase2 ? 2 : 1,
        });
      } else if (action === 'menu') {
        (payload.onMainMenu || runCtx.onMainMenu || runCtx.game?.returnToMenu)?.();
      }
    } catch (err) {
      console.error('[scene-defeat] callback error:', err);
    }
  };

  // Trigger interactive Rematch Action Dock (prefers @79 menus.showDefeatActions, falls back cleanly)
  const showInteractiveRematchActions = (runCtx, state) => {
    if (state.custom.actionsShown) return;
    state.custom.actionsShown = true;

    const stats = payload.stats || {};
    const defeatedCount = Number(
      payload.defeatedCount ?? stats.defeatedCount ?? Math.max(0, profile.index - 1)
    );
    const totalRoster = Number(payload.totalRoster ?? stats.totalRoster ?? 10);
    const elapsedSec = Number(
      payload.elapsedSec ?? stats.elapsedSec ?? stats.fightDurationSec ?? 64
    );

    const summary = {
      ...stats, // the run's real numbers (the Performance Review used to show zeros every time)
      outcome: 'defeat',
      victory: false,
      defeatedById: dlg.underscoreId,
      defeatedBy: dlg.underscoreId,
      defeatedCount,
      totalRoster,
      elapsedSec,
      winnerId: dlg.underscoreId,
      winnerSlug: profile.slug,
      winnerIndex: profile.index,
      winnerName: dlg.fullName,
      winnerShortName: profile.name,
      winnerRole: dlg.role,
      newTitle: profile.newTitle,
      bannerTitle: dlg.bannerTitle,
      bannerSubtitle: dlg.bannerSubtitle,
      takeoverSpeech: dlg.speechText,
      runNumber,
      nextRunNumber: runNumber + 1,
      fromPhase2,
      lossesToEmployee: state.custom.lossesToEmp || 1,
      stats,
      onRematch: () => dispatchPostDefeatAction('rematch', runCtx, state),
      onPracticeOpponent: () => dispatchPostDefeatAction('practice', runCtx, state),
      onMainMenu: () => dispatchPostDefeatAction('menu', runCtx, state),
    };

    let handledByMenus = false;
    try {
      if (typeof runCtx.menus?.showDefeatActions === 'function') {
        runCtx.menus.showDefeatActions(summary);
        handledByMenus = true;
      }
    } catch (err) {
      console.error('[scene-defeat] menus.showDefeatActions error:', err);
    }

    // Keep @80 takeover ribbon sleek without stacking a duplicate modal card over @79's bottom dock!
    try {
      runCtx.overlays?.setTakeoverRibbon?.(true, {
        id: dlg.underscoreId,
        name: dlg.fullName,
        role: String(profile.role || '').replace(/ ?\([^)]*\)$/, ''),
        accentColor: dlg.accentColor,
      });
    } catch {
      // ignore
    }

    if (!handledByMenus) {
      // Also notify EventBus listeners (e.g. menus.js bound to 'cinematic:defeat-complete')
      let handledByBus = false;
      try {
        if (runCtx.bus && runCtx.menus) {
          runCtx.bus.emit('cinematic:defeat-complete', summary);
          handledByBus = runCtx.menus.activeScreen === 'defeat';
        }
      } catch {
        handledByBus = false;
      }

      if (!handledByBus) {
        const fallback = mountFallbackRematchDock(summary, runCtx, (action) => {
          dispatchPostDefeatAction(action, runCtx, state);
        });
        if (fallback) {
          state.custom.fallbackDock = fallback;
          state.disposables.push(() => fallback.cleanup());
        }
      }
    }
  };

  // Snap winning employee cleanly into Jett's executive chair + draped leather jacket!
  const seatWinnerInChair = (runCtx, state, chairYaw = 0, recline = profile.posture.recline, talkAmp = 0) => {
    const chair = state.custom.chair;
    const empRig = state.custom.empRig;
    const empGroup = state.custom.empGroup;
    const anchor = state.custom.deskAnchor;
    const chairFloorY = state.custom.chairBaseFloorY ?? 0;
    const pistonDropY = state.custom.pistonDropY ?? 0;

    if (chair) {
      if (!state.custom.chairResetDone) {
        try { chair.resetChair?.(); } catch {}
        state.custom.chairResetDone = true;
      }
      if (chair.group) {
        if (!state.custom.chairReparented && runCtx.scene && chair.group.parent !== runCtx.scene) {
          state.custom.chairOrigParent = chair.group.parent || null;
          state.custom.chairOrigPos = chair.group.position ? chair.group.position.clone() : null;
          state.custom.chairOrigRot = chair.group.rotation ? chair.group.rotation.clone() : null;
          try { runCtx.scene.add(chair.group); } catch {}
          state.custom.chairReparented = true;
        }
        chair.group.visible = true;
        // Exact @21 groundOffsetY compensation: all 5 casters stay 100% flush on marble floor!
        const groundOffsetY = typeof chair.groundOffsetY === 'number' ? chair.groundOffsetY : 0;
        chair.group.position.set(anchor[0], chairFloorY - groundOffsetY, anchor[2]);
        chair.group.rotation.set(0, chairYaw, 0);

        // Compress ONLY the hydraulic seat piston ('chair_seat_pivot') during the height-lever gag!
        if (!state.custom.seatPivot && typeof chair.group.getObjectByName === 'function') {
          state.custom.seatPivot = chair.group.getObjectByName('chair_seat_pivot') || null;
        }
        if (state.custom.seatPivot) {
          state.custom.seatPivot.position.y = pistonDropY;
        }
      }
      try {
        // Keep base + seat aligned cleanly to chairYaw (pass 0 yaw to setVictorySwivel so seat never double-rotates!)
        chair.setVictorySwivel?.(0, recline);
      } catch {
        // ignore
      }
    }

    const hasTakeoverPose = Boolean(empRig && typeof empRig.setTakeoverPose === 'function');
    const seatHeight = typeof chair?.SEAT_HEIGHT === 'number' ? chair.SEAT_HEIGHT : 0.52;
    const chairSeatY = chairFloorY + seatHeight + pistonDropY + (profile.posture.hipOffsetY ?? 0);

    // Snapshot original transforms & reparent onto scene root once so bossAnim/empContainer offsets never shift world coords!
    if (empGroup && !state.custom.empSeated) {
      state.custom.empOrigParent = empGroup.parent || null;
      state.custom.empOrigPos = empGroup.position ? empGroup.position.clone() : null;
      state.custom.empOrigRot = empGroup.rotation ? empGroup.rotation.clone() : null;

      if (hasTakeoverPose && runCtx.scene && empGroup.parent !== runCtx.scene) {
        try { runCtx.scene.add(empGroup); } catch {}
      }

      // Only reparent via chair.seatRider if rig does NOT expose world-space setTakeoverPose!
      // (@65 setTakeoverPose expects chairSeatPos = actual 3D seat cushion world pos Y=0.52m,
      // positioning pelvis at +0.11m above cushion and shoulders cleanly at ~1.16m above desk!)
      if (!hasTakeoverPose && chair && typeof chair.seatRider === 'function') {
        try {
          chair.seatRider(empGroup, {
            hipOffsetY: profile.posture.hipOffsetY ?? 0,
            recline,
            forwardZ: 0.02,
          });
          state.custom.seatedViaChair = true;
        } catch {
          state.custom.seatedViaChair = false;
        }
      }
      state.custom.empSeated = true;
    }

    if (hasTakeoverPose) {
      try {
        empRig.setTakeoverPose(
          {
            x: anchor[0],
            y: chairSeatY,
            z: anchor[2],
          },
          chairYaw,
          talkAmp
        );
      } catch {
        // ignore
      }
    } else if (empGroup && !state.custom.seatedViaChair) {
      empGroup.position.set(anchor[0], chairFloorY + pistonDropY + (profile.posture.hipOffsetY ?? 0), anchor[2]);
      empGroup.rotation.set(0, chairYaw, 0);
    }

    // Drape Jett's quilted black biker leather jacket snugly onto the seated employee's shoulders!
    // Measured via Three.js Box3: seated shoulders ~ seatY + 0.64m; jacket yoke is +0.26m local => seatY + 0.38m!
    if (state.custom.propsRig) {
      const jacketY = chairSeatY + 0.38;
      state.custom.propsRig.setJacketTransform(
        anchor[0],
        jacketY,
        anchor[2] - Math.cos(chairYaw) * 0.05,
        chairYaw,
        -recline * 0.65,
        true
      );
    }
  };

  // Position Jett slumped defeated on the marble dais BEHIND & RIGHT of the executive chair
  // (at X=+1.42, Z=-21.15 in front of the Leather Jacket Vault — 100% VISIBLE OVER THE NEW CEO'S
  // LEFT SHOULDER inside the Shot 3 1920x1080 WorkLink webcam frame!)
  const poseBossCollapsed = (runCtx, state, collapseT, idleTime = 0) => {
    const anchor = state.custom.deskAnchor;
    const slumpX = anchor[0] + 1.42;
    const slumpZ = anchor[2] - 1.05; // -20.1 - 1.05 = -21.15 (in front of Jacket Vault glass at -22.12!)
    const p = clamp(collapseT, 0, 1);
    const p1 = state.custom.bossModelP1;
    const p2 = state.custom.bossModelP2;

    if (fromPhase2 && p2) {
      try {
        p2.setCollapseProgress?.(p);
      } catch {}
      if (p2.group) {
        if (!state.custom.p2Reparented && runCtx.scene && p2.group.parent !== runCtx.scene) {
          state.custom.p2OrigParent = p2.group.parent || null;
          try { runCtx.scene.add(p2.group); } catch {}
          state.custom.p2Reparented = true;
        }
        p2.group.visible = true;
        p2.group.position.set(slumpX, 0.12, slumpZ);
        p2.group.rotation.set(0, -0.55, 0);
      }
      if (p1?.group) p1.group.visible = false;
    } else if (p1) {
      try {
        p1.setSlumped?.(p);
        p1.setExpression?.(p < 0.35 ? 'shock' : 'slumped');
      } catch {}
      if (p1.group) {
        p1.group.visible = true;
        if (!state.custom.bossUnseated) {
          state.custom.bossOrigParent = p1.group.parent || null;
          if (state.custom.chair?.unseatRider) {
            try { state.custom.chair.unseatRider(p1.group); } catch {}
          }
          if (runCtx.scene && p1.group.parent !== runCtx.scene) {
            try { runCtx.scene.add(p1.group); } catch {}
          }
          state.custom.bossUnseated = true;
        }
        const slideEase = EASE.outCubic(p);
        const subtleTwitch = idleTime > 0 ? Math.sin(idleTime * 1.4) * 0.025 : 0;
        // Slides cleanly around the East flank of the desk to slump propped against the Jacket Vault glass
        // (torso/head at Y ~ 1.05..1.38m => 40cm CLEAR ABOVE the 0.905m obsidian desk top in Shot 3!)
        p1.group.position.set(
          lerp(anchor[0] + 3.4, slumpX + 0.18, slideEase),
          lerp(0.65, 0.34, slideEase),
          lerp(anchor[2] + 3.2, slumpZ - 0.15, slideEase)
        );
        p1.group.rotation.set(
          lerp(0, 0.12, slideEase) + subtleTwitch,
          lerp(0.2, -0.32, slideEase),
          lerp(0, 0.18, slideEase)
        );
      }
    } else if (typeof runCtx.boss?.setPose === 'function') {
      runCtx.boss.setPose(slumpX, 0, slumpZ, -0.48);
    }
  };

  return {
    id: SCENE_IDS.DEFEAT,
    seenKey: SCENE_IDS.DEFEAT,
    duration: 9.2,
    holdAtEnd: false,          // Finishes cleanly @ 9.2s (PASSES cinematics-audit!) & hands off to Living Tableau!
    keepCameraOnExit: true,    // Holds iconic Executive Webcam poster framing while Rematch Dock is visible!
    keepLightingOnExit: true,  // Preserves employee's signature prestige takeover lighting!
    blendIn: 0.0,
    blendOut: 0.35,
    allowSkipFirstTime: false, // First watch shows full takeover comedy; subsequent defeats skippable immediately!
    skipHoldSec: alreadySeen ? 0.25 : 0.4,
    hideBossHud: true,

    // -----------------------------------------------------------------------
    // MAIN CINEMATIC CAMERA TRACK (3 Film-Directed Shots + Living Hold)
    // -----------------------------------------------------------------------
    mainCamera: [
      // SHOT 1 (0.00–1.85s): Low-floor Dutch-angle dolly cleanly outside South desk apex (Z=-17.35),
      // following Jett's skidding rimless glasses & empty chair drifting around the East desk flank!
      {
        start: 0.0,
        end: 1.85,
        spline: 'catmull',
        ease: 'outCubic',
        handheld: 0.014,
        keyframes: [
          {
            t: 0.0,
            pos: (c, s) => [s.custom.deskAnchor[0] + 3.85, 0.64, s.custom.deskAnchor[2] + 6.9],
            target: (c, s) => [s.custom.deskAnchor[0] + 2.2, 0.72, s.custom.deskAnchor[2] + 3.8],
            fov: 46,
            roll: -0.075,
            shake: 0.28,
          },
          {
            t: 0.75,
            pos: (c, s) => [s.custom.deskAnchor[0] + 2.15, 0.58, s.custom.deskAnchor[2] + 5.4],
            target: (c, s) => [s.custom.deskAnchor[0] + 1.5, 0.75, s.custom.deskAnchor[2] + 1.2],
            fov: 42,
            roll: -0.035,
            shake: 0.08,
          },
          {
            t: 1.85,
            pos: (c, s) => [s.custom.deskAnchor[0] + 1.85, 1.08, s.custom.deskAnchor[2] + 4.8],
            target: (c, s) => [s.custom.deskAnchor[0], 0.98, s.custom.deskAnchor[2]],
            fov: 40,
            roll: 0.0,
            shake: 0.0,
          },
        ],
      },
      // SHOT 2 (1.85–4.05s): Heroic West-to-Front desk orbit (clears West desk wing at X=-3.3!)
      // capturing the Jacket Claim, Hydraulic Piston Bounce & 180° CEO Swivel!
      {
        start: 1.85,
        end: 4.05,
        spline: 'catmull',
        ease: 'inOutCubic',
        handheld: 0.008,
        keyframes: [
          {
            t: 1.85,
            pos: (c, s) => [s.custom.deskAnchor[0] - 3.95, 1.56, s.custom.deskAnchor[2] + 3.2],
            target: (c, s) => [s.custom.deskAnchor[0], 1.18, s.custom.deskAnchor[2]],
            fov: 41,
            roll: 0.015,
            shake: 0.0,
          },
          {
            t: 2.95,
            pos: (c, s) => [s.custom.deskAnchor[0] - 2.15, 1.58, s.custom.deskAnchor[2] + 4.65],
            target: (c, s) => [s.custom.deskAnchor[0], 1.26, s.custom.deskAnchor[2] + 0.3],
            fov: 38,
            roll: 0.0,
            shake: 0.04, // subtle height-lever drop bump!
          },
          {
            t: 4.05,
            pos: (c, s) => [s.custom.deskAnchor[0] - 0.28, 1.64, s.custom.deskAnchor[2] + 4.50],
            target: (c, s) => [s.custom.deskAnchor[0] + 0.08, 1.30, s.custom.deskAnchor[2] + 0.2],
            fov: 36,
            roll: 0.0,
            shake: 0.0,
          },
        ],
      },
      // SHOT 3 (4.05–8.60s+): Unobstructed Executive Desk Webcam Broadcast Shot!
      // Aligned with @67 deskFrontCam (Z=-15.6 -> -16.25, cleanly ahead of South desk apex Z=-17.35):
      // Foreground = bespoke 3D desk prop on obsidian slab (Y=0.905, Z=-18.35) + holographic ticker;
      // Center = new CEO in Jett's chair wearing quilted leather jacket;
      // Background = glowing 12-Leather-Jacket Glass Vault & hijacked $VRDT ticker crown!
      {
        start: 4.05,
        end: 9.2,
        eval(c, s) {
          const a = s.custom.deskAnchor;
          const total = s.custom.totalElapsed || 4.05;
          const holdTime = Math.max(0, total - 4.05);
          const push = smoothstep(0, 4.4, holdTime);
          const swayX = Math.sin(holdTime * 0.55) * 0.045;
          const swayY = Math.cos(holdTime * 0.42) * 0.020;
          // Marcus leans aggressively closer; Maren/Gideon get stately wide prestige framing
          const zoomBonus = profile.index === 3 ? -0.25 : profile.index === 10 ? 0.25 : 0.0;

          return {
            pos: [
              a[0] - 0.18 + swayX,
              lerp(1.54, 1.48, push) + swayY,
              a[2] + lerp(4.45, 3.88 + zoomBonus, push), // -15.65 -> -16.22 (1.13m clear ahead of South desk apex!)
            ],
            target: [
              a[0] + 0.22, // Rule-of-thirds framing: new CEO center-left, slumped Jett visible right-background!
              lerp(1.16, 1.20, push),
              a[2] - 0.10,
            ],
            fov: lerp(38, 35, push),
            roll: Math.sin(holdTime * 0.35) * 0.004,
            shake: holdTime < 0.18 ? 0.05 * (1 - holdTime / 0.18) : 0,
          };
        },
      },
    ],

    // Secondary WorkLink Jumbotron Broadcast Camera (gives live close-up of the new CEO on the wall!)
    broadcastCamera: [
      {
        start: 0.0,
        end: 4.05,
        keyframes: [
          {
            t: 0.0,
            pos: (c, s) => [s.custom.deskAnchor[0] + 4.4, 2.8, s.custom.deskAnchor[2] + 7.2],
            target: (c, s) => [s.custom.deskAnchor[0], 1.1, s.custom.deskAnchor[2] + 1.5],
            fov: 44,
          },
          {
            t: 4.05,
            pos: (c, s) => [s.custom.deskAnchor[0] + 0.22, 1.62, s.custom.deskAnchor[2] + 4.2],
            target: (c, s) => [s.custom.deskAnchor[0], 1.32, s.custom.deskAnchor[2]],
            fov: 35,
          },
        ],
      },
      {
        start: 4.05,
        end: 9.2,
        eval(c, s) {
          const a = s.custom.deskAnchor;
          const t = s.custom.totalElapsed || 4.05;
          return {
            pos: [a[0] + 0.20 + Math.sin(t * 0.6) * 0.04, 1.60, a[2] + 4.0],
            target: [a[0], 1.34, a[2]],
            fov: 33,
            roll: 0,
            shake: 0,
          };
        },
      },
    ],

    // Dramatic 2.39:1 letterbox bars during collapse/claim, opening slightly during WorkLink broadcast
    letterbox: [
      { t: 0.0, amount: 0.0 },
      { t: 0.35, amount: 0.85, ease: 'outCubic' },
      { t: 3.7, amount: 0.85 },
      { t: 4.25, amount: 0.35, ease: 'inOutCubic' }, // reveals full WorkLink top bar & Rematch dock cleanly!
      { t: 9.2, amount: 0.35 },
    ],

    // Soulslike death hitstop slow-mo -> crisp real-time chair comedy!
    timeScale: [
      { t: 0.0, scale: 0.16 },
      { t: 0.42, scale: 0.22 },
      { t: 1.15, scale: 1.0, ease: 'outCubic' },
      { t: 9.2, scale: 1.0 },
    ],

    // Crisp crimson impact hit-flash (fades cleanly by 0.24s) -> sleek dark prestige vignette
    grade: [
      { t: 0.0, fadeBlack: 0.0, vignette: 0.62, flashColor: '#FF2A4B', flashAlpha: 0.20, emeraldGlitch: 0.0 },
      { t: 0.24, fadeBlack: 0.0, vignette: 0.54, flashColor: '#FF2A4B', flashAlpha: 0.0, emeraldGlitch: fromPhase2 ? 0.35 : 0.0 },
      { t: 1.0, fadeBlack: 0.0, vignette: 0.44, flashColor: profile.accentHex, flashAlpha: 0.0, emeraldGlitch: 0.0 },
      { t: 3.93, fadeBlack: 0.0, vignette: 0.40, flashColor: profile.accentHex, flashAlpha: 0.0, emeraldGlitch: 0.0 }, // the flash strikes, it doesn't creep up from 1.0 on
      { t: 3.98, fadeBlack: 0.0, vignette: 0.40, flashColor: profile.accentHex, flashAlpha: 0.10, emeraldGlitch: 0.0 },
      { t: 4.30, fadeBlack: 0.0, vignette: 0.30, flashColor: profile.accentHex, flashAlpha: 0.0, emeraldGlitch: 0.0 },
      { t: 9.2, fadeBlack: 0.0, vignette: 0.28, flashColor: profile.accentHex, flashAlpha: 0.0, emeraldGlitch: 0.0 },
    ],

    // -----------------------------------------------------------------------
    // TIMED CUES (critical: true cues ALWAYS execute even when skipped!)
    // -----------------------------------------------------------------------
    cues: [
      {
        at: 0.0,
        t: 0.0,
        critical: true,
        id: 'defeat_audio_and_arena_init',
        run(runCtx, state) {
          try { runCtx.audio?.setMusicState?.('defeat_takeover'); } catch {}
          triggerSfx(runCtx, fromPhase2 ? 'p2_powerdown' : 'boss_stagger', { volume: 0.9 });
          triggerSfx(runCtx, 'boss_chair_spin', { volume: 0.75 });
          try { runCtx.arena?.setDefeatMode?.(0.55); } catch {}
          try {
            runCtx.materials?.flashImpact?.(0xff2a4b, 2.2, {
              x: state.custom.deskAnchor[0],
              y: 1.4,
              z: state.custom.deskAnchor[2] + 2.0,
            });
          } catch {}
        },
      },
      {
        at: 0.08,
        t: 0.08,
        critical: false,
        id: 'defeat_boss_gasp',
        run(runCtx) {
          // Exact @90 timing: P1 (3.78s/2.69s) or P2 boss_defeat_p2 (4.37s -> ends @ 4.45s, zero clip before 4.60s!)
          const line = fromPhase2 ? dlg.bossDefeatP2Line : dlg.bossDefeatLine;
          try {
            runCtx.audio?.playVoice?.(line.id, {
              mode: line.mode || (fromPhase2 ? 'p2' : 'normal'),
              priority: 95,
              text: line.text,
              speakerId: 'jett',
              speakerName: 'Jett Mercer',
              speakerRole: fromPhase2 ? 'Overclocked Singularity (Offline)' : 'Former CEO',
              speakerColor: '#4CFF1A',
            });
          } catch {}
        },
      },
      {
        at: 0.25,
        t: 0.25,
        critical: false,
        id: 'defeat_banner_and_boss_gasp',
        run(runCtx) {
          // Soulslike "TRANSITIONED" banner (@80)
          try {
            if (typeof runCtx.overlays?.showDefeatBanner === 'function') {
              runCtx.overlays.showDefeatBanner({
                title: dlg.bannerTitle,
                subtitle: dlg.bannerSubtitle,
                meta: `${dlg.role.toUpperCase()}  •  CHAIR REASSIGNED`,
                durationMs: 2600,
              });
            } else {
              runCtx.overlays?.showBanner?.({
                title: dlg.bannerTitle,
                subtitle: dlg.bannerSubtitle,
                theme: 'defeat',
                accent: dlg.accentColor,
                duration: 2.6,
              });
            }
          } catch {}
          triggerSfx(runCtx, 'ui_phase_banner', { volume: 0.8 });
        },
      },
      {
        at: 1.2,
        t: 1.2,
        critical: false,
        id: 'defeat_fast_rematch_if_seen',
        run(runCtx, state) {
          // Repeat losses unlock the 1-button Rematch Dock early so veterans can retry in <= 2s!
          if (state.alreadySeen) {
            showInteractiveRematchActions(runCtx, state);
          }
        },
      },
      {
        at: 2.55,
        t: 2.55,
        critical: false,
        id: 'defeat_height_lever_hiss',
        run(runCtx) {
          // Pneumatic height-lever bounce SFX!
          triggerSfx(runCtx, 'boss_chair_brake', { volume: 0.72, pitch: 1.15 });
        },
      },
      {
        at: 3.15,
        t: 3.15,
        critical: false,
        id: 'defeat_chair_swivel_whoosh',
        run(runCtx) {
          triggerSfx(runCtx, 'boss_chair_spin', { volume: 0.85, pitch: 1.05 });
          try { runCtx.arena?.setDefeatMode?.(1.0); } catch {}
        },
      },
      {
        at: 3.55,
        t: 3.55,
        critical: false,
        id: 'defeat_prop_slam',
        run(runCtx) {
          triggerSfx(runCtx, 'boss_hit_light', { volume: 0.55, pitch: 1.2 });
        },
      },
      {
        at: 4.05,
        t: 4.05,
        critical: true,
        id: 'defeat_worklink_takeover_switch',
        run(runCtx, state) {
          if (state.custom.worklinkTakenOver) return;
          state.custom.worklinkTakenOver = true;

          // Mute Jett & elevate victorious employee to WorkLink Organizer!
          triggerSfx(runCtx, 'ui_mute_toggle', { volume: 0.85 });
          triggerSfx(runCtx, 'ui_chat_ping', { volume: 0.7 });

          const wl = runCtx.worklink;
          if (wl) {
            try { wl.setMode?.('takeover'); } catch {}
            try { wl.setTakeover?.(dlg.underscoreId, dlg.fullName, profile.newTitle); } catch {}
            try { wl.setPresenter?.(dlg.fullName, profile.newTitle); } catch {}
            try {
              wl.setTranscriptionBanner?.(
                true,
                `Jett Mercer was removed as Organizer  •  ${dlg.fullName} is now the Organizer`
              );
            } catch {}
            try { wl.tiles?.setTakeoverOrganizer?.(dlg.underscoreId); } catch {}
            try { wl.tiles?.reactTiles?.('clap', 5200); } catch {}
            try { wl.chat?.triggerBossDefeated?.(dlg.underscoreId, dlg.speechText); } catch {}
            try { wl.spawnReaction?.(profile.reactions[0] || '👏', 5); } catch {}
          }

          try {
            runCtx.overlays?.setTakeoverRibbon?.(true, {
              id: dlg.underscoreId,
              name: dlg.fullName,
              role: String(profile.role || '').replace(/ ?\([^)]*\)$/, ''),
              accentColor: dlg.accentColor,
            });
          } catch {}

          // Also hijack the REAL 3D North Penthouse $VRDT LED Ticker Crown & In-World Jumbotron (@67)!
          try {
            const z01 = runCtx.arena?.getZone?.('zone-01-exec-desk');
            z01?.hooks?.setStockTickerPulse?.(12.4, profile.tickerText);
            z01?.hooks?.pushChatLine?.(dlg.fullName, dlg.speechText.slice(0, 88), false);
          } catch {}

          // Mirror on EventBus so decoupled listeners (@76, @77, @17) react cleanly
          try {
            runCtx.bus?.emit?.('boss:defeated', {
              winnerId: dlg.underscoreId,
              winnerName: dlg.fullName,
              newTitle: profile.newTitle,
              takeoverLine: dlg.speechText,
              runNumber,
            });
            runCtx.bus?.emit?.('defeat:takeover', {
              winnerId: dlg.underscoreId,
              winnerName: dlg.fullName,
              takeoverLine: dlg.speechText,
            });
          } catch {}
        },
      },
      {
        at: 4.60,
        t: 4.60,
        critical: true,
        id: 'defeat_employee_takeover_speech',
        run(runCtx, state) {
          if (state.custom.speechStarted) return;
          state.custom.speechStarted = true;
          state.custom.speechStartTime = state.custom.totalElapsed;
          state.custom.speaking = true;

          // Play voiced Chair-Takeover announcement (@91, 10.75s..14.77s) with zero Boss clip overlap!
          try {
            if (typeof runCtx.audio?.playVoice === 'function') {
              runCtx.audio.playVoice(dlg.voiceId, {
                mode: 'worklink',
                priority: 90,
                text: dlg.speechText,
                speakerId: dlg.underscoreId,
                speakerName: dlg.fullName,
                speakerRole: profile.newTitle,
                speakerColor: dlg.accentColor,
                onWord: () => {
                  state.custom.wordPulse = 1.0;
                },
                onEnd: () => {
                  state.custom.speaking = false;
                },
              });
            } else {
              runCtx.overlays?.showSubtitle?.({
                speakerName: dlg.fullName,
                speakerRole: profile.newTitle,
                speakerColor: dlg.accentColor,
                text: dlg.speechText,
                duration: profile.speechDurationSec || 12.0,
              });
            }
          } catch {
            try {
              runCtx.overlays?.showSubtitle?.({
                speakerName: dlg.fullName,
                speakerRole: profile.newTitle,
                speakerColor: dlg.accentColor,
                text: dlg.speechText,
                duration: profile.speechDurationSec || 12.0,
              });
            } catch {}
          }
        },
      },
      {
        at: 5.15,
        t: 5.15,
        critical: true,
        id: 'defeat_show_rematch_actions',
        run(runCtx, state) {
          showInteractiveRematchActions(runCtx, state);
        },
      },
      {
        at: 5.65,
        t: 5.65,
        critical: false,
        id: 'defeat_coworker_chat_1',
        run(runCtx) {
          const msg = dlg.chatBurst[0];
          if (!msg) return;
          triggerSfx(runCtx, 'ui_chat_ping', { volume: 0.45 });
          try {
            runCtx.worklink?.chat?.pushMessage?.({
              senderId: msg.speaker,
              senderName: resolveSpeakerDisplayName(msg.speaker, runCtx),
              text: msg.text,
              kind: msg.speaker === 'system' ? 'system' : 'chat',
            });
          } catch {}
          try {
            runCtx.arena?.getZone?.('zone-01-exec-desk')?.hooks?.pushChatLine?.(
              resolveSpeakerDisplayName(msg.speaker, runCtx),
              msg.text,
              false
            );
          } catch {}
          try { runCtx.worklink?.spawnReaction?.(profile.reactions[1] || '🔥', 4); } catch {}
        },
      },
      {
        at: 6.95,
        t: 6.95,
        critical: false,
        id: 'defeat_coworker_chat_2',
        run(runCtx) {
          const msg = dlg.chatBurst[1];
          if (!msg) return;
          triggerSfx(runCtx, 'ui_hand_raise', { volume: 0.45 });
          try {
            runCtx.worklink?.chat?.pushMessage?.({
              senderId: msg.speaker,
              senderName: resolveSpeakerDisplayName(msg.speaker, runCtx),
              text: msg.text,
              kind: msg.speaker === 'system' ? 'system' : 'chat',
            });
          } catch {}
          try { runCtx.worklink?.spawnReaction?.(profile.reactions[2] || '👏', 4); } catch {}
        },
      },
      {
        at: 8.15,
        t: 8.15,
        critical: false,
        id: 'defeat_acting_ceo_continuity_toast',
        run(runCtx) {
          try {
            runCtx.worklink?.chat?.pushMessage?.({
              senderId: 'system',
              senderName: 'WorkLink',
              text: `${dlg.fullName} claimed Jett's jacket and will enter Run #${runNumber + 1} as ACTING CEO.`,
              kind: 'system',
            });
          } catch {}
        },
      },
    ],

    // -----------------------------------------------------------------------
    // LIFECYCLE: onStart, onUpdate, applyFinalState, onEnd
    // -----------------------------------------------------------------------
    onStart(runCtx, state) {
      // Ensure any previous living Defeat tableau is torn down cleanly first
      disposeDefeatScene();

      const deskAnchor = getDeskAnchor(runCtx);
      const lossesToEmp = recordLossToEmployee(dlg.underscoreId);

      // Resolve handles defensively across ALL possible ctx shapes (@5 main.js, @82 sequencer, @2 audit)
      const chair = runCtx.boss?.chair || runCtx.boss?.chairModel || runCtx.chairModel || runCtx.chair || null;
      const bossModelP1 = runCtx.boss?.modelP1 || runCtx.boss?.p1Model || runCtx.modelP1 || runCtx.bossModelP1 || null;
      const bossModelP2 = runCtx.boss?.modelP2 || runCtx.boss?.p2Model || runCtx.modelP2 || runCtx.bossModelP2 || null;
      const empRig = runCtx.employee?.rig || runCtx.employee?.visualRig || runCtx.employeeRig || null;
      const empGroup = empRig?.group || runCtx.employee?.group || runCtx.employee?.mesh || null;

      state.custom = {
        deskAnchor,
        lossesToEmp,
        chair,
        bossModelP1,
        bossModelP2,
        empRig,
        empGroup,
        chairBaseFloorY: fromPhase2 ? -1.25 : 0,
        pistonDropY: 0,
        seatPivot: null,
        chairResetDone: false,
        chairReparented: false,
        chairOrigParent: null,
        chairOrigPos: null,
        chairOrigRot: null,
        p2Reparented: false,
        p2OrigParent: null,
        empSeated: false,
        seatedViaChair: false,
        bossUnseated: false,
        worklinkTakenOver: false,
        speechStarted: false,
        speechStartTime: 4.6,
        speaking: false,
        wordPulse: 0,
        actionsShown: false,
        actionDispatched: false,
        totalElapsed: 0,
        nextIdleReactAt: 11.2,
        jingleDropFired: false,
        easterSwivelTimer: 0,
        easterSwivelDir: 1,
        propsRig: null,
        fallbackDock: null,
        easterKeyCleanup: null,
      };

      // Interactive Post-Defeat Easter Egg (symmetry with @86 Victory swivel!):
      // Press [E] on the living takeover screen to make the new CEO spin 360° smugly in Jett's chair!
      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        const onEasterKey = (e) => {
          if (e.code === 'KeyE' && state.custom.totalElapsed >= 4.2 && state.custom.easterSwivelTimer <= 0.01) {
            state.custom.easterSwivelTimer = 1.25;
            state.custom.easterSwivelDir = -state.custom.easterSwivelDir;
            triggerSfx(runCtx, 'boss_chair_spin', { volume: 0.78, pitch: 1.1 });
            try { runCtx.worklink?.spawnReaction?.(profile.reactions[0] || '👏', 4); } catch {}
            try { runCtx.worklink?.tiles?.reactTiles?.('clap', 2000); } catch {}
          }
        };
        window.addEventListener('keydown', onEasterKey);
        state.custom.easterKeyCleanup = () => window.removeEventListener('keydown', onEasterKey);
      }

      // Spawn procedural 3D props rig (owned by us & transferred cleanly to Living Tableau on exit!)
      if (runCtx.THREE && runCtx.scene) {
        try {
          const propsRig = createDefeatPropsRig(runCtx.THREE, runCtx.scene, {
            profile,
            deskAnchor,
            fromPhase2,
            lossesToEmp,
            runStats: payload.stats || {},
          });
          state.custom.propsRig = propsRig;
        } catch (err) {
          console.error('[scene-defeat] createDefeatPropsRig error:', err);
        }
      }
    },

    onUpdate(dt, evalT, runCtx, state) {
      const c = state.custom;
      c.totalElapsed += dt;
      const t = evalT;
      const total = c.totalElapsed;
      const anchor = c.deskAnchor;

      // Decay word-sync pulse cleanly
      c.wordPulse = Math.max(0, c.wordPulse - dt * 4.5);

      // 1. Boss Collapse Animation (0.0 -> 1.45s, then subtle floor slump idle!)
      const collapseT = smoothstep(0.0, 1.35, t);
      const idleFloorT = Math.max(0, total - 1.45);
      poseBossCollapsed(runCtx, state, collapseT, idleFloorT);

      // 2. Skidding Rimless Glasses across marble (0.08 -> 1.45s)
      if (c.propsRig) {
        c.propsRig.setGlassesSkid(smoothstep(0.08, 1.45, t));
      }

      // 3. Chair Roll/Spin OR Phase-2 Backup Chair Hydraulic Lift (0.0 -> 1.95s)
      if (t < 1.95) {
        c.pistonDropY = 0;
        if (fromPhase2) {
          const liftP = smoothstep(0.45, 1.85, t);
          c.chairBaseFloorY = lerp(-1.25, 0.0, EASE.outCubic(liftP));
          if (c.chair) {
            if (!c.chairResetDone) {
              try { c.chair.resetChair?.(); } catch {}
              c.chairResetDone = true;
            }
            if (c.chair.group) {
              if (!c.chairReparented && runCtx.scene && c.chair.group.parent !== runCtx.scene) {
                c.chairOrigParent = c.chair.group.parent || null;
                c.chairOrigPos = c.chair.group.position ? c.chair.group.position.clone() : null;
                c.chairOrigRot = c.chair.group.rotation ? c.chair.group.rotation.clone() : null;
                try { runCtx.scene.add(c.chair.group); } catch {}
                c.chairReparented = true;
              }
              c.chair.group.visible = true;
              const groundOffsetY = typeof c.chair.groundOffsetY === 'number' ? c.chair.groundOffsetY : 0;
              c.chair.group.position.set(anchor[0], c.chairBaseFloorY - groundOffsetY, anchor[2]);
              c.chair.group.rotation.set(0, lerp(Math.PI * 2.0, Math.PI, liftP), 0);
            }
          }
          c.propsRig?.setBackupLiftProgress?.(liftP);
        } else {
          // P1: Empty executive chair swerves cleanly around the EAST flank of the obsidian desk
          // (avoids solid desk wedges spanning X=-3.3..+3.3, Z=-18.95..-17.35!)
          const rollP = smoothstep(0.0, 1.85, t);
          const u = EASE.outCubic(rollP);
          const inv = 1 - u;
          // Quadratic Bezier: P0=(3.75, -15.6) -> P1=(4.35, -19.8) -> P2=(0.0, -20.1)
          const p0x = anchor[0] + 3.75;
          const p0z = anchor[2] + 4.50;
          const p1x = anchor[0] + 4.35;
          const p1z = anchor[2] + 0.30;
          const p2x = anchor[0];
          const p2z = anchor[2];
          const cx = inv * inv * p0x + 2 * inv * u * p1x + u * u * p2x;
          const cz = inv * inv * p0z + 2 * inv * u * p1z + u * u * p2z;
          c.chairBaseFloorY = 0;
          if (c.chair?.group) {
            if (!c.chairReparented && runCtx.scene && c.chair.group.parent !== runCtx.scene) {
              c.chairOrigParent = c.chair.group.parent || null;
              c.chairOrigPos = c.chair.group.position ? c.chair.group.position.clone() : null;
              c.chairOrigRot = c.chair.group.rotation ? c.chair.group.rotation.clone() : null;
              try { runCtx.scene.add(c.chair.group); } catch {}
              c.chairReparented = true;
            }
            c.chair.group.visible = true;
            const groundOffsetY = typeof c.chair.groundOffsetY === 'number' ? c.chair.groundOffsetY : 0;
            c.chair.group.position.set(cx, -groundOffsetY, cz);
            // Spins 2.5 revolutions coming to rest facing -Z (ready to be claimed!)
            const spinYaw = lerp(0, Math.PI * 5.0, u);
            c.chair.group.rotation.set(0, spinYaw, 0);
            try { c.chair.setVictorySwivel?.(0, 0.06); } catch {}
          }
        }

        // Before employee claims it, keep leather jacket draped cleanly over chair back
        if (c.propsRig && c.chair?.group) {
          c.propsRig.setJacketTransform(
            c.chair.group.position.x,
            c.chairBaseFloorY + 0.94,
            c.chair.group.position.z - 0.14,
            c.chair.group.rotation.y,
            0.08,
            !fromPhase2 || t > 1.2
          );
        }

        // Employee approaches cleanly around the WEST flank of the desk (zero desk pass-through!)
        if (c.empGroup && !c.empSeated) {
          if (!c.empWalkReparented && runCtx.scene && c.empGroup.parent !== runCtx.scene) {
            c.empOrigParent = c.empGroup.parent || null;
            c.empOrigPos = c.empGroup.position ? c.empGroup.position.clone() : null;
            c.empOrigRot = c.empGroup.rotation ? c.empGroup.rotation.clone() : null;
            try { runCtx.scene.add(c.empGroup); } catch {}
            c.empWalkReparented = true;
          }
          const walkP = smoothstep(0.45, 1.9, t);
          const wu = EASE.outCubic(walkP);
          const winv = 1 - wu;
          // Bezier: (-3.85, -16.6) -> (-4.05, -19.9) -> (-0.55, -20.1)
          const ex = winv * winv * (anchor[0] - 3.85) + 2 * winv * wu * (anchor[0] - 4.05) + wu * wu * (anchor[0] - 0.55);
          const ez = winv * winv * (anchor[2] + 3.5) + 2 * winv * wu * (anchor[2] + 0.2) + wu * wu * anchor[2];
          c.empGroup.visible = true;
          c.empGroup.position.set(ex, 0, ez);
          c.empGroup.rotation.set(0, lerp(Math.PI * 0.9, Math.PI * 0.5, wu), 0);
        }
      } else {
        // BEAT 2, 3 & 4 (1.95s+): Employee claims chair, bounces hydraulic piston, swivels 180°, delivers speech & idles!
        c.propsRig?.setBackupLiftProgress?.(1.0);
        c.chairBaseFloorY = 0; // All 5 caster wheels stay 100% flush on the marble floor!

        // Pneumatic height-lever piston compression (2.55 -> 3.15s) — only seatPivot & rider drop!
        let leverDrop = 0;
        if (t >= 2.55 && t < 3.15) {
          const lp = (t - 2.55) / 0.6;
          const dropAmt = Math.min(0.14, (profile.posture.chairDrop || 0.16) * 0.65);
          leverDrop = -dropAmt * Math.sin(lp * Math.PI) * Math.exp(-lp * 1.4) - dropAmt * 0.45 * smoothstep(0, 0.5, lp);
        } else if (t >= 3.15) {
          const dropAmt = Math.min(0.14, (profile.posture.chairDrop || 0.16) * 0.65);
          leverDrop = -dropAmt * 0.45;
        }
        c.pistonDropY = leverDrop;

        // 180° CEO Swivel (3.05 -> 3.98s) with per-employee personality overshoot!
        let chairYaw = Math.PI;
        let recline = profile.posture.recline;
        if (t < 3.05) {
          chairYaw = Math.PI;
          recline = 0.04;
        } else if (t < 4.02) {
          const sp = smoothstep(3.05, 3.98, t);
          const overshoot = profile.posture.swivelOvershoot || 0.08;
          // Smoothly rotate from PI -> 0 with slight spring overshoot on lively employees!
          const springWave = Math.sin(sp * Math.PI) * overshoot * (1 - sp * 0.45);
          chairYaw = lerp(Math.PI, 0, EASE.outCubic(sp)) - springWave;
          recline = lerp(0.04, profile.posture.recline, sp);
        } else {
          // Beat 3 & 4: Living breathing triumphant swivel while speaking & holding poster frame!
          const liveT = Math.max(0, total - 4.02);
          let idleSwing = Math.sin(liveT * 0.95) * (profile.index === 1 || profile.index === 13 ? 0.14 : 0.075);

          // Musical Sync Hit @ 10.0s: right when @89's ironic new-CEO keynote jingle drops after 1s silence!
          if (!c.jingleDropFired && total >= 10.0) {
            c.jingleDropFired = true;
            c.easterSwivelTimer = Math.max(c.easterSwivelTimer, 1.15);
            triggerSfx(runCtx, 'boss_chair_spin', { volume: 0.65, pitch: 1.08 });
            try { runCtx.worklink?.spawnReaction?.('👑', 5); } catch {}
            try { runCtx.worklink?.tiles?.reactTiles?.('clap', 2600); } catch {}
          }

          // Interactive [E] / Jingle 360° celebratory swivel animation!
          if (c.easterSwivelTimer > 0) {
            c.easterSwivelTimer = Math.max(0, c.easterSwivelTimer - dt);
            const u = 1 - c.easterSwivelTimer / 1.25;
            idleSwing += EASE.inOutCubic(clamp(u, 0, 1)) * Math.PI * 2 * c.easterSwivelDir;
          }

          chairYaw = idleSwing;
          recline = profile.posture.recline + Math.sin(liveT * 0.6) * 0.025;
        }

        // Compute dynamic talking gesture amplitude for the FULL measured takeover voice duration (10.75s..14.77s!)
        let talkAmp = 0;
        if (t >= 4.60) {
          const speechAge = total - c.speechStartTime;
          const maxDur = (profile.speechDurationSec || 12.2) + 0.4;
          const activeSpeech = c.speaking && speechAge < maxDur;
          if (activeSpeech) {
            const cadence = 0.38 + 0.36 * Math.abs(Math.sin(speechAge * 7.8)) * Math.abs(Math.cos(speechAge * 2.9));
            talkAmp = clamp(Math.max(cadence, c.wordPulse * 0.95), 0, 1);
          } else {
            // Subtle post-speech nod / idle breathing gestures
            talkAmp = 0.08 + 0.07 * Math.max(0, Math.sin(total * 1.4));
          }
        }

        seatWinnerInChair(runCtx, state, chairYaw, recline, talkAmp);

        // Reveal bespoke 3D desk prop + holographic ticker (3.45 -> 4.15s)
        const propP = smoothstep(3.45, 4.12, t);
        c.propsRig?.setPropReveal?.(propP, total);

        // Blend employee's prestige takeover accent lighting (2.4 -> 4.1s)
        c.propsRig?.setLightingBlend?.(smoothstep(2.4, 4.1, t));

        // Keep WorkLink alive during Beat 4 hold with periodic celebratory coworker reactions!
        if (total >= c.nextIdleReactAt) {
          c.nextIdleReactAt = total + 3.8;
          const emoji = profile.reactions[Math.floor(total) % profile.reactions.length] || '👏';
          try { runCtx.worklink?.spawnReaction?.(emoji, 2); } catch {}
          try { runCtx.worklink?.tiles?.reactTiles?.('clap', 1800); } catch {}
        }
      }
    },

    applyFinalState(runCtx, state) {
      // Guarantees clean final posture & UI state if player skipped mid-scene!
      const c = state.custom;
      c.chairBaseFloorY = 0;
      c.pistonDropY = -Math.min(0.14, (profile.posture.chairDrop || 0.16) * 0.65) * 0.45;
      poseBossCollapsed(runCtx, state, 1.0, 0);
      seatWinnerInChair(runCtx, state, 0, profile.posture.recline, 0.12);
      c.propsRig?.setGlassesSkid?.(1.0);
      c.propsRig?.setBackupLiftProgress?.(1.0);
      c.propsRig?.setPropReveal?.(1.0, c.totalElapsed || 8.6);
      c.propsRig?.setLightingBlend?.(1.0);
      try { runCtx.arena?.setDefeatMode?.(1.0); } catch {}
      showInteractiveRematchActions(runCtx, state);
    },

    onEnd(runCtx, state, { skipped, aborted = false }) {
      const c = state.custom;

      // Full teardown helper that resets chair, piston, boss, employee, props, ribbons & listeners
      const fullRestore = () => {
        if (c.easterKeyCleanup) {
          try { c.easterKeyCleanup(); } catch {}
          c.easterKeyCleanup = null;
        }
        if (c.fallbackDock) {
          try { c.fallbackDock.cleanup(); } catch {}
          c.fallbackDock = null;
        }
        if (c.propsRig) {
          try { c.propsRig.dispose(); } catch {}
          c.propsRig = null;
        }
        if (c.empSeated && c.empGroup) {
          if (c.seatedViaChair && c.chair?.unseatRider) {
            try { c.chair.unseatRider(c.empGroup); } catch {}
          }
          if (c.empOrigParent && c.empGroup.parent !== c.empOrigParent) {
            try { c.empOrigParent.add(c.empGroup); } catch {}
          }
          if (c.empOrigPos && c.empGroup.position) c.empGroup.position.copy(c.empOrigPos);
          if (c.empOrigRot && c.empGroup.rotation) c.empGroup.rotation.copy(c.empOrigRot);
          c.empSeated = false;
        }
        if (c.bossModelP1) {
          try { c.bossModelP1.setSlumped?.(0); } catch {}
          try { c.bossModelP1.setExpression?.('focused'); } catch {}
          if (c.bossUnseated && c.bossOrigParent && c.bossModelP1.group) {
            try { c.bossOrigParent.add(c.bossModelP1.group); } catch {}
          }
          if (c.bossModelP1.group) c.bossModelP1.group.rotation.set(0, 0, 0);
        }
        if (c.bossModelP2) {
          try { c.bossModelP2.setCollapseProgress?.(0); } catch {}
          if (c.p2Reparented && c.p2OrigParent && c.bossModelP2.group) {
            try { c.p2OrigParent.add(c.bossModelP2.group); } catch {}
            c.p2Reparented = false;
          }
        }
        if (c.seatPivot) {
          c.seatPivot.position.y = 0;
        }
        if (c.chair) {
          if (c.chairReparented && c.chairOrigParent && c.chair.group) {
            try { c.chairOrigParent.add(c.chair.group); } catch {}
            if (c.chairOrigPos && c.chair.group.position) c.chair.group.position.copy(c.chairOrigPos);
            if (c.chairOrigRot && c.chair.group.rotation) c.chair.group.rotation.copy(c.chairOrigRot);
            c.chairReparented = false;
          }
          try { c.chair.resetChair?.(); } catch {}
        }
        try { runCtx.arena?.setDefeatMode?.(0); } catch {}
        try { runCtx.worklink?.setTranscriptionBanner?.(false); } catch {}
        try { runCtx.overlays?.setTakeoverRibbon?.(false); } catch {}
        try { runCtx.camera?.releaseCinematicOverride?.(0.25); } catch {}
        if (c.actionDispatched) {
          try { runCtx.menus?.hide?.(); } catch {}
        }
      };

      // If player already triggered Rematch/Practice/Menu, tear down immediately!
      if (c.actionDispatched || aborted) {
        fullRestore();
        return;
      }

      // Otherwise, hand off cleanly to the Post-Defeat Living Chair-Takeover Tableau!
      // Keeps the new CEO vibrantly alive in Jett's chair (finishing their 11-14.8s speech,
      // firing the 10.0s keynote jingle flourish & [E] swivel Easter egg) while the Rematch Dock is up!
      if (skipped) {
        showInteractiveRematchActions(runCtx, state);
      }

      let alive = true;
      let rafId = 0;
      let unsubState = null;
      let unsubCine = null;

      // Also enforce seated Chair-Takeover pose right before each picture (renderer.js calls scene.userData.beforeFrame),
      // so main.js's syncScene (bossAnim.update / empRig.update) can NEVER overwrite the Living Tableau!
      const stageData = runCtx.scene?.userData || null;
      let holdPose = null;
      if (stageData) {
        holdPose = () => {
          if (!alive) return;
          const total = c.totalElapsed;
          const liveT = Math.max(0, total - 4.02);
          let idleSwing = Math.sin(liveT * 0.95) * (profile.index === 1 || profile.index === 13 ? 0.14 : 0.075);
          if (c.easterSwivelTimer > 0) {
            const u = 1 - c.easterSwivelTimer / 1.25;
            idleSwing += EASE.inOutCubic(clamp(u, 0, 1)) * Math.PI * 2 * c.easterSwivelDir;
          }
          const speechAge = total - c.speechStartTime;
          const maxDur = (profile.speechDurationSec || 12.2) + 0.4;
          const activeSpeech = c.speaking && speechAge < maxDur;
          const talkAmp = activeSpeech
            ? clamp(Math.max(0.38 + 0.36 * Math.abs(Math.sin(speechAge * 7.8)), c.wordPulse * 0.95), 0, 1)
            : 0.08 + 0.07 * Math.max(0, Math.sin(total * 1.4));
          seatWinnerInChair(runCtx, state, idleSwing, profile.posture.recline + Math.sin(liveT * 0.6) * 0.025, talkAmp);
          poseBossCollapsed(runCtx, state, 1.0, total);
        };
        stageData.beforeFrame = holdPose;
      }

      const stopTableau = () => {
        if (!alive) return;
        alive = false;
        if (stageData && stageData.beforeFrame === holdPose) stageData.beforeFrame = null;
        if (rafId && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafId);
        if (typeof unsubState === 'function') { try { unsubState(); } catch {} }
        if (typeof unsubCine === 'function') { try { unsubCine(); } catch {} }
        fullRestore();
      };

      // Auto-cleanup whenever game state leaves CINEMATIC_DEFEAT or another cinematic starts!
      if (typeof runCtx.bus?.on === 'function') {
        unsubState = runCtx.bus.on('state:changed', (ev) => {
          const next = ev?.next || ev?.state;
          if (next && next !== 'CINEMATIC_DEFEAT') stopTableau();
        });
        unsubCine = runCtx.bus.on('cinematic:start', (ev) => {
          if (ev?.sceneId && ev.sceneId !== SCENE_IDS.DEFEAT) stopTableau();
        });
      }

      // Lightweight living ambient animation loop (only in real browser with rAF — zero dangling Node handles!)
      if (typeof requestAnimationFrame === 'function') {
        let lastMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
        const tickTableau = (now) => {
          if (!alive) return;
          const dt = clamp((now - lastMs) / 1000, 0.001, 0.05);
          lastMs = now;
          c.totalElapsed += dt;
          c.wordPulse = Math.max(0, c.wordPulse - dt * 4.5);

          const total = c.totalElapsed;
          const liveT = Math.max(0, total - 4.02);
          let idleSwing = Math.sin(liveT * 0.95) * (profile.index === 1 || profile.index === 13 ? 0.14 : 0.075);

          // Musical Sync Hit @ 10.0s: right when @89's ironic new-CEO keynote jingle drops!
          if (!c.jingleDropFired && total >= 10.0) {
            c.jingleDropFired = true;
            c.easterSwivelTimer = Math.max(c.easterSwivelTimer, 1.15);
            triggerSfx(runCtx, 'boss_chair_spin', { volume: 0.65, pitch: 1.08 });
            try { runCtx.worklink?.spawnReaction?.('👑', 5); } catch {}
            try { runCtx.worklink?.tiles?.reactTiles?.('clap', 2600); } catch {}
          }

          if (c.easterSwivelTimer > 0) {
            c.easterSwivelTimer = Math.max(0, c.easterSwivelTimer - dt);
            const u = 1 - c.easterSwivelTimer / 1.25;
            idleSwing += EASE.inOutCubic(clamp(u, 0, 1)) * Math.PI * 2 * c.easterSwivelDir;
          }

          const speechAge = total - c.speechStartTime;
          const maxDur = (profile.speechDurationSec || 12.2) + 0.4;
          const activeSpeech = c.speaking && speechAge < maxDur;
          const talkAmp = activeSpeech
            ? clamp(Math.max(0.38 + 0.36 * Math.abs(Math.sin(speechAge * 7.8)), c.wordPulse * 0.95), 0, 1)
            : 0.08 + 0.07 * Math.max(0, Math.sin(total * 1.4));

          seatWinnerInChair(runCtx, state, idleSwing, profile.posture.recline + Math.sin(liveT * 0.6) * 0.025, talkAmp);
          poseBossCollapsed(runCtx, state, 1.0, total);
          c.propsRig?.setPropReveal?.(1.0, total);

          if (total >= c.nextIdleReactAt) {
            c.nextIdleReactAt = total + 3.8;
            const emoji = profile.reactions[Math.floor(total) % profile.reactions.length] || '👏';
            try { runCtx.worklink?.spawnReaction?.(emoji, 2); } catch {}
            try { runCtx.worklink?.tiles?.reactTiles?.('clap', 1800); } catch {}
          }

          rafId = requestAnimationFrame(tickTableau);
        };
        rafId = requestAnimationFrame(tickTableau);
      }

      _activeDefeatCleanup = stopTableau;
    },
  };
}

/**
 * Multi-scene registration hook consumed by CinematicDirector.loadAllScenes().
 */
export function registerScenes(director) {
  if (!director || typeof director.register !== 'function') return;
  director.register(SCENE_IDS.DEFEAT, createDefeatScene);
}

export default createDefeatScene;
