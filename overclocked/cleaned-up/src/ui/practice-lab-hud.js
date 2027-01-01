/**
 * OVERCLOCKED: THE LAST ALL-HANDS
 * src/ui/practice-lab-hud.js — Zero-Obstruction Executive Practice Dojo Dock
 * & Campaign Run-over-Run Career Progress Delta Pill.
 *
 * Owner: Session 17 (@engine)
 * - ZERO visible elements during normal Campaign combat (never obscures the fight!)
 * - In Practice Mode: compact top-right collapsible Dojo Dock with 1-click/hotkey
 *   P1 ⇄ P2 phase swap (F6), 13-Employee switcher (F7/F8), AI Sparring Presets (F5),
 *   live "Why It Hit / Missed" clarity banner, 5 Guided Drills & 24-Attack Discovery Grid.
 * - On Defeat / Victory screens: compact Run Progress Delta badge with tailored
 *   coaching tip + 1-click "Practice Vs <Nemesis>" button so players want to go again at once!
 *
 * Zero real trademarks; self-contained styles using styles/base.css tokens.
 */

import { AI_PRESET_ORDER, AI_SPARRING_PRESETS } from '../systems/practice-lab.js';

const STYLE_ID = 'overclocked-practice-lab-styles';

function ensureStyles() {
  if (typeof document === 'undefined') return;
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .opl-root {
      position: fixed;
      inset: 0;
      pointer-events: none;
      z-index: 44;
      font-family: var(--font-ui, 'Inter', system-ui, sans-serif);
      color: #eef5f2;
    }
    .opl-dock {
      position: absolute;
      top: 66px;
      right: 16px;
      width: 318px;
      background: rgba(11, 15, 20, 0.946);
      border: 1px solid rgba(0, 217, 126, 0.36);
      border-radius: 10px;
      box-shadow: 0 12px 34px rgba(0, 0, 0, 0.55);
      pointer-events: auto;
      overflow: hidden;
      transition: transform 0.2s ease, opacity 0.2s ease;
    }
    .opl-dock.opl-hidden {
      opacity: 0;
      pointer-events: none;
      transform: translateX(18px);
    }
    .opl-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 8px 12px;
      background: linear-gradient(90deg, rgba(0, 217, 126, 0.16), rgba(11, 15, 20, 0.6));
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    }
    .opl-badge {
      font-family: var(--font-mono, 'JetBrains Mono', monospace);
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.08em;
      color: #00e68a;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .opl-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #00e68a;
      box-shadow: 0 0 8px #00e68a;
    }
    .opl-toggle-btn {
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.14);
      color: #cfe6db;
      font-size: 11px;
      padding: 2px 8px;
      border-radius: 5px;
      cursor: pointer;
    }
    .opl-body {
      padding: 10px 12px;
      display: flex;
      flex-direction: column;
      gap: 9px;
      max-height: 72vh;
      overflow-y: auto;
    }
    .opl-dock.opl-collapsed .opl-body {
      display: none;
    }
    .opl-row {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .opl-btn {
      flex: 1;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.14);
      color: #dbe7e1;
      font-size: 11px;
      font-weight: 600;
      padding: 6px 8px;
      border-radius: 6px;
      cursor: pointer;
      transition: background 0.15s, border-color 0.15s;
    }
    .opl-btn:hover {
      background: rgba(0, 217, 126, 0.18);
      border-color: rgba(0, 217, 126, 0.55);
    }
    .opl-btn.opl-active {
      background: rgba(0, 217, 126, 0.24);
      border-color: #00e68a;
      color: #ffffff;
    }
    .opl-btn.opl-p2.opl-active {
      background: rgba(16, 232, 200, 0.24);
      border-color: #38f9d7;
      color: #ffffff;
    }
    .opl-emp-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 6px;
      padding: 5px 6px;
    }
    .opl-emp-info {
      text-align: center;
      flex: 1;
      min-width: 0;
    }
    .opl-emp-name {
      font-size: 12px;
      font-weight: 700;
      color: #fff;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .opl-emp-sub {
      font-size: 10px;
      color: #93b0a4;
      font-family: var(--font-mono, monospace);
    }
    .opl-step-btn {
      width: 26px;
      height: 26px;
      border-radius: 5px;
      border: 1px solid rgba(255, 255, 255, 0.15);
      background: rgba(255, 255, 255, 0.06);
      color: #eef5f2;
      cursor: pointer;
      font-weight: 700;
    }
    .opl-select {
      width: 100%;
      background: #10171f;
      color: #eef5f2;
      border: 1px solid rgba(255, 255, 255, 0.16);
      border-radius: 6px;
      padding: 5px 8px;
      font-size: 11px;
    }
    .opl-keys { font-size: 11px; color: #9eb8ad; }
    .opl-keys b {
      font-family: var(--font-mono, monospace);
      font-size: 10px;
      color: #eef5f2;
      border: 1px solid rgba(255, 255, 255, 0.18);
      border-radius: 4px;
      padding: 1px 5px;
      margin: 0 2px 0 6px;
    }
    .opl-keys b:first-child { margin-left: 0; }
    .opl-keys b + b { margin-left: 0; }
    .opl-metrics {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 5px;
    }
    .opl-metric-box {
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid rgba(255, 255, 255, 0.07);
      border-radius: 6px;
      padding: 5px 6px;
      text-align: center;
    }
    .opl-metric-val {
      font-family: var(--font-mono, monospace);
      font-size: 13px;
      font-weight: 700;
      color: #00e68a;
    }
    .opl-metric-lbl {
      font-size: 9px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #8aa399;
    }
    .opl-clarity {
      padding: 7px 9px;
      border-radius: 6px;
      border-left: 3px solid #00e68a;
      background: rgba(0, 217, 126, 0.10);
    }
    .opl-clarity.tone-gold { border-left-color: #ffd166; background: rgba(255, 209, 102, 0.11); }
    .opl-clarity.tone-amber { border-left-color: #f59e0b; background: rgba(245, 158, 11, 0.11); }
    .opl-clarity.tone-crimson { border-left-color: #f43f5e; background: rgba(244, 63, 94, 0.12); }
    .opl-clarity.tone-cyan { border-left-color: #38bdf8; background: rgba(56, 189, 248, 0.11); }
    .opl-clarity-head {
      font-family: var(--font-mono, monospace);
      font-size: 10.5px;
      font-weight: 700;
      color: #ffffff;
    }
    .opl-clarity-body {
      font-size: 10.5px;
      color: #cadad3;
      margin-top: 2px;
      line-height: 1.3;
    }
    .opl-tabs {
      display: flex;
      gap: 4px;
    }
    .opl-list {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .opl-drill {
      display: flex;
      align-items: flex-start;
      gap: 7px;
      padding: 5px 7px;
      border-radius: 5px;
      background: rgba(255, 255, 255, 0.035);
      border: 1px solid rgba(255, 255, 255, 0.06);
      font-size: 10.5px;
    }
    .opl-drill.done {
      border-color: rgba(0, 230, 138, 0.45);
      background: rgba(0, 230, 138, 0.10);
    }
    .opl-check {
      font-family: var(--font-mono, monospace);
      font-weight: 700;
      color: #00e68a;
      min-width: 16px;
    }
    .opl-moves-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 4px;
    }
    .opl-move-pill {
      padding: 4px 6px;
      border-radius: 5px;
      background: rgba(255, 255, 255, 0.035);
      border: 1px solid rgba(255, 255, 255, 0.07);
      font-size: 9.5px;
      line-height: 1.25;
    }
    .opl-move-pill.landed {
      border-color: rgba(0, 230, 138, 0.5);
      background: rgba(0, 230, 138, 0.12);
    }
    .opl-move-key {
      font-family: var(--font-mono, monospace);
      color: #8be9c2;
      font-size: 9px;
    }

    /* Post-Run Career Progress Delta Pill (only on Defeat / Victory screens) */
    .opl-delta-card {
      position: absolute;
      left: 22px;
      bottom: 22px;
      max-width: 460px;
      background: rgba(10, 14, 20, 0.92);
      border: 1px solid rgba(0, 230, 138, 0.45);
      border-radius: 10px;
      padding: 12px 14px;
      box-shadow: 0 14px 36px rgba(0, 0, 0, 0.6);
      pointer-events: auto;
      transition: opacity 0.25s ease, transform 0.25s ease;
    }
    .opl-delta-card.opl-hidden {
      opacity: 0;
      pointer-events: none;
      transform: translateY(14px);
    }
    .opl-delta-eyebrow {
      font-family: var(--font-mono, monospace);
      font-size: 10px;
      letter-spacing: 0.08em;
      color: #ffd166;
      text-transform: uppercase;
    }
    .opl-delta-head {
      font-size: 13px;
      font-weight: 700;
      color: #ffffff;
      margin-top: 3px;
    }
    .opl-delta-tip {
      font-size: 11.5px;
      color: #b7cec4;
      margin-top: 5px;
      line-height: 1.38;
    }
    .opl-delta-next {
      margin-top: 7px;
      padding-top: 7px;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      font-size: 11px;
      color: #7ee8be;
    }
  `;
  document.head.appendChild(style);
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class PracticeLabHUD {
  /**
   * @param {object} opts
   * @param {object} opts.lab          PracticeLabEngine instance
   * @param {object} [opts.progression] ProgressionManager instance
   * @param {object} [opts.actions]     { onPhaseSwitch, onOpponentSwitch, onPresetChange, onPracticeNemesis, onResetFight }
   * @param {HTMLElement} [opts.mount]  Optional mount parent (defaults to document.body)
   */
  constructor(opts = {}) {
    this._lab = opts.lab;
    this._progression = opts.progression || null;
    this._sim = opts.sim || null;
    this._bus = opts.bus || null;
    this._actions = this._buildActions(opts.actions || {});
    this._collapsed = false;
    this._subTab = 'drills'; // 'drills' | 'moves'
    this._mounted = false;
    this._el = null;
    this._dock = null;
    this._deltaEl = null;
    this._lastStateKey = '';
    this._keyHandler = null;
    this._unsubLab = null;

    if (typeof document !== 'undefined') {
      this._mount(opts.mount || document.body);
    }
  }

  _buildActions(custom) {
    const drivePractice = (phase, opponentId) => {
      const sim = this._sim;
      if (!sim) return;
      try {
        if (typeof sim.startRun === 'function') {
          sim.startRun({
            practice: true,
            startPhase: phase,
            opponentId,
            practiceEmployeeId: opponentId,
            bossInvincible: sim.runConfig?.practiceInvincible !== false,
            aiLearning: this._lab?.getSnapshot?.().callLearningEnabled !== false,
            skipOpening: true,
            skipIntro: true,
          });
        } else if (typeof sim.startPractice === 'function') {
          sim.startPractice({ startPhase: phase, phase, employeeId: opponentId, opponentId, invincible: true });
        } else if (typeof sim.jumpToEmployee === 'function') {
          sim.jumpToEmployee(opponentId, phase);
        }
      } catch {
        // Isolate sim transition errors
      }
    };

    return {
      onPhaseSwitch:
        custom.onPhaseSwitch ||
        ((phase) => {
          const emp = this._lab?.getSnapshot?.().opponentId || 'emp_01_devon';
          drivePractice(phase, emp);
        }),
      onOpponentSwitch:
        custom.onOpponentSwitch ||
        ((empId) => {
          const phase = this._lab?.getSnapshot?.().phase || 1;
          drivePractice(phase, empId);
        }),
      onPresetChange:
        custom.onPresetChange ||
        (() => {
          // PracticeLabEngine.applyToFight() has already put the drill to work on the running spar
        }),
      onResetFight:
        custom.onResetFight ||
        (() => {
          const snap = this._lab?.getSnapshot?.();
          if (this._sim?.instantRematch) {
            try { this._sim.instantRematch(); return; } catch { /* fallback */ }
          }
          if (this._sim?.rematch) {
            try { this._sim.rematch(); return; } catch { /* fallback */ }
          }
          if (snap) drivePractice(snap.phase, snap.opponentId);
        }),
      onPracticeNemesis:
        custom.onPracticeNemesis ||
        ((empId) => {
          this._lab?.setOpponent?.(empId);
          this._lab?.setPhase?.(1);
          this._progression?.startPractice?.({ startPhase: 1, opponentId: empId, invincibleBoss: true });
          drivePractice(1, empId);
        }),
    };
  }

  _mount(parent) {
    ensureStyles();
    const root = document.createElement('div');
    root.className = 'opl-root';
    root.setAttribute('data-testid', 'practice-lab-root');

    const dock = document.createElement('aside');
    dock.className = 'opl-dock opl-hidden';
    dock.setAttribute('data-testid', 'practice-lab-dock');

    const delta = document.createElement('section');
    delta.className = 'opl-delta-card opl-hidden';
    delta.setAttribute('data-testid', 'run-progress-delta');

    root.appendChild(dock);
    root.appendChild(delta);
    parent.appendChild(root);

    this._el = root;
    this._dock = dock;
    this._deltaEl = delta;
    this._mounted = true;

    dock.addEventListener('click', (e) => this._handleDockClick(e));
    dock.addEventListener('change', (e) => this._handleDockChange(e));
    delta.addEventListener('click', (e) => this._handleDeltaClick(e));

    this._keyHandler = (e) => {
      if (!this._lab || !this._lab.getSnapshot().active) return;
      if (e.key === 'F7') {
        e.preventDefault();
        const nextPreset = this._lab.cyclePreset();
        this._actions.onPresetChange?.(nextPreset, this._lab.getAiPresetPatch());
      } else if (e.key === 'F6') {
        e.preventDefault();
        const nextPhase = this._lab.togglePhase();
        this._actions.onPhaseSwitch?.(nextPhase);
      } else if (e.key === '[' || e.code === 'BracketLeft') {
        e.preventDefault();
        const prevEmp = this._lab.cycleOpponent(-1);
        this._actions.onOpponentSwitch?.(prevEmp);
      } else if (e.key === ']' || e.code === 'BracketRight') {
        e.preventDefault();
        const nextEmp = this._lab.cycleOpponent(1);
        this._actions.onOpponentSwitch?.(nextEmp);
      }
    };
    window.addEventListener('keydown', this._keyHandler);

    if (this._lab?.subscribe) {
      this._unsubLab = this._lab.subscribe(() => this.renderPracticeDock());
    }
    this.renderPracticeDock();
  }

  _handleDockClick(e) {
    const btn = e.target?.closest?.('[data-opl-act]');
    if (!btn || !this._lab) return;
    const act = btn.getAttribute('data-opl-act');
    if (act === 'collapse') {
      this._collapsed = !this._collapsed;
      this._dock?.classList.toggle('opl-collapsed', this._collapsed);
      btn.textContent = this._collapsed ? 'Expand' : 'Hide';
    } else if (act === 'phase1') {
      this._lab.setPhase(1);
      this._actions.onPhaseSwitch?.(1);
    } else if (act === 'phase2') {
      this._lab.setPhase(2);
      this._actions.onPhaseSwitch?.(2);
    } else if (act === 'prev-emp') {
      const id = this._lab.cycleOpponent(-1);
      this._actions.onOpponentSwitch?.(id);
    } else if (act === 'next-emp') {
      const id = this._lab.cycleOpponent(1);
      this._actions.onOpponentSwitch?.(id);
    } else if (act === 'toggle-learn') {
      this._lab.toggleCallLearning();
    } else if (act === 'reset-fight') {
      this._lab.resetStats();
      this._actions.onResetFight?.();
    } else if (act === 'tab-drills') {
      this._subTab = 'drills';
      this.renderPracticeDock(true);
    } else if (act === 'tab-moves') {
      this._subTab = 'moves';
      this.renderPracticeDock(true);
    }
  }

  _handleDockChange(e) {
    const sel = e.target?.closest?.('[data-opl-preset]');
    if (!sel || !this._lab) return;
    const id = this._lab.setPreset(sel.value);
    this._actions.onPresetChange?.(id, this._lab.getAiPresetPatch());
  }

  _handleDeltaClick(e) {
    const btn = e.target?.closest?.('[data-delta-practice]');
    if (!btn) return;
    const empId = btn.getAttribute('data-delta-practice');
    if (empId) {
      this._actions.onPracticeNemesis?.(empId);
    }
  }

  /**
   * Call once per render frame or state change with current gameState ('FIGHT'|'DEFEAT'|'VICTORY'|'MENU'...).
   */
  update(gameState) {
    if (!this._mounted || !this._lab) return;
    const snap = this._lab.getSnapshot();
    const st = String(gameState || '').toUpperCase();
    const activePlayStates = new Set([
      '',
      'FIGHT',
      'FIGHTING',
      'ENTRANCE',
      'EMPLOYEE_ENTRANCE',
      'PAUSED',
      'CINEMATIC_PHASE2',
      'PHASE2_CINEMA',
      'EMPLOYEE_FINISHER',
    ]);
    const endStates = new Set(['DEFEAT', 'VICTORY', 'CINEMATIC_DEFEAT', 'CINEMATIC_VICTORY']);

    const showDock = snap.active && activePlayStates.has(st);
    this._dock.classList.toggle('opl-hidden', !showDock);

    const showDelta = !snap.active && endStates.has(st);
    this._deltaEl.classList.toggle('opl-hidden', !showDelta);
    if (showDelta && this._lastStateKey !== `${st}_${this._progression?.getSave?.()?.completedRuns ?? 0}`) {
      this._lastStateKey = `${st}_${this._progression?.getSave?.()?.completedRuns ?? 0}`;
      this.renderProgressDelta();
    }
  }

  renderPracticeDock(force = false) {
    if (!this._mounted || !this._lab) return;
    const s = this._lab.getSnapshot();
    if (!s.active && !force) {
      this._dock.classList.add('opl-hidden');
      return;
    }

    const isPad = s.inputMode === 'gamepad';
    const visibleMoves = s.moves.filter((m) => m.phase === s.phase);

    const presetOptions = AI_PRESET_ORDER.map((id) => {
      const p = AI_SPARRING_PRESETS[id];
      return `<option value="${id}" ${s.presetId === id ? 'selected' : ''}>${escapeHtml(p.label)}</option>`;
    }).join('');

    const drillsHtml = s.drills
      .map(
        (d) => `
      <div class="opl-drill ${d.completed ? 'done' : ''}">
        <span class="opl-check">${d.completed ? '✓' : `${d.count}/${d.targetCount}`}</span>
        <div>
          <strong style="color:#fff">${escapeHtml(d.title)}</strong>
          <div style="color:#9eb8ad;margin-top:1px">${escapeHtml(d.hint)}</div>
        </div>
      </div>`
      )
      .join('');

    const movesHtml = visibleMoves
      .map(
        (m) => `
      <div class="opl-move-pill ${m.landed ? 'landed' : ''}">
        <div class="opl-move-key">${escapeHtml(isPad ? m.pad : m.kbm)} ${m.landed ? '✓' : ''}</div>
        <div style="color:#eef5f2;font-weight:600">${escapeHtml(m.name)}</div>
      </div>`
      )
      .join('');

    this._dock.innerHTML = `
      <div class="opl-head">
        <span class="opl-badge"><span class="opl-dot"></span>PRACTICE${this._sim?.runConfig?.practiceInvincible === false ? '' : " · YOU CAN'T DIE"}</span>
        <button class="opl-toggle-btn" data-opl-act="collapse">${this._collapsed ? 'Expand' : 'Hide'}</button>
      </div>
      <div class="opl-body">
        <div class="opl-row">
          <button class="opl-btn ${s.phase === 1 ? 'opl-active' : ''}" data-opl-act="phase1" data-testid="practice-phase-1">1ST FORM ${isPad ? '' : '[F6]'}</button>
          <button class="opl-btn opl-p2 ${s.phase === 2 ? 'opl-active' : ''}" data-opl-act="phase2" data-testid="practice-phase-2">2ND FORM</button>
        </div>

        <div class="opl-emp-bar">
          <button class="opl-step-btn" data-opl-act="prev-emp" data-testid="practice-prev-emp" title="Previous Opponent [[]">◄</button>
          <div class="opl-emp-info">
            <div class="opl-emp-name">${escapeHtml(s.opponentMeta.fullName)}</div>
            <div class="opl-emp-sub">${escapeHtml(s.opponentMeta.role)} · ${s.opponentPosition}/${s.opponentTotal}</div>
          </div>
          <button class="opl-step-btn" data-opl-act="next-emp" data-testid="practice-next-emp" title="Next Opponent []]">►</button>
        </div>

        <div>
          <select class="opl-select" data-opl-preset data-testid="practice-preset-select" title="How your opponent fights [F7]" aria-label="How your opponent fights">
            ${presetOptions}
          </select>
        </div>

        <div class="opl-row">
          <button class="opl-btn ${s.callLearningEnabled ? 'opl-active' : ''}" data-opl-act="toggle-learn">The Call Learns: ${s.callLearningEnabled ? 'ON' : 'OFF'}</button>
          <button class="opl-btn" data-opl-act="reset-fight" data-testid="practice-reset-fight">Start Over</button>
        </div>

        ${isPad ? '' : '<div class="opl-keys"><b>F6</b> form <b>F7</b> how they fight <b>[</b> <b>]</b> opponent</div>'}

        <div class="opl-metrics">
          <div class="opl-metric-box">
            <div class="opl-metric-val">${s.metrics.rollingDps}</div>
            <div class="opl-metric-lbl">Damage / s</div>
          </div>
          <div class="opl-metric-box">
            <div class="opl-metric-val">${s.metrics.peakHit}</div>
            <div class="opl-metric-lbl">Best Hit</div>
          </div>
          <div class="opl-metric-box">
            <div class="opl-metric-val">${s.metrics.movesLandedCount}/${s.metrics.movesTotal}</div>
            <div class="opl-metric-lbl">Attacks Hit</div>
          </div>
        </div>

        <div class="opl-clarity tone-${escapeHtml(s.clarity.tone)}" data-testid="practice-clarity-banner">
          <div class="opl-clarity-head">${escapeHtml(s.clarity.headline)}</div>
          <div class="opl-clarity-body">${escapeHtml(s.clarity.detail)}</div>
        </div>

        <div class="opl-tabs">
          <button class="opl-btn ${this._subTab === 'drills' ? 'opl-active' : ''}" data-opl-act="tab-drills">Drills (${s.metrics.drillsCompletedCount}/${s.metrics.drillsTotal})</button>
          <button class="opl-btn ${this._subTab === 'moves' ? 'opl-active' : ''}" data-opl-act="tab-moves">P${s.phase} Moves (${visibleMoves.filter((m) => m.landed).length}/12)</button>
        </div>

        ${this._subTab === 'drills' ? `<div class="opl-list">${drillsHtml}</div>` : `<div class="opl-moves-grid">${movesHtml}</div>`}
      </div>
    `;
  }

  renderProgressDelta() {
    if (!this._mounted || !this._progression?.getRunProgressDelta) return;
    const d = this._progression.getRunProgressDelta();
    if (!d.hasHistory) {
      this._deltaEl.classList.add('opl-hidden');
      return;
    }

    const nemesisId = d.defeatedByMeta?.id || null;
    const nemesisName = d.defeatedByMeta?.name || null;

    this._deltaEl.innerHTML = `
      <div class="opl-delta-eyebrow">${d.isNewPersonalBest ? '★ NEW CAREER HIGH · QUARTERLY PROGRESS' : 'QUARTERLY RUN POST-MORTEM'}</div>
      <div class="opl-delta-head">${escapeHtml(d.headline)}</div>
      <div class="opl-delta-tip">${escapeHtml(d.coachingTip)}</div>
      <div class="opl-delta-next">
        <span>UP NEXT — RUN ${d.nextRunPreview.runNumber}: <strong>${escapeHtml(d.nextRunPreview.runEventTitle)}</strong></span>
        ${
          nemesisId
            ? `<button class="opl-btn" style="flex:0 0 auto" data-delta-practice="${escapeHtml(nemesisId)}" data-testid="delta-practice-nemesis">Lab vs ${escapeHtml(nemesisName)}</button>`
            : ''
        }
      </div>
    `;
  }

  destroy() {
    if (this._unsubLab) this._unsubLab();
    if (this._keyHandler && typeof window !== 'undefined') {
      window.removeEventListener('keydown', this._keyHandler);
    }
    if (this._el?.parentNode) {
      this._el.parentNode.removeChild(this._el);
    }
    this._mounted = false;
  }
}

export function createPracticeLabHUD(opts = {}) {
  return new PracticeLabHUD(opts);
}

export default PracticeLabHUD;
