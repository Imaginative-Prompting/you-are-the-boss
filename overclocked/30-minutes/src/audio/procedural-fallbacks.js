/**
 * OVERCLOCKED: THE LAST ALL-HANDS — AAA Procedural Web Audio Fallback & DSP Toolkit
 * Owner: Session 94 (@audio)
 *
 * Guarantees 100% audio coverage for every Boss P1/P2 attack, Employee combat tell,
 * Arena destruction beat, and 100% original WorkLink UI sound — even before or if
 * any MP3 asset loads. Zero external dependencies, zero trademark strings, leak-free.
 */

const ctxCache = new WeakMap();

function getCache(ctx) {
  let c = ctxCache.get(ctx);
  if (c) return c;

  const sr = ctx.sampleRate || 48000;

  // 2s white noise buffer
  const whiteLen = sr * 2;
  const white = ctx.createBuffer(1, whiteLen, sr);
  const wd = white.getChannelData(0);
  for (let i = 0; i < whiteLen; i++) wd[i] = Math.random() * 2 - 1;

  // 2s pink-ish filtered noise buffer (Voss-McCartney approximation)
  const pink = ctx.createBuffer(1, whiteLen, sr);
  const pd = pink.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < whiteLen; i++) {
    const w = wd[i];
    b0 = 0.99886 * b0 + w * 0.0555179;
    b1 = 0.99332 * b1 + w * 0.0750759;
    b2 = 0.96900 * b2 + w * 0.1538520;
    b3 = 0.86650 * b3 + w * 0.3104856;
    b4 = 0.55000 * b4 + w * 0.5329522;
    b5 = -0.7616 * b5 - w * 0.0168980;
    pd[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
    b6 = w * 0.115926;
  }

  // Soft saturation & crunch waveshaper curves
  const makeCurve = (amount) => {
    const n = 512;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / (n - 1) - 1;
      curve[i] = Math.tanh(x * amount) / Math.tanh(amount);
    }
    return curve;
  };

  c = {
    white,
    pink,
    softCurve: makeCurve(2.4),
    crunchCurve: makeCurve(6.5),
  };
  ctxCache.set(ctx, c);
  return c;
}

function jitter(base, amount = 0.05) {
  return base * (1 + (Math.random() * 2 - 1) * amount);
}

function safeRamp(param, value, time, exp = true) {
  const safeVal = exp ? Math.max(0.0001, value) : value;
  if (exp) {
    param.exponentialRampToValueAtTime(safeVal, time);
  } else {
    param.linearRampToValueAtTime(safeVal, time);
  }
}

/**
 * Reusable DSP building blocks exported for any @audio module.
 */
export function playTone(ctx, dest, {
  type = 'sine',
  f0 = 220,
  f1 = null,
  start = 0,
  attack = 0.006,
  dur = 0.3,
  gain = 0.3,
  detune = 0,
  filterFreq = null,
  filterType = 'lowpass',
  filterQ = 1,
} = {}) {
  const t0 = ctx.currentTime + start;
  const t1 = t0 + Math.max(0.02, dur);
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(20, f0), t0);
  if (f1 !== null) safeRamp(osc.frequency, Math.max(20, f1), t1, true);
  if (detune) osc.detune.setValueAtTime(detune, t0);

  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(Math.max(0.0002, gain), t0 + Math.min(attack, dur * 0.45));
  safeRamp(g.gain, 0.0001, t1, true);

  if (filterFreq) {
    const flt = ctx.createBiquadFilter();
    flt.type = filterType;
    flt.frequency.setValueAtTime(filterFreq, t0);
    flt.Q.setValueAtTime(filterQ, t0);
    osc.connect(flt);
    flt.connect(g);
  } else {
    osc.connect(g);
  }
  g.connect(dest);
  osc.start(t0);
  osc.stop(t1 + 0.02);
  osc.onended = () => {
    try { osc.disconnect(); g.disconnect(); } catch (_) {}
  };
}

export function playNoise(ctx, dest, {
  pink = false,
  start = 0,
  attack = 0.005,
  dur = 0.25,
  gain = 0.25,
  filterType = 'bandpass',
  f0 = 1200,
  f1 = null,
  q = 1.2,
  drive = false,
} = {}) {
  const cache = getCache(ctx);
  const t0 = ctx.currentTime + start;
  const t1 = t0 + Math.max(0.02, dur);

  const src = ctx.createBufferSource();
  src.buffer = pink ? cache.pink : cache.white;
  src.loop = true;

  const flt = ctx.createBiquadFilter();
  flt.type = filterType;
  flt.frequency.setValueAtTime(Math.max(40, f0), t0);
  if (f1 !== null) safeRamp(flt.frequency, Math.max(40, f1), t1, true);
  flt.Q.setValueAtTime(q, t0);

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(Math.max(0.0002, gain), t0 + Math.min(attack, dur * 0.4));
  safeRamp(g.gain, 0.0001, t1, true);

  src.connect(flt);
  if (drive) {
    const shaper = ctx.createWaveShaper();
    shaper.curve = cache.softCurve;
    flt.connect(shaper);
    shaper.connect(g);
  } else {
    flt.connect(g);
  }
  g.connect(dest);
  src.start(t0, Math.random() * 1.2);
  src.stop(t1 + 0.02);
  src.onended = () => {
    try { src.disconnect(); flt.disconnect(); g.disconnect(); } catch (_) {}
  };
}

export function playSubImpact(ctx, dest, {
  weight = 1.0,
  fStart = 120,
  fEnd = 34,
  dur = 0.45,
  crack = true,
  metallic = 0,
  start = 0,
} = {}) {
  const w = Math.max(0.2, Math.min(1.8, weight));
  // Sub sine punch
  playTone(ctx, dest, {
    type: 'sine',
    f0: jitter(fStart, 0.06),
    f1: fEnd,
    start,
    attack: 0.004,
    dur,
    gain: 0.58 * w,
  });
  // Body triangle punch
  playTone(ctx, dest, {
    type: 'triangle',
    f0: jitter(fStart * 2.1, 0.08),
    f1: fEnd * 1.6,
    start,
    attack: 0.003,
    dur: dur * 0.45,
    gain: 0.28 * w,
  });
  // Impact transient crack
  if (crack) {
    playNoise(ctx, dest, {
      pink: false,
      start,
      attack: 0.002,
      dur: Math.min(0.22, dur * 0.5),
      gain: 0.32 * w,
      filterType: 'bandpass',
      f0: jitter(1800, 0.15),
      f1: 380,
      q: 0.9,
      drive: true,
    });
  }
  // Optional metallic clang overtones
  if (metallic > 0) {
    const base = jitter(420, 0.08);
    [1, 1.54, 2.38, 3.17].forEach((ratio, idx) => {
      playTone(ctx, dest, {
        type: idx % 2 === 0 ? 'triangle' : 'sine',
        f0: base * ratio,
        f1: base * ratio * 0.96,
        start,
        attack: 0.003,
        dur: dur * (0.75 - idx * 0.12),
        gain: 0.12 * metallic * (1 - idx * 0.18),
      });
    });
  }
}

