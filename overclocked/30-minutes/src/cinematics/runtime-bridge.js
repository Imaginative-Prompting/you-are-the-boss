/**
 * OVERCLOCKED: THE LAST ALL-HANDS
 * Cinematics Runtime Bridge & Live In-Fight Micro-Director (src/cinematics/runtime-bridge.js)
 * Owner: @82 (Lead: Cinematics & Directed Scenes)
 *
 * 1-call integration layer between src/main.js and all 5 directed scenes (@83-@87):
 * 1. Normalizes real production handles (@12 renderer, @14 camera, @17 progression,
 *    @19-@23 boss/chair/anim, @65 employee rig, @66 arena, @75-@80 worklink-ui-hub,
 *    @88 audio-manager) into one fault-tolerant context.
 * 2. Orchestrates full campaign & practice cinematic lifecycle:
 *      Opening -> Employee Entrance -> Phase 2 (Full first / Short repeat) ->
 *      Last-Blow Finisher -> Victory ("You're the only one here.") /
 *      Defeat (Chair Takeover -> Instant <1.5s Rematch).
 * 3. Protects directed scene choreography via `isTakingOverActors()` so main.js does
 *    not overwrite cinematic Boss/Employee poses mid-cutscene.
 * 4. Runs a non-intrusive Live In-Fight Micro-Director that dynamically cuts the
 *    WorkLink Jumbotron broadcast camera on grabs, staggers, parries, heal-intercepts,
 *    and secret boss spawns (ZERO disruption to player gameplay controls!).
 * 5. Exposes Director's Theater Replay Catalog (`getTheaterCatalog()`) so unlocked
 *    directed scenes can be rewatched anytime!
 */

import {
  SCENE_IDS,
  createCinematicDirector,
  toVec3,
  clamp,
  lerp,
  lerpVec3,
  normalizeVec3,
  subVec3,
} from './sequencer.js';

const THEATER_CATALOG_ENTRIES = Object.freeze([
  {
    id: 'opening',
    sceneId: SCENE_IDS.OPENING,
    seenKey: 'opening',
    title: 'The Last All-Hands',
    subtitle: 'Opening Layoff Announcement',
    durationSec: 10.8,
    alwaysUnlocked: true,
  },
  {
    id: 'phase2_full',
    sceneId: SCENE_IDS.PHASE2,
    seenKey: 'phase2_full',
    title: 'Thermal Limit Removed',
    subtitle: 'Ascension: Mercer, Overclocked Singularity',
    durationSec: 8.6,
    payload: { forceFull: true },
  },
  {
    id: 'victory',
    sceneId: SCENE_IDS.VICTORY,
    seenKey: 'victory',
    title: "You're the only one here.",
    subtitle: 'Headcount Optimized Ending',
    durationSec: 12.2,
  },
  {
    id: 'defeat_emp_01_devon',
    sceneId: SCENE_IDS.DEFEAT,
    seenKey: 'defeat_emp_01_devon',
    title: 'Acting CEO: Devon Park',
    subtitle: 'Intern Chair Takeover',
    durationSec: 8.6,
    payload: { killerId: 'emp_01_devon' },
  },
  {
    id: 'defeat_emp_10_maren',
    sceneId: SCENE_IDS.DEFEAT,
    seenKey: 'defeat_emp_10_maren',
    title: 'Acting CEO: Maren Lindqvist',
    subtitle: 'Co-Founder #001 Takeover',
    durationSec: 8.6,
    payload: { killerId: 'emp_10_maren' },
  },
  {
    id: 'defeat_emp_13_kyle',
    sceneId: SCENE_IDS.DEFEAT,
    seenKey: 'defeat_emp_13_kyle',
    title: 'Acting CEO: Kyle (Box-Head)',
    subtitle: 'QA Speedrunner Any% Takeover',
    durationSec: 8.6,
    payload: { killerId: 'emp_13_kyle' },
  },
]);

/**
 * Live In-Fight Micro-Director: directs the secondary WorkLink Jumbotron broadcast
 * camera during iconic combat peaks WITHOUT ever touching the player's gameplay camera
 * or controls! Creates an authentic Pokemon-Stadium / broadcast-studio feel.
 */
