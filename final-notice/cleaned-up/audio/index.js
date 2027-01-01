// Final Notice | Three buses in one room. The entire graph stays on Web Audio
// so level changes and the silence before a cut follow the audio clock.
import { init as dialogue } from './dialogue.js';
import { init as scenes } from './scene.js';
import { init as music } from './music.js';
import { init as attacks } from './attacks.js';
import { init as foley } from './foley.js';
import voss from './voss.js';
import cast from './cast.js';

const db = decibels => 10 ** (decibels / 20);
const clamp = (x, a, b) => Math.min(b, Math.max(x, a));
const preference = 'clean.halcyon.sound.muted';

function fader(ac, into, value = 1) {
  const node = ac.createGain();
  node.gain.value = value;
  node.connect(into);
  return node;
}

// Short, decorrelated reflections from marble and glass, rolled off to leave
// the dry attack and high-frequency tells intact. No runtime IRs to decode.
function space(ac, into) {
  const room = ac.createBiquadFilter();
  room.type = 'highpass';
  room.frequency.value = 220;
  const air = ac.createBiquadFilter();
  air.frequency.value = 5400;
  room.connect(air);
  for (const [dt, pan, gain] of [[.039, -.8, .069], [.057, .7, .049], [.093, -.4, .031]]) {
    const wall = ac.createDelay(.12);
    wall.delayTime.value = dt;
    const position = ac.createStereoPanner();
    position.pan.value = pan;
    air.connect(wall).connect(position).connect(fader(ac, into, gain));
  }
  return room;
}

function samples(ac, audio) {
  const pending = new Map();
  const buffers = new Map();
  const playing = new Set();
  const packed = new Map();
  let bytes = 0, closed = false;
  // A line is wanted the moment it is spoken and useless a third of a second
  // later. From a website the trip alone can take that long, so collect the
  // small files behind the title. They are still decoded only when used.
  async function collect(urls) {
    for (const url of urls) {
      if (closed) return;
      if (packed.has(url) || pending.has(url) || buffers.has(url)) continue;
      try {
        const response = await fetch(url, {priority: 'low'});
        if (response.ok) packed.set(url, await response.arrayBuffer());
      } catch { return; }
    }
  }
  function fetched(url) {
    return packed.has(url) ? Promise.resolve(packed.get(url).slice(0)) : fetch(url).then(response => {
      if (!response.ok) throw Error(String(response.status));
      return response.arrayBuffer();
    });
  }
  async function load(url) {
    if (!url) return null;
    if (typeof url !== 'string') return url;
    if (buffers.has(url)) return buffers.get(url);
    if (pending.has(url)) return pending.get(url);
    const request = fetched(url).then(data => ac.decodeAudioData(data)).then(buffer => {
      // Keep signature effects hot. Long music cues are cached by the score
      // director. Dialogue beyond the cache window can be decoded on demand.
      const size = buffer.length * buffer.numberOfChannels * 4;
      if (size < 12e6) {
        while (bytes + size > 67e6 && buffers.size) {
          const [key, oldest] = buffers.entries().next().value;
          bytes -= oldest.length * oldest.numberOfChannels * 4;
          buffers.delete(key);
        }
        buffers.set(url, buffer);
        bytes += size;
      }
      return buffer;
    }).catch(error => {
      console.warn('Sample unavailable', url, error);
      return null;
    }).finally(() => pending.delete(url));
    pending.set(url, request);
    return request;
  }
  function play(url, options = {}) {
    const {
      gain = 1, rate = 1, pan = 0, bus = 'fx', loop = false,
      attack = 0, delay = 0, duration = null, offset = 0, end
    } = options;
    const output = typeof bus === 'string' ? audio[bus] : bus;
    const amp = ac.createGain();
    amp.gain.value = gain;
    const when = ac.currentTime + Math.max(delay, 0);
    let stopped = false;
    let position;
    function clear() {
      if (!playing.delete(handle)) return;
      amp.disconnect();
      position?.disconnect();
      handle.source?.disconnect();
      end?.();
    }
    const handle = {
      gain: amp, source: null, startedAt: when,
      stop(fade = .05) {
        if (stopped || !playing.has(handle)) return;
        stopped = true;
        if (!handle.source) { clear(); return; }
        const now = ac.currentTime;
        const level = amp.gain.value;
        amp.gain.cancelScheduledValues(now);
        amp.gain.setValueAtTime(level, now);
        amp.gain.linearRampToValueAtTime(0, now + Math.max(0, fade));
        handle.source.stop(now + Math.max(0, fade) + .003);
      }
    };
    playing.add(handle);
    function start(buffer) {
      if (!buffer || stopped || ac.state === 'closed') return clear();
      // Avoid belated attacks after a stall or before the first user gesture.
      if (!loop && ac.state !== 'running' && !navigator.userActivation?.isActive) return clear();
      if (!loop && bus !== 'music' && ac.currentTime - when > .35) return clear();
      const source = handle.source = ac.createBufferSource();
      source.buffer = buffer;
      source.loop = loop;
      source.playbackRate.value = clamp(rate, .1, 4);
      source.connect(amp);
      if (pan) {
        position = ac.createStereoPanner();
        position.pan.value = clamp(pan, -1, 1);
        amp.connect(position).connect(output);
      } else amp.connect(output);
      const t = handle.startedAt = Math.max(when, ac.currentTime);
      if (attack > 0) {
        amp.gain.setValueAtTime(0, t);
        amp.gain.linearRampToValueAtTime(gain, t + attack);
      }
      source.onended = clear;
      if (duration == null) source.start(t, offset);
      else source.start(t, offset, duration);
    }
    if (url && typeof url !== 'string') start(url);
    else if (buffers.has(url)) start(buffers.get(url));
    else load(url).then(start);
    return handle;
  }
  return { load, play, collect, close() {
    closed = true;
    for (const handle of playing) handle.stop(0);
    buffers.clear();
    pending.clear();
    packed.clear();
  }};
}

