import { makeRoster } from '../roster.js';

const staff = makeRoster();
// Bake generated from staff/ rigs in notes/portraits.html. One lookup per
// speaking pose, no extra WebGL work during gameplay.
function preload(path) {
  if (typeof Image === 'undefined') return null;
  const image = new Image();
  image.src = path;
  return image;
}
const atlas = preload(new URL('./portraits/characters.webp', import.meta.url));
const rooms = preload(new URL('./portraits/rooms.webp', import.meta.url));
export const portraitsReady = Promise.all([atlas,rooms].map(image =>
  image?.decode?.().catch(() => undefined)));
const W = 252, H = 176;
// During the first request, browsers can expose a WebP's dimensions before
// its pixels are ready. Always show initials until the transfer completes.
const loaded = image => image?.complete && image.naturalWidth > 0;

function initials(ctx, id) {
  const {width:w, height:h} = ctx.canvas;
  const {name,color} = staff[id];
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, .39 * Math.min(w,h), 0, 2 * Math.PI);
  ctx.fill();
  ctx.fillStyle = '#191920';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.font = 'bold ' + (.3 * h) + 'px sans-serif';
  ctx.fillText(name.split(' ').map(word => word[0]).join(''), w / 2, .53 * h);
  ctx.restore();
}

// Keep each gesture in sync with the first frame of the announcement.
// Leave room for everyone to register the PDF punchline.
const cue = [
  [5.91,.112], [3.26,.103], [5.69,.092], [5.78,.122],
  [5.37,.094], [5.93,.114], [5.52,.108], [5.57,.175]
];
function announcement(id, t) {
  const [start,step] = cue[id];
  if (t < start) return -1;
  if (id === 1) { // A second sip.
    if (t >= 6.58) return 13;
    if (t >= 6.44) return 14;
    if (t >= 4.61) return 15;
    if (t >= 4.35) return 14;
  }
  const n = Math.floor((t-start)/step);
  if (n < 5) return n + 9;
  switch (id) {
    case 0: return t > 6.64 ? 15 : 14;
    case 2: return t > 6.36 ? 13 : t > 6.25 ? 15 : 14;
    case 3: return t > 6.46 && t < 6.66 ? 15 : 14;
    case 4: return t < 6.05 ? 13 : t < 6.31 ? 14 : t < 6.52 ? 15 : 13;
    case 5: return t > 6.69 ? 15 : 14;
    case 6: return t < 6.36 ? 13 : t < 6.52 ? 14 : 15;
    case 7: return t > 6.78 ? 15 : 14;
    default: return 13;
  }
}

function frame(id, t, mood, speaking) {
  if (speaking) {
    const jaw = Math.sin(t*21) + .47*Math.sin(t*8 + id) + .33*Math.sin(t*14);
    return jaw > .6 ? 6 : jaw > -.67 ? 5 : 0;
  }
  if (mood === 'surprised') return 4;
  if (mood === 'happy') return 2;
  if (mood === 'worried') return 3;
  const tick = t + id * 8.8313 + .73;
  if (tick % (2.92 + id * .29) < .135) return 1;
  const glance = tick % 10;
  return glance > 9 ? 7 : glance > 5.23 && glance < 5.94 ? 8 : 0;
}

export function drawAvatar(ctx, id, bg = null) {
  id = staff[id] ? id : 0;
  const {width:w,height:h} = ctx.canvas;
  ctx.clearRect(0,0,w,h);
  if (bg !== 'transparent') {
    ctx.fillStyle = bg || staff[id].color;
    ctx.fillRect(0,0,w,h);
  }
  if (!loaded(atlas)) {
    initials(ctx,id);
    if (atlas && !atlas.complete) atlas.addEventListener('load', () => drawAvatar(ctx,id,bg), {once:true});
    return;
  }
  const k = h / H;
  ctx.drawImage(atlas, 2*W, id*H, W,H, .5*(w-k*W),0,k*W,h);
}

export function drawPortrait(ctx, id, t = 0, mood = 'neutral', speaking = false, introTime) {
  id = staff[id] ? id : 0;
  const {width:w,height:h} = ctx.canvas;
  if (loaded(rooms)) ctx.drawImage(rooms, 0,id*H,W,H, 0,0,w,h);
  else {
    ctx.fillStyle = '#302f33';
    ctx.fillRect(0,0,w,h);
  }
  if (mood === 'away') return;
  if (!loaded(atlas)) { initials(ctx,id); return; }
  const pose = mood==='armed' ? 13 : introTime == null ? -1 : announcement(id,introTime);
  const face = pose >= 0 ? pose : frame(id,t,mood,speaking);
  const tick = t * (.83 + .044*id) + id*8.8313;
  const breathe = .5 + .5*Math.cos(2.39*tick);
  const talk = speaking ? .5 + .5*Math.sin(9*tick) : 0;
  const sway = .023*Math.cos(.9*tick) + .013*Math.cos(3*tick);
  const lean = pose >= 0 ? 0 : mood === 'worried' ? .084 : mood === 'surprised' ? -.04 : 0;
  const k = h * ((w/h < 1.32 ? 1.22 : 1.05) + lean + .016*breathe + .02*talk) / H;
  const x = .5*w + h*(sway - (pose>=0 && id!==1 ? .045 : 0));
  const y = h * (.39 + .01*breathe + .014*talk);
  ctx.drawImage(atlas,face*W,id*H,W,H,x-.5*W*k,y-.39*H*k,W*k,H*k);
}
