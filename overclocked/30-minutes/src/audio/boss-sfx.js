/**
 * OVERCLOCKED: THE LAST ALL-HANDS — Unified Boss P1 & P2 Attack SFX Controller
 * Owned by Session 92 (@audio). Native ESM (.js), zero dependencies, zero trademarks.
 *
 * Connects:
 *  - BOSS_SFX_MANIFEST (68 mastered MP3s + 150+ studio attack/cinematic aliases)
 *  - playBossSynthLayer (real-time parametric sub-bass, delayed glint, auto-escalating streaks)
 *  - src/contracts/events.js canonical simulation EventBus bridge
 *    (owned cleanly when attached to AudioManager — zero double-triggering!)
 *  - Smart direct-emit deduplication + delayed-swing glint scheduling + roll-catch dopamine crunch
 */

import { BOSS_SFX_MANIFEST, CANONICAL_BOSS_SFX, BOSS_SFX_ALIASES } from './sfx-boss-manifest.js';
import { playBossSynthLayer, resolveBossSfxId } from './boss-sfx-layers.js';

export { BOSS_SFX_MANIFEST, CANONICAL_BOSS_SFX, BOSS_SFX_ALIASES, playBossSynthLayer, resolveBossSfxId };

/** Attack ID -> stage SFX mapping (zero trademarks, mirrors all 24 P1 & P2 attacks). */
export const BOSS_ATTACK_STAGE_MAP = Object.freeze({
  // Phase 1
  p1_oven_pull:          { windup: 'p1_01_oven_telegraph', active: 'p1_01_oven_slam', impact: 'boss_hit_heavy' },
  p1_chair_cleave:       { windup: 'boss_telegraph_heavy', active: 'p1_02_cleave_spin', impact: 'boss_hit_heavy', delayed: true },
  p1_wafer_discus:       { windup: 'boss_telegraph_light', active: 'p1_03_wafer_throw', detonate: 'p1_03_wafer_split', impact: 'boss_hit_heavy' },
  p1_hockey_stick:       { windup: 'boss_telegraph_heavy', active: 'p1_04_hockey_erupt', impact: 'boss_hit_heavy' },
  p1_buy_more_barrage:   { windup: 'boss_telegraph_heavy', active: 'p1_05_missile_launch', impact: 'p1_05_missile_hit', detonate: 'p1_05_missile_hit' },
  p1_pink_slip_grab:     { windup: 'boss_telegraph_grab',  active: 'p1_06_grab_lunge', impact: 'p1_06_grab_slam', delayed: true },
  p1_caster_drift:       { windup: 'p1_07_drift_spool',    active: 'p1_07_drift_charge', impact: 'boss_hit_heavy' },
  p1_coolant_spill:      { windup: 'boss_telegraph_light', active: 'p1_08_coolant_splash', detonate: 'p1_08_coolant_ignite', impact: 'p1_08_coolant_ignite' },
  p1_flat_org_combo:     { windup: 'boss_telegraph_light', active: 'p1_09_combo_whip', impact: 'p1_09_combo_smash' },
  p1_laser_sweep:        { windup: 'boss_telegraph_heavy', active: 'p1_10_laser_sweep', detonate: 'p1_10_laser_detonate', impact: 'p1_10_laser_detonate' },
  p1_rack_drop:          { windup: 'p1_11_rack_warning',   active: 'p1_11_rack_crash', detonate: 'p1_11_rack_detonate', impact: 'p1_11_rack_crash' },
  p1_table_quake:        { windup: 'p1_12_quake_charge',   active: 'p1_12_quake_boom', impact: 'p1_12_quake_boom', delayed: true },

  // Phase 2
  p2_frame_gen_combo:    { windup: 'boss_telegraph_light', active: 'p2_01_phantom_slash', echo: 'p2_01_phantom_echo', impact: 'p2_01_phantom_echo' },
  p2_prism_cataclysm:    { windup: 'p2_02_prism_chime',    active: 'p2_02_prism_beam', detonate: 'p2_02_prism_shatter', impact: 'p2_02_prism_shatter' },
  p2_fan_maelstrom:      { windup: 'p2_03_maelstrom_suck', active: 'p2_03_maelstrom_suck', detonate: 'p2_03_maelstrom_blast', impact: 'p2_03_maelstrom_blast' },
  p2_wafer_judgment:     { windup: 'p2_04_halberd_charge', active: 'p2_04_halberd_cross', detonate: 'p2_04_halberd_fissure', impact: 'p2_04_halberd_fissure', delayed: true },
  p2_matrix_meteor:      { windup: 'p2_05_matrix_fall',    active: 'p2_05_matrix_fall', impact: 'p2_05_matrix_impact', detonate: 'p2_05_matrix_impact' },
  p2_reorg_grab:         { windup: 'boss_telegraph_grab',  active: 'p2_06_reorg_blink', impact: 'p2_06_reorg_cage', detonate: 'p2_06_reorg_slam', delayed: true },
  p2_monolith_prison:    { windup: 'p2_07_monolith_rise',  active: 'p2_07_monolith_rise', detonate: 'p2_07_monolith_crush', impact: 'p2_07_monolith_crush' },
  p2_prism_halos:        { windup: 'p2_08_prism_halo',     active: 'p2_08_prism_halo', detonate: 'p2_08_prism_halo_burst', impact: 'p2_08_prism_halo_burst' },
  p2_thermal_floor:      { windup: 'p2_09_thermal_preheat',active: 'p2_09_thermal_plunge', detonate: 'p2_09_thermal_erupt', impact: 'p2_09_thermal_erupt' },
  p2_bandwidth_blink:    { windup: 'boss_telegraph_light', active: 'p2_10_bandwidth_blink', detonate: 'p2_10_bandwidth_detonate', impact: 'boss_hit_heavy' },
  p2_stock_skybeam:      { windup: 'p2_11_skybeam_lock',   active: 'p2_11_skybeam_strike', detonate: 'p1_12_quake_boom', impact: 'p2_11_skybeam_strike' },
  p2_sovereign_supernova:{ windup: 'p2_12_supernova_charge', active: 'p2_12_supernova_blast', detonate: 'p2_12_supernova_beams', impact: 'p2_12_supernova_blast', delayed: true },
});

