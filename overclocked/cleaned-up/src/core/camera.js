/**
 * OVERCLOCKED: THE LAST ALL-HANDS
 * Dual-Camera System (`src/core/camera.js`) — Owner: Session 14 (@engine)
 *
 * Manages BOTH live 3D cameras:
 *  1. `gameplayCamera` (alias `mainCamera`): Behind-boss lock-on camera with
 *     Phase 1 rolly-chair momentum/drift feel, Phase 2 Silicon Seraph epic framing,
 *     anti-whip-pan close-quarters damping, Margit hold-to-delay tension zoom,
 *     10 dynamic attack framing profiles, squared-trauma directional shake,
 *     hitstop freeze-frame micro-punch, and Prism Penthouse anti-clipping.
 *  2. `broadcastCamera` (alias `jumbotronCamera`): Live WorkLink / Penthouse
 *     Jumbotron virtual cinema director (arena broadcast style) with 7 curated
 *     poster-quality shot archetypes, event-driven cutting, 180-deg continuity,
 *     and broadcast tally metadata for the WorkLink meeting shell.
 *
 * Also implements the locked cinematic override API for @82/@83 (`src/cinematics/`).
 *
 * Zero per-frame GC allocations in hot paths. Native ES Module (.js).
 */

import * as THREE from 'three';

// ---------------------------------------------------------------------------
// Constants (aligned with notes/ARCHITECTURE.md, arena-spec.md, combat-controls-charter.md)
// ---------------------------------------------------------------------------

export const CAMERA_DEFAULTS = Object.freeze({
  ARENA_RADIUS: 18.0,
  COMBAT_CAMERA_MAX_RADIUS: 16.9, // Strictly inside perimeter furniture ring (Exec Desk, Kitchen Oven, Elevator, Boardroom at R>=17.2m)!
  GLASS_WALL_RADIUS: 24.0,
  CAMERA_WALL_MARGIN: 0.95,
  CEILING_HEIGHT: 14.0,
  P2_CEILING_HEIGHT: 30.0,
  MIN_CAMERA_Y: 0.85,
  NEAR: 0.15,
  FAR: 650.0,
  MAIN_ASPECT: 16 / 9,
  BROADCAST_ASPECT: 16 / 9,
});

export const BROADCAST_SHOTS = Object.freeze({
  HERO_LOW_ANGLE: 'HERO_LOW_ANGLE',
  TWO_SHOT_SIDELINE: 'TWO_SHOT_SIDELINE',
  OVERHEAD_TACTICAL: 'OVERHEAD_TACTICAL',
  CHALLENGER_OTS: 'CHALLENGER_OTS',
  DRAMATIC_CLOSEUP: 'DRAMATIC_CLOSEUP',
  ORBIT_CRANE_SWEEP: 'ORBIT_CRANE_SWEEP',
  WEBCAM_DESK_FEED: 'WEBCAM_DESK_FEED',
});

const SHOT_META = Object.freeze({
  HERO_LOW_ANGLE: { camId: 'CAM 01', label: 'HERO LOW', baseFov: 44 },
  TWO_SHOT_SIDELINE: { camId: 'CAM 02', label: 'ARENA WIDE', baseFov: 46 },
  OVERHEAD_TACTICAL: { camId: 'CAM 03', label: 'GANTRY CRANE', baseFov: 52 },
  CHALLENGER_OTS: { camId: 'CAM 04', label: 'CHALLENGER POV', baseFov: 48 },
  DRAMATIC_CLOSEUP: { camId: 'CAM 05', label: 'TELEPHOTO CLOSE', baseFov: 34 },
  ORBIT_CRANE_SWEEP: { camId: 'CAM 06', label: 'PENTHOUSE DOLLY', baseFov: 48 },
  WEBCAM_DESK_FEED: { camId: 'CAM 07', label: 'EXEC CAM', baseFov: 40 },
});

// Phase 1 (Executive Rolly Chair: 1.71m tall) vs Phase 2 (Mercer, Overclocked Singularity: 5.14m span x 3.60m tall + hover)
// Calibrated directly against verified 3D renders (notes/qa/previews/boss-p1/p2-turnaround.png & S14 12-view framing audit)
const PHASE_FRAMING = Object.freeze({
  p1: {
    distance: 5.85,
    height: 2.75,
    shoulderRight: 0.52,
    fov: 53,
    bossFocusY: 1.42,
    targetFocusY: 1.20,
    targetWeight: 0.58,
    maxLookAheadDist: 10.0,
  },
  // Over his right shoulder and lower than he is tall: from straight behind, his body and six wings covered whoever
  // he was fighting (0-25 % of the employee in sight at 4-9 m; now 63-100 %, notes/polish/s23-view.mjs see fine).
  p2: {
    distance: 9.8,
    height: 3.0,
    shoulderRight: 4.0,
    fov: 61,
    bossFocusY: 2.50,
    targetFocusY: 1.30,
    targetWeight: 0.56,
    maxLookAheadDist: 13.0,
  },
});

// Dynamic attack framing profiles (windup -> active -> recovery deltas)
const ATTACK_PROFILES = Object.freeze({
  neutral: {
    windupDist: 0, windupHeight: 0, windupFov: 0,
    activeDist: 0, activeHeight: 0, activeFov: 0,
    broadcastHint: null, broadcastPriority: 0,
  },
  heavy_melee: {
    windupDist: -0.55, windupHeight: -0.15, windupFov: -2.2,
    activeDist: 0.95, activeHeight: 0.35, activeFov: 3.2,
    broadcastHint: BROADCAST_SHOTS.HERO_LOW_ANGLE, broadcastPriority: 1,
  },
  cleave: {
    windupDist: -0.35, windupHeight: 0.25, windupFov: -1.8,
    activeDist: 1.65, activeHeight: 0.85, activeFov: 4.2,
    broadcastHint: BROADCAST_SHOTS.TWO_SHOT_SIDELINE, broadcastPriority: 2,
  },
  wide_aoe: {
    windupDist: 1.2, windupHeight: 0.9, windupFov: 2.0,
    activeDist: 2.7, activeHeight: 2.0, activeFov: 5.5,
    broadcastHint: BROADCAST_SHOTS.OVERHEAD_TACTICAL, broadcastPriority: 2,
  },
  beam: {
    windupDist: -1.0, windupHeight: -0.35, windupFov: -4.0,
    activeDist: -0.65, activeHeight: -0.15, activeFov: 2.5,
    broadcastHint: BROADCAST_SHOTS.CHALLENGER_OTS, broadcastPriority: 2,
  },
  grab: {
    windupDist: -0.75, windupHeight: -0.25, windupFov: -3.2,
    activeDist: -1.15, activeHeight: -0.4, activeFov: 6.0,
    broadcastHint: BROADCAST_SHOTS.DRAMATIC_CLOSEUP, broadcastPriority: 3,
  },
  charge: {
    windupDist: -0.4, windupHeight: -0.2, windupFov: -2.0,
    activeDist: 1.1, activeHeight: -0.25, activeFov: 7.0,
    broadcastHint: BROADCAST_SHOTS.CHALLENGER_OTS, broadcastPriority: 2,
  },
  orbital: {
    windupDist: 0.8, windupHeight: 0.6, windupFov: 1.8,
    activeDist: 1.9, activeHeight: 1.35, activeFov: 3.8,
    broadcastHint: BROADCAST_SHOTS.HERO_LOW_ANGLE, broadcastPriority: 1,
  },
  ranged: {
    windupDist: -0.4, windupHeight: 0.1, windupFov: -1.5,
    activeDist: 0.3, activeHeight: 0.25, activeFov: 1.8,
    broadcastHint: BROADCAST_SHOTS.TWO_SHOT_SIDELINE, broadcastPriority: 1,
  },
  ultimate: {
    windupDist: 2.0, windupHeight: 1.6, windupFov: 3.5,
    activeDist: 4.2, activeHeight: 3.1, activeFov: 8.5,
    broadcastHint: BROADCAST_SHOTS.OVERHEAD_TACTICAL, broadcastPriority: 3,
  },
});

// ---------------------------------------------------------------------------
// Pure Math Utilities (allocation-free)
// ---------------------------------------------------------------------------

