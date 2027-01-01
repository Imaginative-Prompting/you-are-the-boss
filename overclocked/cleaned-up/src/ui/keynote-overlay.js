/**
 * Keynote Director Browser Overlay & Practice AI-Mind X-Ray (Browser-only ESM)
 *
 * Clean zero-collision division of UI real estate:
 * - @9's market-hud.js owns the top-left $VRDT stock ticker & sparkline.
 * - This overlay renders:
 *   1. Left-margin Soulslike Mind-Game Callout Stack (neatly below @9's $VRDT pill)
 *   2. Compact [T / D-↑] Keynote Taunt & [F3] AI-Mind X-Ray micro-hint bar
 *   3. Practice Mode AI-Mind & Frame-Data X-Ray Dock (proving 0ms input-reading OFF,
 *      showing employee human reaction countdown, roll-catch sweet spot, WorkLink familiarity & scout tip!)
 *   4. Defeat / Victory Tactical Post-Mortem & CEO Archetype Card (bottom-left corner)
 *   5. Floating WorkLink Taunt Reaction emojis ([T] / Gamepad D-Pad Up via @13 'input:taunt')
 *
 * ZERO external assets, ZERO forbidden trademarks, 100% fault-tolerant.
 */

import { GAME_STATE } from '../contracts/constants.js';
import { createKeynoteDirector } from '../systems/keynote-director.js';

const CSS_HREF = './styles/keynote-overlay.css';

function ensureStylesheet() {
  if (typeof document === 'undefined') return;
  if (document.querySelector('link[data-keynote-css="1"]')) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = CSS_HREF;
  link.dataset.keynoteCss = '1';
  document.head.appendChild(link);
}

export class KeynoteOverlay {
  /**
   * @param {Object} opts
   * @param {import('../systems/keynote-director.js').KeynoteDirector} opts.director
   * @param {() => any} [opts.getSnapshot]
   * @param {() => any} [opts.getEngine]
   * @param {any} [opts.worklinkShell]
   */
  constructor(opts = {}) {
    this.director = opts.director;
    this.getSnapshot = typeof opts.getSnapshot === 'function' ? opts.getSnapshot : () => null;
    this.getEngine = typeof opts.getEngine === 'function' ? opts.getEngine : () => null;
    this.worklinkShell = opts.worklinkShell || null;
    this.bindOwnTauntKey = opts.bindOwnKeys !== false;

    this.xrayOpen = false;
    this._xrayUserToggled = false;
    this._postMortemDismissed = false;
    this._lastGameState = null;
    this._postMortemDelayTimer = 0;
    this._lastCalloutSig = '';
    this._prevDpadUp = false;
    this._destroyed = false;

    ensureStylesheet();
    this._mountDOM();
    this._bindInputs();
    this._unsubDirector = this.director.subscribe((type, payload) => this._onDirectorEvent(type, payload));
  }

