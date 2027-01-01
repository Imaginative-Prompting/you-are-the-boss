// The new CEO's first post, as one card for the recap screen (s92).  postCard(id, G) -> HTMLElement | null
import POSTS from '../data/posts.js';
const COL = ['#8e562e', '#13615b', '#5c2e91', '#94283c', '#2d5e8c', '#6b6b1f', '#7a3e6d', '#2f6b34', '#8a4a1c', '#3d4c9b', '#7b2f2f', '#256a72', '#5e5540', '#4b3a8c'];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const nice = s => s && s === s.toUpperCase() ? s.toLowerCase().replace(/(^|[\s\-'.])([a-z])/g, (m, a, b) => a + b.toUpperCase()) : (s || '');
const ini = s => { const w = nice(s).replace(/[^A-Za-z\s]/g, '').split(/\s+/).filter(x => x && !/^the$/i.test(x)); return ((w[0] || '?')[0] + (w.length > 1 ? w[w.length - 1][0] : '')).toUpperCase(); };
const hue = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return COL[h % COL.length]; };
const THUMB = '<svg viewBox="0 0 16 16" width="17" height="17"><circle cx="8" cy="8" r="8" fill="#5b5fc7"/><path d="M4.4 7.4h1.5v4H4.400zM6.500 11.400V7.500l1.700-3.300c.8 0 1.200.6 1 1.500l-.3 1.300h2.200c.6 0 .9.500.8 1l-.6 2.600c-.1.500-.5.800-1 .8z" fill="#fff"/></svg>';
const CLAP = '<svg viewBox="0 0 16 16" width="17" height="17" style="margin-left:-5px"><circle cx="8" cy="8" r="8" fill="#e8a33d"/><path d="M8 3.600l1.300 2.700 3 .4-2.200 2.100.5 2.900L8 10.300l-2.600 1.400.5-2.900-2.200-2.100 3-.4z" fill="#fff"/></svg>';
const CSS = `.s92p{padding:18px 24px 16px!important;font-size:14px;line-height:1.42;color:#e6e6e6}.s92p h2{margin:0 0 14px!important}.s92p .hd{display:flex;gap:12px;align-items:center;margin-bottom:9px}
.s92p .av{flex:none;width:40px;height:40px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:14px;color:#fff;overflow:hidden;background-size:cover;background-position:center}
.s92p .av.s{width:26px;height:26px;font-size:10px}.s92p .nm{font-weight:700;color:#fff;font-size:15px}.s92p .su{color:#a8a8a8;font-size:12.5px}.s92p p{margin:0 0 6px;font-size:14.5px;color:#ececec}
.s92p .rx{display:flex;align-items:center;gap:7px;color:#a8a8a8;font-size:12.5px;margin:9px 0 0;padding-bottom:10px;border-bottom:1px solid #2e2e2e}.s92p .cm{display:flex;gap:10px;align-items:flex-start;margin-top:10px}
.s92p .cm div.b{background:#292929;border-radius:8px;padding:6px 12px 7px;font-size:13.5px}.s92p .cm b{display:block;font-size:12.5px;color:#fff}`;
export function postCard(id, G) {
  if (typeof document === 'undefined') return null;
  const emp = (G.employees || []).find(e => e.id === id), p = POSTS[id] || POSTS._default, name = nice(emp?.name) || 'Your successor';
  if (!document.getElementById('s92css')) { const s = document.createElement('style'); s.id = 's92css'; s.textContent = CSS; document.head.append(s); }
  const by = (G.employees || []).find(e => e.id === p.by), who = by ? nice(by.name) : p.by;
  // the ones still in the call are the only ones left to like it
  const left = Math.max(0, (G.run?.list?.length || 1) - (G.run?.index || 0) - 1);
  const likes = left > 1 ? `${left} people. They were asked to.` : left === 1 ? '1 person. It was not voluntary.' : 'Be the first to react. There is nobody else.';
  const pic = i => { try { const f = (G.tiles || G.meeting?.tiles)?.photo?.(i); return f?.toDataURL ? `background-image:url(${f.toDataURL('image/jpeg', .85)});background-size:cover;background-position:center` : ''; } catch { return ''; } };
  const av = (n, i, s) => { const im = i && pic(i); return `<div class="av ${s || ''}" style="background-color:${hue(n)};${im || ''}">${im ? '' : esc(ini(n))}</div>`; };
  const c = document.createElement('div'); c.className = 'card cc s92p';
  c.innerHTML = `<h2>Company news</h2><div class="hd">${av(name, id)}<div><div class="nm">${esc(name)}</div><div class="su">Chief Executive Officer · 1 min ago</div></div></div>${p.text.map(t => `<p>${esc(t)}</p>`).join('')}
    <div class="rx" ${p.says ? '' : 'style="border:0;padding-bottom:0"'}>${left ? THUMB + CLAP : ''}<span>${esc(likes)}</span></div>${p.says ? `<div class="cm">${who ? av(who, by?.id, 's') : ''}<div class="b">${who ? `<b>${esc(who)}</b>` : ''}${esc(p.says)}</div></div>` : ''}`;
  return c;
}
