import { Vector3, MathUtils } from 'three';
import { emblemPath } from '../arena/emblem.js';
import { makeCover } from './cover.js';
import { eraser } from '../ui/frame.js';

const { clamp } = MathUtils;
const axis = x => Math.sign(x) * Math.max(0, Math.abs(x) - .16) / .84;
const cheatsheet = [
  ['orbit', 'Drag / WASD', 'RS', 'Orbit'],
  ['pan', 'Arrows', 'LS', 'Pan'],
  ['zoom', 'Wheel / Q E', 'LT RT', 'Zoom'],
  ['subject', 'Tab', 'Y', 'Subject'],
  ['lens', 'F', 'X', 'Focus'],
  ['cover', 'G', 'LB', 'Report'],
  ['hide', 'H', 'RB', 'Hide UI'],
  ['save', 'Enter', 'A', 'Save PNG'],
  ['back', 'Esc', 'B', 'Back']
];
const keys = {
  Tab:'subject', KeyF:'lens', KeyG:'cover', KeyH:'hide', Enter:'save', NumpadEnter:'save', Escape:'back', Backspace:'back'
};
const movement = new Set(['KeyW','KeyS','KeyA','KeyD','KeyQ','KeyE',
  'ArrowLeft','ArrowRight','ArrowUp','ArrowDown']);

function viewfinder(root) {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL('./photo.css',import.meta.url).href;
  document.head.append(link);
  const ui = document.createElement('div');
  ui.className = 'fn-viewfinder';
  ui.hidden = true;
  ui.setAttribute('role','dialog');
  ui.setAttribute('aria-label','Photo mode');
  const controls = cheatsheet.map(([id,k,p,name],i) => {
    const tag = i < 3 ? 'span' : 'button';
    return '<'+tag+' class="vf-'+id+'" data-action="'+id+'"><kbd data-key="'+k+'" data-pad="'+p+'">'+k+'</kbd>'+(id === 'back' ? '<kbd class="vf-second">'+eraser+'</kbd>' : '')+name+'</'+tag+'>';
  });
  ui.innerHTML = `<div class="vf-head">
      <svg class="vf-symbol" viewBox="0 0 100 60" fill="currentColor" aria-hidden="true"><path d="${emblemPath}"/></svg>
      <div class="vf-name"><small>Photo mode</small><div class="vf-subject"></div></div>
      <div class="vf-readout"></div>${controls.pop()}
    </div>
    <div class="vf-hints">${controls.join('')}</div>
    <div class="vf-confirm" role="status"></div>`;
  root.append(ui);
  let timeout;
  const message = ui.querySelector('.vf-confirm');
  const subject = ui.querySelector('.vf-name .vf-subject');
  const meter = ui.querySelector('.vf-readout');
  let previousDevice = null;
  return {
    ui,
    display(name,info,pad) {
      if (subject.textContent !== name) subject.textContent = name;
      if (meter.textContent !== info) meter.textContent = info;
      if (previousDevice !== pad) {
        previousDevice = pad;
        ui.querySelector('.vf-second').hidden = !!pad;
        ui.querySelectorAll('kbd[data-key]').forEach(k => { k.textContent = pad ? k.dataset.pad : k.dataset.key; });
      }
    },
    notice(text) {
      clearTimeout(timeout);
      message.textContent = text;
      message.classList.add('on');
      timeout = setTimeout(() => message.classList.remove('on'),1300);
    },
    dispose() { clearTimeout(timeout); link.remove(); ui.remove(); }
  };
}

// Orbit in a cylinder so a close-up can never turn into an exterior shot.
function reach(target, delta) {
  const {x,y,z} = target;
  const a = delta.x*delta.x + delta.z*delta.z;
  const b = delta.x*x + delta.z*z;
  const c = x*x + z*z - 16.55**2;
  const wall = a > .00001 ? (Math.sqrt(b*b - a*c)-b) / a : Infinity;
  const vertical = delta.y > .001 ? (11.8-y)/delta.y : delta.y < -.001 ? (.16-y)/delta.y : Infinity;
  return Math.max(.46, Math.min(wall,vertical));
}

