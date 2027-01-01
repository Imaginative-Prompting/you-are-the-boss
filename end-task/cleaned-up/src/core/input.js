// INPUT: keyboard + mouse + controller + bots, all through one door. (owner: S11)
//
// Four attack buttons × four directions. HOLD a button and the boss holds the windup: that is the delayed swing.
//   move            WASD / arrows            left stick
//   light           left mouse   (J)         X  or RB
//   heavy           right mouse  (K)         Y  or RT
//   range           E            (F, L)      B  or LB
//   room            Q            (I, wheel click)   A  or LT
//   feint           SPACE                    R3 click        while holding a windup: let it go to nothing
//   kick (push off) SHIFT                    L3 click
//   spin            X                        right stick left/right
//   ult             R                        LB + RB
//   taunt           C                        d-pad down
//   chat 1..4       1 2 3 4                  d-pad up / right / left
//   pause           ESC / P                  START
//   meeting         TAB                      BACK
// Other names for the same thing work everywhere: swing=light slam=heavy soft=range grab=room ultimate=ult
//
// Use it:
//   I.move {x,y}            -1..1, x right, y FORWARD (towards the employee), already dead-zoned
//   I.dir  'n'|'f'|'b'|'s'  which variant of a button you'd get right now;  I.side -1|1 (last sideways direction)
//   I.held(a) I.pressed(a) I.released(a)  this frame;   I.heldFor(a) seconds
//   I.take(['light','heavy',…], win=.35) -> {a, dir, side, t, holding(), held()} | null    buffered press, taken once
//   I.peek(...)             the same, without taking it
//   I.nav  {x,y,ok,back,any}  menu edges with key repeat
//   I.device 'kbm'|'pad'    whatever was touched last;  I.glyph(a) -> 'LMB' ;  I.glyphHTML(a, size) -> inline svg
//   I.rumble(strong, weak, ms)
//   I.bot                   a bot plays through the same door: I.bot={move:{x,y}, press(a, seconds)}: see I.press / I.setMove

export const ATTACK_BTNS = ['light', 'heavy', 'range', 'room'];
export const ALIAS = { swing:'light', slam:'heavy', soft:'range', grab:'room', ultimate:'ult', push:'kick', start:'pause' };
const canon = a => ALIAS[a] || a;
export const ACTIONS = ['light','heavy','range','room','kick','spin','ult','feint','taunt','lock','chat1','chat2','chat3','chat4','pause','meeting','ok','back','up','down','left','right','any'];

const KEYS = {
  KeyJ:['light'], KeyK:['heavy'], KeyE:['range'], KeyF:['range'], KeyL:['range'], KeyQ:['room'], KeyI:['room'],
  Space:['feint','ok'], ShiftLeft:['kick'], ShiftRight:['kick'], KeyX:['spin'], KeyR:['ult'], KeyC:['taunt'],
  Digit1:['chat1'], Digit2:['chat2'], Digit3:['chat3'], Digit4:['chat4'],
  Escape:['pause','back'], KeyP:['pause'], Tab:['meeting'], Enter:['ok'], NumpadEnter:['ok'], Backspace:['back'],
  KeyW:['up'], ArrowUp:['up'], KeyS:['down'], ArrowDown:['down'], KeyA:['left'], ArrowLeft:['left'], KeyD:['right'], ArrowRight:['right'],
};
const MOUSE = { 0:['light'], 2:['heavy'], 1:['room'], 3:['room'], 4:['range'] };
const PAD = { 0:['room','ok'], 1:['range','back'], 2:['light'], 3:['heavy'], 4:['range'], 5:['light'], 6:['room'], 7:['heavy'],
  8:['meeting'], 9:['pause'], 10:['kick'], 11:['feint'], 12:['chat1','up'], 13:['taunt','down'], 14:['chat3','left'], 15:['chat2','right'] };