function clamp(v, min, max) {
  return v < min ? min : (v > max ? max : v);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(t) {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}

function dampFactor(lambda, dt) {
  return 1 - Math.exp(-lambda * dt);
}

function damp(current, target, lambda, dt) {
  return lerp(current, target, dampFactor(lambda, dt));
}

function wrapAngle(rad) {
  let a = (rad + Math.PI) % (Math.PI * 2);
  if (a < 0) a += Math.PI * 2;
  return a - Math.PI;
}

function dampAngle(current, target, lambda, dt, maxRate = Infinity) {
  const diff = wrapAngle(target - current);
  let step = diff * dampFactor(lambda, dt);
  if (maxRate < Infinity) {
    const cap = maxRate * dt;
    step = clamp(step, -cap, cap);
  }
  return wrapAngle(current + step);
}

function readVec3Into(src, out, fallbackX = 0, fallbackY = 0, fallbackZ = 0) {
  if (!src) {
    return out.set(fallbackX, fallbackY, fallbackZ);
  }
  if (Array.isArray(src)) {
    const x = Number.isFinite(src[0]) ? src[0] : fallbackX;
    const y = Number.isFinite(src[1]) ? src[1] : fallbackY;
    const z = Number.isFinite(src[2]) ? src[2] : fallbackZ;
    return out.set(x, y, z);
  }
  const x = Number.isFinite(src.x) ? src.x : fallbackX;
  const y = Number.isFinite(src.y) ? src.y : fallbackY;
  const z = Number.isFinite(src.z) ? src.z : fallbackZ;
  return out.set(x, y, z);
}

function inferAttackProfileKey(attack) {
  if (!attack) return 'neutral';
  if (typeof attack.cameraProfile === 'string' && ATTACK_PROFILES[attack.cameraProfile]) {
    return attack.cameraProfile;
  }
  const tag = `${attack.id || ''} ${attack.name || ''} ${attack.slot || ''} ${attack.type || ''}`
    .toLowerCase()
    .replace(/_/g, '-');
  if (!tag.trim()) return 'neutral';
  if (tag.includes('supernova') || tag.includes('quake') || tag.includes('ult')) return 'ultimate';
  if (tag.includes('grab') || tag.includes('pink-slip') || tag.includes('reorg')) return 'grab';
  if (tag.includes('halo') || tag.includes('orbital') || tag.includes('sawblade')) return 'orbital';
  if (tag.includes('laser') || tag.includes('skybeam') || tag.includes('prism') || tag.includes('beam')) return 'beam';
  if (tag.includes('drift') || tag.includes('blink') || tag.includes('charge') || tag.includes('bulldoze')) return 'charge';
  if (tag.includes('barrage') || tag.includes('missile') || tag.includes('meteor') || tag.includes('rack') || tag.includes('prison') || tag.includes('thermal') || tag.includes('hockey') || tag.includes('coolant')) {
    return 'wide_aoe';
  }
  if (tag.includes('cleave') || tag.includes('maelstrom') || tag.includes('judgment') || tag.includes('swivel') || tag.includes('frame-gen') || tag.includes('phantom')) {
    return 'cleave';
  }
  if (tag.includes('wafer') || tag.includes('discus') || tag.includes('ranged')) return 'ranged';
  if (tag.includes('oven') || tag.includes('slam') || tag.includes('heavy')) return 'heavy_melee';
  return 'neutral';
}

// ---------------------------------------------------------------------------
// CameraSystem Class
// ---------------------------------------------------------------------------

export class CameraSystem {
  constructor(options = {}) {
    const mainAspect = options.mainAspect || CAMERA_DEFAULTS.MAIN_ASPECT;
    const broadcastAspect = options.broadcastAspect || CAMERA_DEFAULTS.BROADCAST_ASPECT;

    // 1. Main behind-boss lock-on gameplay camera
    this.mainCamera = new THREE.PerspectiveCamera(
      PHASE_FRAMING.p1.fov,
      mainAspect,
      CAMERA_DEFAULTS.NEAR,
      CAMERA_DEFAULTS.FAR
    );
    this.mainCamera.name = 'GameplayCamera';
    this.gameplayCamera = this.mainCamera; // Canonical alias

    // 2. Live WorkLink / Penthouse Jumbotron broadcast camera
    this.broadcastCamera = new THREE.PerspectiveCamera(
      SHOT_META.TWO_SHOT_SIDELINE.baseFov,
      broadcastAspect,
      CAMERA_DEFAULTS.NEAR,
      CAMERA_DEFAULTS.FAR
    );
    this.broadcastCamera.name = 'BroadcastCamera';
    this.jumbotronCamera = this.broadcastCamera; // Canonical alias

    // Arena boundary settings: keep camera strictly inside the furniture-free combat envelope (R <= 16.9m)
    // so backing up to Exec Desk / Kitchen Oven / Elevator / Boardroom NEVER clips into furniture or logos!
    this._wallRadius = options.wallRadius || CAMERA_DEFAULTS.COMBAT_CAMERA_MAX_RADIUS;
    this._ceilingHeight = options.ceilingHeight || CAMERA_DEFAULTS.CEILING_HEIGHT;
    this._clampCallback = typeof options.clampPosition === 'function' ? options.clampPosition : null;

    // Persistent gameplay camera state
    this._time = 0;
    this._initialized = false;
    this._lockedOn = true;
    this._phaseBlend = 0; // 0 = P1, 1 = P2
    this._combatYaw = 0;  // Heading from boss -> employee (0 = +Z)
    this._manualYaw = 0;
    this._manualPitch = 0;
    this._manualIdleTimer = 0;
    this._userZoomOffset = 0;
    this._targetUserZoom = 0;
    this._manualYawSpeed = options.manualYawSpeed || 2.1;
    this._manualPitchSpeed = options.manualPitchSpeed || 1.4;

    this._mainPos = new THREE.Vector3(0, 3.3, -12.8);
    this._mainTarget = new THREE.Vector3(0, 1.4, 2.0);
    this._mainFov = PHASE_FRAMING.p1.fov;
    this._mainRoll = 0;
    this._smoothedWallPull = 1.0; // 1.0 = unoccluded full distance, <1 = pulled in by wall
    this._velLagOffset = new THREE.Vector3();
    this._atkDistOffset = 0;
    this._atkHeightOffset = 0;
    this._atkFovOffset = 0;
    this._cueFovOffset = 0;
    this._cueZoomBias = 0;
    this._cueDutchAngle = 0;
    this._holdTension = 0;
    this._recoilSink = 0;
    this._exhaustedFocus = 0;
    this._healCraneLift = 0;
    this._killCamTimer = 0;
    this._killCamDuration = 0.62;
    this._killCamDir = 1;
    this._blinkCatchupTimer = 0;
    this._prevBossPos = new THREE.Vector3(0, 0, -6);
    this._hasPrevBossPos = false;

    // Trauma & impact feel state
    this._trauma = 0;
    this._traumaFreq = 1.0;
    this._traumaShown = 0;
    this._shakeClock = 0;
    this._shakeScale = 1.0;
    this._fovKick = 0;
    this._kickVec = new THREE.Vector3();
    this._kickVel = new THREE.Vector3();
    this._hitstopTimer = 0;
    this._hitstopIntensity = 0;
    this._hitstopFovPunch = 0;
    this._hitstopActive = false;

    // Broadcast Director state (WorkLink / Jumbotron live feed)
    this._bShot = BROADCAST_SHOTS.TWO_SHOT_SIDELINE;
    this._bShotTimer = 0;
    this._bMinHold = 4.0;
    this._bMaxHold = 8.0;
    this._bPinnedShot = null;
    this._bPinnedTimer = 0;
    this._bManualMode = false;
    this._bCutFlash = 0;
    this._bFlankSign = 1; // 180-deg rule continuity side (+1 or -1)
    this._bDramaScore = 0;
    this._bOrbitAngle = 0.65;
    this._bPos = new THREE.Vector3(14.5, 4.8, 1.5);
    this._bTarget = new THREE.Vector3(0, 1.5, 1.0);
    this._bFov = SHOT_META.TWO_SHOT_SIDELINE.baseFov;
    this._bRoll = 0;
    this._bHardCutPending = true;
    this._bLastPhase = 1;
    this._bLastEmpId = null;

    // Cinematic override state (independent for main & broadcast, smooth blendIn / blendOut)
    this._cine = {
      active: false,
      reversing: false,
      blendTime: 0,
      blendDuration: 0,
      affectsMain: false,
      affectsBroadcast: false,
      // Target cinematic pose
      mainPos: new THREE.Vector3(),
      mainTarget: new THREE.Vector3(),
      mainFov: 50,
      mainRoll: 0,
      mainShake: 0,
      bPos: new THREE.Vector3(),
      bTarget: new THREE.Vector3(),
      bFov: 46,
      bRoll: 0,
      bShake: 0,
      // Snapshot pose at blend boundary (blendIn start or blendOut start)
      snapMainPos: new THREE.Vector3(),
      snapMainTarget: new THREE.Vector3(),
      snapMainFov: 54,
      snapMainRoll: 0,
      snapBPos: new THREE.Vector3(),
      snapBTarget: new THREE.Vector3(),
      snapBFov: 46,
      snapBRoll: 0,
    };

    // Pre-allocated scratch math objects (ZERO per-frame garbage collection)
    this._vBossPos = new THREE.Vector3();
    this._vBossVel = new THREE.Vector3();
    this._vEmpPos = new THREE.Vector3();
    this._vEmpVel = new THREE.Vector3();
    this._vToEmp = new THREE.Vector3();
    this._vForward = new THREE.Vector3();
    this._vRight = new THREE.Vector3();
    this._vUp = new THREE.Vector3(0, 1, 0);
    this._vDesiredPos = new THREE.Vector3();
    this._vDesiredTarget = new THREE.Vector3();
    this._vFinalPos = new THREE.Vector3();
    this._vFinalTarget = new THREE.Vector3();
    this._vShakeOffset = new THREE.Vector3();
    this._vBDesiredPos = new THREE.Vector3();
    this._vBDesiredTarget = new THREE.Vector3();
    this._vBFinalPos = new THREE.Vector3();
    this._vBFinalTarget = new THREE.Vector3();
    this._vMid = new THREE.Vector3();
    this._vScratchA = new THREE.Vector3();
    this._vScratchB = new THREE.Vector3();
    this._mLook = new THREE.Matrix4();
    this._qRoll = new THREE.Quaternion();
    this._qBase = new THREE.Quaternion();

    // Movement basis return cache (caller reads .forward/.right/.yaw)
    this._basis = {
      forward: { x: 0, z: 1 },
      right: { x: -1, z: 0 },
      yaw: 0,
    };
    this._projOut = { x: 0, y: 0, ndcX: 0, ndcY: 0, visible: false, distance: 0 };

    // Event bus unsubscribe handles
    this._unsubs = [];

    // Apply initial transforms
    this._applyToThreeCamera(this.mainCamera, this._mainPos, this._mainTarget, this._mainFov, 0);
    this._applyToThreeCamera(this.broadcastCamera, this._bPos, this._bTarget, this._bFov, 0);
  }

  // -------------------------------------------------------------------------
  // Public Configuration & Aspect Helpers
  // -------------------------------------------------------------------------

  setAspect(mainAspect, broadcastAspect) {
    if (Number.isFinite(mainAspect) && mainAspect > 0.1) {
      this.mainCamera.aspect = mainAspect;
      this.mainCamera.updateProjectionMatrix();
    }
    if (Number.isFinite(broadcastAspect) && broadcastAspect > 0.1) {
      this.broadcastCamera.aspect = broadcastAspect;
      this.broadcastCamera.updateProjectionMatrix();
    }
  }

  setViewportSize(width, height, broadcastWidth = 640, broadcastHeight = 360) {
    if (width > 0 && height > 0) {
      this.setAspect(width / height, broadcastWidth > 0 && broadcastHeight > 0 ? broadcastWidth / broadcastHeight : undefined);
    }
  }

  setCollisionClamp(fn) {
    this._clampCallback = typeof fn === 'function' ? fn : null;
  }

  setLockedOn(locked) {
    this._lockedOn = !!locked;
    if (this._lockedOn) {
      this._manualYaw = 0;
      this._manualPitch = 0;
    }
  }

  isLockedOn() {
    return this._lockedOn;
  }

  /**
   * Returns camera-relative horizontal basis vectors for intuitive boss movement.
   * Right vector is true screen-right (`forward x up`) in Three.js right-handed coords.
   */
  getMovementBasis() {
    this.mainCamera.getWorldDirection(this._vScratchA);
    this._vScratchA.y = 0;
    const lenSq = this._vScratchA.lengthSq();
    if (lenSq > 1e-6) {
      this._vScratchA.multiplyScalar(1 / Math.sqrt(lenSq));
    } else {
      this._vScratchA.set(Math.sin(this._combatYaw), 0, Math.cos(this._combatYaw));
    }
    // Screen-right in right-handed Y-up = forward x up = (-fz, 0, fx)
    const fx = this._vScratchA.x;
    const fz = this._vScratchA.z;
    this._basis.forward.x = fx;
    this._basis.forward.z = fz;
    this._basis.right.x = -fz;
    this._basis.right.z = fx;
    this._basis.yaw = Math.atan2(fx, fz);
    return this._basis;
  }

  /**
   * Projects a 3D world position onto normalized/pixel screen coords of mainCamera
   * (useful for diegetic employee overhead stamina bars, heal-intercept & roll-catch callouts).
   */
  projectToScreen(worldPos, viewportW = 1920, viewportH = 1080) {
    readVec3Into(worldPos, this._vScratchA, 0, 0, 0);
    const dist = this._vScratchA.distanceTo(this.mainCamera.position);
    this._vScratchA.project(this.mainCamera);
    const visible = this._vScratchA.z >= -1 && this._vScratchA.z <= 1;
    this._projOut.ndcX = this._vScratchA.x;
    this._projOut.ndcY = this._vScratchA.y;
    this._projOut.x = (this._vScratchA.x * 0.5 + 0.5) * viewportW;
    this._projOut.y = (-this._vScratchA.y * 0.5 + 0.5) * viewportH;
    this._projOut.visible = visible;
    this._projOut.distance = dist;
    return this._projOut;
  }

  // -------------------------------------------------------------------------
  // Exact Pose Computation (used by @83 Opening Scene for zero-snap handoff!)
  // -------------------------------------------------------------------------

  /**
   * Computes the exact neutral behind-boss gameplay camera pose for any
   * `(bossPos, targetPos, phase)` so Opening / Entrance cinematics land seamlessly.
   */
  computeGameplayPose(bossPos, targetPos, phase = 1) {
    const bPos = readVec3Into(bossPos, this._vScratchA, 0, 0, -6);
    const ePos = readVec3Into(targetPos, this._vScratchB, 0, 0, 8);
    const preset = phase >= 2 ? PHASE_FRAMING.p2 : PHASE_FRAMING.p1;

    const dx = ePos.x - bPos.x;
    const dz = ePos.z - bPos.z;
    const dist = Math.hypot(dx, dz);
    const yaw = dist > 0.05 ? Math.atan2(dx, dz) : 0;

    const fx = Math.sin(yaw);
    const fz = Math.cos(yaw);
    // Screen-right = forward x up = (-fz, 0, fx)
    const rx = -fz;
    const rz = fx;

    const camX = bPos.x - fx * preset.distance + rx * preset.shoulderRight;
    const camY = Math.max(CAMERA_DEFAULTS.MIN_CAMERA_Y, bPos.y + preset.height);
    const camZ = bPos.z - fz * preset.distance + rz * preset.shoulderRight;

    const clampedDist = Math.min(dist, preset.maxLookAheadDist);
    const effWeight = dist > 0.05 ? (clampedDist / dist) * preset.targetWeight : 0;
    const tX = lerp(bPos.x, ePos.x, effWeight);
    const tY = lerp(bPos.y + preset.bossFocusY, ePos.y + preset.targetFocusY, preset.targetWeight);
    const tZ = lerp(bPos.z, ePos.z, effWeight);

    // Clamp computed pose inside penthouse walls
    const posClamped = this._clampInsideArena(new THREE.Vector3(camX, camY, camZ), new THREE.Vector3(tX, tY, tZ), phase >= 2);

    return {
      pos: [posClamped.x, posClamped.y, posClamped.z],
      target: [tX, tY, tZ],
      fov: preset.fov,
      roll: 0,
    };
  }

  getMainPose() {
    return {
      pos: [this.mainCamera.position.x, this.mainCamera.position.y, this.mainCamera.position.z],
      target: [this._vFinalTarget.x, this._vFinalTarget.y, this._vFinalTarget.z],
      fov: this.mainCamera.fov,
      roll: this._mainRoll,
    };
  }

  getBroadcastPose() {
    return {
      pos: [this.broadcastCamera.position.x, this.broadcastCamera.position.y, this.broadcastCamera.position.z],
      target: [this._vBFinalTarget.x, this._vBFinalTarget.y, this._vBFinalTarget.z],
      fov: this.broadcastCamera.fov,
      roll: this._bRoll,
    };
  }

  getBroadcastMeta() {
    const meta = SHOT_META[this._bShot] || SHOT_META.TWO_SHOT_SIDELINE;
    return {
      shotType: this._bShot,
      camId: meta.camId,
      label: meta.label,
      broadcastMode: this._bManualMode ? 'MANUAL' : 'AUTO',
      cutFlash: this._bCutFlash,
      dramaScore: this._bDramaScore,
      cinematicOverride: this._cine.active && this._cine.affectsBroadcast,
      phase: this._phaseBlend > 0.5 ? 2 : 1,
    };
  }

  /**
   * Cycles the live WorkLink Jumbotron between AUTO DIRECTOR and all 7 cinema broadcast cams.
   * @param {number} step +1 next, -1 prev
   * @returns {object} updated getBroadcastMeta()
   */
  cycleBroadcastShot(step = 1) {
    const shots = Object.values(BROADCAST_SHOTS);
    if (!this._bManualMode) {
      this._bManualMode = true;
      const idx = shots.indexOf(this._bShot);
      const next = shots[(idx + (step >= 0 ? 1 : shots.length - 1)) % shots.length];
      this._switchBroadcastShot(next, true);
      return this.getBroadcastMeta();
    }
    const idx = shots.indexOf(this._bShot);
    const rawNext = idx + (step >= 0 ? 1 : -1);
    if (rawNext >= shots.length || rawNext < 0) {
      this._bManualMode = false;
      this._bPinnedShot = null;
      this._bPinnedTimer = 0;
      this._bCutFlash = 0.65;
      return this.getBroadcastMeta();
    }
    this._switchBroadcastShot(shots[rawNext], true);
    return this.getBroadcastMeta();
  }

  setAutoBroadcastDirector(enabled = true) {
    this._bManualMode = !enabled;
    if (enabled) {
      this._bPinnedShot = null;
      this._bPinnedTimer = 0;
    }
  }

  /**
   * Instantly snaps both cameras to the live gameplay & broadcast positions
   * without damping swoop (ideal for instant rematch / `?phase=2` / reset).
   */
  snapToGameplay(state = {}) {
    this._initialized = false;
    this._trauma = 0;
    this._fovKick = 0;
    this._kickVec.set(0, 0, 0);
    this._kickVel.set(0, 0, 0);
    this._velLagOffset.set(0, 0, 0);
    this._manualYaw = 0;
    this._manualPitch = 0;
    this._holdTension = 0;
    this._recoilSink = 0;
    this._killCamTimer = 0;
    this._blinkCatchupTimer = 0;
    this._hasPrevBossPos = false;
    this._hitstopTimer = 0;
    this._hitstopFovPunch = 0;
    this._cine.active = false;
    this._cine.reversing = false;
    this._bHardCutPending = true;
    this.update(1 / 60, state);
  }

  // -------------------------------------------------------------------------
  // Cinematic Override API (exact contract locked with @82 & @83)
  // -------------------------------------------------------------------------

  /**
   * Override main and/or broadcast camera from a cinematic sequencer.
   * Calling every frame smoothly tracks the updated pose without restarting blendIn.
   *
   * @param {{
   *   main?: { pos: any, target: any, fov?: number, roll?: number, shake?: number },
   *   broadcast?: { pos: any, target: any, fov?: number, roll?: number, shake?: number },
   *   blendIn?: number
   * }} spec
   */
  setCinematicOverride(spec) {
    if (!spec) return;
    const wasActive = this._cine.active && !this._cine.reversing;

    if (!wasActive) {
      // Snapshot current live poses for silky blendIn
      this._cine.snapMainPos.copy(this.mainCamera.position);
      this._cine.snapMainTarget.copy(this._vFinalTarget);
      this._cine.snapMainFov = this.mainCamera.fov;
      this._cine.snapMainRoll = this._mainRoll;

      this._cine.snapBPos.copy(this.broadcastCamera.position);
      this._cine.snapBTarget.copy(this._vBFinalTarget);
      this._cine.snapBFov = this.broadcastCamera.fov;
      this._cine.snapBRoll = this._bRoll;

      this._cine.blendDuration = Math.max(0, Number(spec.blendIn) || 0);
      this._cine.blendTime = 0;
    }

    this._cine.active = true;
    this._cine.reversing = false;

    if (spec.main) {
      this._cine.affectsMain = true;
      readVec3Into(spec.main.pos, this._cine.mainPos, this._mainPos.x, this._mainPos.y, this._mainPos.z);
      readVec3Into(spec.main.target, this._cine.mainTarget, this._mainTarget.x, this._mainTarget.y, this._mainTarget.z);
      if (Number.isFinite(spec.main.fov)) this._cine.mainFov = clamp(spec.main.fov, 15, 110);
      this._cine.mainRoll = Number.isFinite(spec.main.roll) ? spec.main.roll : 0;
      this._cine.mainShake = Math.max(0, Number(spec.main.shake) || 0);
    } else if (!wasActive) {
      this._cine.affectsMain = false;
    }

    if (spec.broadcast) {
      this._cine.affectsBroadcast = true;
      readVec3Into(spec.broadcast.pos, this._cine.bPos, this._bPos.x, this._bPos.y, this._bPos.z);
      readVec3Into(spec.broadcast.target, this._cine.bTarget, this._bTarget.x, this._bTarget.y, this._bTarget.z);
      if (Number.isFinite(spec.broadcast.fov)) this._cine.bFov = clamp(spec.broadcast.fov, 15, 110);
      this._cine.bRoll = Number.isFinite(spec.broadcast.roll) ? spec.broadcast.roll : 0;
      this._cine.bShake = Math.max(0, Number(spec.broadcast.shake) || 0);
    } else if (!wasActive) {
      this._cine.affectsBroadcast = false;
    }
  }

  /**
   * Releases cinematic control and blends cleanly back to live gameplay/broadcast.
   * @param {number} blendOutSec
   */
  releaseCinematicOverride(blendOutSec = 0.55) {
    if (!this._cine.active) return;
    const dur = Math.max(0, Number(blendOutSec) || 0);
    if (dur <= 0.001) {
      this._cine.active = false;
      this._cine.reversing = false;
      this._cine.affectsMain = false;
      this._cine.affectsBroadcast = false;
      return;
    }
    this._cine.snapMainPos.copy(this.mainCamera.position);
    this._cine.snapMainTarget.copy(this._vFinalTarget);
    this._cine.snapMainFov = this.mainCamera.fov;
    this._cine.snapMainRoll = this._mainRoll;

    this._cine.snapBPos.copy(this.broadcastCamera.position);
    this._cine.snapBTarget.copy(this._vBFinalTarget);
    this._cine.snapBFov = this.broadcastCamera.fov;
    this._cine.snapBRoll = this._bRoll;

    this._cine.reversing = true;
    this._cine.blendDuration = dur;
    this._cine.blendTime = 0;
  }

  /**
   * Force the WorkLink broadcast director onto a specific shot archetype.
   * Case-insensitive (accepts 'hero_low_angle' or 'HERO_LOW_ANGLE').
   */
  forceBroadcastShot(shotType, duration = 3.5, hardCut = true) {
    if (!shotType) return;
    const key = String(shotType).toUpperCase();
    if (!SHOT_META[key]) return;
    this._bPinnedShot = key;
    this._bPinnedTimer = Math.max(0.25, duration);
    if (this._bShot !== key) {
      this._bShot = key;
      this._bShotTimer = 0;
      this._bCutFlash = hardCut ? 1.0 : 0.0;
      this._bHardCutPending = hardCut;
    }
  }

  /** Alias used by CombatFeelDirector (@3) & attacks */
  requestBroadcastShot(shotType, duration = 2.4, hardCut = true) {
    this.forceBroadcastShot(shotType, duration, hardCut);
  }

  /**
   * Apply a batch of camera cues emitted by attacks (e.g., frame-gen combo or pink-slip grab).
   */
  applyCameraCues(cues) {
    if (!cues) return;
    const list = Array.isArray(cues) ? cues : [cues];
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      if (!c || typeof c !== 'object') continue;
      if (Number.isFinite(c.trauma) && c.trauma > 0) {
        this.addTrauma(c.trauma, { fovKick: c.fovKick, dir: c.dir, pos: c.pos, freq: c.freq });
      } else if (Number.isFinite(c.fovKick) && Math.abs(c.fovKick) > 1e-4) {
        this.addFovKick(c.fovKick);
      }
      const hint = c.broadcastCutHint || c.broadcastShot || c.shot;
      if (hint) {
        this.forceBroadcastShot(hint, Number(c.duration ?? 2.2), c.hardCut !== false);
      }
    }
  }

  // -------------------------------------------------------------------------
  // Trauma, Directional Recoil Kick, Hitstop & Combat Event Hooks
  // -------------------------------------------------------------------------

  /**
   * Adds squared trauma camera shake (`0..1`), optional directional impulse, and optional FOV kick.
   * Supports BOTH positional args `(amount, dirVec, freq, fovKick)` AND options object
   * `(amount, { fovKick, pos, dir, freq })` (used by CombatFeelDirector @3).
   */
  addTrauma(amount, dirOrOpts = null, freq = 1.0, fovKick = 0) {
    let dirVec = dirOrOpts;
    let resolvedFreq = freq;
    let resolvedFovKick = fovKick;
    let impactPos = null;

    if (
      dirOrOpts &&
      typeof dirOrOpts === 'object' &&
      !Array.isArray(dirOrOpts) &&
      !dirOrOpts.isVector3 &&
      ('fovKick' in dirOrOpts || 'pos' in dirOrOpts || 'dir' in dirOrOpts || 'freq' in dirOrOpts)
    ) {
      dirVec = dirOrOpts.dir || null;
      impactPos = dirOrOpts.pos || null;
      if (Number.isFinite(dirOrOpts.freq)) resolvedFreq = dirOrOpts.freq;
      if (Number.isFinite(dirOrOpts.fovKick)) resolvedFovKick = dirOrOpts.fovKick;
    }

    if (Number.isFinite(resolvedFovKick) && Math.abs(resolvedFovKick) > 1e-4) {
      this._fovKick = clamp(this._fovKick + resolvedFovKick, -8, 12);
    }
    if (!Number.isFinite(amount) || amount <= 0) return;
    this._trauma = clamp(this._trauma + amount, 0, 1);
    this._traumaFreq = lerp(this._traumaFreq, clamp(resolvedFreq, 0.4, 2.2), 0.5);
    if (dirVec) {
      readVec3Into(dirVec, this._vScratchA, 0, 0, 0);
      if (this._vScratchA.lengthSq() > 1e-6) {
        this._vScratchA.normalize().multiplyScalar(clamp(amount, 0.05, 1.0) * 1.45);
        this._kickVel.add(this._vScratchA);
      }
    } else if (impactPos) {
      // Derive directional recoil kick away from impact world point toward camera
      readVec3Into(impactPos, this._vScratchA, 0, 0, 0);
      this._vScratchA.subVectors(this._mainPos, this._vScratchA);
      this._vScratchA.y = 0;
      if (this._vScratchA.lengthSq() > 1e-4) {
        this._vScratchA.normalize().multiplyScalar(clamp(amount, 0.05, 1.0) * 0.95);
        this._kickVel.add(this._vScratchA);
      }
    }
  }

  addFovKick(deg) {
    if (!Number.isFinite(deg)) return;
    this._fovKick = clamp(this._fovKick + deg, -8, 12);
  }

  /**
   * Triggers a bone-crunching soulslike hitstop freeze-frame micro-punch.
   */
  triggerHitstopPunch(intensity = 1.0, duration = 0.085, dirVec = null) {
    const k = clamp(intensity, 0.2, 2.0);
    this._hitstopTimer = Math.max(this._hitstopTimer, clamp(duration, 0.03, 0.25));
    this._hitstopIntensity = Math.max(this._hitstopIntensity, k);
    this._hitstopFovPunch = -2.2 * k;
    this.addTrauma(0.28 * k, dirVec, 1.25);
  }

  /** Alias `(durationSec, intensity)` used by CombatFeelDirector (@3) */
  triggerHitstop(durationSec = 0.085, intensity = 0.85) {
    this.triggerHitstopPunch(intensity, durationSec);
  }

  /**
   * Reacts to structured combat events (aligned 1:1 with src/contracts/events.js EVENTS).
   */
  notifyEvent(type, payload = {}) {
    if (!type) return;
    const t = String(type).toLowerCase();

    // Direct FX commands from src/contracts/events.js
    if (t === 'fx:camera:trauma' || t === 'camera:trauma') {
      this.addTrauma(
        Number(payload.amount ?? 0.35),
        payload.dir || null,
        Number(payload.freq ?? 1.0),
        Number(payload.fovKick ?? 0)
      );
      return;
    }
    if (t === 'fx:hitstop' || t === 'camera:hitstop') {
      const dur = Number(payload.duration ?? 0.085);
      const inten = Number(payload.intensity ?? clamp(dur / 0.075, 0.55, 1.65));
      this.triggerHitstopPunch(inten, dur, payload.dir || null);
      return;
    }
    if (t === 'camera:broadcast_cue' && payload.shot) {
      this.forceBroadcastShot(payload.shot, Number(payload.duration ?? 3.0), payload.hardCut !== false);
      return;
    }

    // Employee hit outcomes (including Roll-Catch & Counter!)
    if (t === 'emp:hit') {
      const isRollCatch = Boolean(payload.isRollCatch) || payload.reason === 'ROLL_CATCH';
      const isCounter = Boolean(payload.isCounter);
      const dmg = Number(payload.damage) || 60;
      if (isRollCatch) {
        this.triggerHitstopPunch(1.38, 0.095, payload.dir);
        this.addFovKick(3.2);
        this._bumpDrama(0.8, BROADCAST_SHOTS.DRAMATIC_CLOSEUP, 3);
      } else if (isCounter || dmg >= 95) {
        this.triggerHitstopPunch(1.2, 0.085, payload.dir);
        this.addFovKick(2.0);
        this._bumpDrama(0.55, BROADCAST_SHOTS.HERO_LOW_ANGLE, 2);
      } else {
        this.triggerHitstopPunch(0.75, 0.048, payload.dir);
        this._bumpDrama(0.25, null, 0);
      }
      return;
    }

    if (t === 'emp:block') {
      if (payload.guardBroken) {
        this.triggerHitstopPunch(1.45, 0.115, payload.dir);
        this.addFovKick(3.5);
        this._bumpDrama(0.85, BROADCAST_SHOTS.DRAMATIC_CLOSEUP, 3);
      } else {
        this.addTrauma(0.14, payload.dir, 1.5);
      }
      return;
    }

    if (t === 'emp:parry' || t.includes('parr') || payload.reason === 'PARRIED') {
      this.triggerHitstopPunch(1.2, 0.095, payload.dir);
      this._recoilSink = Math.max(this._recoilSink, 0.7);
      this.addFovKick(-2.4);
      this._bumpDrama(0.85, BROADCAST_SHOTS.DRAMATIC_CLOSEUP, 3);
      return;
    }

    if (t === 'emp:heal:interrupted' || t.includes('heal_intercept') || payload.reason === 'HEAL_INTERCEPT') {
      this.triggerHitstopPunch(1.4, 0.115, payload.dir);
      this.addFovKick(3.8);
      this._bumpDrama(0.9, BROADCAST_SHOTS.DRAMATIC_CLOSEUP, 3);
      return;
    }

    if (t === 'emp:heal:start' || t === 'employee:heal') {
      this._bumpDrama(0.45, BROADCAST_SHOTS.CHALLENGER_OTS, 2);
      return;
    }

    if (t === 'emp:exhausted' || t.includes('exhaust')) {
      this._bumpDrama(0.7, BROADCAST_SHOTS.DRAMATIC_CLOSEUP, 2);
      return;
    }

    if (t === 'emp:dead' || t.includes('finisher') || t.includes('employee_defeated')) {
      this.triggerHitstopPunch(1.7, 0.18, payload.dir);
      this.addFovKick(4.5);
      // Trigger dramatic 0.62s slow-mo KO micro-orbit (yields cleanly if scene-fight-beats takes override)
      this._killCamTimer = this._killCamDuration;
      this._killCamDir = -this._killCamDir;
      this._bumpDrama(1.0, BROADCAST_SHOTS.DRAMATIC_CLOSEUP, 3);
      return;
    }

    // Boss combat & grab events
    if (t === 'boss:grab:connect' || t === 'boss:grab:slam' || t.includes('grab') || payload.reason === 'GRABBED') {
      const isSlam = t === 'boss:grab:slam';
      this.triggerHitstopPunch(isSlam ? 1.55 : 1.15, isSlam ? 0.12 : 0.08, payload.dir);
      this.addFovKick(isSlam ? 4.8 : -2.5);
      this._bumpDrama(0.95, BROADCAST_SHOTS.DRAMATIC_CLOSEUP, 3);
      return;
    }

    if (t === 'boss:attack:feint') {
      // Crisp feint swivel snap so mind-game baits feel snappy!
      this.addTrauma(0.11, null, 1.55, -1.1);
      return;
    }

    if (t === 'boss:attack:windup' || t === 'boss:attack:active' || t.includes('attack_start')) {
      const cue = payload.broadcastShot || payload.cameraCue;
      if (cue && SHOT_META[cue]) {
        this._bumpDrama(0.4, cue, Number(payload.priority ?? 2));
      } else {
        const prof = ATTACK_PROFILES[inferAttackProfileKey(payload.attack || { id: payload.attackId, slot: payload.slot })];
        if (prof.broadcastHint && prof.broadcastPriority >= 2) {
          this._bumpDrama(0.28, prof.broadcastHint, prof.broadcastPriority);
        }
      }
      if (t === 'boss:attack:active') {
        this.addFovKick(1.1);
      }
      return;
    }

    if (t === 'boss:hit' || t.includes('boss_damaged') || t.includes('player_hit')) {
      const dmg = Number(payload.damage) || 35;
      this.addTrauma(clamp(dmg / 135, 0.14, 0.5), payload.dir, 1.35, -0.8);
      this._bumpDrama(0.28, null, 0);
      return;
    }

    if (t === 'boss:staggered' || t.includes('poise_break') || t.includes('throttle')) {
      this.addTrauma(0.58, payload.dir, 0.7, -2.0);
      this._recoilSink = Math.max(this._recoilSink, 0.92);
      this._bumpDrama(0.75, BROADCAST_SHOTS.HERO_LOW_ANGLE, 2);
      return;
    }

    if (t === 'boss:phase2:start' || t === 'boss:phase2:done' || t.includes('phase2') || t.includes('phase_shift')) {
      this.addTrauma(0.92, null, 0.6, 5.5);
      this._bumpDrama(1.0, BROADCAST_SHOTS.HERO_LOW_ANGLE, 3);
      return;
    }

    if (t === 'boss:dead' || t === 'boss:defeated') {
      this.addTrauma(0.85, null, 0.55, -3.0);
      this._recoilSink = 1.0;
      this._bumpDrama(1.0, BROADCAST_SHOTS.WEBCAM_DESK_FEED, 3);
      return;
    }

    if (t === 'arena:prop:destroyed' || t === 'arena:interactive' || t.includes('prop_destroyed') || t.includes('oven_burst')) {
      const isInteractive = t === 'arena:interactive' || t.includes('oven_burst');
      this.addTrauma(isInteractive ? 0.62 : 0.3, payload.impulse || payload.dir, 0.85, isInteractive ? 3.5 : 0.6);
      this._bumpDrama(isInteractive ? 0.75 : 0.3, BROADCAST_SHOTS.OVERHEAD_TACTICAL, isInteractive ? 2 : 1);
      return;
    }

    if (t === 'wave:started') {
      this._bumpDrama(0.4, BROADCAST_SHOTS.ORBIT_CRANE_SWEEP, 2);
      return;
    }

    // Legacy fallbacks
    if (t.includes('roll_catch') || payload.reason === 'ROLL_CATCH') {
      this.triggerHitstopPunch(1.35, 0.095, payload.dir);
      this._bumpDrama(0.75, BROADCAST_SHOTS.DRAMATIC_CLOSEUP, 3);
    } else if (t.includes('guard_break') || payload.reason === 'GUARD_BREAK') {
      this.triggerHitstopPunch(1.45, 0.115, payload.dir);
      this._bumpDrama(0.85, BROADCAST_SHOTS.DRAMATIC_CLOSEUP, 3);
    } else if (t.includes('hit') || t.includes('impact')) {
      const heavy = Boolean(payload.heavy) || (Number(payload.damage) || 0) >= 65;
      this.triggerHitstopPunch(heavy ? 1.15 : 0.7, heavy ? 0.085 : 0.045, payload.dir);
      this._bumpDrama(heavy ? 0.45 : 0.2, null, 0);
    }
  }

  /**
   * Auto-subscribes to `src/sim/event-bus.js` using exact `src/contracts/events.js` EVENTS names.
   */
  attachEventBus(bus) {
    this.detachEventBus();
    if (!bus || typeof bus.on !== 'function') return;
    const events = [
      // Canonical src/contracts/events.js EVENTS
      'fx:camera:trauma',
      'fx:hitstop',
      'emp:hit',
      'emp:block',
      'emp:parry',
      'emp:exhausted',
      'emp:heal:start',
      'emp:heal:interrupted',
      'emp:dead',
      'boss:hit',
      'boss:staggered',
      'boss:dead',
      'boss:grab:connect',
      'boss:grab:slam',
      'boss:phase2:start',
      'boss:phase2:done',
      'boss:attack:windup',
      'boss:attack:active',
      'boss:attack:feint',
      'arena:prop:destroyed',
      'arena:interactive',
      'wave:started',
      // Additional/custom cue aliases
      'camera:trauma',
      'camera:hitstop',
      'camera:broadcast_cue',
      'boss:thermal_throttle',
      'arena:propDestroyed',
    ];
    for (const evtName of events) {
      const fn = (payload) => this.notifyEvent(evtName, payload || {});
      const unsub = bus.on(evtName, fn);
      if (typeof unsub === 'function') {
        this._unsubs.push(unsub);
      } else if (typeof bus.off === 'function') {
        this._unsubs.push(() => bus.off(evtName, fn));
      }
    }
  }

  detachEventBus() {
    for (const fn of this._unsubs) {
      try { fn(); } catch (_) { /* ignore */ }
    }
    this._unsubs.length = 0;
  }

  dispose() {
    this.detachEventBus();
  }

  // -------------------------------------------------------------------------
  // Main Per-Frame Update
  // -------------------------------------------------------------------------

  /**
   * Advances both cameras for the current rendered frame.
   *
   * @param {number} rawDt Seconds since last frame
   * @param {object} state Game state snapshot (tolerant of partial/missing fields)
   */
  update(rawDt, state = {}) {
    const dt = clamp(Number.isFinite(rawDt) && rawDt > 0 ? rawDt : 1 / 60, 1 / 240, 0.1);
    this._time += dt;

    // 1. Extract arena bounds (keep camera cleanly inside perimeter furniture ring at R <= 16.9m)
    const arena = state.arena || {};
    if (Number.isFinite(arena.cameraMaxRadius)) {
      this._wallRadius = Math.max(8, arena.cameraMaxRadius);
    } else if (Number.isFinite(arena.arenaRadius) || Number.isFinite(state.arenaRadius)) {
      const ar = Number.isFinite(arena.arenaRadius) ? arena.arenaRadius : state.arenaRadius;
      this._wallRadius = Math.max(8, ar - 1.1);
    }
    if (Number.isFinite(arena.ceilingHeight)) {
      this._ceilingHeight = arena.ceilingHeight;
    } else if (Number.isFinite(state.ceilingHeight)) {
      this._ceilingHeight = state.ceilingHeight;
    }

    // 2. Extract boss & employee state defensively (supports both .state and .actionState)
    const boss = state.boss || {};
    const emp = state.employee || (Array.isArray(state.employees) ? state.employees[0] : null) || state.target || null;
    const input = state.input || {};
    const sceneState = String(state.sceneState || state.gameState || state.mode || 'FIGHT').toUpperCase();

    readVec3Into(boss.pos || boss.position || [boss.x ?? 0, boss.y ?? 0, boss.z ?? -6], this._vBossPos, 0, 0, -6);
    readVec3Into(boss.vel || boss.velocity || [boss.vx ?? 0, boss.vy ?? 0, boss.vz ?? 0], this._vBossVel, 0, 0, 0);

    const empStateRaw = String((emp && (emp.state || emp.actionState)) || '').toUpperCase();
    const hasTarget = Boolean(emp) && emp.alive !== false && empStateRaw !== 'DEAD';
    if (emp) {
      readVec3Into(emp.pos || emp.position || [emp.x ?? 0, emp.y ?? 0, emp.z ?? 8], this._vEmpPos, 0, 0, 8);
      readVec3Into(emp.vel || emp.velocity || [emp.vx ?? 0, emp.vy ?? 0, emp.vz ?? 0], this._vEmpVel, 0, 0, 0);
    } else {
      // Fallback look target in front of boss facing
      const bYaw = Number.isFinite(boss.yaw) ? boss.yaw : 0;
      this._vEmpPos.set(
        this._vBossPos.x + Math.sin(bYaw) * 10,
        this._vBossPos.y,
        this._vBossPos.z + Math.cos(bYaw) * 10
      );
      this._vEmpVel.set(0, 0, 0);
    }

    const phase = (boss.phase === 2 || state.phase === 2) ? 2 : 1;
    const targetPhaseBlend = phase >= 2 ? 1 : 0;
    this._phaseBlend = !this._initialized
      ? targetPhaseBlend
      : damp(this._phaseBlend, targetPhaseBlend, 2.6, dt);

    const skylightOpen = Boolean(arena.skylightOpen) || this._phaseBlend > 0.35;

    // 3. Process optional camera input (aligned 1:1 with src/core/input.js InputFrame)
    if (input.lockTogglePressed || input.lockToggle) {
      // Soulslike ergonomics: if player nudged orbit while locked on, first press snaps cleanly back behind boss;
      // pressing again when already centered toggles free-orbit vs lock-on.
      if (this._lockedOn && (Math.abs(this._manualYaw) > 0.14 || Math.abs(this._manualPitch) > 0.12)) {
        this._manualYaw = 0;
        this._manualPitch = 0;
        this._manualIdleTimer = 0;
      } else {
        this._lockedOn = !this._lockedOn;
        if (this._lockedOn) {
          this._manualYaw = 0;
          this._manualPitch = 0;
        }
      }
    }
    if (input.cameraReset) {
      this._manualYaw = 0;
      this._manualPitch = 0;
      this._targetUserZoom = 0;
      this._manualIdleTimer = 0;
    }

    // Scroll wheel zoom (zoomDelta from input.js)
    const zoomDelta = Number.isFinite(input.zoomDelta) ? input.zoomDelta : 0;
    if (Math.abs(zoomDelta) > 1e-4) {
      const normZoom = Math.abs(zoomDelta) > 10 ? Math.sign(zoomDelta) * 0.45 : clamp(zoomDelta, -2, 2) * 0.45;
      this._targetUserZoom = clamp(this._targetUserZoom + normZoom, -1.6, 2.8);
    }
    this._userZoomOffset = damp(this._userZoomOffset, this._targetUserZoom, 8.0, dt);

    // Note: input.js cameraYawDelta/cameraPitchDelta are already pre-integrated radians for this frame!
    // Rate-based lookX/lookY (-1..1) multiply by dt as fallback.
    let dYaw = 0;
    let dPitch = 0;
    if (Number.isFinite(input.cameraYawDelta) && Math.abs(input.cameraYawDelta) > 1e-5) {
      dYaw = clamp(input.cameraYawDelta, -0.35, 0.35);
    } else if (Number.isFinite(input.lookX) && Math.abs(input.lookX) > 1e-4) {
      dYaw = -input.lookX * this._manualYawSpeed * dt;
    }
    if (Number.isFinite(input.cameraPitchDelta) && Math.abs(input.cameraPitchDelta) > 1e-5) {
      dPitch = -clamp(input.cameraPitchDelta, -0.25, 0.25);
    } else if (Number.isFinite(input.lookY) && Math.abs(input.lookY) > 1e-4) {
      dPitch = input.lookY * this._manualPitchSpeed * dt;
    }

    if (Math.abs(dYaw) > 1e-5 || Math.abs(dPitch) > 1e-5) {
      this._manualYaw += dYaw;
      this._manualPitch = clamp(this._manualPitch + dPitch, -0.26, 0.44);
      if (this._lockedOn) {
        this._manualYaw = clamp(this._manualYaw, -1.15, 1.15);
      } else {
        this._manualYaw = wrapAngle(this._manualYaw);
      }
      this._manualIdleTimer = 0;
    } else {
      this._manualIdleTimer += dt;
      if (this._lockedOn && this._manualIdleTimer > 1.05) {
        this._manualYaw = damp(this._manualYaw, 0, 3.2, dt);
        this._manualPitch = damp(this._manualPitch, 0, 3.2, dt);
      }
    }

    // 4. Advance trauma, directional recoil kick, and hitstop punch
    this._updateJuice(dt, state);

    // 5. Compute live gameplay behind-boss lock-on camera
    this._updateGameplayCamera(dt, boss, emp, hasTarget, skylightOpen);

    // 6. Compute live WorkLink jumbotron broadcast director camera
    this._updateBroadcastDirector(dt, boss, emp, hasTarget, phase, sceneState, skylightOpen);

    // 7. Apply cinematic override blending (if active) and finalize Three.js camera transforms
    this._applyFinalOutputs(dt);

    this._initialized = true;
  }

  // -------------------------------------------------------------------------
  // Internal: Gameplay Camera Solver
  // -------------------------------------------------------------------------

  _updateGameplayCamera(dt, boss, emp, hasTarget, skylightOpen) {
    const p = this._phaseBlend;
    const baseDist = lerp(PHASE_FRAMING.p1.distance, PHASE_FRAMING.p2.distance, p);
    const baseHeight = lerp(PHASE_FRAMING.p1.height, PHASE_FRAMING.p2.height, p);
    const baseShoulder = lerp(PHASE_FRAMING.p1.shoulderRight, PHASE_FRAMING.p2.shoulderRight, p);
    const baseFov = lerp(PHASE_FRAMING.p1.fov, PHASE_FRAMING.p2.fov, p);
    const bossFocusY = lerp(PHASE_FRAMING.p1.bossFocusY, PHASE_FRAMING.p2.bossFocusY, p);
    const targetFocusY = lerp(PHASE_FRAMING.p1.targetFocusY, PHASE_FRAMING.p2.targetFocusY, p);
    const targetWeight = lerp(PHASE_FRAMING.p1.targetWeight, PHASE_FRAMING.p2.targetWeight, p);
    const maxLookAheadDist = lerp(PHASE_FRAMING.p1.maxLookAheadDist, PHASE_FRAMING.p2.maxLookAheadDist, p);

    // Vector from boss to target on XZ plane
    this._vToEmp.set(
      this._vEmpPos.x - this._vBossPos.x,
      0,
      this._vEmpPos.z - this._vBossPos.z
    );
    const horizDist = this._vToEmp.length();

    // Anti-whip-pan yaw tracking:
    // Smoothly cap yaw speed when employee dashes very close to or through the boss!
    let desiredYaw = this._combatYaw;
    if (this._lockedOn && hasTarget && horizDist > 0.25) {
      desiredYaw = Math.atan2(this._vToEmp.x, this._vToEmp.z);
    } else if (!this._lockedOn) {
      desiredYaw = Number.isFinite(boss.yaw) ? boss.yaw : this._combatYaw;
    }

    if (!this._initialized) {
      this._combatYaw = desiredYaw;
    } else if (this._lockedOn) {
      // Scale angular responsiveness cleanly with separation distance
      const closeFactor = clamp((horizDist - 1.1) / 3.4, 0, 1);
      const yawLambda = lerp(2.6, 8.2, closeFactor);
      const maxYawRate = lerp(1.55, 4.8, closeFactor);
      this._combatYaw = dampAngle(this._combatYaw, desiredYaw, yawLambda, dt, maxYawRate);
    } else {
      this._combatYaw = dampAngle(this._combatYaw, desiredYaw, 1.8, dt, 2.4);
    }

    // Optical-fiber Blink / Teleport detection (P2 Bandwidth Blink & Singularity Grab):
    // If boss teleports >2.2m in a single frame, trigger snappy catchup + speed FOV stretch!
    if (this._hasPrevBossPos) {
      const jumpDist = this._vBossPos.distanceTo(this._prevBossPos);
      if (jumpDist > 2.2 && jumpDist < 32.0) {
        this._blinkCatchupTimer = 0.24;
        this.addFovKick(clamp(jumpDist * 0.55, 2.5, 5.5));
      }
    }
    this._prevBossPos.copy(this._vBossPos);
    this._hasPrevBossPos = true;
    if (this._blinkCatchupTimer > 0) {
      this._blinkCatchupTimer = Math.max(0, this._blinkCatchupTimer - dt);
    }
    if (this._killCamTimer > 0) {
      this._killCamTimer = Math.max(0, this._killCamTimer - dt);
    }
    // Dramatic slow-mo KO micro-orbit progress (0 -> 1 -> 0 bell curve)
    const killArc = this._killCamTimer > 0
      ? Math.sin((1 - this._killCamTimer / this._killCamDuration) * Math.PI)
      : 0;

    const viewYaw = wrapAngle(this._combatYaw + this._manualYaw + killArc * 0.24 * this._killCamDir);
    const fx = Math.sin(viewYaw);
    const fz = Math.cos(viewYaw);
    // True screen-right = forward x up = (-fz, 0, fx)
    const rx = -fz;
    const rz = fx;
    this._vForward.set(fx, 0, fz);
    this._vRight.set(rx, 0, rz);

    // Close-quarters tactical elevation (when employee circles right around the chair)
    const closeProximity = hasTarget ? clamp(1 - (horizDist - 1.4) / 3.2, 0, 1) : 0;
    const closeDistBoost = closeProximity * 1.25;
    const closeHeightBoost = closeProximity * 1.35;

    // Distant heal-retreat & Stamina-Exhausted punish-window framing assists
    const farDist = hasTarget ? clamp((horizDist - 13.0) / 12.0, 0, 1) : 0;
    const empStateStr = String((emp && (emp.state || emp.actionState)) || '').toUpperCase();
    const empHealing = Boolean(emp && (emp.healing || empStateStr.includes('HEAL')));
    const empExhausted = Boolean(emp && (emp.exhausted || empStateStr.includes('EXHAUST') || empStateStr.includes('GUARD_BROKEN')));
    this._exhaustedFocus = damp(this._exhaustedFocus, empExhausted ? 1 : 0, 6.5, dt);
    this._healCraneLift = damp(this._healCraneLift, empHealing ? 1 : 0, 5.0, dt);
    const healFocusBoost = this._healCraneLift * 0.09 + this._exhaustedFocus * 0.07;

    // Dynamic attack framing profile + Margit Hold-to-Delay tension compression + per-attack custom cameraCue
    const atk = boss.attack || boss.activeAttack || (boss.currentAttack && typeof boss.currentAttack === 'object' ? boss.currentAttack : null);
    const atkProfile = ATTACK_PROFILES[inferAttackProfileKey(atk || (boss.currentAttack ? { id: boss.currentAttack } : null))];
    const liveCue = (atk && (atk.cameraCue || (atk.custom && atk.custom.cameraCue))) || boss.cameraCue || null;
    this._cueFovOffset = damp(this._cueFovOffset, liveCue && Number.isFinite(liveCue.fovOffset) ? clamp(liveCue.fovOffset, -10, 12) : 0, 9.0, dt);
    this._cueZoomBias = damp(this._cueZoomBias, liveCue && Number.isFinite(liveCue.zoomBias) ? clamp(liveCue.zoomBias, -0.5, 0.6) : 0, 9.0, dt);
    this._cueDutchAngle = damp(this._cueDutchAngle, liveCue && Number.isFinite(liveCue.dutchAngle) ? clamp(liveCue.dutchAngle, -0.22, 0.22) : 0, 8.5, dt);
    const bossStateStr = String(boss.state || boss.actionState || '').toUpperCase();
    const atkPhase = String((atk && atk.phase) || '').toLowerCase();
    const isWindup = atkPhase === 'windup' || bossStateStr.includes('WINDUP');
    const isHold = Boolean(atk && (atk.holding || (Number(atk.delayHeldSec) || 0) > 0.08)) || bossStateStr === 'WINDUP_HOLD';
    const isActive = atkPhase === 'active' || bossStateStr === 'ACTIVE' || bossStateStr === 'ATTACK_ACTIVE';

    let targetAtkDist = 0;
    let targetAtkHeight = 0;
    let targetAtkFov = 0;

    if (isWindup || isHold) {
      targetAtkDist = atkProfile.windupDist;
      targetAtkHeight = atkProfile.windupHeight;
      targetAtkFov = atkProfile.windupFov;
    } else if (isActive) {
      targetAtkDist = atkProfile.activeDist;
      targetAtkHeight = atkProfile.activeHeight;
      targetAtkFov = atkProfile.activeFov;
    }

    // Margit hold-to-delay progressive tension zoom!
    this._holdTension = damp(this._holdTension, isHold ? 1 : 0, isHold ? 4.5 : 14.0, dt);
    targetAtkDist -= this._holdTension * 0.55;
    targetAtkFov -= this._holdTension * 2.6;

    // Spin-decoupled breathing pull (when boss does 360 chair tornado, camera does NOT spin!)
    const spinSpeed = Math.abs(Number(boss.chairSpinSpeed ?? boss.spinVelocity ?? 0));
    const spinBreath = clamp(spinSpeed / 12, 0, 1) * 0.65;

    this._atkDistOffset = damp(this._atkDistOffset, targetAtkDist + spinBreath, 5.5, dt);
    this._atkHeightOffset = damp(this._atkHeightOffset, targetAtkHeight, 5.5, dt);
    this._atkFovOffset = damp(this._atkFovOffset, targetAtkFov, 7.0, dt);

    // Kinetic chair / seraph velocity lag & drift roll banking
    const horizSpeed = Math.hypot(this._vBossVel.x, this._vBossVel.z);
    const speedFovBoost = clamp(horizSpeed * 0.42, 0, 5.5);
    const speedDistBoost = clamp(horizSpeed * 0.11, 0, 1.15);

    const lateralSpeed = this._vBossVel.x * rx + this._vBossVel.z * rz;
    const targetBankRoll = clamp(-lateralSpeed * 0.0068, -0.045, 0.045);

    // Thermal overclock / throttle / poise stagger feedback
    const heat = Number(boss.heat ?? 0);
    const overclockFov = heat >= 75 && heat < 100 ? 1.6 : 0;
    this._recoilSink = damp(this._recoilSink, 0, 4.5, dt);

    // Velocity lag offset (subtle heavy inertia behind chair/seraph motion)
    const targetLagX = -this._vBossVel.x * 0.075;
    const targetLagZ = -this._vBossVel.z * 0.075;
    this._velLagOffset.x = damp(this._velLagOffset.x, clamp(targetLagX, -0.65, 0.65), 6.0, dt);
    this._velLagOffset.z = damp(this._velLagOffset.z, clamp(targetLagZ, -0.65, 0.65), 6.0, dt);

    // Phase 2 subtle levitation hover breath
    const seraphHoverY = p * Math.sin(this._time * 1.9) * 0.055;

    // Combine distance, height, user zoom, attack cue zoomBias, KO push-in, heal crane lift, and manual pitch
    const totalDist = Math.max(
      3.5,
      (baseDist + this._userZoomOffset + closeDistBoost + speedDistBoost + this._atkDistOffset - killArc * 1.15) *
        (1 - this._cueZoomBias)
    );
    const pitchLift = Math.sin(this._manualPitch) * totalDist * 0.72;
    const pitchDistScale = Math.cos(this._manualPitch * 0.65);
    const totalHeight = Math.max(
      CAMERA_DEFAULTS.MIN_CAMERA_Y + 0.3,
      baseHeight +
        closeHeightBoost +
        this._healCraneLift * 0.55 +
        this._atkHeightOffset +
        pitchLift +
        seraphHoverY -
        this._recoilSink * 0.55 -
        killArc * 0.35
    );

    // Desired focus point: 65% Employee / 35% Boss (clamped look-ahead so Jett always frames heroically!)
    const clampedLookDist = Math.min(horizDist, maxLookAheadDist + farDist * 3.5);
    const effXZWeight = horizDist > 0.1
      ? clamp((clampedLookDist / horizDist) * (targetWeight + healFocusBoost), 0, 0.72)
      : 0;

    this._vDesiredTarget.set(
      lerp(this._vBossPos.x, this._vEmpPos.x, effXZWeight),
      lerp(this._vBossPos.y + bossFocusY, this._vEmpPos.y + targetFocusY, targetWeight + healFocusBoost * 0.5) - this._recoilSink * 0.25,
      lerp(this._vBossPos.z, this._vEmpPos.z, effXZWeight)
    );

    // Desired raw camera position behind boss
    const rawCamX = this._vBossPos.x - fx * totalDist * pitchDistScale + rx * baseShoulder + this._velLagOffset.x;
    const rawCamY = this._vBossPos.y + totalHeight;
    const rawCamZ = this._vBossPos.z - fz * totalDist * pitchDistScale + rz * baseShoulder + this._velLagOffset.z;
    this._vDesiredPos.set(rawCamX, rawCamY, rawCamZ);

    // Asymmetric wall anti-clipping pull (fast pull-in, silky pull-out)
    const wallClamped = this._computeWallPullFactor(this._vBossPos, this._vDesiredPos, skylightOpen);
    const pullLambda = wallClamped.factor < this._smoothedWallPull ? 26.0 : 4.2;
    this._smoothedWallPull = !this._initialized
      ? wallClamped.factor
      : damp(this._smoothedWallPull, wallClamped.factor, pullLambda, dt);

    if (this._smoothedWallPull < 0.999) {
      this._vDesiredPos.x = lerp(this._vBossPos.x, rawCamX, this._smoothedWallPull);
      this._vDesiredPos.z = lerp(this._vBossPos.z, rawCamZ, this._smoothedWallPull);
      // Slight elevation lift when pinched near the glass wall so Jett stays clear
      this._vDesiredPos.y += (1 - this._smoothedWallPull) * 1.45;
    }
    this._clampInsideArena(this._vDesiredPos, this._vDesiredTarget, skylightOpen);

    // Smooth critically-damped tracking into _mainPos / _mainTarget
    const desiredFov = clamp(
      baseFov +
        speedFovBoost +
        this._atkFovOffset +
        this._cueFovOffset +
        overclockFov +
        this._hitstopFovPunch +
        this._fovKick -
        this._exhaustedFocus * 2.0 -
        killArc * 3.4,
      40,
      78
    );

    if (!this._initialized) {
      this._mainPos.copy(this._vDesiredPos);
      this._mainTarget.copy(this._vDesiredTarget);
      this._mainFov = desiredFov;
      this._mainRoll = 0;
    } else {
      // Slightly freeze camera follow during hitstop for crunchier impact weight;
      // accelerate spring on optical-fiber Blink teleports so camera snaps right with Mercer!
      // (softly: ten blows in a row must not make the camera stop and go ten times)
      const followWant = this._hitstopActive ? 0.45 : (this._blinkCatchupTimer > 0 ? 2.3 : 1.0);
      this._followScale = damp(this._followScale ?? 1.0, followWant, 22.0, dt);
      const followScale = this._followScale;
      const posLambda = 9.5 * followScale;
      const tgtLambda = 13.0 * followScale;
      this._mainPos.x = damp(this._mainPos.x, this._vDesiredPos.x, posLambda, dt);
      this._mainPos.y = damp(this._mainPos.y, this._vDesiredPos.y, posLambda * 0.9, dt);
      this._mainPos.z = damp(this._mainPos.z, this._vDesiredPos.z, posLambda, dt);

      this._mainTarget.x = damp(this._mainTarget.x, this._vDesiredTarget.x, tgtLambda, dt);
      this._mainTarget.y = damp(this._mainTarget.y, this._vDesiredTarget.y, tgtLambda, dt);
      this._mainTarget.z = damp(this._mainTarget.z, this._vDesiredTarget.z, tgtLambda, dt);

      this._mainFov = damp(this._mainFov, desiredFov, 9.0, dt);
      const killDutch = killArc * 0.056 * this._killCamDir;
      this._mainRoll = damp(this._mainRoll, targetBankRoll + this._cueDutchAngle + killDutch, 7.5, dt);
    }
  }

  // -------------------------------------------------------------------------
  // Internal: Live WorkLink Jumbotron Broadcast Director
  // -------------------------------------------------------------------------

  _bumpDrama(amount, preferredShot = null, priority = 0) {
    this._bDramaScore = clamp(this._bDramaScore + amount, 0, 1.5);
    if (!preferredShot || !SHOT_META[preferredShot]) return;
    if (this._bPinnedTimer > 0) return;

    // Every cut changes the brightness of the small picture in the corner of the eye: none sooner than two seconds
    const canCut = (priority >= 3 && this._bShotTimer >= 2.0) || (priority >= 2 && this._bShotTimer >= 3.0) || this._bShotTimer >= this._bMinHold;
    if (canCut && preferredShot !== this._bShot) {
      this._switchBroadcastShot(preferredShot, true);
    }
  }

  _switchBroadcastShot(nextShot, hardCut = true) {
    if (!SHOT_META[nextShot]) return;
    // Smart interior flank choice on cuts: choose the side closer to arena center (0,0)
    // so broadcast shots near corners film FROM the open penthouse looking IN!
    const dx = this._vEmpPos.x - this._vBossPos.x;
    const dz = this._vEmpPos.z - this._vBossPos.z;
    const sep = Math.hypot(dx, dz);
    if (sep > 0.5) {
      const nx = -dz / sep;
      const nz = dx / sep;
      const midX = (this._vBossPos.x + this._vEmpPos.x) * 0.5;
      const midZ = (this._vBossPos.z + this._vEmpPos.z) * 0.5;
      const rPlus = Math.hypot(midX + nx * 10, midZ + nz * 10);
      const rMinus = Math.hypot(midX - nx * 10, midZ - nz * 10);
      // Only flip flank when the current flank would cram camera deep into perimeter furniture
      const currentR = this._bFlankSign > 0 ? rPlus : rMinus;
      const otherR = this._bFlankSign > 0 ? rMinus : rPlus;
      if (currentR > 16.5 && otherR + 3.0 < currentR) {
        this._bFlankSign = -this._bFlankSign;
      }
    }
    this._bShot = nextShot;
    this._bShotTimer = 0;
    this._bCutFlash = hardCut ? 1.0 : 0.0;
    this._bHardCutPending = hardCut;
  }

  _updateBroadcastDirector(dt, boss, emp, hasTarget, phase, sceneState, skylightOpen) {
    this._bShotTimer += dt;
    this._bCutFlash = Math.max(0, this._bCutFlash - dt * 6.5);
    this._bDramaScore = Math.max(0, this._bDramaScore - dt * 0.28);
    this._bOrbitAngle = wrapAngle(this._bOrbitAngle + dt * 0.22);

    if (this._bPinnedTimer > 0) {
      this._bPinnedTimer = Math.max(0, this._bPinnedTimer - dt);
      if (this._bPinnedTimer <= 0) this._bPinnedShot = null;
    }

    // Detect phase transition or new employee arrival automatically
    if (phase !== this._bLastPhase) {
      this._bLastPhase = phase;
      if (phase === 2 && this._bPinnedTimer <= 0) {
        this._switchBroadcastShot(BROADCAST_SHOTS.HERO_LOW_ANGLE, true);
      }
    }
    const empId = emp ? (emp.id || emp.name || null) : null;
    if (empId && empId !== this._bLastEmpId) {
      this._bLastEmpId = empId;
      if (this._bPinnedTimer <= 0 && sceneState.includes('ENTRANCE')) {
        this._switchBroadcastShot(BROADCAST_SHOTS.ORBIT_CRANE_SWEEP, true);
      }
    }

    // Auto-select broadcast shot when not pinned or in manual studio mode
    if (this._bPinnedTimer <= 0 && !this._bManualMode) {
      if (sceneState === 'MENU' || sceneState === 'BOOT') {
        if (this._bShot !== BROADCAST_SHOTS.ORBIT_CRANE_SWEEP) {
          this._switchBroadcastShot(BROADCAST_SHOTS.ORBIT_CRANE_SWEEP, false);
        }
      } else if (sceneState.includes('VICTORY') || sceneState.includes('DEFEAT')) {
        if (this._bShot !== BROADCAST_SHOTS.WEBCAM_DESK_FEED) {
          this._switchBroadcastShot(BROADCAST_SHOTS.WEBCAM_DESK_FEED, true);
        }
      } else {
        // Live combat director logic
        const atk = boss.attack || boss.activeAttack || (boss.currentAttack ? { id: boss.currentAttack } : null);
        const profile = ATTACK_PROFILES[inferAttackProfileKey(atk)];
        const explicitShot = atk && typeof atk.broadcastShot === 'string' && SHOT_META[atk.broadcastShot]
          ? atk.broadcastShot
          : null;
        const empState = String((emp && (emp.state || emp.actionState)) || '').toUpperCase();
        const empHealing = Boolean(emp && (emp.healing || empState.includes('HEAL')));
        const empExhausted = Boolean(emp && (emp.exhausted || empState.includes('EXHAUST')));

        if (empExhausted && this._bShotTimer > 3.0 && this._bShot !== BROADCAST_SHOTS.DRAMATIC_CLOSEUP) {
          this._switchBroadcastShot(BROADCAST_SHOTS.DRAMATIC_CLOSEUP, true);
        } else if (empHealing && this._bShotTimer > 3.0 && this._bShot !== BROADCAST_SHOTS.CHALLENGER_OTS) {
          this._switchBroadcastShot(BROADCAST_SHOTS.CHALLENGER_OTS, true);
        } else if (explicitShot && this._bShotTimer > 3.0 && this._bShot !== explicitShot) {
          this._switchBroadcastShot(explicitShot, true);
        } else if (profile.broadcastHint && profile.broadcastPriority >= 2 && this._bShotTimer > 3.6 && this._bShot !== profile.broadcastHint) {
          this._switchBroadcastShot(profile.broadcastHint, true);
        } else if (this._bShotTimer >= this._bMaxHold) {
          // Rotate gracefully through poster-worthy broadcast cameras while keeping 180-deg continuity
          const rotation = [
            BROADCAST_SHOTS.TWO_SHOT_SIDELINE,
            BROADCAST_SHOTS.HERO_LOW_ANGLE,
            BROADCAST_SHOTS.OVERHEAD_TACTICAL,
            BROADCAST_SHOTS.CHALLENGER_OTS,
            BROADCAST_SHOTS.ORBIT_CRANE_SWEEP,
          ];
          const idx = rotation.indexOf(this._bShot);
          const next = rotation[(idx + 1) % rotation.length];
          this._switchBroadcastShot(next, true);
        }
      }
    }

    // Solve geometry for the active broadcast shot
    this._solveBroadcastShotPose(boss, emp, hasTarget, phase, skylightOpen);

    // Apply either instant broadcast camera cut or silky cinema-rig tracking
    if (this._bHardCutPending || !this._initialized) {
      this._bPos.copy(this._vBDesiredPos);
      this._bTarget.copy(this._vBDesiredTarget);
      this._bFov = this._vBDesiredFov;
      this._bRoll = this._vBDesiredRoll;
      this._bHardCutPending = false;
    } else {
      this._bPos.x = damp(this._bPos.x, this._vBDesiredPos.x, 4.2, dt);
      this._bPos.y = damp(this._bPos.y, this._vBDesiredPos.y, 4.2, dt);
      this._bPos.z = damp(this._bPos.z, this._vBDesiredPos.z, 4.2, dt);

      this._bTarget.x = damp(this._bTarget.x, this._vBDesiredTarget.x, 6.8, dt);
      this._bTarget.y = damp(this._bTarget.y, this._vBDesiredTarget.y, 6.8, dt);
      this._bTarget.z = damp(this._bTarget.z, this._vBDesiredTarget.z, 6.8, dt);

      this._bFov = damp(this._bFov, this._vBDesiredFov, 5.0, dt);
      this._bRoll = damp(this._bRoll, this._vBDesiredRoll, 5.0, dt);
    }
  }

  _solveBroadcastShotPose(boss, emp, hasTarget, phase, skylightOpen) {
    const bPos = this._vBossPos;
    const ePos = this._vEmpPos;
    const bossH = phase >= 2 ? 2.45 : 1.55;
    const empH = 1.2;

    // Axis from Boss -> Employee
    let dx = ePos.x - bPos.x;
    let dz = ePos.z - bPos.z;
    let sep = Math.hypot(dx, dz);
    if (sep < 0.4) {
      const yaw = Number.isFinite(boss.yaw) ? boss.yaw : 0;
      dx = Math.sin(yaw);
      dz = Math.cos(yaw);
      sep = 4.0;
    } else {
      dx /= sep;
      dz /= sep;
    }

    // Perpendicular sideline vector obeying 180-deg continuity side (_bFlankSign)
    const sideX = -dz * this._bFlankSign;
    const sideZ = dx * this._bFlankSign;

    // Weighted midpoint (slightly favoring Jett Mercer's larger silhouette)
    this._vMid.set(
      lerp(bPos.x, ePos.x, 0.45),
      lerp(bPos.y + bossH * 0.85, ePos.y + empH, 0.45),
      lerp(bPos.z, ePos.z, 0.45)
    );

    const meta = SHOT_META[this._bShot] || SHOT_META.TWO_SHOT_SIDELINE;
    this._vBDesiredFov = meta.baseFov;
    this._vBDesiredRoll = 0;

    switch (this._bShot) {
      case BROADCAST_SHOTS.HERO_LOW_ANGLE: {
        // Low sweeping power shot looking UP at Jett Mercer (calibrated for 5.14m x 3.60m P2 wingspan!)
        const dist = phase >= 2 ? 10.4 : 6.4;
        const drift = Math.sin(this._time * 0.45) * 1.4;
        this._vBDesiredPos.set(
          bPos.x + dx * (dist * 0.72) + sideX * (dist * 0.68 + drift),
          bPos.y + (phase >= 2 ? 1.55 : 1.05),
          bPos.z + dz * (dist * 0.72) + sideZ * (dist * 0.68 + drift)
        );
        this._vBDesiredTarget.set(
          lerp(bPos.x, this._vMid.x, 0.25),
          bPos.y + (phase >= 2 ? 2.55 : 1.48),
          lerp(bPos.z, this._vMid.z, 0.25)
        );
        this._vBDesiredFov = phase >= 2 ? 50 : 42;
        this._vBDesiredRoll = -0.035 * this._bFlankSign;
        break;
      }

      case BROADCAST_SHOTS.OVERHEAD_TACTICAL: {
        // High sweeping gantry crane showing the entire Prism Penthouse light up!
        // Stays below P1 ceiling gantry ribs (Y <= 10.8m) and outside the central wafer chandelier (R >= 10.5m).
        const craneDist = clamp(12.2 + sep * 0.42, 12.5, 19.2);
        const craneY = skylightOpen ? 15.2 : 10.6;
        const sway = Math.sin(this._time * 0.35) * 2.4;
        this._vBDesiredPos.set(
          this._vMid.x + sideX * craneDist + dx * sway,
          craneY,
          this._vMid.z + sideZ * craneDist + dz * sway
        );
        // Push outward cleanly if crane accidentally passes through the central hanging chandelier cylinder (R < 7.2, Y > 8.2)
        const cRad = Math.hypot(this._vBDesiredPos.x, this._vBDesiredPos.z);
        if (!skylightOpen && cRad < 7.5 && this._vBDesiredPos.y > 8.0) {
          const push = 7.8 / Math.max(0.2, cRad);
          this._vBDesiredPos.x *= push;
          this._vBDesiredPos.z *= push;
        }
        this._vBDesiredTarget.set(this._vMid.x, 0.85, this._vMid.z);
        this._vBDesiredFov = 52;
        break;
      }

      case BROADCAST_SHOTS.CHALLENGER_OTS: {
        // Intense over-the-employee's-shoulder shot looking at the looming boss!
        const behindEmp = 3.8;
        const shoulderSide = 1.35;
        this._vBDesiredPos.set(
          ePos.x + dx * behindEmp + sideX * shoulderSide,
          ePos.y + 1.65,
          ePos.z + dz * behindEmp + sideZ * shoulderSide
        );
        this._vBDesiredTarget.set(
          lerp(bPos.x, ePos.x, 0.2),
          lerp(bPos.y + bossH, ePos.y + 1.25, 0.2),
          lerp(bPos.z, ePos.z, 0.2)
        );
        this._vBDesiredFov = 48;
        break;
      }

      case BROADCAST_SHOTS.DRAMATIC_CLOSEUP: {
        // Tight telephoto action lens with crisp cinema Dutch roll.
        // If combatants are close (Grab / Parry / Roll-Catch), frame BOTH tightly;
        // if far apart (>5.5m), lock hero telephoto cleanly onto Boss so nobody falls off-frame!
        if (sep <= 5.5) {
          const closeDist = clamp(sep * 1.15 + (phase >= 2 ? 4.2 : 2.8), phase >= 2 ? 7.4 : 4.8, 10.5);
          this._vBDesiredPos.set(
            this._vMid.x + sideX * closeDist + dx * 1.2,
            this._vMid.y + 0.55,
            this._vMid.z + sideZ * closeDist + dz * 1.2
          );
          this._vBDesiredTarget.copy(this._vMid);
          this._vBDesiredFov = 38;
        } else {
          const heroDist = phase >= 2 ? 9.4 : 5.4;
          const focusY = bPos.y + (phase >= 2 ? 2.4 : 1.45);
          this._vBDesiredPos.set(
            bPos.x + dx * (heroDist * 0.72) + sideX * (heroDist * 0.68),
            bPos.y + (phase >= 2 ? 2.25 : 1.55),
            bPos.z + dz * (heroDist * 0.72) + sideZ * (heroDist * 0.68)
          );
          this._vBDesiredTarget.set(
            lerp(bPos.x, ePos.x, 0.08),
            focusY,
            lerp(bPos.z, ePos.z, 0.08)
          );
          this._vBDesiredFov = phase >= 2 ? 40 : 34;
        }
        this._vBDesiredRoll = 0.048 * this._bFlankSign;
        break;
      }

      case BROADCAST_SHOTS.ORBIT_CRANE_SWEEP: {
        // Stately wide penthouse architectural orbit
        const r = phase >= 2 ? 17.5 : 15.2;
        const y = phase >= 2 ? 7.2 : 5.2;
        this._vBDesiredPos.set(
          Math.sin(this._bOrbitAngle) * r,
          y + Math.sin(this._time * 0.5) * 0.6,
          Math.cos(this._bOrbitAngle) * r
        );
        this._vBDesiredTarget.set(
          this._vMid.x * 0.6,
          lerp(1.7, 2.5, this._phaseBlend),
          this._vMid.z * 0.6
        );
        this._vBDesiredFov = 48;
        break;
      }

      case BROADCAST_SHOTS.WEBCAM_DESK_FEED: {
        // Executive webcam portrait facing the occupant of the chair (Victory / Defeat / Opening)
        const yaw = Number.isFinite(boss.yaw) ? boss.yaw : 0;
        const fwx = Math.sin(yaw);
        const fwz = Math.cos(yaw);
        this._vBDesiredPos.set(
          bPos.x + fwx * 3.1,
          bPos.y + 1.62,
          bPos.z + fwz * 3.1
        );
        this._vBDesiredTarget.set(bPos.x, bPos.y + 1.48, bPos.z);
        this._vBDesiredFov = 38;
        break;
      }

      case BROADCAST_SHOTS.TWO_SHOT_SIDELINE:
      default: {
        // Classic fighting-game arena broadcast sideline framing!
        // Auto-zooms based on Boss–Employee separation so both always stay cleanly framed.
        const dynamicDist = clamp(7.2 + sep * 0.78, 8.8, 19.0);
        const height = clamp(2.8 + sep * 0.14 + (phase >= 2 ? 1.1 : 0), 3.0, 6.8);
        this._vBDesiredPos.set(
          this._vMid.x + sideX * dynamicDist,
          height,
          this._vMid.z + sideZ * dynamicDist
        );
        this._vBDesiredTarget.copy(this._vMid);
        this._vBDesiredFov = clamp(44 + sep * 0.35, 44, 54);
        break;
      }
    }

    // Clamp broadcast camera strictly inside the penthouse & safely above perimeter furniture
    this._clampInsideArena(this._vBDesiredPos, this._vBDesiredTarget, skylightOpen);
    if (this._bShot !== BROADCAST_SHOTS.WEBCAM_DESK_FEED) {
      const bRad = Math.hypot(this._vBDesiredPos.x, this._vBDesiredPos.z);
      if (bRad > 15.8) {
        // Lift gently over perimeter desks/kitchen island/conference table so Jumbotron never clips behind props
        const furnitureClearY = lerp(2.2, 4.4, clamp((bRad - 15.8) / 5.5, 0, 1));
        if (this._vBDesiredPos.y < furnitureClearY) {
          this._vBDesiredPos.y = furnitureClearY;
        }
      }
    }
    const dxB = this._vBDesiredPos.x - bPos.x;
    const dzB = this._vBDesiredPos.z - bPos.z;
    const minBossClear = phase >= 2 ? 3.2 : 2.1;
    const distBSq = dxB * dxB + dzB * dzB;
    if (distBSq < minBossClear * minBossClear && this._bShot !== BROADCAST_SHOTS.WEBCAM_DESK_FEED) {
      const d = Math.max(0.01, Math.sqrt(distBSq));
      this._vBDesiredPos.x = bPos.x + (dxB / d) * minBossClear;
      this._vBDesiredPos.z = bPos.z + (dzB / d) * minBossClear;
    }
  }

  // -------------------------------------------------------------------------
  // Internal: Trauma Shake, Kick Spring & Hitstop Juice
  // -------------------------------------------------------------------------

  _updateJuice(dt, state) {
    // Hitstop timer (syncs with sim state.hitstop / state.hitstopRemaining if provided, or internal timer)
    const simHitstop = Number(state.hitstop ?? state.hitstopRemaining ?? (state.boss && state.boss.hitstop) ?? 0);
    if (this._hitstopTimer > 0) {
      this._hitstopTimer = Math.max(0, this._hitstopTimer - dt);
    }
    this._hitstopActive = this._hitstopTimer > 0 || simHitstop > 0.005;
    if (!this._hitstopActive) {
      this._hitstopIntensity = damp(this._hitstopIntensity, 0, 12.0, dt);
      this._hitstopFovPunch = damp(this._hitstopFovPunch, 0, 14.0, dt);
    }

    // Decay trauma & FOV kick smoothly
    this._trauma = Math.max(0, this._trauma - dt * 1.55);
    // The shake swells over about six pictures, and its clock never jumps when the next blow brings another frequency
    this._traumaShown = this._trauma > this._traumaShown ? Math.min(this._trauma, this._traumaShown + dt * 9) : this._trauma;
    this._shakeClock += dt * 17.0 * Math.min(1.25, this._traumaFreq);
    this._fovKick = damp(this._fovKick, 0, 9.5, dt);

    // Critically-damped directional recoil kick spring
    const springK = 140.0;
    const springD = 18.0;
    this._kickVel.x += (-springK * this._kickVec.x - springD * this._kickVel.x) * dt;
    this._kickVel.y += (-springK * this._kickVec.y - springD * this._kickVel.y) * dt;
    this._kickVel.z += (-springK * this._kickVec.z - springD * this._kickVel.z) * dt;
    this._kickVec.addScaledVector(this._kickVel, dt);
  }

  /** Settings > Camera shake: how strongly blows shake the camera in the fight (1 = as designed, 0 = still) */
  setShakeScale(scale) {
    const n = Number(scale);
    this._shakeScale = Number.isFinite(n) ? clamp(n, 0, 1.5) : 1.0;
  }

  _computeShake(trauma, extraShake, freq, outOffset, scale = 1) {
    const t2 = clamp(trauma * trauma + extraShake, 0, 1.35) * scale;
    if (t2 <= 1e-4) {
      outOffset.set(0, 0, 0);
      return 0;
    }
    // The fastest part swings 8 times a second (it was up to 30: the picture stood somewhere else every sixtieth)
    const time = this._shakeClock * freq;
    const nx = Math.sin(time * 1.13) * 0.6 + Math.sin(time * 2.41 + 1.3) * 0.4;
    const ny = Math.cos(time * 1.37 + 0.7) * 0.6 + Math.sin(time * 2.89 + 2.1) * 0.4;
    const nz = Math.sin(time * 0.97 + 2.4) * 0.5 + Math.cos(time * 2.11) * 0.5;
    const nr = Math.sin(time * 1.71 + 0.4) * 0.65 + Math.cos(time * 3.07) * 0.35;

    outOffset.set(nx * 0.3 * t2, ny * 0.24 * t2, nz * 0.16 * t2);
    return nr * 0.024 * t2; // roll in radians
  }

  // -------------------------------------------------------------------------
  // Internal: Penthouse Wall & Ceiling Anti-Clipping
  // -------------------------------------------------------------------------

  _computeWallPullFactor(origin, desired, skylightOpen) {
    const rMax = this._wallRadius;
    const rSq = desired.x * desired.x + desired.z * desired.z;
    let factor = 1.0;

    if (rSq > rMax * rMax) {
      // Solve exact ray-circle intersection from origin -> desired against R = rMax
      const dx = desired.x - origin.x;
      const dz = desired.z - origin.z;
      const a = dx * dx + dz * dz;
      if (a > 1e-5) {
        const b = 2 * (origin.x * dx + origin.z * dz);
        const c = origin.x * origin.x + origin.z * origin.z - rMax * rMax;
        const disc = b * b - 4 * a * c;
        if (disc >= 0) {
          const t = (-b + Math.sqrt(disc)) / (2 * a);
          factor = clamp(t, 0.28, 1.0);
        } else {
          factor = clamp(rMax / Math.sqrt(rSq), 0.28, 1.0);
        }
      }
    }

    const maxY = (skylightOpen ? CAMERA_DEFAULTS.P2_CEILING_HEIGHT : this._ceilingHeight) - 0.95;
    if (desired.y > maxY) {
      desired.y = maxY;
    }
    return { factor };
  }

  _clampInsideArena(pos, focus, skylightOpen) {
    const rMax = this._wallRadius;
    const r = Math.hypot(pos.x, pos.z);
    if (r > rMax) {
      const s = rMax / r;
      pos.x *= s;
      pos.z *= s;
    }
    const maxY = (skylightOpen ? CAMERA_DEFAULTS.P2_CEILING_HEIGHT : this._ceilingHeight) - 0.95;
    pos.y = clamp(pos.y, CAMERA_DEFAULTS.MIN_CAMERA_Y, maxY);

    if (this._clampCallback) {
      try {
        this._clampCallback(pos, focus);
      } catch (_) {
        // Never allow external clamp error to break rendering
      }
    }
    return pos;
  }

  // -------------------------------------------------------------------------
  // Internal: Finalize & Blend Cinematic Overrides onto Three.js Cameras
  // -------------------------------------------------------------------------

  _applyFinalOutputs(dt) {
    // 1. Live gameplay camera with shake + recoil kick + hitstop vibration
    const holdVib = this._holdTension * 0.035;
    const hitstopVib = this._hitstopActive ? 0.065 * this._hitstopIntensity : 0;
    const mainRollShake = this._computeShake(this._traumaShown, holdVib + hitstopVib, 1.0, this._vShakeOffset, this._shakeScale);

    this._vFinalPos.copy(this._mainPos).add(this._vShakeOffset).add(this._kickVec);
    this._vFinalTarget.copy(this._mainTarget).addScaledVector(this._vShakeOffset, 0.35);
    let finalMainFov = this._mainFov;
    let finalMainRoll = this._mainRoll + mainRollShake;

    // 2. Live broadcast camera (subtle dampened shake so WorkLink feed stays crisp!)
    const bRollShake = this._computeShake(this._traumaShown * 0.3, 0, 0.85, this._vShakeOffset, this._shakeScale);
    this._vBFinalPos.copy(this._bPos).addScaledVector(this._vShakeOffset, 0.45);
    this._vBFinalTarget.copy(this._bTarget).addScaledVector(this._vShakeOffset, 0.18);
    let finalBFov = this._bFov;
    let finalBRoll = this._bRoll + bRollShake * 0.5;

    // 3. Apply cinematic override if active
    if (this._cine.active) {
      this._cine.blendTime += dt;
      const alpha = this._cine.blendDuration > 1e-4
        ? smoothstep(this._cine.blendTime / this._cine.blendDuration)
        : 1.0;

      if (!this._cine.reversing) {
        // Blending IN or holding cinematic pose
        if (this._cine.affectsMain) {
          const cineShakeRoll = this._computeShake(0, this._cine.mainShake, 1.1, this._vShakeOffset);
          this._vScratchA.copy(this._cine.mainPos).add(this._vShakeOffset);
          this._vScratchB.copy(this._cine.mainTarget).addScaledVector(this._vShakeOffset, 0.35);

          this._vFinalPos.lerpVectors(this._cine.snapMainPos, this._vScratchA, alpha);
          this._vFinalTarget.lerpVectors(this._cine.snapMainTarget, this._vScratchB, alpha);
          finalMainFov = lerp(this._cine.snapMainFov, this._cine.mainFov, alpha);
          finalMainRoll = lerp(this._cine.snapMainRoll, this._cine.mainRoll + cineShakeRoll, alpha);
        }
        if (this._cine.affectsBroadcast) {
          const bCineShakeRoll = this._computeShake(0, this._cine.bShake, 1.0, this._vShakeOffset);
          this._vScratchA.copy(this._cine.bPos).add(this._vShakeOffset);
          this._vScratchB.copy(this._cine.bTarget).addScaledVector(this._vShakeOffset, 0.3);

          this._vBFinalPos.lerpVectors(this._cine.snapBPos, this._vScratchA, alpha);
          this._vBFinalTarget.lerpVectors(this._cine.snapBTarget, this._vScratchB, alpha);
          finalBFov = lerp(this._cine.snapBFov, this._cine.bFov, alpha);
          finalBRoll = lerp(this._cine.snapBRoll, this._cine.bRoll + bCineShakeRoll, alpha);
        }
      } else {
        // Blending OUT smoothly from cinematic snapshot -> live updating gameplay/broadcast pose!
        if (this._cine.affectsMain) {
          this._vFinalPos.lerpVectors(this._cine.snapMainPos, this._vFinalPos, alpha);
          this._vFinalTarget.lerpVectors(this._cine.snapMainTarget, this._vFinalTarget, alpha);
          finalMainFov = lerp(this._cine.snapMainFov, finalMainFov, alpha);
          finalMainRoll = lerp(this._cine.snapMainRoll, finalMainRoll, alpha);
        }
        if (this._cine.affectsBroadcast) {
          this._vBFinalPos.lerpVectors(this._cine.snapBPos, this._vBFinalPos, alpha);
          this._vBFinalTarget.lerpVectors(this._cine.snapBTarget, this._vBFinalTarget, alpha);
          finalBFov = lerp(this._cine.snapBFov, finalBFov, alpha);
          finalBRoll = lerp(this._cine.snapBRoll, finalBRoll, alpha);
        }
        if (alpha >= 1.0) {
          this._cine.active = false;
          this._cine.reversing = false;
          this._cine.affectsMain = false;
          this._cine.affectsBroadcast = false;
        }
      }
    }

    // 3.5 During the fight nothing is drawn that stands between the lens and an arm's length in front of it: a shard, a
    // rack or a shield there filled the whole picture for one or two pictures. Scenes keep the near plane for close-ups.
    let near = CAMERA_DEFAULTS.NEAR;
    if (!this._cine.active) {
      const toBoss = this._vFinalPos.distanceTo(this._vBossPos) - 1.6;
      const most = lerp(1.4, 2.3, this._phaseBlend);
      near = clamp(Math.min((toBoss - 1.0) * 0.4, this._vFinalPos.y * 0.6), CAMERA_DEFAULTS.NEAR, most);
    }
    if (Math.abs(this.mainCamera.near - near) > 0.02) {
      this.mainCamera.near = near;
      this.mainCamera.updateProjectionMatrix();
    }

    // 4. Write transforms to Three.js PerspectiveCameras
    this._applyToThreeCamera(this.mainCamera, this._vFinalPos, this._vFinalTarget, finalMainFov, finalMainRoll);
    this._applyToThreeCamera(this.broadcastCamera, this._vBFinalPos, this._vBFinalTarget, finalBFov, finalBRoll);
  }

  _applyToThreeCamera(cam, pos, target, fov, rollRad) {
    // Guard against degenerate pos === target (zero NaN guarantee)
    if (pos.distanceToSquared(target) < 1e-6) {
      target.set(pos.x, pos.y, pos.z + 1);
    }
    cam.position.copy(pos);
    this._mLook.lookAt(pos, target, this._vUp);
    this._qBase.setFromRotationMatrix(this._mLook);

    if (Math.abs(rollRad) > 1e-5) {
      this._qRoll.setFromAxisAngle(this._vScratchA.set(0, 0, 1), rollRad);
      this._qBase.multiply(this._qRoll);
    }
    cam.quaternion.copy(this._qBase);

    const safeFov = clamp(Number.isFinite(fov) ? fov : 54, 15, 110);
    if (Math.abs(cam.fov - safeFov) > 1e-3) {
      cam.fov = safeFov;
      cam.updateProjectionMatrix();
    }
    cam.updateMatrixWorld();
  }
}

export function createCameraSystem(options = {}) {
  return new CameraSystem(options);
}

export default CameraSystem;
