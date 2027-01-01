/**
 * src/core/step-input.js
 * One press = exactly one simulation step.
 *
 * The devices are read once per drawn picture, the fight steps 60 times a second. On a screen faster than 60 Hz many
 * pictures have no step at all: what was pressed in one of those waits here for the next step (it used to be lost,
 * every second press on a 120 Hz screen). On a slow computer one picture has several steps: only the first gets the
 * press. While a blow freezes the fight for a moment, the press waits until it goes on.
 */
const ATTACK_KEYS = ['attackSlot', 'directSlot', 'slot', 'requestedSlot', 'canonicalSlot', 'slotKey', 'slotId', 'gesture', 'attackIdOverride', 'directAttackId'];
const OTHER_KEYS = ['feintPressed', 'justReleased', 'holdReleaseRequested', 'releasedSlot', 'tauntPressed', 'organizerAction', 'lockTogglePressed', 'skipPressed', 'skipCinematic', 'rematchPressed', 'helpTogglePressed'];
const FLAGS = new Set(['feintPressed', 'justReleased', 'holdReleaseRequested', 'tauntPressed', 'lockTogglePressed', 'skipPressed', 'skipCinematic', 'rematchPressed', 'helpTogglePressed']);

export function createStepInput() {
  let waiting = null;

  return {
    /** Once per drawn picture, right after the devices were read. */
    offer(frame) {
      if (!frame) return;
      if (frame.feintPressed && waiting) for (const k of ATTACK_KEYS) delete waiting[k]; // a feint calls the swing off
      for (const k of ATTACK_KEYS) if (frame[k]) (waiting ||= {})[k] = frame[k];
      for (const k of OTHER_KEYS) if (frame[k]) (waiting ||= {})[k] = frame[k];
    },
    /** Once per simulation step. `frozen`: the fight stands still for a moment, keep the press for afterwards. */
    takeStepInput(frame, frozen = false) {
      const out = { ...frame, pausePressed: false }; // main.js has already dealt with pause
      for (const k of ATTACK_KEYS) out[k] = null;
      for (const k of OTHER_KEYS) out[k] = FLAGS.has(k) ? false : null;
      if (waiting && !frozen) {
        Object.assign(out, waiting);
        waiting = null;
      }
      return out;
    },
    clear() {
      waiting = null;
    },
  };
}
