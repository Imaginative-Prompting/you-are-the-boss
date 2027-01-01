/**
 * Dept 8 (@meeting) Unified AAA UI Integration Hub
 * Owner: Session 75 (Lead @meeting)
 *
 * Fault-tolerantly mounts & cross-wires ALL production UI controllers so `src/main.js`
 * can swap out placeholder fallback UI in a single call with zero crash risk:
 *   - @75 WorkLinkShell          (#worklink-root, z:20)
 *   - @76 MeetingTilesController (mounted inside WorkLinkShell)
 *   - @77 MeetingChatController  (mounted inside WorkLinkShell)
 *   - @78 dialogue.js            (canonical scripts, barks, chat, takeovers)
 *   - @79 MenusController        (#menus-root, z:50)
 *   - @80 OverlaysController     (#overlays-root, z:40)
 *   - @24 BossHUD                (#boss-hud-root, z:10)
 *   - @2  3D North Jumbotron     (jumbotron.bindUI)
 *   - @12 GameRenderer           (30Hz zero-stall GPU broadcast PIP)
 *   - @88 AudioManager           (voice word-timings -> live subtitles + speaker glow)
 *
 * Native ES Module (.js), headless-safe (graceful no-op when `document` is absent).
 */

import { EVENTS } from '../contracts/events.js';
import { createWorkLinkShell, CANONICAL_ROSTER, normalizeWorkLinkId } from './meeting-shell.js';

async function safeImport(specifier, errors) {
  try {
    return await import(specifier);
  } catch (err) {
    errors.push(`[ui-hub:${specifier}] ${err?.message || err}`);
    return null;
  }
}

function safeRun(fn, errors, label) {
  try {
    return fn();
  } catch (err) {
    errors.push(`[ui-hub:${label}] ${err?.message || err}`);
    return null;
  }
}

function normalizeSceneState(raw) {
  const s = String(raw || 'MENU').toUpperCase();
  if (s === 'MENU' || s === 'TITLE' || s === 'PRACTICE_MENU') return 'MENU';
  if (s === 'OPENING' || s === 'CINEMATIC_OPENING') return 'OPENING';
  if (s === 'ENTRANCE' || s === 'EMPLOYEE_ENTRANCE') return 'ENTRANCE';
  if (s === 'FIGHT' || s === 'FIGHTING') return 'FIGHT';
  if (s === 'PHASE2_CINEMA' || s === 'CINEMATIC_PHASE2') return 'PHASE2_CINEMA';
  if (s === 'FINISHER' || s === 'EMPLOYEE_FINISHER') return 'FINISHER';
  if (s === 'VICTORY' || s === 'CINEMATIC_VICTORY') return 'VICTORY';
  if (s === 'DEFEAT' || s === 'CINEMATIC_DEFEAT') return 'DEFEAT';
  if (s === 'PAUSED') return 'PAUSED';
  return s;
}

function resolveEmployeeDisplay(emp) {
  if (!emp) return { id: '', name: '', role: '' };
  const id = normalizeWorkLinkId(emp.id || emp.def?.id || emp);
  const canonical = CANONICAL_ROSTER.find((c) => c.id === id);
  return {
    id,
    name: emp.fullName || emp.def?.fullName || emp.name || emp.def?.name || canonical?.name || id,
    role: emp.role || emp.def?.role || emp.title || emp.def?.title || canonical?.role || 'Employee'
  };
}

/**
 * Mounts & interconnects the complete production Dept 8 + Boss HUD UI stack.
 *
 * @param {Object} opts
 * @param {Object} [opts.roots]       - { worklink, hud, overlays, menus } DOM elements
 * @param {Object} [opts.bus]         - canonical EventBus instance
 * @param {Object} [opts.progression] - @17 progression system
 * @param {Object} [opts.input]       - @13 input system
 * @param {Object} [opts.audio]       - @88 audioManager
 * @param {Object} [opts.renderer]    - @12 GameRenderer
 * @param {Object} [opts.jumbotron]   - @2 createJumbotronWall() API
 * @param {Object} [opts.attacksP1]   - P1 attack registry
 * @param {Object} [opts.attacksP2]   - P2 attack registry
 * @param {Object} [opts.callbacks]   - { startCampaign, startPractice, instantRematch, resume, pause, restartFight, openMenu, toggleInvincible, onSettingsChange, onMenuPreviewChange }
 * @param {string[]} [opts.errors]    - optional shared error collector
 */
