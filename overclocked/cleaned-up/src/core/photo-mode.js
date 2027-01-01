/**
 * src/core/photo-mode.js
 * PRISM POSTER PHOTO MODE — Freeze-frame AAA Poster Studio (Press F9 anytime).
 *
 * Features:
 * - Instant time-freeze while keeping live 3D rendering active
 * - Full KB+M + Standard Gamepad twin-stick free-orbit / dolly / elevation / FOV / Dutch-roll
 * - Debounced Gamepad button controls + live KB+M / Gamepad hint switching
 * - 6 curated AAA color grades (Silicon Gothic, Keynote Noir, Overclock Thermal,
 *   Wafer Gold, WorkLink Raw, Executive Film)
 * - Toggleable 2.39:1 anamorphic cinema bars, Rule-of-Thirds grid, and official
 *   game poster title lockup ("OVERCLOCKED: THE LAST ALL-HANDS")
 * - Synchronous pre-capture WebGL render hook (prevents blank PNG when
 *   preserveDrawingBuffer is false!) -> crisp 1920x1080 offline PNG export
 *
 * Owned by Session 18 (@engine). Zero CPU cost (0ms) when inactive.
 */

const STYLESHEET_HREF = './styles/photo-mode.css';

export const PHOTO_GRADES = Object.freeze([
  {
    id: 'silicon-gothic',
    name: 'SILICON GOTHIC',
    cssFilter: 'contrast(1.08) saturate(1.12)',
    vignette: 0.42,
    tint: 'rgba(0, 240, 128, 0.04)',
  },
  {
    id: 'keynote-noir',
    name: 'KEYNOTE NOIR',
    cssFilter: 'grayscale(0.86) contrast(1.32) brightness(0.96)',
    vignette: 0.62,
    tint: 'rgba(118, 185, 0, 0.09)',
  },
  {
    id: 'overclock-thermal',
    name: 'OVERCLOCK THERMAL',
    cssFilter: 'contrast(1.22) saturate(1.45) hue-rotate(-8deg)',
    vignette: 0.48,
    tint: 'rgba(255, 92, 24, 0.07)',
  },
  {
    id: 'wafer-gold',
    name: 'WAFER GOLD',
    cssFilter: 'contrast(1.14) saturate(1.18) sepia(0.24)',
    vignette: 0.44,
    tint: 'rgba(230, 184, 76, 0.08)',
  },
  {
    id: 'worklink-raw',
    name: 'WORKLINK RAW',
    cssFilter: 'none',
    vignette: 0.14,
    tint: 'rgba(0, 0, 0, 0)',
  },
  {
    id: 'executive-film',
    name: 'EXECUTIVE FILM',
    cssFilter: 'contrast(1.18) saturate(0.94) brightness(0.97)',
    vignette: 0.56,
    tint: 'rgba(14, 42, 32, 0.08)',
  },
]);

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function ensureStylesheet() {
  if (typeof document === 'undefined' || !document.head) return;
  try {
    if (typeof document.querySelector === 'function' && document.querySelector(`link[href="${STYLESHEET_HREF}"]`)) {
      return;
    }
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = STYLESHEET_HREF;
    document.head.appendChild(link);
  } catch {
    // Stylesheet already linked in index.html <head> or running in minimal mock DOM
  }
}

