/**
 * OVERCLOCKED: THE LAST ALL-HANDS — Employee Combat SFX Engine (All 13 Employees)
 * Owned by Session 93 (@audio). Native ES Module (.js), zero build step, zero external deps.
 *
 * Bridges pure-sim employee combat events (EVENTS.EMP_*, EVENTS.BOSS_HIT, EVENTS.WORLD_HAZARD_*)
 * to bespoke sample + procedural Web Audio layered foley:
 *  - All 13 employees' signature weapons (Devon's lanyard whip -> Kyle's dual mechanical keyboards!)
 *  - Readable soulslike tells: panic-roll pitch escalation, stamina exhaustion heartbeat/gasp,
 *    espresso-thermos heal pop/interrupt, greatshield guard-break shatter, ringing katana parry!
 *  - Arena debris coupling: footsteps subtly crunch glass shards as the Prism Penthouse gets wrecked.
 */

import { WORLD_SFX_MANIFEST, WORLD_SFX_ALIASES, resolveWorldSfxId, playWorldSynthLayer } from './sfx-world-manifest.js';

/** Map normalized employee keys & weaponTypes -> bespoke signature SFX IDs */
const EMPLOYEE_WEAPON_SFX = Object.freeze({
  // By employee ID / first name
  emp_01_devon: { light: 'emp_lanyard_whip', heavy: 'emp_lanyard_whip', special: 'emp_lanyard_whip' },
  devon: { light: 'emp_lanyard_whip', heavy: 'emp_lanyard_whip', special: 'emp_lanyard_whip' },

  emp_02_chloe: { light: 'emp_stylus_zip', heavy: 'emp_swing_light', special: 'emp_stylus_zip' },
  chloe: { light: 'emp_stylus_zip', heavy: 'emp_swing_light', special: 'emp_stylus_zip' },

  emp_03_marcus: { light: 'emp_dual_dash_slash', heavy: 'emp_dual_dash_slash', special: 'emp_dual_dash_slash' },
  marcus: { light: 'emp_dual_dash_slash', heavy: 'emp_dual_dash_slash', special: 'emp_dual_dash_slash' },

  emp_04_priya: { light: 'emp_swing_heavy', heavy: 'emp_swing_heavy', special: 'emp_mine_arm', mine: 'emp_mine_arm' },
  priya: { light: 'emp_swing_heavy', heavy: 'emp_swing_heavy', special: 'emp_mine_arm', mine: 'emp_mine_arm' },

  emp_05_toby: { light: 'emp_swing_light', heavy: 'emp_greatshield_bash', special: 'emp_greatshield_bash' },
  toby: { light: 'emp_swing_light', heavy: 'emp_greatshield_bash', special: 'emp_greatshield_bash' },

  emp_06_elena: { light: 'emp_prism_blades', heavy: 'emp_prism_blades', special: 'emp_prism_blades' },
  elena: { light: 'emp_prism_blades', heavy: 'emp_prism_blades', special: 'emp_prism_blades' },

  emp_07_darius: { light: 'emp_swing_light', heavy: 'emp_katana_draw', special: 'emp_katana_draw', parry: 'emp_parry' },
  darius: { light: 'emp_swing_light', heavy: 'emp_katana_draw', special: 'emp_katana_draw', parry: 'emp_parry' },

  emp_08_sora: { light: 'emp_scythe_arc', heavy: 'emp_scythe_arc', special: 'emp_blink_warp', blink: 'emp_blink_warp' },
  sora: { light: 'emp_scythe_arc', heavy: 'emp_scythe_arc', special: 'emp_blink_warp', blink: 'emp_blink_warp' },

  emp_09_gideon: { light: 'emp_swing_heavy', heavy: 'emp_wafer_greatsword', special: 'emp_wafer_greatsword' },
  gideon: { light: 'emp_swing_heavy', heavy: 'emp_wafer_greatsword', special: 'emp_wafer_greatsword' },

  emp_10_maren: { light: 'emp_twin_spear', heavy: 'emp_twin_spear', special: 'emp_twin_spear' },
  maren: { light: 'emp_twin_spear', heavy: 'emp_twin_spear', special: 'emp_twin_spear' },

  emp_11_auditor: { light: 'emp_auditor_chains', heavy: 'emp_auditor_chains', special: 'emp_auditor_chains' },
  auditor: { light: 'emp_auditor_chains', heavy: 'emp_auditor_chains', special: 'emp_auditor_chains' },
  quinn: { light: 'emp_auditor_chains', heavy: 'emp_auditor_chains', special: 'emp_auditor_chains' },

  emp_12_hank: { light: 'emp_swing_heavy', heavy: 'emp_hank_buffer', special: 'emp_hank_buffer' },
  hank: { light: 'emp_swing_heavy', heavy: 'emp_hank_buffer', special: 'emp_hank_buffer' },

  emp_13_kyle: { light: 'emp_kyle_keyboards', heavy: 'emp_kyle_keyboards', special: 'emp_kyle_keyboards' },
  kyle: { light: 'emp_kyle_keyboards', heavy: 'emp_kyle_keyboards', special: 'emp_kyle_keyboards' },

  // By weaponType (from src/contracts/employee.js)
  lanyard_whip: { light: 'emp_lanyard_whip', heavy: 'emp_lanyard_whip', special: 'emp_lanyard_whip' },
  stylus_rapier: { light: 'emp_stylus_zip', heavy: 'emp_swing_light', special: 'emp_stylus_zip' },
  dual_blades: { light: 'emp_dual_dash_slash', heavy: 'emp_dual_dash_slash', special: 'emp_dual_dash_slash' },
  server_halberd: { light: 'emp_swing_heavy', heavy: 'emp_swing_heavy', special: 'emp_mine_arm' },
  greatshield_spear: { light: 'emp_swing_light', heavy: 'emp_greatshield_bash', special: 'emp_greatshield_bash' },
  twinblades: { light: 'emp_prism_blades', heavy: 'emp_prism_blades', special: 'emp_prism_blades' },
  katana: { light: 'emp_swing_light', heavy: 'emp_katana_draw', special: 'emp_katana_draw' },
  scythe: { light: 'emp_scythe_arc', heavy: 'emp_scythe_arc', special: 'emp_blink_warp' },
  greatsword: { light: 'emp_swing_heavy', heavy: 'emp_wafer_greatsword', special: 'emp_wafer_greatsword' },
  twin_spear: { light: 'emp_twin_spear', heavy: 'emp_twin_spear', special: 'emp_twin_spear' },
  red_tape_hammer: { light: 'emp_auditor_chains', heavy: 'emp_auditor_chains', special: 'emp_auditor_chains' },
  floor_buffer: { light: 'emp_swing_heavy', heavy: 'emp_hank_buffer', special: 'emp_hank_buffer' },
  dual_keyboards: { light: 'emp_kyle_keyboards', heavy: 'emp_kyle_keyboards', special: 'emp_kyle_keyboards' },
});