export function playWhoosh(ctx, dest, {
  f0 = 260,
  fPeak = 1400,
  fEnd = 220,
  dur = 0.32,
  gain = 0.34,
  start = 0,
  q = 2.0,
} = {}) {
  const half = dur * 0.48;
  playNoise(ctx, dest, {
    pink: true,
    start,
    attack: half * 0.85,
    dur: half + 0.05,
    gain: gain * 0.9,
    filterType: 'bandpass',
    f0,
    f1: fPeak,
    q,
  });
  playNoise(ctx, dest, {
    pink: true,
    start: start + half * 0.7,
    attack: 0.015,
    dur: dur * 0.65,
    gain,
    filterType: 'bandpass',
    f0: fPeak,
    f1: fEnd,
    q: q * 0.85,
  });
}

export function playGlassBurst(ctx, dest, { count = 7, spread = 0.24, gain = 0.22, start = 0 } = {}) {
  playNoise(ctx, dest, {
    start,
    attack: 0.002,
    dur: 0.18,
    gain: gain * 1.1,
    filterType: 'highpass',
    f0: 2600,
    f1: 1200,
    q: 0.8,
  });
  for (let i = 0; i < count; i++) {
    const delay = start + Math.random() * spread;
    const freq = 2200 + Math.random() * 4400;
    playTone(ctx, dest, {
      type: 'triangle',
      f0: freq,
      f1: freq * (0.94 + Math.random() * 0.05),
      start: delay,
      attack: 0.002,
      dur: 0.08 + Math.random() * 0.18,
      gain: gain * (0.28 + Math.random() * 0.22),
    });
  }
}

export function playPrismChord(ctx, dest, freqs, {
  type = 'sine',
  start = 0,
  stagger = 0.045,
  dur = 0.36,
  gain = 0.18,
} = {}) {
  freqs.forEach((f, idx) => {
    playTone(ctx, dest, {
      type,
      f0: f,
      start: start + idx * stagger,
      attack: 0.008,
      dur,
      gain: gain * (1 - idx * 0.08),
    });
    // Subtle crystalline octave shimmer
    playTone(ctx, dest, {
      type: 'sine',
      f0: f * 2,
      start: start + idx * stagger,
      attack: 0.012,
      dur: dur * 0.7,
      gain: gain * 0.22,
    });
  });
}

