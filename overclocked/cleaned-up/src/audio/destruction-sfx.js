/**
 * OVERCLOCKED: THE LAST ALL-HANDS — Prism Penthouse Arena Destruction & Acoustic Emptying Engine
 * Owned by Session 93 (@audio). Native ES Module (.js), zero build step, zero external deps.
 *
 * Covers all 7 Prism Penthouse zones & progressive environmental storytelling:
 *  - Material-aware prop damage & destruction with rate-limited multi-stage debris cascades
 *  - Special zone signatures: Leather Jacket Vault shatter, Kitchen GPU Oven thermal burst,
 *    Executive Elevator arrival ding + titanium doors, 30ft Boardroom table snap,
 *    Overhead Server Rack crash & Wafer Chandelier crystal rain, Phase 2 Retractable Skylight!
 *  - Progressive Office Emptying: each defeated employee triggers a distant office breaker clunk-hum
 *    powering down outer floor lighting and crossfades penthouse ambience toward eerie emptiness;
 *    Phase 2 opens the roof into howling open-air storm + distant thunder!
 */

import { WORLD_SFX_MANIFEST, resolveWorldSfxId, playWorldSynthLayer } from './sfx-world-manifest.js';
import { employeeSfx } from './employee-sfx.js';
import { penthouseAcoustics } from './penthouse-acoustics.js';

const PROP_KIND_DESTROY_SFX = Object.freeze({
  desk: 'env_desk_smash',
  glass_case: 'env_jacket_vault',
  monitor: 'env_monitor_pop',
  oven: 'env_oven_burst',
  server_rack: 'env_rack_topple',
  table: 'env_table_snap',
  pillar: 'env_marble_crack',
  chair: 'env_debris_metal',
  poster: 'env_glass_shatter',
  chandelier: 'env_chandelier_rain',
  glass: 'env_glass_shatter',
  marble: 'env_marble_crack',
  metal: 'env_rack_topple',
  cardboard: 'emp_kyle_box_bonk',
});

const INTERACTIVE_SFX = Object.freeze({
  gpu_oven_thermal_burst: 'env_oven_burst',
  thermal_burst: 'env_oven_burst',
  jacket_scatter: 'env_jacket_vault',
  secret_jacket_13: 'env_jacket_vault',
  glass_shatter: 'env_glass_shatter',
  market_correction: 'env_glass_shatter',
  boardroom_chair_barrage: 'env_table_snap',
  coolant_leak: 'env_oven_burst',
  chandelier_drop: 'env_chandelier_rain',
});

const PROP_DEBRIS_MATERIAL = Object.freeze({
  desk: 'marble',
  glass_case: 'glass',
  monitor: 'glass',
  oven: 'metal',
  server_rack: 'metal',
  table: 'marble',
  pillar: 'marble',
  chair: 'metal',
  poster: 'glass',
  chandelier: 'glass',
  glass: 'glass',
  marble: 'marble',
  metal: 'metal',
  cardboard: 'metal',
});

function norm(s) {
  return String(s || '').trim().toLowerCase().replace(/-/g, '_');
}

export class DestructionSfxEngine {
  constructor() {
    this._audioManager = null;
    this._unsubs = [];
    this._timers = new Set();
    this._propsDestroyedCount = 0;
    this._totalWaves = 10;
    this._emptinessRatio = 0; // 0..1 as employees are defeated
    this._phase = 1;
    this._lastDebrisMs = -10000;
    this._lastOvenBurstMs = -10000;
    this._activeAmbienceId = null;
    this._stormThunderTimer = null;
  }

  /**
   * Attach to AudioManager and optional EventBus.
   * @param {any} audioManager
   * @param {any} [bus]
   */
  attach(audioManager, bus) {
    this.detach();
    this._audioManager = audioManager || null;
    const targetBus = bus || audioManager?._eventBus || null;
    if (targetBus && typeof targetBus.on === 'function') {
      this._bindBus(targetBus);
    }
    try { penthouseAcoustics.attach(audioManager, targetBus); } catch { /* noop */ }
    return this;
  }

  update(dt, frameState) {
    try { penthouseAcoustics.update(dt, frameState); } catch { /* noop */ }
    try { employeeSfx.update(dt, frameState); } catch { /* noop */ }
  }