class LiveBroadcastMicroDirector {
  constructor() {
    this.activeShot = null;
    this.elapsed = 0;
    this._cooldown = 0;
  }

  trigger(kind, payload = {}, durationSec = 0.65) {
    if (this._cooldown > 0 && kind !== 'secret_hijack') return;
    this.activeShot = { kind, payload, duration: durationSec };
    this.elapsed = 0;
    this._cooldown = Math.max(0.45, durationSec * 0.75);
  }

  clear() {
    this.activeShot = null;
    this.elapsed = 0;
  }

  update(dt, ctx) {
    if (this._cooldown > 0) this._cooldown = Math.max(0, this._cooldown - dt);
    if (!this.activeShot) return false;

    this.elapsed += dt;
    const { kind, duration } = this.activeShot;
    if (this.elapsed >= duration) {
      this.activeShot = null;
      try {
        // Release broadcast-only override cleanly if camera supports it
        ctx.camera?.releaseBroadcastOverride?.(0.35);
      } catch {
        // ignore
      }
      return false;
    }

    const u = clamp(this.elapsed / Math.max(0.05, duration), 0, 1);
    const bossPos = ctx.getBossPos ? ctx.getBossPos() : [0, 0, -6];
    const empPos = ctx.getEmployeePos ? ctx.getEmployeePos() : [0, 0, 4];
    const mid = lerpVec3(bossPos, empPos, 0.5);
    const toEmp = normalizeVec3(subVec3(empPos, bossPos), [0, 0, 1]);
    const side = [toEmp[2], 0, -toEmp[0]];

    let broadcastPose = null;
    if (kind === 'grab') {
      // Dramatic low Dutch-angle tight close-up on the grab slam
      const dist = lerp(4.2, 2.8, u);
      broadcastPose = {
        pos: [mid[0] + side[0] * dist, 1.35 + u * 0.4, mid[2] + side[2] * dist],
        target: [mid[0], 1.45, mid[2]],
        fov: lerp(42, 34, u),
        roll: 0.08 * (1 - u * 0.4),
        shake: 0.35 * (1 - u),
      };
    } else if (kind === 'parry_stagger') {
      // High-tension heroic low angle favoring the employee landing a parry/stagger
      broadcastPose = {
        pos: [empPos[0] - toEmp[0] * 3.4 + side[0] * 1.8, 1.15, empPos[2] - toEmp[2] * 3.4 + side[2] * 1.8],
        target: [bossPos[0], 1.6, bossPos[2]],
        fov: 38,
        roll: -0.06,
        shake: 0.25 * (1 - u),
      };
    } else if (kind === 'heal_intercept') {
      // Broadcast whip-cut directly onto the employee getting caught sipping espresso
      broadcastPose = {
        pos: [empPos[0] + side[0] * 3.2, 1.9, empPos[2] + side[2] * 3.2],
        target: [empPos[0], 1.4, empPos[2]],
        fov: 36,
        roll: 0.04,
        shake: 0.22 * (1 - u),
      };
    } else if (kind === 'secret_hijack') {
      // Dramatic slow dolly-in onto the glass elevator for secret intruder
      broadcastPose = {
        pos: [lerp(-10.5, -13.2, u), 2.1, lerp(4.5, 2.4, u)],
        target: [-17.0, 1.55, 0],
        fov: lerp(48, 35, u),
        roll: 0.05 * Math.sin(u * Math.PI),
        shake: 0.3 * (1 - u),
      };
    }

    if (broadcastPose && ctx.camera) {
      try {
        // ONLY direct the broadcast camera — NEVER hijack main gameplay camera!
        if (typeof ctx.camera.setBroadcastOverride === 'function') {
          ctx.camera.setBroadcastOverride(broadcastPose);
        }
      } catch {
        // ignore
      }
    }
    return true;
  }
}

export class CinematicsRuntimeBridge {
  constructor(opts = {}) {
    this._opts = opts;
    this._unsubs = [];
    this._micro = new LiveBroadcastMicroDirector();
    this._activeActorLock = false;
    this.director = createCinematicDirector(this._buildContext(opts));
    this._bindEventBus(opts.bus);
    this._augmentGlobalDebug();
  }

