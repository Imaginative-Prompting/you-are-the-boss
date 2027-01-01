// The live picture for the meeting UI. The director itself is a system (src/systems/livecam.js) and runs by itself;
// this is the handle the meeting holds. update() is a no-op on purpose.
import { LiveCam } from '../systems/livecam.js';
export function createLivecam(G) {
  if (!G.livecam && !G.headless) G.livecam = new LiveCam(G);
  const L = G.livecam;
  return {
    get texture() { return L?.texture || null; }, get material() { return L?.material || null; }, get label() { return L?.label || ''; }, get mode() { return L?.mode || 'off'; }, get dead() { return L?.dead || 0; },
    shot(name) { L?.want(name, 0, 5); }, screen(mesh) { L?.screens.push(mesh); }, set pip(r) { if (L) L.pip = r; }, get pip() { return L?.pip || null; }, update() {}, director: L,
  };
}
