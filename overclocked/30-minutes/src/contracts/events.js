/**
 * Canonical Event Bus & Event Names connecting pure 60Hz sim <-> render / UI / audio / cinematics.
 * PURE JS — ZERO Three.js, ZERO DOM imports.
 */

export const EVENTS = Object.freeze({
  // Lifecycle & state machine
  STATE_CHANGED: 'state:changed',                 // { prev, next, meta }
  RUN_STARTED: 'run:started',                     // { runNumber, practice, mutators, rosterIds }
  RUN_ENDED: 'run:ended',                         // { victory, defeatedBy, runNumber, stats }
  WAVE_STARTED: 'wave:started',                   // { waveIndex, totalWaves, employee }
  WAVE_CLEARED: 'wave:cleared',                   // { waveIndex, employee, duration, hitsTaken }

  // Boss lifecycle & combat
  BOSS_PHASE_SHIFT_TRIGGERED: 'boss:phase2:start',// { firstTime, forcedByEmployeeId, boss }
  BOSS_PHASE_SHIFT_COMPLETE: 'boss:phase2:done',  // { boss }
  BOSS_ATTACK_WINDUP: 'boss:attack:windup',       // { attackId, slot, phase, comboStep, windupSec, telegraph, boss }
  BOSS_ATTACK_ACTIVE: 'boss:attack:active',       // { attackId, slot, phase, comboStep, boss }
  BOSS_ATTACK_RECOVERY: 'boss:attack:recovery',   // { attackId, slot, phase, recoverySec, boss }
  BOSS_ATTACK_FEINT: 'boss:attack:feint',         // { attackId, boss }
  BOSS_GRAB_CONNECT: 'boss:grab:connect',         // { attackId, boss, employee }
  BOSS_GRAB_SLAM: 'boss:grab:slam',               // { attackId, damage, boss, employee }
  BOSS_HIT: 'boss:hit',                           // { damage, poiseDamage, attackerId, pos, blocked, isPhase2Threshold }
  BOSS_STAGGERED: 'boss:staggered',               // { duration, boss }
  BOSS_DEAD: 'boss:dead',                         // { killerId, boss }

  // Employee combat & human-like tells
  EMP_ATTACK_START: 'emp:attack:start',           // { employeeId, moveId, windupSec, pos }
  EMP_DODGE: 'emp:dodge',                         // { employeeId, dir, isPanicRoll, staminaLeft }
  EMP_BLOCK: 'emp:block',                         // { employeeId, guardBroken, staminaLeft }
  EMP_PARRY: 'emp:parry',                         // { employeeId, attackId }
  EMP_EXHAUSTED: 'emp:exhausted',                 // { employeeId, duration }
  EMP_HEAL_START: 'emp:heal:start',               // { employeeId, flasksLeft, pos }
  EMP_HEAL_COMPLETE: 'emp:heal:complete',         // { employeeId, healAmount, flasksLeft }
  EMP_HEAL_INTERRUPTED: 'emp:heal:interrupted',   // { employeeId }
  EMP_HIT: 'emp:hit',                             // { employeeId, attackId, damage, damageType, isCounter, isRollCatch, pos, dir }
  EMP_DEAD: 'emp:dead',                           // { employeeId, killerAttackId, pos }

  // World entities (telegraphs, projectiles, hazards, destruction)
  TELEGRAPH_SPAWN: 'world:telegraph:spawn',       // { id, shape, pos, yaw, radius, innerRadius, length, width, angle, duration, delayPulse, color, owner }
  TELEGRAPH_REMOVE: 'world:telegraph:remove',     // { id }
  PROJECTILE_SPAWN: 'world:projectile:spawn',     // { id, kind, owner, pos, vel, radius, visualTag }
  PROJECTILE_HIT: 'world:projectile:hit',         // { id, kind, pos, target }
  PROJECTILE_EXPIRE: 'world:projectile:expire',   // { id, kind, pos }
  HAZARD_SPAWN: 'world:hazard:spawn',             // { id, kind, pos, radius, duration, visualTag }
  HAZARD_DETONATE: 'world:hazard:detonate',       // { id, kind, pos, radius }
  HAZARD_EXPIRE: 'world:hazard:expire',           // { id }
  PROP_DAMAGED: 'arena:prop:damaged',             // { propId, zoneId, hp, maxHp, pos, impulse }
  PROP_DESTROYED: 'arena:prop:destroyed',         // { propId, zoneId, pos, impulse, interactiveTrigger }
  ARENA_INTERACTIVE: 'arena:interactive',         // { kind, zoneId, pos } (e.g., GPU oven thermal burst!)

  // WorkLink Meeting, AI Learning, Dialogue & Cinematics
  WORKLINK_LEARNING_UPDATE: 'worklink:learning',  // { observedAttackId, count, adaptation, calloutText, speakerId }
  WORKLINK_CHAT_MSG: 'worklink:chat',             // { speakerId, speakerName, role, text, tag }
  WORKLINK_TILE_STATE: 'worklink:tile',           // { employeeId, status: 'waiting'|'fighting'|'defeated'|'shocked'|'speaking' }
  DIALOGUE_LINE: 'dialogue:line',                 // { speakerId, lineId, text, voiceKey, priority }
  CINEMATIC_START: 'cinematic:start',             // { sceneId, skippable, payload }
  CINEMATIC_SKIP: 'cinematic:skip',               // { sceneId }
  CINEMATIC_END: 'cinematic:end',                 // { sceneId }

  // Feedback (camera, hitstop, audio, achievements)
  CAMERA_TRAUMA: 'fx:camera:trauma',              // { amount, dir, fovKick }
  HITSTOP: 'fx:hitstop',                          // { duration }
  VFX_BURST: 'fx:vfx:burst',                      // { kind, pos, dir, scale, color, meta }
  SFX_TRIGGER: 'audio:sfx',                       // { id, pos, volume, pitch }
  ACHIEVEMENT_UNLOCKED: 'meta:achievement',       // { id, title, desc }
  SECRET_TRIGGERED: 'meta:secret',                // { secretId, employeeId, reason }
});

