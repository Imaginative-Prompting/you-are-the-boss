// LICENSE AGREEMENT (s30). Range + forward, takes turns with PLEASE WAIT.
// He hurls a roll of small print: it unrolls across the whole room. By standing on it you agree. The paper lies there (sticky) for as long as
// the button is held; let go and it snaps back like a blind: whoever is on it gets rolled up and delivered to his feet. Then he stamps it.
// The only thing he has that PULLS: it's for everybody who thinks far away is safe.
import * as THREE from 'three';
const ID = 'eula', W = 3.3, SEG = 4, TEX = 7, TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const say = ['I need a moment to read it.', 'This will only take a second.'], agreed = ["I'll pretend I read that.", 'Working as designed.'];   // all spoken (src/data/bosslines.js)
let V = null, n = 0;

function page(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function build(G) {
  const paper = page(512, 1086, (x, w, h) => {
    x.fillStyle = '#f3efe2'; x.fillRect(0, 0, w, h); x.fillStyle = '#d9d3bf'; for (let y = 14; y < h; y += 34) for (const sx of [14, w - 14]) { x.beginPath(); x.arc(sx, y, 6, 0, TAU); x.fill(); }
    x.fillStyle = '#1b1b22'; x.textAlign = 'center'; x.font = 'bold 50px Georgia,serif'; x.fillText('LICENSE', w / 2, 70); x.fillText('AGREEMENT', w / 2, 122); x.font = 'italic 24px Georgia,serif'; x.fillText('By standing here you agree.', w / 2, 164);
    x.textAlign = 'left'; const T = ['1. The Boss owes you nothing.', '2. See 1.', '3. Your weekend is a feature.', '4. No refunds, no returns, no exits.', '5. You have read this.', '6. You have not read this.', '7. The chair remains company property.'];
    let y = 214; for (const t of T) { x.font = 'bold 23px Georgia,serif'; x.fillStyle = '#1b1b22'; x.fillText(t, 40, y); y += 15; x.fillStyle = '#8b8778'; for (let i = 0; i < 5; i++) { x.fillRect(40, y, 430 - ((i * 97 + y) % 120) * (i === 4 ? 2 : .4), 5); y += 13; } y += 27; }
    x.fillStyle = '#c9c4b2'; x.fillRect(70, 1010, 372, 50); x.fillStyle = '#1b1b22'; x.font = 'bold 26px Verdana,sans-serif'; x.textAlign = 'center'; x.fillText('[ I AGREE ]   [ I AGREE ]', w / 2, 1044);
  }); paper.wrapT = THREE.RepeatWrapping;
  const ink = page(512, 256, (x, w, h) => { x.strokeStyle = x.fillStyle = '#ff2418'; x.lineWidth = 16; x.strokeRect(20, 24, w - 40, h - 48); x.lineWidth = 4; x.strokeRect(38, 42, w - 76, h - 84); x.font = 'bold 104px "Arial Black",Impact,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('AGREED', w / 2, h / 2 + 6, w - 100); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 420; i++) { x.globalAlpha = .55; x.fillRect((i * 193) % w, (i * 71) % h, 3 + i % 7, 2 + i % 3); } });
  const g = new THREE.Group(); g.name = 'eula'; g.visible = false;
  const pm = new THREE.MeshStandardMaterial({ map: paper, emissiveMap: paper, emissive: 0xffffff, emissiveIntensity: .22, roughness: .85, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3 });
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(W, 1).rotateX(-Math.PI / 2).translate(0, 0, .5), pm); strip.position.y = .04; strip.receiveShadow = true;
  { const uv = strip.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 1 - uv.getX(i), 1 - uv.getY(i)); }          // readable for whoever stands behind him
  const pm2 = new THREE.MeshStandardMaterial({ color: 0xf3efe2, emissive: 0xf3efe2, emissiveIntensity: .16, roughness: .8 });
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, W * 1.02, 22, 1).rotateZ(Math.PI / 2), pm2); roll.castShadow = true;
  const core = new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, W * 1.2, 10).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x3a2413, roughness: .4 })); roll.add(core);
  const wrap = new THREE.Mesh(new THREE.CylinderGeometry(.46, .4, 1.25, 16, 1, true), pm); wrap.visible = false;
  const st = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: 0x5a1f12, roughness: .3, metalness: .1 }), brass = new THREE.MeshStandardMaterial({ color: 0xc79a3e, roughness: .25, metalness: .9 }), red = new THREE.MeshStandardMaterial({ color: 0xff2418, emissive: 0xff1a08, emissiveIntensity: 1.6, roughness: .6 });
  const add = (geo, m, y) => { const o = new THREE.Mesh(geo, m); o.position.y = y; o.castShadow = true; st.add(o); }; add(new THREE.BoxGeometry(4, .16, 2), red, .08); add(new THREE.BoxGeometry(4.1, .5, 2.1), wood, .42); add(new THREE.CylinderGeometry(.34, .6, 1.1, 14), brass, 1.2); add(new THREE.SphereGeometry(.72, 18, 12), wood, 2.2); st.visible = false;
  const mark = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.1).rotateX(-Math.PI / 2).rotateY(Math.PI), new THREE.MeshBasicMaterial({ map: ink, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5 })); mark.position.y = .055; mark.visible = false; mark.renderOrder = 3;
  g.add(strip, roll, wrap, st, mark); G.scene.add(g); return { g, strip, roll, wrap, st, mark, paper };
}

