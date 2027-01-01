/**
 * OVERCLOCKED: THE LAST ALL-HANDS
 * Cinematics Timeline Sequencer & Fault-Tolerant Director (src/cinematics/sequencer.js)
 * Owner: @82 (Lead: Cinematics & Directed Scenes) — unified with @83/@2 contributions.
 *
 * 100% Native ES Module (.js) — zero build step, zero Three.js top-level import, Node/headless-safe.
 *
 * Features:
 * - Supports BOTH segmented tracks (mainCamera/broadcastCamera/letterbox/timeScale/grade + cues[{at}])
 *   AND flat keyframe/cut tracks (cameraTrack/broadcastCameraTrack/letterboxTrack/timeScaleTrack/
 *   fadeTrack/flashTrack/gradeTrack/lightTrack + cues[{t, duration?, onUpdate?, onEnd?}])
 * - Centripetal Catmull-Rom splines with hard-cut isolation (`cut: true`)
 * - Dynamic anchor tracking (boss, employee, chair, midpoint, desk, elevator, oven, boardroom, skylight)
 * - Dual-camera choreography (main 3D camera + WorkLink broadcast jumbotron camera)
 * - Handheld micro-weave + squared trauma shake + hitstop
 * - 2.39:1 cinemascope letterbox mounted cleanly in #cinematic-letterbox (z-index: 30),
 *   de-duplicated against @80 overlays
 * - Hold-final-frame (`holdAtEnd`, `keepCameraOnExit`, `holdCameraOnEnd`, `keepLetterboxOnExit`)
 *   so Victory & Defeat keep their iconic poster framing behind Result UI
 * - Skip-once-seen synced with @17 progression + localStorage (`clean.overclocked_seen_cinematics_v1`),
 *   KB+M & Gamepad 1-button instant skip (ESC / START / click) + snappy hold skip (SPACE / A)
 * - Skip-safe critical cues + idempotent applyFinalState() + instant rematch handoff (<1.5s)
 */

export const SCENE_IDS = Object.freeze({
  OPENING: 'opening',
  OPENING_FAST: 'opening_fast',
  PHASE2: 'phase2',
  PHASE2_FULL: 'phase2_full',
  PHASE2_FAST: 'phase2_fast',
  PHASE2_SHORT: 'phase2_short',
  ENTRANCE: 'entrance',
  FINISHER: 'finisher',
  VICTORY: 'victory',
  DEFEAT: 'defeat',
});

const STORAGE_KEY = 'clean.overclocked_seen_cinematics_v1';

// Canonical Penthouse Landmarks (locked to notes/ARCHITECTURE.md & src/contracts/constants.js)
export const DEFAULT_LANDMARKS = Object.freeze({
  center: [0, 0, 0],
  desk: [0, 0, -19.0],
  exec_desk: [0, 0, -19.0],
  oven: [19.0, 0, 0],
  kitchen_oven: [19.0, 0, 0],
  elevator: [-17.5, 0, 0],
  boardroom: [0, 0, 19.0],
  skylight: [0, 14.0, 0],
  ceiling_gantry: [0, 14.0, 0],
  bossSpawn: [0, 0, -6.0],
  employeeSpawn: [-17.5, 0, 0],
  employeeDuelStart: [0, 0, 8.0],
});

// ============================================================================
// MATH, EASINGS & VECTOR HELPERS (ZERO THREE.JS HARD DEPENDENCY)
// ============================================================================

