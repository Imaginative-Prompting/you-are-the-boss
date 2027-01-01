// Live captions, like the real call: avatar, name, words arriving one by one, sometimes misheard first and then corrected (s77)
import { UI_FONT } from './font.js';
import { emojiHTML, emojiSprite } from './emoji.js';
const MISHEARD = { synergy: 'sinner G', leverage: 'beverage', fired: 'inspired', severance: 'severed hands', stock: 'sock', shareholders: 'share holsters', shareholder: 'share holster', profitable: 'comfortable', layoffs: 'day offs', layoff: 'day off', restructuring: 'rest and suffering', restructure: 'rest, sure', budget: 'bucket', agile: 'fragile', meeting: 'beating', calendar: 'colander', feedback: 'feet, back', update: 'up late', windows: 'widows', paperclip: 'vapor clip', deadline: 'dead lion', resources: 'racehorses', pipeline: 'pie line', benefits: 'Ben, if it’s', quarter: 'quarterback', colleagues: 'collies', redundant: 'red and don’t', terminated: 'determinated', performance: 'purring for ants', execute: 'exit cute', legal: 'eagle', bandwidth: 'band with', helpful: 'hopeful' };
const CSS = `.mcap{position:fixed;left:50%;bottom:max(15.2vh,120px);transform:translateX(-50%);width:35vw;z-index:14;pointer-events:none;font-family:${UI_FONT};opacity:0;transition:opacity .22s}
.mcap.on{opacity:1}.mcap>div{display:flex;gap:1.15vh;align-items:flex-start;background:rgba(22,22,22,.76);padding:1vh 1.5vh 1.1vh;color:#fff;transition:opacity .25s}
.mcap>div:first-child{border-radius:.6vh .6vh 0 0}.mcap>div:last-child{border-radius:0 0 .6vh .6vh}.mcap>div:only-child{border-radius:.6vh}.mcap>div.old{opacity:.62}
.mcap canvas,.mcap .av{width:3vh;height:3vh;border-radius:50%;flex:none;margin-top:.25vh;display:grid;place-items:center;font-size:1.15vh;font-weight:600;object-fit:cover}
.mcap b{display:block;font-weight:600;font-size:1.3vh;color:#c8c8c8;line-height:1.7vh}.mcap p{margin:0;font-size:2.05vh;line-height:2.7vh;font-weight:400;text-wrap:pretty}.mcap img{height:1.15em;vertical-align:-.2em}.mcap s{text-decoration:none;color:#ffd98a}
#cine .mcap{width:50vw}#cine .mcap>div.old{display:none}`; // in a scene the black bar has room for one line: only the newest
export function createCaptions(G) {
  if (typeof document === 'undefined') return null;
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st); const box = document.createElement('div'); box.className = 'mcap'; (document.getElementById('ui') || document.body).append(box);
  const L = []; let t = 0; const esc = s => s.replace(/[&<>]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[m]));
  const html = emojiHTML;
  const who = id => { if (id === 'clip') return { id: 'clip', name: 'Paperclypse', initials: 'P', color: '#6b7488' }; const p = G.chat?.person?.(id === 'emp' ? G.emp?.def?.id || 'emp' : id) || { name: String(id), initials: '?', color: '#555', id }; if (id === 'boss' && G.boss?.phase === 2) return { ...p, name: 'Paperclypse', initials: 'P', color: '#6b7488' }; return p; };
  function say(d) {
    const text = String(d.text || '').trim(); if (!text || d.caption === false || d.silentText || d.nosub || G.save?.settings?.subtitles === false || G.q?.hud === '0' || G.state === 'title' || G.state === 'boot') return; const cur = G.emp?.def?.id; const isEmp = d.who === 'emp' || (cur && d.who === cur) || (typeof d.who === 'object' && d.who);
    if (isEmp && G.state === 'fight') return; if (d.who === 'system' || d.who === 'narrator') return;
    let p = who(typeof d.who === 'object' ? d.who.def?.id || 'emp' : d.who); if (d.name && d.who?.def && d.name !== d.who.def.name) p = { ...p, name: d.name, initials: d.name[0] }; // the night guard has a name after all: Doug
    const words = text.split(/\s+/); let wrong = -1, w2 = ''; if (words.length > 2 && Math.random() < .3) for (let i = 0; i < words.length; i++) { const k = words[i].toLowerCase().replace(/[^a-z]/g, ''); if (MISHEARD[k]) { wrong = i; w2 = MISHEARD[k] + (words[i].match(/[.,!?…]+$/)?.[0] || ''); break; } }
    const last = L[L.length - 1]; if (last && last.p.id === p.id && last.text === text && t - last.t0 < 1.5) return;
    const el = document.createElement('div'), ph = G.meeting?.tiles?.photo?.(p.id) || G.tiles?.photo?.(p.id); let av; const clip = p.id === 'clip' || p.id === 'boss' && G.boss?.phase === 2; if (clip) { av = document.createElement('canvas'); av.width = av.height = 64; const x = av.getContext('2d'); x.fillStyle = '#ffe9a0'; x.fillRect(0, 0, 64, 64); x.drawImage(emojiSprite('clip', 96), 4, 4, 56, 56); } else if (ph) { av = document.createElement('canvas'); av.width = av.height = 64; av.getContext('2d').drawImage(ph, 0, 0, 64, 64); } else { av = document.createElement('span'); av.className = 'av'; av.style.background = p.color; av.textContent = p.initials; }
    for (let i = L.length - 1; i >= 0; i--) if (L[i].p.id === p.id) L.splice(i, 1)[0].el.remove(); // the same voice goes on: its new line takes the place of the old one, two high it lay on the boss himself
    const r = document.createElement('div'); r.innerHTML = `<b>${esc(p.name)}</b><p></p>`; el.append(av, r); box.append(el); for (const o of L) o.el.classList.add('old');
    L.push({ el, p, text, words, wrong, w2, t0: t, n: -1, fix: false, pEl: r.lastChild, rate: d.dur ? Math.max(3, words.length / (d.dur * .8)) : Math.max(9, words.length / 1.1), life: Math.max(2.3, (d.dur || d.sec || 0) + .7, 1.3 + text.length * .058) }); while (L.length > 2) L.shift().el.remove(); box.classList.add('on');
  }
  G.bus.on('say', say); G.bus.on('cine', d => { if (!d.on && d.skipped) clear(); }); G.bus.on('state', d => { if (d.to === 'title' || d.to === 'over') clear(); else if (d.to === 'fight') for (let i = L.length - 1; i >= 0; i--) if (L[i].p.id !== 'boss' && L[i].p.id !== 'clip') L.splice(i, 1)[0].el.remove(); }); const clear = () => { while (L.length) L.pop().el.remove(); box.classList.remove('on'); };
  G.captions = { say, clear, el: box, active: () => L.length > 0 }; setTimeout(() => G.bus.emit('captionsReady'), 0);
  return {
    update(dt) {
      t += dt; if (L.length && G.state === 'title') clear(); for (let i = L.length - 1; i >= 0; i--) { const c = L[i], a = t - c.t0; if (a > c.life) { c.el.remove(); L.splice(i, 1); continue; } const n = Math.min(c.words.length, 1 + Math.floor(a * c.rate)), fix = c.wrong < 0 || a > (c.wrong + 1) / c.rate + .75; if (n !== c.n || fix !== c.fix) { c.n = n; c.fix = fix; c.pEl.innerHTML = c.words.slice(0, n).map((w, k) => k === c.wrong && !fix ? '<s>' + esc(c.w2) + '</s>' : html(w)).join(' '); } }
      if (!L.length) box.classList.remove('on');
    },
  };
}