export class PhotoModeController {
  /**
   * @param {{
   *   canvas?: HTMLCanvasElement,
   *   cameraSystem?: any,
   *   getFocusPoint?: () => { x: number, y: number, z: number },
   *   onFreezeChange?: (frozen: boolean) => void,
   *   onBeforeCapture?: () => void,
   *   getMeta?: () => { phase?: number, employeeName?: string, employeeRole?: string, runCount?: number }
   * }} opts
   */
  constructor(opts = {}) {
    this._canvas = opts.canvas || (typeof document !== 'undefined' ? document.getElementById('game-canvas') : null);
    this._cameraSystem = opts.cameraSystem || null;
    this._getFocusPoint = opts.getFocusPoint || null;
    this._onFreezeChange = opts.onFreezeChange || null;
    this._onBeforeCapture = opts.onBeforeCapture || null;
    this._getMeta = opts.getMeta || null;

    this.active = false;
    this.hudHidden = false;
    this.gradeIndex = 0;
    this.letterbox = true;
    this.showGrid = false;
    this.showPosterTitle = true;
    this.inputMode = 'kbm';

    // Free camera spherical/orbit state around pivot
    this._pivot = { x: 0, y: 1.5, z: 0 };
    this._yaw = 0;
    this._pitch = 0.22;
    this._dist = 7.5;
    this._fov = 48;
    this._roll = 0;
    this._initialState = null;

    // Input state
    this._keys = new Set();
    this._dragging = false;
    this._lastMouseX = 0;
    this._lastMouseY = 0;
    this._prevPadButtons = new Array(16).fill(false);

    // DOM elements (lazy created on first activate)
    this._root = null;
    this._panel = null;
    this._gradeLabel = null;
    this._telemetryLabel = null;
    this._hintsEl = null;
    this._posterOverlay = null;
    this._posterSubEl = null;
    this._gridOverlay = null;
    this._barsTop = null;
    this._barsBottom = null;
    this._vignetteEl = null;
    this._flashEl = null;
    this._toastEl = null;
    this._toastTimer = 0;

    this._boundKeyDown = this._onKeyDown.bind(this);
    this._boundKeyUp = this._onKeyUp.bind(this);
    this._boundMouseDown = this._onMouseDown.bind(this);
    this._boundMouseMove = this._onMouseMove.bind(this);
    this._boundMouseUp = this._onMouseUp.bind(this);
    this._boundWheel = this._onWheel.bind(this);

    if (typeof window !== 'undefined') {
      // Singleton guard: if an earlier PhotoModeController exists, detach its listeners cleanly
      if (window.__PHOTO_MODE__ && window.__PHOTO_MODE__ !== this && typeof window.__PHOTO_MODE__.destroy === 'function') {
        try { window.__PHOTO_MODE__.destroy(); } catch {}
      }
      window.__PHOTO_MODE__ = this;
      ensureStylesheet();
      window.addEventListener('keydown', this._boundKeyDown, true);
      window.addEventListener('keyup', this._boundKeyUp, true);
    }
  }

  attach({ canvas, cameraSystem, getFocusPoint, onFreezeChange, onBeforeCapture, getMeta } = {}) {
    if (canvas) this._canvas = canvas;
    if (cameraSystem) this._cameraSystem = cameraSystem;
    if (getFocusPoint) this._getFocusPoint = getFocusPoint;
    if (onFreezeChange) this._onFreezeChange = onFreezeChange;
    if (onBeforeCapture) this._onBeforeCapture = onBeforeCapture;
    if (getMeta) this._getMeta = getMeta;
  }

  isActive() {
    return this.active;
  }

  toggle() {
    if (this.active) this.exit();
    else this.enter();
  }

  enter() {
    if (this.active || typeof document === 'undefined') return;
    this.active = true;
    this.hudHidden = false;
    this._keys.clear();
    this._dragging = false;
    this._prevPadButtons.fill(false);

    if (document.pointerLockElement) {
      try { document.exitPointerLock?.(); } catch {}
    }

    this._captureStartPose();
    this._ensureDom();
    this._root.classList.add('is-active');
    document.body?.classList?.add('photo-mode-active');

    window.addEventListener('mousedown', this._boundMouseDown);
    window.addEventListener('mousemove', this._boundMouseMove);
    window.addEventListener('mouseup', this._boundMouseUp);
    window.addEventListener('wheel', this._boundWheel, { passive: false });

    this._applyVisualState();
    this._pushCameraPose(0);
    this._onFreezeChange?.(true);
  }