export function makePhoto(ctx) {
  const { camera, state, root } = ctx;
  const target = new Vector3(), delta = new Vector3(), actor = new Vector3();
  const controls = viewfinder(root);
  const { ui } = controls;
  const report = makeCover(ctx,ui);
  let cover = false;
  const cleanups = [];
  const held = new Set();
  const name = () => subject === 2 ? 'The duel' : subject === 1
    ? state.roster[state.index].name : state.phase === 2 ? 'The Cloud' : 'Sterling Voss';
  let origin, azimuth=0, elevation=0, distance=0, subject=0;
  let drag=null, lens=1, saveRequested=false, prior=0, device=false;
  const photo = { active:false, open, close, update, dispose };
  ctx.photo = photo;

  function frame(index) {
    subject = index;
    const b = state.boss, e = state.enemy;
    const winged = state.phase === 2;
    camera.up.set(0,1,0);
    camera.fov = index === 2 ? 44 : 36;
    camera.zoom = 1;
    const two = index === 2;
    if (two) {
      target.set((b.x+e.x)*.5,winged ? 1.76 : 1.25,(b.z+e.z)*.5);
      azimuth = Math.atan2(e.x-b.x,e.z-b.z) + Math.PI*.48;
      distance = Math.max(winged ? 7.1 : 5, (3.3+Math.hypot(e.x-b.x,e.z-b.z))*.93);
      elevation = .21;
    } else {
      const employee = index === 1;
      const who = employee ? e : b;
      const head = employee ? ctx.staffRig?.head : !winged && ctx.bossRig?.head;
      target.set(who.x, employee ? 1.24 : winged ? 2.02 : 1.62, who.z);
      if (head) {
        head.getWorldPosition(actor);
        target.y = Math.max(.53, actor.y * (employee ? .61 : .63));
        target.x += (actor.x-who.x)*.55;
        target.z += (actor.z-who.z)*.55;
      }
      distance = employee ? 4.15 : winged ? 7.75 : 5.37;
      if (employee && ctx.staffRig?.tip) {
        // Include raised clubs, swords and hammers above the employee's head.
        ctx.staffRig.tip.getWorldPosition(actor);
        const high = Math.max(target.y * 2, actor.y + .14);
        target.y = Math.min(2.35, high * .51);
        distance = Math.max(distance, high * 2.03 + .3);
      }
      azimuth = who.yaw + Math.PI + (employee ? -.38 : .43);
      elevation = employee ? .055 : winged ? -.07 : .025;
    }
    // At the perimeter, find the nearest angle with enough room for the
    // dolly. This tests alternatives only on subject changes, never on drag.
    const preferred = azimuth;
    let best = 0;
    for (let i=0; i<=18; i++) {
      const a = preferred + (i%2 ? -1 : 1) * Math.ceil(i/2) * Math.PI/10;
      delta.setFromSphericalCoords(1,Math.PI*.5-elevation,a);
      const room = reach(target,delta);
      if (room>best) { best=room; azimuth=a; }
      if (room >= distance) break;
    }
    camera.updateProjectionMatrix();
    compose();
  }

  function compose() {
    target.y = clamp(target.y,.52,8);
    const radius = Math.hypot(target.x,target.z);
    if (radius>15.2) {
      target.x *= 15.2/radius;
      target.z *= 15.2/radius;
    }
    distance = clamp(distance,.68,21);
    elevation = clamp(elevation,-.88,1.51);
    delta.setFromSphericalCoords(1,Math.PI*.5-elevation,azimuth);
    const actual = Math.min(distance * (cover && subject===2 ? 1.35 : 1),reach(target,delta));
    if (cover) {
      const {width:w,height:h} = ctx.canvas;
      if (!camera.view?.enabled || camera.view.width!==w || camera.view.height!==h)
        camera.setViewOffset(w,h,-w*.159,0,w,h);
      report.draw(subject);
    } else if (camera.view?.enabled) {
      camera.clearViewOffset();
    }
    camera.position.copy(target).addScaledVector(delta,actual);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    ctx.focusDistance = lens ? actual : 0;
    ctx.aperture = [0,1.2,2.5][lens];
    const label = ['DEEP FOCUS','PORTRAIT','SHALLOW'][lens]+'　·　'+actual.toFixed(2)+' m';
    controls.display(name(),label,device);
  }

  function open() {
    if (photo.active || state.mode !== 'pause' || ctx.systems.ui?.panel) return;
    origin = {
      camera:camera.clone(), focus:ctx.focusDistance, aperture:ctx.aperture
    };
    photo.active = true;
    held.clear();
    device = !!state.pad;
    prior = buttonMask(controller());
    lens = 1;
    ui.classList.remove('silent');
    root.classList.add('fn-photograph');
    ui.hidden = false;
    ctx.resize?.();
    frame(0);
  }

  function close() {
    if (!photo.active) return;
    ui.hidden = true;
    cover = false;
    report.hide();
    ui.classList.remove('report');
    root.classList.remove('fn-photograph');
    photo.active = false;
    saveRequested = false;
    held.clear();
    drag = null;
    const saved = origin.camera;
    camera.up.copy(saved.up);
    camera.quaternion.copy(saved.quaternion);
    camera.position.copy(saved.position);
    camera.fov = saved.fov;
    camera.zoom = saved.zoom;
    camera.view = saved.view && { ...saved.view };
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    ctx.focusDistance = origin.focus;
    ctx.aperture = origin.aperture;
    origin = null;
    ctx.resize?.();
  }

  function action(code) {
    if (code === 'back') close();
    else if (code === 'subject') frame((subject+1)%3);
    else if (code === 'lens') { lens = (lens+1)%3; compose(); }
    else if (code === 'cover') {
      cover = !cover;
      ui.classList.toggle('report',cover);
      if (!cover) report.hide();
      compose();
    }
    else if (code === 'hide') ui.classList.toggle('silent');
    else if (code === 'save') saveRequested = true;
  }

  // Capture only the WebGL surface after the final colour pass. No DOM, labels
  // or debug text, and no preserveDrawingBuffer cost during normal play.
  function save() {
    if (!saveRequested) return;
    saveRequested = false;
    const filename = (cover ? 'Halcyon Annual Report' : 'Final Notice')+' - '+name()+' - '+Date.now()+'.png';
    report.composite().toBlob(blob => {
      if (!blob) { controls.notice('Capture unavailable'); return; }
      const anchor = document.createElement('a');
      const url = URL.createObjectURL(blob);
      anchor.href = url;
      anchor.download = filename;
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url),10000);
      controls.notice('PNG captured');
    },'image/png');
  }

  function listen(node,type,fn,capture=false) {
    node.addEventListener(type,fn,capture);
    cleanups.push(() => node.removeEventListener(type,fn,capture));
  }
  cleanups.push(ctx.on('afterRender', save));
  cleanups.push(ctx.on('mode', ({mode}) => { if (mode !== 'pause') close(); }));

  function pan(dx,dy) {
    const scale = Math.min(distance,8);
    target.x += Math.cos(azimuth)*dx*scale;
    target.z -= Math.sin(azimuth)*dx*scale;
    target.y += dy*scale;
  }
  listen(ui,'pointerdown',ev => {
    if (ev.target.closest('button')) return;
    device = false;
    if (ui.classList.contains('silent')) { ui.classList.remove('silent'); return; }
    drag = {id:ev.pointerId,x:ev.clientX,y:ev.clientY,pan:ev.shiftKey||ev.button===2};
    ui.setPointerCapture(ev.pointerId);
  });
  listen(ui,'pointermove',ev => {
    if (!drag || drag.id!==ev.pointerId) return;
    const dx=ev.clientX-drag.x, dy=ev.clientY-drag.y;
    drag.x=ev.clientX;
    drag.y=ev.clientY;
    if (drag.pan) pan(-dx/innerHeight*.68,dy/innerHeight*.68);
    else { azimuth-=dx*.006; elevation+=dy*.004; }
    compose();
  });
  listen(ui,'lostpointercapture',() => { drag=null; });
  listen(ui,'contextmenu',ev => ev.preventDefault());
  listen(ui,'wheel',ev => {
    ev.preventDefault();
    device=false;
    distance *= Math.exp(clamp(ev.deltaY*(ev.deltaMode ? .03 : .0012),-.4,.4));
    compose();
  });
  listen(ui,'click',ev => {
    const button = ev.target.closest('button');
    if (button) { device = false; action(button.dataset.action); }
  });
  listen(window,'keydown',ev => {
    if (ev.altKey || ev.metaKey || ev.ctrlKey || state.mode !== 'pause') return;
    if (!photo.active) return;
    ev.stopImmediatePropagation();
    ev.preventDefault();
    device = false;
    if (!ev.repeat && keys[ev.code]) action(keys[ev.code]);
    else if (movement.has(ev.code)) held.add(ev.code);
  },true);
  listen(window,'keyup',ev => held.delete(ev.code));
  listen(window,'blur',() => { held.clear(); drag=null; });

  function controller() {
    try {
      const all = navigator.getGamepads?.() || [];
      return Array.from(all).find(g=>g?.connected!==false && g?.buttons?.length);
    } catch { return null; }
  }
  function buttonMask(g) {
    let mask = 0;
    if (g) for (let i=0;i<12;i++) if (g.buttons[i]?.pressed) mask |= (1<<i);
    return mask;
  }

  function update(dt) {
    if (state.mode !== 'pause') return;
    const g = controller(), bits = buttonMask(g);
    const edge = bits & ~prior;
    prior = bits;
    if (!photo.active) {
      if (edge & (1<<11)) open();
      return;
    }
    if (edge & ((1<<9)|2)) return close();
    if (edge & 1) action('save');
    if (edge & 4) action('lens');
    if (edge & 8) action('subject');
    if (edge & 16) action('cover');
    if (edge & 32) action('hide');
    const stick = i => axis(g?.axes[i] || 0);
    const trigger = i => g?.buttons[i]?.value || 0;
    const keys = (p,m) => Number(held.has(p)) - Number(held.has(m));
    const x=stick(0), y=stick(1), yaw=stick(2), tilt=stick(3), zoom=trigger(6)-trigger(7);
    if (edge || x || y || yaw || tilt || zoom) device=true;
    azimuth += (keys('KeyD','KeyA')+yaw)*dt*1.77;
    elevation += (keys('KeyW','KeyS')-tilt)*dt*1.28;
    pan((keys('ArrowRight','ArrowLeft')+x)*dt*.46,
        (keys('ArrowUp','ArrowDown')-y)*dt*.46);
    distance *= Math.exp((keys('KeyQ','KeyE')+zoom)*dt*1.2);
    compose();
  }

  function dispose() {
    close();
    for (const off of cleanups) off?.();
    controls.dispose();
    delete ctx.photo;
  }
  return photo;
}
