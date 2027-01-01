/**
 * Employee Voices Entrypoint & Facade — OVERCLOCKED: THE LAST ALL-HANDS
 * Owned by Session 91 (@audio).
 * Re-exports EMP_VOICE_MANIFEST, EMP_VOICE_ACTORS, lookup helpers, and EmployeeVoiceDirector
 * so AudioManager (@88) and any caller importing `src/audio/employee-voices.js` gets the full API.
 */

export {
  EMP_VOICE_MANIFEST,
  EMP_VOICE_ACTORS,
  normalizeEmpVoiceId,
  getEmployeeVoiceById,
  getEmployeeVoiceCue,
  getEmployeePreloadList,
  getEmployeeVoiceStats,
} from "./voice-emp-manifest.js";

export {
  EmployeeVoiceDirector,
  employeeVoiceDirector,
  default,
} from "./employee-voice.js";
