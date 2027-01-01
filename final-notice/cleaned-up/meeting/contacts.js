import { icon } from './chrome.js';
import { drawAvatar } from './portraits.js';

// Status messages seen in the pause recap. The third column is the automatic
// reply that takes over if this employee has already left the meeting.
const statuses = [
  ['Does anyone know how to submit a timesheet?',
    'If this goes well, do I get a reference?',
    'My exit interview is now before orientation.'],
  ['Book a quick 15 to discuss our 30-minute intro.',
    'Just getting a little face time with the decision maker.',
    'I’ve taken a non-client-facing role outside the company.'],
  ['If the file says FINAL, check with me first.',
    'One last change to the management layer.',
    'I no longer have edit access. Neither do you.'],
  ['If the screen won’t turn on, please attach a screenshot.',
    'Attempting a hard reset of the chair.',
    'This ticket was closed when the technician was removed.'],
  ['My attendance does not constitute consent.',
    'The chair has been advised of its rights.',
    'No further comment. I can finally mean that.'],
  ['I ran the numbers again. They’re still the same numbers.',
    'Investigating an unusually large recurring expense.',
    'My position has been rounded down to zero.'],
  ['My door is always open between 9:00 and 9:04.',
    'Conducting a confidential one-on-one with all staff present.',
    'For urgent HR matters, please contact whoever did this.'],
  ['Still have both keys to the first office.',
    'Sterling, we were supposed to take turns.',
    'I’ve left my keys on the desk.']
];
const file = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round">
<rect x="2" y="6" width="20" height="15" rx="3"/><path d="M8 6V4q0-2 2-2h4q2 0 2 2v2M2 11q10 5 20 0M12 13v3"/></svg>`;
const styles = `
.fncall-tile .fc-person{
  display:none; position:absolute; inset:0; padding:0; background:none;
  border-radius:inherit; border:0; cursor:pointer; z-index:1;
}
.fncall-strip[data-recap] .fc-person{display:block;pointer-events:auto}
.fncall-strip .fc-person:is(:focus-visible,[aria-expanded=true]){
  outline:2px solid #f3f2ff;outline-offset:-3px;box-shadow:inset 0 0 0 4px #494976
}
.fncall-contact .fc-card {
  position:absolute; top:8px; width:344px; box-sizing:border-box; color:#f5f5f5;
  background:#292929; border:1px solid #555; border-radius:8px;
  box-shadow:0 8px 28px #0007,0 2px 5px #0004; pointer-events:auto;
  font-size:14px; line-height:1.35; animation:fc-pop .14s ease-out
}
.fncall-contact .fc-card[hidden]{display:none}
.fncall-contact .fc-card::before{
  content:'';position:absolute;left:var(--pin);top:-7px;width:12px;height:12px;
  background:#292929;border:solid #555;border-width:1px 0 0 1px;transform:rotate(45deg)
}
.fncall-contact .fc-name{display:flex;align-items:center;gap:15px;padding:19px 18px 14px}
.fncall-contact .fc-name b{display:block;font-size:19px;font-weight:620;margin-bottom:2px}
.fncall-contact .fc-pic{position:relative}
.fncall-contact .fc-pic canvas{display:block;width:62px;height:62px;border-radius:100%}
.fncall-contact .fc-presence{
  display:grid;place-items:center;position:absolute;bottom:-1px;right:-1px;
  width:15px;height:15px;border-radius:50%;background:#cf4345;border:2px solid #292929
}
.fncall-contact .fc-away .fc-presence{background:#666}
.fncall-contact .fc-away canvas{filter:grayscale(1)}
.fncall-contact .fc-message{
  margin:0 18px 15px; padding:10px 12px; font-size:14px; background:#353535;
  border-left:3px solid #a6a7dc; border-radius:3px
}
.fncall-contact .fc-away .fc-message{border-color:#959595}
.fncall-contact .fc-details{border-top:1px solid #444;padding:14px 18px 17px;display:grid;gap:13px}
.fncall-contact .fc-row{display:grid;grid-template-columns:18px auto;gap:12px}
.fncall-contact .fc-row svg{margin-top:2px;color:#d6d6d6}
.fncall-contact .fc-row small{display:block;font-size:12px;color:#c7c7c7;margin-bottom:2px}
.fncall-contact .fc-x{
  position:absolute;top:9px;right:9px;display:grid;place-items:center;
  width:28px;height:28px;cursor:pointer;color:#ddd;background:transparent;border:none;border-radius:4px
}
.fncall-contact .fc-x:hover{background:#454545}
@keyframes fc-pop {from{opacity:0;transform:translateY(-4px)}}
`;

export function createContacts(ctx, strip, call) {
  const {state} = ctx;
  const card = document.createElement('aside');
  card.className = 'fc-card';
  card.hidden = true;
  card.setAttribute('aria-live','polite');
  card.innerHTML = `<style>${styles}</style>
    <button class="fc-x" type="button" aria-label="Close contact">${icon('close',16)}</button>
    <div class="fc-name">
      <div class="fc-pic"><canvas width="144" height="144"></canvas><div class="fc-presence"></div></div>
      <div><b></b><span></span></div>
    </div>
    <div class="fc-message"></div><div class="fc-details"></div>`;
  call.card.append(card);
  const pic = card.querySelector('canvas').getContext('2d');
  const rows = card.querySelector('.fc-details');
  function row(glyph, title, value) {
    const item = document.createElement('div');
    item.className = 'fc-row';
    item.innerHTML = glyph + '<div><small></small></div>';
    item.querySelector('small').textContent = title;
    item.lastElementChild.append(value);
    rows.append(item);
  }

  let active = false, selected = -1, pinned = false, timer = 0;
  function show(i) {
    if (!active || !call.recap) return;
    clearTimeout(timer);
    if (i === selected) return;
    if (selected >= 0) buttons[selected].setAttribute('aria-expanded','false');
    selected = i;
    buttons[i].setAttribute('aria-expanded','true');
    const tile = buttons[i].parentElement;
    const center = strip.parentElement.offsetLeft + tile.offsetLeft + tile.offsetWidth / 2;
    const left = Math.max(8, Math.min(center - 172, call.card.clientWidth - 352));
    card.style.left = left + 'px';
    card.style.setProperty('--pin', (center - left - 7) + 'px');
    const person = state.roster[i];
    const gone = i < call.dark;
    const current = i === state.index;
    const service = person.years < 1 ? Math.round(person.years * 12) + ' months'
      : person.years === 1 ? '1 year' : person.years + ' years';
    drawAvatar(pic, person.id);
    card.classList.toggle('fc-away',gone);
    card.querySelector('.fc-presence').innerHTML = gone ? icon('close',11) : current ? icon('minimize',15) : '';
    card.querySelector('.fc-name b').textContent = person.name;
    card.querySelector('.fc-name span').textContent = person.job + ' · ' + service;
    card.querySelector('.fc-message').textContent = statuses[person.id][gone ? 2 : current ? 1 : 0];
    rows.replaceChildren();
    row(icon('people',18), 'Availability', gone ? 'Out of office indefinitely' : current ? 'Do not disturb · Executive office' : 'In a meeting · All hands');
    row(file, 'Company property', person.weapon[0].toUpperCase() + person.weapon.slice(1));
    const message = call.lastPosts?.[i];
    if (message) row(icon('chat',18), 'Last message', message);
    card.hidden = false;
  }
  function close() {
    clearTimeout(timer);
    if (selected < 0) return;
    buttons[selected].setAttribute('aria-expanded','false');
    card.hidden = true;
    selected = -1;
    pinned = false;
  }
  function dismiss() {
    close();
    ctx.emit('ui',{action:'back'});
  }
  function leave() {
    if (pinned || selected < 0) return;
    clearTimeout(timer);
    timer = setTimeout(close, 180);
  }
  const buttons = Array.from(strip.children, (tile, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'fc-person';
    btn.setAttribute('aria-label','View contact for ' + state.roster[i].name);
    btn.setAttribute('aria-expanded','false');
    btn.addEventListener('pointermove', () => {
      if (!pinned) show(i);
    });
    btn.addEventListener('pointerleave', leave);
    btn.addEventListener('click', () => {
      if (selected === i && pinned) { dismiss(); return; }
      show(i);
      pinned = true;
      ctx.emit('ui',{action:'select'});
    });
    tile.append(btn);
    return btn;
  });
  card.querySelector('.fc-x').addEventListener('click',dismiss);
  card.addEventListener('pointerenter', () => clearTimeout(timer));
  card.addEventListener('pointerleave',leave);
  function nav(key) {
    if (!active || !call.recap) return false;
    if (key === 'left' || key === 'right') {
      const n = buttons.length;
      show(selected < 0 ? state.index : (selected + (key === 'left' ? -1 : 1) + n) % n);
      pinned = true;
      ctx.emit('ui',{action:'move'});
      return true;
    }
    if (selected >= 0 && (key === 'confirm' || key === 'replay') && ctx.replay?.available) {
      close();
      return false; // Pass the replay shortcut through to the recap.
    }
    if (selected >= 0 && (key === 'back' || key === 'confirm')) {
      dismiss();
      return true;
    }
    return false;
  }
  function update() {
    if (active === call.recap) return;
    active = call.recap;
    strip.toggleAttribute('data-recap',active);
    if (!active) close();
  }
  return { nav, update, dispose() { close(); card.remove(); } };
}