// ---------------------------------------------------------------------------
// Complete Canonical Sound Recipe Table
// ---------------------------------------------------------------------------
const RECIPES = {
  // === BOSS PHASE 1 ATTACKS (12 KITS) ===
  p1_01_oven_telegraph(ctx, dest) {
    // Metal oven door unlatch + sizzling emerald heat buildup
    playSubImpact(ctx, dest, { weight: 0.4, fStart: 220, fEnd: 110, dur: 0.12, metallic: 1.0, crack: false });
    playNoise(ctx, dest, { start: 0.06, attack: 0.15, dur: 0.65, gain: 0.22, filterType: 'highpass', f0: 3200, f1: 5800, q: 1.5 });
    playTone(ctx, dest, { type: 'sawtooth', f0: 140, f1: 380, start: 0.05, attack: 0.18, dur: 0.6, gain: 0.16, filterFreq: 900 });
  },
  p1_01_oven_slam(ctx, dest) {
    // Sizzling GPU slab slam + thermal shock ring
    playSubImpact(ctx, dest, { weight: 1.25, fStart: 135, fEnd: 30, dur: 0.65, metallic: 0.9, crack: true });
    playNoise(ctx, dest, { start: 0.02, attack: 0.01, dur: 0.55, gain: 0.28, filterType: 'bandpass', f0: 4200, f1: 900, q: 1.2, drive: true });
    playTone(ctx, dest, { type: 'sawtooth', f0: 260, f1: 55, start: 0.01, dur: 0.45, gain: 0.2, filterFreq: 700 });
  },
  p1_02_cleave_spin(ctx, dest) {
    // Heavy centrifugal chair spin + delayed lethal whoosh
    playTone(ctx, dest, { type: 'triangle', f0: 95, f1: 240, start: 0, attack: 0.12, dur: 0.35, gain: 0.2 });
    playWhoosh(ctx, dest, { f0: 180, fPeak: 1200, fEnd: 160, dur: 0.48, gain: 0.42, start: 0.08, q: 1.8 });
    playSubImpact(ctx, dest, { weight: 0.85, fStart: 105, fEnd: 42, dur: 0.32, metallic: 0.5, start: 0.24 });
  },
  p1_03_wafer_throw(ctx, dest) {
    // Golden 300mm silicon wafer humming discus
    playWhoosh(ctx, dest, { f0: 900, fPeak: 3200, fEnd: 1400, dur: 0.28, gain: 0.25, q: 3.5 });
    [880, 1320, 2110].forEach((f, i) => {
      playTone(ctx, dest, { type: 'sine', f0: jitter(f, 0.04), f1: f * 1.18, start: 0.01 * i, dur: 0.38, gain: 0.14 });
    });
  },
  p1_03_wafer_split(ctx, dest) {
    playGlassBurst(ctx, dest, { count: 9, spread: 0.18, gain: 0.24 });
    playPrismChord(ctx, dest, [1175, 1760, 2349], { type: 'triangle', stagger: 0.02, dur: 0.24, gain: 0.14 });
  },
  p1_04_hockey_erupt(ctx, dest) {
    // Exponential bar-chart pillars erupting upward in sequence
    [0, 0.07, 0.14, 0.21].forEach((st, i) => {
      const pitch = 80 * Math.pow(1.26, i);
      playSubImpact(ctx, dest, { weight: 0.6 + i * 0.15, fStart: pitch * 1.6, fEnd: pitch * 0.45, dur: 0.28, metallic: 0.35, start: st });
      playTone(ctx, dest, { type: 'sawtooth', f0: 220 * Math.pow(1.33, i), f1: 330 * Math.pow(1.33, i), start: st, dur: 0.18, gain: 0.1, filterFreq: 1400 });
    });
  },
  p1_05_missile_launch(ctx, dest) {
    // Rapid salvo lock + pneumatic launch
    playTone(ctx, dest, { type: 'square', f0: 980, f1: 1480, dur: 0.07, gain: 0.12, filterFreq: 2400 });
    playWhoosh(ctx, dest, { f0: 400, fPeak: 2400, fEnd: 700, dur: 0.22, gain: 0.26, start: 0.03, q: 2.2 });
  },
  p1_05_missile_hit(ctx, dest) {
    playSubImpact(ctx, dest, { weight: 0.9, fStart: 150, fEnd: 38, dur: 0.34, metallic: 0.4, crack: true });
    playNoise(ctx, dest, { pink: true, start: 0.01, dur: 0.28, gain: 0.26, filterType: 'lowpass', f0: 2400, f1: 280, drive: true });
  },
  p1_06_grab_lunge(ctx, dest) {
    // Unblockable grab signature: sharp double metallic chirp + heavy forward rush
    playTone(ctx, dest, { type: 'sawtooth', f0: 540, f1: 810, start: 0, dur: 0.11, gain: 0.2, filterFreq: 2000 });
    playTone(ctx, dest, { type: 'sawtooth', f0: 660, f1: 990, start: 0.09, dur: 0.14, gain: 0.22, filterFreq: 2400 });
    playWhoosh(ctx, dest, { f0: 200, fPeak: 900, fEnd: 180, dur: 0.34, gain: 0.36, start: 0.06 });
  },
  p1_06_grab_slam(ctx, dest) {
    // Brutal TERMINATED command-grab slam
    playSubImpact(ctx, dest, { weight: 1.45, fStart: 145, fEnd: 28, dur: 0.72, metallic: 0.7, crack: true });
    playNoise(ctx, dest, { pink: false, start: 0.01, dur: 0.45, gain: 0.34, filterType: 'bandpass', f0: 1400, f1: 220, drive: true });
  },
  p1_07_drift_charge(ctx, dest) {
    // High-momentum sparking chair caster skid & rush
    playNoise(ctx, dest, { pink: false, start: 0, attack: 0.04, dur: 0.55, gain: 0.26, filterType: 'bandpass', f0: 2200, f1: 3800, q: 4.0, drive: true });
    playTone(ctx, dest, { type: 'sawtooth', f0: 75, f1: 155, start: 0, attack: 0.05, dur: 0.55, gain: 0.22, filterFreq: 420 });
  },
  p1_08_coolant_splash(ctx, dest) {
    // Pressurized liquid-coolant arc & hiss
    playNoise(ctx, dest, { pink: true, start: 0, attack: 0.02, dur: 0.42, gain: 0.32, filterType: 'bandpass', f0: 950, f1: 3100, q: 1.4 });
    playTone(ctx, dest, { type: 'sine', f0: 360, f1: 140, start: 0.02, dur: 0.25, gain: 0.14 });
  },
  p1_08_coolant_ignite(ctx, dest) {
    // High-voltage emerald coolant detonation
    playSubImpact(ctx, dest, { weight: 1.15, fStart: 130, fEnd: 34, dur: 0.52, crack: true });
    playNoise(ctx, dest, { pink: false, start: 0, dur: 0.4, gain: 0.3, filterType: 'highpass', f0: 1800, f1: 600, drive: true });
    playTone(ctx, dest, { type: 'sawtooth', f0: 620, f1: 110, start: 0, dur: 0.35, gain: 0.18, filterFreq: 2200 });
  },
  p1_09_combo_whip(ctx, dest) {
    // Leather jacket snap whip
    playWhoosh(ctx, dest, { f0: 420, fPeak: 2800, fEnd: 600, dur: 0.18, gain: 0.38, q: 2.2 });
    playNoise(ctx, dest, { start: 0.07, attack: 0.002, dur: 0.07, gain: 0.35, filterType: 'highpass', f0: 2400, drive: true });
  },
  p1_09_combo_smash(ctx, dest) {
    playSubImpact(ctx, dest, { weight: 1.1, fStart: 140, fEnd: 35, dur: 0.45, metallic: 0.6, crack: true });
    playGlassBurst(ctx, dest, { count: 6, spread: 0.18, gain: 0.2, start: 0.02 });
  },
  p1_10_laser_sweep(ctx, dest) {
    // Focused emerald keynote laser sweep
    playTone(ctx, dest, { type: 'sawtooth', f0: 520, f1: 880, dur: 0.55, attack: 0.03, gain: 0.18, filterFreq: 2600, filterQ: 4 });
    playTone(ctx, dest, { type: 'sine', f0: 1040, f1: 1760, dur: 0.55, attack: 0.03, gain: 0.14 });
    playNoise(ctx, dest, { dur: 0.5, gain: 0.15, filterType: 'bandpass', f0: 3600, f1: 1800, q: 3.0 });
  },
  p1_10_laser_detonate(ctx, dest) {
    playSubImpact(ctx, dest, { weight: 1.2, fStart: 180, fEnd: 32, dur: 0.55, crack: true });
    playTone(ctx, dest, { type: 'sawtooth', f0: 1100, f1: 95, dur: 0.38, gain: 0.22, filterFreq: 3000 });
  },
  p1_11_rack_warning(ctx, dest) {
    // Overhead server-rack release siren + cable zip
    playTone(ctx, dest, { type: 'triangle', f0: 740, f1: 520, start: 0, dur: 0.22, gain: 0.18 });
    playTone(ctx, dest, { type: 'triangle', f0: 740, f1: 520, start: 0.2, dur: 0.22, gain: 0.18 });
    playWhoosh(ctx, dest, { f0: 900, fPeak: 420, fEnd: 120, dur: 0.45, gain: 0.24, start: 0.15 });
  },
  p1_11_rack_crash(ctx, dest) {
    playSubImpact(ctx, dest, { weight: 1.4, fStart: 120, fEnd: 26, dur: 0.72, metallic: 1.2, crack: true });
    playGlassBurst(ctx, dest, { count: 5, spread: 0.22, gain: 0.15, start: 0.04 });
  },
  p1_12_quake_charge(ctx, dest) {
    // Deep pneumatic sub-swell
    playTone(ctx, dest, { type: 'sawtooth', f0: 55, f1: 145, attack: 0.35, dur: 0.75, gain: 0.26, filterFreq: 360 });
    playNoise(ctx, dest, { pink: true, attack: 0.3, dur: 0.7, gain: 0.2, filterType: 'lowpass', f0: 220, f1: 1100 });
  },
  p1_12_quake_boom(ctx, dest) {
    // Tectonic marble floor shockwave
    playSubImpact(ctx, dest, { weight: 1.6, fStart: 110, fEnd: 24, dur: 0.95, metallic: 0.4, crack: true });
    playNoise(ctx, dest, { pink: true, start: 0.03, dur: 0.85, gain: 0.36, filterType: 'lowpass', f0: 1600, f1: 180, drive: true });
  },

  // === BOSS PHASE 2 ATTACKS (12 KITS — ZERO TRADEMARKS!) ===
  p2_01_framegen_slash(ctx, dest) {
    playWhoosh(ctx, dest, { f0: 600, fPeak: 3400, fEnd: 800, dur: 0.22, gain: 0.36, q: 2.4 });
    playTone(ctx, dest, { type: 'sawtooth', f0: 440, f1: 175, dur: 0.22, gain: 0.2, filterFreq: 2200 });
  },
  p2_01_framegen_echo(ctx, dest) {
    // 3x shimmering AI phantom-frame delayed echoes
    [0, 0.09, 0.18].forEach((st, idx) => {
      const f = 880 * (1 + idx * 0.16);
      playTone(ctx, dest, { type: 'triangle', f0: f, f1: f * 0.55, start: st, dur: 0.2, gain: 0.16 - idx * 0.03 });
      playNoise(ctx, dest, { start: st, dur: 0.12, gain: 0.18 - idx * 0.03, filterType: 'bandpass', f0: 2600 + idx * 500, q: 3.0 });
    });
  },
  p2_02_prism_beam(ctx, dest) {
    // Resonant crystal ray-traced cathedral beam
    [330, 495, 990, 1485].forEach((f, i) => {
      playTone(ctx, dest, { type: i < 2 ? 'sawtooth' : 'sine', f0: f, f1: f * 1.03, attack: 0.04, dur: 0.72, gain: 0.12, filterFreq: 3200 });
    });
    playNoise(ctx, dest, { dur: 0.65, gain: 0.16, filterType: 'bandpass', f0: 4200, f1: 2400, q: 3.5 });
  },
  p2_02_prism_bounce(ctx, dest) {
    playPrismChord(ctx, dest, [1318, 1975, 2637], { type: 'sine', stagger: 0.015, dur: 0.26, gain: 0.15 });
  },
  p2_03_maelstrom_suck(ctx, dest) {
    // Six-wing hurricane suction (reverse-feel crescendo)
    playNoise(ctx, dest, { pink: true, attack: 0.55, dur: 0.75, gain: 0.34, filterType: 'bandpass', f0: 220, f1: 2200, q: 1.8 });
    playTone(ctx, dest, { type: 'sawtooth', f0: 90, f1: 310, attack: 0.45, dur: 0.72, gain: 0.2, filterFreq: 800 });
  },
  p2_03_maelstrom_blast(ctx, dest) {
    playSubImpact(ctx, dest, { weight: 1.55, fStart: 150, fEnd: 26, dur: 0.9, metallic: 0.8, crack: true });
    playNoise(ctx, dest, { pink: true, dur: 0.75, gain: 0.38, filterType: 'lowpass', f0: 3200, f1: 260, drive: true });
  },
  p2_04_halberd_cross(ctx, dest) {
    // Colossal twin silicon wafer X-cleave
    playWhoosh(ctx, dest, { f0: 240, fPeak: 2200, fEnd: 320, dur: 0.34, gain: 0.42 });
    playWhoosh(ctx, dest, { f0: 320, fPeak: 2600, fEnd: 280, dur: 0.34, gain: 0.38, start: 0.12 });
    playSubImpact(ctx, dest, { weight: 1.15, fStart: 130, fEnd: 36, dur: 0.45, metallic: 1.1, start: 0.14 });
  },
  p2_04_halberd_fissure(ctx, dest) {
    playSubImpact(ctx, dest, { weight: 1.3, fStart: 105, fEnd: 28, dur: 0.7, crack: true });
    playNoise(ctx, dest, { pink: true, start: 0.04, dur: 0.65, gain: 0.28, filterType: 'bandpass', f0: 1200, f1: 300, drive: true });
  },
  p2_05_matrix_fall(ctx, dest) {
    // Whistling orbital matrix cube descent
    playTone(ctx, dest, { type: 'sine', f0: 1400, f1: 280, dur: 0.42, gain: 0.16 });
    playNoise(ctx, dest, { pink: true, dur: 0.4, gain: 0.18, filterType: 'bandpass', f0: 2400, f1: 420, q: 2.5 });
  },
  p2_05_matrix_impact(ctx, dest) {
    playSubImpact(ctx, dest, { weight: 1.15, fStart: 140, fEnd: 32, dur: 0.48, metallic: 0.75, crack: true });
    playPrismChord(ctx, dest, [659, 988], { type: 'triangle', stagger: 0.01, dur: 0.22, gain: 0.12 });
  },
  p2_06_reorg_blink(ctx, dest) {
    // Instant optical-fiber teleport zip
    playTone(ctx, dest, { type: 'sawtooth', f0: 1800, f1: 180, dur: 0.16, gain: 0.2, filterFreq: 3600 });
    playNoise(ctx, dest, { dur: 0.14, gain: 0.24, filterType: 'highpass', f0: 2400 });
  },
  p2_06_reorg_cage(ctx, dest) {
    // Wireframe suspension cage slam + resonant hum
    playSubImpact(ctx, dest, { weight: 1.35, fStart: 135, fEnd: 30, dur: 0.62, metallic: 1.0, crack: true });
    playPrismChord(ctx, dest, [220, 311, 440, 622], { type: 'sawtooth', stagger: 0.025, dur: 0.48, gain: 0.1 });
  },
  p2_07_monolith_rise(ctx, dest) {
    playTone(ctx, dest, { type: 'sawtooth', f0: 65, f1: 135, attack: 0.08, dur: 0.55, gain: 0.24, filterFreq: 480 });
    playNoise(ctx, dest, { pink: true, attack: 0.05, dur: 0.5, gain: 0.26, filterType: 'lowpass', f0: 650, f1: 1400 });
  },
  p2_07_monolith_crush(ctx, dest) {
    playSubImpact(ctx, dest, { weight: 1.5, fStart: 115, fEnd: 25, dur: 0.8, metallic: 0.9, crack: true });
  },
  p2_08_prism_halo(ctx, dest) {
    // Orbiting silicon harmonic sawblades
    [440, 660, 1100].forEach((f, i) => {
      playTone(ctx, dest, { type: 'sawtooth', f0: f, f1: f * 1.08, attack: 0.04, dur: 0.45, gain: 0.11, filterFreq: 2400, detune: (i - 1) * 9 });
    });
    playWhoosh(ctx, dest, { f0: 800, fPeak: 2400, fEnd: 900, dur: 0.4, gain: 0.2, q: 3.0 });
  },
  p2_08_prism_halo_burst(ctx, dest) {
    playSubImpact(ctx, dest, { weight: 1.1, fStart: 150, fEnd: 34, dur: 0.48, metallic: 1.0, crack: true });
    playGlassBurst(ctx, dest, { count: 9, spread: 0.22, gain: 0.24 });
    playPrismChord(ctx, dest, [880, 1320, 1760], { type: 'triangle', stagger: 0.015, dur: 0.3, gain: 0.14 });
  },
  p2_09_thermal_floor(ctx, dest) {
    // Superheated geometric floor wave sizzle
    playNoise(ctx, dest, { pink: false, attack: 0.06, dur: 0.65, gain: 0.26, filterType: 'bandpass', f0: 2600, f1: 900, q: 1.1, drive: true });
    playTone(ctx, dest, { type: 'sawtooth', f0: 110, f1: 70, attack: 0.05, dur: 0.6, gain: 0.22, filterFreq: 520 });
  },
  p2_10_bandwidth_blink(ctx, dest) {
    // Rapid fiber-optic lightning pierce
    [0, 0.08, 0.16].forEach((st, idx) => {
      playTone(ctx, dest, { type: 'sawtooth', f0: 1600 + idx * 350, f1: 220, start: st, dur: 0.14, gain: 0.18, filterFreq: 4200 });
      playNoise(ctx, dest, { start: st, dur: 0.1, gain: 0.22, filterType: 'highpass', f0: 3000, drive: true });
    });
  },
  p2_11_skybeam_lock(ctx, dest) {
    // Ascending "$10T" stock-ticker target lock
    playPrismChord(ctx, dest, [587, 880, 1175, 1760], { type: 'triangle', stagger: 0.055, dur: 0.3, gain: 0.15 });
  },
  p2_11_skybeam_strike(ctx, dest) {
    playSubImpact(ctx, dest, { weight: 1.5, fStart: 160, fEnd: 26, dur: 0.85, metallic: 0.7, crack: true });
    playTone(ctx, dest, { type: 'sawtooth', f0: 880, f1: 110, dur: 0.65, gain: 0.22, filterFreq: 2800 });
    playNoise(ctx, dest, { pink: true, dur: 0.65, gain: 0.3, filterType: 'bandpass', f0: 3000, f1: 420, drive: true });
  },
  p2_12_supernova_charge(ctx, dest) {
    // Cathedral silicon-seraph harmonic ascension riser
    [110, 165, 220, 330, 440].forEach((f, idx) => {
      playTone(ctx, dest, { type: idx < 2 ? 'sawtooth' : 'triangle', f0: f, f1: f * 2.0, attack: 0.55, dur: 1.15, gain: 0.12, filterFreq: 1800 });
    });
    playNoise(ctx, dest, { pink: true, attack: 0.5, dur: 1.1, gain: 0.24, filterType: 'bandpass', f0: 300, f1: 3800, q: 1.5 });
  },
  p2_12_supernova_blast(ctx, dest) {
    // Apocalyptic concentric supernova drop + glass storm
    playSubImpact(ctx, dest, { weight: 1.75, fStart: 140, fEnd: 22, dur: 1.25, metallic: 1.1, crack: true });
    playNoise(ctx, dest, { pink: true, start: 0.02, dur: 1.1, gain: 0.42, filterType: 'lowpass', f0: 4200, f1: 160, drive: true });
    playGlassBurst(ctx, dest, { count: 12, spread: 0.45, gain: 0.22, start: 0.08 });
  },

  // === BOSS CORE & PHASE 2 SHIFT ===
  boss_telegraph_light(ctx, dest) {
    playTone(ctx, dest, { type: 'triangle', f0: 520, f1: 780, dur: 0.18, gain: 0.18 });
    playTone(ctx, dest, { type: 'sine', f0: 1040, f1: 1560, dur: 0.15, gain: 0.1 });
  },
  boss_telegraph_heavy(ctx, dest) {
    playTone(ctx, dest, { type: 'sawtooth', f0: 160, f1: 420, attack: 0.12, dur: 0.42, gain: 0.2, filterFreq: 1200 });
    playTone(ctx, dest, { type: 'sine', f0: 80, f1: 140, attack: 0.1, dur: 0.42, gain: 0.24 });
  },
  boss_telegraph_grab(ctx, dest) {
    // Unmistakable dissonant unblockable warning glint
    playTone(ctx, dest, { type: 'sawtooth', f0: 622, f1: 932, start: 0, dur: 0.14, gain: 0.22, filterFreq: 2600 });
    playTone(ctx, dest, { type: 'sawtooth', f0: 587, f1: 1175, start: 0.11, dur: 0.18, gain: 0.24, filterFreq: 3200 });
  },
  boss_hit_light(ctx, dest) {
    playSubImpact(ctx, dest, { weight: 0.78, fStart: 135, fEnd: 42, dur: 0.24, crack: true });
  },
  boss_hit_heavy(ctx, dest) {
    playSubImpact(ctx, dest, { weight: 1.35, fStart: 130, fEnd: 28, dur: 0.52, metallic: 0.4, crack: true });
  },
  boss_hitstop_crunch(ctx, dest) {
    playSubImpact(ctx, dest, { weight: 1.5, fStart: 95, fEnd: 24, dur: 0.38, crack: true });
    playNoise(ctx, dest, { dur: 0.12, gain: 0.36, filterType: 'bandpass', f0: 1600, f1: 300, drive: true });
  },
  boss_stagger(ctx, dest) {
    playSubImpact(ctx, dest, { weight: 1.0, fStart: 180, fEnd: 48, dur: 0.48, metallic: 0.9 });
    playTone(ctx, dest, { type: 'sawtooth', f0: 290, f1: 85, dur: 0.45, gain: 0.18, filterFreq: 900 });
  },
  boss_guard_break(ctx, dest) {
    // Explosive shield shatter + soulslike riposte bell!
    playSubImpact(ctx, dest, { weight: 1.3, fStart: 160, fEnd: 34, dur: 0.55, metallic: 1.2, crack: true });
    playGlassBurst(ctx, dest, { count: 10, spread: 0.22, gain: 0.26 });
    playTone(ctx, dest, { type: 'sine', f0: 440, f1: 432, dur: 0.7, gain: 0.2 });
  },
  boss_chair_spin(ctx, dest) {
    playWhoosh(ctx, dest, { f0: 220, fPeak: 920, fEnd: 260, dur: 0.26, gain: 0.28, q: 1.6 });
    playNoise(ctx, dest, { pink: true, dur: 0.22, gain: 0.14, filterType: 'bandpass', f0: 650, f1: 1200, q: 3.0 });
  },
  boss_chair_brake(ctx, dest) {
    playNoise(ctx, dest, { pink: false, dur: 0.22, gain: 0.24, filterType: 'bandpass', f0: 1800, f1: 680, q: 3.5, drive: true });
    playTone(ctx, dest, { type: 'triangle', f0: 120, f1: 52, dur: 0.16, gain: 0.2 });
  },
  p2_chair_shatter(ctx, dest) {
    // Executive chair violently exploding into titanium + leather shrapnel
    playSubImpact(ctx, dest, { weight: 1.6, fStart: 155, fEnd: 24, dur: 0.85, metallic: 1.3, crack: true });
    playGlassBurst(ctx, dest, { count: 14, spread: 0.38, gain: 0.28, start: 0.03 });
  },
  p2_wings_unfurl(ctx, dest) {
    // Six articulated GPU-fin radiator wings snapping open + turbofans spooling up
    [0, 0.1, 0.2, 0.3].forEach((st, idx) => {
      playSubImpact(ctx, dest, { weight: 0.55, fStart: 280 + idx * 45, fEnd: 95, dur: 0.2, metallic: 1.0, crack: false, start: st });
    });
    playTone(ctx, dest, { type: 'sawtooth', f0: 80, f1: 420, attack: 0.35, dur: 1.0, gain: 0.2, filterFreq: 1600 });
    playNoise(ctx, dest, { pink: true, attack: 0.25, dur: 0.95, gain: 0.24, filterType: 'bandpass', f0: 350, f1: 2400, q: 1.4 });
  },
  p2_ascend_roar(ctx, dest) {
    // Transcendent harmonic power surge
    playSubImpact(ctx, dest, { weight: 1.65, fStart: 120, fEnd: 24, dur: 1.15, metallic: 0.7, crack: true });
    playPrismChord(ctx, dest, [146.8, 220, 293.7, 440, 587.3], { type: 'sawtooth', stagger: 0.03, dur: 1.1, gain: 0.11 });
  },

  // === EMPLOYEES ===
  emp_dash(ctx, dest) {
    playWhoosh(ctx, dest, { f0: 550, fPeak: 2400, fEnd: 700, dur: 0.16, gain: 0.26, q: 1.8 });
  },
  emp_roll(ctx, dest) {
    playWhoosh(ctx, dest, { f0: 260, fPeak: 950, fEnd: 220, dur: 0.22, gain: 0.24, q: 1.2 });
    playNoise(ctx, dest, { pink: true, start: 0.08, dur: 0.12, gain: 0.16, filterType: 'lowpass', f0: 700 });
  },
  emp_step(ctx, dest) {
    playNoise(ctx, dest, { pink: true, dur: 0.055, gain: 0.12, filterType: 'bandpass', f0: jitter(520, 0.2), q: 1.5 });
    playTone(ctx, dest, { type: 'sine', f0: jitter(110, 0.15), f1: 55, dur: 0.05, gain: 0.1 });
  },
  emp_swing_light(ctx, dest) {
    playWhoosh(ctx, dest, { f0: 720, fPeak: 3000, fEnd: 850, dur: 0.14, gain: 0.25, q: 2.2 });
  },
  emp_swing_heavy(ctx, dest) {
    playWhoosh(ctx, dest, { f0: 280, fPeak: 1600, fEnd: 240, dur: 0.26, gain: 0.34, q: 1.6 });
    playTone(ctx, dest, { type: 'triangle', f0: 190, f1: 75, dur: 0.2, gain: 0.14 });
  },
  emp_hit_boss(ctx, dest) {
    // Crisp strike on boss leather/chrome
    playSubImpact(ctx, dest, { weight: 0.65, fStart: 185, fEnd: 62, dur: 0.18, metallic: 0.45, crack: true });
  },
  emp_block(ctx, dest) {
    // Heavy shield clank
    playSubImpact(ctx, dest, { weight: 0.7, fStart: 320, fEnd: 110, dur: 0.22, metallic: 1.2, crack: false });
  },
  emp_parry(ctx, dest) {
    // Crisp soulslike parry ring!
    playSubImpact(ctx, dest, { weight: 0.6, fStart: 420, fEnd: 180, dur: 0.2, metallic: 1.4, crack: true });
    playPrismChord(ctx, dest, [1175, 1760, 2637], { type: 'sine', stagger: 0.008, dur: 0.42, gain: 0.18 });
  },
  emp_flask_sip(ctx, dest) {
    // Espresso flask uncork + shimmering golden-emerald heal chime (crystal clear tell!)
    playTone(ctx, dest, { type: 'sine', f0: 320, f1: 640, dur: 0.09, gain: 0.16 });
    playPrismChord(ctx, dest, [523.25, 659.25, 783.99, 1046.5], { type: 'sine', start: 0.07, stagger: 0.055, dur: 0.42, gain: 0.16 });
  },
  emp_exhausted(ctx, dest) {
    // Audible stamina-empty winded drop + low-pass sigh (crystal clear punish cue!)
    playTone(ctx, dest, { type: 'triangle', f0: 240, f1: 95, dur: 0.32, gain: 0.2 });
    playNoise(ctx, dest, { pink: true, attack: 0.03, dur: 0.34, gain: 0.22, filterType: 'bandpass', f0: 900, f1: 380, q: 2.0 });
  },
  emp_defeated(ctx, dest) {
    // Dramatic last-blow dissolve + downward corporate power-down
    playSubImpact(ctx, dest, { weight: 1.25, fStart: 135, fEnd: 28, dur: 0.65, crack: true });
    playTone(ctx, dest, { type: 'sawtooth', f0: 330, f1: 55, start: 0.05, dur: 0.72, gain: 0.16, filterFreq: 950 });
  },

  // === ARENA / DESTRUCTION ===
  env_desk_smash(ctx, dest) {
    playSubImpact(ctx, dest, { weight: 1.15, fStart: 145, fEnd: 38, dur: 0.42, metallic: 0.3, crack: true });
    playNoise(ctx, dest, { pink: true, start: 0.03, dur: 0.32, gain: 0.3, filterType: 'bandpass', f0: 900, f1: 260, drive: true });
  },
  env_glass_shatter(ctx, dest) {
    playGlassBurst(ctx, dest, { count: 12, spread: 0.32, gain: 0.28 });
  },
  env_monitor_pop(ctx, dest) {
    playGlassBurst(ctx, dest, { count: 7, spread: 0.2, gain: 0.2 });
    playTone(ctx, dest, { type: 'sawtooth', f0: 1400, f1: 120, dur: 0.18, gain: 0.18, filterFreq: 3000 });
    playNoise(ctx, dest, { start: 0.04, dur: 0.22, gain: 0.22, filterType: 'highpass', f0: 3400, drive: true });
  },
  env_oven_burst(ctx, dest) {
    playSubImpact(ctx, dest, { weight: 1.35, fStart: 140, fEnd: 30, dur: 0.68, metallic: 0.9, crack: true });
    playNoise(ctx, dest, { pink: false, start: 0.02, dur: 0.55, gain: 0.3, filterType: 'bandpass', f0: 3400, f1: 520, drive: true });
  },
  env_rack_topple(ctx, dest) {
    playSubImpact(ctx, dest, { weight: 1.35, fStart: 125, fEnd: 28, dur: 0.65, metallic: 1.25, crack: true });
  },
  env_marble_crack(ctx, dest) {
    playSubImpact(ctx, dest, { weight: 1.0, fStart: 170, fEnd: 46, dur: 0.35, crack: true });
    playNoise(ctx, dest, { start: 0.02, dur: 0.25, gain: 0.26, filterType: 'bandpass', f0: 1800, f1: 420, q: 1.6 });
  },
  env_skylight_open(ctx, dest) {
    // Huge hydraulic glass roof retracting
    playTone(ctx, dest, { type: 'sawtooth', f0: 75, f1: 118, attack: 0.2, dur: 1.1, gain: 0.18, filterFreq: 380 });
    playNoise(ctx, dest, { pink: true, attack: 0.15, dur: 1.05, gain: 0.24, filterType: 'bandpass', f0: 420, f1: 1100, q: 1.2 });
  },
  env_elevator_ding(ctx, dest) {
    // Executive glass elevator chime (crisp two-note harmonic bell)
    playTone(ctx, dest, { type: 'sine', f0: 1046.5, dur: 0.65, gain: 0.22 });
    playTone(ctx, dest, { type: 'sine', f0: 2093.0, dur: 0.45, gain: 0.08 });
    playTone(ctx, dest, { type: 'sine', f0: 1318.5, start: 0.16, dur: 0.78, gain: 0.22 });
    playTone(ctx, dest, { type: 'sine', f0: 2637.0, start: 0.16, dur: 0.5, gain: 0.07 });
  },
  env_elevator_doors(ctx, dest) {
    playNoise(ctx, dest, { pink: true, attack: 0.08, dur: 0.55, gain: 0.2, filterType: 'bandpass', f0: 680, f1: 360, q: 1.8 });
    playTone(ctx, dest, { type: 'sine', f0: 110, f1: 75, dur: 0.45, gain: 0.1 });
  },
  env_breaker_off(ctx, dest) {
    // Office floor lights clicking off into silence
    playSubImpact(ctx, dest, { weight: 0.55, fStart: 240, fEnd: 70, dur: 0.16, metallic: 0.8 });
    playTone(ctx, dest, { type: 'sine', f0: 180, f1: 42, start: 0.04, dur: 0.38, gain: 0.14 });
  },
  env_chandelier_rain(ctx, dest) {
    playGlassBurst(ctx, dest, { count: 16, spread: 0.55, gain: 0.26 });
    playSubImpact(ctx, dest, { weight: 0.85, fStart: 190, fEnd: 46, dur: 0.38, metallic: 1.1 });
  },
  env_table_snap(ctx, dest) {
    playSubImpact(ctx, dest, { weight: 1.35, fStart: 145, fEnd: 32, dur: 0.52, crack: true });
    playNoise(ctx, dest, { pink: true, start: 0.02, dur: 0.36, gain: 0.34, filterType: 'bandpass', f0: 820, f1: 210, drive: true });
  },
  env_jacket_vault(ctx, dest) {
    playGlassBurst(ctx, dest, { count: 11, spread: 0.3, gain: 0.26 });
    playWhoosh(ctx, dest, { f0: 320, fPeak: 1400, fEnd: 280, dur: 0.3, gain: 0.24, start: 0.05 });
  },
  env_thunder_distant(ctx, dest) {
    playNoise(ctx, dest, { pink: true, attack: 0.25, dur: 1.35, gain: 0.3, filterType: 'lowpass', f0: 420, f1: 95 });
    playTone(ctx, dest, { type: 'sine', f0: 68, f1: 30, attack: 0.18, dur: 1.2, gain: 0.26 });
  },

  // === 100% ORIGINAL WORKLINK UI (Emerald Prism Pentatonic — ZERO real app chimes!) ===
  ui_call_join(ctx, dest) {
    playPrismChord(ctx, dest, [440, 587.33, 880], { type: 'sine', stagger: 0.07, dur: 0.34, gain: 0.16 });
  },
  ui_tile_leave(ctx, dest) {
    // Soft hollow descending two-note disconnect
    playPrismChord(ctx, dest, [587.33, 392.0], { type: 'sine', stagger: 0.085, dur: 0.36, gain: 0.15 });
  },
  ui_chat_ping(ctx, dest) {
    playTone(ctx, dest, { type: 'sine', f0: 784, dur: 0.14, gain: 0.14 });
    playTone(ctx, dest, { type: 'sine', f0: 1174.66, start: 0.045, dur: 0.18, gain: 0.12 });
  },
  ui_hand_raise(ctx, dest) {
    playPrismChord(ctx, dest, [659.25, 987.77], { type: 'triangle', stagger: 0.05, dur: 0.22, gain: 0.13 });
  },
  ui_mute_toggle(ctx, dest) {
    playTone(ctx, dest, { type: 'triangle', f0: 480, f1: 320, dur: 0.065, gain: 0.14 });
  },
  ui_hover(ctx, dest) {
    playTone(ctx, dest, { type: 'sine', f0: 660, f1: 720, dur: 0.045, gain: 0.08 });
  },
  ui_click(ctx, dest) {
    playTone(ctx, dest, { type: 'triangle', f0: 520, f1: 280, dur: 0.055, gain: 0.15 });
    playNoise(ctx, dest, { dur: 0.025, gain: 0.1, filterType: 'highpass', f0: 2800 });
  },
  ui_phase_banner(ctx, dest) {
    playSubImpact(ctx, dest, { weight: 1.2, fStart: 120, fEnd: 28, dur: 0.85, metallic: 0.6 });
    playPrismChord(ctx, dest, [293.66, 440, 587.33, 880], { type: 'triangle', stagger: 0.04, dur: 0.9, gain: 0.12 });
  },
  ui_achievement(ctx, dest) {
    playPrismChord(ctx, dest, [587.33, 739.99, 880, 1174.66], { type: 'sine', stagger: 0.065, dur: 0.48, gain: 0.16 });
  },
  ui_learning_alert(ctx, dest) {
    // Subtle analytical double-blip when employees on the call adapt to a boss habit
    playTone(ctx, dest, { type: 'sine', f0: 880, dur: 0.09, gain: 0.13 });
    playTone(ctx, dest, { type: 'sine', f0: 1108.7, start: 0.075, dur: 0.14, gain: 0.14 });
  },
  ui_chair_takeover(ctx, dest) {
    playSubImpact(ctx, dest, { weight: 1.1, fStart: 120, fEnd: 32, dur: 0.65 });
    playPrismChord(ctx, dest, [392, 349.23, 293.66], { type: 'triangle', stagger: 0.11, dur: 0.6, gain: 0.14 });
  },
  ui_call_glitch_panic(ctx, dest) {
    playNoise(ctx, dest, { dur: 0.18, gain: 0.22, filterType: 'bandpass', f0: 2600, q: 3.5, drive: true });
    playTone(ctx, dest, { type: 'sawtooth', f0: 920, f1: 310, dur: 0.16, gain: 0.14, filterFreq: 2200 });
  },
  ui_secret_calendar(ctx, dest) {
    playPrismChord(ctx, dest, [523.25, 622.25, 783.99, 1046.5], { type: 'triangle', stagger: 0.07, dur: 0.55, gain: 0.15 });
  },
  ui_broadcast_start(ctx, dest) {
    playPrismChord(ctx, dest, [392, 587.33, 783.99], { type: 'sine', stagger: 0.06, dur: 0.4, gain: 0.15 });
  },
  ui_you_are_alone(ctx, dest) {
    // Hollow solitary penthouse echo tone
    playTone(ctx, dest, { type: 'sine', f0: 293.66, dur: 1.3, attack: 0.04, gain: 0.15 });
    playTone(ctx, dest, { type: 'sine', f0: 440, start: 0.18, dur: 1.1, attack: 0.05, gain: 0.1 });
  },
};

