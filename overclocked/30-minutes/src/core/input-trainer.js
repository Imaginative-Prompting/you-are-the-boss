/**
 * Margit Roll-Catch Timing Oscilloscope, Live Input History Tape & Controller Telemetry.
 * Owns: src/core/input-trainer.js (Session 13, @engine)
 *
 * AAA Practice & Mastery overlay (auto-available in Practice Mode, or toggle anytime with F4!).
 * - Zero overhead when hidden; Node 24 headless safe (guards all DOM access).
 * - Shows live Hold-to-Delay cursor sweeping across Tap -> Early Bait -> Roll-Catch Sweet Spot -> Max Delay
 * - Scrolling fighting-game-style Input History Tape with live KB+M <-> Gamepad glyphs
 * - Mini real-time Dual-Stick & Trigger / WASD telemetry visualizer
 */

import { EVENTS } from '../contracts/index.js';
import { BINDING_TABLE, GP_BUTTON, getPromptForAction } from './input.js';

const STYLE_ID = 'overclocked-input-trainer-css';
const ROOT_ID = 'input-trainer-root';

const MAX_DISPLAY_MS = 920; // 0..920ms oscilloscope span (260ms hold commit + 650ms max Margit delay)
const TAP_THRESHOLD_MS = 260;
const SWEET_START_MS = 510;
const SWEET_END_MS = 760;