export function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / Math.max(1e-6, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

const EASE_MAP = {
  linear: (t) => t,
  inQuad: (t) => t * t,
  outQuad: (t) => 1 - (1 - t) * (1 - t),
  inOutQuad: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  inCubic: (t) => t * t * t,
  outCubic: (t) => 1 - Math.pow(1 - t, 3),
  inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  inQuart: (t) => t * t * t * t,
  outQuart: (t) => 1 - Math.pow(1 - t, 4),
  inOutQuart: (t) => (t < 0.5 ? 8 * Math.pow(t, 4) : 1 - Math.pow(-2 * t + 2, 4) / 2),
  outQuint: (t) => 1 - Math.pow(1 - t, 5),
  inOutQuint: (t) => (t < 0.5 ? 16 * Math.pow(t, 5) : 1 - Math.pow(-2 * t + 2, 5) / 2),
  inExpo: (t) => (t <= 0 ? 0 : Math.pow(2, 10 * t - 10)),
  outExpo: (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  inOutExpo: (t) =>
    t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2,
  outBack: (t) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
  smoothstep: (t) => t * t * (3 - 2 * t),
  smootherstep: (t) => t * t * t * (t * (t * 6 - 15) + 10),
  springOut: (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.exp(-6.5 * t) * Math.cos(10 * t)),
};

// Expose both short names (inOutCubic) and camel ease* names (easeInOutCubic)
export const EASE = Object.freeze({
  ...EASE_MAP,
  easeInQuad: EASE_MAP.inQuad,
  easeOutQuad: EASE_MAP.outQuad,
  easeInOutQuad: EASE_MAP.inOutQuad,
  easeInCubic: EASE_MAP.inCubic,
  easeOutCubic: EASE_MAP.outCubic,
  easeInOutCubic: EASE_MAP.inOutCubic,
  easeInQuart: EASE_MAP.inQuart,
  easeOutQuart: EASE_MAP.outQuart,
  easeInOutQuart: EASE_MAP.inOutQuart,
  easeOutQuint: EASE_MAP.outQuint,
  easeInOutQuint: EASE_MAP.inOutQuint,
  easeInExpo: EASE_MAP.inExpo,
  easeOutExpo: EASE_MAP.outExpo,
  easeInOutExpo: EASE_MAP.inOutExpo,
  easeOutBack: EASE_MAP.outBack,
});

export const EASINGS = EASE;

export function resolveEase(ease) {
  if (typeof ease === 'function') return ease;
  if (typeof ease === 'string' && EASE[ease]) return EASE[ease];
  return EASE.inOutCubic;
}

export function applyEase(u, easeName = 'inOutCubic') {
  return resolveEase(easeName)(clamp(u, 0, 1));
}

export function toVec3(v, fallback = [0, 0, 0]) {
  if (!v) return [fallback[0], fallback[1], fallback[2]];
  if (Array.isArray(v)) return [Number(v[0]) || 0, Number(v[1]) || 0, Number(v[2]) || 0];
  if (typeof v === 'object') return [Number(v.x) || 0, Number(v.y) || 0, Number(v.z) || 0];
  return [fallback[0], fallback[1], fallback[2]];
}

export function lerpVec3(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

export function addVec3(a, b) {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

export function subVec3(a, b) {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

export function scaleVec3(a, s) {
  return [a[0] * s, a[1] * s, a[2] * s];
}

export function lenVec3(a) {
  return Math.hypot(a[0], a[1], a[2]);
}

export function normalizeVec3(a, fallback = [0, 0, 1]) {
  const l = lenVec3(a);
  if (l < 1e-6) return [fallback[0], fallback[1], fallback[2]];
  return [a[0] / l, a[1] / l, a[2] / l];
}

export function crossVec3(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

export function catmullRom3(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  const out = [0, 0, 0];
  for (let i = 0; i < 3; i++) {
    out[i] =
      0.5 *
      (2 * p1[i] +
        (-p0[i] + p2[i]) * t +
        (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t2 +
        (-p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]) * t3);
  }
  return out;
}

export const catmullRomVec3 = catmullRom3;

function parseHexColor(hex) {
  if (typeof hex !== 'string') return [0, 0, 0];
  let clean = hex.trim().replace(/^#/, '');
  if (clean.length === 3) clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
  const n = parseInt(clean.slice(0, 6), 16);
  if (Number.isNaN(n)) return [0, 0, 0];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function lerpColorHex(c1, c2, t) {
  if (!c1) return c2 || '#000000';
  if (!c2) return c1;
  const a = parseHexColor(c1);
  const b = parseHexColor(c2);
  const r = Math.round(lerp(a[0], b[0], t));
  const g = Math.round(lerp(a[1], b[1], t));
  const bl = Math.round(lerp(a[2], b[2], t));
  return `#${((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1)}`;
}

// ============================================================================
// ANCHOR & TRACK EVALUATORS
// ============================================================================

/**
 * Resolves [x,y,z], {x,y,z}, dynamic fn(ctx, state, t), or { anchor, offset, local }
 * using canonical ARCHITECTURE.md basis:
 *   Forward = (sin(yaw), 0, cos(yaw))
 *   Right   = (cos(yaw), 0, -sin(yaw)) = (fz, 0, -fx)
 */
export function resolveVec3(val, ctx, state, fallback = [0, 0, 0], t = 0) {
  if (!val) return [fallback[0], fallback[1], fallback[2]];
  if (typeof val === 'function') {
    try {
      return toVec3(val(ctx, state, t), fallback);
    } catch {
      return [fallback[0], fallback[1], fallback[2]];
    }
  }
  if (Array.isArray(val) || (typeof val === 'object' && ('x' in val || 'y' in val || 'z' in val))) {
    return toVec3(val, fallback);
  }
  if (typeof val === 'object' && val.anchor) {
    let base = [0, 0, 0];
    let fwd = [0, 0, 1];
    switch (val.anchor) {
      case 'boss':
        base = ctx?.getBossPos ? ctx.getBossPos() : DEFAULT_LANDMARKS.bossSpawn;
        fwd = ctx?.getBossForward ? ctx.getBossForward() : [0, 0, 1];
        break;
      case 'chair':
        base = ctx?.getChairPos ? ctx.getChairPos() : (ctx?.getBossPos ? ctx.getBossPos() : DEFAULT_LANDMARKS.bossSpawn);
        fwd = ctx?.getBossForward ? ctx.getBossForward() : [0, 0, 1];
        break;
      case 'employee':
        base = ctx?.getEmployeePos ? ctx.getEmployeePos() : DEFAULT_LANDMARKS.employeeSpawn;
        fwd = ctx?.getEmployeeForward ? ctx.getEmployeeForward() : [1, 0, 0];
        break;
      case 'midpoint': {
        const bp = ctx?.getBossPos ? ctx.getBossPos() : DEFAULT_LANDMARKS.bossSpawn;
        const ep = ctx?.getEmployeePos ? ctx.getEmployeePos() : DEFAULT_LANDMARKS.employeeDuelStart;
        base = lerpVec3(bp, ep, 0.5);
        fwd = normalizeVec3(subVec3(ep, bp), [0, 0, 1]);
        break;
      }
      default:
        base = ctx?.getLandmark ? ctx.getLandmark(val.anchor) : (DEFAULT_LANDMARKS[val.anchor] || [0, 0, 0]);
        if (val.anchor === 'elevator') fwd = [1, 0, 0];
        else if (val.anchor === 'desk' || val.anchor === 'exec_desk') fwd = [0, 0, 1];
        else if (val.anchor === 'oven' || val.anchor === 'kitchen_oven') fwd = [-1, 0, 0];
        else if (val.anchor === 'boardroom') fwd = [0, 0, -1];
        break;
    }

    const offset = toVec3(val.offset, [0, 0, 0]);
    if (val.local) {
      const f = normalizeVec3([fwd[0], 0, fwd[2]], [0, 0, 1]);
      // Canonical ARCHITECTURE.md Right = (cos(yaw), 0, -sin(yaw)) = (fz, 0, -fx)
      const right = [f[2], 0, -f[0]];
      return [
        base[0] + right[0] * offset[0] + f[0] * offset[2],
        base[1] + offset[1],
        base[2] + right[2] * offset[0] + f[2] * offset[2],
      ];
    }
    return addVec3(base, offset);
  }
  return [fallback[0], fallback[1], fallback[2]];
}

export function resolvePoint(spec, ctx, t, state, fallback = [0, 1.8, 0]) {
  return resolveVec3(spec, ctx, state, fallback, t);
}

export function sampleScalarTrack(keys, time, prop = 'value', defaultValue = 0) {
  if (!Array.isArray(keys) || keys.length === 0) return defaultValue;
  const readVal = (k) => (k[prop] !== undefined ? k[prop] : (k.value !== undefined ? k.value : (k.amount !== undefined ? k.amount : (k.scale !== undefined ? k.scale : defaultValue))));
  if (time <= keys[0].t) return readVal(keys[0]);
  const last = keys[keys.length - 1];
  if (time >= last.t) return readVal(last);

  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (time >= a.t && time <= b.t) {
      if (b.cut) return readVal(a);
      const span = Math.max(1e-6, b.t - a.t);
      const u = clamp((time - a.t) / span, 0, 1);
      const easeFn = resolveEase(b.ease || a.ease || 'inOutCubic');
      return lerp(readVal(a), readVal(b), easeFn(u));
    }
  }
  return defaultValue;
}

export function evaluateScalarTrack(track, t, defaultValue = 0) {
  return sampleScalarTrack(track, t, 'value', defaultValue);
}

export function evaluateObjectTrack(track, t, defaults = {}) {
  if (!Array.isArray(track) || track.length === 0) return { ...defaults };
  const out = { ...defaults };
  if (t <= track[0].t) return Object.assign(out, track[0]);
  let idx = track.length - 1;
  for (let i = 0; i < track.length - 1; i++) {
    if (t >= track[i].t && t <= track[i + 1].t) {
      idx = i;
      break;
    }
  }
  const a = track[idx];
  const b = track[Math.min(idx + 1, track.length - 1)];
  if (a === b || b.cut) return Object.assign(out, a);
  const dt = b.t - a.t;
  const u = dt > 1e-6 ? applyEase((t - a.t) / dt, b.ease || a.ease || 'inOutCubic') : 1;
  const keys = new Set([...Object.keys(defaults), ...Object.keys(a), ...Object.keys(b)]);
  for (const key of keys) {
    if (key === 't' || key === 'ease' || key === 'cut') continue;
    const va = a[key] !== undefined ? a[key] : defaults[key];
    const vb = b[key] !== undefined ? b[key] : va;
    if (typeof va === 'number' && typeof vb === 'number') {
      out[key] = lerp(va, vb, u);
    } else if (typeof va === 'string' && va.startsWith('#') && typeof vb === 'string' && vb.startsWith('#')) {
      out[key] = lerpColorHex(va, vb, u);
    } else {
      out[key] = u < 0.5 ? va : vb;
    }
  }
  return out;
}

export function evaluateFlashTrack(track, t) {
  if (!Array.isArray(track) || track.length === 0) return { opacity: 0, color: '#4CFF1A' };
  let bestOpacity = 0;
  let bestColor = '#4CFF1A';
  for (const fl of track) {
    const age = t - (fl.t ?? fl.at ?? 0);
    if (age < 0) continue;
    const decay = fl.decay ?? 0.35;
    if (age > decay * 3.5) continue;
    const val = (fl.intensity ?? 0.85) * Math.exp((-age / Math.max(0.03, decay)) * 3.0);
    if (val > bestOpacity) {
      bestOpacity = Math.min(1, val);
      bestColor = fl.color || '#4CFF1A';
    }
  }
  return { opacity: bestOpacity, color: bestColor };
}

function applyCameraMotionDecorations(pose, time, handheld = 0, shake = 0) {
  if (!pose) return null;
  if (handheld <= 1e-4 && shake <= 1e-4) return pose;

  const pos = pose.pos.slice();
  const target = pose.target.slice();
  let roll = pose.roll ?? 0;

  const fwd = normalizeVec3(subVec3(target, pos), [0, 0, -1]);
  const right = normalizeVec3(crossVec3(fwd, [0, 1, 0]), [1, 0, 0]);
  const up = crossVec3(right, fwd);

  let dx = 0;
  let dy = 0;
  let dr = 0;

  if (handheld > 1e-4) {
    // Support both raw meter amplitudes (e.g. 0.012) and normalized 0..1 handheld weights
    const amp = handheld > 0.08 ? handheld * 0.045 : handheld;
    dx += (Math.sin(time * 1.37) * 0.65 + Math.sin(time * 3.11 + 1.1) * 0.35) * amp;
    dy += (Math.cos(time * 1.13 + 0.5) * 0.7 + Math.sin(time * 2.9) * 0.3) * amp * 0.8;
    dr += Math.sin(time * 0.89 + 1.8) * amp * 0.18;
  }

  if (shake > 1e-4) {
    dx += (Math.sin(time * 47.3) * 0.55 + Math.cos(time * 71.1) * 0.45) * 0.24 * shake;
    dy += (Math.cos(time * 53.7) * 0.55 + Math.sin(time * 83.9) * 0.45) * 0.20 * shake;
    dr += Math.sin(time * 39.2) * 0.04 * shake;
  }

  pos[0] += right[0] * dx + up[0] * dy;
  pos[1] += right[1] * dx + up[1] * dy;
  pos[2] += right[2] * dx + up[2] * dy;
  target[0] += right[0] * dx * 0.35 + up[0] * dy * 0.35;
  target[1] += right[1] * dx * 0.35 + up[1] * dy * 0.35;
  target[2] += right[2] * dx * 0.35 + up[2] * dy * 0.35;
  roll += dr;

  return { ...pose, pos, target, roll, shake };
}

/**
 * Evaluates a flat keyframe camera track (`cameraTrack` / `broadcastCameraTrack`)
 * honoring hard cuts (`cut: true`) so Catmull-Rom never bleeds across cuts.
 */
export function evaluateCameraTrack(track, time, ctx, state, extraTrauma = 0) {
  if (!Array.isArray(track) || track.length === 0) return null;

  let idx = 0;
  for (let i = 0; i < track.length; i++) {
    if (track[i].t <= time) idx = i;
    else break;
  }

  const k1 = track[idx];
  const k2 = track[Math.min(idx + 1, track.length - 1)];
  const isHardCutNext = k2 !== k1 && Boolean(k2.cut);
  const dtSeg = k2.t - k1.t;
  const rawU = dtSeg > 1e-6 && !isHardCutNext ? clamp((time - k1.t) / dtSeg, 0, 1) : 0;
  const u = applyEase(rawU, k2.ease || k1.ease || 'inOutCubic');

  let pos;
  let target;
  if (k1 === k2 || isHardCutNext || dtSeg <= 1e-6) {
    pos = resolveVec3(k1.pos, ctx, state, [0, 3, 10], time);
    target = resolveVec3(k1.target, ctx, state, [0, 1.5, 0], time);
  } else {
    const mode = k2.mode || k1.mode || 'spline';
    const p1 = resolveVec3(k1.pos, ctx, state, [0, 3, 10], time);
    const p2 = resolveVec3(k2.pos, ctx, state, [0, 3, 10], time);
    const t1 = resolveVec3(k1.target, ctx, state, [0, 1.5, 0], time);
    const t2 = resolveVec3(k2.target, ctx, state, [0, 1.5, 0], time);

    if (mode === 'linear') {
      pos = lerpVec3(p1, p2, u);
      target = lerpVec3(t1, t2, u);
    } else {
      const prevIdx = idx > 0 && !k1.cut ? idx - 1 : idx;
      const next2Idx = idx + 2 < track.length && !track[idx + 2].cut ? idx + 2 : idx + 1;
      const p0 = resolveVec3(track[prevIdx].pos, ctx, state, p1, time);
      const p3 = resolveVec3(track[next2Idx].pos, ctx, state, p2, time);
      const t0 = resolveVec3(track[prevIdx].target, ctx, state, t1, time);
      const t3 = resolveVec3(track[next2Idx].target, ctx, state, t2, time);
      pos = catmullRom3(p0, p1, p2, p3, u);
      target = catmullRom3(t0, t1, t2, t3, u);
    }
  }

  const fov1 = k1.fov ?? 50;
  const fov2 = isHardCutNext ? fov1 : (k2.fov ?? fov1);
  const roll1 = k1.roll ?? ((k1.rollDeg ?? 0) * Math.PI) / 180;
  const roll2 = isHardCutNext ? roll1 : (k2.roll ?? ((k2.rollDeg ?? 0) * Math.PI) / 180);
  const handheld = lerp(k1.handheld ?? 0, isHardCutNext ? (k1.handheld ?? 0) : (k2.handheld ?? k1.handheld ?? 0), u);
  const keyShake = lerp(k1.shake ?? 0, isHardCutNext ? (k1.shake ?? 0) : (k2.shake ?? k1.shake ?? 0), u);
  const totalShake = Math.min(1.5, keyShake + extraTrauma * extraTrauma);

  return applyCameraMotionDecorations(
    {
      pos,
      target,
      fov: lerp(fov1, fov2, u),
      roll: lerp(roll1, roll2, u),
      shake: totalShake,
      cut: Boolean(k1.cut && Math.abs(time - k1.t) < 0.05),
      dof: k1.dof || null,
    },
    time,
    handheld,
    totalShake
  );
}

/**
 * Evaluates a segmented shot camera track (`mainCamera` / `broadcastCamera`)
 * OR automatically delegates to `evaluateCameraTrack` if given flat keyframes!
 */
export function sampleCameraTrack(segments, time, ctx, state, extraTrauma = 0) {
  if (!Array.isArray(segments) || segments.length === 0) return null;

  // Auto-detect flat keyframe track (entries have `t` + `pos` instead of `start`/`end`/`keyframes`)
  if (segments[0] && segments[0].keyframes === undefined && typeof segments[0].eval !== 'function' && segments[0].pos !== undefined) {
    return evaluateCameraTrack(segments, time, ctx, state, extraTrauma);
  }

  let seg = segments[segments.length - 1];
  for (let i = 0; i < segments.length; i++) {
    const s = segments[i];
    if (time >= s.start && time <= s.end) {
      seg = s;
      break;
    }
    if (time < s.start) {
      seg = i === 0 ? s : segments[i - 1];
      break;
    }
  }

  const span = Math.max(1e-6, (seg.end ?? 1) - (seg.start ?? 0));
  const localT = clamp(time - (seg.start ?? 0), 0, span);
  const rawU = clamp(localT / span, 0, 1);
  const u = resolveEase(seg.ease || 'linear')(rawU);

  let pose = null;
  if (typeof seg.eval === 'function') {
    pose = seg.eval(ctx, state, localT, u, time);
    if (pose) {
      pose = {
        pos: resolveVec3(pose.pos, ctx, state, [0, 3, 10], time),
        target: resolveVec3(pose.target, ctx, state, [0, 1.5, 0], time),
        fov: pose.fov ?? 50,
        roll: pose.roll ?? ((pose.rollDeg ?? 0) * Math.PI) / 180,
        shake: pose.shake ?? 0,
      };
    }
  } else if (Array.isArray(seg.keyframes) && seg.keyframes.length > 0) {
    const kfs = seg.keyframes;
    const ptsPos = kfs.map((k) => resolveVec3(k.pos, ctx, state, [0, 3, 10], time));
    const ptsTgt = kfs.map((k) => resolveVec3(k.target, ctx, state, [0, 1.5, 0], time));

    if (kfs.length === 1 || time <= kfs[0].t) {
      pose = {
        pos: ptsPos[0].slice(),
        target: ptsTgt[0].slice(),
        fov: kfs[0].fov ?? 50,
        roll: kfs[0].roll ?? ((kfs[0].rollDeg ?? 0) * Math.PI) / 180,
        shake: kfs[0].shake ?? 0,
      };
    } else if (time >= kfs[kfs.length - 1].t) {
      const last = kfs[kfs.length - 1];
      pose = {
        pos: ptsPos[kfs.length - 1].slice(),
        target: ptsTgt[kfs.length - 1].slice(),
        fov: last.fov ?? 50,
        roll: last.roll ?? ((last.rollDeg ?? 0) * Math.PI) / 180,
        shake: last.shake ?? 0,
      };
    } else {
      let idx = 0;
      for (let i = 0; i < kfs.length - 1; i++) {
        if (time >= kfs[i].t && time <= kfs[i + 1].t) {
          idx = i;
          break;
        }
      }
      const k1 = kfs[idx];
      const k2 = kfs[idx + 1];
      const kSpan = Math.max(1e-6, k2.t - k1.t);
      const kuRaw = clamp((time - k1.t) / kSpan, 0, 1);
      const ku = resolveEase(k2.ease || seg.ease || (kfs.length === 2 ? 'inOutCubic' : 'linear'))(kuRaw);

      const useCatmull = (seg.spline || 'catmull') === 'catmull' && kfs.length >= 3;
      const i0 = Math.max(0, idx - 1);
      const i3 = Math.min(kfs.length - 1, idx + 2);

      const pos = useCatmull
        ? catmullRom3(ptsPos[i0], ptsPos[idx], ptsPos[idx + 1], ptsPos[i3], ku)
        : lerpVec3(ptsPos[idx], ptsPos[idx + 1], ku);

      const target = useCatmull
        ? catmullRom3(ptsTgt[i0], ptsTgt[idx], ptsTgt[idx + 1], ptsTgt[i3], ku)
        : lerpVec3(ptsTgt[idx], ptsTgt[idx + 1], ku);

      const r1 = k1.roll ?? ((k1.rollDeg ?? 0) * Math.PI) / 180;
      const r2 = k2.roll ?? ((k2.rollDeg ?? 0) * Math.PI) / 180;

      pose = {
        pos,
        target,
        fov: lerp(k1.fov ?? 50, k2.fov ?? 50, ku),
        roll: lerp(r1, r2, ku),
        shake: lerp(k1.shake ?? 0, k2.shake ?? 0, ku),
      };
    }
  }

  if (!pose) return null;
  const totalShake = Math.min(1.5, (pose.shake || 0) + extraTrauma * extraTrauma);
  return applyCameraMotionDecorations(pose, time, seg.handheld ?? 0, totalShake);
}

// ============================================================================
// SKIP-ONCE-SEEN PERSISTENCE (SYNCED WITH @17 PROGRESSION + LOCALSTORAGE)
// ============================================================================

class SeenCinematicsStore {
  constructor() {
    this._mem = new Set();
    this._load();
  }

  _load() {
    try {
      if (typeof localStorage === 'undefined') return;
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) {
        for (const id of arr) this._mem.add(String(id));
      }
    } catch {
      // ignore
    }
  }

  _save() {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(this._mem)));
    } catch {
      // ignore
    }
  }

  has(key, progression = null) {
    if (!key) return false;
    if (this._mem.has(key)) return true;
    try {
      if (progression?.hasSeenCinematic?.(key)) return true;
      if (progression?.seenCinematics?.[key]) return true;
      if (Array.isArray(progression?.seenCinematics) && progression.seenCinematics.includes(key)) return true;
    } catch {
      // ignore
    }
    return false;
  }

  mark(key, progression = null) {
    if (!key) return;
    this._mem.add(key);
    // Keep phase2 & phase2_full synchronized between @17 progression and @84 scene
    if (key === 'phase2' || key === 'phase2_full') {
      this._mem.add('phase2');
      this._mem.add('phase2_full');
    }
    this._save();
    try {
      progression?.markCinematicSeen?.(key);
      if (key === 'phase2') progression?.markCinematicSeen?.('phase2_full');
    } catch {
      // ignore
    }
  }

  list() {
    return Array.from(this._mem);
  }

  reset() {
    this._mem.clear();
    this._save();
  }
}

// ============================================================================
// NON-DESTRUCTIVE ENRICHED CONTEXT BUILDER (RAW SUBSYSTEMS + SAFE HELPERS)
// ============================================================================

const MUSIC_STATE_ALIASES = Object.freeze({
  victory_elegy: 'victory',
  p1_boss: 'p1_base',
  call_tension: 'opening',
  opening_layoff: 'opening',
  defeat_sting: 'defeat',
  phase2_full: 'p2_transform',
  phase2_short: 'p2_short',
  phase2_fast: 'p2_short',
  silence: 'silent',
});

const SFX_ALIASES = Object.freeze({
  p2_powerdown: 'env_breaker_off',
  elevator_ding: 'env_elevator_ding',
  chair_shatter_overclock: 'p2_chair_shatter',
  finisher_gong: 'ui_phase_banner',
});

function createBidirectionalProxy(raw, fallbacks) {
  const target = raw && typeof raw === 'object' ? raw : {};
  return new Proxy(target, {
    get(obj, prop, receiver) {
      if (prop in obj && obj[prop] !== undefined) {
        const val = Reflect.get(obj, prop, receiver);
        return typeof val === 'function' ? val.bind(obj) : val;
      }
      if (prop in fallbacks) {
        return fallbacks[prop];
      }
      return undefined;
    },
    set(obj, prop, value) {
      try {
        obj[prop] = value;
        return true;
      } catch {
        return false;
      }
    },
  });
}

export function createCinematicContext(rawCtx = {}, sequencer = null, payload = {}, sceneState = null) {
  const safeCall = (obj, method, ...args) => {
    try {
      if (obj && typeof obj[method] === 'function') return obj[method](...args);
    } catch (err) {
      if (typeof console !== 'undefined') console.warn(`[cinematics] ${method} failed:`, err);
    }
    return undefined;
  };

  const emitBus = (eventName, eventPayload = {}) => {
    const bus = rawCtx.bus || rawCtx.events;
    safeCall(bus, 'emit', eventName, eventPayload);
  };

  const worklinkProxy = createBidirectionalProxy(rawCtx.worklink, {
    setLayout(mode) {
      const m = String(mode || 'combat').toLowerCase();
      if (m === 'victory-alone' || m === 'victory') {
        safeCall(rawCtx.worklink, 'setSoloVictory');
        safeCall(rawCtx.worklink, 'setMode', 'victory');
      } else if (m === 'call-focus' || m === 'opening') {
        safeCall(rawCtx.worklink, 'setMode', 'opening');
      } else if (m === 'takeover' || m === 'defeat') {
        safeCall(rawCtx.worklink, 'setMode', 'takeover');
      } else {
        safeCall(rawCtx.worklink, 'setMode', m);
      }
      emitBus('worklink:layout', { mode: m });
    },
    setTileState(empId, tileState, meta = {}) {
      const s = String(tileState || '').toLowerCase();
      let handled = false;
      if (rawCtx.worklink) {
        if ((s === 'dark' || s === 'defeated' || s === 'left') && typeof rawCtx.worklink.markEmployeeDefeated === 'function') {
          safeCall(rawCtx.worklink, 'markEmployeeDefeated', empId);
          handled = true;
        } else if ((s === 'fighting' || s === 'active-fighter') && typeof rawCtx.worklink.setActiveFighter === 'function') {
          safeCall(rawCtx.worklink, 'setActiveFighter', empId);
          handled = true;
        } else if ((s === 'ceo-chair' || s === 'takeover') && typeof rawCtx.worklink.setTakeover === 'function') {
          safeCall(rawCtx.worklink, 'setTakeover', empId, meta.name || empId, meta.role || 'Acting CEO', meta.line || '');
          handled = true;
        } else if ((s === 'shocked' || s === 'panicking') && typeof rawCtx.worklink.triggerPhase2Panic === 'function') {
          safeCall(rawCtx.worklink, 'triggerPhase2Panic', true);
          handled = true;
        }
      }
      if (!handled && rawCtx.worklink?.tiles && typeof rawCtx.worklink.tiles.setTileState === 'function') {
        safeCall(rawCtx.worklink.tiles, 'setTileState', empId, tileState, meta);
        handled = true;
      }
      if (!handled) {
        emitBus('worklink:tile', { employeeId: empId, empId, status: tileState, meta });
      }
    },
    setAllTilesState(tileState, exceptIds = []) {
      const s = String(tileState || '').toLowerCase();
      let handled = false;
      if (rawCtx.worklink) {
        if ((s === 'dark' || s === 'defeated') && typeof rawCtx.worklink.setSoloVictory === 'function') {
          safeCall(rawCtx.worklink, 'setSoloVictory');
          handled = true;
        } else if ((s === 'shocked' || s === 'panicking') && typeof rawCtx.worklink.triggerPhase2Panic === 'function') {
          safeCall(rawCtx.worklink, 'triggerPhase2Panic', true);
          handled = true;
        }
      }
      if (!handled && rawCtx.worklink?.tiles && typeof rawCtx.worklink.tiles.setAllTilesState === 'function') {
        safeCall(rawCtx.worklink.tiles, 'setAllTilesState', tileState, exceptIds);
        handled = true;
      }
      if (!handled) {
        emitBus('worklink:tiles-all', { state: tileState, exceptIds });
      }
    },
    postChat(sender, text, tag = 'chat') {
      // Exclusive single-dispatch prevents duplicate 2x/3x chat messages in WorkLink!
      if (rawCtx.worklink && typeof rawCtx.worklink.pushChatMessage === 'function') {
        safeCall(rawCtx.worklink, 'pushChatMessage', {
          senderName: sender,
          speakerName: sender,
          text,
          tag,
          kind: tag,
        });
      } else if (rawCtx.worklink?.chat && typeof rawCtx.worklink.chat.push === 'function') {
        safeCall(rawCtx.worklink.chat, 'push', { senderName: sender, text, tag });
      } else {
        emitBus('worklink:chat', { speakerName: sender, sender, text, tag });
      }
    },
    setStatusBanner(text, variant = 'default') {
      let handled = false;
      if (rawCtx.worklink && typeof rawCtx.worklink.setTranscriptionBanner === 'function') {
        safeCall(rawCtx.worklink, 'setTranscriptionBanner', Boolean(text), text);
        handled = true;
      }
      if (variant === 'alone' || (typeof text === 'string' && text.toLowerCase().includes('only one here'))) {
        if (rawCtx.worklink && typeof rawCtx.worklink.setSoloVictory === 'function') {
          safeCall(rawCtx.worklink, 'setSoloVictory', { bannerText: text });
          handled = true;
        }
      }
      if (!handled) {
        emitBus('worklink:status', { text, variant });
      }
    },
    setMode: () => {},
    triggerOpeningWave: () => {},
    triggerPhase2Panic: () => {},
    markEmployeeDefeated: () => {},
    setTakeover: () => {},
    setSoloVictory: () => {},
    setPresenter: () => {},
    setParticipantCount: () => {},
    setTranscriptionBanner: () => {},
    spawnReaction: () => {},
  });

  const arenaProxy = createBidirectionalProxy(rawCtx.arena, {
    setPhase2Transform(amount) {
      const a = clamp(Number(amount) || 0, 0, 1);
      safeCall(rawCtx.arena, 'setPhaseProgress', a, true);
      if (a >= 0.99) safeCall(rawCtx.arena, 'setPhase', 2, false);
      else if (a <= 0.01) safeCall(rawCtx.arena, 'setPhase', 1, false);
      emitBus('arena:phase2-transform', { amount: a });
    },
    setSkylightOpen(amount) {
      safeCall(rawCtx.arena, 'setSkylightOpen', amount);
      emitBus('arena:skylight', { amount });
    },
    setElevatorDoor(openAmount) {
      const a = clamp(Number(openAmount) || 0, 0, 1);
      const elevZone = safeCall(rawCtx.arena, 'getZone', 'elevator') ?? safeCall(rawCtx.arena, 'getZone', 'zone_03_elevator');
      if (elevZone && typeof elevZone.setDoorOpen === 'function') {
        safeCall(elevZone, 'setDoorOpen', a);
      } else if (a >= 0.5) {
        safeCall(rawCtx.arena, 'openElevator');
      } else {
        safeCall(rawCtx.arena, 'closeElevator');
      }
      emitBus('arena:elevator-door', { openAmount: a });
    },
    setOfficeDim(amount) {
      const a = clamp(Number(amount) || 0, 0, 1);
      const destZone = safeCall(rawCtx.arena, 'getZone', 'destruction') ?? safeCall(rawCtx.arena, 'getZone', 'zone_07_destruction');
      safeCall(destZone, 'setOfficeDim', a);
      safeCall(rawCtx.arena, 'setDefeatedCount', Math.round(a * 10), 10);
      emitBus('arena:office-dim', { amount: a });
    },
    setDestructionLevel(level) {
      const destZone = safeCall(rawCtx.arena, 'getZone', 'destruction') ?? safeCall(rawCtx.arena, 'getZone', 'zone_07_destruction');
      safeCall(destZone, 'setDestructionLevel', level);
    },
    triggerPropBurst(zoneName, intensity = 1.0) {
      safeCall(rawCtx.arena, 'triggerImpact', { zone: zoneName, intensity });
    },
    setLightingOverride(lightState) {
      safeCall(rawCtx.materials, 'setLightingOverride', lightState);
      safeCall(rawCtx.renderer, 'setLightingOverride', lightState);
    },
    clearLightingOverride() {
      safeCall(rawCtx.materials, 'clearLightingOverride');
      safeCall(rawCtx.renderer, 'clearLightingOverride');
    },
    getLandmark(name) {
      const anchors = safeCall(rawCtx.arena, 'getAnchors') ?? rawCtx.arena?.anchors;
      if (anchors && anchors[name]) return toVec3(anchors[name]);
      return [...(DEFAULT_LANDMARKS[name] || [0, 0, 0])];
    },
    setPhase: () => {},
  });

  const bossProxy = createBidirectionalProxy(rawCtx.boss, {
    setForm(form) {
      const p = form === 'p2' || form === 2 ? 2 : 1;
      safeCall(rawCtx.boss, 'setPhase', p);
      emitBus('boss:form', { form: p === 2 ? 'p2' : 'p1', phase: p });
    },
    setPhase(phase) {
      const p = phase >= 2 ? 2 : 1;
      safeCall(rawCtx.boss, 'setForm', p === 2 ? 'p2' : 'p1');
      emitBus('boss:form', { form: p === 2 ? 'p2' : 'p1', phase: p });
    },
    setPose(a, b, c, d) {
      if (typeof a === 'number') {
        const x = a;
        const y = Number(b) || 0;
        const z = Number(c) || 0;
        const yaw = Number(d) || 0;
        safeCall(rawCtx.boss, 'setTransform', { x, y, z, yaw });
        if (rawCtx.boss?.sim) {
          rawCtx.boss.sim.x = x;
          rawCtx.boss.sim.y = y;
          rawCtx.boss.sim.z = z;
          rawCtx.boss.sim.yaw = yaw;
        }
        if (rawCtx.boss?.root?.position) {
          rawCtx.boss.root.position.set(x, y, z);
          rawCtx.boss.root.rotation.y = yaw;
        }
      } else {
        safeCall(rawCtx.boss, 'setAnimState', a, b || {});
        emitBus('boss:pose', { pose: a, data: b || {} });
      }
    },
    setPosition(pos, yaw) {
      const p = toVec3(pos);
      if (rawCtx.boss?.sim) {
        rawCtx.boss.sim.x = p[0];
        rawCtx.boss.sim.y = p[1];
        rawCtx.boss.sim.z = p[2];
        if (typeof yaw === 'number') rawCtx.boss.sim.yaw = yaw;
      }
      if (rawCtx.boss?.root?.position) {
        rawCtx.boss.root.position.set(p[0], p[1], p[2]);
        if (typeof yaw === 'number') rawCtx.boss.root.rotation.y = yaw;
      }
    },
    setChairVisible(visible) {
      if (rawCtx.boss?.chair && typeof rawCtx.boss.chair === 'object' && 'visible' in rawCtx.boss.chair) {
        rawCtx.boss.chair.visible = Boolean(visible);
      } else if (rawCtx.boss?.chair?.group) {
        rawCtx.boss.chair.group.visible = Boolean(visible);
      }
    },
    shatterChair() {
      safeCall(rawCtx.boss?.chair, 'shatter');
      if (rawCtx.boss?.chair?.group) rawCtx.boss.chair.group.visible = false;
      emitBus('boss:chair-shatter', {});
    },
    setWingUnfurl(amount) {
      safeCall(rawCtx.boss?.modelP2, 'setWingUnfurl', amount);
    },
    setJacketVisible(visible) {
      safeCall(rawCtx.boss?.modelP1, 'setJacketVisible', visible);
    },
  });

  const employeeProxy = createBidirectionalProxy(rawCtx.employee, {
    setPose(a, b, c, d) {
      if (typeof a === 'number') {
        const x = a;
        const y = Number(b) || 0;
        const z = Number(c) || 0;
        const yaw = Number(d) || 0;
        if (rawCtx.employee?.sim) {
          rawCtx.employee.sim.x = x;
          rawCtx.employee.sim.y = y;
          rawCtx.employee.sim.z = z;
          rawCtx.employee.sim.yaw = yaw;
        }
        const grp = rawCtx.employee?.rig?.group || rawCtx.employee?.group;
        if (grp?.position) {
          grp.position.set(x, y, z);
          grp.rotation.y = yaw;
        }
      } else {
        safeCall(rawCtx.employee, 'setAnimState', a, b || {});
        emitBus('employee:pose', { pose: a, data: b || {} });
      }
    },
    setPosition(pos, yaw) {
      const p = toVec3(pos);
      if (rawCtx.employee?.sim) {
        rawCtx.employee.sim.x = p[0];
        rawCtx.employee.sim.y = p[1];
        rawCtx.employee.sim.z = p[2];
        if (typeof yaw === 'number') rawCtx.employee.sim.yaw = yaw;
      }
      const grp = rawCtx.employee?.rig?.group || rawCtx.employee?.group;
      if (grp?.position) {
        grp.position.set(p[0], p[1], p[2]);
        if (typeof yaw === 'number') grp.rotation.y = yaw;
      }
    },
    setVisible(visible) {
      const grp = rawCtx.employee?.rig?.group || rawCtx.employee?.group;
      if (grp) grp.visible = Boolean(visible);
    },
  });

  const audioProxy = createBidirectionalProxy(rawCtx.audio, {
    playSFX(id, opts) {
      const canonical = SFX_ALIASES[id] || id;
      return safeCall(rawCtx.audio, 'playSfx', canonical, opts);
    },
    playSfx(id, opts) {
      const canonical = SFX_ALIASES[id] || id;
      return safeCall(rawCtx.audio, 'playSFX', canonical, opts);
    },
    playVoice(lineId, opts) {
      return safeCall(rawCtx.audio, 'playBossVoice', lineId, opts);
    },
    stopCinematicVoices() {
      return safeCall(rawCtx.audio, 'stopVoice', 'cinematic');
    },
    setMusicState(state, fadeOrOpts) {
      const canonical = MUSIC_STATE_ALIASES[state] || state;
      const opts = typeof fadeOrOpts === 'number' ? { fadeSec: fadeOrOpts } : (fadeOrOpts || {});
      return safeCall(rawCtx.audio, 'setMusicState', canonical, opts);
    },
    playStinger: () => {},
  });

  const overlaysProxy = createBidirectionalProxy(rawCtx.overlays, {
    clearSubtitle() {
      return safeCall(rawCtx.overlays, 'clearSubtitles');
    },
    clearBanner() {
      return safeCall(rawCtx.overlays, 'hideBanner');
    },
    showVictory(stats, cbs) {
      return (
        safeCall(rawCtx.overlays, 'showVictoryOverlay', stats, cbs) ??
        safeCall(rawCtx.overlays, 'showResult', 'victory', stats, cbs)
      );
    },
    showDefeat(emp, stats, cbs) {
      return (
        safeCall(rawCtx.overlays, 'showDefeatOverlay', { employee: emp, ...(stats || {}) }, cbs) ??
        safeCall(rawCtx.overlays, 'showResult', 'defeat', { employee: emp, ...(stats || {}) }, cbs)
      );
    },
  });

  const vfxProxy = createBidirectionalProxy(rawCtx.vfx, {
    emit(name, pos, params = {}) {
      safeCall(rawCtx.vfx, 'burst', name, pos, params);
      emitBus('fx:vfx:burst', { kind: name, pos, meta: params });
    },
    setPostGrade(grade) {
      safeCall(rawCtx.renderer, 'setPostGrade', grade);
    },
    clearPostGrade() {
      safeCall(rawCtx.renderer, 'clearPostGrade');
    },
    clearTemporary: () => {},
  });

  // Preserve EVERY raw subsystem reference, wrapped with non-destructive bidirectional adapters!
  const ctx = {
    ...rawCtx,
    deps: rawCtx,
    worklink: worklinkProxy,
    arena: arenaProxy,
    boss: bossProxy,
    employee: employeeProxy,
    audio: audioProxy,
    overlays: overlaysProxy,
    vfx: vfxProxy,
    payload: payload || rawCtx.payload || {},
    sequencer,

    getBossPos() {
      const p =
        safeCall(rawCtx.boss, 'getPosition') ??
        rawCtx.boss?.position ??
        rawCtx.boss?.sim?.pos ??
        (typeof rawCtx.boss?.sim?.x === 'number' ? [rawCtx.boss.sim.x, rawCtx.boss.sim.y || 0, rawCtx.boss.sim.z] : null) ??
        rawCtx.sim?.boss?.pos ??
        (typeof rawCtx.sim?.boss?.x === 'number' ? [rawCtx.sim.boss.x, rawCtx.sim.boss.y || 0, rawCtx.sim.boss.z] : null) ??
        rawCtx.sim?.state?.boss?.pos;
      return toVec3(p, DEFAULT_LANDMARKS.bossSpawn);
    },
    getBossForward() {
      const f = safeCall(rawCtx.boss, 'getForward') ?? rawCtx.boss?.forward;
      if (f) return normalizeVec3(toVec3(f, [0, 0, 1]), [0, 0, 1]);
      const yaw = rawCtx.boss?.yaw ?? rawCtx.boss?.sim?.yaw ?? rawCtx.sim?.boss?.yaw ?? rawCtx.sim?.state?.boss?.yaw;
      if (typeof yaw === 'number') return [Math.sin(yaw), 0, Math.cos(yaw)];
      return [0, 0, 1];
    },
    getChairPos() {
      const p = safeCall(rawCtx.boss, 'getChairPosition') ?? rawCtx.boss?.chair?.position;
      return p ? toVec3(p, this.getBossPos()) : this.getBossPos();
    },
    getEmployeePos() {
      const eState = rawCtx.employee?.state || rawCtx.employee?.sim || rawCtx.sim?.employee || rawCtx.sim?.state?.employee;
      const p =
        safeCall(rawCtx.employee, 'getPosition') ??
        rawCtx.employee?.position ??
        eState?.pos ??
        (typeof eState?.x === 'number' ? [eState.x, eState.y || 0, eState.z] : null);
      return toVec3(p, DEFAULT_LANDMARKS.employeeSpawn);
    },
    getEmployeeForward() {
      const f = safeCall(rawCtx.employee, 'getForward') ?? rawCtx.employee?.forward;
      if (f) return normalizeVec3(toVec3(f, [1, 0, 0]), [1, 0, 0]);
      const eState = rawCtx.employee?.state || rawCtx.employee?.sim || rawCtx.sim?.employee;
      const yaw = rawCtx.employee?.yaw ?? eState?.yaw;
      if (typeof yaw === 'number') return [Math.sin(yaw), 0, Math.cos(yaw)];
      return [1, 0, 0];
    },
    getLandmark(name) {
      return arenaProxy.getLandmark(name);
    },
    getActiveEmployee() {
      return (
        safeCall(rawCtx.employee, 'getActiveEmployee') ??
        rawCtx.employee ??
        rawCtx.sim?.activeEmployee ??
        rawCtx.sim?.state?.employee ??
        null
      );
    },
    getRunCount() {
      return (
        safeCall(rawCtx.progression, 'getRunCount') ??
        rawCtx.progression?.runCount ??
        rawCtx.progression?.getSave?.()?.runCount ??
        1
      );
    },
    isPracticeMode() {
      return Boolean(safeCall(rawCtx.progression, 'isPracticeMode') ?? rawCtx.progression?.practiceMode);
    },

    // Camera juice & hitstop helpers
    addTrauma(amount = 0.5) {
      const scale = rawCtx.progression?.getSettings?.()?.shakeScale ?? 1.0;
      if (sequencer) sequencer.addTrauma(amount * scale);
    },
    hitstop(seconds = 0.08) {
      if (sequencer) sequencer.triggerHitstop(seconds);
    },

    // Track disposable temporary 3D objects automatically cleaned up on scene exit
    trackTemp(obj) {
      if (sceneState && obj) sceneState.tempObjects.push(obj);
      return obj;
    },
    trackDisposable(fnOrObj) {
      if (sceneState && fnOrObj) sceneState.disposables.push(fnOrObj);
      return fnOrObj;
    },

    // Convenience audio / subtitle / banner helpers (delegate to @88/@80 with clean fallback)
    voice(lineId, opts = {}) {
      const res =
        safeCall(rawCtx.audio, 'playVoice', lineId, opts) ??
        safeCall(rawCtx.audio, 'playBossVoice', lineId, opts) ??
        safeCall(rawCtx.bossVoice, 'play', lineId, opts);
      if (opts.text) {
        this.subtitle(opts.speaker || 'JETT MERCER', opts.text, opts.duration ?? 3.2, {
          id: lineId,
          words: res?.words || res?.wordTimings || opts.wordTimings,
          speakerRole: opts.speakerRole,
          speakerColor: opts.speakerColor,
        });
      }
      return res;
    },
    sfx(sfxId, opts = {}) {
      const canonical = SFX_ALIASES[sfxId] || sfxId;
      return (
        safeCall(rawCtx.audio, 'playSfx', canonical, opts) ??
        safeCall(rawCtx.audio, 'playSFX', canonical, opts)
      );
    },
    music(trackState, fadeSec = 0.8) {
      const canonical = MUSIC_STATE_ALIASES[trackState] || trackState;
      const opts = typeof fadeSec === 'number' ? { fadeSec } : (fadeSec || {});
      return (
        safeCall(rawCtx.audio, 'setMusicState', canonical, opts) ??
        safeCall(rawCtx.audio, 'crossfadeMusic', canonical, opts.fadeSec ?? 0.8)
      );
    },
    stopCinematicVoices() {
      safeCall(rawCtx.audio, 'stopCinematicVoices');
      safeCall(rawCtx.audio, 'stopVoice', 'cinematic');
      safeCall(rawCtx.bossVoice, 'stop');
    },
    subtitle(speaker, text, duration = 3.0, opts = {}) {
      if (rawCtx.overlays && typeof rawCtx.overlays.showSubtitle === 'function') {
        try {
          rawCtx.overlays.showSubtitle({
            id: opts.id,
            speakerName: speaker,
            speakerRole: opts.speakerRole || '',
            speakerColor: opts.speakerColor || '#4CFF1A',
            text,
            words: opts.words,
            duration,
            mode: 'cinematic',
            priority: opts.priority ?? 2,
          });
          return;
        } catch {
          // fallback below
        }
      }
      if (sequencer) sequencer.overlay.showFallbackSubtitle(speaker, text, duration);
    },
    clearSubtitle() {
      overlaysProxy.clearSubtitle();
      if (sequencer) sequencer.overlay.clearFallbackSubtitle();
    },
    banner(title, subtitle = '', style = 'boss', duration = 3.2) {
      if (rawCtx.overlays && typeof rawCtx.overlays.showBanner === 'function') {
        try {
          rawCtx.overlays.showBanner({ title, subtitle, style, variant: style, duration, durationMs: duration * 1000 });
          return;
        } catch {
          // fallback below
        }
      }
      if (sequencer) sequencer.overlay.showFallbackBanner(title, subtitle, style, duration);
    },
    clearBanner() {
      overlaysProxy.clearBanner();
      if (sequencer) sequencer.overlay.clearFallbackBanner();
    },
    showVictoryScreen(stats = {}, cbs = {}) {
      return overlaysProxy.showVictory(stats, cbs);
    },
    showDefeatScreen(emp = null, stats = {}, cbs = {}) {
      return overlaysProxy.showDefeat(emp, stats, cbs);
    },
    requestRematch(options = {}) {
      if (sequencer) sequencer.abortForRematch(options);
    },
    emit(eventName, eventPayload = {}) {
      const bus = rawCtx.bus || rawCtx.events;
      safeCall(bus, 'emit', eventName, eventPayload);
    },
  };

  return ctx;
}

// ============================================================================
// DOM FILM OVERLAY (#cinematic-letterbox, z-index: 30 — SINGLE SOURCE OF TRUTH)
// Zero overlap with @80 #overlays-root (z-index: 40)
// ============================================================================

const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

class CinematicOverlayDOM {
  constructor() {
    this.root = null;
    this.topBar = null;
    this.bottomBar = null;
    this.vignetteEl = null;
    this.flashEl = null;
    this.fadeEl = null;
    this.glitchEl = null;
    this.skipPill = null;
    this.skipFill = null;
    this.skipLabel = null;
    this.subtitleEl = null;
    this.bannerEl = null;
    this._subtitleTimer = 0;
    this._bannerTimer = 0;
    this._onSkipClick = null;
    this._mounted = false;
    // What lies over the whole picture never jumps: these are the values on the screen, and _want is where they're going.
    this.layer = null;
    this._now = { bars: 0, vignette: 0, flash: 0, fade: 0, glitch: 0 };
    this._want = { bars: 0, vignette: 0, flash: 0, fade: 0, glitch: 0 };
    this._easing = false;
    this._easeAt = 0;
    this._flashRest = 0;
  }

  mount(onSkipClick) {
    if (typeof document === 'undefined') return;
    this._onSkipClick = onSkipClick;
    if (this._mounted && this.root && document.body.contains(this.root)) return;

    this._injectStyles();

    let root = document.getElementById('cinematic-letterbox');
    if (!root) {
      root = document.createElement('div');
      root.id = 'cinematic-letterbox';
      document.body.appendChild(root);
    }
    root.innerHTML = '';
    root.className = 'cin-root';
    root.setAttribute('data-testid', 'cinematic-overlay');

    this.topBar = document.createElement('div');
    this.topBar.className = 'cin-bar cin-bar-top';
    this.topBar.setAttribute('data-testid', 'cinematic-letterbox-top');

    this.bottomBar = document.createElement('div');
    this.bottomBar.className = 'cin-bar cin-bar-bottom';
    this.bottomBar.setAttribute('data-testid', 'cinematic-letterbox-bottom');

    this.vignetteEl = document.createElement('div');
    this.vignetteEl.className = 'cin-vignette';

    this.flashEl = document.createElement('div');
    this.flashEl.className = 'cin-flash';

    this.fadeEl = document.createElement('div');
    this.fadeEl.className = 'cin-fade';

    this.glitchEl = document.createElement('div');
    this.glitchEl.className = 'cin-emerald-glitch';

    this.bannerEl = document.createElement('div');
    this.bannerEl.className = 'cin-fallback-banner';
    this.bannerEl.setAttribute('data-testid', 'cinematic-banner');
    this.bannerEl.innerHTML = '<div class="cin-fb-title"></div><div class="cin-fb-sub"></div>';

    this.subtitleEl = document.createElement('div');
    this.subtitleEl.className = 'cin-fallback-subtitle';
    this.subtitleEl.setAttribute('data-testid', 'cinematic-subtitle');
    this.subtitleEl.innerHTML = '<span class="cin-fb-speaker"></span><span class="cin-fb-text"></span>';

    this.skipPill = document.createElement('button');
    this.skipPill.type = 'button';
    this.skipPill.className = 'cin-skip-pill';
    this.skipPill.setAttribute('data-testid', 'cinematic-skip-btn');
    this.skipPill.setAttribute('aria-label', 'Skip cinematic');

    const skipTrack = document.createElement('div');
    skipTrack.className = 'cin-skip-track';
    this.skipFill = document.createElement('div');
    this.skipFill.className = 'cin-skip-fill';
    skipTrack.appendChild(this.skipFill);

    this.skipLabel = document.createElement('span');
    this.skipLabel.className = 'cin-skip-label';
    this.skipLabel.textContent = '[ESC] / HOLD [SPACE] TO SKIP';

    this.skipPill.appendChild(skipTrack);
    this.skipPill.appendChild(this.skipLabel);
    this.skipPill.addEventListener('click', (e) => {
      e.stopPropagation();
      if (typeof this._onSkipClick === 'function') this._onSkipClick();
    });

    this.layer = document.getElementById('cinematic-grade');
    if (!this.layer) {
      this.layer = document.createElement('div');
      this.layer.id = 'cinematic-grade';
      this.layer.setAttribute('aria-hidden', 'true');
    }
    this.layer.innerHTML = '';
    this.layer.append(this.vignetteEl, this.glitchEl, this.flashEl, this.fadeEl, this.topBar, this.bottomBar);
    root.parentNode.insertBefore(this.layer, root);
    this._paintGrade();

    root.append(
      this.bannerEl,
      this.subtitleEl,
      this.skipPill
    );

    this.root = root;
    this._mounted = true;
    this.setVisible(false);
  }

  _injectStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('cin-sequencer-styles')) return;
    const style = document.createElement('style');
    style.id = 'cin-sequencer-styles';
    style.textContent = `
      #cinematic-letterbox.cin-root {
        position: fixed;
        inset: 0;
        z-index: 30;
        pointer-events: none;
        overflow: hidden;
        opacity: 0;
        transition: opacity 180ms ease;
      }
      #cinematic-letterbox.cin-root.is-active { opacity: 1; }
      #cinematic-grade { position: fixed; inset: 0; z-index: var(--z-cinematic, 30); pointer-events: none; overflow: hidden; }
      .cin-bar {
        position: absolute;
        left: 0; right: 0;
        height: 7.5vh;
        background: #040608;
        will-change: transform;
      }
      .cin-bar-top { top: var(--wl-top-inset, 0px); transform: translateY(-120%); border-bottom: 1px solid rgba(76, 255, 26, 0.08); }
      .cin-bar-bottom { bottom: 0; transform: translateY(120%); border-top: 1px solid rgba(76, 255, 26, 0.08); }
      .cin-vignette {
        position: absolute; inset: 0;
        background: radial-gradient(ellipse at center, rgba(0,0,0,0) 48%, rgba(3,6,10,0.86) 100%);
        opacity: 0;
      }
      .cin-flash {
        position: absolute; inset: 0;
        opacity: 0;
      }
      .cin-fade {
        position: absolute; inset: 0;
        background: #030507; opacity: 0;
      }
      .cin-emerald-glitch {
        position: absolute; inset: 0; opacity: 0;
        background: repeating-linear-gradient(
          0deg,
          rgba(76, 255, 26, 0.14) 0px,
          rgba(76, 255, 26, 0.14) 2px,
          rgba(0, 0, 0, 0) 2px,
          rgba(0, 0, 0, 0) 6px
        );
        mix-blend-mode: screen;
      }
      .cin-skip-pill {
        position: absolute;
        right: calc(var(--wl-right-inset, 0px) + 28px);
        bottom: 22px;
        display: none;
        align-items: center;
        gap: 10px;
        padding: 9px 16px;
        border-radius: 6px;
        border: 1px solid rgba(76, 255, 26, 0.5);
        background: rgba(12, 16, 20, 0.946);
        color: #E8F0EE;
        font-family: 'Inter', system-ui, -apple-system, sans-serif;
        font-size: 12px;
        font-weight: 600;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        cursor: pointer;
        pointer-events: auto;
        box-shadow: 0 6px 24px rgba(0, 0, 0, 0.55);
        z-index: 35;
      }
      .cin-root.is-skip-left .cin-skip-pill { right: auto; left: 28px; }
      .cin-skip-pill.is-visible { display: inline-flex; }
      .cin-skip-pill:hover {
        border-color: rgba(76, 255, 26, 0.95);
        background: rgba(18, 28, 22, 0.95);
      }
      .cin-skip-track {
        width: 44px; height: 5px; border-radius: 99px;
        background: rgba(255, 255, 255, 0.18); overflow: hidden;
      }
      .cin-skip-fill {
        width: 0%; height: 100%;
        background: #4CFF1A; box-shadow: 0 0 8px #4CFF1A;
      }
      .cin-fallback-subtitle {
        position: absolute; left: 50%; bottom: 13.5vh; transform: translateX(-50%);
        max-width: min(860px, 82vw); padding: 10px 20px; border-radius: 6px;
        background: rgba(4, 10, 8, 0.82); border-left: 3px solid #4CFF1A;
        color: #f3f7f5; text-align: center;
        font-family: 'Inter', system-ui, -apple-system, sans-serif;
        opacity: 0; transition: opacity 160ms ease;
      }
      .cin-fallback-subtitle.is-visible { opacity: 1; }
      .cin-fb-speaker {
        display: block; font-size: 11px; font-weight: 700; letter-spacing: 0.14em;
        text-transform: uppercase; color: #4CFF1A; margin-bottom: 3px;
      }
      .cin-fb-text { font-size: 19px; font-weight: 500; line-height: 1.35; }
      .cin-fallback-banner {
        position: absolute; left: 50%; top: 44%; transform: translate(-50%, -50%) scale(0.96);
        width: 100%; max-width: 1120px; padding: 24px 40px; text-align: center;
        background: linear-gradient(90deg, rgba(0,0,0,0) 0%, rgba(4,10,8,0.84) 22%, rgba(4,10,8,0.84) 78%, rgba(0,0,0,0) 100%);
        border-top: 1px solid rgba(76, 255, 26, 0.34);
        border-bottom: 1px solid rgba(76, 255, 26, 0.34);
        font-family: 'Cinzel', 'Inter', Georgia, serif;
        opacity: 0; transition: opacity 300ms ease, transform 500ms cubic-bezier(0.16, 1, 0.3, 1);
      }
      .cin-fallback-banner.is-visible { opacity: 1; transform: translate(-50%, -50%) scale(1); }
      .cin-fb-title {
        font-size: clamp(30px, 4vw, 58px); font-weight: 800; letter-spacing: 0.16em;
        text-transform: uppercase; color: #ecfff5;
        text-shadow: 0 0 26px rgba(76, 255, 26, 0.55), 0 4px 16px rgba(0,0,0,0.9);
      }
      .cin-fallback-banner.defeat .cin-fb-title { color: #ff5d6c; text-shadow: 0 0 26px rgba(255, 56, 76, 0.55); }
      .cin-fb-sub {
        margin-top: 8px; font-size: 15px; font-weight: 600; letter-spacing: 0.22em;
        text-transform: uppercase; color: rgba(220, 244, 230, 0.84);
        font-family: 'Inter', system-ui, sans-serif;
      }
    `;
    document.head.appendChild(style);
  }

  setVisible(active, { keepLetterbox = false } = {}) {
    if (!this.root) return;
    if (active) {
      this.root.style.display = '';
      this.root.classList.add('is-active');
      return;
    }
    if (!keepLetterbox) {
      this.root.classList.remove('is-active');
      this.setLetterbox(0);
      this.root.style.display = 'none';
    }
    this.setGrade({ fadeBlack: 0, vignette: keepLetterbox ? 0.28 : 0, flashAlpha: 0, emeraldGlitch: 0 });
    this.setSkipPrompt(false, 0, 'kbm');
    this.clearFallbackSubtitle();
    this.clearFallbackBanner();
  }

  setLetterbox(amount) {
    if (!this.topBar || !this.bottomBar) return;
    let a = clamp(amount || 0, 0, 1);
    // Never cover WorkLink full-call chrome (48px WorkLink topbar + participant strip) during
    // opening call, takeover defeat, or solo victory scenes!
    if (typeof document !== 'undefined') {
      const wl = document.getElementById('worklink-root');
      const shell = wl?.classList?.contains('wl-shell') ? wl : wl?.querySelector?.('.wl-shell');
      const cl = shell?.classList || wl?.classList;
      if (
        cl &&
        (cl.contains('wl-mode-full') ||
          cl.contains('wl-mode-opening') ||
          cl.contains('wl-mode-takeover') ||
          cl.contains('wl-mode-victory-alone'))
      ) {
        a = 0;
      }
    }
    this._want.bars = a;
    this._startEasing();
  }

  _startEasing() {
    if (this._easing || typeof requestAnimationFrame !== 'function') return;
    this._easing = true;
    this._easeAt = performance.now();
    const step = (at) => {
      if (!this._easing) return;
      const dt = clamp((at - this._easeAt) / 1000, 0, 0.034);
      this._easeAt = at;
      if (this._easeGrade(dt)) requestAnimationFrame(step);
      else this._easing = false;
    };
    requestAnimationFrame(step);
  }

  /** One picture further. A glow swells over about six pictures and fades over thirty or more; bars slide; nothing pops in or is simply gone. */
  _easeGrade(dt) {
    const n = this._now;
    const w = this._want;
    const to = (key, up, down) => {
      const d = w[key] - n[key];
      n[key] = d > 0 ? Math.min(w[key], n[key] + up * dt) : Math.max(w[key], n[key] - down * dt);
    };
    to('bars', 4.2, 4.2);
    to('vignette', 1.5, 1.5);
    to('fade', 3.0, 3.0);
    to('glitch', 0.9, 0.6);
    this._flashRest = Math.max(0, this._flashRest - dt);
    if (w.flash > n.flash + 0.004 && (this._flashUp || this._flashRest <= 0)) {
      if (!this._flashUp) {
        this._flashUp = true;
        this._flashRest = 0.6; // the next one waits: never more than two in a second
      }
      n.flash = Math.min(w.flash, n.flash + 2.2 * dt);
    } else {
      this._flashUp = false;
      n.flash = Math.max(w.flash > n.flash ? 0 : w.flash, n.flash - 0.45 * dt);
    }
    this._paintGrade();
    return ['bars', 'vignette', 'flash', 'fade', 'glitch'].some((k) => Math.abs(n[k] - w[k]) > 0.0005) || n.flash > 0.0005;
  }

  _paintGrade() {
    const n = this._now;
    const show = (el, v) => {
      if (!el) return;
      const o = v > 0.002 ? v.toFixed(3) : '0';
      if (el._o === o) return;
      el._o = o;
      el.style.opacity = o;
      el.style.display = o === '0' ? 'none' : '';
    };
    show(this.vignetteEl, n.vignette);
    show(this.flashEl, n.flash);
    show(this.fadeEl, n.fade);
    show(this.glitchEl, n.glitch);
    const pct = ((1 - n.bars * n.bars * (3 - 2 * n.bars)) * 120).toFixed(2);
    if (this._barPct !== pct) {
      this._barPct = pct;
      const off = n.bars < 0.004 ? 'none' : '';
      if (this.topBar) {
        this.topBar.style.display = off;
        this.topBar.style.transform = `translateY(-${pct}%)`;
      }
      if (this.bottomBar) {
        this.bottomBar.style.display = off;
        this.bottomBar.style.transform = `translateY(${pct}%)`;
      }
    }
  }

  setGrade({ fadeBlack = 0, fadeColor = '#030507', vignette = 0, flashColor = '#4CFF1A', flashAlpha = 0, emeraldGlitch = 0 } = {}) {
    if (!this.root) return;
    const w = this._want;
    const n = this._now;
    if (this.fadeEl && this._fadeColor !== (fadeColor || '#030507')) this.fadeEl.style.background = this._fadeColor = fadeColor || '#030507';
    w.fade = clamp(fadeBlack, 0, 1);
    w.vignette = clamp(vignette, 0, 1);
    // A glow out of the middle in the hit's own color. It used to cover the whole picture with up to 90 % of it, from one picture to the next.
    w.flash = clamp(flashAlpha, 0, 1) * 0.3;
    if (this.flashEl && w.flash > 0.01 && n.flash < 0.03 && this._flashColor !== flashColor) {
      this._flashColor = flashColor || '#4CFF1A';
      this.flashEl.style.background = `radial-gradient(ellipse at 50% 52%, ${this._flashColor} 0%, transparent 74%)`;
    }
    w.glitch = clamp(emeraldGlitch, 0, 1) * 0.5;
    this._startEasing();
  }

  setSkipPrompt(visible, progress = 0, inputMode = 'kbm') {
    if (!this.skipPill) return;
    this.skipPill.classList.toggle('is-visible', Boolean(visible));
    if (this.skipFill) this.skipFill.style.width = `${(clamp(progress, 0, 1) * 100).toFixed(1)}%`;
    if (this.skipLabel) {
      this.skipLabel.textContent =
        inputMode === 'gamepad' ? '[START] / HOLD [A] TO SKIP' : '[ESC] / HOLD [SPACE] TO SKIP';
    }
  }

  showFallbackSubtitle(speaker, text, duration = 3.0) {
    if (!this.subtitleEl) return;
    const sp = this.subtitleEl.querySelector?.('.cin-fb-speaker');
    const tx = this.subtitleEl.querySelector?.('.cin-fb-text');
    if (sp) sp.textContent = speaker || '';
    if (tx) tx.textContent = text || '';
    this.subtitleEl.classList?.add('is-visible');
    this._subtitleTimer = duration;
  }

  clearFallbackSubtitle() {
    this._subtitleTimer = 0;
    if (this.subtitleEl) this.subtitleEl.classList?.remove('is-visible');
  }

  showFallbackBanner(title, subtitle = '', style = 'boss', duration = 3.2) {
    if (!this.bannerEl) return;
    this.bannerEl.className = `cin-fallback-banner is-visible ${style || ''}`;
    const ti = this.bannerEl.querySelector?.('.cin-fb-title');
    const su = this.bannerEl.querySelector?.('.cin-fb-sub');
    if (ti) ti.textContent = title || '';
    if (su) su.textContent = subtitle || '';
    this._bannerTimer = duration;
  }

  clearFallbackBanner() {
    this._bannerTimer = 0;
    if (this.bannerEl) this.bannerEl.classList?.remove('is-visible');
  }

  tickTimers(dt) {
    if (this._subtitleTimer > 0) {
      this._subtitleTimer -= dt;
      if (this._subtitleTimer <= 0) this.clearFallbackSubtitle();
    }
    if (this._bannerTimer > 0) {
      this._bannerTimer -= dt;
      if (this._bannerTimer <= 0) this.clearFallbackBanner();
    }
  }

  dispose() {
    this._easing = false;
    if (this.layer && this.layer.parentNode) this.layer.parentNode.removeChild(this.layer);
    if (this.root && this.root.parentNode) this.root.parentNode.removeChild(this.root);
    this._mounted = false;
  }
}

// ============================================================================
// CORE CINEMATIC SEQUENCER
// ============================================================================

export class CinematicSequencer {
  constructor(ctx = {}) {
    this.ctx = ctx;
    this.seenStore = new SeenCinematicsStore();
    this.overlay = new CinematicOverlayDOM();

    this.activeScene = null;
    this.sceneState = null;
    this.t = 0;
    this.timeScale = 1.0;
    this.trauma = 0;
    this.hitstopRemaining = 0;
    this.canSkip = false;
    this.skipHoldTimer = 0;
    this._holdingExitPose = false;
    this._firedCues = new Set();
    this._activeRangedCues = new Map();
    this._onComplete = null;
    this._heldKeys = new Set();
    this._inputMode = 'kbm';
    this._lastMainPose = null;
    this._lastBroadcastPose = null;
    this._boundKeyDown = null;
    this._boundKeyUp = null;
    this._hudPrevVisibility = null;
    this._hudHidden = false;
    this._onRematchCallback = ctx.onRematch || null;

    this._installKeyboardSkipListeners();
    this._bindStateGuard(ctx?.bus || ctx?.events);
  }

  _bindStateGuard(bus) {
    if (!bus || typeof bus.on !== 'function' || this._boundStateBus === bus) return;
    this._boundStateBus = bus;
    bus.on('state:changed', (ev) => {
      if (ev?.next === 'FIGHTING' && !this.activeScene && !this._holdingExitPose) {
        this.overlay.setVisible(false, { keepLetterbox: false });
      }
    });
  }

  updateContext(partialCtx = {}) {
    Object.assign(this.ctx, partialCtx);
    if (partialCtx.onRematch) this._onRematchCallback = partialCtx.onRematch;
    this._bindStateGuard(partialCtx.bus || partialCtx.events);
  }

  setDeps(partialCtx = {}) {
    this.updateContext(partialCtx);
  }

  _installKeyboardSkipListeners() {
    if (typeof window === 'undefined') return;
    this._boundKeyDown = (e) => {
      this._inputMode = 'kbm';
      if (!this.activeScene) return;
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape' || e.code === 'Tab') {
        this._heldKeys.add(e.code);
      }
      // Instant 1-button skip on Escape or Tab once seen
      if (this.canSkip && (e.code === 'Escape' || e.code === 'Tab')) {
        e.preventDefault();
        this.skip();
      }
    };
    this._boundKeyUp = (e) => {
      this._heldKeys.delete(e.code);
    };
    window.addEventListener('keydown', this._boundKeyDown);
    window.addEventListener('keyup', this._boundKeyUp);
  }

  _detectInputMode(inputSnapshot = null) {
    if (inputSnapshot?.mode === 'gamepad' || inputSnapshot?.activeDevice === 'gamepad') {
      this._inputMode = 'gamepad';
    } else if (inputSnapshot?.mode === 'kbm' || inputSnapshot?.activeDevice === 'kbm') {
      this._inputMode = 'kbm';
    } else if (this.ctx.input?.mode === 'gamepad' || this.ctx.input?.activeDevice === 'gamepad') {
      this._inputMode = 'gamepad';
    }
    return this._inputMode;
  }

  _pollSkip(inputSnapshot = null) {
    let instant = false;
    let held = this._heldKeys.has('Space') || this._heldKeys.has('Enter');
    if (this._heldKeys.has('Escape') || this._heldKeys.has('Tab')) instant = true;

    if (inputSnapshot) {
      if (inputSnapshot.skipPressed) instant = true;
      if (inputSnapshot.skipHeld || inputSnapshot.skip || inputSnapshot.confirmHeld) held = true;
      if (inputSnapshot.gamepad?.START) instant = true;
      if (inputSnapshot.gamepad?.A || inputSnapshot.gamepad?.B) held = true;
    }

    // Raw standard Gamepad polling so Gamepad skip works even if inputSnapshot is omitted
    try {
      if (typeof navigator !== 'undefined' && navigator.getGamepads) {
        const pads = navigator.getGamepads();
        for (const pad of pads) {
          if (!pad || !pad.connected) continue;
          const b = pad.buttons || [];
          if (b.some((btn) => btn?.pressed)) this._inputMode = 'gamepad';
          if (b[9]?.pressed) instant = true; // START = instant 1-button skip
          if (b[0]?.pressed || b[1]?.pressed) held = true; // A / B = crisp hold skip
        }
      }
    } catch {
      // ignore
    }
    return { instant, held };
  }

  _setBossHudHidden(hide) {
    if (typeof document === 'undefined') return;
    const hud = document.getElementById('boss-hud-root');
    if (!hud) return;
    if (hide && !this._hudHidden) {
      this._hudPrevDisplay = hud.style.display;
      hud.style.display = 'none';
      this._hudHidden = true;
    } else if (!hide && this._hudHidden) {
      hud.style.display = this._hudPrevDisplay || '';
      this._hudHidden = false;
    }
  }

  isPlaying() {
    return this.activeScene !== null;
  }

  isHoldingExitPose() {
    return this._holdingExitPose;
  }

  getTimeScale() {
    if (!this.activeScene) return 1.0;
    if (this.hitstopRemaining > 0) return 0.02;
    return this.timeScale;
  }

  addTrauma(amount = 0.5) {
    this.trauma = Math.min(1.25, this.trauma + Math.max(0, amount));
  }

  triggerHitstop(seconds = 0.08) {
    this.hitstopRemaining = Math.max(this.hitstopRemaining, seconds);
  }

  hasSeen(key) {
    return this.seenStore.has(key, this.ctx.progression);
  }

  markSeen(key) {
    this.seenStore.mark(key, this.ctx.progression);
  }

  resetSeen() {
    this.seenStore.reset();
  }

  /**
   * Release any held poster framing from Victory / Defeat (when returning to Menu or starting Rematch).
   */
  releaseHeldShot(blendOutSec = 0.25) {
    if (!this._holdingExitPose) return;
    this._holdingExitPose = false;
    try {
      this.ctx.camera?.releaseCinematicOverride?.(blendOutSec);
    } catch {
      // ignore
    }
    try {
      this.ctx.arena?.clearLightingOverride?.();
      this.ctx.renderer?.clearLightingOverride?.();
      this.ctx.vfx?.clearPostGrade?.();
    } catch {
      // ignore
    }
    this.overlay.setVisible(false, { keepLetterbox: false });
  }

  /**
   * Start playing a SceneDefinition.
   */
  play(sceneDef, payload = {}, onComplete = null) {
    if (!sceneDef) {
      if (typeof onComplete === 'function') onComplete({ skipped: true, missing: true });
      return false;
    }

    // From one scene straight into the next is a cut. Blended, the lens swept through the floor on its way from the desks to
    // the elevator, and stood there for as long as the next employee took to be built.
    this._cutIn = Boolean(this.activeScene || this._holdingExitPose || nowMs() - (this._finishedAt ?? -1e9) < 700);
    if (this.activeScene) {
      this.stop({ silent: true });
    }
    if (this._holdingExitPose) {
      this._holdingExitPose = false;
    }

    this.overlay.mount(() => {
      if (this.canSkip) this.skip();
    });

    // Ensure @80 overlays does NOT draw duplicate letterbox bars or a second skip pill!
    try {
      this.ctx.overlays?.setLetterbox?.(false);
      this.ctx.overlays?.showSkipPrompt?.(0, false, this._detectInputMode());
    } catch {
      // ignore
    }

    const seenKey = sceneDef.seenKey || sceneDef.id;
    const alreadySeen = this.hasSeen(seenKey);
    const urlAllowSkip = this._hasUrlSkipFlag();
    const skipSetting = Boolean(this.ctx.progression?.getSettings?.()?.skipSeenCinematics);
    const modeSkipAlways = sceneDef.skippable === 'always' || Boolean(sceneDef.allowSkipFirstTime);

    this.activeScene = sceneDef;
    this.sceneState = {
      id: sceneDef.id,
      seenKey,
      alreadySeen,
      payload: payload || {},
      tempObjects: [],
      disposables: [],
      custom: {},
      skipped: false,
      aborted: false,
    };
    this.t = 0;
    this.timeScale = 1.0;
    this.trauma = 0;
    this.hitstopRemaining = 0;
    this.skipHoldTimer = 0;
    this._firedCues.clear();
    this._activeRangedCues.clear();
    this._heldKeys.clear();
    this._onComplete = onComplete;
    this.canSkip = Boolean(
      modeSkipAlways ||
        payload?.forceSkippable ||
        (sceneDef.skippable !== 'never' && alreadySeen) ||
        urlAllowSkip
    );

    const runCtx = createCinematicContext(this.ctx, this, this.sceneState.payload, this.sceneState);

    if (sceneDef.hideBossHud !== false && sceneDef.hideHud !== false) {
      this._setBossHudHidden(true);
    }

    this.overlay.setVisible(true);
    // Between two fights the lower right belongs to the severance card and the poll: the skip hint goes to the left there.
    this.overlay.root?.classList?.toggle('is-skip-left', /^(finisher|entrance)/.test(String(sceneDef.id)));
    this.overlay.setSkipPrompt(this.canSkip, 0, this._detectInputMode());

    // Emit canonical EventBus event
    runCtx.emit('cinematic:start', {
      sceneId: sceneDef.id,
      skippable: this.canSkip,
      payload: this.sceneState.payload,
    });

    try {
      sceneDef.onStart?.(runCtx, this.sceneState);
    } catch (err) {
      console.error(`[CinematicSequencer] onStart error in "${sceneDef.id}":`, err);
    }

    // Evaluate t=0 immediately (zero 1-frame flash!)
    this._evaluateAt(0, 0, runCtx);

    // Optional user setting: auto-skip already-seen cinematics immediately
    if (skipSetting && alreadySeen && !payload?.forceFull && sceneDef.skippable !== 'never' && !sceneDef.holdAtEnd) {
      this.skip();
    }

    return true;
  }

  _hasUrlSkipFlag() {
    try {
      if (typeof window === 'undefined') return false;
      const p = new URLSearchParams(window.location.search);
      return p.get('allowSkip') === '1' || p.get('skipIntro') === '1';
    } catch {
      return false;
    }
  }

  update(rawDt, inputSnapshot = null) {
    if (!this.activeScene) {
      this._lastUpdateMs = null;
      return { playing: false, timeScale: 1.0, sceneId: null, progress: 0, canSkip: false };
    }

    // The voices run in real time, so the scene does too, also where a computer only draws a few pictures a second
    // (the game's own step stops at 50 ms, and the second line would come seconds after its picture).
    const nowMs = typeof performance !== 'undefined' ? performance.now() : 0;
    const realDt = this._lastUpdateMs ? (nowMs - this._lastUpdateMs) / 1000 : 0;
    this._lastUpdateMs = nowMs;
    const askedDt = clamp(Number.isFinite(rawDt) ? rawDt : 1 / 60, 0, 0.1);
    const dt = askedDt > 0 ? Math.max(askedDt, Math.min(realDt, 0.25)) : 0;
    this.overlay.tickTimers(dt);

    const scene = this.activeScene;
    const runCtx = createCinematicContext(this.ctx, this, this.sceneState.payload, this.sceneState);

    // Handle Skip once seen (1-button ESC/START OR snappy hold SPACE/A)
    if (this.canSkip) {
      const holdTarget = scene.skipHoldSec ?? 0.32;
      const { instant, held } = this._pollSkip(inputSnapshot);
      const inputMode = this._detectInputMode(inputSnapshot);

      if (instant) {
        this.skip();
        return { playing: false, timeScale: 1.0, sceneId: null, progress: 1, canSkip: false };
      }

      if (held) {
        this.skipHoldTimer += dt;
        const p = clamp(this.skipHoldTimer / Math.max(0.05, holdTarget), 0, 1);
        this.overlay.setSkipPrompt(true, p, inputMode);
        if (this.skipHoldTimer >= holdTarget) {
          this.skip();
          return { playing: false, timeScale: 1.0, sceneId: null, progress: 1, canSkip: false };
        }
      } else if (this.skipHoldTimer > 0) {
        this.skipHoldTimer = Math.max(0, this.skipHoldTimer - dt * 3.0);
        const p = clamp(this.skipHoldTimer / Math.max(0.05, holdTarget), 0, 1);
        this.overlay.setSkipPrompt(true, p, inputMode);
      } else {
        this.overlay.setSkipPrompt(true, 0, inputMode);
      }
    }

    // Decay trauma smoothly
    this.trauma = Math.max(0, this.trauma - dt * 1.45);

    // Hitstop freezes timeline clock briefly while keeping visuals alive
    if (this.hitstopRemaining > 0) {
      this.hitstopRemaining = Math.max(0, this.hitstopRemaining - dt);
      this._evaluateAt(Math.min(this.t, Math.max(0.05, scene.duration ?? 5.0)), 0, runCtx);
      return {
        playing: true,
        timeScale: 0.02,
        sceneId: scene.id,
        progress: clamp(this.t / Math.max(0.05, scene.duration ?? 5.0), 0, 1),
        canSkip: this.canSkip,
      };
    }

    this.t += dt;
    const duration = Math.max(0.05, scene.duration ?? 5.0);

    // Mark seen past 55% watched so even if user restarts mid-late scene, they've experienced it
    if (this.t >= duration * 0.55 && !this.hasSeen(this.sceneState.seenKey)) {
      this.markSeen(this.sceneState.seenKey);
    }

    const evalT = Math.min(this.t, duration);
    this._evaluateAt(evalT, dt, runCtx);

    if (this.t >= duration && !scene.holdAtEnd) {
      this._finish(false);
      return { playing: false, timeScale: 1.0, sceneId: null, progress: 1, canSkip: false };
    }

    return {
      playing: true,
      timeScale: this.timeScale,
      sceneId: scene.id,
      progress: clamp(this.t / duration, 0, 1),
      canSkip: this.canSkip,
    };
  }

  _evaluateAt(time, dt, runCtx) {
    const scene = this.activeScene;
    if (!scene) return;

    // 1. Fire timed cues (supports both `cue.at` and `cue.t`, plus optional ranged `duration`/`onUpdate`/`onEnd`)
    if (Array.isArray(scene.cues)) {
      for (let i = 0; i < scene.cues.length; i++) {
        const cue = scene.cues[i];
        const key = cue.id || `cue_${i}`;
        const cueTime = cue.at ?? cue.t ?? 0;
        if (!this._firedCues.has(key) && time >= cueTime) {
          this._firedCues.add(key);
          try {
            cue.run?.(runCtx, this.sceneState);
          } catch (err) {
            console.error(`[CinematicSequencer] Cue "${key}" error in "${scene.id}":`, err);
          }
          if (cue.duration && cue.duration > 0) {
            this._activeRangedCues.set(key, cue);
          }
        }
      }
    }

    // Update ranged cues
    for (const [key, cue] of [...this._activeRangedCues.entries()]) {
      const cueTime = cue.at ?? cue.t ?? 0;
      const u = clamp((time - cueTime) / Math.max(1e-4, cue.duration), 0, 1);
      try {
        cue.onUpdate?.(runCtx, u, dt, this.sceneState);
      } catch (err) {
        console.error(`[CinematicSequencer] Ranged cue "${key}" update error:`, err);
      }
      if (time >= cueTime + cue.duration) {
        this._activeRangedCues.delete(key);
        try {
          cue.onEnd?.(runCtx, this.sceneState);
        } catch (err) {
          console.error(`[CinematicSequencer] Ranged cue "${key}" onEnd error:`, err);
        }
      }
    }

    // 2. TimeScale curve (supports `timeScale` and `timeScaleTrack`)
    const tsTrack = scene.timeScale || scene.timeScaleTrack;
    this.timeScale = Array.isArray(tsTrack)
      ? clamp(sampleScalarTrack(tsTrack, time, 'scale', 1.0), 0.05, 4.0)
      : 1.0;

    // 3. Letterbox (supports `letterbox` and `letterboxTrack`)
    const lbTrack = scene.letterbox || scene.letterboxTrack;
    const lb = Array.isArray(lbTrack) ? sampleScalarTrack(lbTrack, time, 'amount', 0) : 0;
    this.overlay.setLetterbox(lb);

    // 4. Grade, Fade & Flash (supports both unified `grade` track AND split `gradeTrack`/`fadeTrack`/`flashTrack`)
    const gradeSpec = { fadeBlack: 0, fadeColor: '#030507', vignette: 0, flashColor: '#4CFF1A', flashAlpha: 0, emeraldGlitch: 0 };
    if (Array.isArray(scene.grade) && scene.grade.length > 0) {
      gradeSpec.fadeBlack = sampleScalarTrack(scene.grade, time, 'fadeBlack', 0);
      gradeSpec.vignette = sampleScalarTrack(scene.grade, time, 'vignette', 0);
      gradeSpec.flashAlpha = sampleScalarTrack(scene.grade, time, 'flashAlpha', 0);
      gradeSpec.emeraldGlitch = sampleScalarTrack(scene.grade, time, 'emeraldGlitch', 0);
      gradeSpec.flashColor = this._findGradeColor(scene.grade, time);
    } else {
      if (Array.isArray(scene.fadeTrack) && scene.fadeTrack.length > 0) {
        const f = evaluateObjectTrack(scene.fadeTrack, time, { opacity: 0, color: '#030507' });
        gradeSpec.fadeBlack = f.opacity ?? 0;
        gradeSpec.fadeColor = f.color || '#030507';
      }
      if (Array.isArray(scene.flashTrack) && scene.flashTrack.length > 0) {
        const fl = evaluateFlashTrack(scene.flashTrack, time);
        gradeSpec.flashAlpha = fl.opacity;
        gradeSpec.flashColor = fl.color;
      }
      if (Array.isArray(scene.gradeTrack) && scene.gradeTrack.length > 0) {
        const g = evaluateObjectTrack(scene.gradeTrack, time, { vignette: 0.25 });
        gradeSpec.vignette = g.vignette ?? 0.25;
        gradeSpec.emeraldGlitch = g.emeraldGlitch ?? 0;
        try {
          this.ctx.vfx?.setPostGrade?.(g);
          this.ctx.renderer?.setPostGrade?.(g);
        } catch {
          // ignore
        }
      } else {
        gradeSpec.vignette = lb * 0.3;
      }
    }
    this.overlay.setGrade(gradeSpec);

    // 5. Optional Lighting Track (`lightTrack` / `lighting`)
    const lightTrack = scene.lightTrack || scene.lighting;
    if (Array.isArray(lightTrack) && lightTrack.length > 0) {
      const lState = evaluateObjectTrack(lightTrack, time, {});
      try {
        this.ctx.arena?.setLightingOverride?.(lState);
        this.ctx.renderer?.setLightingOverride?.(lState);
        if (typeof lState.officeDim === 'number') this.ctx.arena?.setOfficeDim?.(lState.officeDim);
        if (typeof lState.skylightOpen === 'number') this.ctx.arena?.setSkylightOpen?.(lState.skylightOpen);
      } catch {
        // ignore
      }
    }

    // 6. Dual-Camera tracks (supports both `mainCamera`/`broadcastCamera` and `cameraTrack`/`broadcastCameraTrack`)
    const mainTrack = scene.mainCamera || scene.cameraTrack;
    const broadcastTrack = scene.broadcastCamera || scene.broadcastCameraTrack;
    const mainPose = sampleCameraTrack(mainTrack, time, runCtx, this.sceneState, this.trauma);
    const broadcastPose = sampleCameraTrack(broadcastTrack, time, runCtx, this.sceneState, this.trauma * 0.45);
    this._lastMainPose = mainPose;
    this._lastBroadcastPose = broadcastPose;

    if (mainPose || broadcastPose) {
      const override = {
        blendIn: time === 0 ? (this._cutIn ? 0 : (scene.blendIn ?? 0)) : 0,
        letterbox: lb,
      };
      if (mainPose) override.main = mainPose;
      if (broadcastPose) override.broadcast = broadcastPose;
      try {
        if (typeof this.ctx.camera?.setCinematicOverride === 'function') {
          this.ctx.camera.setCinematicOverride(override);
        } else if (mainPose && this.ctx.camera?.position && typeof this.ctx.camera?.lookAt === 'function') {
          // Direct Three.js PerspectiveCamera fallback
          this.ctx.camera.position.set(mainPose.pos[0], mainPose.pos[1], mainPose.pos[2]);
          this.ctx.camera.lookAt(mainPose.target[0], mainPose.target[1], mainPose.target[2]);
          if (typeof this.ctx.camera.fov === 'number' && Math.abs(this.ctx.camera.fov - mainPose.fov) > 0.05) {
            this.ctx.camera.fov = mainPose.fov;
            this.ctx.camera.updateProjectionMatrix?.();
          }
        }
      } catch (err) {
        console.error('[CinematicSequencer] camera override error:', err);
      }
    }

    // 7. Scene custom onUpdate hook (auto-detects (ctx, t, dt, state) vs (dt, t, ctx, state)!)
    if (typeof scene.onUpdate === 'function') {
      try {
        if (this.sceneState._onUpdateCtxFirst === undefined) {
          const src = Function.prototype.toString.call(scene.onUpdate);
          const m = src.match(/\(\s*([A-Za-z_$][\w$]*)/);
          const firstParam = m ? m[1] : '';
          this.sceneState._onUpdateCtxFirst =
            /^(?:ctx|runCtx|context|c|_ctx)$/i.test(firstParam) ||
            (Boolean(scene.cameraTrack) && !scene.mainCamera && !/^(?:dt|_dt|delta)$/i.test(firstParam));
        }
        if (this.sceneState._onUpdateCtxFirst) {
          scene.onUpdate(runCtx, time, dt, this.sceneState);
        } else {
          scene.onUpdate(dt, time, runCtx, this.sceneState);
        }
      } catch (err) {
        console.error(`[CinematicSequencer] onUpdate error in "${scene.id}":`, err);
      }
    }
  }

  _findGradeColor(keys, time) {
    let color = keys[0]?.flashColor || '#4CFF1A';
    for (let i = 0; i < keys.length; i++) {
      if (time >= keys[i].t && keys[i].flashColor) color = keys[i].flashColor;
    }
    return color;
  }

  skip() {
    if (!this.activeScene) return false;
    try {
      (this.ctx.bus || this.ctx.events)?.emit?.('cinematic:skip', { sceneId: this.activeScene.id });
    } catch {
      // ignore
    }
    this._finish(true);
    return true;
  }

  stop({ silent = false } = {}) {
    if (this.activeScene) {
      this._finish(true, silent);
    } else if (this._holdingExitPose) {
      this.releaseHeldShot(0.2);
    }
  }

  /**
   * Instant rematch handoff (<1.5s back to combat): aborts any scene or held Victory/Defeat shot,
   * stops cinematic voices, releases camera rapidly, and invokes rematch callback.
   */
  abortForRematch(options = {}) {
    if (this.activeScene) {
      this._finish(true, false, { forceReleaseCamera: true, blendOutOverride: 0.15, aborted: true });
    }
    this.releaseHeldShot(0.15);
    try {
      this.ctx.audio?.stopCinematicVoices?.();
      this.ctx.overlays?.clearSubtitle?.();
    } catch {
      // ignore
    }
    try {
      (this.ctx.bus || this.ctx.events)?.emit?.('cinematic:rematch', options);
    } catch {
      // ignore
    }
    if (typeof this._onRematchCallback === 'function') {
      try {
        this._onRematchCallback(options);
      } catch (err) {
        console.error('[CinematicSequencer] onRematch error:', err);
      }
    }
  }

  _finish(skipped, silent = false, opts = {}) {
    const scene = this.activeScene;
    const state = this.sceneState;
    const cb = this._onComplete;
    if (!scene) return;

    state.skipped = Boolean(skipped);
    state.aborted = Boolean(opts.aborted);

    const runCtx = createCinematicContext(this.ctx, this, state.payload, state);

    // Stop active cinematic voice lines on skip
    if (skipped) {
      try {
        this.ctx.audio?.stopCinematicVoices?.();
      } catch {
        // ignore
      }
    }

    // Execute all remaining CRITICAL cues in strict chronological order. Not when the player has already left the scene
    // (go again, main menu): the winner's speech would then start over the new fight.
    if (Array.isArray(scene.cues) && !opts.aborted) {
      const sorted = scene.cues
        .map((cue, idx) => ({ cue, key: cue.id || `cue_${idx}`, at: cue.at ?? cue.t ?? 0 }))
        .sort((a, b) => a.at - b.at);
      for (const { cue, key } of sorted) {
        if (cue.critical && !this._firedCues.has(key)) {
          this._firedCues.add(key);
          try {
            cue.run?.(runCtx, state);
          } catch (err) {
            console.error(`[CinematicSequencer] Critical cue "${key}" error:`, err);
          }
        }
      }
    }

    // Close active ranged cues
    for (const [key, cue] of this._activeRangedCues.entries()) {
      try {
        cue.onEnd?.(runCtx, state);
      } catch (err) {
        console.error(`[CinematicSequencer] Ranged cue "${key}" onEnd error:`, err);
      }
    }
    this._activeRangedCues.clear();

    // Guaranteed idempotent final handoff state
    try {
      scene.applyFinalState?.(runCtx, state, { skipped, aborted: Boolean(opts.aborted) });
    } catch (err) {
      console.error(`[CinematicSequencer] applyFinalState error in "${scene.id}":`, err);
    }

    // Scene cleanup hook
    try {
      scene.onEnd?.(runCtx, state, { skipped, aborted: Boolean(opts.aborted) });
    } catch (err) {
      console.error(`[CinematicSequencer] onEnd error in "${scene.id}":`, err);
    }

    // Auto-cleanup registered temporary 3D objects & disposables
    if (!scene.keepTempObjectsOnExit || opts.forceReleaseCamera) {
      this._cleanupTempObjects(state);
    }

    // Mark seen so player can skip next time (synced with @17 progression + localStorage)
    if (!silent) {
      this.markSeen(state.seenKey);
      // Also record per-employee defeat takeover & base victory keys for @17 & Theater Catalog
      if (scene.id === SCENE_IDS.DEFEAT) {
        const killerId = state.payload?.killerId || state.payload?.killerEmployee?.id || state.payload?.employee?.id;
        if (killerId) this.markSeen(`defeat_${killerId}`);
      } else if (scene.id === SCENE_IDS.VICTORY && state.seenKey !== 'victory') {
        this.markSeen('victory');
      }
    }

    // Support holding final poster camera pose for Victory / Defeat behind Result UI!
    const holdCamera =
      !opts.forceReleaseCamera &&
      Boolean(scene.keepCameraOnExit || scene.holdCameraOnEnd || scene.holdFinalFrame || scene.holdFinalPose);

    if (holdCamera) {
      this._holdingExitPose = true;
      // Ensure final camera pose is snapped cleanly even if skipped early
      const duration = Math.max(0.05, scene.duration ?? 5.0);
      const finalMain = sampleCameraTrack(scene.mainCamera || scene.cameraTrack, duration, runCtx, state, 0);
      const finalBroadcast = sampleCameraTrack(scene.broadcastCamera || scene.broadcastCameraTrack, duration, runCtx, state, 0);
      if (finalMain || finalBroadcast) {
        try {
          this.ctx.camera?.setCinematicOverride?.({
            main: finalMain || undefined,
            broadcast: finalBroadcast || undefined,
            blendIn: 0,
          });
        } catch {
          // ignore
        }
      }
    } else {
      this._holdingExitPose = false;
      const blendOut =
        opts.blendOutOverride !== undefined
          ? opts.blendOutOverride
          : skipped
            ? (scene.skipBlendOut ?? Math.min(scene.blendOut ?? 0.35, 0.3))
            : (scene.blendOut ?? 0.45);
      try {
        this.ctx.camera?.releaseCinematicOverride?.(blendOut);
      } catch (err) {
        console.error('[CinematicSequencer] camera release error:', err);
      }
    }

    if (!scene.keepLightingOnExit || opts.forceReleaseCamera) {
      try {
        this.ctx.arena?.clearLightingOverride?.();
        this.ctx.renderer?.clearLightingOverride?.();
      } catch {
        // ignore
      }
    }
    try {
      this.ctx.vfx?.clearPostGrade?.();
      this.ctx.renderer?.clearPostGrade?.();
    } catch {
      // ignore
    }

    this._setBossHudHidden(false);
    const keepLetterbox = !opts.forceReleaseCamera && Boolean(scene.keepLetterboxOnExit);
    this.overlay.setVisible(false, { keepLetterbox });

    const finishedId = scene.id;
    const finishedSeenKey = state.seenKey;
    this._finishedAt = nowMs();

    this.activeScene = null;
    this.sceneState = null;
    this.t = 0;
    this.timeScale = 1.0;
    this.trauma = 0;
    this.hitstopRemaining = 0;
    this.canSkip = false;
    this.skipHoldTimer = 0;
    this._onComplete = null;

    if (!silent) {
      const bus = this.ctx.bus || this.ctx.events;
      try {
        bus?.emit?.('cinematic:end', { sceneId: finishedId, seenKey: finishedSeenKey, skipped });
        // Also emit cinematic:ended for @17 progression.js EventBus listener
        bus?.emit?.('cinematic:ended', { sceneId: finishedSeenKey, rawSceneId: finishedId, skipped });
      } catch {
        // ignore
      }
      if (typeof cb === 'function') {
        try {
          cb({ sceneId: finishedId, skipped, aborted: Boolean(opts.aborted) });
        } catch (err) {
          console.error('[CinematicSequencer] onComplete callback error:', err);
        }
      }
    }
  }

  _cleanupTempObjects(state) {
    if (!state) return;
    if (Array.isArray(state.tempObjects)) {
      for (const obj of state.tempObjects) {
        try {
          obj?.parent?.remove?.(obj);
          obj?.traverse?.((child) => {
            child.geometry?.dispose?.();
            if (Array.isArray(child.material)) {
              child.material.forEach((m) => {
                m?.map?.dispose?.();
                m?.dispose?.();
              });
            } else if (child.material) {
              child.material.map?.dispose?.();
              child.material.dispose?.();
            }
          });
        } catch {
          // ignore
        }
      }
      state.tempObjects.length = 0;
    }
    if (Array.isArray(state.disposables)) {
      for (const d of state.disposables) {
        try {
          if (typeof d === 'function') d();
          else d?.dispose?.();
        } catch {
          // ignore
        }
      }
      state.disposables.length = 0;
    }
  }

  getTelemetry() {
    const duration = this.activeScene?.duration ?? 0;
    return {
      playing: Boolean(this.activeScene),
      holdingExitPose: this._holdingExitPose,
      sceneId: this.activeScene?.id ?? null,
      canSkip: this.canSkip,
      t: Number(this.t.toFixed(3)),
      duration,
      progress: duration > 0 ? Number(clamp(this.t / duration, 0, 1).toFixed(3)) : 0,
      timeScale: Number(this.getTimeScale().toFixed(3)),
      inputMode: this._inputMode,
      seenScenes: this.seenStore.list(),
    };
  }

  getDebugSnapshot() {
    return {
      ...this.getTelemetry(),
      mainPose: this._lastMainPose,
      broadcastPose: this._lastBroadcastPose,
    };
  }

  dispose() {
    this.stop({ silent: true });
    this.releaseHeldShot(0);
    if (typeof window !== 'undefined') {
      if (this._boundKeyDown) window.removeEventListener('keydown', this._boundKeyDown);
      if (this._boundKeyUp) window.removeEventListener('keyup', this._boundKeyUp);
    }
    this.overlay.dispose();
  }
}

// ============================================================================
// BUILT-IN FALLBACK SCENES (SEAMLESSLY OVERRIDDEN BY @83-@87 MODULES!)
// ============================================================================

function createBuiltInFallbacks() {
  return {
    [SCENE_IDS.OPENING]: () => ({
      id: SCENE_IDS.OPENING,
      seenKey: 'opening',
      duration: 9.2,
      blendIn: 0,
      blendOut: 0.45,
      letterbox: [
        { t: 0, amount: 0.85 },
        { t: 7.6, amount: 0.85 },
        { t: 9.0, amount: 0 },
      ],
      mainCamera: [
        {
          start: 0,
          end: 4.4,
          handheld: 0.014,
          keyframes: [
            { t: 0, pos: [0.4, 2.0, -3.4], target: [0, 1.55, -6.0], fov: 38 },
            { t: 4.4, pos: [-1.4, 2.1, -2.8], target: [0, 1.55, -6.0], fov: 42 },
          ],
        },
        {
          start: 4.4,
          end: 6.8,
          handheld: 0.01,
          keyframes: [
            { t: 4.4, pos: [-10.0, 2.3, 4.8], target: [-17.5, 1.6, 0], fov: 44 },
            { t: 6.8, pos: [-9.2, 2.0, 3.8], target: [-12.0, 1.5, 0], fov: 46 },
          ],
        },
        {
          start: 6.8,
          end: 9.2,
          eval(ctx, state, localT, u) {
            const endPose = ctx.camera?.computeGameplayPose?.(ctx.getBossPos(), ctx.getEmployeePos(), 1) || {
              pos: [0, 3.25, -13.4],
              target: [0, 1.5, 0],
              fov: 54,
              roll: 0,
            };
            const eu = EASE.inOutCubic(u);
            return {
              pos: lerpVec3([-3.2, 2.8, -10.5], toVec3(endPose.pos), eu),
              target: lerpVec3([0, 1.5, -2.0], toVec3(endPose.target), eu),
              fov: lerp(48, endPose.fov ?? 54, eu),
              roll: 0,
            };
          },
        },
      ],
      cues: [
        {
          at: 0.2,
          id: 'fb_open_speech',
          run(ctx) {
            ctx.worklink?.setMode?.('opening');
            ctx.music('call_tension', 0.5);
            ctx.voice('boss_opening_layoff', {
              speaker: 'JETT MERCER',
              text: 'Effective immediately, Verdant Silicon is transitioning to an AI-first org of one. Please leave your badges on the way up.',
              duration: 4.0,
            });
          },
        },
        {
          at: 4.5,
          id: 'fb_open_elevator',
          critical: true,
          run(ctx) {
            ctx.sfx('elevator_ding');
            ctx.worklink?.setMode?.('combat');
            ctx.music('p1_boss', 0.8);
          },
        },
      ],
      applyFinalState(ctx) {
        ctx.worklink?.setMode?.('combat');
        ctx.clearSubtitle();
        ctx.music('p1_boss', 0.4);
      },
    }),

    [SCENE_IDS.PHASE2]: () => ({
      id: SCENE_IDS.PHASE2,
      seenKey: 'phase2_full',
      duration: 8.2,
      blendIn: 0.12,
      blendOut: 0.45,
      letterbox: [
        { t: 0, amount: 0.95 },
        { t: 7.4, amount: 0.95 },
        { t: 8.2, amount: 0 },
      ],
      timeScale: [
        { t: 0, scale: 0.2 },
        { t: 2.5, scale: 0.15 },
        { t: 3.4, scale: 1.0, ease: 'outExpo' },
      ],
      grade: [
        { t: 0, vignette: 0.5, flashAlpha: 0, flashColor: '#4CFF1A', emeraldGlitch: 0.1 },
        { t: 2.6, vignette: 0.35, flashAlpha: 0.92, flashColor: '#4CFF1A', emeraldGlitch: 0.65 },
        { t: 3.4, vignette: 0.3, flashAlpha: 0.0, emeraldGlitch: 0.12 },
        { t: 8.2, vignette: 0.0, flashAlpha: 0.0, emeraldGlitch: 0.0 },
      ],
      cameraTrack: [
        { t: 0, pos: { anchor: 'boss', offset: [2.0, 1.5, 2.8], local: true }, target: { anchor: 'boss', offset: [0, 1.4, 0] }, fov: 38, handheld: 0.3 },
        { t: 2.6, cut: true, pos: { anchor: 'boss', offset: [0, 1.2, 6.4], local: true }, target: { anchor: 'boss', offset: [0, 2.4, 0] }, fov: 66, shake: 0.8 },
        { t: 5.5, pos: { anchor: 'boss', offset: [5.2, 4.2, 6.2], local: true }, target: { anchor: 'boss', offset: [0, 3.0, 0] }, fov: 62, rollDeg: -3 },
        {
          t: 8.2,
          pos: (ctx) => ctx.camera?.computeGameplayPose?.(ctx.getBossPos(), ctx.getEmployeePos(), 2)?.pos || [0, 4.0, -14.0],
          target: (ctx) => ctx.camera?.computeGameplayPose?.(ctx.getBossPos(), ctx.getEmployeePos(), 2)?.target || [0, 1.5, 0],
          fov: 56,
          rollDeg: 0,
        },
      ],
      cues: [
        {
          at: 2.6,
          id: 'fb_p2_transform',
          critical: true,
          run(ctx) {
            ctx.addTrauma(0.95);
            ctx.boss?.setPhase?.(2);
            ctx.arena?.setPhase?.(2);
            ctx.worklink?.triggerPhase2Panic?.();
            ctx.music('p2_seraph', 0.5);
            ctx.banner('MERCER, OVERCLOCKED SINGULARITY', 'THERMAL LIMIT REMOVED', 'boss', 3.0);
          },
        },
      ],
      applyFinalState(ctx) {
        ctx.boss?.setPhase?.(2);
        ctx.arena?.setPhase?.(2);
        ctx.music('p2_seraph', 0.4);
        ctx.clearSubtitle();
      },
    }),

    [SCENE_IDS.PHASE2_FAST]: () => ({
      id: SCENE_IDS.PHASE2_FAST,
      seenKey: 'phase2_full',
      duration: 2.3,
      allowSkipFirstTime: true,
      blendIn: 0.08,
      blendOut: 0.35,
      letterbox: [
        { t: 0, amount: 0.9 },
        { t: 1.8, amount: 0.9 },
        { t: 2.3, amount: 0 },
      ],
      grade: [
        { t: 0, vignette: 0.4, flashAlpha: 0, flashColor: '#4CFF1A' },
        { t: 0.5, vignette: 0.3, flashAlpha: 0.85, flashColor: '#4CFF1A' },
        { t: 1.2, vignette: 0.2, flashAlpha: 0.0 },
      ],
      cameraTrack: [
        { t: 0, pos: { anchor: 'boss', offset: [3.2, 2.0, 3.6], local: true }, target: { anchor: 'boss', offset: [0, 1.9, 0] }, fov: 46 },
        { t: 1.0, pos: { anchor: 'boss', offset: [-3.5, 3.8, 5.2], local: true }, target: { anchor: 'boss', offset: [0, 2.8, 0] }, fov: 62, shake: 0.6 },
        {
          t: 2.3,
          pos: (ctx) => ctx.camera?.computeGameplayPose?.(ctx.getBossPos(), ctx.getEmployeePos(), 2)?.pos || [0, 4.0, -14.0],
          target: (ctx) => ctx.camera?.computeGameplayPose?.(ctx.getBossPos(), ctx.getEmployeePos(), 2)?.target || [0, 1.5, 0],
          fov: 56,
        },
      ],
      cues: [
        {
          at: 0.5,
          id: 'fb_p2_fast',
          critical: true,
          run(ctx) {
            ctx.addTrauma(0.8);
            ctx.boss?.setPhase?.(2);
            ctx.arena?.setPhase?.(2);
            ctx.music('p2_seraph', 0.4);
          },
        },
      ],
      applyFinalState(ctx) {
        ctx.boss?.setPhase?.(2);
        ctx.arena?.setPhase?.(2);
        ctx.music('p2_seraph', 0.3);
      },
    }),

    [SCENE_IDS.ENTRANCE]: () => ({
      id: SCENE_IDS.ENTRANCE,
      seenKey: 'entrance',
      duration: 1.8,
      allowSkipFirstTime: true,
      blendIn: 0.15,
      blendOut: 0.35,
      letterbox: [
        { t: 0, amount: 0.6 },
        { t: 1.35, amount: 0.6 },
        { t: 1.8, amount: 0 },
      ],
      cameraTrack: [
        { t: 0, pos: [-10.5, 2.1, 4.4], target: [-17.5, 1.5, 0], fov: 44 },
        {
          t: 1.8,
          pos: (ctx) => ctx.camera?.computeGameplayPose?.(ctx.getBossPos(), ctx.getEmployeePos(), 1)?.pos || [0, 3.25, -13.4],
          target: (ctx) => ctx.camera?.computeGameplayPose?.(ctx.getBossPos(), ctx.getEmployeePos(), 1)?.target || [0, 1.5, 0],
          fov: 54,
        },
      ],
      cues: [
        {
          at: 0.05,
          id: 'fb_ent_ding',
          critical: true,
          run(ctx) {
            ctx.sfx('elevator_ding');
          },
        },
      ],
    }),

    [SCENE_IDS.FINISHER]: (payload) => ({
      id: SCENE_IDS.FINISHER,
      seenKey: 'finisher',
      duration: 1.4,
      allowSkipFirstTime: true,
      blendIn: 0.04,
      blendOut: 0.35,
      timeScale: [
        { t: 0, scale: 0.14 },
        { t: 0.65, scale: 0.25 },
        { t: 1.15, scale: 1.0, ease: 'outExpo' },
      ],
      grade: [
        { t: 0, flashAlpha: 0.7, flashColor: '#4CFF1A', vignette: 0.5 },
        { t: 0.45, flashAlpha: 0, vignette: 0.25 },
      ],
      cameraTrack: [
        { t: 0, pos: { anchor: 'employee', offset: [2.6, 1.3, 3.0], local: true }, target: { anchor: 'employee', offset: [0, 1.2, 0] }, fov: 38 },
        {
          t: 1.4,
          pos: (ctx) => ctx.camera?.computeGameplayPose?.(ctx.getBossPos(), ctx.getEmployeePos(), 1)?.pos || [0, 3.25, -13.4],
          target: (ctx) => ctx.camera?.computeGameplayPose?.(ctx.getBossPos(), ctx.getEmployeePos(), 1)?.target || [0, 1.5, 0],
          fov: 54,
        },
      ],
      cues: [
        {
          at: 0.7,
          id: 'fb_fin_tile',
          critical: true,
          run(ctx) {
            const empId = payload?.employee?.id || ctx.employee?.id;
            if (empId) ctx.worklink?.markEmployeeDefeated?.(empId);
            ctx.banner('SEVERANCE DELIVERED', payload?.employee?.name || '', 'boss', 1.6);
          },
        },
      ],
    }),

    [SCENE_IDS.VICTORY]: () => ({
      id: SCENE_IDS.VICTORY,
      seenKey: 'victory',
      duration: 9.5,
      keepCameraOnExit: true,
      keepLetterboxOnExit: true,
      keepLightingOnExit: true,
      blendIn: 0.4,
      letterbox: [{ t: 0, amount: 0.92 }, { t: 9.5, amount: 0.92 }],
      cameraTrack: [
        { t: 0, pos: { anchor: 'boss', offset: [2.5, 2.2, 4.0], local: true }, target: { anchor: 'boss', offset: [0, 1.5, 0] }, fov: 42 },
        { t: 4.5, pos: [0, 3.0, -11.0], target: [0, 1.5, -19.0], fov: 46 },
        { t: 9.5, pos: [0, 7.8, 5.5], target: [0, 1.5, -18.5], fov: 54 },
      ],
      cues: [
        {
          at: 0.2,
          id: 'fb_vic_solo',
          critical: true,
          run(ctx) {
            ctx.music('victory_elegy', 1.0);
            ctx.worklink?.setSoloVictory?.();
          },
        },
        {
          at: 5.5,
          id: 'fb_vic_banner',
          critical: true,
          run(ctx) {
            ctx.banner('HEADCOUNT OPTIMIZED', "YOU'RE THE ONLY ONE HERE.", 'victory', 4.0);
          },
        },
      ],
      applyFinalState(ctx) {
        ctx.worklink?.setSoloVictory?.();
      },
    }),

    [SCENE_IDS.DEFEAT]: (payload) => ({
      id: SCENE_IDS.DEFEAT,
      seenKey: `defeat_${payload?.killerEmployee?.id || payload?.employee?.id || 'generic'}`,
      duration: 6.8,
      keepCameraOnExit: true,
      keepLetterboxOnExit: true,
      blendIn: 0.2,
      letterbox: [{ t: 0, amount: 0.88 }, { t: 6.8, amount: 0.88 }],
      timeScale: [
        { t: 0, scale: 0.2 },
        { t: 1.2, scale: 1.0, ease: 'outCubic' },
      ],
      cameraTrack: [
        { t: 0, pos: { anchor: 'boss', offset: [2.6, 1.8, 3.2], local: true }, target: { anchor: 'boss', offset: [0, 1.1, 0] }, fov: 40 },
        { t: 2.0, cut: true, pos: { anchor: 'chair', offset: [0.3, 1.8, 2.7], local: true }, target: { anchor: 'chair', offset: [0, 1.5, 0] }, fov: 36 },
        { t: 6.8, pos: { anchor: 'chair', offset: [-0.4, 1.9, 2.2], local: true }, target: { anchor: 'chair', offset: [0, 1.55, 0] }, fov: 34 },
      ],
      cues: [
        {
          at: 1.9,
          id: 'fb_def_takeover',
          critical: true,
          run(ctx) {
            const emp = payload?.killerEmployee || payload?.employee || { name: 'Acting CEO' };
            ctx.music('defeat_sting', 0.3);
            ctx.worklink?.setTakeover?.(emp);
            ctx.banner('TRANSITIONED', `${emp.name} TOOK YOUR CHAIR`, 'defeat', 3.0);
          },
        },
      ],
    }),
  };
}

// ============================================================================
// FAULT-TOLERANT CINEMATIC DIRECTOR (REGISTRY + DYNAMIC LOADER + DEBUG HOOKS)
// ============================================================================

const SCENE_MODULES = [
  { key: 'opening', path: './scene-opening.js', defaultId: SCENE_IDS.OPENING },
  { key: 'phase2', path: './scene-phase2.js', defaultId: SCENE_IDS.PHASE2 },
  { key: 'fight_beats', path: './scene-fight-beats.js', defaultId: SCENE_IDS.ENTRANCE },
  { key: 'victory', path: './scene-victory.js', defaultId: SCENE_IDS.VICTORY },
  { key: 'defeat', path: './scene-defeat.js', defaultId: SCENE_IDS.DEFEAT },
];

export class CinematicDirector {
  constructor(ctx = {}) {
    this.sequencer = new CinematicSequencer(ctx);
    /** @type {Map<string, Function>} */
    this.factories = new Map();
    this._fallbacks = createBuiltInFallbacks();
    this.loadErrors = [];
    this.loadedModules = [];
    this._loaded = false;

    // Seed with built-in fallbacks so the full game loop works immediately
    for (const [id, factory] of Object.entries(this._fallbacks)) {
      this.factories.set(id, factory);
    }

    this._exposeGlobalDebug();
  }

  updateContext(partialCtx = {}) {
    this.sequencer.updateContext(partialCtx);
  }

  setDeps(partialCtx = {}) {
    this.updateContext(partialCtx);
  }

  register(sceneId, factoryOrDef) {
    if (!sceneId || !factoryOrDef) return;
    const factory = typeof factoryOrDef === 'function' ? factoryOrDef : () => factoryOrDef;
    const key = String(sceneId);
    this.factories.set(key, factory);
    // Keep aliases synchronized
    if (key === 'phase2_full') this.factories.set(SCENE_IDS.PHASE2, factory);
    if (key === 'phase2_short') this.factories.set(SCENE_IDS.PHASE2_FAST, factory);
    if (key === 'phase2') this.factories.set('phase2_full', factory);
    if (key === 'phase2_fast') this.factories.set('phase2_short', factory);
  }

  hasScene(sceneId) {
    return this.factories.has(String(sceneId));
  }

  listScenes() {
    return Array.from(this.factories.keys());
  }

  async loadAllScenes() {
    if (this._loaded) return { loaded: this.loadedModules, errors: this.loadErrors };
    this._loaded = true;

    await Promise.all(
      SCENE_MODULES.map(async (entry) => {
        try {
          const mod = await import(entry.path);
          if (typeof mod.registerScenes === 'function') {
            mod.registerScenes(this);
          } else if (typeof mod.default === 'function' || (mod.default && typeof mod.default === 'object')) {
            this.register(entry.defaultId, mod.default);
          }
          // Support all named factory export conventions across @83-@87
          if (typeof mod.createOpeningScene === 'function') this.register(SCENE_IDS.OPENING, mod.createOpeningScene);
          if (typeof mod.createFastOpeningScene === 'function') this.register(SCENE_IDS.OPENING_FAST, mod.createFastOpeningScene);
          if (typeof mod.createPhase2Scene === 'function') this.register(SCENE_IDS.PHASE2, mod.createPhase2Scene);
          if (typeof mod.createPhase2FullScene === 'function') this.register(SCENE_IDS.PHASE2, mod.createPhase2FullScene);
          if (typeof mod.createPhase2FastScene === 'function') this.register(SCENE_IDS.PHASE2_FAST, mod.createPhase2FastScene);
          if (typeof mod.createPhase2ShortScene === 'function') this.register(SCENE_IDS.PHASE2_FAST, mod.createPhase2ShortScene);
          if (typeof mod.createEntranceScene === 'function') this.register(SCENE_IDS.ENTRANCE, mod.createEntranceScene);
          if (typeof mod.createEmployeeEntranceScene === 'function') this.register(SCENE_IDS.ENTRANCE, mod.createEmployeeEntranceScene);
          if (typeof mod.createFinisherScene === 'function') this.register(SCENE_IDS.FINISHER, mod.createFinisherScene);
          if (typeof mod.createLastBlowFinisherScene === 'function') this.register(SCENE_IDS.FINISHER, mod.createLastBlowFinisherScene);
          if (typeof mod.createVictoryScene === 'function') this.register(SCENE_IDS.VICTORY, mod.createVictoryScene);
          if (typeof mod.createDefeatScene === 'function') this.register(SCENE_IDS.DEFEAT, mod.createDefeatScene);

          this.loadedModules.push(entry.key);
        } catch (err) {
          const msg = err?.message || String(err);
          const isMissing = msg.includes('404') || msg.includes('Failed to fetch') || msg.includes('ERR_MODULE_NOT_FOUND');
          if (!isMissing) {
            this.loadErrors.push(`[cinematics:${entry.key}] ${msg}`);
            console.warn(`[CinematicDirector] Error loading ${entry.path} (keeping fallback):`, err);
          }
        }
      })
    );

    return { loaded: this.loadedModules, errors: this.loadErrors };
  }

  preloadAll() {
    return this.loadAllScenes();
  }

  /**
   * Play a directed scene by ID. Automatically picks full vs short Phase 2 based on
   * @17 progression.shouldPlayFullPhase2() / seenCinematics!
   *
   * Supports BOTH callback style (`play(id, payload, onComplete)` or `payload.onComplete`)
   * AND Promise style (`play(id, payload).then(result => ...)`).
   */
  play(sceneId, payload = {}, onComplete = null) {
    let resolvedId = String(sceneId || '').toLowerCase();
    if (resolvedId === 'phase2fast' || resolvedId === 'phase2_short') resolvedId = SCENE_IDS.PHASE2_FAST;
    if (resolvedId === 'phase2_full') resolvedId = SCENE_IDS.PHASE2;
    if (resolvedId === 'openingfast') resolvedId = SCENE_IDS.OPENING_FAST;

    // Auto-select brisk repeat Phase 2 once seen (honoring @17 alwaysFullPhase2 & payload.forceFull!)
    if (resolvedId === SCENE_IDS.PHASE2 && !payload?.forceFull) {
      const prog = this.sequencer.ctx.progression;
      const shouldFull =
        typeof prog?.shouldPlayFullPhase2 === 'function'
          ? prog.shouldPlayFullPhase2()
          : !this.sequencer.hasSeen('phase2_full') && !this.sequencer.hasSeen('phase2');
      if ((!shouldFull || payload?.forceShort) && this.factories.has(SCENE_IDS.PHASE2_FAST)) {
        resolvedId = SCENE_IDS.PHASE2_FAST;
      }
    }

    const cb = typeof onComplete === 'function' ? onComplete : (typeof payload?.onComplete === 'function' ? payload.onComplete : null);
    let resolvePromise = null;
    const promise = new Promise((resolve) => {
      resolvePromise = resolve;
    });
    const finishAll = (result) => {
      if (cb) {
        try {
          cb(result);
        } catch (err) {
          console.error('[CinematicDirector] onComplete error:', err);
        }
      }
      resolvePromise(result);
    };

    const factory = this.factories.get(resolvedId) || this._fallbacks[resolvedId];
    if (!factory) {
      finishAll({ sceneId: resolvedId, skipped: true, missing: true });
      return promise;
    }

    let sceneDef = null;
    try {
      const runCtx = createCinematicContext(this.sequencer.ctx, this.sequencer, payload);
      sceneDef = factory(payload, runCtx);
    } catch (err) {
      console.error(`[CinematicDirector] Factory failed for "${resolvedId}", using fallback:`, err);
      const fb = this._fallbacks[resolvedId];
      sceneDef = fb ? fb(payload) : null;
    }

    const started = this.sequencer.play(sceneDef, payload, finishAll);
    if (!started) {
      finishAll({ sceneId: resolvedId, skipped: true, missing: true });
    }
    return promise;
  }

  /**
   * Promise-returning convenience wrapper around play().
   */
  playAsync(sceneId, payload = {}) {
    return this.play(sceneId, payload);
  }

  getCurrentSceneId() {
    return this.sequencer.activeScene?.id ?? null;
  }

  // Named scene helpers
  playOpening(payload = {}, onComplete = null) { return this.play(SCENE_IDS.OPENING, payload, onComplete); }
  playPhase2(payload = {}, onComplete = null) { return this.play(SCENE_IDS.PHASE2, payload, onComplete); }
  playEntrance(payload = {}, onComplete = null) { return this.play(SCENE_IDS.ENTRANCE, payload, onComplete); }
  playFinisher(payload = {}, onComplete = null) { return this.play(SCENE_IDS.FINISHER, payload, onComplete); }
  playVictory(payload = {}, onComplete = null) { return this.play(SCENE_IDS.VICTORY, payload, onComplete); }
  playDefeat(payload = {}, onComplete = null) { return this.play(SCENE_IDS.DEFEAT, payload, onComplete); }

  update(dt, inputSnapshot = null) { return this.sequencer.update(dt, inputSnapshot); }
  skip() { return this.sequencer.skip(); }
  stop(opts) { return this.sequencer.stop(opts); }
  releaseHeldShot(blendOutSec = 0.25) { return this.sequencer.releaseHeldShot(blendOutSec); }
  abortForRematch(options = {}) { return this.sequencer.abortForRematch(options); }
  isPlaying() { return this.sequencer.isPlaying(); }
  getTimeScale() { return this.sequencer.getTimeScale(); }
  getTelemetry() { return this.sequencer.getTelemetry(); }
  hasSeen(key) { return this.sequencer.hasSeen(key); }
  markSeen(key) { return this.sequencer.markSeen(key); }
  resetSeen() { return this.sequencer.resetSeen(); }

  /**
   * Inspect URL params (?cinematic=... or ?scene=...) for instant QA/director preview.
   */
  getRequestedPreviewScene() {
    try {
      if (typeof window === 'undefined') return null;
      const params = new URLSearchParams(window.location.search);
      const raw = params.get('cinematic') || params.get('scene');
      if (!raw) return null;
      const key = raw.trim().toLowerCase();
      if (key === 'phase2fast' || key === 'phase2_fast' || key === 'phase2_short') return SCENE_IDS.PHASE2_FAST;
      if (key === 'phase2_full') return SCENE_IDS.PHASE2;
      if (key === 'openingfast' || key === 'opening_fast') return SCENE_IDS.OPENING_FAST;
      return key;
    } catch {
      return null;
    }
  }

  _exposeGlobalDebug() {
    if (typeof window === 'undefined') return;
    window.__CINEMATICS__ = {
      play: (sceneId, payload = {}) => this.playAsync(sceneId, payload),
      skip: () => this.skip(),
      stop: () => this.stop(),
      abortForRematch: (opts) => this.abortForRematch(opts),
      releaseHeldShot: (sec) => this.releaseHeldShot(sec),
      getState: () => this.sequencer.getDebugSnapshot(),
      listScenes: () => this.listScenes(),
      loadedModules: () => [...this.loadedModules],
      loadErrors: () => [...this.loadErrors],
      markSeen: (key) => this.markSeen(key),
      resetSeen: () => this.resetSeen(),
    };
  }

  dispose() {
    this.sequencer.dispose();
  }
}

export const CinematicsDirector = CinematicDirector;

export function createCinematicSequencer(ctx) {
  return new CinematicSequencer(ctx);
}

export function createCinematicDirector(ctx) {
  return new CinematicDirector(ctx);
}

export default CinematicSequencer;