// Generic fallbackType -> recipe mapping
const TYPE_MAP = {
  heavy_slam: 'p1_01_oven_slam',
  light_hit: 'boss_hit_light',
  heavy_hit: 'boss_hit_heavy',
  slash: 'p2_01_framegen_slash',
  spin: 'p1_02_cleave_spin',
  laser: 'p1_10_laser_sweep',
  beam: 'p2_02_prism_beam',
  explosion: 'p1_12_quake_boom',
  supernova: 'p2_12_supernova_blast',
  whoosh: 'emp_dash',
  glass: 'env_glass_shatter',
  metal: 'env_rack_topple',
  telegraph: 'boss_telegraph_heavy',
  telegraph_light: 'boss_telegraph_light',
  telegraph_grab: 'boss_telegraph_grab',
  grab: 'p1_06_grab_slam',
  electric: 'p1_08_coolant_ignite',
  heal: 'emp_flask_sip',
  exhausted: 'emp_exhausted',
  parry: 'emp_parry',
  block: 'emp_block',
  ui_chime: 'ui_chat_ping',
  ui_click: 'ui_click',
  elevator: 'env_elevator_ding',
};

function inferRecipeKey(id = '', fallbackType = '') {
  if (id && RECIPES[id]) return id;
  if (fallbackType && TYPE_MAP[fallbackType]) return TYPE_MAP[fallbackType];
  if (fallbackType && RECIPES[fallbackType]) return fallbackType;

  const s = `${id} ${fallbackType}`.toLowerCase();
  if (s.includes('supernova')) return s.includes('charge') ? 'p2_12_supernova_charge' : 'p2_12_supernova_blast';
  if (s.includes('telegraph') || s.includes('warn')) return s.includes('grab') ? 'boss_telegraph_grab' : 'boss_telegraph_heavy';
  if (s.includes('grab')) return s.includes('lunge') ? 'p1_06_grab_lunge' : 'p1_06_grab_slam';
  if (s.includes('laser') || s.includes('beam') || s.includes('skybeam')) return s.includes('deton') || s.includes('strike') ? 'p1_10_laser_detonate' : 'p2_02_prism_beam';
  if (s.includes('glass') || s.includes('shatter') || s.includes('chandelier')) return 'env_glass_shatter';
  if (s.includes('oven') || s.includes('thermal') || s.includes('ignite')) return 'p1_01_oven_slam';
  if (s.includes('wafer') || s.includes('halo') || s.includes('prism')) return 'p1_03_wafer_throw';
  if (s.includes('quake') || s.includes('slam') || s.includes('crash') || s.includes('crush') || s.includes('boom')) return 'p1_12_quake_boom';
  if (s.includes('missile') || s.includes('meteor') || s.includes('matrix')) return 'p1_05_missile_hit';
  if (s.includes('blink') || s.includes('teleport')) return 'p2_06_reorg_blink';
  if (s.includes('parry')) return 'emp_parry';
  if (s.includes('block') || s.includes('shield')) return 'emp_block';
  if (s.includes('flask') || s.includes('heal') || s.includes('sip')) return 'emp_flask_sip';
  if (s.includes('exhaust') || s.includes('stamina')) return 'emp_exhausted';
  if (s.includes('dash') || s.includes('roll') || s.includes('spin') || s.includes('whoosh') || s.includes('swing') || s.includes('slash')) return 'emp_swing_heavy';
  if (s.includes('elev')) return 'env_elevator_ding';
  if (s.includes('ui_') || s.includes('chat') || s.includes('call') || s.includes('menu')) return 'ui_chat_ping';
  if (s.includes('hit') || s.includes('impact')) return 'boss_hit_heavy';
  return 'boss_hit_light';
}