const TRAINER_CSS = `
#${ROOT_ID} {
  position: fixed;
  left: calc(var(--wl-left-inset, 0px) + 18px);
  top: calc(var(--wl-top-inset, 52px) + 178px);
  width: 288px;
  pointer-events: none;
  z-index: 34;
  font-family: var(--font-mono, "JetBrains Mono", ui-monospace, monospace);
  color: #e6f5ed;
  opacity: 0;
  transform: translateX(-14px);
  transition: opacity 0.18s ease, transform 0.22s ease;
  user-select: none;
}
#${ROOT_ID}.it-visible {
  opacity: 1;
  transform: translateX(0);
}
#${ROOT_ID} .it-card {
  background: linear-gradient(155deg, rgba(10, 15, 13, 0.88), rgba(14, 22, 18, 0.82));
  border: 1px solid rgba(0, 240, 128, 0.28);
  border-left: 3px solid #00f080;
  border-radius: 6px;
  padding: 10px 12px;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.05);
  backdrop-filter: blur(8px);
}
#${ROOT_ID} .it-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 10px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #7ee8b4;
  margin-bottom: 8px;
}
#${ROOT_ID} .it-badge {
  padding: 1px 6px;
  border-radius: 3px;
  background: rgba(0, 240, 128, 0.14);
  border: 1px solid rgba(0, 240, 128, 0.35);
  color: #b8ffda;
  font-size: 9px;
}
#${ROOT_ID} .it-osc-label {
  display: flex;
  justify-content: space-between;
  font-size: 10px;
  color: #9ab5a7;
  margin-bottom: 4px;
}
#${ROOT_ID} .it-osc-ms {
  color: #ffd166;
  font-weight: 700;
}
#${ROOT_ID} .it-osc-track {
  position: relative;
  height: 16px;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.12);
  overflow: hidden;
  margin-bottom: 5px;
}
#${ROOT_ID} .it-zone {
  position: absolute;
  top: 0;
  bottom: 0;
}
#${ROOT_ID} .it-zone-tap {
  left: 0;
  width: 28.26%;
  background: rgba(0, 240, 128, 0.16);
  border-right: 1px dashed rgba(0, 240, 128, 0.65);
}
#${ROOT_ID} .it-zone-bait {
  left: 28.26%;
  width: 27.17%;
  background: rgba(255, 179, 71, 0.16);
}
#${ROOT_ID} .it-zone-sweet {
  left: 55.43%;
  width: 27.17%;
  background: linear-gradient(90deg, rgba(255, 209, 102, 0.28), rgba(255, 240, 160, 0.42), rgba(255, 209, 102, 0.28));
  border-left: 1px solid rgba(255, 224, 130, 0.8);
  border-right: 1px solid rgba(255, 224, 130, 0.8);
}
#${ROOT_ID} .it-zone-max {
  left: 82.6%;
  right: 0;
  background: rgba(255, 77, 77, 0.22);
}
#${ROOT_ID} .it-cursor {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 3px;
  background: #ffffff;
  box-shadow: 0 0 10px #00ff99, 0 0 4px #ffffff;
  left: 0%;
  opacity: 0;
}
#${ROOT_ID} .it-stamp {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 2px;
  background: #ffd166;
  box-shadow: 0 0 8px #ffd166;
  left: 0%;
  opacity: 0;
  transition: opacity 0.35s ease;
}
#${ROOT_ID} .it-grade {
  font-size: 10px;
  min-height: 15px;
  font-weight: 700;
  letter-spacing: 0.06em;
  margin-bottom: 8px;
  color: #8ea89b;
}
#${ROOT_ID} .it-grade[data-tier="sweet"] { color: #ffe066; text-shadow: 0 0 8px rgba(255, 224, 102, 0.45); }
#${ROOT_ID} .it-grade[data-tier="feint"] { color: #72efdd; }
#${ROOT_ID} .it-grade[data-tier="tap"] { color: #00f080; }
#${ROOT_ID} .it-grade[data-tier="warn"] { color: #ff6b6b; }
#${ROOT_ID} .it-mid {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  padding-top: 8px;
}
#${ROOT_ID} .it-stick-box {
  width: 58px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}
#${ROOT_ID} .it-stick-ring {
  position: relative;
  width: 52px;
  height: 52px;
  border-radius: 50%;
  border: 1px solid rgba(0, 240, 128, 0.4);
  background: radial-gradient(circle, rgba(0, 240, 128, 0.12) 0%, rgba(0, 0, 0, 0.35) 70%);
}
#${ROOT_ID} .it-stick-deadzone {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 16px;
  height: 16px;
  margin: -8px 0 0 -8px;
  border-radius: 50%;
  border: 1px dashed rgba(255, 255, 255, 0.22);
}
#${ROOT_ID} .it-stick-dot {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 9px;
  height: 9px;
  margin: -4.5px 0 0 -4.5px;
  border-radius: 50%;
  background: #00f080;
  box-shadow: 0 0 8px #00f080;
}
#${ROOT_ID} .it-stick-lbl {
  font-size: 9px;
  color: #7ea390;
  letter-spacing: 0.08em;
}
#${ROOT_ID} .it-triggers {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 3px;
  margin-top: 2px;
}
#${ROOT_ID} .it-trig-row {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 8px;
  color: #82a392;
}
#${ROOT_ID} .it-trig-bar {
  flex: 1;
  height: 4px;
  border-radius: 2px;
  background: rgba(255, 255, 255, 0.1);
  overflow: hidden;
  position: relative;
}
#${ROOT_ID} .it-trig-fill {
  height: 100%;
  width: 0%;
  background: #00f080;
}
#${ROOT_ID} .it-trig-fill.rt {
  background: #ffd166;
}
#${ROOT_ID} .it-tape {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-height: 78px;
}
#${ROOT_ID} .it-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 10px;
  padding: 2px 5px;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.04);
  border-left: 2px solid rgba(0, 240, 128, 0.5);
}
#${ROOT_ID} .it-row[data-kind="hold"] { border-left-color: #ffd166; }
#${ROOT_ID} .it-row[data-kind="feint"] { border-left-color: #56cfe1; }
#${ROOT_ID} .it-row[data-kind="hit"] { border-left-color: #ff6b6b; background: rgba(255, 107, 107, 0.1); }
#${ROOT_ID} .it-key {
  display: inline-block;
  padding: 0 4px;
  border-radius: 2px;
  background: rgba(255, 255, 255, 0.12);
  color: #ffffff;
  font-weight: 700;
  margin-right: 5px;
}
#${ROOT_ID} .it-row-ms {
  color: #93b5a3;
  font-size: 9px;
}
`;