// the picture: s = how far it is unrolled (m), S = state
function put(S, len, inHand) {
  const v = S.V; if (!v) return; v.g.visible = true; v.g.position.set(S.x, 0, S.z); v.g.rotation.y = S.yaw; const r = .62 - .34 * clamp(len / 22, 0, 1);
  v.strip.visible = len > .05; v.strip.scale.z = Math.max(.01, len); v.paper.repeat.y = len / TEX; v.roll.scale.set(1, r, r);
  if (inHand != null) { v.roll.visible = true; v.roll.position.set(0, 3.5 - inHand * .3, -.4 - inHand * .9); v.roll.rotation.x = -inHand * .8; } else { v.roll.visible = len > .3; v.roll.position.set(0, r + .03, len); v.roll.rotation.x = len / r; }
}

function* life(G, b, A, S) {
  const L = S.L, at = d => ({ x: S.x + Math.sin(S.yaw) * d, z: S.z + Math.cos(S.yaw) * d }); let t = 0, zone = null; const v = S.V;
  try {
    while (t < .72) { t += (yield) || 1 / 60; put(S, L * clamp((t - .22) / .46, 0, 1)); }
    zone = A.zone({ shape: 'line', at: at(0), yaw: S.yaw, len: L, w: W, dur: 9, slow: .55, mark: false });
    while (!S.yank) yield;
    zone.dead = true; t = 0; G.sfx?.('paper-crash', { pos: at(L) }); let len = L;
    while (t < .74) {                                                         // it trembles, then it comes back
      t += (yield) || 1 / 60; len = t < .28 ? L - Math.sin(t * 90) * .12 : L * (1 - smooth((t - .28) / .44) ** .8); put(S, Math.max(len, .05));
      const e = S.caught; if (e && !e.dead) { const d = Math.min(S.d0 ?? L, Math.max(2.9, len)); S.d0 = d; const p = at(d); e.pos.x = p.x; e.pos.z = p.z; e.pos.y = .15; e.yaw += .5; if (v) { v.wrap.visible = true; v.wrap.position.set(0, .85, d); v.wrap.rotation.y += .5; } }
    }
    put(S, 0); if (v) v.roll.visible = false; if (!S.caught) return;
    t = 0; const Y = 8; let hit = false; if (v) { v.st.visible = true; v.st.position.set(0, Y, 2.9); v.st.rotation.y = 0; }
    while (t < 7) { t += (yield) || 1 / 60; const e = S.caught;
      if (!hit) { const k = clamp((t - .16) / .3, 0, 1); if (v) v.st.position.y = Y - (Y - .02) * k * k * k; if (e && !e.dead) { const p = at(2.9); e.pos.x = p.x; e.pos.z = p.z; }
        if (k >= 1) { hit = true; free(S); if (v) { v.wrap.visible = false; v.mark.visible = true; v.mark.position.z = 2.9; v.mark.material.opacity = 1; } const p = at(2.9); G.sfx?.('stamp-slam', { pos: p }); A.shake(.8, .4); G.combat.hurtEmp(24, { atk: A.def, ignoreInv: true, kb: 10, dir: { x: Math.sin(S.yaw), z: Math.cos(S.yaw) }, color: 0xff3020 }); G.fx?.spawn?.('slam', { x: p.x, y: 0, z: p.z }, { r: 2.6, color: 0xff3020 }); G.bus?.emit('impact', { x: p.x, z: p.z, r: 2.4, breaks: true, dmg: 24, atk: A.def }); } }
      else if (v) { v.st.position.y = t < .85 ? .02 : .02 + (t - .85) ** 2 * 30; if (v.st.position.y > 9) v.st.visible = false; v.mark.material.opacity = clamp((7 - t) / 1.2, 0, 1); } }
  } finally { free(S); if (zone) zone.dead = true; if (v) { v.wrap.visible = v.st.visible = v.mark.visible = v.roll.visible = v.strip.visible = false; v.g.visible = false; } }
}
function free(S) { const e = S.caught; if (e) { e.grabbed = false; e.pos.y = 0; S.caught = null; } }

