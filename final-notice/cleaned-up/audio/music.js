// Original score in D minor. Each track has a different entry point in the
// arrangement so successive short duels don't replay the first four bars.
const floorMusic = [
  ['hostile',  'hostile2', 'review',   'review2', 'hostile3', 'review3',  'founder',  'founder3'],
  ['hostile2', 'review',   'hostile3', 'hostile', 'review3',  'review2',  'founder2', 'founder4'],
  ['review',   'hostile3', 'hostile',  'review3', 'review2',  'hostile2', 'founder3', 'founder'],
  ['hostile3', 'hostile',  'hostile2', 'review2', 'review',   'review3',  'founder4', 'founder2']
];

function battle(state) {
  const { index, phase, run } = state;
  if (phase === 2) {
    if (index === 7) return 'last';
    return index === 6 || index === 4 || index === 2 ? 'spire' : 'cloud';
  }
  return floorMusic[(Math.max(run || 1, 1) - 1) % floorMusic.length][index] || 'hostile';
}

const overtime = state => state.roster?.[state.index]?.variant?.id === 'overtime';
const downbeat = {
  hostile: 0, hostile2: .158, hostile3: .125,
  review: 0, review2: .16, review3: .136,
  founder: 0, founder2: .135, founder3: .17, founder4: .143
};
const url = track => 'audio/score/' + track + '.mp3';
// Sixteen bars, but these three files end a fraction of a beat early and open
// on silence. They repeat from the fifth bar, on the beat and without a gap.
const sixteenBars = { hostile: 16 * 240 / 132, review: 16 * 240 / 132, founder: 16 * 240 / 144 };
// Brass-tube lift chime, voiced from a single A4. The first two notes
// announce the doors, the interval at the end identifies the challenger.
const arrivals = [
  [74, 69, 65], [74, 69, 72], [74, 69, 67], [74, 69, 76],
  [74, 69, 70], [74, 69, 62], [74, 69, 73], [74, 69, 81]
];