export function hasProceduralFallback(id) {
  return Boolean(RECIPES[id] || TYPE_MAP[id]);
}

export function getFallbackCatalog() {
  return Object.keys(RECIPES);
}

/**
 * Plays a rich procedural fallback for any SFX/UI ID directly into `dest`.
 * Safe to call even if AudioContext is suspended/missing.
 */
export function playProceduralFallback(ctx, dest, id, opts = {}) {
  if (!ctx || !dest || ctx.state === 'closed') return false;
  try {
    const key = inferRecipeKey(id, opts.fallbackType || '');
    const recipe = RECIPES[key] || RECIPES.boss_hit_light;

    // Apply requested gain scaling and optional stereo pan cleanly
    const gainVal = opts.gain !== undefined ? Math.max(0.01, Math.min(2.0, opts.gain)) : 0.85;
    const outGain = ctx.createGain();
    outGain.gain.setValueAtTime(gainVal, ctx.currentTime);

    let lastNode = outGain;
    const alreadyPanned = typeof StereoPannerNode !== 'undefined' && dest instanceof StereoPannerNode;
    if (!alreadyPanned && typeof opts.pan === 'number' && Math.abs(opts.pan) > 0.02 && typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-1, Math.min(1, opts.pan)), ctx.currentTime);
      outGain.connect(panner);
      lastNode = panner;
    }
    lastNode.connect(dest);

    recipe(ctx, outGain, opts);

    // Disconnect wrapper after longest recipe tail (~1.5s) to prevent node accumulation
    setTimeout(() => {
      try { outGain.disconnect(); if (lastNode !== outGain) lastNode.disconnect(); } catch (_) {}
    }, 1700);
    return true;
  } catch (_) {
    return false;
  }
}