const PRIORITY_PRELOAD_BOOT = [
  'boss_telegraph_light', 'boss_telegraph_heavy', 'boss_telegraph_grab',
  'boss_hit_light', 'boss_hit_heavy', 'boss_hitstop_crunch', 'boss_guard_break',
  'boss_chair_spin', 'boss_chair_brake', 'p1_01_oven_slam',
];

const PRIORITY_PRELOAD_P1 = [
  'boss_finisher_drop', 'p1_01_oven_telegraph', 'p1_02_cleave_spin',
  'p1_03_wafer_throw', 'p1_03_wafer_split', 'p1_04_hockey_erupt',
  'p1_05_missile_launch', 'p1_05_missile_hit', 'p1_06_grab_lunge', 'p1_06_grab_slam',
  'p1_07_drift_spool', 'p1_07_drift_charge', 'p1_08_coolant_splash', 'p1_08_coolant_ignite',
  'p1_09_combo_whip', 'p1_09_combo_smash', 'p1_10_laser_sweep', 'p1_10_laser_detonate',
  'p1_11_rack_warning', 'p1_11_rack_crash', 'p1_12_quake_charge', 'p1_12_quake_boom',
];

const PRIORITY_PRELOAD_P2 = [
  'p2_overclock_whine', 'p2_chair_shatter', 'p2_wings_unfurl', 'p2_ascend_roar',
  'p2_01_phantom_slash', 'p2_01_phantom_echo', 'p2_02_prism_chime', 'p2_02_prism_beam',
  'p2_03_maelstrom_suck', 'p2_03_maelstrom_blast', 'p2_04_halberd_charge', 'p2_04_halberd_cross',
  'p2_05_matrix_fall', 'p2_05_matrix_impact', 'p2_06_reorg_blink', 'p2_06_reorg_cage', 'p2_06_reorg_slam',
  'p2_07_monolith_rise', 'p2_07_monolith_crush', 'p2_08_prism_halo', 'p2_08_prism_halo_burst',
  'p2_09_thermal_plunge', 'p2_09_thermal_erupt', 'p2_10_bandwidth_blink',
  'p2_11_skybeam_lock', 'p2_11_skybeam_strike', 'p2_12_supernova_charge', 'p2_12_supernova_blast',
];