  _buildContext(opts = {}) {
    const uiHandles = typeof opts.ui?.getCinematicsHandles === 'function' ? opts.ui.getCinematicsHandles() : {};
    const worklink = opts.worklink || uiHandles.worklink || opts.ui?.worklink || null;
    const overlays = opts.overlays || uiHandles.overlays || opts.ui?.overlays || null;
    const menus = opts.menus || uiHandles.menus || opts.ui?.menus || null;
    const dialogue = opts.dialogue || uiHandles.dialogue || null;

    return {
      THREE: opts.THREE || null,
      scene: opts.scene || null,
      camera: opts.camera || null,
      renderer: opts.renderer || null,
      arena: opts.arena || null,
      materials: opts.materials || null,
      boss: opts.boss || null,
      bossAnim: opts.bossAnim || opts.boss?.anim || null,
      modelP1: opts.modelP1 || opts.boss?.modelP1 || null,
      chairModel: opts.chairModel || opts.boss?.chair || null,
      modelP2: opts.modelP2 || opts.boss?.modelP2 || null,
      employee: opts.employee || null,
      employeeRig: opts.employeeRig || opts.employee?.rig || null,
      worklink,
      tiles: opts.tiles || worklink?.tiles || uiHandles.tiles || null,
      chat: opts.chat || worklink?.chat || uiHandles.chat || null,
      overlays,
      menus,
      dialogue,
      audio: opts.audio || null,
      vfx: opts.vfx || null,
      bus: opts.bus || null,
      progression: opts.progression || null,
      input: opts.input || null,
      sim: opts.sim || null,
      onRematch: opts.onRematch || null,
    };
  }

  async init() {
    const res = await this.director.loadAllScenes();
    return res;
  }

  updateHandles(partialOpts = {}) {
    Object.assign(this._opts, partialOpts);
    this.director.updateContext(this._buildContext(this._opts));
    if (partialOpts.bus) {
      this._unbindEventBus();
      this._bindEventBus(partialOpts.bus);
    }
  }

  _bindEventBus(bus) {
    if (!bus || typeof bus.on !== 'function') return;
    const on = (ev, fn) => {
      const off = bus.on(ev, fn);
      if (typeof off === 'function') this._unsubs.push(off);
    };

    on('cinematic:start', () => {
      this._activeActorLock = true;
      this._micro.clear();
    });
    on('cinematic:end', () => {
      this._activeActorLock = false;
    });

    // Non-intrusive live combat broadcast cuts for the North WorkLink Jumbotron!
    on('boss:grab:connect', (p) => {
      if (!this.isPlaying()) this._micro.trigger('grab', p, 0.7);
    });
    on('boss:staggered', (p) => {
      if (!this.isPlaying()) this._micro.trigger('parry_stagger', p, 0.65);
    });
    on('emp:parry', (p) => {
      if (!this.isPlaying()) this._micro.trigger('parry_stagger', p, 0.55);
    });
    on('emp:heal:interrupted', (p) => {
      if (!this.isPlaying()) this._micro.trigger('heal_intercept', p, 0.6);
    });
    on('meta:secret', (p) => {
      if (!this.isPlaying()) this._micro.trigger('secret_hijack', p, 1.0);
    });
  }

  _unbindEventBus() {
    while (this._unsubs.length) {
      try {
        this._unsubs.pop()();
      } catch {
        // ignore
      }
    }
  }

  /**
   * True when a directed scene currently owns Boss/Employee 3D placement & pose.
   * main.js should skip overwriting bossRoot/empContainer transforms while true!
   */
  isTakingOverActors() {
    return this._activeActorLock || this.director.isPlaying() || this.director.sequencer.isHoldingExitPose();
  }

  isPlaying() {
    return this.director.isPlaying();
  }

  getCurrentSceneId() {
    return this.director.getCurrentSceneId();
  }

  getTimeScale() {
    return this.director.getTimeScale();
  }

  getTelemetry() {
    return this.director.getTelemetry();
  }

  // ---- High-level Campaign / Practice Scene Triggers ----

  playOpeningForRun({ runNumber = 1, firstEmployee = null, fast = false } = {}, onDone = null) {
    const useFast = Boolean(fast && this.director.hasSeen('opening') && this.director.hasScene(SCENE_IDS.OPENING_FAST));
    const id = useFast ? SCENE_IDS.OPENING_FAST : SCENE_IDS.OPENING;
    return this.director.play(id, { runNumber, firstEmployee }, onDone);
  }