  /**
   * Unified dispatcher called by AudioManager.playDestruction(type, pos, intensity).
   * @param {string} type
   * @param {any} [opts]
   */
  play(type, opts = {}) {
    const key = norm(type).replace(/^env_/, '').replace(/^prop_/, '');
    const pos = opts.pos || null;
    const intensity = opts.intensity ?? 1.0;

    if (key === 'elevator_ding' || key === 'elevator_arrive') {
      this.playElevatorArrival(pos || { x: -14, y: 1.5, z: 0 });
      return true;
    }
    if (key === 'elevator_doors' || key === 'elevator_open') {
      this._trigger('env_elevator_doors', { pos, gain: 0.75 * intensity });
      return true;
    }
    if (key === 'skylight_open') {
      this.playSkylightOpen();
      return true;
    }
    if (key === 'chandelier_rain' || key === 'chandelier_crash' || key === 'chandelier') {
      this.playChandelierRain(pos);
      return true;
    }
    if (key === 'rack_topple' || key === 'server_rack' || key === 'rack') {
      this.playServerRackDrop(pos);
      return true;
    }
    if (key === 'debris_glass' || key === 'debris_metal' || key === 'debris_marble') {
      this.playDebrisBounce(key.replace('debris_', ''), pos, intensity);
      return true;
    }
    if (key === 'breaker_off' || key === 'power_down' || key === 'lights_off') {
      this._trigger('env_breaker_off', { pos, gain: 0.74 * intensity, forceSynth: true });
      return true;
    }
    if (key === 'thunder' || key === 'thunder_distant') {
      this._trigger('env_thunder_distant', { pos, gain: 0.7 * intensity });
      return true;
    }
    if (PROP_KIND_DESTROY_SFX[key] || INTERACTIVE_SFX[key]) {
      this.playPropDestroyed({ kind: key, interactiveEffect: key, pos, impulse: intensity });
      return true;
    }
    const resolved = resolveWorldSfxId(type) || resolveWorldSfxId(`env_${key}`);
    if (resolved) {
      this._trigger(resolved, { pos, gain: (WORLD_SFX_MANIFEST[resolved]?.gain ?? 0.9) * intensity });
      return true;
    }
    return false;
  }

  detach() {
    for (const off of this._unsubs) {
      try { off(); } catch { /* noop */ }
    }
    this._unsubs = [];
    for (const t of this._timers) clearTimeout(t);
    this._timers.clear();
    this._stopThunderLoop();
    try { penthouseAcoustics.detach(); } catch { /* noop */ }
  }

  _schedule(ms, fn) {
    const id = setTimeout(() => {
      this._timers.delete(id);
      try { fn(); } catch { /* noop */ }
    }, ms);
    this._timers.add(id);
    return id;
  }

  _bindBus(bus) {
    const on = (ev, fn) => {
      const off = bus.on(ev, fn);
      if (typeof off === 'function') this._unsubs.push(off);
    };

    on('run:started', (ev) => {
      this.resetArenaState();
      if (Array.isArray(ev?.rosterIds) && ev.rosterIds.length > 0) {
        this._totalWaves = ev.rosterIds.length;
      }
      this.setPhaseAmbience(1, 0);
    });

    on('wave:started', (ev) => {
      if (typeof ev?.totalWaves === 'number' && ev.totalWaves > 0) {
        this._totalWaves = ev.totalWaves;
      }
      this.playElevatorArrival(ev?.pos || { x: -14, y: 1.5, z: 0 });
    });

    on('wave:cleared', (ev) => {
      const total = Math.max(1, Number(ev?.totalWaves ?? this._totalWaves ?? 10));
      const cleared = Number(ev?.waveIndex ?? 0) + 1;
      const ratio = Math.max(0, Math.min(1, cleared / total));
      this.onEmployeeCleared(ratio);
    });

    on('boss:phase2:start', () => {
      this.onPhase2Transform();
    });

    on('run:ended', (ev) => {
      this._stopThunderLoop();
      if (ev?.victory) {
        this.setPhaseAmbience(1, 1.0);
      }
    });

    on('arena:prop:damaged', (ev) => {
      this.playPropDamaged(ev);
    });

    on('arena:prop:destroyed', (ev) => {
      this.playPropDestroyed(ev);
    });

    on('arena:interactive', (ev) => {
      this.playInteractiveTrigger(ev);
    });
  }

