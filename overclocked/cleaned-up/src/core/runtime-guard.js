/**
 * src/core/runtime-guard.js
 * Browser runtime resilience, offline font pre-warmer, WebGL2 context-loss
 * recovery, laptop adaptive performance governor, and desktop input hygiene.
 *
 * Owned by Session 18 (@engine). Zero external dependencies.
 */

const CORE_FONT_SPECS = [
  '400 14px "Inter"',
  '600 14px "Inter"',
  '700 14px "Inter"',
  '700 20px "Space Grotesk"',
  '500 14px "JetBrains Mono"',
  '700 32px "Cinzel"',
];

/**
 * Explicitly warm local offline webfonts before 2D CanvasTextures & UI render,
 * bounded by a strict timeout so boot is never blocked.
 * @param {number} [timeoutMs=650]
 * @returns {Promise<{ loaded: number, timedOut: boolean }>}
 */
export async function ensureFontsReady(timeoutMs = 650) {
  if (typeof document === 'undefined' || !document.fonts?.load) {
    return { loaded: 0, timedOut: false };
  }
  let timedOut = false;
  const loadAll = Promise.allSettled(CORE_FONT_SPECS.map((spec) => document.fonts.load(spec)));
  const timer = new Promise((resolve) => {
    setTimeout(() => {
      timedOut = true;
      resolve(null);
    }, timeoutMs);
  });
  const settled = await Promise.race([loadAll, timer]);
  if (!settled || !Array.isArray(settled)) {
    return { loaded: 0, timedOut: true };
  }
  const loaded = settled.filter((r) => r.status === 'fulfilled' && r.value?.length > 0).length;
  return { loaded, timedOut };
}

/**
 * Detect SwiftShader / software WebGL renderers (e.g., headless CI or low-GPU laptops).
 * @param {WebGLRenderingContext|WebGL2RenderingContext|null} gl
 * @returns {{ software: boolean, renderer: string, vendor: string }}
 */
export function probeWebGLRenderer(gl) {
  if (!gl) return { software: true, renderer: 'none', vendor: 'none' };
  let renderer = '';
  let vendor = '';
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
      vendor = String(gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) || '');
    } else {
      renderer = String(gl.getParameter(gl.RENDERER) || '');
      vendor = String(gl.getParameter(gl.VENDOR) || '');
    }
  } catch {
    renderer = 'unknown';
  }
  const software = /swiftshader|llvmpipe|software|mesa offscreen|basic render/i.test(renderer);
  return { software, renderer, vendor };
}

/**
 * Sharpness governor: watches the real time between frames and lowers the resolution of the 3D picture in small
 * steps, early, before the game stutters. Text and menus stay sharp. When a lower resolution doesn't help (the
 * processor is the limit, or the browser itself caps the frame rate), it goes back to full sharpness.
 */
const SHARPNESS_STEPS = [1, 0.93, 0.86, 0.79, 0.72, 0.65, 0.58, 0.5];

export class AdaptivePerfGovernor {
  constructor({ software = false, baseDpr = 1.0 } = {}) {
    this.software = software;
    this.baseDpr = baseDpr;
    this.level = 0;
    this._best = 0; // sharpest step that is still worth trying
    this._hold = 2.0; // seconds in which nothing is judged (just loaded, just changed)
    this._time = 0;
    this._frames = 0;
    this._late = 0;
    this._slowWindows = 0;
    this._calm = 0;
    this._refMs = 0; // how long a frame took at the step the way down began from
    this._refLevel = 0;
    this._useless = 0; // how often going down changed nothing
    this._avgMs = 16.67;
  }

  get recommendedDpr() {
    return this.baseDpr * SHARPNESS_STEPS[this.level];
  }

  get qualityTier() {
    return this.level === 0 ? 'high' : this.level < 4 ? 'medium' : 'low';
  }

  /** Forget what was measured (tab was hidden, loading, a scene was cut): the next seconds count, not the last ones. */
  pause(seconds = 0.6) {
    this._hold = Math.max(this._hold, seconds);
    this._reset();
    this._slowWindows = 0;
  }

  _reset() {
    this._time = 0;
    this._frames = 0;
    this._late = 0;
  }

  _go(level, hold) {
    const next = Math.max(this._best, Math.min(SHARPNESS_STEPS.length - 1, level));
    const changed = next !== this.level;
    this.level = next;
    this._hold = hold;
    this._slowWindows = 0;
    this._calm = 0;
    this._reset();
    return changed;
  }

  /**
   * Feed the time since the last frame (seconds). Returns true when the sharpness changed.
   * @param {number} frameDtSec
   * @returns {boolean}
   */
  recordFrame(frameDtSec) {
    if (!Number.isFinite(frameDtSec) || frameDtSec <= 0) return false;
    if (frameDtSec > 0.35) {
      this.pause(0.4); // the tab was away or something was loaded: says nothing about drawing
      return false;
    }
    if (this._hold > 0) {
      this._hold -= frameDtSec;
      return false;
    }
    this._time += frameDtSec;
    this._frames++;
    if (frameDtSec > 0.0215) this._late++;
    if (this._time < 0.5 || this._frames < 8) return false;

    const ms = (this._time / this._frames) * 1000;
    const late = this._late / this._frames;
    this._avgMs = ms;
    this._reset();

    if (ms > 19 || late > 0.18) {
      this._calm = 0;
      this._slowWindows++;
      // One heavy attack isn't a slow computer: only two and a half seconds of it in a row count (one second when it's really slow).
      // Every switch is a small jump in sharpness, so there should be few.
      if (this._slowWindows < (ms < 34 ? 5 : 2)) return false;
      if (this.level === this._best || !this._refMs) {
        this._refMs = ms;
        this._refLevel = this.level;
      }
      // Halfway down and not a bit faster: it isn't the graphics chip. Back to a sharp picture.
      if (this.level - this._refLevel >= 4 && ms > this._refMs * 0.92) {
        this._useless++;
        const back = this._refLevel;
        this._refMs = 0;
        return this._go(back, this._useless > 1 ? Infinity : 45);
      }
      return this._go(this.level + (ms > 42 ? 3 : ms > 27 ? 2 : 1), 0.35);
    }

    this._slowWindows = 0;
    this._calm += 0.5;
    // Steady for a good while and with room to spare: one step sharper again. If that doesn't hold, stay below it.
    if (this.level > this._best && this._calm >= 25 && late < 0.03) {
      const up = this.level - 1;
      if (this._lastUp === up && performance.now() - this._lastUpAt < 120000) {
        this._best = this.level;
        return false;
      }
      this._lastUp = up;
      this._lastUpAt = performance.now();
      this._refMs = 0;
      return this._go(up, 0.35);
    }
    return false;
  }