function normKey(s) {
  return String(s || '').trim().toLowerCase().replace(/-/g, '_');
}

function lookupWeaponProfile(employeeId, weaponType) {
  const wKey = normKey(weaponType);
  if (wKey && EMPLOYEE_WEAPON_SFX[wKey]) return EMPLOYEE_WEAPON_SFX[wKey];
  const eKey = normKey(employeeId);
  if (eKey && EMPLOYEE_WEAPON_SFX[eKey]) return EMPLOYEE_WEAPON_SFX[eKey];
  // Partial match (e.g. 'emp_01_devon_park' -> 'devon')
  for (const k of Object.keys(EMPLOYEE_WEAPON_SFX)) {
    if (eKey.includes(k)) return EMPLOYEE_WEAPON_SFX[k];
  }
  return null;
}

export class EmployeeSfxEngine {
  constructor() {
    this._audioManager = null;
    this._unsubs = [];
    this._activeEmployeeId = null;
    this._activeWeaponType = null;
    this._arenaDebrisLevel = 0; // 0..1 glass/rubble scatter under footsteps
    this._panicChain = 0;
    this._lastRollMs = -10000;
    this._lastStepMs = -10000;
    this._lastBossHitMs = -10000;
    // Distance-integrated spatial footstep tracker (drives live marble + shattered-glass footsteps!)
    this._prevEmpPos = null;
    this._strideAccum = 0;
    this._stepParity = 0;
  }