const NAMES = {
  kbm:{ light:'LMB', heavy:'RMB', range:'E', room:'Q', feint:'SPACE', kick:'SHIFT', spin:'X', ult:'R', taunt:'C', lock:'', chat1:'1', chat2:'2', chat3:'3', chat4:'4', pause:'ESC', meeting:'TAB', ok:'ENTER', back:'ESC', move:'WASD', up:'W', down:'S', left:'A', right:'D' },
  pad:{ light:'X', heavy:'Y', range:'B', room:'A', feint:'R3', kick:'L3', spin:'R STICK', ult:'LB+RB', taunt:'↓', lock:'', chat1:'↑', chat2:'→', chat3:'←', chat4:'', pause:'START', meeting:'BACK', ok:'A', back:'B', move:'L STICK', up:'↑', down:'↓', left:'←', right:'→' },
};
const KEYS0 = JSON.parse(JSON.stringify(KEYS)), NAMES0 = { ...NAMES.kbm };
const keyName = c => c.replace(/^Key|^Digit|^Arrow/, '').replace(/(Left|Right)$/, m => c.startsWith('Arrow') ? m : '').toUpperCase();
const PADCOL = { X:'#4aa3ff', Y:'#ffc93c', A:'#5fd35f', B:'#ff5a5a' };
const DZ = .2, NEAR_MISS = .045;       // a direction pushed up to 45 ms AFTER the button still counts