function nowMs() {
  return typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
}

function extractPos(payload) {
  if (!payload || typeof payload !== 'object') return undefined;
  if (payload.pos && typeof payload.pos.x === 'number') return payload.pos;
  if (typeof payload.x === 'number' && typeof payload.z === 'number') {
    return { x: payload.x, y: Number(payload.y || 0), z: payload.z };
  }
  if (payload.boss) {
    if (payload.boss.pos && typeof payload.boss.pos.x === 'number') return payload.boss.pos;
    if (typeof payload.boss.x === 'number') return { x: payload.boss.x, y: Number(payload.boss.y || 0), z: payload.boss.z };
  }
  if (payload.employee) {
    if (payload.employee.pos && typeof payload.employee.pos.x === 'number') return payload.employee.pos;
    if (typeof payload.employee.x === 'number') return { x: payload.employee.x, y: Number(payload.employee.y || 0), z: payload.employee.z };
  }
  return undefined;
}

export class BossSfxEngine {
  constructor() {
    this.audioManager = null;
    this._bus = null;
    this._unsubs = [];
    this._glintTimers = new Set();
    this._preloadedBoot = false;
    this._preloadedP1 = false;
    this._preloadedP2 = false;
    this._lastDirectSfxMs = 0;
    this._lastSparkMs = 0;
    this._lastBlockedMs = 0;
    this._lastBlinkMs = 0;
  }

  /**
   * Attach to @88's AudioManager singleton (called by AudioManager._wireSingleModule(this, this._eventBus)).
   * Registers all 68 mastered MP3s + 150+ aliases and binds to EventBus cleanly with ZERO duplicate listeners.
   */
  attach(audioManager, eventBus = null) {
    if (!audioManager) return this;
    this.audioManager = audioManager;
    if (typeof audioManager.registerManifest === 'function') {
      audioManager.registerManifest('sfx', BOSS_SFX_MANIFEST);
    }
    if (audioManager.modules && !audioManager.modules.bossSfxLayers) {
      audioManager.modules.bossSfxLayers = { playBossSynthLayer, resolveBossSfxId };
    }
    const targetBus = eventBus || audioManager._eventBus || null;
    if (targetBus && targetBus !== this._bus) {
      this.connectEventBus(targetBus);
    }
    // Keep boot fetch ultra-lean (~350KB); remaining P1/P2 kits warm lazily on wave:started / phase2!
    this.preloadPhase(0);
    return this;
  }

  /**
   * Background warm-load of Boot (0), Phase 1 (1), or Phase 2 (2) boss MP3 buffers.
   */
  preloadPhase(phase = 1) {
    if (!this.audioManager || typeof this.audioManager.loadBuffer !== 'function') return;
    if (phase === 0 && this._preloadedBoot) return;
    if (phase === 1 && this._preloadedP1) return;
    if (phase === 2 && this._preloadedP2) return;
    if (phase === 0) this._preloadedBoot = true;
    if (phase === 1) this._preloadedP1 = true;
    if (phase === 2) this._preloadedP2 = true;

    const list = phase === 0 ? PRIORITY_PRELOAD_BOOT : phase === 2 ? PRIORITY_PRELOAD_P2 : PRIORITY_PRELOAD_P1;
    for (const id of list) {
      const entry = CANONICAL_BOSS_SFX[id];
      if (entry && entry.src) {
        this.audioManager.loadBuffer(entry.src).catch(() => {});
      }
    }
  }