  /**
   * Attach to AudioManager and optional EventBus.
   * Registers WORLD_SFX_ALIASES into AudioManager so any alias resolves natively.
   * @param {any} audioManager
   * @param {any} [bus]
   */
  attach(audioManager, bus) {
    this.detach();
    this._audioManager = audioManager || null;
    if (audioManager && typeof audioManager.registerManifest === 'function') {
      const aliasMap = {};
      for (const [alias, target] of Object.entries(WORLD_SFX_ALIASES)) {
        if (WORLD_SFX_MANIFEST[target]) {
          aliasMap[alias] = WORLD_SFX_MANIFEST[target];
        }
      }
      audioManager.registerManifest('sfx', aliasMap);
    }
    const targetBus = bus || audioManager?._eventBus || null;
    if (targetBus && typeof targetBus.on === 'function') {
      this._bindBus(targetBus);
    }
    return this;
  }

  /**
   * Unified dispatcher called by AudioManager.playEmployeeSfx(type, pos, opts).
   * @param {string} type
   * @param {any} [opts]
   */
  play(type, opts = {}) {
    const key = normKey(type).replace(/^emp_/, '').replace(/^employee_/, '');
    switch (key) {
      case 'step':
      case 'footstep':
        this.playStep(opts);
        return true;
      case 'dash':
        this.playDash(opts.pos);
        return true;
      case 'roll':
      case 'dodge':
        this.playRoll(opts);
        return true;
      case 'iframe':
      case 'iframe_whoosh':
        this.playIFrameWhoosh(opts.pos);
        return true;
      case 'blink':
      case 'blink_warp':
        this.playBlink(opts.pos);
        return true;
      case 'swing':
      case 'swing_light':
      case 'attack':
        this.playWeaponSwing({ ...opts, moveKind: opts.moveKind || 'light' });
        return true;
      case 'swing_heavy':
        this.playWeaponSwing({ ...opts, moveKind: 'heavy' });
        return true;
      case 'hit_boss':
        this.playHitBoss(opts);
        return true;
      case 'hit':
      case 'hit_taken':
      case 'hit_taken_light':
      case 'hit_taken_heavy':
        this.playHitTaken({ ...opts, damage: key.includes('heavy') ? 140 : (opts.damage ?? 65) });
        return true;
      case 'block':
        this.playBlock(opts);
        return true;
      case 'guard_break':
      case 'shield_break':
        this.playGuardBreak(opts.pos);
        return true;
      case 'parry':
        this.playParry(opts.pos);
        return true;
      case 'exhausted':
      case 'stamina_empty':
        this.playExhausted(opts.pos);
        return true;
      case 'flask_sip':
      case 'heal':
      case 'heal_start':
        this.playHealStart(opts);
        return true;
      case 'heal_complete':
        this.playHealComplete(opts.pos);
        return true;
      case 'heal_interrupt':
      case 'heal_interrupted':
        this.playHealInterrupted(opts.pos);
        return true;
      case 'defeated':
      case 'death':
        this.playDefeated(opts.pos);
        return true;
      default: {
        const resolved = resolveWorldSfxId(type) || resolveWorldSfxId(`emp_${key}`);
        if (resolved) {
          this._trigger(resolved, opts);
          return true;
        }
        return false;
      }
    }
  }

  detach() {
    for (const off of this._unsubs) {
      try { off(); } catch { /* noop */ }
    }
    this._unsubs = [];
  }

  /** @param {number} level 0..1 */
  setArenaDebrisLevel(level) {
    this._arenaDebrisLevel = Math.max(0, Math.min(1, Number(level) || 0));
  }

