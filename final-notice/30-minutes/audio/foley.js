// Directional Foley for the two fighters. Every cue in this bank was edited
// down to its transient, so the game clock can start a hit on the contact frame.
import { cues } from './foley/bank.js';

const clamp = (x, min = 0, max = 1) => Math.max(min, Math.min(max, x));
const jitter = (width = .065) => 1 + (Math.random() * 2 - 1) * width;
const shoe = ['run', 'step', 'run', 'run', 'step', 'step', 'step', 'step'];
const solePitch = [1.12, .91, 1.07, .97, 1.09, .89, 1.02, .85];
const timing = {victory:1.27, defeat:1.4, win:2.6};
// Match the individual entrance gestures in staff/motion.js. The typing
// ends in a hard return and the shears catch the light as they snap shut.
const presentations = [
  [[1.12, 'lift0', .34, .89]],
  [[.89, 'lift1', .37, .96]],
  [[.87, 'lift2', .27, 1.09]],
  [[.22, 'lift3', .47, .9], [1.03, 'drop3', .42, 1.03]],
  [[.96, 'lift4', .37, 1.09]],
  [[.87, 'lift5', .48, 1]],
  [[.63, 'lift6', .32, .83], [1.01, 'drop6', .54, 1.14]],
  [[.41, 'lift7', .41, .79]]
];