  exit() {
    if (!this.active) return;
    this.active = false;
    this._keys.clear();
    this._dragging = false;

    if (this._canvas?.style) {
      this._canvas.style.filter = '';
    }
    if (this._root) {
      this._root.classList.remove('is-active', 'is-hud-hidden');
    }
    if (typeof document !== 'undefined') {
      document.body?.classList?.remove('photo-mode-active');
    }

    window.removeEventListener('mousedown', this._boundMouseDown);
    window.removeEventListener('mousemove', this._boundMouseMove);
    window.removeEventListener('mouseup', this._boundMouseUp);
    window.removeEventListener('wheel', this._boundWheel);

    if (this._cameraSystem?.releaseCinematicOverride) {
      this._cameraSystem.releaseCinematicOverride(0.28);
    }
    this._onFreezeChange?.(false);
  }

  resetCamera() {
    if (!this._initialState) return;
    this._pivot = { ...this._initialState.pivot };
    this._yaw = this._initialState.yaw;
    this._pitch = this._initialState.pitch;
    this._dist = this._initialState.dist;
    this._fov = this._initialState.fov;
    this._roll = 0;
    this._pushCameraPose(0);
    this._updateTelemetry();
  }

  cycleGrade(dir = 1) {
    const n = PHOTO_GRADES.length;
    this.gradeIndex = (this.gradeIndex + dir + n) % n;
    this._applyVisualState();
  }

  /**
   * Call every render frame (even when game sim is paused!).
   * Zero-cost early return when inactive.
   * @param {number} dt real-time delta seconds
   */
  update(dt) {
    if (!this.active) return;
    const step = clamp(Number.isFinite(dt) ? dt : 1 / 60, 0.001, 0.05);

    if (this._toastTimer > 0) {
      this._toastTimer = Math.max(0, this._toastTimer - step);
      if (this._toastTimer === 0 && this._toastEl) {
        this._toastEl.classList.remove('is-visible');
      }
    }

    const panSpeed = (this._keys.has('ShiftLeft') || this._keys.has('ShiftRight') ? 10.0 : 5.2) * step;
    const rotSpeed = 1.45 * step;

    let moveFwd = 0;
    let moveRight = 0;
    let moveUp = 0;
    let dYaw = 0;
    let dPitch = 0;
    let dFov = 0;
    let dRoll = 0;

    if (this._keys.has('KeyW')) moveFwd += 1;
    if (this._keys.has('KeyS')) moveFwd -= 1;
    if (this._keys.has('KeyD')) moveRight += 1;
    if (this._keys.has('KeyA')) moveRight -= 1;
    if (this._keys.has('KeyE')) moveUp += 1;
    if (this._keys.has('KeyQ')) moveUp -= 1;

    if (this._keys.has('ArrowLeft')) dYaw += rotSpeed;
    if (this._keys.has('ArrowRight')) dYaw -= rotSpeed;
    if (this._keys.has('ArrowUp')) dPitch += rotSpeed * 0.75;
    if (this._keys.has('ArrowDown')) dPitch -= rotSpeed * 0.75;

    if (this._keys.has('KeyR')) dFov -= 28 * step;
    if (this._keys.has('KeyF')) dFov += 28 * step;
    if (this._keys.has('KeyZ')) dRoll -= 0.7 * step;
    if (this._keys.has('KeyC')) dRoll += 0.7 * step;

    // Standard Gamepad twin-stick + full edge-triggered action parity
    if (typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function') {
      const pads = navigator.getGamepads();
      for (const pad of pads) {
        if (!pad) continue;
        const dead = (v) => (Math.abs(v) > 0.16 ? v : 0);
        const lx = dead(pad.axes?.[0] || 0);
        const ly = dead(pad.axes?.[1] || 0);
        const rx = dead(pad.axes?.[2] || 0);
        const ry = dead(pad.axes?.[3] || 0);
        const lt = pad.buttons?.[6]?.value || 0;
        const rt = pad.buttons?.[7]?.value || 0;

        if (lx || ly || rx || ry || lt > 0.15 || rt > 0.15) {
          this._setInputMode('gamepad');
        }

        moveRight += lx;
        moveFwd -= ly;
        dYaw -= rx * 1.9 * step;
        dPitch -= ry * 1.4 * step;
        if (lt > 0.15) dFov += 26 * lt * step;
        if (rt > 0.15) dFov -= 26 * rt * step;
        if (pad.buttons?.[4]?.pressed) moveUp -= 0.85;
        if (pad.buttons?.[5]?.pressed) moveUp += 0.85;

        const justPressed = (idx) => {
          const cur = Boolean(pad.buttons?.[idx]?.pressed);
          const prev = Boolean(this._prevPadButtons[idx]);
          this._prevPadButtons[idx] = cur;
          if (cur && !prev) this._setInputMode('gamepad');
          return cur && !prev;
        };

        if (justPressed(1) || justPressed(9)) { this.exit(); return; } // B / Start -> Exit
        if (justPressed(0)) this.capturePoster({ download: true });     // A -> Capture 1080p PNG
        if (justPressed(2)) { this.letterbox = !this.letterbox; this._applyVisualState(); } // X -> 2.39:1
        if (justPressed(3)) { this.showPosterTitle = !this.showPosterTitle; this._applyVisualState(); } // Y -> Logo
        if (justPressed(14)) this.cycleGrade(-1);                       // D-Pad Left -> Prev Grade
        if (justPressed(15)) this.cycleGrade(1);                        // D-Pad Right -> Next Grade
        if (justPressed(12)) {                                          // D-Pad Up -> Hide HUD
          this.hudHidden = !this.hudHidden;
          this._root?.classList?.toggle('is-hud-hidden', this.hudHidden);
        }
        if (justPressed(13)) { this.showGrid = !this.showGrid; this._applyVisualState(); } // D-Pad Down -> Grid
        if (justPressed(11)) this.resetCamera();                        // RS Click -> Reset Camera
        break;
      }
    }

    this._yaw += dYaw;
    this._pitch = clamp(this._pitch + dPitch, -0.45, 1.38);
    this._fov = clamp(this._fov + dFov, 20, 88);
    this._roll = clamp(this._roll + dRoll, -0.62, 0.62);

    if (moveFwd !== 0 || moveRight !== 0 || moveUp !== 0) {
      const fwdX = -Math.sin(this._yaw);
      const fwdZ = -Math.cos(this._yaw);
      const rightX = Math.cos(this._yaw);
      const rightZ = -Math.sin(this._yaw);
      this._pivot.x = clamp(this._pivot.x + (fwdX * moveFwd + rightX * moveRight) * panSpeed, -22, 22);
      this._pivot.z = clamp(this._pivot.z + (fwdZ * moveFwd + rightZ * moveRight) * panSpeed, -22, 22);
      this._pivot.y = clamp(this._pivot.y + moveUp * panSpeed, 0.35, 13.0);
    }

    this._pushCameraPose(0);
    this._updateTelemetry();
  }