/**
 * Optional adaptive Web Audio drone/pulse fallback for music if an MP3 hasn't loaded yet.
 */
export class ProceduralMusicBed {
  constructor(ctx, dest) {
    this.ctx = ctx;
    this.dest = dest;
    this.active = false;
    this.state = 'menu';
    this.timer = null;
    this.step = 0;
    this.bus = null;
  }

  start(state = 'p1_base') {
    if (!this.ctx || !this.dest) return;
    this.state = state;
    if (this.active) return;
    this.active = true;
    this.bus = this.ctx.createGain();
    this.bus.gain.setValueAtTime(0.001, this.ctx.currentTime);
    this.bus.gain.linearRampToValueAtTime(0.32, this.ctx.currentTime + 0.6);
    this.bus.connect(this.dest);

    const tick = () => {
      if (!this.active || !this.ctx || this.ctx.state !== 'running') return;
      const isP2 = this.state.includes('p2') || this.state.includes('secret');
      const isCalm = this.state === 'menu' || this.state === 'victory' || this.state === 'opening';
      const root = isP2 ? 87.31 : (this.state === 'victory' ? 65.41 : 73.42); // F2 / C2 / D2
      const scale = isP2 ? [1, 1.06, 1.33, 1.5, 1.78] : [1, 1.189, 1.335, 1.5, 1.68];
      const note = root * scale[this.step % scale.length];

      // Deep dark soulslike cello/synth pulse
      playTone(this.ctx, this.bus, {
        type: isCalm ? 'sine' : 'sawtooth',
        f0: note,
        dur: isCalm ? 0.9 : 0.36,
        attack: isCalm ? 0.12 : 0.015,
        gain: isCalm ? 0.16 : 0.22,
        filterFreq: isP2 ? 900 : 480,
      });
      if (!isCalm && this.step % 2 === 0) {
        playSubImpact(this.ctx, this.bus, { weight: 0.45, fStart: 92, fEnd: 36, dur: 0.22, crack: false });
      }
      if (isP2 && this.step % 4 === 2) {
        playTone(this.ctx, this.bus, { type: 'triangle', f0: note * 4, dur: 0.5, attack: 0.04, gain: 0.08 });
      }
      this.step++;
      const intervalMs = isCalm ? 750 : (isP2 ? 215 : 254);
      this.timer = setTimeout(tick, intervalMs);
    };
    tick();
  }

  setState(state) {
    this.state = state;
  }

  stop() {
    this.active = false;
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    if (this.bus && this.ctx) {
      try {
        const now = this.ctx.currentTime;
        this.bus.gain.cancelScheduledValues(now);
        this.bus.gain.linearRampToValueAtTime(0.0001, now + 0.35);
        const b = this.bus;
        setTimeout(() => { try { b.disconnect(); } catch (_) {} }, 420);
      } catch (_) {}
      this.bus = null;
    }
  }
}

export function attach(amOrOpts) {
  const audioManager = amOrOpts?.audioManager || amOrOpts;
  if (audioManager && typeof audioManager.registerModule === 'function' && !audioManager.modules?.proceduralFallbacks) {
    audioManager.registerModule('proceduralFallbacks', {
      play: playProceduralFallback,
      has: hasProceduralFallback,
      catalog: getFallbackCatalog,
      ProceduralMusicBed,
    });
  }
}

export default {
  playProceduralFallback,
  hasProceduralFallback,
  getFallbackCatalog,
  ProceduralMusicBed,
  playTone,
  playNoise,
  playSubImpact,
  playWhoosh,
  playGlassBurst,
  playPrismChord,
  attach,
};