  _mountDOM() {
    if (typeof document === 'undefined') return;
    const host = document.getElementById('app') || document.body;
    let root = document.getElementById('keynote-overlay-root');
    if (root) root.remove();

    root = document.createElement('div');
    root.id = 'keynote-overlay-root';
    root.innerHTML = `
      <div class="kn-callout-zone" data-el="calloutZone">
        <div class="kn-callout-stack" data-el="calloutStack"></div>
      </div>

      <div class="kn-micro-bar" data-el="microBar">
        <span><span class="kn-keycap" data-el="tauntKey">T</span> React Taunt</span>
        <span>·</span>
        <span><span class="kn-keycap">F3</span> What they think</span>
        <span class="kn-flex-pill" data-el="flexPill" style="display:none">FLEX READY</span>
      </div>

      <div class="kn-xray-panel" data-el="xrayPanel">
        <div class="kn-xray-hdr">
          <span class="kn-xray-title">What They Are Thinking</span>
          <span class="kn-xray-fair">F3 HIDES</span>
        </div>
        <div class="kn-xray-row">
          <span class="kn-xray-label">Your Attack</span>
          <span>
            <span class="kn-stage-pill" data-el="xrBossStage">IDLE</span>
            <span data-el="xrBossMs">0ms</span>
          </span>
        </div>
        <div class="kn-bar-track"><div class="kn-bar-fill" data-el="xrBossBar"></div></div>
        <div class="kn-xray-row">
          <span class="kn-xray-label" data-el="xrEmpName">Challenger</span>
          <span data-el="xrEmpState">IDLE · 100 STM</span>
        </div>
        <div class="kn-bar-track"><div class="kn-bar-fill" data-el="xrStamBar"></div></div>
        <div class="kn-xray-row">
          <span class="kn-xray-label">Reacts After</span>
          <span data-el="xrReact">0.26 s</span>
        </div>
        <div class="kn-bar-track"><div class="kn-bar-fill is-cyan" data-el="xrReactBar"></div></div>
        <div class="kn-xray-row">
          <span class="kn-xray-label">Knows This Attack</span>
          <span data-el="xrAdapt">0% · NEW TO THEM</span>
        </div>
        <div class="kn-bar-track"><div class="kn-bar-fill is-gold" data-el="xrAdaptBar"></div></div>
        <div class="kn-xray-scout" data-el="xrScout"><strong>What helps:</strong> Hold the button and let go when the roll ends.</div>
        <div class="kn-rollcatch-banner" data-el="xrBanner">LET GO WHEN THEIR ROLL ENDS</div>
      </div>

      <div class="kn-postmortem" data-el="pmCard">
        <div class="kn-pm-top">
          <div>
            <div class="kn-pm-kicker" data-el="pmKicker">TACTICAL POST-MORTEM</div>
            <div class="kn-pm-archetype" data-el="pmArchetype">FOUNDER &amp; CHIEF DISRUPTOR</div>
            <div class="kn-pm-tagline" data-el="pmTagline"></div>
          </div>
          <button class="kn-pm-close" type="button" title="Dismiss" data-el="pmClose">×</button>
        </div>
        <div class="kn-pm-grid" data-el="pmGrid"></div>
        <div class="kn-pm-insight" data-el="pmInsight"></div>
      </div>

      <div class="kn-float-stage" data-el="floatStage"></div>
    `;
    host.appendChild(root);
    this.root = root;

    this.els = {};
    if (typeof root.querySelectorAll === 'function') {
      root.querySelectorAll('[data-el]').forEach((node) => {
        if (node?.dataset?.el) this.els[node.dataset.el] = node;
      });
    }

    this.els.pmClose?.addEventListener?.('click', () => {
      this._postMortemDismissed = true;
      this.els.pmCard?.classList?.remove('is-open');
    });
    this.els.microBar?.addEventListener?.('click', () => {
      this.toggleXRay();
    });
  }