  resetArenaState() {
    this._propsDestroyedCount = 0;
    this._emptinessRatio = 0;
    this._phase = 1;
    this._stopThunderLoop();
  }

  getDestructionLevel() {
    return Math.min(1, this._propsDestroyedCount / 10);
  }

  _trigger(id, opts = {}) {
    const am = this._audioManager;
    const entry = WORLD_SFX_MANIFEST[id];
    const baseGain = entry?.gain ?? 0.9;
    const gainScale = opts.gain != null ? Math.max(0.15, Math.min(1.6, opts.gain / Math.max(0.1, baseGain))) : 1.0;
    let routedToManager = false;
    let hasSample = false;

    if (am && typeof am.playSfx === 'function') {
      try {
        hasSample = Boolean(entry?.src && am._bufferCache?.has(entry.src));
        const res = am.playSfx(id, {
          pos: opts.pos,
          gain: gainScale,
          pitch: opts.pitch ?? 1.0,
          bus: entry?.bus || 'sfx',
          loop: opts.loop ?? entry?.loop ?? false,
        });
        if (res === 'skipped') return true; // just played: no second one, and no stand-in for it
        routedToManager = Boolean(res);
      } catch {
        routedToManager = false;
      }
    }

    const buses = am && typeof am.getBuses === 'function' ? am.getBuses() : null;
    if (buses?.ctx && buses?.sfx && !entry?.loop) {
      const dest = entry?.bus === 'ambient' && buses.ambient ? buses.ambient : buses.sfx;
      if (!routedToManager) {
        playWorldSynthLayer(buses.ctx, dest, id, {
          gain: opts.gain ?? baseGain,
          pitch: opts.pitch ?? 1.0,
          fallbackOnly: true,
          intensity: opts.intensity ?? 1.0,
        });
      } else if ((hasSample && entry?.synthLayer) || opts.forceSynth) {
        playWorldSynthLayer(buses.ctx, dest, id, {
          gain: (opts.gain ?? baseGain) * 0.85,
          pitch: opts.pitch ?? 1.0,
          fallbackOnly: false,
          intensity: opts.intensity ?? 1.0,
        });
      }
    }
    return true;
  }

  // =========================================================================
  // PUBLIC DESTRUCTION & ENVIRONMENT API
  // =========================================================================

  /**
   * Play material-appropriate impact crack when a prop takes damage without breaking yet.
   */
  playPropDamaged(ev = {}) {
    const kind = norm(ev.kind || ev.propKind);
    const mat = PROP_DEBRIS_MATERIAL[kind] || this._inferMaterialFromZone(ev.zoneId, ev.propId);
    const dmgScale = Math.max(0.4, Math.min(1.0, (ev.impulse ?? 1) * 0.7));
    if (mat === 'glass') {
      this._trigger('env_debris_glass', { pos: ev.pos, gain: 0.45 * dmgScale, pitch: 1.08 });
    } else if (mat === 'metal') {
      this._trigger('env_debris_metal', { pos: ev.pos, gain: 0.52 * dmgScale, pitch: 0.95 });
    } else {
      this._trigger('env_marble_crack', { pos: ev.pos, gain: 0.56 * dmgScale, pitch: 1.1 });
    }
  }