/**
 * Fault-tolerant synchronous event bus.
 * Each listener runs inside try/catch so a single UI/VFX bug never breaks the simulation loop.
 */
export class EventBus {
  constructor() {
    /** @type {Map<string, Set<Function>>} */
    this._listeners = new Map();
    /** @type {Set<Function>} */
    this._anyListeners = new Set();
    /** @type {Array<{event: string, error: unknown}>} */
    this.errors = [];
  }

  /**
   * @param {string} event
   * @param {(payload: any, event: string) => void} handler
   * @returns {() => void} unsubscribe function
   */
  on(event, handler) {
    if (typeof handler !== 'function') return () => {};
    let set = this._listeners.get(event);
    if (!set) {
      set = new Set();
      this._listeners.set(event, set);
    }
    set.add(handler);
    return () => set.delete(handler);
  }

  /**
   * @param {string} event
   * @param {(payload: any, event: string) => void} handler
   */
  once(event, handler) {
    const off = this.on(event, (payload, ev) => {
      off();
      handler(payload, ev);
    });
    return off;
  }

  /** @param {(event: string, payload: any) => void} handler */
  onAny(handler) {
    if (typeof handler !== 'function') return () => {};
    this._anyListeners.add(handler);
    return () => this._anyListeners.delete(handler);
  }

  /**
   * @param {string} event
   * @param {any} [payload]
   */
  emit(event, payload = {}) {
    const set = this._listeners.get(event);
    if (set) {
      for (const fn of set) {
        try {
          fn(payload, event);
        } catch (err) {
          this.errors.push({ event, error: err });
          if (typeof console !== 'undefined' && console.error) {
            console.error(`[EventBus] listener error on "${event}":`, err);
          }
        }
      }
    }
    for (const fn of this._anyListeners) {
      try {
        fn(event, payload);
      } catch (err) {
        this.errors.push({ event, error: err });
      }
    }
  }

  clear() {
    this._listeners.clear();
    this._anyListeners.clear();
  }
}