export class InputTrainerOverlay {
  /**
   * @param {Object} [opts]
   * @param {import('./input.js').InputManager | null} [opts.input]
   * @param {import('../contracts/events.js').EventBus | null} [opts.eventBus]
   * @param {Document | null} [opts.targetDocument]
   * @param {Window | null} [opts.targetWindow]
   */
  constructor(opts = {}) {
    this._input = opts.input ?? null;
    this._eventBus = opts.eventBus ?? null;
    this._doc = opts.targetDocument ?? (typeof document !== 'undefined' ? document : null);
    this._win = opts.targetWindow ?? (typeof window !== 'undefined' ? window : null);

    this.visible = false;
    this._manualOverride = null; // null = follow Practice Mode, true/false = F4 user override
    this._inCombatState = true;
    this._phase = 1;
    this._gpTogglePrev = false;
    /** @type {Array<{glyph: string, label: string, ms: string, kind: string}>} */
    this._tape = [];
    this._lastGrade = 'HOLD ANY SLOT TO MEASURE ROLL-CATCH DELAY';
    this._lastGradeTier = 'idle';
    this._lastStampPct = 0;
    this._stampAlpha = 0;

    this._root = null;
    this._refs = null;
    /** @type {Array<() => void>} */
    this._unsubs = [];

    this._onKeyDown = (e) => {
      if (e.code === 'F4' && !e.repeat) {
        e.preventDefault?.();
        this.toggle();
      }
    };

    if (this._eventBus) this.bindEventBus(this._eventBus);
    if (this._win && opts.autoAttach !== false) {
      this._win.addEventListener('keydown', this._onKeyDown);
    }
  }

  /** @param {import('../contracts/events.js').EventBus} bus */
  bindEventBus(bus) {
    this._eventBus = bus;
    if (!bus || typeof bus.on !== 'function') return;
    this._unsubs.push(
      bus.on(EVENTS.EMP_HIT, (p) => {
        if (!this.visible) return;
        if (p?.isRollCatch || p?.reason === 'ROLL_CATCH') {
          this._setGrade('PERFECT ROLL-CATCH! (+25% DMG)', 'sweet');
          this._pushTape('RC', 'ROLL-CATCH LANDED', `${Math.round(p.damage || 0)} DMG`, 'hit');
        } else if (p?.reason === 'HEAL_INTERCEPT') {
          this._setGrade('ESPRESSO FLASK SHATTERED!', 'sweet');
          this._pushTape('HI', 'HEAL INTERCEPT', `${Math.round(p.damage || 0)} DMG`, 'hit');
        } else if (p?.reason === 'GUARD_BREAK') {
          this._setGrade('GUARD BROKEN! (+50% CRIT)', 'sweet');
          this._pushTape('GB', 'GUARD BREAK', `${Math.round(p.damage || 0)} DMG`, 'hit');
        }
      })
    );
    this._unsubs.push(
      bus.on(EVENTS.EMP_DODGE, (p) => {
        if (!this.visible) return;
        if (p?.isPanicRoll) {
          this._setGrade('PANIC ROLL DETECTED — RELEASE HOLD!', 'sweet');
        }
      })
    );
    this._unsubs.push(
      bus.on(EVENTS.STATE_CHANGED, (p) => {
        const next = p?.next || '';
        this._inCombatState = next === 'FIGHTING' || next === 'FIGHT' || next === 'PRACTICE_FIGHT';
        this._syncVisibilityDom();
      })
    );
  }

  _syncVisibilityDom() {
    if (this._root) {
      this._root.classList.toggle('it-visible', this.visible && this._inCombatState);
    }
  }

