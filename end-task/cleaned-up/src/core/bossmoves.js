// What the chair (and later the wire) does besides attacking: push-off, spin, taunt / surge, coil. Same runner, same telegraphs. (s13)
// slot = input action. internal = doesn't count as an attack for chains, staleness and what the employees learn.
const dirYaw = (G, b) => { const w = b.wish(); return w.l > 0.2 ? Math.atan2(w.x, w.z) : G.emp ? b.yawTo(G.emp.pos) : b.yaw; };

export const P1_MOVES = [
  { id: 'kickoff', slot: 'kick', btn: 'kick', internal: true, phase: 1, hold: false, name: 'Push Off', desc: 'Both feet off the desk: one long heavy glide. Flattens whoever stands in the way.', cd: 1.5, move: 0.35, cancelAt: 0.42,
    *run(G, b, A) {
      A.pose('push', 0.14); A.track(2.2);
      const yaw = dirYaw(G, b);
      b.setVel(yaw + Math.PI, 0.7);                       // rocks back before it goes: that is the tell
      yield 0.17;
      const y2 = dirYaw(G, b);
      b.freeRoll = 0.42; b.setVel(y2, 8.6); b.tilt.vx -= 1.6;
      A.body({ r: 1.25, dur: 0.62, dmg: 12, kb: 7 });
      A.pose('glide', 0.12); A.sfx('chair_push', { vol: 0.9 }); A.fx('chair_dust', { x: b.pos.x, y: 0.05, z: b.pos.z }, { yaw: y2 + Math.PI, r: 1.2 }); A.shake(0.12, 0.15);
      yield 0.42;
      A.recovering = true; yield 0.3;
    } },
  { id: 'spin', slot: 'spin', btn: 'spin', internal: true, phase: 1, hold: false, name: 'Swivel', desc: 'Hold: the chair whirls, hits all around and swats what they throw. Let go into any attack for more power. Too long and you get dizzy.', cd: 0.6, move: 0.85, cancelAt: 0.45,
    *run(G, b, A) {
      A.pose('tuck', 0.2); b.setMove(0.6);
      let s = 0; const side = Math.sign(G.input?.side || 1) || 1;
      A.fx('chair_whoosh', b.pos, {}); A.sfx('chair_spin', { vol: 0.8 });
      while (s < 0.24) { s += (yield) || 1 / 60; A.spin(side * 13 * s / 0.24); }
      b.deflect = true; b.setMove(0.95);
      const hit = A.body({ r: 1.95, dur: 3.2, dmg: 7, every: 0.5, kb: 6 });
      let t = 0;
      do { const dt = (yield) || 1 / 60; t += dt; A.spin(side * (13 + Math.min(4, t * 2))); b.power = 1 + Math.min(0.35, t * 0.2); b.dizzy = Math.min(1, t / 3); } while (A.holding && t < 2.9);
      hit.cancel(); b.deflect = false; b.setMove(0.3);
      A.recovering = true;
      if (t >= 2.9) { b.power = 1; b.dizzy = 1; A.pose('dizzy', 0.3); A.say('Whoa. Whoa. Whoa.'); G.bus.emit('dizzy', {}); let r = 17 * side; while (Math.abs(r) > 0.4) { r *= 0.93; A.spin(r); yield; } A.spin(0); yield 1.1; }
      else { let r = 13 * side; while (Math.abs(r) > 1) { r *= 0.86; A.spin(r); yield; } A.spin(0); yield 0.12 + t * 0.14; }
    } },
  { id: 'taunt', slot: 'taunt', btn: 'taunt', internal: true, phase: 1, name: 'Performance Review', desc: 'Lean back, feet up, wait. They hate it: some come running. Survive it and your synergy grows.', cd: 4, move: 0, cancelAt: 0.5,
    *run(G, b, A) {
      A.pose('taunt', 0.25); A.track(1.6); G.bus.emit('taunt', { phase: b.phase }); const hp = b.hp;
      yield 1.05; if (b.hp >= hp) b.synergy = Math.min(1, b.synergy + 0.12);
      A.recovering = true; yield 0.2;
    } },
];

export const P2_MOVES = [
  { id: 'surge', slot: 'kick', btn: 'kick', internal: true, phase: 2, hold: false, name: 'Surge', desc: 'The whole wire shoots forward, low over the floor.', cd: 1.8, move: 0.3, cancelAt: 0.4,
    *run(G, b, A) {
      A.pose('coil', 0.16); A.track(3); b.rear = 0.2; yield 0.2;
      const y = dirYaw(G, b); b.heading = y; b.freeRoll = 0.5; b.setVel(y, 14.5);
      A.body({ r: 1.4, dur: 0.55, dmg: 16, kb: 9 }); A.pose('lunge', 0.1); A.sfx('clip_surge', { vol: 0.9 }); A.fx('sparks', { x: b.pos.x, y: 0.1, z: b.pos.z }, { yaw: y + Math.PI }); A.shake(0.2, 0.2);
      yield 0.5; A.recovering = true; yield 0.25;
    } },
  { id: 'coil', slot: 'spin', btn: 'spin', internal: true, phase: 2, name: 'Coil', desc: 'Hold: he winds himself up tight, blows glance off. Let go: the spring.', cd: 3.2, move: 0.1, cancel: false,
    *run(G, b, A) {
      A.pose('coil', 0.25); A.track(4.5); b.armor = 0.45; A.sfx('clip_coil', { vol: 0.8 });
      let t = 0; do { t += (yield) || 1 / 60; b.coil = Math.min(1, t / 0.9); } while ((A.holding && t < 1.8) || t < 0.4);
      const k = Math.min(1, t / 0.9), e = A.predict(0.42), dx = e.x - b.pos.x, dz = e.z - b.pos.z, d = Math.min(Math.hypot(dx, dz), 5 + 7 * k), y = Math.atan2(dx, dz);
      const at = { x: b.pos.x + Math.sin(y) * d, z: b.pos.z + Math.cos(y) * d };
      A.track(0); A.strike({ shape: 'circle', at, r: 2.2 + 1.1 * k, delay: 0.46, dmg: 20 + 14 * k, fx: 'slam', breaks: true });
      yield 0.1; b.armor = 1; b.coil = 0; A.pose('lunge', 0.1); A.sfx('clip_spring', {}); b.heading = y; A.lunge(d, 0.36, { yaw: y, ease: 'lin' });
      yield 0.38; A.shake(0.4 + 0.3 * k, 0.3); A.pose('slam', 0.08);
      A.recovering = true; yield 0.55 + 0.35 * k;
    } },
  { id: 'taunt2', slot: 'taunt', btn: 'taunt', internal: true, phase: 2, name: 'Helpful Tip', desc: 'A helpful tip. They hate it.', cd: 4, move: 0, cancelAt: 0.5,
    *run(G, b, A) { A.pose('taunt', 0.25); A.track(2); G.bus.emit('taunt', { phase: 2 }); const hp = b.hp; yield 1; if (b.hp >= hp) b.synergy = Math.min(1, b.synergy + 0.12); A.recovering = true; yield 0.2; } },
];