  /** @param {string} employeeId @param {string} [weaponType] */
  setActiveEmployee(employeeId, weaponType) {
    this._activeEmployeeId = employeeId || null;
    this._activeWeaponType = weaponType || null;
    this._panicChain = 0;
    this._prevEmpPos = null;
    this._strideAccum = 0;
  }

  /**
   * Per-frame distance-integrated 3D spatial footstep cadence!
   * Lets the Boss player HEAR the nimble employee circling behind them on obsidian marble
   * (and crunching through shattered monitor/window glass as the penthouse gets wrecked!).
   * @param {number} dt
   * @param {any} [frameState]
   */
  update(dt, frameState = null) {
    if (!frameState || frameState.inCombat === false || frameState.paused) {
      this._prevEmpPos = null;
      this._strideAccum = 0;
      return;
    }
    const emp = frameState.employee;
    if (!emp || (typeof emp.hp === 'number' && emp.hp <= 0)) {
      this._prevEmpPos = null;
      return;
    }
    const st = String(emp.state || emp.actionState || '').toUpperCase();
    // Mute footsteps during rolls, dashes, blinks, airborne leaps, or death
    if (st.includes('ROLL') || st.includes('DASH') || st.includes('DODGE') || st.includes('BLINK') || st.includes('DEAD')) {
      this._prevEmpPos = { x: Number(emp.x) || 0, z: Number(emp.z) || 0 };
      this._strideAccum = 0;
      return;
    }
    const x = Number(emp.x ?? emp.pos?.x);
    const z = Number(emp.z ?? emp.pos?.z);
    if (!Number.isFinite(x) || !Number.isFinite(z)) return;

    if (!this._prevEmpPos) {
      this._prevEmpPos = { x, z };
      return;
    }

    const dx = x - this._prevEmpPos.x;
    const dz = z - this._prevEmpPos.z;
    const dist = Math.hypot(dx, dz);
    this._prevEmpPos.x = x;
    this._prevEmpPos.z = z;

    // Ignore teleports / wave resets (> 3m in one frame)
    if (dist < 0.004 || dist > 3.0) return;

    const speed = dt > 0.001 ? dist / dt : 0;
    if (speed < 1.1) return;

    const sprinting = speed >= 6.8;
    const strideLen = sprinting ? 1.65 : 1.28;
    this._strideAccum += dist;
    if (this._strideAccum >= strideLen) {
      this._strideAccum -= strideLen;
      this._stepParity = 1 - this._stepParity;
      this.playStep({
        pos: { x, y: 0, z },
        sprinting,
        parity: this._stepParity,
      });
    }
  }