  setPracticeMode(isPractice) {
    this._inPracticeMode = Boolean(isPractice);
    // Keep Practice Mode clean & uncluttered by default (zero HUD overlap!);
    // players expand the Roll-Catch Oscilloscope anytime with F4 or Gamepad BACK+LB.
    if (this._manualOverride !== null) {
      this.setVisible(this._manualOverride);
    }
  }

  toggle() {
    this._manualOverride = !this.visible;
    this.setVisible(this._manualOverride);
    return this.visible;
  }

  setVisible(show) {
    const next = Boolean(show);
    if (next && !this._root && this._doc) {
      this._mount();
    }
    this.visible = next;
    this._syncVisibilityDom();
  }

  /**
   * Update telemetry display at 60Hz (zero-cost early exit when hidden!).
   * @param {number} dt
   * @param {any} [inputFrame]
   * @param {1 | 2} [phase=1]
   */
  update(dt, inputFrame = null, phase = 1) {
    // Allow Gamepad BACK + LB chord to toggle the oscilloscope without touching keyboard F4
    if (typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function') {
      try {
        const pads = navigator.getGamepads();
        let gp = null;
        for (let i = 0; pads && i < pads.length; i++) {
          if (pads[i]?.connected) { gp = pads[i]; break; }
        }
        const chord = Boolean(gp?.buttons?.[GP_BUTTON.BACK]?.pressed && gp?.buttons?.[GP_BUTTON.LB]?.pressed);
        if (chord && !this._gpTogglePrev) this.toggle();
        this._gpTogglePrev = chord;
      } catch { /* ignore */ }
    }

    const frame = inputFrame || this._input?.getLastFrame?.() || null;
    if (!this.visible || !this._inCombatState || !frame) return;
    this._phase = phase === 2 ? 2 : 1;

    const device = frame.device === 'gamepad' ? 'gamepad' : 'kbm';

    // 1. Record newly fired events on the scrolling tape
    if (frame.attackSlot && frame.slotId) {
      const prompt = getPromptForAction(frame.slotId, device);
      const b = BINDING_TABLE[frame.slotId];
      const isHold = frame.gesture === 'hold';
      const moveName = b
        ? (this._phase === 2 ? (isHold ? b.p2Hold : b.p2Tap) : (isHold ? b.p1Hold : b.p1Tap))
        : frame.attackSlot;
      const msLabel = isHold ? `${Math.round((frame.holdDuration || 0.26) * 1000)}ms` : 'TAP';
      this._pushTape(prompt.primary || frame.slotId, moveName, msLabel, isHold ? 'hold' : 'tap');
      if (!isHold) {
        this._setGrade(`FAST COMMIT: ${moveName}`, 'tap');
      }
    }

    if (frame.feintPressed) {
      const prompt = getPromptForAction('feint', device);
      this._pushTape(prompt.primary || 'SPC', 'FEINT CANCEL', 'BAIT', 'feint');
      this._setGrade('WINDUP FEINT — WATCH FOR PANIC ROLL!', 'feint');
    }

    if (frame.justReleased && frame.holdDuration >= TAP_THRESHOLD_MS / 1000) {
      const ms = Math.round(frame.holdDuration * 1000);
      this._lastStampPct = Math.max(0, Math.min(100, (ms / MAX_DISPLAY_MS) * 100));
      this._stampAlpha = 1;
      if (ms >= SWEET_START_MS && ms <= SWEET_END_MS) {
        this._setGrade(`RELEASED @ ${ms}ms — ROLL-CATCH SWEET SPOT!`, 'sweet');
      } else if (ms < SWEET_START_MS) {
        this._setGrade(`RELEASED @ ${ms}ms — EARLY BAIT WINDOW`, 'tap');
      } else {
        this._setGrade(`RELEASED @ ${ms}ms — MAX DELAY SNAP`, 'warn');
      }
    }

    if (this._stampAlpha > 0) {
      this._stampAlpha = Math.max(0, this._stampAlpha - dt * 0.45);
    }

    // 2. Render DOM updates if mounted
    if (!this._refs) return;

    this._refs.deviceBadge.textContent = device === 'gamepad' ? 'GAMEPAD · BACK+LB' : 'KB+M · F4';

    // Oscilloscope hold cursor
    const holding = Boolean(frame.activeHoldSlot);
    const holdMs = holding ? Math.round((frame.holdDuration || 0) * 1000) : 0;
    const pct = Math.max(0, Math.min(100, (holdMs / MAX_DISPLAY_MS) * 100));
    this._refs.cursor.style.opacity = holding ? '1' : '0';
    this._refs.cursor.style.left = `${pct.toFixed(1)}%`;
    this._refs.msReadout.textContent = holding ? `${holdMs} ms` : `${Math.round((this._lastStampPct / 100) * MAX_DISPLAY_MS)} ms`;

    this._refs.stamp.style.opacity = this._stampAlpha.toFixed(2);
    this._refs.stamp.style.left = `${this._lastStampPct.toFixed(1)}%`;

    // Stick / WASD reticle
    const sx = Math.max(-1, Math.min(1, Number(frame.moveX) || 0));
    const sy = Math.max(-1, Math.min(1, Number(frame.moveY) || 0));
    const px = sx * 20;
    const py = -sy * 20;
    this._refs.stickDot.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px)`;
    this._refs.stickLbl.textContent = device === 'gamepad' ? 'L-STICK' : 'WASD';

    // Analog LT/RT (or Space/RMB) live trigger fill bars
    let ltVal = frame.feint ? 1 : 0;
    let rtVal = frame.rawButtons?.slam ? 1 : 0;
    if (device === 'gamepad' && typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function') {
      try {
        const pads = navigator.getGamepads();
        for (let i = 0; pads && i < pads.length; i++) {
          if (pads[i]?.connected) {
            ltVal = Number(pads[i].buttons?.[GP_BUTTON.LT]?.value ?? (pads[i].buttons?.[GP_BUTTON.LT]?.pressed ? 1 : 0));
            rtVal = Number(pads[i].buttons?.[GP_BUTTON.RT]?.value ?? (pads[i].buttons?.[GP_BUTTON.RT]?.pressed ? 1 : 0));
            break;
          }
        }
      } catch { /* ignore */ }
    }
    if (this._refs.ltFill) this._refs.ltFill.style.width = `${Math.round(Math.max(0, Math.min(1, ltVal)) * 100)}%`;
    if (this._refs.rtFill) this._refs.rtFill.style.width = `${Math.round(Math.max(0, Math.min(1, rtVal)) * 100)}%`;
    if (this._refs.ltLbl) this._refs.ltLbl.textContent = device === 'gamepad' ? 'LT' : 'SP';
    if (this._refs.rtLbl) this._refs.rtLbl.textContent = device === 'gamepad' ? 'RT' : 'RM';
  }

  dispose() {
    if (this._win) {
      this._win.removeEventListener('keydown', this._onKeyDown);
    }
    for (const off of this._unsubs) {
      try { off(); } catch { /* ignore */ }
    }
    this._unsubs.length = 0;
    if (this._root && this._root.parentNode) {
      this._root.parentNode.removeChild(this._root);
    }
    this._root = null;
    this._refs = null;
  }

  // --------------------------------------------------------------------------
  // INTERNAL DOM MOUNT & HELPERS
  // --------------------------------------------------------------------------

  _mount() {
    if (!this._doc || !this._doc.body) return;

    if (!this._doc.getElementById(STYLE_ID)) {
      const style = this._doc.createElement('style');
      style.id = STYLE_ID;
      style.textContent = TRAINER_CSS;
      this._doc.head?.appendChild(style);
    }

    const existing = this._doc.getElementById(ROOT_ID);
    const root = existing || this._doc.createElement('div');
    root.id = ROOT_ID;
    root.setAttribute('data-testid', 'input-trainer-overlay');
    root.innerHTML = `
      <div class="it-card">
        <div class="it-header">
          <span>ROLL-CATCH OSCILLOSCOPE</span>
          <span class="it-badge" data-ref="deviceBadge">KB+M · F4</span>
        </div>
        <div class="it-osc-label">
          <span>HOLD DELAY (260ms COMMIT · 510-760ms SWEET)</span>
          <span class="it-osc-ms" data-ref="msReadout">0 ms</span>
        </div>
        <div class="it-osc-track">
          <div class="it-zone it-zone-tap"></div>
          <div class="it-zone it-zone-bait"></div>
          <div class="it-zone it-zone-sweet"></div>
          <div class="it-zone it-zone-max"></div>
          <div class="it-stamp" data-ref="stamp"></div>
          <div class="it-cursor" data-ref="cursor"></div>
        </div>
        <div class="it-grade" data-ref="grade" data-tier="idle">${this._lastGrade}</div>
        <div class="it-mid">
          <div class="it-stick-box">
            <div class="it-stick-ring">
              <div class="it-stick-deadzone"></div>
              <div class="it-stick-dot" data-ref="stickDot"></div>
            </div>
            <span class="it-stick-lbl" data-ref="stickLbl">WASD</span>
            <div class="it-triggers">
              <div class="it-trig-row"><span data-ref="ltLbl">SP</span><div class="it-trig-bar"><div class="it-trig-fill" data-ref="ltFill"></div></div></div>
              <div class="it-trig-row"><span data-ref="rtLbl">RM</span><div class="it-trig-bar"><div class="it-trig-fill rt" data-ref="rtFill"></div></div></div>
            </div>
          </div>
          <div class="it-tape" data-ref="tape"></div>
        </div>
      </div>
    `;

    if (!existing) {
      this._doc.body.appendChild(root);
    }

    this._root = root;
    this._refs = {
      deviceBadge: root.querySelector('[data-ref="deviceBadge"]'),
      msReadout: root.querySelector('[data-ref="msReadout"]'),
      cursor: root.querySelector('[data-ref="cursor"]'),
      stamp: root.querySelector('[data-ref="stamp"]'),
      grade: root.querySelector('[data-ref="grade"]'),
      stickDot: root.querySelector('[data-ref="stickDot"]'),
      stickLbl: root.querySelector('[data-ref="stickLbl"]'),
      ltFill: root.querySelector('[data-ref="ltFill"]'),
      rtFill: root.querySelector('[data-ref="rtFill"]'),
      ltLbl: root.querySelector('[data-ref="ltLbl"]'),
      rtLbl: root.querySelector('[data-ref="rtLbl"]'),
      tape: root.querySelector('[data-ref="tape"]'),
    };
  }

  _setGrade(text, tier) {
    this._lastGrade = text;
    this._lastGradeTier = tier;
    if (this._refs?.grade) {
      this._refs.grade.textContent = text;
      this._refs.grade.setAttribute('data-tier', tier);
    }
  }

  _pushTape(glyph, label, ms, kind) {
    this._tape.unshift({ glyph, label, ms, kind });
    if (this._tape.length > 5) this._tape.length = 5;
    if (!this._refs?.tape) return;
    this._refs.tape.innerHTML = this._tape
      .map(
        (r) =>
          `<div class="it-row" data-kind="${r.kind}">` +
          `<span><span class="it-key">${this._esc(r.glyph)}</span>${this._esc(r.label.slice(0, 18))}</span>` +
          `<span class="it-row-ms">${this._esc(r.ms)}</span>` +
          `</div>`
      )
      .join('');
  }

  _esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }
}

export function createInputTrainer(opts = {}) {
  return new InputTrainerOverlay(opts);
}

export default InputTrainerOverlay;
