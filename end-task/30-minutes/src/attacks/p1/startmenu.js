// START MENU: he presses BEGIN. A 90s menu slab rises beside him and swings across the room like a door; its submenu
// unfolds out to whoever rolled away; then "Shut Down..." and the whole menu falls over sideways.
import * as THREE from 'three';

const W1 = 3.7, H1 = 3.6, R0 = 1.1, W2 = 4.2, H2 = 2.9;
const MAIN = ['Programs', 'Documents', 'Settings', 'Find', 'Help', 'Run...', '-', 'Shut Down...'];
const SUB = ['Severance', 'Your Desk', 'Your Badge', 'Your Chair (mine)', 'Everyone Else', '(Empty)'];
let KIT = null;
function kit(){
  if (KIT) return KIT;
  const draw = (items, w, h, banner, arrow) => {
    const c = document.createElement('canvas'); c.width = Math.round(w*170); c.height = Math.round(h*170); const g = c.getContext('2d'), X = c.width, Y = c.height;
    g.fillStyle = '#c0c0c0'; g.fillRect(0, 0, X, Y);
    const bev = (x, y, bw, bh, up = true) => { g.lineWidth = 5; g.strokeStyle = up ? '#ffffff' : '#808080'; g.beginPath(); g.moveTo(x, y + bh); g.lineTo(x, y); g.lineTo(x + bw, y); g.stroke(); g.strokeStyle = up ? '#404040' : '#ffffff'; g.beginPath(); g.moveTo(x + bw, y); g.lineTo(x + bw, y + bh); g.lineTo(x, y + bh); g.stroke(); };
    bev(3, 3, X - 6, Y - 6);
    let left = 24;
    if (banner) {
      const gr = g.createLinearGradient(0, Y, 0, 0); gr.addColorStop(0, '#000a5c'); gr.addColorStop(1, '#0b47c4'); g.fillStyle = gr; g.fillRect(12, 12, 84, Y - 24);
      g.save(); g.translate(72, Y - 30); g.rotate(-Math.PI/2); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = '#e8edff'; g.font = 'bold 54px Tahoma, Verdana, sans-serif'; g.fillText('PANEFUL', 0, 0); const mw = g.measureText('PANEFUL').width; g.font = '54px Tahoma, Verdana, sans-serif'; g.fillText(' 95', mw, 0); g.restore();
      left = 116;
    }
    const n = items.length, rh = (Y - 40)/n; g.textAlign = 'left'; g.textBaseline = 'middle';
    items.forEach((t, i) => {
      const y = 20 + i*rh;
      if (t === '-') { g.fillStyle = '#808080'; g.fillRect(left, y + rh/2 - 3, X - left - 24, 3); g.fillStyle = '#fff'; g.fillRect(left, y + rh/2, X - left - 24, 3); return; }
      if (i === 0) { g.fillStyle = '#000a8c'; g.fillRect(left, y, X - left - 14, rh); }
      const icon = ['#f0c040', '#4aa3ff', '#c94040', '#40b060', '#a060c0', '#e07030', '#808080', '#303030'][i % 8];
      g.fillStyle = icon; g.fillRect(left + 12, y + rh/2 - 24, 48, 48); g.strokeStyle = '#202020'; g.lineWidth = 3; g.strokeRect(left + 12, y + rh/2 - 24, 48, 48); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(left + 17, y + rh/2 - 19, 38, 10);
      g.fillStyle = i === 0 ? '#ffffff' : t === 'Shut Down...' ? '#a00010' : '#101010'; g.font = `${i === 0 || t.startsWith('Shut') ? 'bold ' : ''}46px Tahoma, Verdana, sans-serif`; g.fillText(t, left + 78, y + rh/2 + 2);
      if (arrow && i < 4) { g.beginPath(); g.moveTo(X - 50, y + rh/2 - 14); g.lineTo(X - 32, y + rh/2); g.lineTo(X - 50, y + rh/2 + 14); g.fill(); }
    });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  };
  const grey = new THREE.MeshStandardMaterial({ color: 0xbdbdbd, roughness: .7, metalness: .05 });
  const face = tex => new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: .38, roughness: .55 });
  const slab = (items, w, h, banner, arrow) => { const f = face(draw(items, w, h, banner, arrow)); const g = new THREE.BoxGeometry(.16, h, w); g.translate(0, h/2, w/2); return { geo: g, mat: [f, f, grey, grey, grey, grey] }; };
  KIT = { main: slab(MAIN, W1, H1, true, true), sub: slab(SUB, W2, H2, false, true) };
  return KIT;
}
export function prewarm(G){ const K = kit(), g = new THREE.Group(); g.add(new THREE.Mesh(K.main.geo, K.main.mat), new THREE.Mesh(K.sub.geo, K.sub.mat)); g.visible = false; g.name = 'startmenu-prewarm'; G.scene.add(g); }
const ease = k => k*k*(3 - 2*k), clamp = (v, a, b) => v < a ? a : v > b ? b : v;