  _bindBus(bus) {
    const on = (ev, fn) => {
      const off = bus.on(ev, fn);
      if (typeof off === 'function') this._unsubs.push(off);
    };

    on('wave:started', (ev) => {
      const emp = ev?.employee;
      this.setActiveEmployee(emp?.id || ev?.employeeId, emp?.visual?.weaponType || ev?.weaponType);
    });

    on('emp:attack:start', (ev) => {
      const tag = normKey(`${ev?.moveId || ''} ${ev?.moveName || ''}`);
      let inferredKind = ev?.kind || ev?.moveKind || '';
      if (!inferredKind) {
        if (tag.includes('mine')) inferredKind = 'mine';
        else if (tag.includes('blink') || tag.includes('warp') || tag.includes('phase')) inferredKind = 'special';
        else if (tag.includes('heavy') || tag.includes('slam') || tag.includes('cleave') || tag.includes('smash') || tag.includes('gavel') || tag.includes('verdict') || tag.includes('bash') || tag.includes('buffer') || tag.includes('lunge') || tag.includes('greatsword') || tag.includes('scythe')) {
          inferredKind = 'heavy';
        } else {
          inferredKind = 'light';
        }
      }
      this.playWeaponSwing({
        employeeId: ev?.employeeId || this._activeEmployeeId,
        weaponType: ev?.weaponType || this._activeWeaponType,
        moveId: ev?.moveId || ev?.moveName,
        moveKind: inferredKind,
        pos: ev?.pos,
      });
    });

    on('emp:dodge', (ev) => {
      const isBlink = Boolean(ev?.isBlink || ev?.kind === 'blink');
      if (isBlink) {
        this.playBlink(ev?.pos);
      } else if (ev?.kind === 'dash' || ev?.isDash) {
        this.playDash(ev?.pos);
      } else {
        this.playRoll({ pos: ev?.pos, isPanicRoll: Boolean(ev?.isPanicRoll), staminaLeft: ev?.staminaLeft });
      }
    });

    // Listen to ai-brain.js rich subtype events (fake-heal bluffs, Sora OOD glitches, parry whiffs!)
    on('employee:state', (ev) => {
      const sub = normKey(ev?.subtype);
      const pos = ev?.pos || (Number.isFinite(ev?.x) ? { x: ev.x, y: 1, z: ev.z || 0 } : null);
      if (sub === 'fake_heal_bait') {
        this.playHealStart({ pos, isFakeBait: true });
      } else if (sub === 'ood_glitch') {
        // Sora Out-Of-Distribution neural model glitch!
        this._trigger('emp_blink_warp', { pos, gain: 0.78, pitch: 0.74, forceSynth: true });
      } else if (sub === 'parry_whiff') {
        this.playIFrameWhoosh(pos);
      } else if (sub === 'bow_interrupted') {
        this._trigger('emp_kyle_box_bonk', { pos, gain: 0.82, pitch: 1.08 });
      }
    });

    on('emp:block', (ev) => {
      if (ev?.guardBroken) {
        this.playGuardBreak(ev?.pos);
      } else {
        this.playBlock({ pos: ev?.pos, heavy: Boolean(ev?.heavy) });
      }
    });

    on('emp:parry', (ev) => {
      this.playParry(ev?.pos);
    });

    on('emp:exhausted', (ev) => {
      this.playExhausted(ev?.pos);
    });

    on('emp:heal:start', (ev) => {
      this.playHealStart({ pos: ev?.pos, isFakeBait: Boolean(ev?.isFakeBait) });
    });

    on('emp:heal:complete', (ev) => {
      this.playHealComplete(ev?.pos);
    });

    on('emp:heal:interrupted', (ev) => {
      this.playHealInterrupted(ev?.pos);
    });

    on('emp:hit', (ev) => {
      this.playHitTaken({
        employeeId: ev?.employeeId || this._activeEmployeeId,
        damage: ev?.damage ?? 60,
        isCounter: Boolean(ev?.isCounter),
        isRollCatch: Boolean(ev?.isRollCatch),
        pos: ev?.pos,
      });
    });

    on('emp:dead', (ev) => {
      this.playDefeated(ev?.pos);
    });

    on('boss:hit', (ev) => {
      this.playHitBoss({ pos: ev?.pos, damage: ev?.damage ?? 50, attackerId: ev?.attackerId });
    });

    on('world:hazard:spawn', (ev) => {
      const kind = normKey(ev?.kind || ev?.visualTag);
      if (kind.includes('mine') || kind.includes('server_mine')) {
        this._trigger('emp_mine_arm', { pos: ev?.pos, gain: 0.86 });
      }
    });

    on('world:hazard:detonate', (ev) => {
      const kind = normKey(ev?.kind || ev?.visualTag);
      if (kind.includes('mine') || kind.includes('server_mine')) {
        this._trigger('emp_mine_blast', { pos: ev?.pos, gain: 0.96 });
      }
    });
  }

