/**
 * CANONICAL STUDIO EXTRAS HUB — Single-Entrypoint Fault-Tolerant Orchestrator
 * ----------------------------------------------------------------------------
 * Owner: Session 7 (@research), locked by @1 & @4 as the ONE canonical drop-in
 * orchestrator called by @5 (src/main.js). Singleton-guarded (ZERO double-mount!).
 *
 * Fault-tolerantly loads, cross-wires, steps, and renders ALL studio bonus AAA systems
 * inside isolated try/catch guards (a bug or missing optional module NEVER crashes main.js):
 *
 *  1. @9  MarketShowmanshipEngine + MarketHud + KeynoteDeck (+ $VRDT -> inworldGraphics sync)
 *  2. @3  CombatFeelDirector (Hitstop/Slow-Mo, Roll-Catch Readability, Gamepad Rumble)
 *  3. @6  AttackSynergyEngine + SynergyVfxRenderer + SynergyToastHUD
 *  4. @7  WorkLink Organizer Privileges + OrganizerBar ([1] Mute All, [2] Share Slide, [3] ● REC)
 *  5. @8  KeynoteDirector + KeynoteOverlay ([T] Keynote Taunt, [F3] Practice X-Ray, Post-Mortem)
 *  6. @10 RunMutatorDirector + RunMutatorsVFX + SpeedrunMutatorHUD (Run 1-10+ Twists & Kyle Timer)
 *  7. @10 CareerEchoesSystem + CareerEchoesVFX (Death Echoes, 5 Leather Jackets, 4 Desk Trophies)
 *  8. @62 ComplianceAuditDirector + ComplianceOverlay (Exhibit A/B/C Audit Ledger & Q4 Grade)
 *  9. @13 InputTrainerOverlay + SecretInputReactor (Live Hold-Delay Trainer & Chair-Spin Secrets)
 * 10. @14 InstantReplayEngine (12Hz Highlight Ring-Buffer for KO/Phase2/Roll-Catch Replays [F8])
 * 11. @18 RuntimeGuard + PhotoModeController ([F9] Poster Photo Mode) & optional @93 Acoustics
 * 12. @63 FacilitiesGridSystem + FacilitiesInvoiceHud (480V Brownout, Hank Fresh-Wax & [I] Receipt)
 * 13. @17 PracticeLabEngine + PracticeLabHUD (Executive Practice Dojo, 5 Drills & Career Delta)
 * 14. @59 MeetingRecapEngine + MeetingRecapDrawer ([M] 1:1 WorkLink Transcript & Action Items)
 * 15. @56 WorkLinkPollsEngine + WorkLinkPollsHud (Live Meeting Polls & 13 T5T Offboarding Stunts)
 * 16. @99 OnboardingCoach ([F2] Run-1 Reactive Teleprompter & 12-Move Mastery Checklist)
 * 17. @53 EmployeeCombatFX + @60 GideonSpectacleVFX + EmployeeDeployablesVFX (3D Combat Readability)
 *
 * Pure ES2022 module (ZERO top-level Three.js or DOM imports — Node 24 & Browser safe!).
 */

import { EVENTS, GAME_STATE } from '../contracts/index.js';

async function safeMod(relPath, label, errors, optionalMissingOk = true) {
  try {
    return await import(relPath);
  } catch (err) {
    const msg = err?.message || String(err);
    const isMissing =
      msg.includes('ERR_MODULE_NOT_FOUND') ||
      msg.includes('Cannot find module') ||
      msg.includes('Failed to fetch') ||
      msg.includes('404');
    if (!isMissing || !optionalMissingOk) {
      const full = `[ExtrasHub:${label}] ${msg}`;
      if (errors) errors.push(full);
      if (typeof console !== 'undefined' && console.warn) console.warn(full);
    }
    return null;
  }
}

function safeRun(fn, label, errors) {
  if (typeof fn !== 'function') return undefined;
  try {
    return fn();
  } catch (err) {
    const msg = `[ExtrasHub:${label}] ${err?.message || String(err)}`;
    if (errors && !errors.includes(msg)) {
      errors.push(msg);
      if (errors.length > 80) errors.shift();
      if (typeof console !== 'undefined' && console.warn) console.warn(msg);
    }
    return undefined;
  }
}

/**
 * Create (or return existing singleton) and cross-wire all studio AAA bonus systems.
 *
 * @param {object} ctx
 * @param {any} [ctx.bus] - Canonical EventBus (defaults to ctx.sim?.bus)
 * @param {any} [ctx.sim] - GameEngine / VerticalSliceSim (alias: ctx.engine)
 * @param {any} [ctx.engine] - Alias for ctx.sim
 * @param {any} [ctx.THREE] - Three.js namespace (optional; omitted in Node headless)
 * @param {any} [ctx.scene] - THREE.Scene (optional)
 * @param {HTMLCanvasElement | null} [ctx.canvas] - WebGL canvas for Photo Mode / Instant Replay
 * @param {any} [ctx.cameraSystem] - @14 CameraSystem (alias: ctx.camera)
 * @param {any} [ctx.input] - @13 InputManager (optional)
 * @param {any} [ctx.bossAnim] - @23 BossAnimator (optional)
 * @param {any} [ctx.worklinkShell] - @75 WorkLinkShell (optional)
 * @param {any} [ctx.worklinkLearning] - @51 WorkLinkLearning (defaults to sim?.worklinkLearner)
 * @param {any} [ctx.inworldGraphics] - @81 InworldGraphics (for live $VRDT 3D desk monitors)
 * @param {any} [ctx.progression] - @17 Progression (for Run 1-10+ plan & echoes)
 * @param {() => any} [ctx.bossP1RootGetter] - Getter for Jett Mercer P1 root (alias: ctx.getBossP1Root)
 * @param {(frozen: boolean) => void} [ctx.onPhotoFreezeChange] - Callback when Photo Mode toggles freeze
 * @param {boolean} [ctx.headless] - Force headless mode (skips DOM/3D mounts)
 * @param {boolean} [ctx.forceNew] - Bypass browser singleton guard (for tests)
 */