export function init(ctx, audio) {
  const { ac } = audio;
  const s = ctx.state;
  let sequence = 0, upcoming, current, clock;
  const chimes = [];
  const files = new Map();
  audio.load(url('lift'));

  // Even on a local server without cache headers, fetch a piece only once.
  // Compressed tracks stay below 10 MB together.
  function file(track) {
    if (!files.has(track)) {
      const pending = fetch(url(track)).then(response => {
        if (!response.ok) throw Error(String(response.status));
        return response.arrayBuffer();
      });
      files.set(track, pending);
    }
    return files.get(track);
  }

  // Twelve bars back from the last audible sample is the same place in the
  // phrase. Blend the splice into the sound that leads up to it.
  function repeat(track, buffer) {
    const rate = buffer.sampleRate, blend = Math.round(.016 * rate);
    const left = buffer.getChannelData(0);
    let end = buffer.length - 1;
    while (end > buffer.length - .08 * rate && Math.abs(left[end]) < .004) end--;
    const start = end - Math.round(.75 * sixteenBars[track] * rate);
    for (let c = 0; c < buffer.numberOfChannels; c++) {
      const x = buffer.getChannelData(c);
      for (let i = 0; i < blend; i++) {
        const t = (i + 1) / blend * Math.PI / 2;
        x[end - blend + i] = x[end - blend + i] * Math.cos(t) + x[start - blend + i] * Math.sin(t);
      }
    }
    buffer.repeat = [start / rate, end / rate];
    return buffer;
  }

  // The effects cache should never have to hold a full orchestral suite.
  // Decode one phrase during an entrance or a cutscene. The active source
  // owns its own buffer and releases it with the last sample of the fade.
  function prepare(track) {
    if (upcoming?.track === track) return upcoming.ready;
    const ready = file(track).then(data => ac.decodeAudioData(data.slice(0)))
      .then(data => {
        try { return sixteenBars[track] ? repeat(track, data) : data; }
        catch { return data; }
      }).catch(error => {
      files.delete(track);
      if (upcoming?.ready === ready) upcoming = null;
      console.warn('Score unavailable', track, error);
      return null;
    });
    upcoming = { track, ready };
    return ready;
  }

  function cut(fade) {
    sequence++;
    current?.stop(fade);
    current = null;
    clock?.stop(fade);
    clock = null;
    for (const partial of chimes.splice(0)) partial.stop(.07);
  }

  async function play(track, options) {
    const request = sequence;
    const data = await prepare(track);
    if (request !== sequence || !data) return;
    upcoming = null;
    current = audio.play(data, { bus: 'music', ...options });
    if (data.repeat && current.source) {
      [current.source.loopStart, current.source.loopEnd] = data.repeat;
    }
    if (s.mode === 'fight' && overtime(s)) {
      // Four-bar escapement. Derive the rate from the decoded phrase so
      // encoder rounding can't drift against the timpani during a long duel.
      const bars = track === 'review3' ? 24 : track === 'founder3' ? 21 : 16;
      clock = audio.play(url('clock'), {
        bus: 'music', loop: true, rate: 2 * bars / (sixteenBars[track] || data.duration),
        delay: downbeat[track] || 0, gain: .37
      });
    }
  }

  function sting(track, options) {
    current = audio.play(url(track), { bus: 'music', ...options });
  }

  // Both sides of the transformation have a sustaining chord. Hold it if
  // a frame takes too long so the choral accent lands with the wings.
  async function chorus(reveal) {
    const request = sequence;
    const data = await audio.load(url('ascension'));
    if (request !== sequence || !data) return;
    current = audio.play(data, {
      bus: 'music', loop: true, attack: reveal ? .025 : .12,
      offset: reveal ? 2.47 : Math.max(0, 2.5 - s.modeDuration / 2)
    });
    if (current.source) {
      current.source.loopStart = reveal ? 3.21 : 1.94;
      current.source.loopEnd = reveal ? 5.79 : 2.47;
    }
  }

  function transition({ mode, previousMode }) {
    if (mode === 'pause' || (mode === 'fight' && previousMode === 'pause')) return;
    switch (mode) {
      case 'menu':
        cut(.38);
        play('aerie', { loop: true, gain: .83, attack: 1.3 });
        audio.load(url('memo'));
        break;
      case 'intro':
        cut(.38);
        sting('memo', { gain: .78, attack: .16 });
        prepare(battle(s));
        break;
      case 'enter':
        cut(.7);
        prepare(battle(s));
        if (overtime(s)) audio.load(url('clock'));
        (arrivals[s.index] || arrivals[0]).forEach((note, i) => {
          chimes.push(audio.play(url('lift'), {
            bus: 'music', rate: 2 ** ((note - 69) / 12), delay: [0, .171, .372][i],
            gain: [.71, .45, .49][i]
          }));
        });
        audio.load(url('signed'));
        audio.load(url('ascension'));
        break;
      case 'fight':
        cut(.25);
        play(battle(s), { loop: true, gain: 1, attack: .028 });
        break;
      case 'transform':
        cut(.13);
        chorus(false);
        prepare(battle({ ...s, phase: 2 }));
        break;
      case 'victory':
        cut(.062);
        if (s.index + 1 === s.roster.length && !s.practice) prepare('empty');
        else sting('signed', { delay: .21, gain: 1.05 });
        break;
      case 'win':
        cut(.26);
        play('empty', { gain: .88 });
        break;
      case 'defeat':
        cut(.055);
        play('succession', { delay: .21, gain: .92 });
        break;
    }
  }

  // A heavy impact punches a momentary hole in the score. All timing here
  // follows the device clock, so hit-stop cannot leave the music attenuated.
  function hit({ lethal, damage, grab }) {
    if (s.mode !== 'fight' || lethal || !current?.source || !(damage >= 18 || grab)) return;
    const t = ac.currentTime;
    const gain = current.gain.gain;
    const level = gain.value;
    gain.cancelScheduledValues(t);
    gain.setValueAtTime(level, t);
    gain.linearRampToValueAtTime(grab ? .33 : .58, t + .008);
    gain.setTargetAtTime(1, t + .05, .105);
  }

  const unmode = ctx.on('mode', transition);
  const unhit = ctx.on('hit', hit);
  const unphase = ctx.on('phase', () => {
    if (s.mode !== 'transform') return;
    cut(.066);
    chorus(true);
    if (!overtime(s)) return;
    // The office clock strikes as the eclipse reveals the new body.
    for (const [note, gain] of [[38, .51], [50, .34], [57, .19], [74, .12]]) {
      chimes.push(audio.play(url('lift'), {
        bus: 'music', rate: 2 ** ((note - 69) / 12), gain
      }));
    }
  });
  return {
    update() {},
    dispose() {
      cut(0);
      upcoming = null;
      files.clear();
      unmode();
      unhit();
      unphase();
    }
  };
}