export function init(ctx) {
  const Context = window.AudioContext || window.webkitAudioContext;
  let ac;
  try { ac = Context && new Context({latencyHint: 'interactive'}); }
  catch { /* Keep the complete script available when the device is busy. */ }
  if (!ac) return dialogue(ctx);
  let muted = false, volume = .87;
  try { muted = localStorage.getItem(preference) === '1'; } catch {}
  const master = fader(ac, ac.destination, muted ? 0 : volume);
  const limiter = ac.createDynamicsCompressor();
  limiter.threshold.value = -9;
  limiter.knee.value = 7;
  limiter.ratio.value = 14;
  limiter.attack.value = .002;
  limiter.release.value = .17;
  limiter.connect(master);
  const room = space(ac, limiter);
  const filter = ac.createBiquadFilter();
  filter.frequency.value = 21800;
  filter.Q.value = -.5;
  filter.connect(limiter);
  const score = fader(ac, filter, db(-8));
  const effects = fader(ac, filter, db(-4));
  const speech = fader(ac, limiter);
  effects.connect(room);
  speech.connect(fader(ac, room, .65));
  const audio = {
    ac, master, limiter,
    music: fader(ac, score), fx: fader(ac, effects), voice: fader(ac, speech),
    ui: fader(ac, limiter, db(-5))
  };
  const levels = { music:100, fx:100, voice:100 };
  const levelKey = 'clean.halcyon.sound.levels';
  function setLevel(bus, value, persist = true) {
    if (!Object.hasOwn(levels, bus) || !Number.isFinite(value)) return;
    levels[bus] = clamp(value, 0, 100);
    const volume = (levels[bus] / 100) ** 1.6;
    smooth(audio[bus].gain, volume, .012);
    if (bus === 'fx') smooth(audio.ui.gain, volume * db(-5), .012);
    if (persist) {
      try { localStorage.setItem(levelKey, JSON.stringify(levels)); } catch {}
    }
  }
  try {
    const saved = JSON.parse(localStorage.getItem(levelKey));
    if (saved) for (const bus in levels) setLevel(bus, saved[bus], false);
  } catch {}
  const player = samples(ac, audio);
  audio.load = player.load;
  audio.play = player.play;
  function smooth(param, value, time) {
    param.cancelScheduledValues(ac.currentTime);
    param.setTargetAtTime(value, ac.currentTime, time);
  }
  function refresh() {
    smooth(master.gain, muted || document.hidden ? 0 : volume, .015);
  }
  function setMuted(value) {
    muted = !!value;
    try { localStorage.setItem(preference, muted ? '1' : '0'); } catch {}
    refresh();
    ctx.emit('mute', {muted});
  }
  function setVolume(value) {
    if (Number.isFinite(value)) volume = clamp(value, 0, 1);
    refresh();
  }
  function unlock() {
    if (ac.state !== 'running' && ac.state !== 'closed') ac.resume().catch(() => {});
  }
  function key(event) {
    unlock();
    if (event.code === 'KeyM' && !ctx.capturingBinding && !event.repeat && !event.altKey &&
        !event.ctrlKey && !event.metaKey) setMuted(!muted);
  }
  const hooks = new AbortController();
  const opts = {capture:true, signal:hooks.signal};
  window.addEventListener('pointerdown', unlock, opts);
  window.addEventListener('click', unlock, opts);
  window.addEventListener('keydown', key, opts);
  document.addEventListener('visibilitychange', refresh, opts);
  const unnav = ctx.on('nav', unlock);
  let mix = '';
  function balance() {
    const paused = ctx.state.mode === 'pause';
    const active = !!ctx.state.talker && levels.voice > 5;
    // Let the killing blow cut through before the slow-motion shot closes
    // around the victim. Reopen the room before the camera cuts to the desk.
    const ko = ['victory', 'defeat'].includes(ctx.state.mode) &&
        ctx.state.modeTime > .105 && ctx.state.modeTime < .62;
    const next = paused ? 'pause' : (active ? 'under' : 'full') + (ko ? '-ko' : '');
    if (mix === next) return;
    mix = next;
    const speed = active || paused ? .025 : .19;
    smooth(filter.frequency, paused ? 830 : ko ? 1430 : 21800, ko ? .035 : .06);
    smooth(score.gain, db(paused ? -16 : active ? -12 : -8), speed);
    smooth(effects.gain, db(paused ? -26 : active ? -9 : -4), speed);
  }
  const systems = [dialogue, scenes, music, attacks, foley].map(build => build(ctx, audio));
  // Props first, then the first employee, Sterling and everybody after that.
  const lines = script => Object.values(script).flat().map(line => line.url);
  const wanted = () => [
    ...['typing', 'desk', 'glass', 'sconce', 'needles', 'drone', 'crystals'].map(id => 'audio/scene/' + id + '.mp3'),
    ...lines(cast[0]), ...lines(voss), ...cast.slice(1).flatMap(lines)
  ];
  let collecting = false;
  return {
    ...audio, setVolume, setMuted, levels, setLevel,
    get muted(){ return muted; },
    update(dt) {
      for (const system of systems) system?.update?.(dt);
      balance();
      if (!collecting && ctx.ready && !navigator.connection?.saveData) {
        collecting = true;
        player.collect(wanted());
      }
    },
    dispose() {
      hooks.abort();
      unnav();
      for (const system of systems) system?.dispose?.();
      player.close();
      ac.close();
    }
  };
}
