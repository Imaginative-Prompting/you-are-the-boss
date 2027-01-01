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
 * Rolling performance governor for ordinary desktop laptops at 1920x1080.
 * Never aggressively thrashes; hysteresis requires sustained slow/fast frames.
 */
export class AdaptivePerfGovernor {
  constructor({ software = false, baseDpr = 1.5 } = {}) {
    this.software = software;
    this.baseDpr = software ? 1.0 : Math.min(baseDpr, 1.5);
    this.qualityTier = software ? 'medium' : 'high';
    this.recommendedDpr = this.baseDpr;
    this._samples = new Float32Array(90);
    this._cursor = 0;
    this._filled = 0;
    this._cooldown = 3.0;
    this._avgMs = 16.67;
  }

  /**
   * Feed frame wall-clock delta (seconds). Returns true if tier changed.
   * @param {number} frameDtSec
   * @returns {boolean}
   */
  recordFrame(frameDtSec) {
    if (this.software || !Number.isFinite(frameDtSec) || frameDtSec <= 0 || frameDtSec > 0.25) {
      return false;
    }
    const ms = frameDtSec * 1000;
    this._samples[this._cursor] = ms;
    this._cursor = (this._cursor + 1) % this._samples.length;
    if (this._filled < this._samples.length) this._filled++;

    this._cooldown = Math.max(0, this._cooldown - frameDtSec);
    if (this._filled < 60 || this._cooldown > 0) return false;

    let sum = 0;
    for (let i = 0; i < this._filled; i++) sum += this._samples[i];
    this._avgMs = sum / this._filled;

    const prevTier = this.qualityTier;
    if (this._avgMs > 28.0 && this.qualityTier === 'high') {
      this.qualityTier = 'medium';
      this.recommendedDpr = Math.min(this.baseDpr, 1.0);
      this._cooldown = 6.0;
    } else if (this._avgMs > 38.0 && this.qualityTier === 'medium') {
      this.qualityTier = 'low';
      this.recommendedDpr = 0.85;
      this._cooldown = 8.0;
    } else if (this._avgMs < 15.0 && this.qualityTier === 'low') {
      this.qualityTier = 'medium';
      this.recommendedDpr = 1.0;
      this._cooldown = 8.0;
    } else if (this._avgMs < 14.0 && this.qualityTier === 'medium') {
      this.qualityTier = 'high';
      this.recommendedDpr = this.baseDpr;
      this._cooldown = 8.0;
    }

    return this.qualityTier !== prevTier;
  }

  getMetrics() {
    return {
      qualityTier: this.qualityTier,
      recommendedDpr: this.recommendedDpr,
      avgFrameMs: Number(this._avgMs.toFixed(2)),
      software: this.software,
    };
  }
}

/**
 * Install desktop browser ergonomics & WebGL2 context-loss recovery on the game canvas.
 * @param {{
 *   canvas: HTMLCanvasElement,
 *   onContextLost?: () => void,
 *   onContextRestored?: () => void,
 *   onVisibilityPause?: (hidden: boolean) => void
 * }} opts
 */
export function installRuntimeGuard(opts = {}) {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { destroy() {} };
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
      btn.textContent = 'RECONNECT TO PENTHOUSE';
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
      'PRISM GPU CONTEXT INTERRUPTED',
      'WebGL2 context was paused by the graphics driver. Attempting automatic recovery…',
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

  return {
    showBanner,
    hideBanner,
    destroy() {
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
}

export default {
  ensureFontsReady,
  probeWebGLRenderer,
  AdaptivePerfGovernor,
  installRuntimeGuard,
};