  playEmployeeEntrance(employee, extra = {}, onDone = null) {
    return this.director.play(SCENE_IDS.ENTRANCE, { employee, ...extra }, onDone);
  }

  playPhase2Transform(payload = {}, onDone = null) {
    return this.director.play(SCENE_IDS.PHASE2, payload, onDone);
  }

  playLastBlowFinisher(employee, extra = {}, onDone = null) {
    return this.director.play(SCENE_IDS.FINISHER, { employee, ...extra }, onDone);
  }

  playVictory(stats = {}, extra = {}, onDone = null) {
    return this.director.play(SCENE_IDS.VICTORY, { stats, ...extra }, onDone);
  }

  playDefeat(killerEmployee, stats = {}, extra = {}, onDone = null) {
    const killerId = killerEmployee?.id || extra.killerId || 'emp_01_devon';
    return this.director.play(
      SCENE_IDS.DEFEAT,
      {
        killerId,
        killerEmployee,
        employee: killerEmployee,
        stats,
        onRematch: extra.onRematch || this._opts.onRematch,
        ...extra,
      },
      onDone
    );
  }

  /**
   * Checks URL `?cinematic=` or `?scene=` parameter and plays immediately if requested.
   * Returns true if a preview scene was launched.
   */
  handleQueryPreview(defaultPayload = {}, onDone = null) {
    const req = this.director.getRequestedPreviewScene();
    if (!req) return false;
    const payload = {
      forceFull: req === SCENE_IDS.PHASE2,
      forceSkippable: true,
      ...defaultPayload,
    };
    return this.director.play(req, payload, onDone);
  }

  /**
   * Instant rematch handoff (<1.5s back to combat): releases any held Victory/Defeat shot
   * and fires the rematch callback cleanly.
   */
  abortForRematch(options = {}) {
    this._activeActorLock = false;
    this._micro.clear();
    this.director.abortForRematch(options);
  }

  releaseHeldShot(blendOutSec = 0.25) {
    this._activeActorLock = false;
    this.director.releaseHeldShot(blendOutSec);
  }

  skip() {
    return this.director.skip();
  }

  stop(opts) {
    this._activeActorLock = false;
    this._micro.clear();
    this.director.stop(opts);
  }

  update(rawDt, inputSnapshot = null) {
    if (this.director.isPlaying()) {
      return this.director.update(rawDt, inputSnapshot);
    }
    // Live broadcast micro-director during normal combat
    this._micro.update(rawDt, this.director.sequencer.ctx);
    return { playing: false, timeScale: 1.0, sceneId: null, progress: 0, canSkip: false };
  }

  /**
   * Director's Theater Catalog for Menus/Extras: lists every directed scene & its unlock state.
   */
  getTheaterCatalog() {
    const unlockAll = Boolean(this._opts.progression?.isUnlockAll?.());
    return THEATER_CATALOG_ENTRIES.map((entry) => ({
      ...entry,
      unlocked: Boolean(entry.alwaysUnlocked || unlockAll || this.director.hasSeen(entry.seenKey)),
    }));
  }

  playTheaterEntry(catalogId, onDone = null) {
    const entry = THEATER_CATALOG_ENTRIES.find((e) => e.id === catalogId || e.sceneId === catalogId);
    if (!entry) return false;
    return this.director.play(entry.sceneId, { ...(entry.payload || {}), forceSkippable: true, fromTheater: true }, onDone);
  }

  _augmentGlobalDebug() {
    if (typeof window === 'undefined' || !window.__CINEMATICS__) return;
    window.__CINEMATICS__.getTheaterCatalog = () => this.getTheaterCatalog();
    window.__CINEMATICS__.playTheaterEntry = (id) => this.playTheaterEntry(id);
    window.__CINEMATICS__.isTakingOverActors = () => this.isTakingOverActors();
  }

  dispose() {
    this._unbindEventBus();
    this._micro.clear();
    this.director.dispose();
  }
}

export async function createCinematicsBridge(opts = {}) {
  const bridge = new CinematicsRuntimeBridge(opts);
  await bridge.init();
  return bridge;
}

export default createCinematicsBridge;