export const prewarm = G => { if (!G.headless && !V) try { V = build(G); } catch (e) { console.error('[eula]', e); } };

export default {
  id: ID, name: 'LICENSE AGREEMENT', phase: 1, btn: 'range', dir: 'f', cd: 9, move: .2, unlock: 3,
  when: G => !(G.hourglass && G.hourglass.stage === 'sand'),                    // while the hourglass stands, this button belongs to the hourglass
  desc: 'Unrolls the small print across the room. Whoever stands on it when it snaps back has agreed.',
  tip: 'Catches runners and healers: range > 9 m, pulls them to you. Hold: the paper keeps lying there. Let go when they step on it.',
  *run(G, b, A) {
    prewarm(G);
    if (this.live?.stop) this.live.stop();
    const S = { V: G.headless ? null : V, x: b.pos.x, z: b.pos.z, yaw: b.yaw, L: 20, yank: false, caught: null }; let fork = null, up = true;
    if (S.V) { S.V.st.visible = S.V.mark.visible = S.V.wrap.visible = false; }
    A.track(2.3); A.pose('holdBig', .4); A.say(say[n++ % say.length]); A.sfx('paper-flutter');
    const hand = A.fork(function* () { let t = 0; try { while (up) { t += (yield) || 1 / 60; S.x = b.pos.x; S.z = b.pos.z; S.yaw = b.yaw; put(S, 0, smooth(t / .5)); } } finally { if (up && S.V) S.V.g.visible = false; } });
    try {
      yield* A.windup(.62); up = false; hand.stop(); A.track(0);
      const yaw = S.yaw = b.yaw, s = Math.sin(yaw), c = Math.cos(yaw), hx = (G.arena?.hx ?? 17) + .3, hz = (G.arena?.hz ?? 13) + .3; S.x = b.pos.x + s * 1.1; S.z = b.pos.z + c * 1.1;
      const L = S.L = clamp(Math.min(Math.abs(s) > .01 ? ((s > 0 ? hx : -hx) - S.x) / s : 99, Math.abs(c) > .01 ? ((c > 0 ? hz : -hz) - S.z) / c : 99), 5, 26), q = L / SEG;
      A.pose('throwR', .14); A.sfx('whoosh-heavy'); A.sfx('paper-wave');
      for (let i = 0; i < SEG; i++) A.strike({ shape: 'line', at: { x: S.x + s * q * i, z: S.z + c * q * i }, yaw, len: q, w: W, delay: .3 + i * .1, dmg: 14, kb: 2, group: 'out', gap: 2, fx: i ? false : 'impact', breaks: true });
      fork = this.live = A.fork(() => life(G, b, A, S));
      yield .85; let h = 0; if (A.holding) { A.pose('gripR', .2); G.bus?.emit('hold', { id: ID, atk: this }); while (A.holding && h < 1.6) h += (yield) || 1 / 60; G.bus?.emit('release', { id: ID, held: h, atk: this }); }
      // the blind goes up
      A.pose('swingL', .2); A.sfx('grab_snap'); S.yank = true; A.shake(.25, .2); const back = yaw + Math.PI;
      for (let i = 0; i < SEG; i++) { const far = L - q * i; A.strike({ shape: 'line', at: { x: S.x + s * far, z: S.z + c * far }, yaw: back, len: q, w: W, delay: .32 + i * .09, dmg: 10, kb: 1, group: 'in', gap: 2, fx: false, why: 'NOWHERE TO GO', onHit: e => { if (e.dead || S.caught) return; S.caught = e; e.grabbed = true; e.grabbedBy = b; G.bus?.emit('grab', { emp: e, atk: this }); } }); }
      yield .74;
      if (S.caught) { A.pose('raise', .14); A.say(agreed[n % agreed.length]); yield .44; A.pose('slam', .1); A.recover(); yield .8; } else { A.recover(); A.pose('slump', .3); yield 1; }
    } finally { up = false; hand.stop(); if (!S.yank) S.yank = true; if (!fork && S.V) S.V.g.visible = false; }   // hand.stop(): broken off in the wind-up, the roll must not be shown again
  },
};
