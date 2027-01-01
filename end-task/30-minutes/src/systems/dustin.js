// DUSTIN (s69): the robot vacuum. Nobody remembered to lay him off, so he keeps cleaning up after every blow, all through the fight.
// He eats the debris that lies around, hops when the floor breaks next to him, and can be run over (please don't).
import * as THREE from 'three';
import { Kit } from '../room/furniture.js';
const EAT = ['paper', 'chunk', 'key', 'splinter', 'coin', 'shard', 'floppy', 'foam', 'tile', 'metal'];
export default {
  id: 'dustin', order: 60,
  init(G) {
    const k = new Kit(); k.cyl(.3, .1, 0, .08, 0, 0x23262d, { n: 28 }).cyl(.27, .02, 0, .14, 0, 0x3a3f49, { n: 28 }).cyl(.07, .05, 0, .17, .02, 0x15171b, { n: 18 }).box(.3, .06, .05, 0, .08, .275, 0x6b7280, { skip: 1 }).cyl(.03, .012, 0, .155, -.16, 0x58ff9a, { glow: 2.2, skip: 1 }).box(.16, .004, .07, 0, .152, .16, 0xf4f1e6, { skip: 1 });
    const o = this.o = k.done('dustin'); G.scene.add(o); this.x = 11; this.z = 7.5; this.y = 0; this.vy = 0; this.a = 2.4; this.t = 0; this.bag = 0; this.eaten = 0; this.dead = false; this.flip = 0; this.turn = 0; this.i = 0; G.dustin = this;
    G.bus.on('impact', e => { if (this.dead || !e) return; const th = e.th || e, d = Math.hypot(this.x - (e.x ?? th.x), this.z - (e.z ?? th.z)); if (d < (th.r ?? 2) + 1.2 && this.y <= 0) { this.vy = 4.5 + Math.random() * 2; this.sp = (Math.random() < .5 ? -1 : 1) * 9; const l = d || 1; this.kx = (this.x - (e.x ?? th.x)) / l * 3; this.kz = (this.z - (e.z ?? th.z)) / l * 3; } });
    const back = () => { if (this.dead) { this.dead = false; this.x = 11; this.z = 7.5; this.y = 0; this.vy = 0; this.a = 2.4; } }; G.bus.on('empEnter', back); G.bus.on('runStart', back);
  },
  update(G, dt) {
    const o = this.o, D = G.destroy, on = !this.dead && G.boss?.phase !== 2 && D?.mode !== 'os' && G.state !== 'title'; o.visible = on; if (!on || !dt || !D) return; this.t += dt;
    if (this.y > 0 || this.vy > 0) { this.vy -= 15 * dt; this.y += this.vy * dt; this.x += (this.kx || 0) * dt; this.z += (this.kz || 0) * dt; this.flip += this.sp * dt; if (this.y <= 0) { this.y = 0; this.vy = 0; this.stun = Math.cos(this.flip) < 0 ? 2.6 : .5; this.flip = Math.cos(this.flip) < 0 ? Math.PI : 0; G.sfx?.('plastic-smash', { pos: { x: this.x, y: .1, z: this.z }, vol: .22, rate: 1.5 }); } }
    else if (this.stun > 0) { this.stun -= dt; if (this.stun <= 0 && this.flip) { this.vy = 2.4; this.sp = Math.PI / .32; this.kx = this.kz = 0; } }
    else {
      if (this.turn > 0) { this.turn -= dt; this.a += this.td * dt * 2.6; } else {
        const nx = this.x + Math.sin(this.a) * .55, nz = this.z + Math.cos(this.a) * .55; let bump = Math.abs(nx) > 17.4 || Math.abs(nz) > 12.4 || (G.arena.solids || []).some(s => !s.broken && Math.hypot(s.x - nx, s.z - nz) < (s.r || .5) + .1); const e = G.emp?.pos; if (e && Math.hypot(e.x - nx, e.z - nz) < .5) bump = true;
        if (bump) { this.turn = .4 + Math.random() * .8; this.td = Math.random() < .5 ? -1 : 1; } else { this.x += Math.sin(this.a) * 1.15 * dt; this.z += Math.cos(this.a) * 1.15 * dt; this.a += Math.sin(this.t * .7) * .25 * dt; }
      }
      const p = D.pools?.[EAT[this.i = (this.i + 1) % EAT.length]]; if (p) for (let i = 0; i < p.high; i++) if (p.st[i] === 2 && Math.abs(p.p[i * 3] - this.x) < .4 && Math.abs(p.p[i * 3 + 2] - this.z) < .4 && p.s[i * 3] < 1.3) { p.kill(i); p.flush(); this.bag++; this.eaten++; if (G.save) G.save.dustin = (G.save.dustin || 0) + 1; }
      if (this.bag >= 30) { this.bag = 0; this.stun = .8; D.burst('paper', { x: this.x, y: .25, z: this.z }, 16, { speed: 1.5, up: 7 }); D.burst('chunk', { x: this.x, y: .25, z: this.z }, 6, { speed: 1.5, up: 6, size: .5 }); G.sfx?.('beep-long', { pos: { x: this.x, y: .2, z: this.z }, vol: .25 }); }
    }
    const L = G.arena; this.x = Math.max(-L.hx + .5, Math.min(L.hx - .5, this.x)); this.z = Math.max(-L.hz + .5, Math.min(L.hz - .5, this.z));
    const b = G.boss?.pos, v = G.boss?.vel; if (b && this.y < .3 && Math.hypot(b.x - this.x, b.z - this.z) < .75 && v && Math.hypot(v.x, v.z) > 1.6) { this.dead = true; o.visible = false; const c = { x: this.x, y: .2, z: this.z }; D.burst('metal', c, 8, { speed: 4, up: 6, size: .5 }); D.burst('key', c, 14, { speed: 4, up: 6, color: 0x2a2d34 }); D.burst('paper', c, 14, { speed: 3, up: 7 }); D.charge('Dustin. He was the last one working', 299, c); G.sfx?.('plastic-smash', { pos: c, vol: .7 }); if (G.save) { G.save.dustinDead = (G.save.dustinDead || 0) + 1; } G.bus.emit('dustin', { dead: true, eaten: this.eaten }); return; }
    o.position.set(this.x, this.y + Math.abs(Math.sin(this.flip)) * .12 + (Math.cos(this.flip) < 0 ? .17 : 0), this.z); o.rotation.set(this.flip, this.a, 0, 'YXZ');
  }
};