  _bindInputs() {
    if (typeof window === 'undefined') return;
    this._onKeyDown = (e) => {
      if (this._destroyed || e.repeat) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.code === 'F3') {
        e.preventDefault();
        this.toggleXRay();
      } else if (e.code === 'KeyT' && this.bindOwnTauntKey) {
        // Only direct-fire if @13 InputSystem isn't already firing 'input:taunt' on bus (also deduped by 2.4s cooldown)
        const snap = this.getSnapshot();
        const st = snap?.gameState || snap?.sceneState || snap?.state;
        if (st === GAME_STATE.FIGHTING || st === 'FIGHT') {
          this.triggerTaunt();
        }
      }
    };
    window.addEventListener('keydown', this._onKeyDown);
  }

  toggleXRay(forceState) {
    this._xrayUserToggled = true;
    this.xrayOpen = typeof forceState === 'boolean' ? forceState : !this.xrayOpen;
    if (this.els?.xrayPanel) {
      this.els.xrayPanel.classList.toggle('is-open', this.xrayOpen);
    }
    return this.xrayOpen;
  }

  triggerTaunt() {
    // Director emits 'taunt' subscriber event which triggers spawnFloatingEmoji once (no double spawn!)
    return this.director.triggerTaunt(this.getEngine());
  }

  spawnFloatingEmoji(emoji = '👍', count = 4) {
    if (!this.els?.floatStage) return;
    if (this.worklinkShell && typeof this.worklinkShell.spawnReaction === 'function') {
      try {
        this.worklinkShell.spawnReaction(emoji, Math.min(3, count));
      } catch (_) {}
    }
    const n = Math.min(6, Math.max(1, count));
    for (let i = 0; i < n; i++) {
      const span = document.createElement('span');
      span.className = 'kn-float-emoji';
      span.textContent = emoji;
      span.style.left = `${12 + ((i * 23) % 72)}px`;
      span.style.animationDelay = `${i * 110}ms`;
      this.els.floatStage.appendChild(span);
      setTimeout(() => span.remove(), 1900 + i * 110);
    }
  }

  _onDirectorEvent(type, payload) {
    if (type === 'taunt' && payload?.emoji) {
      this.spawnFloatingEmoji(payload.emoji, 4);
    } else if (type === 'run_reset') {
      this._postMortemDismissed = false;
      this.els?.pmCard?.classList.remove('is-open');
    } else if (type === 'run_ended' && payload?.postMortem) {
      this._postMortemDismissed = false;
      this._postMortemDelayTimer = 1.15;
      this._renderPostMortem(payload.postMortem);
    }
  }

  _pollGamepadTaunt(isFighting) {
    // Fallback only if @13 InputSystem isn't bound to bus; uses canonical D-Pad Up (button 12)
    if (!isFighting || this.director.bus || typeof navigator === 'undefined' || !navigator.getGamepads) return;
    const pads = navigator.getGamepads();
    let dpadUp = false;
    for (let i = 0; i < pads.length; i++) {
      const gp = pads[i];
      if (gp && gp.connected && gp.buttons?.[12]?.pressed) {
        dpadUp = true;
        break;
      }
    }
    if (dpadUp && !this._prevDpadUp) {
      this.triggerTaunt();
    }
    this._prevDpadUp = dpadUp;
  }

  update(dt, snapshot = null) {
    if (this._destroyed) return;
    const snap = snapshot || this.getSnapshot();
    const gameState = snap?.gameState || snap?.sceneState || snap?.state || GAME_STATE.MENU;
    const isFighting = gameState === GAME_STATE.FIGHTING || gameState === 'FIGHT';
    const isPractice = Boolean(snap?.practice || snap?.mode === 'PRACTICE');
    const isEndScreen =
      gameState === GAME_STATE.CINEMATIC_DEFEAT ||
      gameState === GAME_STATE.CINEMATIC_VICTORY ||
      gameState === 'DEFEAT' ||
      gameState === 'VICTORY';

    this.director.update(dt, snap);
    this._pollGamepadTaunt(isFighting);

    // Keep AI-Mind X-Ray collapsed by default (even in Practice Mode) for clean poster framing;
    // toggle anytime via [F3] or clicking the bottom-right micro-bar!
    if (!isFighting && this.xrayOpen) {
      this.els?.xrayPanel?.classList?.remove('is-open');
    } else if (isFighting && this.xrayOpen) {
      this.els?.xrayPanel?.classList?.add('is-open');
    }

    this.els?.calloutZone?.classList?.toggle('is-visible', isFighting);
    this.els?.microBar?.classList?.toggle('is-visible', isFighting);

    // Show Tactical Post-Mortem on Defeat (and compactly on Victory if dismissed=false)
    if (isEndScreen && !this._postMortemDismissed) {
      if (this._lastGameState !== gameState) {
        const pm =
          this.director.lastPostMortem ||
          this.director.generatePostMortem({
            outcome: gameState === GAME_STATE.CINEMATIC_VICTORY || gameState === 'VICTORY' ? 'victory' : 'defeat',
            employeeName: snap?.empName || snap?.employee?.name || 'Challenger',
          });
        this._renderPostMortem(pm);
        this._postMortemDelayTimer = 1.1;
      }
      if (this._postMortemDelayTimer > 0) {
        this._postMortemDelayTimer -= dt;
        if (this._postMortemDelayTimer <= 0) {
          this.els?.pmCard?.classList?.add('is-open');
        }
      }
    } else if (!isEndScreen) {
      this.els?.pmCard?.classList?.remove('is-open');
    }
    this._lastGameState = gameState;

    const view = this.director.getViewState();
    this._renderLiveHUD(view, snap);
  }

  _renderLiveHUD(view, snap) {
    if (!this.els) return;
    // 1. Dynamic KB+M vs Gamepad hint & Keynote Flex badge (canonical T / D-↑ per @13 input.js:337)
    const dev = snap?.inputDevice || snap?.inputMode || 'kbm';
    if (this.els.tauntKey) this.els.tauntKey.textContent = dev === 'gamepad' ? 'D-↑' : 'T';
    if (this.els.flexPill?.style) this.els.flexPill.style.display = view.tauntFlexActive ? 'inline' : 'none';

    // 2. Soulslike Mind-Game Callout Stack
    const sig = view.activeCallouts.map((c) => c.id).join(',');
    if (sig !== this._lastCalloutSig && this.els.calloutStack) {
      this._lastCalloutSig = sig;
      // What is already there stays: building all of them again made every one slide in again whenever one came or went
      const stack = this.els.calloutStack;
      const there = new Map(Array.from(stack.children).map((el) => [el.dataset.cid, el]));
      const html = (c) => `
          <div class="kn-callout tone-${c.tone}">
            <div class="kn-callout-body">
              <div class="kn-callout-title">${c.title}</div>
              <div class="kn-callout-sub">${c.subtitle}</div>
            </div>
            ${c.tag ? `<span class="kn-callout-tag">${c.tag}</span>` : ''}
          </div>
        `;
      const wanted = new Set(view.activeCallouts.map((c) => String(c.id)));
      for (const [id, el] of there) if (!wanted.has(id)) el.remove();
      view.activeCallouts.forEach((c, i) => {
        if (there.has(String(c.id))) return;
        const box = document.createElement('div');
        box.innerHTML = html(c);
        const el = box.firstElementChild;
        el.dataset.cid = String(c.id);
        stack.insertBefore(el, stack.children[i] || null);
      });
    }

    // 3. Practice AI-Mind & Frame-Data X-Ray Panel
    if (this.xrayOpen && this.els.xrayPanel?.classList?.contains('is-open')) {
      const xr = view.xray;
      const stageEl = this.els.xrBossStage;
      if (stageEl) {
        stageEl.textContent = xr.bossStage;
        stageEl.className = `kn-stage-pill stage-${xr.bossStage}`;
      }

      const msTxt =
        xr.bossDelayHeldMs > 0
          ? `${Math.round(xr.bossStageElapsedMs)}ms (+${xr.bossDelayHeldMs}ms hold)`
          : `${Math.round(xr.bossStageElapsedMs)}ms`;
      if (this.els.xrBossMs) this.els.xrBossMs.textContent = msTxt;

      const barPct =
        xr.bossStage === 'IDLE' || xr.bossStage === 'ROLLING'
          ? 0
          : Math.min(100, Math.round((xr.bossStageElapsedMs / Math.max(150, xr.bossStageDurationMs || 500)) * 100));
      if (this.els.xrBossBar) {
        if (this.els.xrBossBar.style) this.els.xrBossBar.style.width = `${barPct}%`;
        this.els.xrBossBar.className = `kn-bar-fill ${xr.bossStage === 'RECOVERY' ? 'is-warn' : xr.bossStage === 'HOLD-DELAY' ? 'is-gold' : ''}`;
      }

      if (this.els.xrEmpName) this.els.xrEmpName.textContent = xr.empName;
      if (this.els.xrEmpState) this.els.xrEmpState.textContent = `${xr.empState} · ${xr.empStamina} STAMINA`;

      const stamPct = Math.min(100, Math.max(0, Math.round((xr.empStamina / Math.max(1, xr.empMaxStamina)) * 100)));
      if (this.els.xrStamBar) {
        if (this.els.xrStamBar.style) this.els.xrStamBar.style.width = `${stamPct}%`;
        this.els.xrStamBar.className = `kn-bar-fill ${stamPct < 24 || xr.empExhausted ? 'is-warn' : ''}`;
      }

      // Live human reaction-delay gauge (proving zero input-reading!)
      const remReact = Math.round(xr.empReactCountdownMs);
      if (this.els.xrReact) {
        this.els.xrReact.textContent =
          remReact > 0 ? `STILL LOOKING (${(remReact / 1000).toFixed(2)} s)` : `${(xr.empReactDelayMs / 1000).toFixed(2)} s`;
      }
      const reactPct =
        remReact > 0 ? Math.min(100, Math.round((remReact / Math.max(100, xr.empReactDelayMs)) * 100)) : 0;
      if (this.els.xrReactBar?.style) this.els.xrReactBar.style.width = `${reactPct}%`;

      const adaptPct = Math.round(xr.lastAttackFamiliarity * 100);
      const adaptTag = adaptPct >= 65 ? 'USE ANOTHER ONE' : adaptPct >= 30 ? 'LEARNING' : 'NEW TO THEM';
      if (this.els.xrAdapt) this.els.xrAdapt.textContent = `${adaptPct}% · ${adaptTag}`;
      if (this.els.xrAdaptBar?.style) this.els.xrAdaptBar.style.width = `${adaptPct}%`;

      if (this.els.xrScout) {
        this.els.xrScout.innerHTML = `<strong>${xr.empName}:</strong> ${xr.empHabit} · <strong>What helps:</strong> ${xr.empCounterTip}`;
      }

      const banner = this.els.xrBanner;
      if (banner) {
        if (xr.empRollVulnRemaining > 0) {
          banner.textContent = '⚡ ROLL ENDS — LET GO NOW';
          banner.className = 'kn-rollcatch-banner is-hot';
        } else if (xr.empExhausted) {
          banner.textContent = 'OUT OF STAMINA — HIT NOW!';
          banner.className = 'kn-rollcatch-banner is-exhaust';
        } else if (xr.empHealing) {
          banner.textContent = '☕ DRINKING — INTERRUPT NOW!';
          banner.className = 'kn-rollcatch-banner is-hot';
        } else {
          banner.textContent = xr.lastEventReason || 'LET GO WHEN THEIR ROLL ENDS';
          banner.className = 'kn-rollcatch-banner';
        }
      }
    }
  }

  _renderPostMortem(pm) {
    if (!pm || !this.els?.pmCard) return;
    const isDefeat = pm.outcome === 'defeat';
    this.els.pmCard.classList?.toggle('is-defeat', isDefeat);
    if (this.els.pmKicker) {
      this.els.pmKicker.textContent = isDefeat
        ? `WHY YOU LOST · VS ${String(pm.employeeName || 'CHALLENGER').toUpperCase()}`
        : 'EXECUTIVE COMBAT REPORT · SOLO CALL';
    }
    if (this.els.pmArchetype) this.els.pmArchetype.textContent = pm.archetype?.title || 'FOUNDER & CHIEF DISRUPTOR';
    if (this.els.pmTagline) this.els.pmTagline.textContent = pm.archetype?.tagline || '';

    const m = pm.metrics || {};
    const stats = [
      ['Rolls Caught', m.rollCatches ?? 0],
      ['Heals Stopped', m.healIntercepts ?? 0],
      ['Hit While Tired', m.exhaustedPunishes ?? 0],
      ['Guards Broken', m.guardBreaks ?? 0],
      ['Feints Worked', m.feintBaits ?? 0],
      ['Attacks Used', m.uniqueMoves ?? 0],
    ];
    if (this.els.pmGrid) {
      this.els.pmGrid.innerHTML = stats
        .map(
          ([lbl, val]) => `
        <div class="kn-pm-stat">
          <div class="kn-pm-stat-val">${val}</div>
          <div class="kn-pm-stat-lbl">${lbl}</div>
        </div>
      `
        )
        .join('');
    }

    if (this.els.pmInsight) {
      this.els.pmInsight.innerHTML = `
      <strong>${isDefeat ? 'What to do differently' : 'In short'}</strong>
      ${pm.insight || ''}
    `;
    }
  }

  destroy() {
    this._destroyed = true;
    if (this._unsubDirector) this._unsubDirector();
    if (typeof window !== 'undefined' && this._onKeyDown) {
      window.removeEventListener('keydown', this._onKeyDown);
    }
    this.root?.remove();
  }
}