export async function mountWorkLinkUI(opts = {}) {
  const errors = Array.isArray(opts.errors) ? opts.errors : [];
  const roots = opts.roots || (typeof document !== 'undefined'
    ? {
        hud: document.getElementById('boss-hud-root') || document.getElementById('hud-layer'),
        worklink: document.getElementById('worklink-root') || document.getElementById('meeting-layer'),
        overlays: document.getElementById('overlays-root') || document.getElementById('overlay-layer'),
        menus: document.getElementById('menus-root') || document.getElementById('menu-layer')
      }
    : {});
  const cb = opts.callbacks || {};
  const bus = opts.bus || null;

  // One small panel at a time in every corner of the fight, and no fight bars before there is a fight
  safeImport('./hud-director.js', errors).then((mod) => safeRun(() => mod?.startHudDirector?.(), errors, 'startHudDirector'));

  // Clear any legacy fallback markup cleanly before mounting production controllers
  if (typeof document !== 'undefined') {
    for (const el of [roots.worklink, roots.hud, roots.overlays, roots.menus]) {
      if (el) el.innerHTML = '';
    }
  }

  // Load all Dept 8 + @24 + @52 modules in parallel with per-module fault isolation
  const [tilesMod, chatMod, dialogueMod, menusMod, overlaysMod, bossHudMod, severanceMod] = await Promise.all([
    safeImport('./meeting-tiles.js', errors),
    safeImport('./meeting-chat.js', errors),
    safeImport('../data/dialogue.js', errors),
    safeImport('./menus.js', errors),
    safeImport('./overlays.js', errors),
    safeImport('../boss/boss-hud.js', errors),
    safeImport('./severance-card.js', errors)
  ]);

  // 1. WorkLink Shell (@75)
  const shell = safeRun(
    () =>
      createWorkLinkShell(roots.worklink || null, {
        initialMode: 'hidden',
        pipVisible: true
      }),
    errors,
    'createWorkLinkShell'
  );

  // 2. Meeting Tiles (@76)
  const tiles = tilesMod
    ? safeRun(() => {
        if (typeof tilesMod.createMeetingTiles === 'function') {
          return tilesMod.createMeetingTiles(null, { layout: 'rail' });
        }
        if (typeof tilesMod.MeetingTilesController === 'function') {
          return new tilesMod.MeetingTilesController(null, { layout: 'rail' });
        }
        return null;
      }, errors, 'createMeetingTiles')
    : null;

  // 3. Meeting Chat (@77)
  const chat = chatMod
    ? safeRun(() => {
        const chatOpts = {
          dialogueSource: dialogueMod || null,
          onUnreadChange: (count) => shell?.setUnreadCount?.(count),
          onToggle: (isOpen) => {
            if (shell && shell.mode === 'combat' && shell.chatDrawerOpen !== isOpen) {
              shell.chatDrawerOpen = Boolean(isOpen);
              if (shell.root) shell.root.dataset.chatOpen = String(shell.chatDrawerOpen);
              shell._updateCssInsets?.();
            }
          }
        };
        if (typeof chatMod.createMeetingChat === 'function') {
          return chatMod.createMeetingChat(chatOpts);
        }
        if (typeof chatMod.MeetingChatController === 'function') {
          return new chatMod.MeetingChatController(chatOpts);
        }
        return null;
      }, errors, 'createMeetingChat')
    : null;

  // 4. Overlays (@80)
  const overlays = overlaysMod
    ? safeRun(() => {
        if (typeof overlaysMod.createOverlaysController === 'function') {
          return overlaysMod.createOverlaysController(roots.overlays || null, { eventBus: null });
        }
        if (typeof overlaysMod.OverlaysController === 'function') {
          return new overlaysMod.OverlaysController(roots.overlays || null, { eventBus: null });
        }
        return null;
      }, errors, 'createOverlaysController')
    : null;

  // 5. Menus (@79)
  const menus = menusMod
    ? safeRun(() => {
        const menuCallbacks = {
          progression: opts.progression || null,
          input: opts.input || null,
          audio: opts.audio || null,
          attacksP1: opts.attacksP1 || null,
          attacksP2: opts.attacksP2 || null,
          meetingTiles: tilesMod || tiles || null,
          onStartRun: (payload = {}) => {
            if (payload.instantRematch && typeof cb.instantRematch === 'function') {
              cb.instantRematch(payload);
            } else {
              cb.startCampaign?.(payload);
            }
          },
          onStartPractice: (payload = {}) => {
            const safePayload =
              payload && typeof payload === 'object'
                ? payload
                : { startPhase: payload === 2 ? 2 : 1 };
            cb.startPractice?.(safePayload);
          },
          onRematch: (payload = {}) => {
            if (typeof cb.instantRematch === 'function') cb.instantRematch(payload);
            else cb.startCampaign?.({ instantRematch: true });
          },
          onResume: () => cb.resume?.(),
          onPause: () => cb.pause?.(),
          isFighting: () => (typeof cb.isFighting === 'function' ? cb.isFighting() : true),
          onRestartFight: (ctx) => {
            if (typeof cb.restartFight === 'function') cb.restartFight(ctx);
            else if (typeof cb.instantRematch === 'function') cb.instantRematch(ctx);
          },
          onQuitToMenu: () => cb.openMenu?.(),
          onPracticeToggleInvincible: (inv) => cb.toggleInvincible?.(inv),
          onSettingsChange: (settings) => cb.onSettingsChange?.(settings),
          onMenuPreviewChange: (preview) => cb.onMenuPreviewChange?.(preview)
        };
        if (typeof menusMod.createMenusController === 'function') {
          return menusMod.createMenusController(roots.menus || null, menuCallbacks);
        }
        if (typeof menusMod.MenusController === 'function') {
          return new menusMod.MenusController(roots.menus || null, menuCallbacks);
        }
        return null;
      }, errors, 'createMenusController')
    : null;

  // 6. Boss HUD (@24)
  const bossHud = bossHudMod
    ? safeRun(() => {
        const hudOpts = {
          root: roots.hud || null,
          container: roots.hud || null,
          bus: null
        };
        if (typeof bossHudMod.createBossHUD === 'function') {
          return bossHudMod.createBossHUD(hudOpts);
        }
        if (typeof bossHudMod.BossHUD === 'function') {
          return new bossHudMod.BossHUD(hudOpts);
        }
        return null;
      }, errors, 'createBossHUD')
    : null;

  // 7. Optional Severance Card & Composure HUD (@52)
  const severanceCard = severanceMod?.createSeveranceCardUI
    ? safeRun(() => severanceMod.createSeveranceCardUI({ bus, mountEl: roots.overlays || document.body }), errors, 'createSeveranceCardUI')
    : null;

  // Cross-wire controllers
  const avatarProvider =
    (typeof tilesMod?.getEmployeeAvatarDataURL === 'function' && tilesMod.getEmployeeAvatarDataURL) ||
    (typeof tiles?.getAvatarDataURL === 'function' && ((id, sz) => tiles.getAvatarDataURL(id, sz))) ||
    null;

  // Portraits are painted once while loading: somebody's first message in a fight used to cost a hitch
  if (avatarProvider) {
    for (const id of Object.keys(tilesMod?.EMPLOYEE_PORTRAITS || {})) {
      safeRun(() => { avatarProvider(id, 64); avatarProvider(id, 48); }, errors, 'avatar');
    }
  }

  if (shell) {
    safeRun(() => shell.attachControllers({ tiles, chat, overlays, menus }), errors, 'shell.attachControllers');
    shell.setCallbacks({
      onLeaveClick: () => {
        if (typeof cb.pause === 'function') cb.pause();
        else menus?.showPause?.();
      },
      onControlsClick: () => {
        if (typeof cb.isFighting !== 'function' || cb.isFighting()) menus?.showControls?.(null, true);
      }
    });
  }

  if (avatarProvider) {
    safeRun(() => chat?.setAvatarProvider?.(avatarProvider), errors, 'chat.setAvatarProvider');
    safeRun(() => overlays?.setAvatarProvider?.(avatarProvider), errors, 'overlays.setAvatarProvider');
  }

  if (dialogueMod && chat?.setDialogueSource) {
    safeRun(() => chat.setDialogueSource(dialogueMod), errors, 'chat.setDialogueSource');
  }

  // Wire @12 renderer 30Hz GPU live broadcast PIP & @2 3D North Jumbotron
  if (opts.renderer && shell) {
    safeRun(() => shell.connectRenderer(opts.renderer), errors, 'shell.connectRenderer');
  }
  if (opts.jumbotron && typeof opts.jumbotron.bindUI === 'function') {
    safeRun(
      () => opts.jumbotron.bindUI({ worklinkShell: shell, meetingTiles: tiles, meetingChat: chat }),
      errors,
      'jumbotron.bindUI'
    );
  }

  // Wire @88 AudioManager voice callbacks -> @80 word-timed subtitles + @75/@76 speaking rings + @77 transcript
  const unsubs = [];
  if (opts.audio && typeof opts.audio.onVoiceLine === 'function') {
    const offVoice = safeRun(
      () =>
        opts.audio.onVoiceLine((evt) => {
          if (!evt) return;
          const speakerId = evt.speakerId || evt.speaker || 'boss';
          const text = evt.text || '';
          if (text && overlays?.showSubtitle) {
            overlays.showSubtitle({
              id: evt.id || evt.voiceId,
              speakerId,
              speaker: evt.speakerName || evt.speaker,
              text,
              wordTimings: evt.words || evt.wordTimings || null,
              durationSec: evt.durationSec || Math.max(2.2, text.length * 0.055)
            });
          }
          const isBoss = /^(boss|jett|mercer)$/i.test(String(speakerId));
          if (isBoss) {
            shell?.setBossSpeaking?.(true, (evt.durationSec || 2.8) * 1000);
          } else {
            const norm = normalizeWorkLinkId(speakerId);
            if (norm) {
              tiles?.setSpeaking?.(norm, true);
              setTimeout(() => tiles?.setSpeaking?.(norm, false), (evt.durationSec || 2.4) * 1000);
            }
          }
          if (text && chat?.triggerSubtitleTranscript) {
            chat.triggerSubtitleTranscript(evt.speakerName || (isBoss ? 'Jett Mercer' : speakerId), text, speakerId);
          }
        }),
      errors,
      'audio.onVoiceLine'
    );
    if (typeof offVoice === 'function') unsubs.push(offVoice);
  }

  // Bind canonical EventBus once across all controllers
  if (bus) {
    safeRun(() => shell?.bindEventBus?.(bus), errors, 'shell.bindEventBus');
    safeRun(() => overlays?.bindEventBus?.(bus), errors, 'overlays.bindEventBus');
    safeRun(() => menus?.bindEventBus?.(bus), errors, 'menus.bindEventBus');
    safeRun(() => bossHud?.bindEventBus?.(bus), errors, 'bossHud.bindEventBus');
  }

  // Live state tracker so update(sim, dt) only pushes transitions once
  let lastSceneState = '';
  let lastEmpId = '';
  let lastPhase = 1;
  let lastInputMode = 'kbm';
  let lastPractice = null;
  let activeCinematicOverride = false;

  const hub = {
    shell,
    tiles,
    chat,
    dialogue: dialogueMod,
    menus,
    overlays,
    bossHud,
    severanceCard,
    errors,

    /** Pass directly to `initCinematics({ ...hub.getCinematicsHandles(), ... })` */
    getCinematicsHandles() {
      return {
        worklink: shell,
        meetingShell: shell,
        meetingTiles: tiles,
        meetingChat: chat,
        overlays,
        menus,
        dialogue: dialogueMod
      };
    },

    /** Attach late-initialized renderer or 3D jumbotron after boot */
    connectRenderer(renderer) {
      if (renderer && shell) safeRun(() => shell.connectRenderer(renderer), errors, 'connectRenderer');
    },

    connectJumbotron(jumbotron) {
      if (jumbotron && typeof jumbotron.bindUI === 'function') {
        safeRun(
          () => jumbotron.bindUI({ worklinkShell: shell, meetingTiles: tiles, meetingChat: chat }),
          errors,
          'connectJumbotron'
        );
      }
    },

    setCinematicActive(active) {
      activeCinematicOverride = Boolean(active);
      if (bossHud?.setVisible) {
        bossHud.setVisible(!activeCinematicOverride && lastSceneState === 'FIGHT');
      }
    },

    setMode(mode) {
      shell?.setMode?.(mode);
      overlays?.setMode?.(mode === 'combat' ? 'combat' : 'cinematic');
    },

    /** Drop-in compatibility with src/main.js sim.onCallout */
    showCallout(text, color = '#00f080', duration = 1.6) {
      if (!text) return;
      if (overlays?.showBanner && duration >= 2.0) {
        overlays.showBanner({
          title: String(text),
          variant: color === '#ff3b5c' ? 'defeat' : 'phase',
          durationSec: duration
        });
      } else if (overlays?.showCallout) {
        overlays.showCallout('custom', String(text), '');
      }
    },

    /** Drop-in compatibility with src/main.js sim.onChat */
    pushChat(sender, text, _accent = '#7b83eb') {
      shell?.postChat?.(sender, text, 'chat');
    },

    /** Per-frame sync with IntegratedGameController / GameEngine */
    update(sim, dt = 1 / 60, extras = {}) {
      const clampedDt = Math.max(0, Math.min(dt || 0, 0.1));

      if (sim) {
        const sceneState = normalizeSceneState(sim.state || sim.sceneState || 'MENU');
        const boss = sim.boss || {};
        const emp = sim.employee || null;
        const empInfo = resolveEmployeeDisplay(emp);
        const phase = boss.phase === 2 ? 2 : 1;
        const practice = Boolean(sim.practice || sim.mode === 'PRACTICE');
        const inputMode = extras.inputMode || extras.inputSnapshot?.device || sim.inputMode || sim.lastInputDevice || 'kbm';

        if (inputMode !== lastInputMode) {
          lastInputMode = inputMode;
          menus?.setInputMode?.(inputMode);
          overlays?.setInputMode?.(inputMode);
          bossHud?.setInputMode?.(inputMode, false);
        }

        if (practice !== lastPractice) {
          lastPractice = practice;
          overlays?.setPracticeBadge?.(practice);
        }

        if (sceneState !== lastSceneState) {
          lastSceneState = sceneState;

          if (!activeCinematicOverride) {
            if (sceneState === 'MENU' || sceneState === 'TITLE') {
              shell?.setMode?.('hidden');
              bossHud?.setVisible?.(false);
              overlays?.hideEndOverlay?.();
              overlays?.hideBanner?.();
              overlays?.hideChallengerPlate?.();
              overlays?.clearSubtitles?.();
              overlays?.setMode?.('menu');
              menus?.showMainMenu?.();
            } else if (sceneState === 'OPENING') {
              menus?.hide?.();
              bossHud?.setVisible?.(false);
              overlays?.hideChallengerPlate?.();
              overlays?.hideBanner?.();
              overlays?.setMode?.('cinematic');
              shell?.setMode?.('opening');
            } else if (sceneState === 'PAUSED') {
              bossHud?.setVisible?.(false);
              menus?.setFightContext?.({
                mode: practice || sim.runConfig?.practice ? 'PRACTICE' : 'CAMPAIGN',
                runNumber: sim.runConfig?.runNumber || 1,
                phase,
                employeeId: empInfo.id,
                employeeName: empInfo.name,
                employeeRole: empInfo.role,
                invincible: Boolean(boss.invincible),
                inCombat: true
              });
              if (!menus?.isOpen?.()) menus?.showPause?.();
            } else if (sceneState === 'VICTORY') {
              menus?.hide?.();
              bossHud?.setVisible?.(false);
              overlays?.hideChallengerPlate?.();
              overlays?.clearSubtitles?.();
              overlays?.setMode?.('cinematic');
              shell?.setSoloVictory?.();
              overlays?.showVictoryOverlay?.(
                {
                  runNumber: sim.runConfig?.runNumber || 1,
                  defeatedCount: sim.roster?.length || 10,
                  elapsedSec: Math.floor(shell?.elapsedSec || 0)
                },
                {
                  onRematch: () => cb.startCampaign?.({ nextQuarter: true }),
                  onPractice: () => menus?.showPractice?.(),
                  onMenu: () => cb.openMenu?.()
                }
              );
            } else if (sceneState === 'DEFEAT') {
              menus?.hide?.();
              bossHud?.setVisible?.(false);
              overlays?.hideChallengerPlate?.();
              overlays?.clearSubtitles?.();
              overlays?.setMode?.('cinematic');
              const takeoverLine =
                emp?.def?.dialogue?.defeatBossLine ||
                'Effective immediately, we are restructuring executive leadership.';
              shell?.setTakeover?.(empInfo.id, empInfo.name, 'Acting CEO', takeoverLine);
              overlays?.showDefeatOverlay?.(
                {
                  killerId: empInfo.id,
                  killerName: empInfo.name,
                  killerRole: empInfo.role,
                  takeoverLine,
                  runNumber: sim.runConfig?.runNumber || 1
                },
                {
                  onRematch: () => cb.instantRematch?.(),
                  onPractice: () => menus?.showPractice?.({ opponentId: empInfo.id }),
                  onMenu: () => cb.openMenu?.()
                }
              );
            } else {
              // FIGHT / ENTRANCE / PHASE2_CINEMA / FINISHER
              menus?.hide?.();
              overlays?.hideEndOverlay?.();
              overlays?.setMode?.('combat');
              shell?.setMode?.('combat');
              bossHud?.setVisible?.(sceneState === 'FIGHT' || sceneState === 'ENTRANCE');
            }
          }
        }

        if (empInfo.id && empInfo.id !== lastEmpId && (sceneState === 'FIGHT' || sceneState === 'ENTRANCE')) {
          lastEmpId = empInfo.id;
          const nextIdx = (sim.waveIndex ?? sim.empIndex ?? 0) + 1;
          const nextEmp = Array.isArray(sim.roster) ? sim.roster[nextIdx] : null;
          shell?.setActiveFighter?.(empInfo.id, nextEmp ? normalizeWorkLinkId(nextEmp.id) : null);
          if (sceneState === 'FIGHT') {
            overlays?.showChallengerPlate?.({
              id: empInfo.id,
              name: empInfo.name,
              role: empInfo.role,
              tenure: emp?.def?.tenure || ''
            });
          }
        }

        if (phase !== lastPhase) {
          lastPhase = phase;
          overlays?.setPhase?.(phase);
          if (phase === 2) {
            // Chat burst and title banner belong to the scene; this only keeps the meeting in the right state.
            shell?.setBossPhase?.(2);
          } else if (phase === 1) {
            shell?.setBossPhase?.(1);
          }
        }

        if (bossHud?.update && (sceneState === 'FIGHT' || sceneState === 'ENTRANCE' || sceneState === 'FINISHER')) {
          safeRun(
            () =>
              bossHud.update(clampedDt, {
                boss,
                employee: emp,
                sim,
                defeatedIds: sim?.defeatedIds,
                totalEmployees: sim?.roster?.length || undefined,
                phase,
                practice,
                inputMode,
                gameState: sceneState,
                inputSnapshot: extras.inputSnapshot || null
              }, extras.camera || null),
            errors,
            'bossHud.update'
          );
        }
      }

      safeRun(() => shell?.update?.(clampedDt), errors, 'shell.update');
      safeRun(() => overlays?.update?.(clampedDt), errors, 'overlays.update');
    },

    getTelemetry() {
      return {
        shell: shell?.getTelemetry?.() || null,
        activeMenu: menus?.getActiveScreen?.() || 'none',
        tilesAlive: tiles?.getAliveCount?.() ?? shell?.aliveCount ?? 0,
        errorsCount: errors.length
      };
    },

    destroy() {
      for (const off of unsubs) {
        try { off(); } catch (_) {}
      }
      safeRun(() => shell?.destroy?.(), errors, 'shell.destroy');
      safeRun(() => overlays?.destroy?.(), errors, 'overlays.destroy');
      safeRun(() => menus?.destroy?.(), errors, 'menus.destroy');
      safeRun(() => bossHud?.destroy?.(), errors, 'bossHud.destroy');
      safeRun(() => severanceCard?.destroy?.(), errors, 'severanceCard.destroy');
    }
  };

  return hub;
}

export default mountWorkLinkUI;