// opt.virtual: the same thing without ears: no keyboard, no pad, only I.press / I.release / I.setMove (role swap, tests)
export function createInput(G = {}, opt = {}) {
  const dom = !opt.virtual && typeof window !== 'undefined' && typeof document !== 'undefined';
  const down = new Map();              // action -> Set of sources holding it
  const st = {};                       // action -> {held, t0, pressed, released}
  for (const a of ACTIONS) st[a] = { held:false, t0:-9, pressed:false, released:false };
  let q = [];                          // raw edges since the last poll
  let buf = [];                        // buffered attack presses
  let clock = 0, wall = 0;             // clock stands still during hitstop, so a press made in a hitstop is never lost
  let lockWanted = false, ownUnlock = false, holding = false;
  let navT = 0, navKey = '', padPrev = [], padMove = { x:0, y:0 }, padLook = { x:0, y:0 }, mouseLook = { x:0, y:0 };
  const botHeld = new Map(); let botMove = null;

  const I = {
    move:{ x:0, y:0 }, look:{ x:0, y:0 }, dir:'n', side:1, device:'kbm', nav:{ x:0, y:0, ok:false, back:false, any:false },
    enabled:true, padName:'', lastPress:null, stats:{ presses:0 },

    blocked:false,                       // a menu is open: the fight gets nothing
    held:a => !I.blocked && !!st[canon(a)]?.held,
    pressed:a => !I.blocked && !!st[canon(a)]?.pressed,
    released:a => !!st[canon(a)]?.released,
    heldFor:a => { const s = st[canon(a)]; return s?.held && !I.blocked ? clock - s.t0 : 0; },
    down:a => I.held(a), hit:a => I.pressed(a), up:a => I.released(a),

    peek(list = ATTACK_BTNS, win = .35) {
      if (!I.enabled || I.blocked) return null;
      list = (typeof list === 'string' ? [list] : list).map(canon);
      for (const p of buf) {
        if (p.used || !list.includes(p.a) || clock - p.t > win) continue;
        if ((p.src === 'pad4' || p.src === 'pad5') && clock - p.t < .06 && st[p.a].held && (G.boss?.synergy >= 1 || G.practice)) return null;      // the other shoulder may still be coming: together they are the ultimate
        if (p.dir === 'n' && clock - p.t < NEAR_MISS && st[p.a].held) return null;      // wait two frames for a late direction
        return p;
      }
      return null;
    },
    take(list, win) { const p = I.peek(list, win); if (p) { p.used = true; buf = buf.filter(x => !x.used); I.lastPress = p; } return p; },
    clear() { buf = []; q = []; for (const a in st) { st[a].pressed = st[a].released = false; } },

    // ---- bots and tests use the same path as a hand on a controller
    press(a, seconds, dir, side) {           // no seconds: held until release(a)
      a = canon(a); if (!botHeld.has(a)) q.push([a, 1, 'bot', dir, side]); botHeld.set(a, seconds == null ? Infinity : clock + seconds);
    },
    release(a) { a = canon(a); if (botHeld.delete(a)) q.push([a, 0, 'bot']); },
    setMove(x, y) { botMove = { x, y, until: Infinity }; },
    freeBot() { for (const a of botHeld.keys()) q.push([a, 0, 'bot']); botHeld.clear(); botMove = null; },

    // ---- how to draw a button
    glyph:(a, dev = I.device) => NAMES[dev === 'kb' ? 'kbm' : dev]?.[canon(a)] ?? a.toUpperCase(),
    glyphHTML(a, size = 26, dev = I.device) {
      if (dev === 'kb') dev = 'kbm'; const n = NAMES[dev]?.[canon(a)] ?? a, s = size;
      if (dev === 'kbm' && (n === 'LMB' || n === 'RMB'))
        return `<svg width="${s*.76}" height="${s}" viewBox="0 0 19 25" style="vertical-align:middle"><rect x="1" y="1" width="17" height="23" rx="8.5" fill="#17181d" stroke="#e9e9ee" stroke-width="1.6"/><path d="${n === 'LMB' ? 'M9.5 1.4V10H1.6V9.5A8 8 0 0 1 9.5 1.4Z' : 'M9.5 1.4V10H17.4V9.5A8 8 0 0 0 9.5 1.4Z'}" fill="#fff"/><path d="M1.5 10.4H17.5" stroke="#e9e9ee" stroke-width="1.2"/></svg>`;
      if (dev === 'pad' && PADCOL[n])
        return `<svg width="${s}" height="${s}" viewBox="0 0 26 26" style="vertical-align:middle"><circle cx="13" cy="13" r="11.6" fill="#17181d" stroke="${PADCOL[n]}" stroke-width="1.8"/><text x="13" y="17.9" text-anchor="middle" font-family="Segoe UI,system-ui,sans-serif" font-weight="700" font-size="13.5" fill="${PADCOL[n]}">${n}</text></svg>`;
      const w = Math.max(26, 13 + n.length * 8.6);
      return `<svg width="${s*w/26}" height="${s}" viewBox="0 0 ${w} 26" style="vertical-align:middle"><rect x="1.2" y="1.2" width="${w-2.4}" height="21.6" rx="${dev === 'pad' ? 10 : 4.5}" fill="#17181d" stroke="#e9e9ee" stroke-width="1.5"/>${dev === 'pad' ? '' : `<path d="M3 24.6H${w-3}" stroke="#e9e9ee" stroke-opacity=".45" stroke-width="1.6"/>`}<text x="${w/2}" y="16.6" text-anchor="middle" font-family="Segoe UI,system-ui,sans-serif" font-weight="650" font-size="12.5" fill="#fff">${n}</text></svg>`;
    },
    // rows for the controls page (both devices), so that no page can disagree with the code
    controls:[
      ['move','Roll the chair'], ['light','Light: quick, chains into combos'], ['heavy','Heavy: big, slow, hurts'], ['range','Range: discs, cards, missiles'], ['room','Room: tear up the whole office'],
      ['+dir','Any button + a direction = a different attack'], ['+hold','HOLD the button = hold the swing. Let go when they\'ve rolled'],
      ['feint','While holding: feint. Or tap another attack: switch into it'],
      ['kick','Push off: one long heavy glide'], ['spin','Swivel: hold it, and let go into an attack'], ['taunt','Dare them'], ['ult','Escalate'], ['pause','Pause'],
    ],

    // change a key: I.rebind('kick', 'KeyV'). Saved, and shown by every glyph from then on. I.rebind() puts everything back.
    bindings:KEYS,
    // what a key already does (an action, or a word for a fixed key), or null: a key is never given away twice
    takenBy(code, a) {
      a = canon(a); if (/^(Key[WASD]|Arrow)/.test(code)) return 'move'; if (/^(KeyP|Escape)$/.test(code)) return 'pause'; if (code === 'KeyT') return 'Task Manager'; if (/Enter$/.test(code)) return 'OK';
      if (/^(F\d+|Tab|Backspace|Meta|Control|Alt|Context|CapsLock|Print)/.test(code)) return 'the browser';
      return (KEYS[code] || []).find(x => x !== a && !/^(ok|back|chat\d)$/.test(x)) || null;
    },
    rebind(a, code) {
      a = canon(a); G.save && (G.save.keys ??= {}); if (a && I.takenBy(code, a)) return false;
      if (!a) { for (const k in KEYS) delete KEYS[k]; Object.assign(KEYS, structuredClone(KEYS0)); Object.assign(NAMES.kbm, NAMES0); if (G.save) G.save.keys = {}; G.saveNow?.(); return true; }
      for (const k in KEYS) { KEYS[k] = KEYS[k].filter(x => x !== a); if (!KEYS[k].length) delete KEYS[k]; }
      KEYS[code] = [a, ...(KEYS[code] || []).filter(x => x === 'ok' || x === 'back')]; NAMES.kbm[a] = keyName(code);
      if (G.save) { G.save.keys[a] = code; G.saveNow?.(); } return true;
    },

    rumble(strong = .5, weak = .3, ms = 140) {
      if (I.device !== 'pad' || !dom || G.save?.settings?.rumble === false) return;
      const p = pad(); try { p?.vibrationActuator?.playEffect?.('dual-rumble', { duration:ms, strongMagnitude:Math.min(1, strong), weakMagnitude:Math.min(1, weak) })?.catch?.(() => {}); } catch {}
    },

    // ---- pointer lock: only while fighting, so that the mouse can't leave the window mid-swing
    // Only while a fight is really running. In a scene, a pause, a result or a menu the mouse is free and to be seen: a click beside a button
    // on the lost screen used to catch it, and then the first ESC only gave it back instead of leading to the title.
    mayHold() { return G.state === 'fight' && !G.paused; },
    lock() { lockWanted = true; if (dom && I.mayHold() && !document.pointerLockElement) { const c = document.getElementById('gl') || document.body; try { const r = c.requestPointerLock?.(); r?.catch?.(() => {}); } catch {} } },
    unlock() { lockWanted = false; I.letGo(); },
    letGo() { if (dom && document.pointerLockElement) { ownUnlock = true; I.letAt = performance.now(); document.exitPointerLock?.(); } },

    // ---- once per rendered frame, before anything reads input. dt = real seconds, frozen = hitstop is running
    poll(dt = 1 / 60, frozen = false) {
      const may = I.mayHold(); if (dom && !opt.virtual && may !== holding) { holding = may; if (!may) I.letGo(); else if (lockWanted) I.lock(); }
      wall += dt; if (!frozen) clock += dt;
      for (const a in st) { st[a].pressed = st[a].released = false; }
      if (dom) pollPad();
      for (const [a, until] of botHeld) if (clock >= until) { botHeld.delete(a); q.push([a, 0, 'bot']); }

      // move first: a press in this same frame has to see this frame's direction
      const edges = q; q = [];
      for (const [a, on, src] of edges) if (a === 'up' || a === 'down' || a === 'left' || a === 'right') edge(a, on, src);
      let x = (st.right.held ? 1 : 0) - (st.left.held ? 1 : 0), y = (st.up.held ? 1 : 0) - (st.down.held ? 1 : 0);
      if (x && y) { x *= .7071; y *= .7071; }
      if (padMove.x || padMove.y) { x = padMove.x; y = padMove.y; }
      if (botMove) { if (clock > botMove.until) botMove = null; else { x = botMove.x; y = botMove.y; } }
      if (!I.enabled || I.blocked) x = y = 0;
      I.move.x = x; I.move.y = y;
      const m = Math.hypot(x, y);
      if (m > .35) { I.dir = Math.abs(x) > Math.abs(y) * 1.15 ? 's' : y > 0 ? 'f' : 'b'; } else I.dir = 'n';
      if (Math.abs(x) > .3) I.side = Math.sign(x);

      for (const [a, on, src, d, sd] of edges) if (!(a === 'up' || a === 'down' || a === 'left' || a === 'right')) edge(a, on, src, d, sd);
      // LB+RB together: the ultimate, and neither of the two single buttons
      if (st.ult.pressed) buf = buf.filter(p => !(p.src && (p.src === 'pad4' || p.src === 'pad5')));
      // a direction that arrives just after the button
      if (I.dir !== 'n') for (const p of buf) if (p.dir === 'n' && clock - p.t < NEAR_MISS + .012) { p.dir = I.dir; p.side = I.side; }
      buf = buf.filter(p => !p.used && clock - p.t < 1);

      I.look.x = mouseLook.x + padLook.x * dt * 900; I.look.y = mouseLook.y + padLook.y * dt * 700; mouseLook.x = mouseLook.y = 0;

      // menus: edges with repeat
      const nx = Math.abs(x) > .55 ? Math.sign(x) : 0, ny = Math.abs(y) > .55 ? Math.sign(y) : 0, k = nx + ',' + ny;
      I.nav.x = I.nav.y = 0;
      if (k !== navKey) { navKey = k; navT = .34; I.nav.x = nx; I.nav.y = ny; }
      else if (nx || ny) { navT -= dt; if (navT <= 0) { navT = .11; I.nav.x = nx; I.nav.y = ny; } }
      I.nav.ok = st.ok.pressed; I.nav.back = st.back.pressed; I.nav.any = st.any.pressed;
    },
    get clock() { return clock; },
  };

  function edge(a, on, src, dir, side) {
    const s = st[a]; if (!s) return;
    let set = down.get(a); if (!set) down.set(a, set = new Set());
    if (on) {
      set.add(src);
      s.pressed = true; if (!s.held) { s.held = true; s.t0 = clock; }
      if (a !== 'any') G.bus?.emit?.('press', { a });                    // for everything that is not the fight itself
      if (I.blocked) return;
      if (ATTACK_BTNS.includes(a) || a === 'ult' || a === 'kick' || a === 'spin' || a === 'feint' || a === 'taunt') {
        I.stats.presses++;
        const p = { a, dir:dir || I.dir, side:side || I.side, t:clock, src, used:false, up:null };
        p.holding = () => p.up === null && st[a].held;                  // still the same press
        p.held = () => (p.up ?? clock) - p.t;
        buf.push(p); if (buf.length > 4) buf.shift();
        s.cur = p;
      }
      if (a !== 'any') { st.any.pressed = true; }
    } else {
      set.delete(src);
      if (!set.size && s.held) { s.held = false; s.released = true; if (s.cur) { s.cur.up = clock; s.cur = null; } }
    }
  }
  function releaseAll() { for (const [a, set] of down) for (const src of set) q.push([a, 0, src]); padPrev = []; }

  function pad() {
    const l = navigator.getGamepads?.() || []; let first = null;
    for (const p of l) if (p && p.connected !== false) { if (p.mapping === 'standard') return p; first ??= p; }
    return first;
  }
  function radial(x, y) { const m = Math.hypot(x, y); if (m < DZ) return { x:0, y:0 }; const k = Math.min(1, (m - DZ) / (.94 - DZ)) / m; return { x:x * k, y:y * k }; }
  function pollPad() {
    const p = pad();
    if (!p) { if (padPrev.length) { padPrev.forEach((on, i) => on && (PAD[i] || []).forEach(a => q.push([a, 0, 'pad' + i]))); padPrev = []; padMove = { x:0, y:0 }; padLook = { x:0, y:0 }; } return; }
    I.padName = p.id;
    const l = radial(p.axes[0] || 0, p.axes[1] || 0), r = radial(p.axes[2] || 0, p.axes[3] || 0);
    padMove = { x:l.x, y:-l.y }; padLook = { x:G.state === 'fight' && !G.photo?.active && Math.abs(p.axes[2] || 0) > .75 ? 0 : r.x, y:r.y };      // half way = look, all the way = swivel
    if (l.x || l.y || r.x || r.y) I.device = 'pad';
    const both = !!(p.buttons[4]?.pressed && p.buttons[5]?.pressed);
    for (let i = 0; i < 16; i++) {
      const b = p.buttons[i]; if (!b) continue;
      const was = !!padPrev[i], on = b.pressed || b.value > (was ? .3 : .5);
      if (on !== was) { padPrev[i] = on; I.device = 'pad'; for (const a of PAD[i] || []) q.push([a, on ? 1 : 0, 'pad' + i]); }
    }
    if (both !== !!padPrev[20]) { padPrev[20] = both; q.push(['ult', both ? 1 : 0, 'padult']); }
    const rs = Math.abs(p.axes[2] || 0) > .75; if (rs !== !!padPrev[21]) { padPrev[21] = rs; if (rs) I.side = Math.sign(p.axes[2]); q.push(['spin', rs ? 1 : 0, 'padrs']); }
  }

  if (dom) {
    const typing = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '');
    addEventListener('keydown', e => {
      if (typing(e) || e.metaKey || (e.ctrlKey && e.code !== 'ControlLeft')) return;
      const m = KEYS[e.code]; if (!m) { if (!e.repeat) q.push(['any', 1, e.code], ['any', 0, e.code]); return; }
      e.preventDefault(); if (e.repeat) return; I.device = 'kbm'; padMove = { x:0, y:0 };
      for (const a of m) q.push([a, 1, e.code]);
    });
    addEventListener('keyup', e => { const m = KEYS[e.code]; if (m) for (const a of m) q.push([a, 0, e.code]); });
    addEventListener('mousedown', e => {
      I.device = 'kbm';
      if (e.target?.closest?.('button,a,input,select,textarea,[data-ui]')) return;      // a click on a menu is not a swing
      if (e.button === 1 || e.button > 2) e.preventDefault();
      if (lockWanted && I.mayHold() && !document.pointerLockElement) I.lock();
      for (const a of MOUSE[e.button] || []) q.push([a, 1, 'm' + e.button]);
    });
    addEventListener('mouseup', e => { for (const a of MOUSE[e.button] || []) q.push([a, 0, 'm' + e.button]); if (e.button > 2) e.preventDefault(); });
    addEventListener('mousemove', e => { if (document.pointerLockElement) { mouseLook.x += e.movementX || 0; mouseLook.y += e.movementY || 0; } if (Math.abs(e.movementX) + Math.abs(e.movementY) > 3) I.device = 'kbm'; });
    addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('auxclick', e => e.preventDefault());
    addEventListener('blur', () => { releaseAll(); if (G.state === 'fight') q.push(['pause', 1, 'blur'], ['pause', 0, 'blur']); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) releaseAll(); });
    // ESC in pointer lock never reaches keydown: the browser eats it and drops the lock. That IS the pause key.
    document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement) { if (!ownUnlock && lockWanted && document.hasFocus() && G.state === 'fight') q.push(['pause', 1, 'lock'], ['pause', 0, 'lock']); ownUnlock = false; } });
    addEventListener('gamepadconnected', e => { I.padName = e.gamepad.id; I.device = 'pad'; G.bus?.emit?.('pad', { on:true, name:e.gamepad.id }); });
    addEventListener('gamepaddisconnected', () => { I.device = 'kbm'; G.bus?.emit?.('pad', { on:false }); if (G.state === 'fight') q.push(['pause', 1, 'padoff'], ['pause', 0, 'padoff']); });
  }
  I.virtual = !!opt.virtual;
  if (!opt.virtual && G.save?.keys) for (let n = 0; n < 4; n++) for (const [a, c] of Object.entries({ ...G.save.keys })) if (NAMES.kbm[a] !== keyName(c)) I.rebind(a, c);     // more than once: a key may only come free when another one has moved
  if (!opt.virtual) G.input = I;
  return I;
}
export default createInput;