/**
 * One-line browser integration helper for `src/main.js` (@5).
 * Automatically links @9's `marketEngine` if passed or exposed on `window.__MARKET__`.
 */
export function initKeynoteSystem(opts = {}) {
  const getSnapshot =
    typeof opts.getSnapshot === 'function'
      ? opts.getSnapshot
      : () => opts.engine || (typeof window !== 'undefined' ? window.__QA__ : null);

  const director = createKeynoteDirector({
    bus: opts.bus || opts.engine?.bus || null,
    getSnapshot,
    marketEngine: opts.marketEngine || (typeof window !== 'undefined' ? window.__MARKET__ : null),
    onOverclockGain: (amount) => {
      const boss = opts.engine?.boss;
      if (boss && typeof boss.overclock === 'number') {
        boss.overclock = Math.min(100, boss.overclock + amount);
      }
    },
    onWorkLinkReaction: (emoji, count) => {
      if (opts.worklinkShell && typeof opts.worklinkShell.spawnReaction === 'function') {
        try {
          opts.worklinkShell.spawnReaction(emoji, count);
        } catch (_) {}
      }
    },
  });

  const overlay = new KeynoteOverlay({
    director,
    getSnapshot,
    getEngine: () => opts.engine || null,
    worklinkShell: opts.worklinkShell || null,
    bindOwnKeys: opts.bindOwnKeys,
  });

  const handle = {
    director,
    overlay,
    attachMarketEngine(me) {
      director.attachMarketEngine(me);
    },
    update(dt, snapshot) {
      overlay.update(dt, snapshot);
    },
    triggerTaunt() {
      return overlay.triggerTaunt();
    },
    toggleXRay(force) {
      return overlay.toggleXRay(force);
    },
    getState() {
      return director.getViewState();
    },
    getPostMortem() {
      return director.lastPostMortem;
    },
    destroy() {
      overlay.destroy();
      director.destroy();
    },
  };

  if (typeof window !== 'undefined') {
    window.__KEYNOTE__ = handle;
  }

  return handle;
}

export default initKeynoteSystem;
