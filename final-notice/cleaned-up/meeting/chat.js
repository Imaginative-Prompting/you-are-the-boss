import { directChat } from './chat-lines.js';
import { icon } from './chrome.js';
import { drawAvatar, portraitsReady } from './portraits.js';

// The same scrollback survives every duel in a call. A small preview of its newest
// message lives below the combat feed, outside the controller's line of sight.
const css = `
.fncall-chat, .fncall-alert {
  position:absolute; inset:0; color:#f5f5f5; background:#202020;
  font-size:15px; line-height:1.25; box-sizing:border-box; overflow:hidden;
}
.fncall-chat { display:flex; flex-direction:column; border-left:1px solid #141414 }
.fncall-head { display:flex; align-items:center; flex:none; gap:16px; height:56px; padding:0 18px; border-bottom:1px solid #141414 }
.fncall-head b { font-size:17px; font-weight:600; flex:auto }
.fncall-head svg, .fncall-entry svg { color:#ddd; flex:none }
.fncall-shut { display:flex; padding:9px; margin:-9px; border-radius:5px }
.fncall-shut:hover { background:#3d3d3d }
.fncall-log { display:flex; flex-direction:column; justify-content:flex-end; gap:16px; flex:1; overflow:hidden; padding:12px 16px 4px; mask-image:linear-gradient(transparent,#000 16px) }
.fncall-log[data-recap] { pointer-events:auto; overflow-y:auto; overscroll-behavior:contain; justify-content:flex-start; scrollbar-width:thin; scrollbar-color:#696969 #242424; padding-right:8px; mask-image:none }
.fncall-log[data-recap]>:first-child { margin-top:auto }
.fncall-log .fncall-msg[data-read] p { background:#36365b; box-shadow:inset 3px 0 #a6a7dc }
.fncall-msg { display:flex; gap:9px; align-items:flex-start; flex:none; animation:fncall-in .19s ease-out }
.fncall-by { font-size:13px; color:#d0d0d0; line-height:19px; margin-bottom:1px }
.fncall-by span { color:#bbb; margin-left:8px; font-size:12px }
.fncall-photo { position:relative; border-radius:50%; flex:none; width:26px; height:26px; display:grid; place-items:center; font-size:11px; font-weight:500; color:#242424; overflow:hidden }
.fncall-photo canvas { width:100%; height:100% }
.fncall-clip { flex:none; margin-left:35px; width:235px; border:1px solid #454545; border-radius:5px; background:#292929; overflow:hidden }
.fncall-clip canvas { display:block; width:100%; aspect-ratio:16/9 }
.fncall-clip div { display:flex; align-items:center; gap:8px; padding:8px 10px; font-size:13px; font-weight:500 }
.fncall-clip svg { color:#c2c3fa }
.fncall-clip span { color:#c7c7c7; margin-left:auto; font-size:11px; font-weight:400 }
.fncall-log .fncall-msg>div:last-child { max-width:238px }
.fncall-log .fncall-msg p { margin:0; padding:7px 10px 8px; background:#303030; border-radius:5px; width:fit-content }
.fncall-change { display:flex; align-items:center; flex:none; gap:9px; padding-left:4px; font-size:13px; line-height:18px; color:#c7c7c7 }
.fncall-change svg { flex:none; margin-right:4px }
.fncall-typing { font-size:12px; line-height:26px; margin:0 18px; height:26px; color:#c7c7c7 }
.fncall-entry { margin:0 16px 15px; padding:12px; border:1px solid #777; border-radius:6px; color:#bbb; background:#292929 }
.fncall-entry div { margin-top:18px; display:flex; align-items:center; justify-content:flex-end; gap:13px }
.fncall-entry i { width:1px; height:19px; background:#606060 }
.fncall-alert { display:flex; align-items:center; padding:4px 12px; gap:10px; background:#242424f7; border-radius:6px; border:1px solid #454545; opacity:0; transition:opacity .22s }
.fncall-alert .fncall-photo { width:32px; height:32px; font-size:13px }
.fncall-alert .fncall-by { margin-bottom:0; font-size:13px; font-weight:600; line-height:17px }
.fncall-alert .fncall-by span { font-weight:400 }
.fncall-alert .fncall-msg { width:100%; align-items:center }
.fncall-alert p { margin:0; line-height:18px; font-size:15px; text-wrap:pretty }
.fncall-alert[data-read] { box-shadow:inset 3px 0 #a6a7dc }
.fncall-alert[data-read] .fncall-by { color:#ccceff }
@keyframes fncall-in { from { transform:translateY(5px); opacity:.15 } }
`;