  getMetrics() {
    return {
      qualityTier: this.qualityTier,
      sharpness: SHARPNESS_STEPS[this.level],
      recommendedDpr: this.recommendedDpr,
      avgFrameMs: Number(this._avgMs.toFixed(2)),
      software: this.software,
    };
  }
}

let activeGuard = null;

/**
 * Install desktop browser ergonomics & WebGL2 context-loss recovery on the game canvas.
 * @param {{
 *   canvas: HTMLCanvasElement,
 *   onContextLost?: () => void,
 *   onContextRestored?: () => void,
 *   onVisibilityPause?: (hidden: boolean) => void
 * }} opts
 */
export function installRuntimeGuard(options = {}) {
  const opts = { ...options };
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { destroy() {} };
  }

  // Installed once, before anything loads; whoever comes later only adds what should happen in the game
  if (activeGuard) {
    Object.assign(activeGuard.opts, opts);
    return activeGuard;
  }

  const canvas = opts.canvas || document.getElementById('game-canvas');
  let bannerEl = null;

  const showBanner = (title, detail, canReload = false) => {
    if (!bannerEl) {
      bannerEl = document.createElement('div');
      bannerEl.className = 'vs-runtime-guard-banner';
      bannerEl.setAttribute('role', 'alert');
      document.body.appendChild(bannerEl);
    }
    bannerEl.innerHTML = '';
    const box = document.createElement('div');
    box.className = 'vs-runtime-guard-card';

    const heading = document.createElement('div');
    heading.className = 'vs-runtime-guard-title';
    heading.textContent = title;
    box.appendChild(heading);

    const body = document.createElement('div');
    body.className = 'vs-runtime-guard-detail';
    body.textContent = detail;
    box.appendChild(body);

    if (canReload) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'vs-runtime-guard-btn';
      btn.textContent = 'RELOAD THE GAME';
      btn.addEventListener('click', () => window.location.reload());
      box.appendChild(btn);
    }
    bannerEl.appendChild(box);
    bannerEl.classList.add('is-visible');
  };

  const hideBanner = () => {
    if (bannerEl) bannerEl.classList.remove('is-visible');
  };

  const onContextMenu = (e) => {
    if (e.target === canvas || e.target?.closest?.('#viewport-layer')) {
      e.preventDefault();
    }
  };

  const onAuxMouseDown = (e) => {
    // Prevent middle-mouse auto-scroll icon while using MMB Lock-On
    if (e.button === 1 && (e.target === canvas || e.target?.closest?.('#viewport-layer'))) {
      e.preventDefault();
    }
  };

  const onKeyDown = (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    // Prevent Space / Arrow scrolling or accidental Ctrl+S save dialog during play
    if (e.code === 'Space' && e.target === document.body) {
      e.preventDefault();
    }
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyS') {
      e.preventDefault();
    }
  };

  const handleContextLost = (e) => {
    e.preventDefault();
    showBanner(
      'THE GRAPHICS CARD DROPPED OUT',
      'Your computer interrupted the 3D picture. It usually comes back by itself within a few seconds. The fight is paused.',
      true
    );
    try {
      opts.onContextLost?.();
    } catch (err) {
      console.error('[runtime-guard] onContextLost callback error:', err);
    }
  };

  const handleContextRestored = () => {
    hideBanner();
    try {
      opts.onContextRestored?.();
    } catch (err) {
      console.error('[runtime-guard] onContextRestored callback error:', err);
    }
  };

  const handleVisibility = () => {
    if (document.hidden && document.pointerLockElement) {
      try {
        document.exitPointerLock?.();
      } catch {}
    }
    try {
      opts.onVisibilityPause?.(document.hidden);
    } catch {}
  };

  window.addEventListener('contextmenu', onContextMenu);
  window.addEventListener('mousedown', onAuxMouseDown);
  window.addEventListener('keydown', onKeyDown, { passive: false });
  document.addEventListener('visibilitychange', handleVisibility);
  if (canvas) {
    canvas.addEventListener('webglcontextlost', handleContextLost, false);
    canvas.addEventListener('webglcontextrestored', handleContextRestored, false);
  }

  activeGuard = {
    opts,
    showBanner,
    hideBanner,
    destroy() {
      activeGuard = null;
      window.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('mousedown', onAuxMouseDown);
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (canvas) {
        canvas.removeEventListener('webglcontextlost', handleContextLost, false);
        canvas.removeEventListener('webglcontextrestored', handleContextRestored, false);
      }
      if (bannerEl) {
        bannerEl.remove();
        bannerEl = null;
      }
    },
  };
  return activeGuard;
}

export default {
  ensureFontsReady,
  probeWebGLRenderer,
  AdaptivePerfGovernor,
  installRuntimeGuard,
};
