// The sound of the CEO. Combat owns the clock, so hit stop, held inputs and
// cancelled attacks never leave a future impact scheduled on the audio clock.
import { banks, cues } from './blows/table.js';

const strikes = [
  ['cut'], ['stamp'], ['mail', 'reply'], ['recoil'],
  ['spin', 'spinoff'], ['safe', 'dividend'], ['wave', 'wave', 'wave'], ['squeeze'],
  ['split', 'cross'], ['collapse', 'pillars'], ['audit'], ['fork'],
  ['halo', 'outer', 'halo'], ['pen', 'pen', 'signature'],
  ['slide', 'slide', 'slide', 'deck'], ['pull', 'discharge']
];

// Pitch the advancing wave down and the inset rings up. Match the pan of the
// projector to the three beam headings, then make the return to centre audible.
const pitch = {
  6: [1.13, 1, .84], 12: [1, 1, 1.15], 13: [1.08, .93, 1], 14: [1, 1.08, 1.16, .93]
};
const detune = cents => 2 ** ((Math.random() * 2 - 1) * cents / 1200);

export function init(ctx, audio) {
  const { state } = ctx;
  const listeners = [];
  const on = (type, fn) => listeners.push(ctx.on(type, fn));
  const active = new Set();
  const loaded = [];
  const trim = [0, 0];
  for (const [index, [path, seconds]] of banks.entries()) {
    audio.load(path).then(buffer => {
      if (!buffer) return;
      loaded[index] = buffer;
      // Decoders that leave the LAME encoder delay intact report extra frames.
      if (buffer.duration > seconds + .021) trim[index] = 1105 / 48000;
    });
  }

  function play(name, gain, rate = 1, pan = 0) {
    if (!cues[name]) return;
    const [bank, offset, duration] = cues[name];
    const item = {};
    active.add(item);
    item.voice = audio.play(loaded[bank] || banks[bank][0], {
      gain, rate, pan, offset: offset + trim[bank], duration,
      end: () => active.delete(item)
    });
    return item.voice;
  }
  function stopAll(fade) {
    for (const item of active) item.voice.stop(fade);
  }
  function pan(point) {
    const camera = ctx.camera;
    if (!camera || !point) return 0;
    const right = camera.matrixWorld.elements;
    const dx = point.x - camera.position.x, dz = point.z - camera.position.z;
    return .76 * (right[0]*dx + right[2]*dz) / (1 + Math.hypot(dx, dz));
  }

  let windup, nextPulse = 0, ceremony, tension;
  on('attack', ({move}) => {
    nextPulse = 0;
    tension = null;
    const cue = move.charged ? 'hold' : 'ready';
    windup = play(cue + move.id, .38, detune(56), pan(state.boss));
  });
  on('charge', ({move}) => {
    windup?.stop(.07);
    windup = play('hold' + move.id, .47, detune(28), pan(state.boss));
  });
  on('release', ({move}) => {
    nextPulse = 1;
    windup?.stop(.084);
    play('go' + move.id, .51, detune(34), pan(state.boss));
  });
  on('strike', ({move, index = 0, hit = move.hits[index], zones = []}) => {
    const {id} = move;
    const last = index === move.hits.length - 1;
    const gain = last ? (hit.damage >= 28 ? .8 : .66) : .55;
    const position = hit.shape === 'spots' ? zones[0] : state.boss;
    const stereo = id === 14 ? [-.42, 0, .42, 0][index] : pan(position);
    const rate = pitch[id]?.[index] ?? 1;
    play(strikes[id]?.[index], gain, rate * detune(52), stereo);
    nextPulse = last ? 0 : index + 1;
  });

  // Contact has a separate material signature. In particular a close roll
  // gets a rush of air, a guard rings, and an out-of-range swing hits nothing.
  on('hit', ({target, damage, lethal, grab, punish}) => {
    if (target !== 'enemy') return;
    const p = pan(state.enemy);
    if (lethal) {
      play('sever', 1.05, .92, p * .45);
      return;
    }
    if (grab) play('latch', .9, detune(47), p);
    else if (damage >= 25) play('crush', .92, detune(73), p);
    else play('connect', .81, detune(78), p);
    if (punish === 'HEAL DENIED') play('deny', .47, 1, p);
    else if (punish && !state.boss.combo) {
      const weapon = punish === 'COUNTER HIT' || punish === 'OVERCOMMITTED' || punish === 'GUARD BROKEN';
      play(weapon ? 'intercept' + state.index : 'counter', weapon ? .43 : .34, 1, p);
    }
  });
  on('miss', ({target, reason}) => {
    if (target !== 'enemy') return;
    if (reason === 'block') play('block', .88, detune(22), pan(state.enemy));
    if (reason === 'roll') play('evaded', .37, detune(96), pan(state.enemy));
  });

  on('mode', ({mode, previousMode}) => {
    if (mode !== 'pause' && mode !== 'fight') tension = null;
    if (mode === 'transform') {
      nextPulse = 0;
      stopAll(.18);
      ceremony = play(state.modeDuration < 3 ? 'reload' : 'converge', .66);
    } else if (previousMode === 'transform') {
      ceremony?.stop(.14);
    } else if (mode === 'enter' || mode === 'menu' || mode === 'intro') {
      nextPulse = 0;
      stopAll(.07);
    }
  });
  on('phase', () => {
    if (state.mode !== 'transform' || state.modeTime < .5 * state.modeDuration) return;
    ceremony?.stop(.035);
    ceremony = play(state.modeDuration < 3 ? 'reveal' : 'awaken', 1);
  });

  function update() {
    if (state.mode !== 'fight') return;
    // Holding through the variant tell stretches the windup. The spring
    // clicks free at the player's chosen release time or the mechanical limit.
    const b = state.boss;
    if (b.delaying && !tension) {
      tension = play(state.phase === 2 ? 'charged' : 'ratchet', .26, 1, pan(b));
      windup?.source?.playbackRate.setTargetAtTime(.65, audio.ac.currentTime, .023);
    } else if (!b.delaying && tension) {
      tension.stop(.025);
      tension = null;
      if (b.move && !b.released) {
        play('trip', .26, state.phase === 2 ? 1.26 : 1, pan(b));
        windup?.source?.playbackRate.setTargetAtTime(1, audio.ac.currentTime, .029);
      }
    }
    // Only the first release emits an event. Follow the *visible* lock of
    // each subsequent volley, with room between rapid projector clicks.
    if (!nextPulse) return;
    const zone = state.zones[0];
    if (!zone || zone.index !== nextPulse || !zone.locked || zone.eta > .32) return;
    nextPulse = 0;
    const { id, hits } = zone.move;
    if (id === 5 || id === 15 || (id === 14 && zone.index < hits.length - 1)) return;
    if (zone.eta > .052) play('go' + id, .29, detune(68), pan(state.boss));
  }

  return {
    update,
    dispose() {
      listeners.forEach(remove => remove());
      stopAll(.025);
    }
  };
}