  /**
   * Play full cinema-grade zone/prop destruction + staggered secondary debris cascade!
   */
  playPropDestroyed(ev = {}) {
    this._propsDestroyedCount += 1;
    // Couple arena destruction -> employee glass-crunch footsteps!
    try { employeeSfx.setArenaDebrisLevel(this.getDestructionLevel()); } catch { /* noop */ }
    const kind = norm(ev.kind || ev.propKind);
    const propId = norm(ev.propId);
    const zoneId = norm(ev.zoneId);
    const interactive = norm(ev.interactiveTrigger || ev.interactiveEffect);
    const pos = ev.pos || null;

    let primaryId = INTERACTIVE_SFX[interactive] || PROP_KIND_DESTROY_SFX[kind] || null;
    if (!primaryId) {
      if (propId.includes('oven')) primaryId = 'env_oven_burst';
      else if (propId.includes('espresso')) primaryId = 'env_oven_burst';
      else if (propId.includes('qa_box') || propId.includes('devkit')) primaryId = 'emp_kyle_box_bonk';
      else if (propId.includes('jacket') || propId.includes('vault')) primaryId = 'env_jacket_vault';
      else if (propId.includes('chandelier')) primaryId = 'env_chandelier_rain';
      else if (propId.includes('rack') || propId.includes('spatula') || propId.includes('ops_alcove')) primaryId = 'env_rack_topple';
      else if (propId.includes('monitor') || propId.includes('teleprompter') || propId.includes('ticker')) primaryId = 'env_monitor_pop';
      else if (propId.includes('chair')) primaryId = 'env_debris_metal';
      else if (propId.includes('table')) primaryId = 'env_table_snap';
      else if (propId.includes('desk')) primaryId = 'env_desk_smash';
      else if (propId.includes('award') || propId.includes('trophy') || propId.includes('archive') || propId.includes('chart')) primaryId = 'env_glass_shatter';
      else if (zoneId.includes('kitchen')) primaryId = 'env_oven_burst';
      else if (zoneId.includes('boardroom')) primaryId = 'env_table_snap';
      else if (zoneId.includes('ceiling') || zoneId.includes('gantry')) primaryId = 'env_chandelier_rain';
      else if (zoneId.includes('elevator')) primaryId = 'env_glass_shatter';
      else primaryId = 'env_marble_crack';
    }

    if (primaryId === 'env_oven_burst') {
      this._lastOvenBurstMs = performance?.now ? performance.now() : Date.now();
    }
    this._trigger(primaryId, {
      pos,
      gain: 0.98,
      pitch: propId.includes('espresso') ? 1.24 : 1.0,
      forceSynth: true,
      intensity: 1.1,
    });

    // Special bonus reaction cues for signature arena-layout.js props
    if (interactive === 'secret_jacket_13' || propId.includes('jacket_vault')) {
      try { penthouseAcoustics.playShinyJacketChord(); } catch { /* noop */ }
    } else if (interactive === 'market_correction' || propId.includes('awards_pedestal')) {
      try { penthouseAcoustics.playMarketTickerShock(false); } catch { /* noop */ }
    } else if (interactive === 'boardroom_chair_barrage' || propId.includes('boardroom_table')) {
      this._schedule(180, () => this.playDebrisBounce('metal', pos, 0.85));
      this._schedule(360, () => this.playDebrisBounce('metal', pos, 0.65));
    }

    // Staggered secondary debris settling cascade (makes destruction feel truly triple-A!)
    const mat = PROP_DEBRIS_MATERIAL[kind] || this._inferMaterialFromZone(zoneId, propId);
    this._schedule(240 + Math.floor(Math.random() * 140), () => {
      this.playDebrisBounce(mat, pos, 0.72);
    });
    if (mat === 'glass' || primaryId === 'env_monitor_pop' || primaryId === 'env_jacket_vault') {
      this._schedule(540 + Math.floor(Math.random() * 200), () => {
        this.playDebrisBounce('glass', pos, 0.45);
      });
    }
  }

  playInteractiveTrigger(ev = {}) {
    const kind = norm(ev?.kind || ev?.interactiveEffect);
    const sfxId = INTERACTIVE_SFX[kind] || 'env_oven_burst';
    const now = performance?.now ? performance.now() : Date.now();
    // Dedupe same-tick PROP_DESTROYED + ARENA_INTERACTIVE oven bursts!
    if (sfxId === 'env_oven_burst' && now - this._lastOvenBurstMs < 180) return;
    if (sfxId === 'env_oven_burst') this._lastOvenBurstMs = now;
    this._trigger(sfxId, { pos: ev?.pos || null, gain: 1.0, forceSynth: true, intensity: 1.25 });
  }

  playDebrisBounce(material = 'marble', pos = null, intensity = 0.65) {
    const now = performance?.now ? performance.now() : Date.now();
    if (now - this._lastDebrisMs < 55) return;
    this._lastDebrisMs = now;

    const m = norm(material);
    const sfxId = m === 'glass' ? 'env_debris_glass' : m === 'metal' ? 'env_debris_metal' : 'env_debris_marble';
    this._trigger(sfxId, {
      pos,
      gain: Math.max(0.2, Math.min(0.85, intensity * 0.68)),
      pitch: 0.9 + Math.random() * 0.24,
    });
  }