function avatar(person) {
  const pic = document.createElement('div');
  pic.className = 'fncall-photo';
  pic.style.background = person.color;
  // Not everyone remembered to upload a profile photo.
  if (person.id === 1 || person.id === 4 || person.id === 6) {
    pic.textContent = person.name.split(' ').map(x => x[0]).join('');
  } else {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 72;
    // A cold start can expose the image dimensions before decoding finishes.
    portraitsReady.then(() => drawAvatar(canvas.getContext('2d'), person.id));
    pic.append(canvas);
  }
  return pic;
}

export function init(ctx, el, call) {
  const style = document.createElement('style');
  style.textContent = css;
  el.append(style);
  const panel = document.createElement('aside');
  panel.className = 'fncall-chat';
  panel.innerHTML = `<div class="fncall-head"><b>Meeting chat</b>${icon('pop')}<span class="fncall-shut" data-leave>${icon('close')}</span></div>
    <div class="fncall-log"></div>
    <div class="fncall-typing"></div>
    <div class="fncall-entry">Type a message<div>${icon('format')}${icon('react')}${icon('attach')}${icon('add')}<i></i>${icon('send',21)}</div></div>`;
  el.append(panel);
  const log = panel.querySelector('.fncall-log');
  const typing = panel.querySelector('.fncall-typing');
  const toast = document.createElement('div');
  toast.className = 'fncall-alert';
  call.toast.append(toast);

  const s = ctx.state;
  let recap = false;
  function time(offset = 0) {
    const minutes = 4 * 60 + 59 + Math.floor(((call.time || 0) + offset) / 60);
    return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')} PM`;
  }
  function append(node) {
    log.append(node);
    while (log.children.length > 100) log.firstElementChild.remove();
  }
  function attachment() {
    if (!call.clip || log.contains(call.clip)) return;
    const card = document.createElement('div');
    card.className = 'fncall-clip';
    const label = s.mode === 'win' ? 'Flat org chart.mp4' : 'Change of role.mp4';
    card.innerHTML = `<div>${icon('camera',16)}${label}<span>Video clip</span></div>`;
    card.prepend(call.clip);
    append(card);
  }
  function change(text) {
    const node = document.createElement('div');
    node.className = 'fncall-change';
    node.innerHTML = icon(text.startsWith('Recording') ? 'camera' : 'people',18);
    node.append(document.createTextNode(text));
    append(node);
  }
  function post(index, text, tactical = false, history = false) {
    const person = s.roster[index];
    if (!person) return;
    const row = document.createElement('div');
    row.className = 'fncall-msg';
    row.toggleAttribute('data-read', tactical);
    row.innerHTML = '<div><div class="fncall-by"></div><p></p></div>';
    const by = row.querySelector('.fncall-by');
    const stamp = document.createElement('span');
    stamp.textContent = time(history ? -45 : 0);
    by.append(person.name, stamp);
    row.querySelector('p').textContent = text;
    if (!history) {
      const copy = row.cloneNode(true);
      copy.prepend(avatar(person));
      toast.replaceChildren(copy);
      toast.toggleAttribute('data-read', tactical);
      toast.style.opacity = '1';
    }
    row.prepend(avatar(person));
    append(row);
  }
  const director = directChat(ctx,call,{
    post, notice:change, attachment,
    upload() {
      if (!call.notice) return;
      call.notice.style.flexShrink = '0';
      append(call.notice);
    },
    hide() { toast.style.opacity = '0'; },
    reset() {
      log.replaceChildren();
      toast.replaceChildren();
      typing.textContent = '';
    },
    typing(name) {
      const line = name ? name + ' is typing…' : '';
      if (typing.textContent !== line) typing.textContent = line;
    }
  });
  function scroll(dir) {
    if (!recap) return;
    log.scrollBy({top:Math.sign(dir) * log.clientHeight * .6, behavior:'smooth'});
  }
  function update(dt) {
    if (recap !== !!call.recap) {
      recap = !!call.recap;
      log.toggleAttribute('data-recap', recap);
      log.scrollTop = recap ? log.scrollHeight : 0;
    }
    director.update(dt);
  }
  return { update, scroll, dispose() {
    director.dispose();
    panel.remove();
    toast.remove();
    style.remove();
  }};
}