  _buildSubtitleText() {
    const meta = this._getMeta?.() || {};
    const parts = ['THE LAST ALL-HANDS'];
    if (meta.phase === 2) {
      parts.push('MERCER, OVERCLOCKED SINGULARITY');
    } else {
      parts.push('THE PRISM PENTHOUSE');
    }
    const empLabel = meta.employeeName || meta.employee || '';
    if (empLabel) {
      parts.push(`VS. ${String(empLabel).toUpperCase()}`);
    }
    return parts.join('  ·  ');
  }

  /**
   * Composite the live WebGL frame + active grade + poster framing into a crisp 1920x1080 PNG.
   * Calls onBeforeCapture() first so WebGL draws into the backbuffer even when
   * preserveDrawingBuffer is false!
   */
  capturePoster({ download = true } = {}) {
    if (!this._canvas || typeof document === 'undefined') return null;

    // Ensure WebGL backbuffer holds a fresh frame before drawImage!
    if (typeof this._onBeforeCapture === 'function') {
      try {
        this._pushCameraPose(0);
        this._onBeforeCapture();
      } catch (err) {
        console.warn('[photo-mode] Pre-capture render warning:', err);
      }
    }

    const W = 1920;
    const H = 1080;
    const off = document.createElement('canvas');
    off.width = W;
    off.height = H;
    const ctx = off.getContext('2d');
    if (!ctx) return null;

    const grade = PHOTO_GRADES[this.gradeIndex] || PHOTO_GRADES[0];

    ctx.save();
    ctx.fillStyle = '#07090b';
    ctx.fillRect(0, 0, W, H);
    ctx.filter = grade.cssFilter || 'none';
    try {
      ctx.drawImage(this._canvas, 0, 0, W, H);
    } catch (err) {
      console.warn('[photo-mode] Canvas capture warning:', err);
    }
    ctx.restore();

    if (grade.tint && grade.tint !== 'rgba(0, 0, 0, 0)') {
      ctx.fillStyle = grade.tint;
      ctx.fillRect(0, 0, W, H);
    }

    if (grade.vignette > 0) {
      const grad = ctx.createRadialGradient(W * 0.5, H * 0.48, H * 0.28, W * 0.5, H * 0.5, W * 0.65);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, `rgba(0,0,0,${grade.vignette})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    }

    if (this.letterbox) {
      const barH = Math.round(H * 0.115);
      ctx.fillStyle = '#050608';
      ctx.fillRect(0, 0, W, barH);
      ctx.fillRect(0, H - barH, W, barH);
    }

    if (this.showPosterTitle) {
      const baseY = this.letterbox ? H - Math.round(H * 0.115) - 34 : H - 56;
      ctx.save();
      // Draw crisp Verdant Silicon geometric prism crest beside lockup
      const cx = 82;
      const cy = baseY - 32;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 2;
        const px = cx + Math.cos(a) * 24;
        const py = cy + Math.sin(a) * 24;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(11, 21, 16, 0.85)';
      ctx.fill();
      ctx.strokeStyle = '#00f080';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx, cy - 13);
      ctx.lineTo(cx + 12, cy + 9);
      ctx.lineTo(cx - 12, cy + 9);
      ctx.closePath();
      ctx.strokeStyle = '#76b900';
      ctx.lineWidth = 2.0;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.shadowColor = 'rgba(0, 240, 128, 0.35)';
      ctx.shadowBlur = 18;
      ctx.fillStyle = '#00f080';
      ctx.font = '700 15px "Space Grotesk", sans-serif';
      ctx.fillText('VERDANT SILICON // ALL-HANDS EDITION', 124, baseY - 56);

      ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
      ctx.shadowBlur = 16;
      ctx.fillStyle = '#f5f8f6';
      ctx.font = '700 54px "Cinzel", Georgia, serif';
      ctx.fillText('OVERCLOCKED', 122, baseY - 6);

      ctx.fillStyle = '#c4d0ca';
      ctx.font = '600 17px "JetBrains Mono", monospace';
      ctx.fillText(this._buildSubtitleText(), 124, baseY + 22);
      ctx.restore();
    }

    if (this._flashEl) {
      this._flashEl.classList.remove('is-flashing');
      void this._flashEl.offsetWidth;
      this._flashEl.classList.add('is-flashing');
    }

    let dataUrl = null;
    try {
      dataUrl = off.toDataURL('image/png');
      if (download) {
        const ts = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = `overclocked-poster-${ts}.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        this._showToast('1920×1080 POSTER SAVED (PNG)');
      }
    } catch {
      this._showToast('CAPTURE UNAVAILABLE IN THIS CONTEXT');
    }
    return dataUrl;
  }

  _setInputMode(mode) {
    if (this.inputMode === mode) return;
    this.inputMode = mode;
    this._renderHints();
  }

  _renderHints() {
    if (!this._hintsEl) return;
    if (this.inputMode === 'gamepad') {
      this._hintsEl.innerHTML = `
        <span><b>LS / RS</b> Pan &amp; Orbit</span>
        <span><b>LB / RB</b> Elevate</span>
        <span><b>LT / RT</b> Zoom FOV</span>
        <span><b>◀ / ▶</b> Grade</span>
        <span><b>X / Y</b> Bars &amp; Logo</span>
        <span><b>A</b> Save PNG · <b>B</b> Exit</span>
      `;
    } else {
      this._hintsEl.innerHTML = `
        <span><b>Drag / Arrows</b> Orbit</span>
        <span><b>WASD + Q/E</b> Pan &amp; Elevate</span>
        <span><b>Scroll / R·F</b> Zoom &amp; FOV</span>
        <span><b>Z / C</b> Dutch Tilt</span>
        <span><b>[ / ]</b> Grade</span>
        <span><b>Enter</b> Save PNG · <b>Esc</b> Exit</span>
      `;
    }
  }

  _captureStartPose() {
    let pos = [0, 3.8, -11.5];
    let target = [0, 1.6, 0];
    let fov = 50;

    if (this._cameraSystem?.getMainPose) {
      const p = this._cameraSystem.getMainPose();
      if (p?.pos) pos = p.pos;
      if (p?.target) target = p.target;
      if (Number.isFinite(p?.fov)) fov = p.fov;
    } else if (this._getFocusPoint) {
      const f = this._getFocusPoint();
      if (f) target = [f.x, (f.y || 0) + 1.5, f.z];
    }

    const dx = pos[0] - target[0];
    const dy = pos[1] - target[1];
    const dz = pos[2] - target[2];
    const dist = Math.max(2.2, Math.hypot(dx, dy, dz));

    this._pivot = { x: target[0], y: target[1], z: target[2] };
    this._dist = clamp(dist, 2.2, 26.0);
    this._yaw = Math.atan2(dx, dz);
    this._pitch = clamp(Math.asin(clamp(dy / dist, -0.95, 0.95)), -0.42, 1.32);
    this._fov = clamp(fov, 22, 85);
    this._roll = 0;

    this._initialState = {
      pivot: { ...this._pivot },
      yaw: this._yaw,
      pitch: this._pitch,
      dist: this._dist,
      fov: this._fov,
    };
  }

  _pushCameraPose(blendIn = 0) {
    if (!this._cameraSystem?.setCinematicOverride) return;
    const cosP = Math.cos(this._pitch);
    const camX = this._pivot.x + Math.sin(this._yaw) * cosP * this._dist;
    const camY = clamp(this._pivot.y + Math.sin(this._pitch) * this._dist, 0.35, 18.0);
    const camZ = this._pivot.z + Math.cos(this._yaw) * cosP * this._dist;

    this._cameraSystem.setCinematicOverride({
      main: {
        pos: [camX, camY, camZ],
        target: [this._pivot.x, this._pivot.y, this._pivot.z],
        fov: this._fov,
        roll: this._roll,
        shake: 0,
      },
      blendIn,
    });
  }

  _applyVisualState() {
    const grade = PHOTO_GRADES[this.gradeIndex] || PHOTO_GRADES[0];
    if (this._canvas?.style) {
      this._canvas.style.filter = grade.cssFilter || '';
    }
    if (this._vignetteEl) {
      this._vignetteEl.style.background =
        `radial-gradient(ellipse at 50% 48%, rgba(0,0,0,0) 46%, rgba(0,0,0,${grade.vignette}) 100%), ${grade.tint}`;
    }
    if (this._barsTop && this._barsBottom) {
      this._barsTop.classList.toggle('is-visible', this.letterbox);
      this._barsBottom.classList.toggle('is-visible', this.letterbox);
    }
    if (this._gridOverlay) {
      this._gridOverlay.classList.toggle('is-visible', this.showGrid);
    }
    if (this._posterOverlay) {
      this._posterOverlay.classList.toggle('is-visible', this.showPosterTitle);
      this._posterOverlay.classList.toggle('is-letterboxed', this.letterbox);
    }
    if (this._posterSubEl) {
      this._posterSubEl.textContent = this._buildSubtitleText();
    }
    if (this._gradeLabel) {
      this._gradeLabel.textContent = `${this.gradeIndex + 1}/${PHOTO_GRADES.length} · ${grade.name}`;
    }
    this._updateTelemetry();
  }

  _updateTelemetry() {
    if (!this._telemetryLabel) return;
    const degRoll = Math.round((this._roll * 180) / Math.PI);
    this._telemetryLabel.textContent =
      `FOV ${Math.round(this._fov)}°  ·  DIST ${this._dist.toFixed(1)}m  ·  TILT ${degRoll >= 0 ? '+' : ''}${degRoll}°`;
  }

  _showToast(msg) {
    if (!this._toastEl) return;
    this._toastEl.textContent = msg;
    this._toastEl.classList.add('is-visible');
    this._toastTimer = 2.4;
  }

  _ensureDom() {
    if (this._root) return;
    const root = document.createElement('div');
    root.id = 'prism-photo-mode';
    root.className = 'pm-root';

    const vignette = document.createElement('div');
    vignette.className = 'pm-vignette';

    const grid = document.createElement('div');
    grid.className = 'pm-grid';

    const barTop = document.createElement('div');
    barTop.className = 'pm-bar pm-bar-top';
    const barBot = document.createElement('div');
    barBot.className = 'pm-bar pm-bar-bottom';

    const poster = document.createElement('div');
    poster.className = 'pm-poster-lockup';
    poster.innerHTML = `
      <div class="pm-poster-kicker">VERDANT SILICON // ALL-HANDS EDITION</div>
      <div class="pm-poster-title">OVERCLOCKED</div>
      <div class="pm-poster-sub" data-pm="subtitle">THE LAST ALL-HANDS</div>
    `;

    const flash = document.createElement('div');
    flash.className = 'pm-flash';

    const toast = document.createElement('div');
    toast.className = 'pm-toast';

    const panel = document.createElement('div');
    panel.className = 'pm-panel';
    panel.innerHTML = `
      <div class="pm-header">
        <span class="pm-badge">PRISM POSTER STUDIO</span>
        <span class="pm-telemetry" data-pm="telemetry">FOV 48° · DIST 7.5m · TILT +0°</span>
      </div>
      <div class="pm-controls">
        <button type="button" class="pm-btn" data-act="prev-grade">◀ Grade</button>
        <span class="pm-grade-name" data-pm="grade">1/6 · SILICON GOTHIC</span>
        <button type="button" class="pm-btn" data-act="next-grade">Grade ▶</button>
        <button type="button" class="pm-btn" data-act="letterbox">2.39:1 Bars [L]</button>
        <button type="button" class="pm-btn" data-act="title">Poster Logo [T]</button>
        <button type="button" class="pm-btn" data-act="grid">Grid [G]</button>
        <button type="button" class="pm-btn" data-act="hide">Hide UI [H]</button>
        <button type="button" class="pm-btn" data-act="reset">Reset [0]</button>
        <button type="button" class="pm-btn pm-btn-primary" data-act="capture">Save 1080p PNG [Enter]</button>
        <button type="button" class="pm-btn pm-btn-exit" data-act="exit">Back [Esc / Backspace]</button>
      </div>
      <div class="pm-hints" data-pm="hints"></div>
    `;

    panel.addEventListener('click', (e) => {
      const btn = e.target?.closest?.('[data-act]');
      if (!btn) return;
      const act = btn.getAttribute('data-act');
      if (act === 'prev-grade') this.cycleGrade(-1);
      else if (act === 'next-grade') this.cycleGrade(1);
      else if (act === 'letterbox') { this.letterbox = !this.letterbox; this._applyVisualState(); }
      else if (act === 'title') { this.showPosterTitle = !this.showPosterTitle; this._applyVisualState(); }
      else if (act === 'grid') { this.showGrid = !this.showGrid; this._applyVisualState(); }
      else if (act === 'hide') {
        this.hudHidden = !this.hudHidden;
        this._root.classList.toggle('is-hud-hidden', this.hudHidden);
      }
      else if (act === 'reset') this.resetCamera();
      else if (act === 'capture') this.capturePoster({ download: true });
      else if (act === 'exit') this.exit();
    });

    root.append(vignette, grid, barTop, barBot, poster, flash, toast, panel);
    document.body.appendChild(root);

    this._root = root;
    this._panel = panel;
    this._vignetteEl = vignette;
    this._gridOverlay = grid;
    this._barsTop = barTop;
    this._barsBottom = barBot;
    this._posterOverlay = poster;
    this._posterSubEl = poster.querySelector('[data-pm="subtitle"]');
    this._flashEl = flash;
    this._toastEl = toast;
    this._gradeLabel = panel.querySelector('[data-pm="grade"]');
    this._telemetryLabel = panel.querySelector('[data-pm="telemetry"]');
    this._hintsEl = panel.querySelector('[data-pm="hints"]');
    this._renderHints();
  }

  _onKeyDown(e) {
    if (e.code === 'F9') {
      e.preventDefault();
      e.stopImmediatePropagation();
      this._setInputMode('kbm');
      this.toggle();
      return;
    }
    if (!this.active) return;

    this._setInputMode('kbm');
    // Consume all keys while Photo Mode is active so Escape/WASD/C/T/G never leak to menus or combat
    e.stopImmediatePropagation();
    if (e.code === 'Escape' || e.code === 'Backspace') {
      e.preventDefault();
      this.exit();
      return;
    }
    if (e.code === 'KeyH') {
      e.preventDefault();
      this.hudHidden = !this.hudHidden;
      this._root?.classList?.toggle('is-hud-hidden', this.hudHidden);
      return;
    }
    if (e.code === 'KeyL') {
      e.preventDefault();
      this.letterbox = !this.letterbox;
      this._applyVisualState();
      return;
    }
    if (e.code === 'KeyT') {
      e.preventDefault();
      this.showPosterTitle = !this.showPosterTitle;
      this._applyVisualState();
      return;
    }
    if (e.code === 'KeyG') {
      e.preventDefault();
      this.showGrid = !this.showGrid;
      this._applyVisualState();
      return;
    }
    if (e.code === 'BracketLeft') {
      e.preventDefault();
      this.cycleGrade(-1);
      return;
    }
    if (e.code === 'BracketRight') {
      e.preventDefault();
      this.cycleGrade(1);
      return;
    }
    if (e.code === 'Digit0') {
      e.preventDefault();
      this.resetCamera();
      return;
    }
    if (e.code === 'Enter') {
      e.preventDefault();
      this.capturePoster({ download: true });
      return;
    }
    this._keys.add(e.code);
  }

  _onKeyUp(e) {
    if (!this.active) return;
    e.stopImmediatePropagation();
    this._keys.delete(e.code);
  }

  _onMouseDown(e) {
    if (!this.active) return;
    this._setInputMode('kbm');
    if (e.target?.closest?.('.pm-panel')) return;
    this._dragging = true;
    this._lastMouseX = e.clientX;
    this._lastMouseY = e.clientY;
  }

  _onMouseMove(e) {
    if (!this.active || !this._dragging) return;
    const dx = e.clientX - this._lastMouseX;
    const dy = e.clientY - this._lastMouseY;
    this._lastMouseX = e.clientX;
    this._lastMouseY = e.clientY;
    this._yaw -= dx * 0.0055;
    this._pitch = clamp(this._pitch + dy * 0.0045, -0.45, 1.38);
    this._pushCameraPose(0);
    this._updateTelemetry();
  }

  _onMouseUp() {
    this._dragging = false;
  }

  _onWheel(e) {
    if (!this.active) return;
    e.preventDefault();
    this._dist = clamp(this._dist + e.deltaY * 0.008, 2.0, 26.0);
    this._pushCameraPose(0);
    this._updateTelemetry();
  }

  dispose() {
    this.destroy();
  }

  destroy() {
    this.exit();
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', this._boundKeyDown, true);
      window.removeEventListener('keyup', this._boundKeyUp, true);
      if (window.__PHOTO_MODE__ === this) {
        window.__PHOTO_MODE__ = null;
      }
    }
    if (this._root) {
      this._root.remove();
      this._root = null;
    }
  }
}

export function createPhotoMode(opts = {}) {
  return new PhotoModeController(opts);
}

export default PhotoModeController;