  playElevatorArrival(pos = { x: -14, y: 1.5, z: 0 }) {
    this._trigger('env_elevator_ding', { pos, gain: 0.86, forceSynth: true });
    this._schedule(420, () => {
      this._trigger('env_elevator_doors', { pos, gain: 0.72 });
    });
  }

  playSkylightOpen() {
    this._trigger('env_skylight_open', { gain: 0.98 });
  }

  playChandelierRain(pos = { x: 0, y: 3, z: 0 }) {
    this._trigger('env_chandelier_rain', { pos, gain: 0.96, forceSynth: true });
  }

  playServerRackDrop(pos = null) {
    this._trigger('env_rack_topple', { pos, gain: 0.98, forceSynth: true });
    this._schedule(320, () => this.playDebrisBounce('metal', pos, 0.75));
  }

  playMarbleQuake(pos = null) {
    this._trigger('env_marble_crack', { pos, gain: 0.96, forceSynth: true });
    this._schedule(260, () => this.playDebrisBounce('marble', pos, 0.78));
  }

  /**
   * Called each time an employee is beaten: powers down another wing of the outer office!
   * @param {number} emptinessRatio 0..1
   */
  onEmployeeCleared(emptinessRatio) {
    this._emptinessRatio = Math.max(0, Math.min(1, Number(emptinessRatio) || 0));
    this._schedule(720, () => {
      this._trigger('env_breaker_off', {
        gain: 0.58 + this._emptinessRatio * 0.22,
        pitch: 1.02 - this._emptinessRatio * 0.1,
        forceSynth: true,
      });
    });
    if (this._phase === 1) {
      this.setPhaseAmbience(1, this._emptinessRatio);
    }
  }

  /**
   * Phase 2 transformation: retract penthouse skylight, open roof to howling storm + distant thunder!
   */
  onPhase2Transform() {
    this._phase = 2;
    this.playSkylightOpen();
    this._schedule(900, () => {
      this._trigger('env_thunder_distant', { gain: 0.74 });
    });
    this.setPhaseAmbience(2, this._emptinessRatio);
    this._startThunderLoop();
  }

  /**
   * Set/crossfade the active room ambience loop via AudioManager if supported.
   * @param {1|2} phase
   * @param {number} emptinessRatio 0..1
   */
  setPhaseAmbience(phase = 1, emptinessRatio = 0) {
    this._phase = phase;
    this._emptinessRatio = emptinessRatio;
    const targetMode =
      phase === 2
        ? 'penthouse_p2'
        : emptinessRatio >= 0.7
          ? 'empty_penthouse'
          : 'penthouse_p1';

    if (targetMode === this._activeAmbienceId) return;
    this._activeAmbienceId = targetMode;

    const am = this._audioManager;
    if (!am) return;
    if (typeof am.setAmbience === 'function') {
      try { am.setAmbience(targetMode); } catch { /* noop */ }
    }
  }

  _startThunderLoop() {
    this._stopThunderLoop();
    const tick = () => {
      if (this._phase !== 2) return;
      this._trigger('env_thunder_distant', {
        gain: 0.42 + Math.random() * 0.28,
        pitch: 0.88 + Math.random() * 0.2,
      });
      this._stormThunderTimer = setTimeout(tick, 18000 + Math.floor(Math.random() * 14000));
    };
    this._stormThunderTimer = setTimeout(tick, 14000 + Math.floor(Math.random() * 8000));
  }

  _stopThunderLoop() {
    if (this._stormThunderTimer) {
      clearTimeout(this._stormThunderTimer);
      this._stormThunderTimer = null;
    }
  }

  _inferMaterialFromZone(zoneId, propId) {
    const z = norm(zoneId);
    const p = norm(propId);
    if (p.includes('glass') || p.includes('monitor') || p.includes('vault') || p.includes('window') || z.includes('elevator')) {
      return 'glass';
    }
    if (p.includes('rack') || p.includes('oven') || p.includes('chair') || p.includes('gantry') || z.includes('kitchen')) {
      return 'metal';
    }
    return 'marble';
  }
}

export const destructionSfx = new DestructionSfxEngine();
export default destructionSfx;
