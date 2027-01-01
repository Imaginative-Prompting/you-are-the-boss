// Named looks: one place for the mood of every part of the game. applyLook(pipe, 'dusk', seconds)
// Each is only what differs from BASE. Tuned by S2.
const BASE = {
  exposure: 1.08, contrast: 1.1, saturation: 1.08, bloom: 0.42, bloomThreshold: 1.1, vignette: 0.8, grain: 0.045, aberration: 0.06,
  ao: 0.95, aoRadius: 0.75, reflect: 0.6, roughness: 0.05, sharpen: 0.2, warp: 0,
  shadowTint: [0.90, 0.97, 1.12], highTint: [1.06, 1.0, 0.93], aoTint: [0.05, 0.05, 0.09], vigColor: [0.10, 0.10, 0.17],
  dofFocus: 6, dofRange: 6, dofAmount: 0,
  shafts: 0.15, dust: 0.03, dustFar: 36, dustFall: 0.2, streak: 0.07,
};
export const LOOKS = {
  base: {},
  // title screen, opening call: cold screen light, black everywhere else
  lobby: { exposure: 0.95, saturation: 0.98, bloom: 0.55, shafts: 0.10, vignette: 1.0, shadowTint: [0.82, 0.96, 1.2], highTint: [1.02, 1.0, 0.98], grain: 0.055 },
  // first employees: the sun is still in the room
  dusk: { exposure: 0.84, contrast: 1.16, saturation: 1.02, highTint: [1.03, 1.0, 0.95], shadowTint: [0.80, 0.94, 1.26] },
  // middle of the run: sun gone, lamps and city
  night: { exposure: 1.22, saturation: 1.04, highTint: [1.05, 1.0, 0.93], shadowTint: [0.80, 0.94, 1.24], vignette: 0.9, bloom: 0.5 },
  // last one or two: almost only the screen and the moon
  last: { exposure: 1.26, saturation: 0.96, contrast: 1.12, highTint: [1.0, 1.0, 1.0], shadowTint: [0.76, 0.93, 1.3], vignette: 1.0, bloom: 0.55, grain: 0.06 },
  // the very last fight: the sun comes up again behind the towers
  dawn: { exposure: 0.86, contrast: 1.16, saturation: 1.04, highTint: [1.05, 0.99, 0.96], shadowTint: [0.78, 0.92, 1.30], vignette: 0.95, bloom: 0.45, shafts: 0.2 },
  // the instant of the blue screen
  bsod: { exposure: 1.0, saturation: 1.25, contrast: 1.0, bloom: 0.5, shadowTint: [0.85, 0.95, 1.3], highTint: [0.97, 1.0, 1.08], aberration: 0.8, vignette: 0.5, grain: 0.08 },
  // phase 2: inside the operating system
  os: { exposure: 1.08, saturation: 1.16, contrast: 1.12, bloom: 0.42, shadowTint: [0.80, 0.92, 1.28], highTint: [0.98, 1.0, 1.05], aberration: 0.10, reflect: 0.85, vigColor: [0.05, 0.07, 0.24], aoTint: [0.03, 0.04, 0.14] },
  osRage: { exposure: 1.1, saturation: 1.2, contrast: 1.16, bloom: 0.5, shadowTint: [0.80, 0.86, 1.3], highTint: [1.06, 0.98, 1.02], aberration: 0.18, reflect: 0.85, vigColor: [0.16, 0.04, 0.18] },
  // you've been replaced
  lose: { exposure: 0.88, saturation: 0.6, contrast: 1.14, bloom: 0.5, vignette: 1.15, grain: 0.07, shadowTint: [0.86, 0.96, 1.1], highTint: [1.03, 1.0, 0.95] },
  // alone in the office
  win: { exposure: 0.9, saturation: 0.94, contrast: 1.12, bloom: 0.5, shafts: 0.2, vignette: 1.05, grain: 0.06, shadowTint: [0.76, 0.92, 1.3], highTint: [1.02, 1.0, 0.97] },
};
export let currentLook = 'base';
export function applyLook(pipe, name, seconds = 1.2) {
  if (!pipe) return;
  const goal = { ...BASE, ...(LOOKS[name] || {}) };
  currentLook = name;
  if (seconds <= 0) pipe.set(goal); else pipe.to(goal, seconds);
}
/** the look of the ordinary fight: gets darker with everyone who's gone (k = 0..1 through the run), or the OS in phase 2 */
export function fightLook(k, phase, bossHp = 1) {
  if (phase === 2) return bossHp < 0.2 ? 'osRage' : 'os';
  return k < 0.4 ? 'dusk' : k < 0.78 ? 'night' : k < 0.94 ? 'last' : 'dawn';
}
