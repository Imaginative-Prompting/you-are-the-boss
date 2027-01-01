/**
 * OVERCLOCKED: THE LAST ALL-HANDS
 * src/cinematics/index.js
 * Owner: @82 (Lead: Cinematics & Directed Scenes)
 *
 * Single fault-tolerant Cinematics Department entrypoint & scene registry facade.
 * Native ES Module (.js).
 */

export {
  SCENE_IDS,
  DEFAULT_LANDMARKS,
  EASE,
  EASINGS,
  clamp,
  lerp,
  smoothstep,
  lerpAngle,
  resolveEase,
  applyEase,
  toVec3,
  resolveVec3,
  resolvePoint,
  lerpVec3,
  addVec3,
  subVec3,
  scaleVec3,
  lenVec3,
  normalizeVec3,
  crossVec3,
  catmullRom3,
  catmullRomVec3,
  lerpColorHex,
  sampleScalarTrack,
  evaluateScalarTrack,
  evaluateObjectTrack,
  evaluateFlashTrack,
  sampleCameraTrack,
  evaluateCameraTrack,
  createCinematicContext,
  CinematicSequencer,
  CinematicDirector,
  CinematicsDirector,
  createCinematicSequencer,
  createCinematicDirector,
} from './sequencer.js';

import { createCinematicDirector } from './sequencer.js';
export { CinematicsRuntimeBridge, createCinematicsBridge } from './runtime-bridge.js';

/**
 * Convenience bootstrap for src/main.js: creates director & preloads all available scenes
 * (with automatic built-in fallbacks for any scene still WIP).
 */
export async function initCinematics(ctx = {}) {
  const director = createCinematicDirector(ctx);
  await director.loadAllScenes();
  return director;
}

export default initCinematics;
