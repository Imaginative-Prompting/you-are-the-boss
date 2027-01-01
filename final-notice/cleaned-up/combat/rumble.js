// One short accent per event. The high-frequency motor marks clean cuts and
// catches. Slams and blows to the chair go to the heavy, low-frequency motor.
const preference = 'clean.halcyon.final-notice.rumble';
const ignore = () => {};

export function createRumble(state, subscribe) {
  state.rumble = true;
  state.rumbleSupported = false;
  try { state.rumble = localStorage.getItem(preference) !== 'off'; } catch {}
  let motor;
  let priority = 0;
  let until = 0;

  function pulse(duration, low, high, weight = 1) {
    if (!state.rumble || !state.pad || !motor || document.hidden) return;
    const now = performance.now();
    // Don't cut off an impact if a buffered move begins during the hit stop.
    if (weight < priority && now < until) return;
    priority = weight;
    until = now + duration * .75;
    try {
      motor.playEffect('dual-rumble', {
        duration, weakMagnitude: high, strongMagnitude: low
      })?.catch(ignore);
    } catch {} // Hardware can disappear between poll and strike.
  }
  function stop() {
    if (motor && priority) {
      try { motor.reset?.()?.catch(ignore); } catch {}
    }
    priority = until = 0;
  }
  subscribe('rumble', ({enabled}) => {
    state.rumble = !!enabled;
    try { localStorage.setItem(preference, enabled ? 'on' : 'off'); } catch {}
    if (enabled) pulse(80, .35, .45);
    else stop();
  });
  subscribe('mode', ({mode}) => {
    if (mode === 'pause' || mode === 'menu' || mode === 'enter') stop();
  });
  subscribe('charge', () => pulse(44, .13, .28));
  subscribe('release', ({move}) => {
    // The click acknowledges aim lock. It ends before the impact.
    if (move.slot === 1) pulse(85, .28, .09);
    else pulse(34, .02, .18);
  });
  subscribe('miss', ({target, reason}) => {
    if (target !== 'enemy') return;
    if (reason === 'block') pulse(55, .05, .86, 2);
    else if (reason === 'roll') pulse(28, .02, .16);
  });
  subscribe('hit', ({target, damage, grab, lethal}) => {
    if (lethal) pulse(265, .81, .69, 4);
    else if (target === 'boss') pulse(112, .51, .14, 2);
    else if (grab) pulse(130, .42, .63, 3);
    else if (damage >= 25) pulse(104, .57, .66, 3);
    else pulse(67, .22, .47, 3);
  });
  subscribe('phase', () => pulse(226, .69, .36, 4));

  return {
    setPad(gamepad) {
      motor = gamepad?.vibrationActuator;
      state.rumbleSupported = !!motor?.playEffect;
    },
    stop
  };
}