  /**
   * Play any Boss SFX cue (canonical OR custom attack/cinematic alias) with hybrid sample + synth punch!
   */
  play(rawId, opts = {}) {
    if (!rawId) return null;
    const canonical = resolveBossSfxId(rawId);
    const idToPlay = BOSS_SFX_MANIFEST[rawId] ? rawId : (BOSS_SFX_MANIFEST[canonical] ? canonical : rawId);
    const pos = extractPos(opts);
    const merged = {
      ...opts,
      pos,
      gain: opts.gain ?? opts.volume ?? 1.0,
    };

    if (this.audioManager && typeof this.audioManager.playSfx === 'function') {
      const res = this.audioManager.playSfx(idToPlay, merged);
      // AudioManager auto-triggers playBossSynthLayer for p1_/p2_/boss_ prefixes;
      // for non-prefixed aliases (drift_spool, skybeam_*, wafer_*, sfx:rack-*), add the parametric sweetener here!
      const low = String(idToPlay).toLowerCase();
      if (res && !(low.startsWith('p1_') || low.startsWith('p2_') || low.startsWith('boss_'))) {
        const buses = this.audioManager.getBuses?.();
        if (buses?.ctx && buses?.sfx) {
          try {
            playBossSynthLayer(buses.ctx, buses.sfx, canonical, { ...merged, gain: merged.gain * 0.85 });
          } catch (_) {}
        }
      }
      return res;
    }
    return null;
  }

  /**
   * Play a Boss attack stage ('windup' | 'active' | 'impact' | 'detonate' | 'echo') by attackId.
   */
  playAttackStage(attackId, stage = 'active', opts = {}) {
    if (!attackId) return null;
    const entry = BOSS_ATTACK_STAGE_MAP[attackId];
    const cue = entry ? (entry[stage] || entry.active || entry.windup) : resolveBossSfxId(`${attackId}_${stage}`);
    return this.play(cue, opts);
  }

  _scheduleGlint(delayMs, cueId, opts) {
    if (delayMs < 60 || delayMs > 1800) return;
    const timer = setTimeout(() => {
      this._glintTimers.delete(timer);
      this.play(cueId, opts);
    }, delayMs);
    this._glintTimers.add(timer);
  }

  _clearGlints() {
    for (const t of this._glintTimers) clearTimeout(t);
    this._glintTimers.clear();
  }