export function init(ctx, audio) {
  const s = ctx.state, ac = audio.ac;
  const hooks = [], loops = {};
  const on = (event, fn) => hooks.push(ctx.on(event, fn));
  let bank, disposed = false;
  audio.load('audio/foley/bank.wav').then(buffer => {
    if (disposed || !buffer) return;
    bank = buffer;
    // Isolate the crossfaded loop seams. Motion can then continuously
    // accelerate and slow down without entering an adjacent sound.
    for (const key of ['wheel','soar']) {
      const [start, length] = cues[key];
      const n = Math.round(start * buffer.sampleRate);
      const slice = ac.createBuffer(1, Math.round(length * buffer.sampleRate), buffer.sampleRate);
      slice.copyToChannel(buffer.getChannelData(0).subarray(n, n + slice.length), 0);
      loops[key] = slice;
    }
  });

  function pan(actor) {
    const camera = ctx.camera, right = camera.matrixWorld.elements;
    const x = actor.x - camera.position.x, z = actor.z - camera.position.z;
    return clamp((x * right[0] + z * right[2]) / (1 + Math.hypot(x, z)), -.78, .78);
  }
  function rangeGain() {
    const d = Math.hypot(s.boss.x-s.enemy.x, s.boss.z-s.enemy.z);
    return 1 - .49 * clamp((d - 3) / 13);
  }
  function play(key, gain, actor, rate = 1, delay = 0, bus = 'fx') {
    if (!bank || disposed) return;
    const [offset, duration] = cues[key];
    const p = typeof actor === 'number' ? actor : pan(actor);
    return audio.play(bank, {offset, duration, gain, rate, delay, pan:p, bus});
  }

  // Vary the physical performance, not just the pitch of one syllable.
  // If a line wins the dialogue channel, its speaker stops exerting.
  const lastTake = {};
  let voice, speaker, vocalUntil = 0;
  function hush() {
    voice?.stop(.036);
    voice = null;
  }
  on('speech', ({id}) => { if (id === speaker) hush(); });
  function grunt(id, action, gain, lethal = false) {
    if (s.talker?.id === id || (!lethal && ac.currentTime < vocalUntil)) return;
    if (s.talker && action !== 'ouch') return;
    const ceo = id < 0;
    const key = action + (ceo ? 8 : id);
    const choice = (1 + (lastTake[key] ?? 0) + Math.floor(Math.random() * 2)) % 3;
    const take = lastTake[key] = action === 'tired' ? 0 : lethal ? 2 : choice;
    hush();
    speaker = id;
    const pitch = ceo && s.phase === 2 ? .75 : lethal ? .91 : 1;
    voice = play(key + take, gain, ceo ? s.boss : s.enemy, pitch * jitter(.024));
    vocalUntil = ac.currentTime + (action === 'swing' ? .46 : .65);
  }

  let windup, planted = false, waitingForSip = false;
  function warn(move) {
    const heavy = move.damage >= 16 || move.style === 'slam' || move.style === 'leap';
    const clip = move.ranged ? 'cast' : heavy ? 'heavy' : 'flash';
    // Keep the final tell audible even when the projectile comes from far away.
    play(clip, (heavy ? .69 : .55) * (.78 + .22 * rangeGain()), s.enemy, jitter(.033));
    if (heavy || Math.random() < .39) grunt(move.index, 'swing', .41 * rangeGain());
  }
  on('enemyAttack', move => {
    windup = move;
    planted = false;
    const guarding = move.parry || move.style === 'guard';
    const scale = clamp(.4 / move.windup, .84, 1.21);
    play('lift' + move.index, (guarding ? .62 : .46) * rangeGain(), move, scale * jitter());
  });
  on('enemyStrike', move => {
    if (windup) warn(move);
    windup = null;
  });
  on('hit', event => {
    const {target, damage, phase, lethal, move} = event;
    if (target === 'boss') {
      if (move?.name === "Founder's Clause") {
        play('guard', .72, s.boss, .63);
        return;
      }
      const strength = clamp((damage - 8) / 14);
      const rate = (1.09 - .21 * strength) * jitter(.046);
      play('hit' + s.index, .77 + .25 * strength, s.boss, rate);
      if (phase === 2) play('cloudHit', .53, s.boss, jitter(.12), .027);
      if (lethal || damage >= 18) play('crash', lethal ? .71 : .31, 0, lethal ? .76 : 1.14);
      grunt(-1, 'ouch', lethal ? .68 : .52, lethal);
    } else {
      windup = null;
      waitingForSip = false;
      grunt(s.index, 'ouch', (lethal ? .74 : .56) * rangeGain(), lethal);
    }
  });
  on('miss', ({target, reason, move}) => {
    if (target === 'boss') {
      // Let a missed thrust whistle past the ear on the side it crossed.
      // A gavel or a jumping strike still hits the floor on the downswing.
      const e = s.enemy, b = s.boss;
      const reach = move?.range ?? 3;
      const x = e.x - Math.sin(e.yaw) * reach;
      const z = e.z - Math.cos(e.yaw) * reach;
      const right = ctx.camera.matrixWorld.elements;
      const side = clamp(((x-b.x)*right[0] + (z-b.z)*right[2])*.49, -.77, .77);
      play('whiff', .58 * rangeGain(), side, move?.ranged ? 1.32 : jitter(.15));
      if (move?.style === 'slam' || move?.style === 'leap') {
        play('drop' + s.index, .25 * rangeGain(), side, .91 * jitter(), .067);
      }
    } else if (reason === 'block') {
      // attacks.js supplies the parry ring, here we hear the actual weapon.
      play('hit' + s.index, .34, s.enemy, 1.13);
    }
  });
  on('weaponDrop', contact => {
    const force = clamp(contact.force);
    play('drop' + contact.index, .12 + .52 * force, contact, (1.23 - .28 * force) * jitter(.04));
  });

  // The chair has inertia. Wheel noise responds to actual travel, squeaks
  // only to hard braking, and the leather creaks when the seat swings round.
  let bed, lastYaw = 0, rolling = false, squeakAt = 0, turnAt = 0;
  let lastX, lastZ, clackAt = 0;
  const wheels = new Int8Array(5).fill(-1);
  function crossJoints(speed) {
    // Outer and inner bearings ride over the circular slab joints at
    // different instants. Read the five actual contact points on the rig.
    const casters = ctx.bossRig?.casters;
    if (!casters) return;
    for (let i = 0; i < casters.length; ++i) {
      const m = casters[i].matrixWorld.elements;
      const r = Math.hypot(m[12], m[14]);
      const tile = r < 3.32 ? 0 : r < 6.22 ? 1 : r < 9.2 ? 2 : r < 12.03 ? 3 : 4;
      const before = wheels[i];
      wheels[i] = tile;
      if (before < 0 || tile === before || clackAt > s.time || speed < .18) continue;
      const brass = tile === 0 || before === 0;
      const hit = {x:m[12], z:m[14]};
      play('step' + (i%4), .085 * speed, hit, 1.56 * jitter());
      if (brass) play('lift5', .058 * speed, hit, 1.75 * jitter(), .01);
      clackAt = s.time + .072;
    }
  }
  function quietMotion() {
    bed?.stop(.15);
    bed = null;
    lastX = lastZ = undefined;
    wheels.fill(-1);
    rolling = false;
  }
  function motion(dt) {
    const boss = s.boss, cloud = s.phase === 2;
    const key = cloud ? 'soar' : 'wheel';
    if (!bed && loops[key]) {
      bed = audio.play(loops[key], {loop:true, gain:0, pan:-.13});
      lastYaw = boss.yaw;
    }
    if (!bed?.source) return;
    const velocity = Math.hypot(boss.vx, boss.vz);
    const travel = lastX === undefined || dt <= 0 || s.hitstop > 0
      ? velocity : Math.hypot(boss.x-lastX, boss.z-lastZ) / dt;
    lastX = boss.x;
    lastZ = boss.z;
    const speed = clamp(travel / (cloud ? 5.5 : 3.85));
    if (!cloud) crossJoints(speed);
    const gain = cloud ? .046 + .145 * speed : .21 * Math.sqrt(speed);
    const pitch = cloud ? .85 + .31 * speed : .43 + .79 * speed;
    bed.gain.gain.setTargetAtTime(gain, ac.currentTime, .049);
    bed.source.playbackRate.setTargetAtTime(pitch, ac.currentTime, .078);
    const angle = boss.yaw - lastYaw;
    const turning = Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle)));
    lastYaw = boss.yaw;
    if (turning > 2.08 * dt && s.time >= turnAt) {
      play(cloud ? 'feather' : 'turn', cloud ? .18 : .14, boss, jitter(.12));
      turnAt = s.time + 1.26;
    }
    if (speed > .67) rolling = true;
    if (rolling && speed < .27) {
      rolling = false;
      if (!cloud && s.time >= squeakAt) {
        play('skid', .17, boss, jitter(.15));
        squeakAt = s.time + 1.23;
      }
    }
  }

  on('roll', move => {
    const speed = .56 / (s.enemy.actionDuration || .56);
    play('roll', .49 * rangeGain(), move, speed * jitter(.03));
  });
  on('dash', move => {
    play('dash', (move.readStep ? .54 : .43) * rangeGain(), move, move.readStep ? 1.27 : jitter());
  });
  on('heal', move => {
    waitingForSip = true;
    play('can', .81, move, jitter(.025), .046);
  });
  on('healed', move => {
    waitingForSip = false;
    play('restore', .64, move);
  });

  // Read the feet directly from the animated character, including the run
  // out of the lift. Shared half-cycles keep a sidestep and a dash in sync.
  let lastFoot = null, stepCounter = 0;
  function footsteps() {
    const actor = ctx.staffRig?.motion;
    if (!actor) return;
    const foot = actor.phase >= .5 ? 1 : 0;
    if (foot === lastFoot) return;
    lastFoot = foot;
    const speed = Math.hypot(actor.vx, actor.vz);
    if (speed < 1.5 || (actor.action !== 'move' && actor.action !== 'dash')) return;
    const distance = s.mode === 'enter' ? 1 : rangeGain();
    const gain = (.09 + clamp(speed / 7) * .14) * distance;
    const clip = shoe[s.index] + ((stepCounter++ + foot * 2) % 4);
    play(clip, gain, actor, solePitch[s.index] * jitter());
  }

  let breathAt = 0, heartbeat = 0, sceneAt = Infinity, flourish = 0;
  on('mode', ({mode}) => {
    sceneAt = timing[mode] ?? Infinity;
    flourish = 0;
    if (mode !== 'fight') quietMotion();
    if (mode !== 'pause' && mode !== 'fight') {
      windup = null;
      waitingForSip = false;
      breathAt = heartbeat = 0;
      lastFoot = null;
    }
    if (mode === 'enter' || mode === 'menu' || mode === 'pause') {
      hush();
      vocalUntil = 0;
    }
  });
  function update(dt) {
    if (!bank) return;
    if (s.mode === 'enter') {
      const cue = presentations[s.index][flourish];
      if (cue && s.modeTime >= cue[0]) {
        if (s.modeTime - cue[0] < .2) play(cue[1], cue[2], ctx.staffRig?.motion ?? s.enemy, cue[3]);
        flourish++;
      }
    }
    if (s.modeTime >= sceneAt) {
      if (s.mode === 'victory') play('land', .52, s.enemy, .86);
      else play('spring', .23, 0, s.mode === 'win' ? .87 : solePitch[s.index]);
      sceneAt = Infinity;
    }
    if (s.mode === 'enter' || s.mode === 'fight') footsteps();
    if (s.mode !== 'fight') return;
    motion(dt);
    const e = s.enemy;
    if (windup && e.action === 'attack') {
      const untilContact = e.windup - e.actionTime;
      // A planted lunge stops tracking earlier than a swiping attack.
      // The weight on the lead foot is the cue to move across its path.
      if (!planted && !windup.ranged && windup.aimLock > .28 && untilContact <= windup.aimLock) {
        play('step' + (s.index % 4), .34 * rangeGain(), e, .85 * solePitch[s.index]);
        planted = true;
      }
      if (untilContact <= .17) {
        warn(windup);
        windup = null;
      }
    }
    if (waitingForSip && e.action === 'heal' && e.actionTime > .42) {
      play('sip', .5, e, jitter());
      waitingForSip = false;
    }
    if (e.stamina < 24 && !s.talker && ac.currentTime >= vocalUntil && s.time > breathAt &&
        (e.action === 'idle' || e.action === 'roll' || e.action === 'move' || e.action === 'dash')) {
      grunt(s.index, 'tired', .38 * rangeGain());
      breathAt = s.time + 2.28;
    }
    if (!s.practice && s.boss.hp < 24 && s.time > heartbeat) {
      const danger = clamp(1 - s.boss.hp / 24);
      play('pulse', .17 + .16 * danger, 0, .98 + .07 * danger);
      heartbeat = s.time + .89 - .31 * danger;
    }
  }
  return {
    update,
    dispose() {
      disposed = true;
      quietMotion();
      hush();
      hooks.forEach(remove => remove());
    }
  };
}
