// One microphone at a time. Cutscenes own the channel, gameplay barks
// compete over a short window and comments from an old beat never queue.
import voss from './voss.js';
import cast from './cast.js';
import { init as reactions } from './reaction.js';
import { init as memory } from './vossMemory.js';

const CEO = -1;
const choose = choices => choices[Math.floor(Math.random() * choices.length)];
const roomTone = .035;

function jaw(data, elapsed) {
  if (!data) return .34 + .26 * Math.sin(elapsed * 24);
  const samples = data.getChannelData(0);
  const start = Math.max(0, Math.floor((elapsed + .002) * data.sampleRate));
  const end = Math.min(data.length, start + Math.floor(.046 * data.sampleRate));
  if (end <= start) return 0;
  let energy = 0;
  for (let i = start; i < end; i += 8) energy += samples[i] ** 2;
  const rms = Math.sqrt(energy * 8 / (end - start));
  return Math.min(1, Math.max(0, Math.sqrt(rms * 4.4) - roomTone));
}

export function init(ctx, audio) {
  const s = ctx.state;
  s.talker = null;
  let current, planned, offer, reply;
  let quietUntil = 0, lastMove = -1, chain = 0, clause = false;
  const reacted = new Set();
  const history = new Map();
  const hooks = [];
  const on = (name, cb) => hooks.push(ctx.on(name, cb));
  const ac = audio?.ac;
  // Remote voices are deliberately narrower than the two actors on set.
  const call = ac?.createBiquadFilter();
  const codec = ac?.createBiquadFilter();
  if (call) {
    call.type = 'highpass';
    call.frequency.value = 270;
    codec.frequency.value = 4350;
    call.connect(codec).connect(audio.voice);
  }

  function lineFor(id, key, available = Infinity, repeat = false) {
    const bank = id === CEO ? voss : cast[id];
    let lines = bank?.[key];
    if (!lines?.length) return;
    if (available < Infinity) {
      const fits = lines.filter(item => item.duration <= available * 1.08);
      if (fits.length) lines = fits;
    }
    // Exhaust a pool before repeating a take, even across instant retries.
    const last = item => history.get(item.url) ?? -Infinity;
    const oldest = Math.min(...lines.map(last));
    if (!repeat && s.time - oldest < 21) return;
    return choose(lines.filter(item => last(item) === oldest));
  }
  function elapsedOf({clip, started, rate}) {
    const clock = clip?.source && ac.state === 'running'
      ? ac.currentTime - clip.startedAt : s.time - started;
    return Math.max(0, clock) * rate;
  }
  function stop(afterHit = false) {
    if (current) {
      // Preserve the tail of a short line over the slow-motion shot.
      const left = current.line.duration - elapsedOf(current);
      if (!afterHit || left > .4) current.clip?.stop(afterHit ? .17 : .067);
    }
    current = s.talker = null;
  }
  function plan(id, key, at) {
    const line = lineFor(id, key, s.modeDuration - at - .04, true);
    if (!line) return;
    planned = {id, key, at, line};
    audio?.load(line.url);
  }
  function speak({id, key, line}) {
    const remote = id !== CEO && id !== s.index;
    const rate = Math.min(1.08, Math.max(1, line.duration / Math.max(.2, s.modeDuration - s.modeTime - .04)));
    const clip = audio?.play(line.url, {
      bus: remote ? call : 'voice',
      gain: remote ? 1.13 : 1,
      pan: remote ? .26 : 0,
      rate
    });
    history.set(line.url, s.time);
    current = {
      name: id === CEO ? 'Sterling Voss' : s.roster[id].name,
      id, key, line, clip, rate,
      started: s.time, caption: -1,
      cues: line.cues || [[0, line.text]]
    };
    // The gamepad can start a muted game on browsers which require a key
    // or a click for playback. Drive the same jaw pose from decoded PCM.
    if (clip && !clip.source) audio.load(line.url).then(data => {
      if (current?.clip === clip) current.pcm = data;
    });
    quietUntil = s.time + line.duration / rate + 1.65 + 1.18 * Math.random();
  }
  function request(id, key, priority = 1) {
    if (s.mode !== 'fight' || current || planned || id < CEO ||
        (id >= 0 && id < s.index)) return false;
    // When the next contact might end a phase, keep space for the impact
    // and the camera cut. A parry or interrupted heal can still get a line.
    const change = s.phase === 1 && (s.index >= 2 || s.practice);
    const bossLeft = s.boss.hp - (change ? 50 : 0);
    const employeeLeft = s.enemy.hp - (change && s.index === 7 ? 50 : 0);
    const danger = (!s.practice || change) && bossLeft <= 17;
    const nearEnd = employeeLeft <= 29;
    if ((danger || nearEnd) && (priority < 4 || id > s.index)) return false;
    if (danger && s.enemy.action === 'attack') return false;
    // Strong contextual reads may break silence but cannot interrupt speech.
    const gap = priority >= 5 ? .98 : priority >= 3 ? .35 : 0;
    if (s.time + gap < quietUntil || (offer && offer.priority >= priority)) return false;
    const line = lineFor(id, key);
    if (!line) return false;
    offer = {id, key, line, priority, at: offer?.at ?? s.time + .055};
    audio?.load(line.url);
    return true;
  }
  const staff = reactions(ctx, request);
  const past = memory(ctx, request);
  function boss(key, priority) {
    const cloud = 'cloud' + key[0].toUpperCase() + key.slice(1);
    return request(CEO, s.phase === 2 && voss[cloud] ? cloud : key, priority);
  }
  on('clause', () => { clause = true; });
  on('release', ({move}) => {
    chain = move.id === lastMove ? chain + 1 : 1;
    lastMove = move.id;
    if (chain === 3 && boss('spam', 3)) return;
    if (Math.random() < .76) request(CEO, 'attack' + move.id, 2);
  });
  on('hit', ({target, lethal, punish}) => {
    if (lethal) return;
    if (target === 'boss') {
      if (s.boss.hp < 24 && boss('low', 4)) return;
      if (Math.random() < .42) boss('hurt', 1);
    } else if (punish || Math.random() < .35) boss('hit', 1);
  });
  on('miss', ({target, reason}) => {
    if (target === 'enemy' && reason !== 'roll' && Math.random() < .27) boss('miss', 1);
  });
  on('healed', () => boss('heal', 2));

  on('mode', ({mode, previousMode}) => {
    stop(mode === 'victory' || mode === 'defeat');
    offer = planned = reply = null;
    const id = s.index;
    if (mode === 'intro') plan(CEO, 'intro', .24);
    if (mode === 'enter') {
      chain = 0;
      clause = false;
      const special = past.enter();
      if (cast[id]?.overtimeEnter && s.read?.variant?.id === 'overtime') plan(id, 'overtimeEnter', .09);
      else if (special && voss[special]) plan(CEO, special, .24);
      else if (!s.practice && s.run > 1 && Math.random() < .16) plan(CEO, 'enter', .42);
      else if (!s.practice || previousMode !== 'victory') plan(id, 'enter', .09);
      const entry = cast[id];
      for (const key of ['defeat', 'clause']) if (entry?.[key]?.length) audio?.load(entry[key][0].url);
      if (s.phase === 1 && id >= 2 && voss.transform?.length) audio?.load(voss.transform[0].url);
    }
    if (mode === 'transform') {
      if (clause && (s.modeDuration < 3 || voss.clauseReply)) {
        plan(id, 'clause', .03);
        reply = s.modeDuration > 3 && 'clauseReply';
      } else if (s.modeDuration > 3) plan(CEO, 'transform', .15);
      clause = false;
    }
    if (mode === 'fight') {
      quietUntil = s.time + (previousMode === 'enter' ? .58 : .19);
      if (previousMode === 'transform') {
        if (!reacted.has(id) && s.enemy.hp > 29) {
          plan(id, 'transform', .08);
          reacted.add(id);
        } else reacted.delete(id);
      }
    }
    if (mode === 'victory' && !s.practice && id < cast.length - 1) {
      const finish = past.victory();
      if (finish && voss[finish]) plan(CEO, finish, .48);
      else if (Math.random() < .58)
        plan(CEO, s.phase === 2 && voss.cloudVictory ? 'cloudVictory' : 'victory', .48);
    }
    if (mode === 'defeat') plan(id, 'defeat', 1.65);
    if (mode === 'win') plan(CEO, 'win', 4.5);
  });
  on('results', () => {
    planned = null;
    stop();
  });
  if (voss.intro?.length) audio?.load(voss.intro[0].url);

  function update(dt) {
    staff?.update?.(dt);
    if (planned && s.modeTime >= planned.at) {
      if (current) stop();
      speak(planned);
      planned = null;
      if (reply) {
        plan(CEO, reply, 1.6);
        reply = null;
      }
    }
    if (offer && s.time >= offer.at) {
      speak(offer);
      offer = null;
    }
    if (!current) return;
    const {id, name, key, clip, rate, cues, line} = current;
    const elapsed = elapsedOf(current);
    if (elapsed >= line.duration) return stop();
    if (current.caption < 0 || elapsed >= (cues[current.caption + 1]?.[0] ?? Infinity)) {
      const index = ++current.caption;
      const duration = ((cues[index+1]?.[0] ?? line.duration) - cues[index][0]) / rate;
      s.talker = {id, key, name, text:cues[index][1], duration, level:0};
      ctx.emit('speech', {...s.talker});
    }
    const value = jaw(clip?.source?.buffer || current.pcm, elapsed);
    s.talker.level += (value - s.talker.level) * (1 - Math.exp(-dt * 32));
  }
  return {
    update,
    dispose() {
      stop();
      hooks.forEach(remove => remove());
      staff?.dispose?.();
      past.dispose();
      call?.disconnect();
      codec?.disconnect();
    }
  };
}