  /**
   * Internal playback bridge: triggers AudioManager.playSfx (with sample OR @94 fallback),
   * plus adds our subtle bespoke synthLayer accent (mix=0.22) when a real sample is cached
   * or when a high-readability soulslike tell (parry/guard-break/exhausted/heal) fires.
   */
  _trigger(id, opts = {}) {
    const am = this._audioManager;
    const entry = WORLD_SFX_MANIFEST[id];
    const baseGain = entry?.gain ?? 0.85;
    // AudioManager multiplies entry.gain * opts.gain; convert absolute opts.gain into relative scale!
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
        });
        if (res === 'skipped') return true; // just played: no second one, and no stand-in for it
        routedToManager = Boolean(res);
      } catch {
        routedToManager = false;
      }
    }

    // Layer subtle procedural accent when real MP3 is playing (or standalone fallback if no AudioManager)
    const buses = am && typeof am.getBuses === 'function' ? am.getBuses() : null;
    if (buses?.ctx && buses?.sfx) {
      const dest = entry?.bus === 'ui' && buses.ui ? buses.ui : buses.sfx;
      if (!routedToManager) {
        playWorldSynthLayer(buses.ctx, dest, id, {
          gain: opts.gain ?? baseGain,
          pitch: opts.pitch ?? 1.0,
          fallbackOnly: true,
          intensity: opts.intensity ?? 1.0,
        });
      } else if ((hasSample && entry?.synthLayer) || opts.forceSynth) {
        playWorldSynthLayer(buses.ctx, dest, id, {
          gain: (opts.gain ?? baseGain) * 0.9,
          pitch: opts.pitch ?? 1.0,
          fallbackOnly: false,
          intensity: opts.intensity ?? 1.0,
        });
      }
    }
    return true;
  }

  // =========================================================================
  // PUBLIC PLAYBACK API
  // =========================================================================

  playStep({ pos = null, sprinting = false, parity = 0 } = {}) {
    const now = performance?.now ? performance.now() : Date.now();
    const minInterval = sprinting ? 145 : 220;
    if (now - this._lastStepMs < minInterval) return;
    this._lastStepMs = now;

    // Subtle left/right foot pitch alternation makes circling footsteps sound eerily alive!
    const footPitch = (sprinting ? 1.08 : 0.98) * (parity ? 1.03 : 0.97);
    this._trigger('emp_step', {
      pos,
      gain: sprinting ? 0.44 : 0.3,
      pitch: footPitch,
    });

    // Subtle glass-shard crunch underfoot once penthouse windows/monitors shatter!
    if (this._arenaDebrisLevel > 0.25 && Math.random() < this._arenaDebrisLevel * 0.45) {
      this._trigger('env_debris_glass', {
        pos,
        gain: 0.14 + this._arenaDebrisLevel * 0.16,
        pitch: 1.15 + Math.random() * 0.25,
      });
    }
  }

  playDash(pos = null) {
    this._trigger('emp_dash', { pos, gain: 0.76 });
  }

  playRoll({ pos = null, isPanicRoll = false, staminaLeft = 50 } = {}) {
    const now = performance?.now ? performance.now() : Date.now();
    if (now - this._lastRollMs < 950) {
      this._panicChain = Math.min(4, this._panicChain + 1);
    } else {
      this._panicChain = isPanicRoll ? 1 : 0;
    }
    this._lastRollMs = now;

    // Panic rolling noticeably tightens/pitches up so the Boss player HEARS the mistake!
    const panicFactor = isPanicRoll ? Math.max(1, this._panicChain) : 0;
    const pitch = 1.0 + panicFactor * 0.055;
    this._trigger('emp_roll', { pos, gain: 0.8, pitch });

    if (staminaLeft <= 12) {
      this._trigger('emp_exhausted', { pos, gain: 0.55, pitch: 1.05 });
    }
  }

  playIFrameWhoosh(pos = null) {
    this._trigger('emp_iframe_whoosh', { pos, gain: 0.8 });
  }

  playBlink(pos = null) {
    this._trigger('emp_blink_warp', { pos, gain: 0.88 });
  }

  playWeaponSwing({ employeeId, weaponType, moveId = '', moveKind = 'light', pos = null } = {}) {
    const idStr = normKey(moveId);
    const kind = normKey(moveKind);

    if (idStr.includes('blink') || idStr.includes('teleport')) {
      this.playBlink(pos);
      return;
    }
    if (idStr.includes('mine') || kind === 'mine') {
      this._trigger('emp_mine_arm', { pos, gain: 0.86 });
      return;
    }

    const profile = lookupWeaponProfile(employeeId || this._activeEmployeeId, weaponType || this._activeWeaponType);
    let sfxId = 'emp_swing_light';
    if (profile) {
      if (kind === 'special' || kind === 'ranged') sfxId = profile.special || profile.heavy;
      else if (kind === 'heavy' || kind === 'lunge') sfxId = profile.heavy || profile.light;
      else sfxId = profile.light;
    } else {
      sfxId = kind === 'heavy' || kind === 'lunge' || kind === 'special' ? 'emp_swing_heavy' : 'emp_swing_light';
    }

    this._trigger(sfxId, {
      pos,
      gain: kind === 'heavy' || kind === 'special' ? 0.92 : 0.8,
    });
  }

  playHitBoss({ pos = null, damage = 50, attackerId = null } = {}) {
    const now = performance?.now ? performance.now() : Date.now();
    if (now - this._lastBossHitMs < 45) return;
    this._lastBossHitMs = now;
    const heavy = damage >= 95;
    this._trigger('emp_hit_boss', {
      pos,
      gain: heavy ? 0.96 : 0.82,
      pitch: heavy ? 0.9 : 1.04,
      intensity: heavy ? 1.25 : 0.95,
    });
    // Secret C Kyle extra tactile keyboard clack on hit!
    if (normKey(attackerId || this._activeEmployeeId).includes('kyle')) {
      this._trigger('emp_kyle_keyboards', { pos, gain: 0.55, pitch: 1.12 });
    }
  }

  playHitTaken({ employeeId = null, damage = 60, isCounter = false, isRollCatch = false, pos = null } = {}) {
    const heavy = damage >= 110 || isRollCatch || isCounter;
    const sfxId = heavy ? 'emp_hit_taken_heavy' : 'emp_hit_taken_light';
    this._trigger(sfxId, {
      pos,
      gain: heavy ? 1.0 : 0.86,
      pitch: isRollCatch ? 1.06 : 1.0,
      intensity: heavy ? 1.2 : 1.0,
    });

    // Secret C Kyle wears an inverted GPU-box helmet — unmistakable hollow cardboard bonk!
    if (normKey(employeeId || this._activeEmployeeId).includes('kyle')) {
      this._trigger('emp_kyle_box_bonk', { pos, gain: 0.78, pitch: 0.96 + Math.random() * 0.1 });
    }
  }

  playBlock({ pos = null, heavy = false } = {}) {
    this._trigger('emp_block', {
      pos,
      gain: heavy ? 0.98 : 0.86,
      pitch: heavy ? 0.9 : 1.04,
    });
  }

  playGuardBreak(pos = null) {
    this._trigger('emp_guard_break', { pos, gain: 1.0, forceSynth: true, intensity: 1.2 });
  }

  playParry(pos = null) {
    this._trigger('emp_parry', { pos, gain: 1.0, forceSynth: true, intensity: 1.25 });
  }

  playExhausted(pos = null) {
    this._trigger('emp_exhausted', { pos, gain: 0.92, forceSynth: true });
  }

  playHealStart({ pos = null, isFakeBait = false } = {}) {
    // Fake-heal baits (Gideon) play a slightly tighter cap-pop without full gulp resonance
    this._trigger('emp_flask_sip', {
      pos,
      gain: isFakeBait ? 0.78 : 0.95,
      pitch: isFakeBait ? 1.12 : 1.0,
      forceSynth: true,
    });
  }

  playHealComplete(pos = null) {
    this._trigger('emp_heal_complete', { pos, gain: 0.84, forceSynth: true });
  }

  playHealInterrupted(pos = null) {
    this._trigger('emp_heal_interrupt', { pos, gain: 1.0, forceSynth: true });
  }

  playDefeated(pos = null) {
    this._trigger('emp_defeated', { pos, gain: 0.98, forceSynth: true });
  }
}

export const employeeSfx = new EmployeeSfxEngine();
export default employeeSfx;