export default {
  id: 'startmenu', name: 'BEGIN MENU', phase: 1, btn: 'heavy', dir: 's', cd: 5, unlock: 2,
  desc: 'A menu slab swings across you like a door, its submenu unfolds further out, then "Shut Down..." drops the whole thing.',
  tip: 'Sweeps everything beside and in front of you. The submenu catches people who roll away; the Shut Down catches the second roll.',
  *run(G, b, A){
    const vis = !G.headless, e = A.target, side = e && Math.sin(A.angleTo() - b.yaw) < 0 ? -1 : 1;
    let root = null, tilt = null, hinge = null;
    if (vis) {
      const K = kit(); root = new THREE.Group(); tilt = new THREE.Group(); hinge = new THREE.Group();
      const m1 = new THREE.Mesh(K.main.geo, K.main.mat), m2 = new THREE.Mesh(K.sub.geo, K.sub.mat); m1.position.z = R0; hinge.position.set(0, .35, R0 + W1); hinge.add(m2);
      for (const m of [m1, m2]) { m.castShadow = true; m.receiveShadow = true; } tilt.add(m1, hinge); root.add(tilt); root.position.y = -H1 - .2; hinge.rotation.y = Math.PI*.98*side; A.add(root);
    }
    const pose = (yaw, y = 0, fold = 0, fall = 0) => { if (!root) return; root.position.set(b.pos.x, y, b.pos.z); root.rotation.y = yaw; hinge.rotation.y = fold*Math.PI*.98*side; tilt.rotation.z = fall; };
    A.pose(side > 0 ? 'windR' : 'windL', .35); A.track(1.6); A.sfx('click', { vol: 1 }); A.sfx('popup', { vol: .7, rate: .8 });
    if (A.rand(0, 1) < .4) A.say(['Let me show you the options.', 'Click BEGIN. To end.', "I'll walk you through it."][Math.floor(A.rand(0, 3))]);
    const startOff = 1.75*side; let t = 0;
    A.fork(function* () { while (t < .7 && root && root.parent) { t += (yield) || 0; const k = ease(clamp(t/.45, 0, 1)); pose(b.yaw + startOff + (1 - k)*.25*side, -H1*(1 - k) + Math.sin(t*40)*.02*(1 - k), 1); } });
    yield* A.windup(.72, { onHold: k => pose(b.yaw + startOff + .18*side*k + Math.sin(k*60)*.012, 0, 1) });
    A.track(0);
    // 1. the door slams across the front
    const y0 = b.yaw, yMid = y0 + .25*side;
    A.strike({ shape: 'arc', yaw: yMid, r: R0 + W1 + .25, r0: .6, angle: 2.5, delay: .34, dmg: 26, kb: 7, fx: 'slam', sfx: 'whoosh-heavy', breaks: true, why: A.held > .25 ? 'ROLLED EARLY' : 'TOO SLOW' });
    const away = A.angleTo(), y2 = b.yaw + clamp(Math.atan2(Math.sin(away - b.yaw), Math.cos(away - b.yaw)), -1.6, 1.6);
    A.strike({ shape: 'arc', yaw: y2, r: R0 + W1 + W2 + .2, r0: R0 + W1 - .5, angle: .95, delay: .34 + .42, dmg: 20, kb: 6, fx: 'slam', sfx: 'whoosh-mid', breaks: true, why: 'ROLLED AWAY', alpha: .75 });
    yield* A.tween(.22, k => pose(y0 + startOff + .3*side*k, 0, 1));
    A.pose(side > 0 ? 'swingR' : 'swingL', .1);
    const end1 = y0 - .95*side;
    yield* A.tween(.12, k => pose(y0 + startOff + .3*side + (end1 - y0 - startOff - .3*side)*k*k, 0, 1));
    A.shake(.45, .3); A.sfx('slam-mid', { vol: .9 });
    // 2. the submenu unfolds onto whoever rolled away (its reach was shown from the release on)
    yield* A.tween(.27, k => pose(end1 + (y2 + .25*side - end1)*ease(k), 0, 1));
    yield* A.tween(.15, k => pose(y2 + .25*side*(1 - k*k), 0, 1 - k*k));
    A.shake(.35, .25); A.sfx('click', { vol: 1 }); A.sfx('slam-mid', { vol: .7, rate: 1.2 });
    // 3. "Shut Down..." : it all falls over, towards them
    const side3 = (() => { const E = A.target; if (!E) return side; const dx = E.pos.x - b.pos.x, dz = E.pos.z - b.pos.z; return Math.cos(y2)*dx - Math.sin(y2)*dz >= 0 ? 1 : -1; })();
    if (A.rand(0, 1) < .5) A.say(['Shut Down.', 'It is now safe to turn you off.', 'Are you sure? I am.'][Math.floor(A.rand(0, 3))]);
    const len = W1 + W2 + .2, cx = b.pos.x + Math.sin(y2)*(R0 + len/2) + Math.cos(y2)*side3*H1*.5, cz = b.pos.z + Math.cos(y2)*(R0 + len/2) - Math.sin(y2)*side3*H1*.5;
    A.strike({ shape: 'rect', at: { x: cx, z: cz }, yaw: y2, len, w: H1, delay: .92, dmg: 22, kb: 7, fx: 'slam', sfx: 'slam-huge', breaks: true, why: 'PANIC ROLL' });
    A.pose(side3 > 0 ? 'cockR' : 'cockL', .3); A.sfx('err-ding', { vol: .8 });
    yield* A.tween(.7, k => pose(y2, Math.sin(k*Math.PI)*.12, 0, -side3*(.05*Math.sin(k*18)*k + .06*k)));
    A.pose(side3 > 0 ? 'swingR' : 'swingL', .12);
    yield* A.tween(.22, k => pose(y2, 0, 0, -side3*(.06 + (Math.PI/2 - .06)*k*k)));
    A.shake(.6, .4); A.sfx('plastic-smash', { vol: .7 });
    A.recover(); A.pose('slump', .25);
    yield* A.tween(.85, k => { if (root && k > .55) root.scale.set(1, 1, Math.max(.001, 1 - (k - .55)/.45)); });
  }
};
