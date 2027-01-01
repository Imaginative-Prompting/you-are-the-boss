// Location, set pieces and the sounds made by the meeting software.
export function init(ctx, audio) {
  const { ac } = audio;
  const state = ctx.state;
  const hooks = [];
  const on = (event, handler) => hooks.push(ctx.on(event, handler));
  const path = id => 'audio/scene/' + id + '.mp3';
  const sample = (id, gain, rate = 1, pan = 0, bus = 'fx') =>
    audio.play(path(id), {gain, rate, pan, bus});
  for (const id of ['tick', 'confirm', 'papers', 'lift']) audio.load(path(id));

  // Spatialize impacts by the horizontal basis of the actual shot. Keep the
  // image coherent through a sudden whip-pan instead of swapping channels.
  function pan({ x = 0, z = 0 }) {
    const camera = ctx.camera, right = camera.matrixWorld.elements;
    const dx = x - camera.position.x, dz = z - camera.position.z;
    return .8 * (right[0] * dx + right[2] * dz) / (1 + Math.hypot(dx, dz));
  }

  // Signature interface earcons derived from rising and falling fourths.
  function ping(frequency, duration, amplitude, delay = 0, slide = 1) {
    if (ac.state !== 'running') return;
    const tone = ac.createOscillator();
    const gain = ac.createGain();
    const start = ac.currentTime + delay;
    tone.frequency.setValueAtTime(frequency, start);
    tone.frequency.exponentialRampToValueAtTime(frequency * slide, start + duration);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(amplitude, start + .008);
    gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
    tone.connect(gain).connect(audio.ui);
    tone.onended = () => { tone.disconnect(); gain.disconnect(); };
    tone.start(start);
    tone.stop(start + duration);
  }
  function call(connected) {
    ping(connected ? 440 : 587, .25, .085, 0, 1.015);
    ping(connected ? 587 : 440, .33, .075, .096, .98);
  }
  // Tactical chat has a quiet two-tap cue to distinguish a read from banter.
  on('chat', ({tactical}) => {
    if (state.mode === 'intro') {
      ping(782, .16, .051, 0, 1.13);
    } else if (tactical && state.mode === 'fight') {
      ping(1174.66, .17, .062, 0, .94);
      ping(880, .23, .074, .068);
      sample('tick', .22, 1.14, .51, 'ui');
    }
  });
  // One hard mechanical click, followed by a small glassy flourish above
  // the impact. The last interval identifies which pairing just paid off.
  on('combo', ({combo}) => {
    const top = [880, 1046.5, 1174.7, 1318.5][combo.from] || 880;
    sample('confirm', .53, 1.67, 0, 'ui');
    ping(293.66, .24, .169, .024, 1.002);
    ping(587.33, .36, .105, .063);
    ping(top, .46, .09, .123, 1.001);
    ping(top * 2.01, .25, .021, .128);
  });
  let uiTime = -1;
  on('ui', ({action}) => {
    if (action === 'move') {
      if (ac.currentTime - uiTime < .052) return;
      sample('tick', .32, .96 + .09 * Math.random(), 0, 'ui');
    } else {
      sample(action === 'select' ? 'confirm' : 'tick', .38, action === 'select' ? 1.34 : .62, 0, 'ui');
      ping(action === 'select' ? 587 : 440, .19, .054, .014, action === 'select' ? 1.02 : .92);
    }
    uiTime = ac.currentTime;
  });
  let lastDesk = -2, lastGlass = -2;
  on('deskHit', data => {
    if (state.time - lastDesk < .34) return;
    lastDesk = state.time;
    sample('desk', .47, .82 + .3 * Math.random(), pan(data));
    sample('papers', .44, 1.13, pan(data));
  });
  on('glass', data => {
    if (state.time - lastGlass < .47) return;
    lastGlass = state.time;
    const blowout = data.severity === 2;
    sample('glass', blowout ? .53 : .26, (blowout ? .77 : 1.21) + Math.random() * .13, pan(data));
  });
  // The window contractor, executive desk, tiny rim lights and even the
  // pink slips under the chair are individually audible when disturbed.
  let lastLift = -1, lastPine = -2, lastPaper = -2;
  on('liftDamage', data => {
    if (state.time - lastLift < .42) return;
    lastLift = state.time;
    sample('sconce', .55, 1.06, pan(data));
    sample('glass', .24, 1.33, pan(data));
  });
  on('pineHit', ({tree}) => {
    if (state.time - lastPine < 1.23) return;
    lastPine = state.time;
    const a = [25,56,90,124,155][tree >> 1] * Math.PI / 180;
    const x = (tree % 2 ? -17 : 17) * Math.sin(a);
    sample('needles', .36, .83 + Math.random() * .24, pan({x,z:17*Math.cos(a)}));
  });
  on('paperTrail', point => {
    if (state.time - lastPaper < 1.05) return;
    lastPaper = state.time;
    sample('papers', .28, 1.55, pan(point));
  });
  on('dismissAll', () => {
    const p = pan({x:-1.55,z:16.28});
    sample('confirm', .57, .7, p);
    sample('papers', .56, .72, p);
  });
  on('contractor', point => {
    audio.play(path('drone'), {gain:.071, pan:pan(point), attack:.21});
    ping(1078, .16, .041, .12, 1.39);
  });
  on('softDelete', point => {
    sample('sconce', .32, .59, pan(point));
    ping(1174.66, .57, .07, .12, .082);
  });
  let falling;
  on('chandelier', data => {
    falling = {at:state.time + 1.07, data};
    audio.load(path('crystals'));
  });

  const ambience = audio.play(path('altitude'), {gain:.074, loop:true, attack:1.25});
  const scenes = {
    intro: [
      [0, () => call(true)],
      [.98, () => sample('papers', .3, .91, -.15)],
      [2.57, () => audio.play(path('typing'), {gain:.3, pan:.27, offset:1.13, duration:.52})],
      [4.63, () => audio.play(path('typing'), {gain:.2, pan:.48, offset:2.1, duration:.59})],
      [5, () => sample('papers', .27, 1.24, -.2)],
      [5.94, () => audio.play(path('typing'), {gain:.28, pan:.58, offset:.22, duration:.57})]
    ],
    enter: [
      [.03, () => sample('lift', .36, 1.44)],
      [1.43, () => sample('lift', .23, 1.13, -.07)]
    ],
    victory: [
      [1.76, () => ping(1190, .18, .043, 0, .24)],
      [1.92, () => call(false)],
      [1.96, () => sample('lift', .45, .91)]
    ],
    defeat: [
      [1.4, () => call(true)],
      [1.46, () => sample('papers', .4, 1.26)],
      [3.96, () => {
        sample('tick', .69, .73);
        ping(880, .31, .068, .005);
        ping(1764, .47, .037, .047);
        ping(2647, .66, .024, .085);
      }]
    ],
    win: [[2.75, () => call(false)]]
  };
  let cue = 0;
  on('mode', ({mode}) => {
    cue = 0;
    if (mode === 'enter' || mode === 'menu') falling = null;
    if (mode === 'pause') ping(440, .2, .052, 0, .74);
    if (mode === 'intro' || mode === 'enter') {
      if (mode === 'intro') audio.load(path('typing'));
      audio.load(path('glass'));
      audio.load(path('desk'));
    }
  });
  function update() {
    if (falling && state.time >= falling.at) {
      sample('crystals', .52, 1, pan(falling.data));
      falling = null;
    }
    const timeline = scenes[state.mode];
    while (timeline && cue < timeline.length && state.modeTime >= timeline[cue][0]) {
      const [start, play] = timeline[cue++];
      // Edited dialogue scenes advance by up to .35 s on a long frame.
      if (state.modeTime - start < .36) play();
    }
  }
  return {
    update,
    dispose() {
      ambience.stop();
      hooks.forEach(remove => remove());
    }
  };
}