  /**
   * Bridge @11's canonical src/contracts/events.js EventBus directly into Boss SFX!
   * Note: AudioManager already routes 'audio:sfx' -> playSfx(), so we ONLY track timestamp
   * for smart attack-stage dedup and handle bespoke boss:* / emp:* / world:* choreography.
   */
  connectEventBus(bus) {
    this.disconnectEventBus();
    if (!bus || typeof bus.on !== 'function') return;
    this._bus = bus;

    const sub = (ev, fn) => {
      const off = bus.on(ev, (payload) => {
        try { fn(payload || {}); } catch (_) {}
      });
      if (typeof off === 'function') this._unsubs.push(off);
    };

    // Lazy warm-load full P1 kit on first wave, and P2 kit once high-tier fighters arrive!
    sub('wave:started', (p) => {
      this.preloadPhase(1);
      const empIdx = p.employee?.index ?? ((p.waveIndex ?? 0) + 1);
      if (empIdx >= 5) this.preloadPhase(2);
    });

    // Observe direct ctx.emitSfx ('audio:sfx') solely to prevent double-triggering on windup/active
    // (AudioManager itself plays 'audio:sfx'!)
    sub('audio:sfx', (p) => {
      const id = p.id || p.sfx || p.cue;
      if (!id) return;
      const canonical = resolveBossSfxId(id);
      if (BOSS_SFX_MANIFEST[id] || BOSS_SFX_MANIFEST[canonical]) {
        this._lastDirectSfxMs = nowMs();
        // Add parametric synth layer for non-prefixed boss aliases played via audio:sfx
        const low = String(id).toLowerCase();
        if (!(low.startsWith('p1_') || low.startsWith('p2_') || low.startsWith('boss_'))) {
          const buses = this.audioManager?.getBuses?.();
          if (buses?.ctx && buses?.sfx) {
            try {
              playBossSynthLayer(buses.ctx, buses.sfx, canonical, {
                gain: (p.volume ?? p.gain ?? 1.0) * 0.85,
                pitch: p.pitch ?? 1.0,
                stepIndex: p.stepIndex ?? p.comboStep ?? p.echoIndex ?? p.waveIndex,
              });
            } catch (_) {}
          }
        }
      }
    });

    // Backup event channel used by attack-02-prism-cataclysm.js
    sub('sfx:play', (p) => {
      const id = p.id || p.sfx || p.cue;
      if (id && (nowMs() - this._lastDirectSfxMs) > 30) {
        this.play(id, { pos: extractPos(p), gain: p.volume ?? p.gain ?? 0.9, pitch: p.pitch ?? 1.0 });
      }
    });

    // Boss attack lifecycle (owned by bossSfx — AudioManager defers to us!)
    sub('boss:attack:windup', (p) => {
      this._clearGlints();
      const pos = extractPos(p);
      // If attack's onWindup didn't already fire a direct emitSfx, play canonical stage windup
      if ((nowMs() - this._lastDirectSfxMs) > 65) {
        this.playAttackStage(p.attackId || p.id, 'windup', { pos, comboStep: p.comboStep });
      }
      // Schedule crisp Soulslike pre-release glint chime for heavy delayed roll-catch swings!
      const meta = BOSS_ATTACK_STAGE_MAP[p.attackId || p.id];
      const windupSec = Number(p.windupSec || 0);
      if ((meta?.delayed || windupSec >= 0.72) && windupSec > 0.35) {
        const isGrab = String(p.attackId || '').includes('grab');
        this._scheduleGlint(
          Math.round(windupSec * 680),
          isGrab ? 'boss_telegraph_grab' : 'boss_telegraph_light',
          { pos, gain: 0.72, pitch: isGrab ? 1.12 : 1.32 }
        );
      }
    });

    sub('boss:attack:active', (p) => {
      this._clearGlints();
      const pos = extractPos(p);
      if ((nowMs() - this._lastDirectSfxMs) > 65) {
        this.playAttackStage(p.attackId || p.id, 'active', { pos, comboStep: p.comboStep });
      }
    });

    sub('boss:attack:feint', (p) => {
      this._clearGlints();
      this.play('boss_chair_brake', { pos: extractPos(p), gain: 0.80, pitch: 1.18 });
    });

    sub('boss:grab:connect', (p) => {
      this._clearGlints();
      const isP2 = String(p.attackId || '').startsWith('p2_');
      this.play(isP2 ? 'p2_06_reorg_cage' : 'p1_06_grab_lunge', { pos: extractPos(p), gain: 1.0 });
    });

    sub('boss:grab:slam', (p) => {
      const isP2 = String(p.attackId || '').startsWith('p2_');
      this.play(isP2 ? 'p2_06_reorg_slam' : 'p1_06_grab_slam', { pos: extractPos(p), gain: 1.05 });
      this.audioManager?.triggerHitstop?.(115, 1.2);
    });

    sub('boss:staggered', (p) => {
      this._clearGlints();
      this.play('boss_stagger', { pos: extractPos(p), gain: 1.0 });
    });

    sub('boss:phase2:start', (p) => {
      this._clearGlints();
      this.preloadPhase(2);
      const pos = extractPos(p);
      // Only fire fallback burst if scene-phase2.js isn't already firing direct cues
      if ((nowMs() - this._lastDirectSfxMs) > 90) {
        this.play('p2_chair_shatter', { pos, gain: 1.0 });
        if (p.firstTime === false) {
          this._scheduleGlint(280, 'p2_wings_unfurl', { pos, gain: 0.96 });
        }
      }
    });

    sub('boss:phase2:done', (p) => {
      if ((nowMs() - this._lastDirectSfxMs) > 120) {
        this.play('p2_ascend_roar', { pos: extractPos(p), gain: 0.92 });
      }
    });

    // Visceral impact feedback: Light / Heavy / Roll-Catch Crunch / Guard Break / Slow-Mo Finisher!
    sub('emp:hit', (p) => {
      const pos = extractPos(p);
      const dmg = Number(p.damage || 0);
      if (p.isRollCatch || p.isCounter || dmg >= 85) {
        this.play('boss_hit_heavy', {
          pos,
          gain: p.isRollCatch ? 1.05 : 0.95,
          pitch: p.isRollCatch ? 0.92 : 1.0,
        });
        if (p.isRollCatch || p.isCounter) {
          this.play('boss_hitstop_crunch', { pos, gain: 0.88, pitch: 1.04 });
        }
      } else {
        this.play('boss_hit_light', { pos, gain: 0.88 });
      }
    });

    sub('emp:block', (p) => {
      if (p.guardBroken) {
        this.play('boss_guard_break', { pos: extractPos(p), gain: 1.05 });
        this.audioManager?.triggerHitstop?.(125, 1.2);
      }
    });

    sub('emp:dead', (p) => {
      this._clearGlints();
      // Balanced at 0.86 so it fuses cleanly with reactive-commentary.js's finisher stinger!
      this.play('boss_finisher_drop', { pos: extractPos(p), gain: 0.86 });
    });

    // Tactile Boss Controller interactivity (Delayed Roll-Catch Hold, Thermal Throttle, Blink, Sparks, Cooldown Click)
    sub('boss:attack_hold_start', (p) => {
      const buses = this.audioManager?.getBuses?.();
      if (buses?.ctx && buses?.sfx) {
        try {
          playBossSynthLayer(buses.ctx, buses.sfx, 'boss_hold_coil', {
            gain: 0.72,
            maxDelay: p.maxDelay ?? 0.65,
            pitch: String(p.attackId || '').startsWith('p2_') ? 1.18 : 1.0,
          });
        } catch (_) {}
      }
    });

    sub('boss:attack_hold_release', (p) => {
      this._clearGlints();
      const held = Number(p.holdDelayElapsed || 0);
      if (held >= 0.12) {
        const buses = this.audioManager?.getBuses?.();
        if (buses?.ctx && buses?.sfx) {
          try {
            playBossSynthLayer(buses.ctx, buses.sfx, 'boss_hold_snap', {
              gain: 0.88,
              bonusMult: p.bonusMult ?? (1.0 + Math.min(0.25, held * 0.4)),
              pitch: String(p.attackId || '').startsWith('p2_') ? 1.15 : 1.0,
            });
          } catch (_) {}
        }
      }
    });

    sub('boss:thermal_throttle', (p) => {
      this._clearGlints();
      this.play('boss_thermal_throttle', { pos: extractPos(p), gain: 0.98 });
    });

    sub('boss:blink', (p) => {
      const t = nowMs();
      if (t - this._lastBlinkMs < 130) return;
      this._lastBlinkMs = t;
      this.play('p2_06_reorg_blink', { pos: extractPos(p.to || p), gain: 0.84, pitch: 1.08 });
    });

    sub('boss:caster_sparks', (p) => {
      const t = nowMs();
      if (t - this._lastSparkMs < 190) return;
      this._lastSparkMs = t;
      const intensity = Math.max(0.25, Math.min(1.0, Number(p.intensity ?? 0.6)));
      const buses = this.audioManager?.getBuses?.();
      if (buses?.ctx && buses?.sfx) {
        try { playBossSynthLayer(buses.ctx, buses.sfx, 'boss_caster_spark', { gain: 0.55 * intensity }); } catch (_) {}
      }
    });

    sub('boss:attack_blocked', (p) => {
      const t = nowMs();
      if (t - this._lastBlockedMs < 180) return;
      this._lastBlockedMs = t;
      const buses = this.audioManager?.getBuses?.();
      if (buses?.ctx && buses?.sfx) {
        try {
          playBossSynthLayer(buses.ctx, buses.sfx, p.reason === 'ult_charge' ? 'boss_blocked_ult' : 'boss_blocked_cd', { gain: 0.65 });
        } catch (_) {}
      }
    });

    sub('boss:shatter_flask', (p) => {
      this.play('boss_guard_break', { pos: extractPos(p), gain: 0.86, pitch: 1.28 });
    });

    sub('world:hazard:detonate', (p) => {
      const kind = String(p.kind || p.attackId || '').toLowerCase();
      const pos = extractPos(p);
      if (kind.includes('coolant')) this.play('p1_08_coolant_ignite', { pos });
      else if (kind.includes('fissure')) this.play('p2_04_halberd_fissure', { pos });
      else if (kind.includes('thermal')) this.play('p2_09_thermal_erupt', { pos });
      else if (kind.includes('prism')) this.play('p2_02_prism_shatter', { pos });
      else if (kind.includes('laser')) this.play('p1_10_laser_detonate', { pos });
      else if (kind.includes('rack')) this.play('p1_11_rack_detonate', { pos });
      else if (kind.includes('monolith')) this.play('p2_07_monolith_crush', { pos });
    });

    sub('world:projectile:hit', (p) => {
      const kind = String(p.kind || p.visualTag || p.attackId || '').toLowerCase();
      const pos = extractPos(p);
      if (kind.includes('wafer')) this.play('p1_03_wafer_split', { pos, gain: 0.86 });
      else if (kind.includes('missile') || kind.includes('crate') || kind.includes('gpu')) this.play('p1_05_missile_hit', { pos });
      else if (kind.includes('matrix') || kind.includes('meteor')) this.play('p2_05_matrix_impact', { pos });
      else if (kind.includes('halo') || kind.includes('saw')) this.play('p2_08_prism_halo_burst', { pos });
      else if (kind.includes('prism') || kind.includes('shard')) this.play('p2_02_prism_shatter', { pos, gain: 0.82 });
    });

    // Surprise AAA Systems Reactivity (Severance Relics, Combat Feel, Compliance, Facilities, Keynote)
    sub('relic:revoked', (p) => {
      this.play('relic_revoked', { pos: extractPos(p.relic || p), gain: 0.94 });
    });
    sub('relic:ghost_echo', (p) => {
      this.play('relic_ghost_echo', { pos: extractPos(p.relic || p), gain: 0.72 });
    });
    sub('combat:feel:variety', (p) => {
      const buses = this.audioManager?.getBuses?.();
      if (buses?.ctx && buses?.sfx) {
        try {
          playBossSynthLayer(buses.ctx, buses.sfx, 'feel_variety', {
            gain: 0.75,
            stepIndex: Math.max(0, Number(p.streak || 1) - 1),
          });
        } catch (_) {}
      }
    });
    sub('combat:feel:slowmo', () => {
      const buses = this.audioManager?.getBuses?.();
      if (buses?.ctx && buses?.sfx) {
        try { playBossSynthLayer(buses.ctx, buses.sfx, 'feel_slowmo', { gain: 0.82 }); } catch (_) {}
      }
    });
    sub('compliance:stamp_flash', (p) => {
      this.play('compliance_stamp', { pos: extractPos(p), gain: 0.86 });
    });
    sub('facilities:brownout', (p) => {
      this.play('facilities_brownout', { pos: extractPos(p), gain: 0.96 });
    });
    sub('keynote:taunt', (p) => {
      this.play('boss_telegraph_light', { pos: extractPos(p), gain: 0.65, pitch: 1.24 });
    });
  }

  disconnectEventBus() {
    this._clearGlints();
    for (const off of this._unsubs) {
      try { off(); } catch (_) {}
    }
    this._unsubs = [];
    this._bus = null;
  }

  dispose() {
    this.disconnectEventBus();
    this.audioManager = null;
  }
}

export const bossSfx = new BossSfxEngine();
export default bossSfx;