export async function createExtrasHub(ctx = {}) {
  const isBrowser = !ctx.headless && typeof window !== 'undefined' && typeof document !== 'undefined';

  // Singleton guard in browser so main.js can never accidentally double-mount HUDs!
  if (isBrowser && !ctx.forceNew && window.__EXTRAS__ && !window.__EXTRAS__.__destroyed) {
    return window.__EXTRAS__;
  }

  const sim = ctx.sim || ctx.engine || null;
  const bus = ctx.bus || sim?.bus || null;
  const cameraSystem = ctx.cameraSystem || ctx.camera || null;
  const getBossP1Root =
    typeof ctx.bossP1RootGetter === 'function'
      ? ctx.bossP1RootGetter
      : typeof ctx.getBossP1Root === 'function'
        ? ctx.getBossP1Root
        : () => null;

  const errors = [];
  const loaded = [];
  const unsubs = [];

  const getLearning = () => ctx.worklinkLearning || sim?.worklinkLearner || null;
  const getRunNumber = () => Number(sim?.runConfig?.runNumber ?? sim?.runNumber ?? ctx.runNumber ?? 1);
  const getStateName = () => sim?.state || GAME_STATE.MENU;
  const isInCombat = () => {
    const s = getStateName();
    return s === GAME_STATE.FIGHTING || s === 'FIGHT';
  };
  const getLiveSnapshot = () => {
    const dev = sim?.lastInputDevice || 'kbm';
    return {
      state: getStateName(),
      gameState: getStateName(),
      practice: Boolean(sim?.runConfig?.practice ?? ctx.practiceMode),
      runNumber: getRunNumber(),
      simTime: sim?.simTime ?? 0,
      boss: sim?.boss || null,
      employee: sim?.employee || null,
      learning: sim?.learning || getLearning() || null,
      device: dev,
      inputDevice: dev,
    };
  };

  // ---------------------------------------------------------------------------
  // 1. Parallel fault-tolerant import of all pure-sim & optional modules
  // ---------------------------------------------------------------------------
  const [
    marketMod,
    feelMod,
    synergyMod,
    organizerMod,
    keynoteMod,
    mutatorMod,
    echoesMod,
    complianceMod,
    secretInputMod,
    facilitiesMod,
    practiceLabMod,
    meetingRecapMod,
    pollsMod,
    severanceRelicsMod,
    acousticsMod,
  ] = await Promise.all([
    safeMod('./market-engine.js', 'market-engine', errors),
    safeMod('./combat-feel-director.js', 'combat-feel-director', errors),
    safeMod('./attack-synergies.js', 'attack-synergies', errors),
    safeMod('./organizer-privileges.js', 'organizer-privileges', errors),
    safeMod('./keynote-director.js', 'keynote-director', errors),
    safeMod('./run-mutator-director.js', 'run-mutator-director', errors),
    safeMod('./career-echoes.js', 'career-echoes', errors),
    safeMod('./compliance-audit-director.js', 'compliance-audit-director', errors),
    safeMod('../core/secret-inputs.js', 'secret-inputs', errors),
    safeMod('./facilities-grid.js', 'facilities-grid', errors),
    safeMod('./practice-lab.js', 'practice-lab', errors),
    safeMod('./meeting-recap.js', 'meeting-recap', errors),
    safeMod('./worklink-polls.js', 'worklink-polls', errors),
    safeMod('./severance-relics.js', 'severance-relics', errors),
    isBrowser ? safeMod('../audio/penthouse-acoustics.js', 'penthouse-acoustics', errors, true) : null,
  ]);

  // ---------------------------------------------------------------------------
  // 2. Instantiate Pure-Sim Engines (100% Headless Node 24 + Browser safe)
  // ---------------------------------------------------------------------------

  // #1 @9 MarketShowmanshipEngine (instantiated first so @6/@7/@8/@62 can send shocks!)
  let marketEngine = null;
  if (marketMod?.createMarketEngine || marketMod?.MarketShowmanshipEngine) {
    marketEngine = safeRun(
      () => {
        const factory =
          marketMod.createMarketEngine || ((b, o) => new marketMod.MarketShowmanshipEngine(b, o));
        return factory(bus, {
          runNumber: getRunNumber(),
          practiceMode: Boolean(sim?.runConfig?.practice ?? ctx.practiceMode),
        });
      },
      'init:marketEngine',
      errors
    );
    if (marketEngine) {
      loaded.push('marketEngine');
      if (isBrowser) window.__MARKET__ = marketEngine;
      // Forward live $VRDT stock updates into @81 inworldGraphics (3D curved North desk OLEDs)
      if (bus?.on && ctx.inworldGraphics) {
        unsubs.push(
          bus.on('market:update', (payload) => {
            if (typeof ctx.inworldGraphics.setStockState === 'function') {
              ctx.inworldGraphics.setStockState(payload);
            } else if (ctx.inworldGraphics.stockMain?.setPrice && payload?.price) {
              ctx.inworldGraphics.stockMain.setPrice(payload.price, payload.deltaPct);
            }
          })
        );
      }
    }
  }

  // #2 @3 CombatFeelDirector
  let combatFeel = null;
  if (feelMod?.createCombatFeelDirector || feelMod?.CombatFeelDirector) {
    combatFeel = safeRun(
      () => {
        const factory =
          feelMod.createCombatFeelDirector || ((o) => new feelMod.CombatFeelDirector(o));
        return factory({
          bus,
          camera: cameraSystem,
          bossAnim: ctx.bossAnim || null,
          hapticsEnabled: isBrowser,
        });
      },
      'init:combatFeel',
      errors
    );
    if (combatFeel) loaded.push('combatFeel');
  }

  // #3 @6 AttackSynergyEngine
  let attackSynergies = null;
  if (synergyMod?.createAttackSynergyEngine || synergyMod?.AttackSynergyEngine) {
    attackSynergies = safeRun(
      () =>
        synergyMod.createAttackSynergyEngine
          ? synergyMod.createAttackSynergyEngine({})
          : new synergyMod.AttackSynergyEngine({}),
      'init:attackSynergies',
      errors
    );
    if (attackSynergies && bus) {
      safeRun(
        () =>
          attackSynergies.attachEventBus(bus, {
            damageEmployee: (amount) => {
              const e = sim?.employee;
              if (e && e.hp > 0 && amount > 0) e.hp = Math.max(1, e.hp - amount);
            },
            coolBossHeat: (amount) => {
              const b = sim?.boss;
              if (b && typeof b.heat === 'number' && amount > 0) b.heat = Math.max(0, b.heat - amount);
            },
            grantBossOverclock: (amount) => {
              const b = sim?.boss;
              if (b && typeof b.overclock === 'number' && amount > 0) {
                b.overclock = Math.min(100, b.overclock + amount);
              }
            },
            onSynergyTriggered: (rec) => {
              if (marketEngine?.applyExternalShock && rec) {
                marketEngine.applyExternalShock(
                  0.14,
                  `SYNERGY DETECTED: ${rec.name || rec.id}`,
                  'bullish',
                  'SYNERGY',
                  20
                );
              }
            },
          }),
        'attach:attackSynergies',
        errors
      );
      loaded.push('attackSynergies');
    }
  }

  // #4 @7 WorkLink Organizer Privileges
  let organizer = null;
  if (organizerMod?.createOrganizerPrivileges) {
    organizer = safeRun(
      () =>
        organizerMod.createOrganizerPrivileges({
          eventBus: bus,
          worklinkLearning: getLearning(),
          marketEngine,
          getContext: () => ({
            simTime: sim?.simTime ?? 0,
            runNumber: getRunNumber(),
            gameState: getStateName(),
            boss: sim?.boss || null,
            employee: sim?.employee || null,
            watchingNames: Array.isArray(sim?.roster)
              ? sim.roster
                  .filter((r) => r.id !== sim?.employee?.id && !(sim?.defeatedIds || []).includes(r.id))
                  .map((r) => r.name)
              : [],
          }),
        }),
      'init:organizer',
      errors
    );
    if (organizer) loaded.push('organizer');
  }

  // #6 @10 RunMutatorDirector
  let runMutators = null;
  if (mutatorMod?.RunMutatorDirector) {
    runMutators = safeRun(
      () =>
        new mutatorMod.RunMutatorDirector({
          eventBus: bus,
          progression: ctx.progression || null,
          worklinkLearning: getLearning(),
        }),
      'init:runMutators',
      errors
    );
    if (runMutators) {
      const plan = safeRun(() => ctx.progression?.getRunPlan?.(), 'plan:runMutators', errors) || {
        runNumber: getRunNumber(),
        isPractice: Boolean(sim?.runConfig?.practice ?? ctx.practiceMode),
      };
      safeRun(() => runMutators.resetRun(plan), 'reset:runMutators', errors);
      if (bus?.on) {
        unsubs.push(
          bus.on(EVENTS.RUN_STARTED, (p) => {
            const nextPlan = ctx.progression?.getRunPlan?.() || {
              runNumber: Number(p?.runNumber ?? getRunNumber()),
              isPractice: Boolean(p?.practice),
            };
            safeRun(() => runMutators.resetRun(nextPlan), 'event:runMutators.resetRun', errors);
          })
        );
        unsubs.push(
          bus.on(EVENTS.WAVE_STARTED, (p) => {
            const emp = p?.employee || sim?.employee;
            if (emp && typeof runMutators.startFight === 'function') {
              safeRun(
                () =>
                  runMutators.startFight({
                    id: emp.id,
                    name: emp.name,
                    index: emp.index ?? emp.order,
                    role: emp.role || emp.title,
                  }),
                'event:runMutators.startFight',
                errors
              );
            }
          })
        );
      }
      loaded.push('runMutators');
    }
  }

  // #7 @10 CareerEchoesSystem (Exit Interview Death Echoes, 5 Leather Jackets, 4 Desk Trophies)
  let careerEchoes = null;
  if (echoesMod?.CareerEchoesSystem) {
    careerEchoes = safeRun(
      () =>
        new echoesMod.CareerEchoesSystem({
          eventBus: bus,
          progression: ctx.progression || null,
        }),
      'init:careerEchoes',
      errors
    );
    if (careerEchoes) loaded.push('careerEchoes');
  }

  // #8 @62 ComplianceAuditDirector
  let complianceAudit = null;
  if (complianceMod?.createComplianceAuditDirector || complianceMod?.ComplianceAuditDirector) {
    complianceAudit = safeRun(
      () => {
        const dir = complianceMod.createComplianceAuditDirector
          ? complianceMod.createComplianceAuditDirector({})
          : new complianceMod.ComplianceAuditDirector({});
        if (bus && typeof dir.attach === 'function') dir.attach(bus);
        return dir;
      },
      'init:complianceAudit',
      errors
    );
    if (complianceAudit) loaded.push('complianceAudit');
  }

  // #9 @13 SecretInputReactor
  let secretInputs = null;
  if (secretInputMod?.SecretInputReactor) {
    secretInputs = safeRun(
      () =>
        new secretInputMod.SecretInputReactor({
          eventBus: bus,
          input: ctx.input || null,
          autoAttach: isBrowser,
        }),
      'init:secretInputs',
      errors
    );
    if (secretInputs) loaded.push('secretInputs');
  }

  // #12 @63 FacilitiesGridSystem (480V Penthouse Power Grid, Brownout & Fresh-Wax Physics)
  let facilitiesGrid = null;
  if (facilitiesMod?.createFacilitiesGrid || facilitiesMod?.FacilitiesGridSystem) {
    facilitiesGrid = safeRun(
      () => {
        const factory =
          facilitiesMod.createFacilitiesGrid || ((o) => new facilitiesMod.FacilitiesGridSystem(o));
        return factory({
          eventBus: bus,
          marketEngine,
          runNumber: getRunNumber(),
        });
      },
      'init:facilitiesGrid',
      errors
    );
    if (facilitiesGrid) loaded.push('facilitiesGrid');
  }

  // #13 @17 PracticeLabEngine (Executive Practice Dojo, 5 Drills & Hit/Miss Clarity)
  let practiceLab = null;
  if (practiceLabMod?.createPracticeLab || practiceLabMod?.PracticeLabEngine) {
    practiceLab = safeRun(
      () => {
        const factory =
          practiceLabMod.createPracticeLab || ((o) => new practiceLabMod.PracticeLabEngine(o));
        return factory({
          bus,
          progression: ctx.progression || null,
          sim,
        });
      },
      'init:practiceLab',
      errors
    );
    if (practiceLab) loaded.push('practiceLab');
  }

  // #14 @59 MeetingRecapEngine (1:1 WorkLink Transcript, Secret Action Items & Call Intel Recap)
  let meetingRecap = null;
  if (meetingRecapMod?.createMeetingRecapEngine || meetingRecapMod?.MeetingRecapEngine) {
    meetingRecap = safeRun(
      () => {
        const factory =
          meetingRecapMod.createMeetingRecapEngine || ((o) => new meetingRecapMod.MeetingRecapEngine(o));
        return factory({
          bus,
          worklinkLearning: getLearning(),
          progression: ctx.progression || null,
          getSnapshot: getLiveSnapshot,
        });
      },
      'init:meetingRecap',
      errors
    );
    if (meetingRecap) loaded.push('meetingRecap');
  }

  // #15 @56 WorkLinkPollsEngine (Live Meeting Polls + 13 T5T Offboarding Stunts)
  let worklinkPolls = null;
  if (pollsMod?.createWorkLinkPollsEngine || pollsMod?.WorkLinkPollsEngine) {
    worklinkPolls = safeRun(
      () => {
        const factory =
          pollsMod.createWorkLinkPollsEngine || ((o) => new pollsMod.WorkLinkPollsEngine(o));
        const eng = factory({
          persist: isBrowser,
          practiceMode: Boolean(sim?.runConfig?.practice ?? ctx.practiceMode),
        });
        if (bus && typeof eng.attachEventBus === 'function') eng.attachEventBus(bus);
        return eng;
      },
      'init:worklinkPolls',
      errors
    );
    if (worklinkPolls) loaded.push('worklinkPolls');
  }

  // #16 SeveranceRelicDirector (Dropped Employee Relic Pickups & Trophies)
  let severanceRelics = null;
  if (severanceRelicsMod?.createSeveranceRelicDirector || severanceRelicsMod?.SeveranceRelicDirector) {
    severanceRelics = safeRun(
      () => {
        const factory =
          severanceRelicsMod.createSeveranceRelicDirector ||
          ((o) => new severanceRelicsMod.SeveranceRelicDirector(o));
        return factory({ eventBus: bus });
      },
      'init:severanceRelics',
      errors
    );
    if (severanceRelics) loaded.push('severanceRelics');
  }

  // ---------------------------------------------------------------------------
  // 3. Browser-Only UI, 3D VFX, Instant Replay, Photo Mode & Runtime Guard
  // ---------------------------------------------------------------------------
  let marketHud = null;
  let keynoteDeck = null;
  let synergyToast = null;
  let synergyVfx = null;
  let organizerBar = null;
  let keynoteSystem = null;
  let runMutatorHud = null;
  let runMutatorVfx = null;
  let careerEchoesVfx = null;
  let complianceOverlay = null;
  let inputTrainer = null;
  let instantReplay = null;
  let photoMode = null;
  let runtimeGuard = null;
  let facilitiesHud = null;
  let facilitiesGridVfx = null;
  let practiceLabHud = null;
  let meetingRecapDrawer = null;
  let worklinkPollsHud = null;
  let onboardingCoach = null;
  let employeeCombatFx = null;
  let employeeDeployablesVfx = null;
  let severanceRelicsVfx = null;
  const employeeSpectacleVfx = [];
  let penthouseAcoustics = null;

  if (isBrowser) {
    const [
      mHudMod,
      deckMod,
      synUiMod,
      synVfxMod,
      orgUiMod,
      knUiMod,
      spHudMod,
      mutVfxMod,
      echoVfxMod,
      compUiMod,
      trainerMod,
      replayMod,
      photoMod,
      guardMod,
      facUiMod,
      facVfxMod,
      pracUiMod,
      recapUiMod,
      pollsUiMod,
      coachUiMod,
      empFxMod,
      deployVfxMod,
      relicVfxMod,
      marcusVfxMod,
      elenaVfxMod,
      gideonVfxMod,
      marenVfxMod,
    ] = await Promise.all([
      safeMod('../ui/market-hud.js', 'market-hud', errors),
      safeMod('../ui/keynote-deck.js', 'keynote-deck', errors),
      safeMod('../ui/synergy-toast.js', 'synergy-toast', errors),
      ctx.scene ? safeMod('../render/synergy-vfx.js', 'synergy-vfx', errors) : null,
      safeMod('../ui/organizer-bar.js', 'organizer-bar', errors),
      safeMod('../ui/keynote-overlay.js', 'keynote-overlay', errors),
      safeMod('../ui/speedrun-mutator-hud.js', 'speedrun-mutator-hud', errors),
      ctx.THREE && ctx.scene ? safeMod('../render/run-mutators-vfx.js', 'run-mutators-vfx', errors) : null,
      ctx.THREE && ctx.scene ? safeMod('../render/career-echoes-vfx.js', 'career-echoes-vfx', errors) : null,
      safeMod('../ui/compliance-overlay.js', 'compliance-overlay', errors),
      safeMod('../core/input-trainer.js', 'input-trainer', errors),
      safeMod('../render/instant-replay.js', 'instant-replay', errors),
      safeMod('../core/photo-mode.js', 'photo-mode', errors),
      safeMod('../core/runtime-guard.js', 'runtime-guard', errors),
      safeMod('../ui/facilities-invoice-hud.js', 'facilities-invoice-hud', errors),
      ctx.THREE && ctx.scene ? safeMod('../render/facilities-grid-vfx.js', 'facilities-grid-vfx', errors) : null,
      safeMod('../ui/practice-lab-hud.js', 'practice-lab-hud', errors),
      safeMod('../ui/meeting-recap-drawer.js', 'meeting-recap-drawer', errors),
      safeMod('../ui/worklink-polls-hud.js', 'worklink-polls-hud', errors),
      safeMod('../ui/onboarding-coach.js', 'onboarding-coach', errors),
      ctx.scene ? safeMod('../render/employee-combat-fx.js', 'employee-combat-fx', errors) : null,
      ctx.THREE && ctx.scene ? safeMod('../render/employee-deployables-vfx.js', 'employee-deployables-vfx', errors) : null,
      ctx.scene ? safeMod('../render/severance-relics-vfx.js', 'severance-relics-vfx', errors) : null,
      ctx.THREE && ctx.scene ? safeMod('../employees/marcus-funnel-vfx.js', 'marcus-funnel-vfx', errors) : null,
      ctx.THREE && ctx.scene ? safeMod('../employees/elena-shader-vfx.js', 'elena-shader-vfx', errors) : null,
      ctx.THREE && ctx.scene ? safeMod('../employees/gideon-spectacle-vfx.js', 'gideon-spectacle-vfx', errors) : null,
      ctx.THREE && ctx.scene ? safeMod('../employees/maren-spectacle-vfx.js', 'maren-spectacle-vfx', errors) : null,
    ]);

    if (marketEngine && mHudMod?.createMarketHud) {
      marketHud = safeRun(
        () => mHudMod.createMarketHud(marketEngine, bus, { bossP1RootGetter: getBossP1Root }),
        'mount:marketHud',
        errors
      );
      if (marketHud) loaded.push('marketHud');
    }

    if (marketEngine && deckMod?.createKeynoteDeck) {
      keynoteDeck = safeRun(() => deckMod.createKeynoteDeck(marketEngine, bus), 'mount:keynoteDeck', errors);
      if (keynoteDeck) loaded.push('keynoteDeck');
    }

    if (synUiMod?.createSynergyToastHUD) {
      synergyToast = safeRun(() => {
        const hud = synUiMod.createSynergyToastHUD({ engine: attackSynergies });
        if (bus) hud.attachEventBus(bus);
        return hud;
      }, 'mount:synergyToast', errors);
      if (synergyToast) loaded.push('synergyToast');
    }

    if (ctx.scene && synVfxMod?.createSynergyVfxRenderer) {
      synergyVfx = safeRun(() => {
        const vfx = synVfxMod.createSynergyVfxRenderer(ctx.scene, {});
        if (bus) vfx.attachEventBus(bus);
        return vfx;
      }, 'mount:synergyVfx', errors);
      if (synergyVfx) loaded.push('synergyVfx');
    }

    if (organizer && orgUiMod?.createOrganizerBar) {
      organizerBar = safeRun(
        () =>
          orgUiMod.createOrganizerBar({
            controller: organizer,
            eventBus: bus,
            // Prevent double-firing when @13 InputManager routes Digit1/2/3 via bus 'input:organizer' (@99 audit!)
            bindOwnKeys: !bus,
            getContext: () => ({
              simTime: sim?.simTime ?? 0,
              runNumber: getRunNumber(),
              gameState: getStateName(),
              boss: sim?.boss || null,
              employee: sim?.employee || null,
            }),
          }),
        'mount:organizerBar',
        errors
      );
      if (organizerBar) loaded.push('organizerBar');
    }

    if (knUiMod?.initKeynoteSystem) {
      keynoteSystem = safeRun(
        () =>
          knUiMod.initKeynoteSystem({
            bus,
            engine: sim,
            marketEngine,
            worklinkShell: ctx.worklinkShell || null,
            bindOwnKeys: !bus,
            getSnapshot: getLiveSnapshot,
          }),
        'mount:keynoteSystem',
        errors
      );
      if (keynoteSystem) loaded.push('keynoteSystem');
    }

    if (runMutators && spHudMod?.SpeedrunMutatorHUD) {
      runMutatorHud = safeRun(() => new spHudMod.SpeedrunMutatorHUD(), 'mount:speedrunMutatorHud', errors);
      if (runMutatorHud) loaded.push('runMutatorHud');
    }

    if (runMutators && ctx.THREE && ctx.scene && mutVfxMod?.RunMutatorsVFX) {
      runMutatorVfx = safeRun(
        () => new mutVfxMod.RunMutatorsVFX(ctx.THREE, ctx.scene, bus),
        'mount:runMutatorVfx',
        errors
      );
      if (runMutatorVfx) loaded.push('runMutatorVfx');
    }

    if (careerEchoes && ctx.THREE && ctx.scene && echoVfxMod?.CareerEchoesVFX) {
      careerEchoesVfx = safeRun(
        () => new echoVfxMod.CareerEchoesVFX(ctx.THREE, ctx.scene),
        'mount:careerEchoesVfx',
        errors
      );
      if (careerEchoesVfx) loaded.push('careerEchoesVfx');
    }

    if (complianceAudit && compUiMod?.createComplianceOverlay) {
      complianceOverlay = safeRun(
        () => compUiMod.createComplianceOverlay({ eventBus: bus, director: complianceAudit }),
        'mount:complianceOverlay',
        errors
      );
      if (complianceOverlay) loaded.push('complianceOverlay');
    }

    if (trainerMod?.createInputTrainer) {
      inputTrainer = safeRun(
        () => trainerMod.createInputTrainer({ eventBus: bus, input: ctx.input || null, practiceOnly: true }),
        'mount:inputTrainer',
        errors
      );
      if (inputTrainer) loaded.push('inputTrainer');
    }

    if (replayMod?.InstantReplayEngine) {
      instantReplay = safeRun(
        () =>
          new replayMod.InstantReplayEngine({
            bus,
            sourceCanvas: ctx.canvas || document.getElementById('game-canvas'),
          }),
        'mount:instantReplay',
        errors
      );
      if (instantReplay) loaded.push('instantReplay');
    }

    if (photoMod?.PhotoModeController) {
      photoMode = safeRun(() => {
        const pm = new photoMod.PhotoModeController({ eventBus: bus });
        pm.attach({
          canvas: ctx.canvas || document.getElementById('game-canvas'),
          cameraSystem,
          getFocusPoint: () => {
            const b = sim?.boss;
            return b ? { x: b.x, y: (b.y || 0) + 1.3, z: b.z } : { x: 0, y: 1.3, z: 0 };
          },
          onFreezeChange: ctx.onPhotoFreezeChange,
          getMeta: () => ({
            employee: sim?.employee?.name || '',
            phase: sim?.boss?.phase || 1,
            runNumber: getRunNumber(),
          }),
        });
        return pm;
      }, 'mount:photoMode', errors);
      if (photoMode) loaded.push('photoMode');
    }

    // Only install runtimeGuard here when explicitly opted-in (src/main.js installs it directly!)
    if (ctx.installRuntimeGuard === true && guardMod?.installRuntimeGuard) {
      runtimeGuard = safeRun(
        () => guardMod.installRuntimeGuard({ bus, canvas: ctx.canvas || document.getElementById('game-canvas') }),
        'mount:runtimeGuard',
        errors
      );
      if (runtimeGuard) loaded.push('runtimeGuard');
    }

    if (facilitiesGrid && facUiMod?.createFacilitiesInvoiceHud) {
      facilitiesHud = safeRun(
        () => facUiMod.createFacilitiesInvoiceHud(facilitiesGrid, bus),
        'mount:facilitiesHud',
        errors
      );
      if (facilitiesHud) loaded.push('facilitiesHud');
    }

    if (facilitiesGrid && ctx.THREE && ctx.scene && facVfxMod?.createFacilitiesGridVFX) {
      facilitiesGridVfx = safeRun(
        () => facVfxMod.createFacilitiesGridVFX(ctx.THREE, ctx.scene, { facilitiesGrid, eventBus: bus }),
        'mount:facilitiesGridVfx',
        errors
      );
      if (facilitiesGridVfx) loaded.push('facilitiesGridVfx');
    }

    if (practiceLab && pracUiMod?.createPracticeLabHUD) {
      practiceLabHud = safeRun(
        () =>
          pracUiMod.createPracticeLabHUD({
            lab: practiceLab,
            bus,
            progression: ctx.progression || null,
            sim,
          }),
        'mount:practiceLabHud',
        errors
      );
      if (practiceLabHud) loaded.push('practiceLabHud');
    }

    if (meetingRecap && recapUiMod?.createMeetingRecapDrawer) {
      meetingRecapDrawer = safeRun(() => {
        const drawer = recapUiMod.createMeetingRecapDrawer({ engine: meetingRecap });
        drawer.setSceneState?.(GAME_STATE.BOOT);
        return drawer;
      }, 'mount:meetingRecapDrawer', errors);
      if (meetingRecapDrawer) loaded.push('meetingRecapDrawer');
    }

    if (worklinkPolls && pollsUiMod?.createWorkLinkPollsHud) {
      worklinkPollsHud = safeRun(
        () => pollsUiMod.createWorkLinkPollsHud(worklinkPolls),
        'mount:worklinkPollsHud',
        errors
      );
      if (worklinkPollsHud) loaded.push('worklinkPollsHud');
    }

    if (coachUiMod?.createOnboardingCoach) {
      onboardingCoach = safeRun(
        () => coachUiMod.createOnboardingCoach({ bus, input: ctx.input || null }),
        'mount:onboardingCoach',
        errors
      );
      if (onboardingCoach) loaded.push('onboardingCoach');
    }

    if (ctx.scene && empFxMod?.createEmployeeCombatFX) {
      employeeCombatFx = safeRun(
        () => empFxMod.createEmployeeCombatFX(ctx.scene, { eventBus: bus }),
        'mount:employeeCombatFx',
        errors
      );
      if (employeeCombatFx) {
        loaded.push('employeeCombatFx');
        if (bus?.on) {
          unsubs.push(bus.on(EVENTS.WAVE_STARTED, () => safeRun(() => employeeCombatFx.clear?.(), 'clear:empFx', errors)));
        }
      }
    }

    if (ctx.THREE && ctx.scene && deployVfxMod?.createEmployeeDeployablesVFX) {
      employeeDeployablesVfx = safeRun(
        () => deployVfxMod.createEmployeeDeployablesVFX(ctx.THREE, ctx.scene, { eventBus: bus }),
        'mount:employeeDeployablesVfx',
        errors
      );
      if (employeeDeployablesVfx) {
        loaded.push('employeeDeployablesVfx');
        if (bus?.on) {
          unsubs.push(
            bus.on(EVENTS.WAVE_STARTED, () => safeRun(() => employeeDeployablesVfx.clear?.(), 'clear:deployVfx', errors))
          );
        }
      }
    }

    if (severanceRelics && ctx.scene && relicVfxMod?.createSeveranceRelicRenderer) {
      severanceRelicsVfx = safeRun(
        () => relicVfxMod.createSeveranceRelicRenderer(ctx.scene),
        'mount:severanceRelicsVfx',
        errors
      );
      if (severanceRelicsVfx) loaded.push('severanceRelicsVfx');
    }

    // Mount all bespoke per-employee 3D spectacle VFX (0 DC when inactive!)
    const mountEmpSpectacle = (label, fn) => {
      const inst = safeRun(fn, `mount:${label}`, errors);
      if (inst) {
        employeeSpectacleVfx.push({ label, inst });
        loaded.push(label);
      }
    };
    if (ctx.THREE && ctx.scene) {
      if (marcusVfxMod?.MarcusFunnelVFX) {
        mountEmpSpectacle('marcusFunnelVfx', () => new marcusVfxMod.MarcusFunnelVFX(ctx.THREE, ctx.scene, bus));
      }
      if (elenaVfxMod?.ElenaShaderVFX) {
        mountEmpSpectacle('elenaShaderVfx', () => new elenaVfxMod.ElenaShaderVFX(ctx.THREE, ctx.scene, bus));
      }
      if (gideonVfxMod?.createGideonSpectacleVFX || gideonVfxMod?.GideonSpectacleVFX) {
        mountEmpSpectacle('gideonSpectacleVfx', () =>
          gideonVfxMod.createGideonSpectacleVFX
            ? gideonVfxMod.createGideonSpectacleVFX(ctx.THREE, ctx.scene, bus)
            : new gideonVfxMod.GideonSpectacleVFX(ctx.THREE, ctx.scene, bus)
        );
      }
      if (marenVfxMod?.MarenSpectacleVFX) {
        mountEmpSpectacle('marenSpectacleVfx', () => new marenVfxMod.MarenSpectacleVFX(ctx.THREE, ctx.scene, bus));
      }
    }

    if (acousticsMod?.createPenthouseAcoustics) {
      penthouseAcoustics = safeRun(
        () => acousticsMod.createPenthouseAcoustics({ bus }),
        'mount:penthouseAcoustics',
        errors
      );
      if (penthouseAcoustics) loaded.push('penthouseAcoustics');
    }
  } else if (keynoteMod?.createKeynoteDirector) {
    // Headless KeynoteDirector only
    const kd = safeRun(
      () => keynoteMod.createKeynoteDirector({ bus, marketEngine, getSnapshot: getLiveSnapshot }),
      'init:keynoteDirector',
      errors
    );
    if (kd) {
      keynoteSystem = { director: kd, update: (dt, s) => kd.update(dt, s), destroy: () => kd.destroy() };
      loaded.push('keynoteDirector');
    }
  }

  let prevBossOverclock = sim?.boss?.overclock ?? 0;

  /**
   * Fixed 60Hz simulation tick for all pure-sim AAA systems.
   */
  function step(dt, inputFrame = null) {
    const boss = sim?.boss || null;
    const emp = sim?.employee || null;
    const inCombat = isInCombat();

    // Auto-wrap late-attached WorkLinkLearning with Organizer Privileges (Mute All / ● REC)
    const wl = getLearning();
    if (organizer && wl && !wl.__organizerWrapped) {
      safeRun(() => organizer.attachWorkLinkLearning(wl), 'wrap:learning', errors);
    }

    if (organizer) {
      safeRun(() => organizer.update(dt), 'step:organizer', errors);
      if (inCombat && boss) {
        const mods = organizer.getCombatModifiers();
        if (mods.overclockGainMult > 1.0 && typeof boss.overclock === 'number') {
          const gained = boss.overclock - prevBossOverclock;
          if (gained > 0 && gained < 40) {
            boss.overclock = Math.min(100, boss.overclock + gained * (mods.overclockGainMult - 1.0));
          }
        }
        if (mods.heatCoolMult > 1.0 && typeof boss.heat === 'number' && boss.heat > 0) {
          boss.heat = Math.max(0, boss.heat - dt * 14 * (mods.heatCoolMult - 1.0));
        }
        prevBossOverclock = boss.overclock ?? 0;
      }
    }

    if (attackSynergies) {
      safeRun(() => attackSynergies.step(dt, boss, emp), 'step:attackSynergies', errors);
    }

    if (marketEngine) {
      safeRun(
        () =>
          marketEngine.update(dt, {
            gameState: getStateName(),
            boss,
            employee: emp,
            simTime: sim?.simTime ?? 0,
          }),
        'step:marketEngine',
        errors
      );
    }

    const applyBossReward = (reward) => {
      if (!reward || !boss) return;
      if (typeof reward.bossOverclockAdd === 'number' && typeof boss.overclock === 'number') {
        boss.overclock = Math.max(0, Math.min(100, boss.overclock + reward.bossOverclockAdd));
      }
      if (typeof reward.bossPoiseAdd === 'number' && typeof boss.poise === 'number') {
        boss.poise = Math.max(0, Math.min(boss.maxPoise || 140, boss.poise + reward.bossPoiseAdd));
      }
      if (typeof reward.bossHeatDelta === 'number' && typeof boss.heat === 'number') {
        boss.heat = Math.max(0, Math.min(100, boss.heat + reward.bossHeatDelta));
      }
    };

    if (runMutators) {
      const act = safeRun(
        () =>
          runMutators.step(dt, {
            gameState: getStateName(),
            runNumber: getRunNumber(),
            phase: boss?.phase || 1,
            boss,
            employee: emp,
            simTime: sim?.simTime ?? 0,
            arenaRadius: 18.0,
          }),
        'step:runMutators',
        errors
      );
      applyBossReward(act);
    }

    if (careerEchoes && inCombat && boss) {
      const div = safeRun(() => careerEchoes.step(boss), 'step:careerEchoes', errors);
      applyBossReward(div);
    }

    if (complianceAudit) {
      safeRun(() => complianceAudit.step(dt), 'step:complianceAudit', errors);
    }

    if (secretInputs) {
      safeRun(() => secretInputs.update(dt, inputFrame, boss), 'step:secretInputs', errors);
    }

    if (facilitiesGrid) {
      safeRun(() => facilitiesGrid.step(dt), 'step:facilitiesGrid', errors);
    }

    if (practiceLab) {
      safeRun(() => practiceLab.step(dt, getLiveSnapshot()), 'step:practiceLab', errors);
    }

    if (worklinkPolls) {
      safeRun(() => {
        worklinkPolls.step(dt, boss, emp);
        const ocBonus = worklinkPolls.consumeOverclockBonus?.() || 0;
        if (ocBonus > 0 && boss && typeof boss.overclock === 'number') {
          boss.overclock = Math.min(100, boss.overclock + ocBonus);
        }
      }, 'step:worklinkPolls', errors);
    }

    if (severanceRelics) {
      const rReward = safeRun(
        () => severanceRelics.step(dt, { boss, employee: emp, gameState: getStateName(), simTime: sim?.simTime ?? 0 }),
        'step:severanceRelics',
        errors
      );
      applyBossReward(rReward);
    }
  }

  /**
   * Per-frame browser render/UI/VFX/Replay/PhotoMode tick.
   */
  function render(rawDt, inputFrame = null) {
    const inCombat = isInCombat();
    const snap = getLiveSnapshot();

    if (combatFeel) {
      safeRun(() => combatFeel.update(rawDt, snap), 'render:combatFeel', errors);
    }

    if (synergyVfx) {
      safeRun(() => synergyVfx.update(rawDt), 'render:synergyVfx', errors);
    }

    if (organizerBar) {
      safeRun(() => {
        organizerBar.setVisible(inCombat);
        organizerBar.update(snap.device);
      }, 'render:organizerBar', errors);
    }

    if (marketHud) {
      safeRun(() => marketHud.update(rawDt), 'render:marketHud', errors);
    }

    if (keynoteSystem) {
      safeRun(() => keynoteSystem.update(rawDt, snap), 'render:keynoteSystem', errors);
    }

    if (runMutators && (runMutatorHud || runMutatorVfx)) {
      const msnap = safeRun(() => runMutators.getSnapshot?.(), 'snap:runMutators', errors);
      if (msnap) {
        if (runMutatorHud) safeRun(() => runMutatorHud.update(msnap, inCombat), 'render:runMutatorHud', errors);
        if (runMutatorVfx) {
          safeRun(() => runMutatorVfx.update(msnap, sim?.employee || null, rawDt, sim?.boss || null), 'render:runMutatorVfx', errors);
        }
      }
    }

    if (careerEchoes && careerEchoesVfx) {
      const esnap = safeRun(() => careerEchoes.getSnapshot?.(), 'snap:careerEchoes', errors);
      if (esnap) {
        safeRun(() => careerEchoesVfx.update(esnap, getBossP1Root(), rawDt), 'render:careerEchoesVfx', errors);
      }
    }

    if (inputTrainer) {
      safeRun(() => {
        inputTrainer.setPracticeMode?.(Boolean(snap.practice));
        inputTrainer.update(rawDt, inputFrame, sim?.boss?.phase || 1);
      }, 'render:inputTrainer', errors);
    }

    if (instantReplay) {
      safeRun(
        () =>
          instantReplay.update(rawDt, {
            gameState: snap.gameState,
            inCombat,
            boss: sim?.boss,
            employee: sim?.employee,
          }),
        'render:instantReplay',
        errors
      );
    }

    if (photoMode) {
      safeRun(() => photoMode.update(rawDt), 'render:photoMode', errors);
    }

    if (facilitiesHud) {
      safeRun(() => facilitiesHud.update(), 'render:facilitiesHud', errors);
    }

    if (facilitiesGridVfx) {
      safeRun(() => facilitiesGridVfx.update(rawDt, sim?.boss || null), 'render:facilitiesGridVfx', errors);
    }

    if (practiceLabHud) {
      safeRun(() => practiceLabHud.update(snap.gameState), 'render:practiceLabHud', errors);
    }

    if (meetingRecapDrawer) {
      safeRun(() => meetingRecapDrawer.setSceneState(snap.gameState), 'render:meetingRecapDrawer', errors);
    }

    if (worklinkPollsHud) {
      safeRun(() => {
        worklinkPollsHud.setVisible(inCombat);
        worklinkPollsHud.update();
      }, 'render:worklinkPollsHud', errors);
    }

    if (onboardingCoach) {
      safeRun(() => onboardingCoach.update(rawDt), 'render:onboardingCoach', errors);
    }

    if (employeeCombatFx) {
      safeRun(
        () => employeeCombatFx.update(rawDt, inCombat ? sim?.employee || null : null, sim?.boss || null, []),
        'render:employeeCombatFx',
        errors
      );
    }

    if (employeeDeployablesVfx) {
      safeRun(
        () => employeeDeployablesVfx.update(rawDt, inCombat ? sim?.employee || null : null, sim?.boss || null, []),
        'render:employeeDeployablesVfx',
        errors
      );
    }

    if (severanceRelics && severanceRelicsVfx) {
      const rsnap = safeRun(() => severanceRelics.getSnapshot?.(), 'snap:severanceRelics', errors);
      if (rsnap) {
        safeRun(() => severanceRelicsVfx.update(rsnap, rawDt), 'render:severanceRelicsVfx', errors);
      }
    }

    for (const { label, inst } of employeeSpectacleVfx) {
      safeRun(
        () => inst.update(rawDt, inCombat ? sim?.employee || null : null, sim?.boss || null, []),
        `render:${label}`,
        errors
      );
    }
  }

  function destroy() {
    hub.__destroyed = true;
    for (const off of unsubs) { try { off(); } catch (_) {} }
    unsubs.length = 0;
    safeRun(() => organizerBar?.destroy?.(), 'destroy:organizerBar', errors);
    safeRun(() => organizer?.destroy?.(), 'destroy:organizer', errors);
    safeRun(() => keynoteSystem?.destroy?.(), 'destroy:keynoteSystem', errors);
    safeRun(() => marketHud?.destroy?.(), 'destroy:marketHud', errors);
    safeRun(() => keynoteDeck?.destroy?.(), 'destroy:keynoteDeck', errors);
    safeRun(() => marketEngine?.destroy?.(), 'destroy:marketEngine', errors);
    safeRun(() => synergyToast?.destroy?.(), 'destroy:synergyToast', errors);
    safeRun(() => synergyVfx?.destroy?.(), 'destroy:synergyVfx', errors);
    safeRun(() => runMutators?.dispose?.(), 'destroy:runMutators', errors);
    safeRun(() => runMutatorHud?.destroy?.(), 'destroy:runMutatorHud', errors);
    safeRun(() => runMutatorVfx?.dispose?.(), 'destroy:runMutatorVfx', errors);
    safeRun(() => careerEchoes?.dispose?.(), 'destroy:careerEchoes', errors);
    safeRun(() => careerEchoesVfx?.dispose?.(), 'destroy:careerEchoesVfx', errors);
    safeRun(() => complianceOverlay?.destroy?.(), 'destroy:complianceOverlay', errors);
    safeRun(() => complianceAudit?.destroy?.(), 'destroy:complianceAudit', errors);
    safeRun(() => inputTrainer?.dispose?.(), 'destroy:inputTrainer', errors);
    safeRun(() => secretInputs?.dispose?.(), 'destroy:secretInputs', errors);
    safeRun(() => instantReplay?.destroy?.(), 'destroy:instantReplay', errors);
    safeRun(() => photoMode?.dispose?.(), 'destroy:photoMode', errors);
    safeRun(() => runtimeGuard?.destroy?.(), 'destroy:runtimeGuard', errors);
    safeRun(() => facilitiesHud?.dispose?.(), 'destroy:facilitiesHud', errors);
    safeRun(() => facilitiesGridVfx?.dispose?.(), 'destroy:facilitiesGridVfx', errors);
    safeRun(() => facilitiesGrid?.dispose?.(), 'destroy:facilitiesGrid', errors);
    safeRun(() => practiceLabHud?.destroy?.(), 'destroy:practiceLabHud', errors);
    safeRun(() => practiceLab?.destroy?.(), 'destroy:practiceLab', errors);
    safeRun(() => meetingRecapDrawer?.destroy?.(), 'destroy:meetingRecapDrawer', errors);
    safeRun(() => meetingRecap?.destroy?.(), 'destroy:meetingRecap', errors);
    safeRun(() => worklinkPollsHud?.destroy?.(), 'destroy:worklinkPollsHud', errors);
    safeRun(() => worklinkPolls?.destroy?.(), 'destroy:worklinkPolls', errors);
    safeRun(() => onboardingCoach?.destroy?.(), 'destroy:onboardingCoach', errors);
    safeRun(() => employeeCombatFx?.dispose?.(), 'destroy:employeeCombatFx', errors);
    safeRun(() => employeeDeployablesVfx?.dispose?.(), 'destroy:employeeDeployablesVfx', errors);
    safeRun(() => severanceRelicsVfx?.dispose?.(), 'destroy:severanceRelicsVfx', errors);
    safeRun(() => severanceRelics?.dispose?.(), 'destroy:severanceRelics', errors);
    for (const { label, inst } of employeeSpectacleVfx) {
      safeRun(() => inst.dispose?.(), `destroy:${label}`, errors);
    }
    safeRun(() => penthouseAcoustics?.destroy?.(), 'destroy:penthouseAcoustics', errors);
  }

  function getSimTimeScale() {
    if (combatFeel && typeof combatFeel.getSimTimeScale === 'function') {
      return safeRun(() => combatFeel.getSimTimeScale(), 'getSimTimeScale', errors) ?? 1.0;
    }
    return 1.0;
  }

  function isHitstopped() {
    if (combatFeel && typeof combatFeel.isHitstopped === 'function') {
      return Boolean(safeRun(() => combatFeel.isHitstopped(), 'isHitstopped', errors));
    }
    return false;
  }

  function getBossPhysicsModifiers() {
    if (facilitiesGrid && typeof facilitiesGrid.getBossPhysicsModifiers === 'function') {
      return safeRun(() => facilitiesGrid.getBossPhysicsModifiers(), 'getBossPhysicsModifiers', errors) || null;
    }
    return null;
  }

  const hub = {
    __destroyed: false,
    loaded,
    errors,
    marketEngine,
    combatFeel,
    attackSynergies,
    organizer,
    organizerBar,
    keynoteSystem,
    runMutators,
    careerEchoes,
    complianceAudit,
    complianceOverlay,
    secretInputs,
    inputTrainer,
    instantReplay,
    photoMode,
    runtimeGuard,
    facilitiesGrid,
    facilitiesHud,
    facilitiesGridVfx,
    practiceLab,
    practiceLabHud,
    meetingRecap,
    meetingRecapDrawer,
    worklinkPolls,
    worklinkPollsHud,
    onboardingCoach,
    severanceRelics,
    severanceRelicsVfx,
    employeeCombatFx,
    employeeDeployablesVfx,
    employeeSpectacleVfx,
    penthouseAcoustics,
    getSimTimeScale,
    isHitstopped,
    getBossPhysicsModifiers,
    step,
    render,
    update: render,
    destroy,
  };

  if (isBrowser) {
    window.__EXTRAS__ = hub;
  }

  return hub;
}

export const mountExtrasHub = createExtrasHub;
export const bootExtrasSystems = createExtrasHub;
export default createExtrasHub;
