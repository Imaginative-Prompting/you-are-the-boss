// The meeting as data: who is in the call, what they write, raised hands, toasts. Everything that draws the call reads this. (s74)
// const M = G.meeting. Emits: 'chat' {id,name,text,t} · 'react' {id,kind} · 'hand' {id,on} · 'toast' {title,text,icon,sec} · 'leave' {id} · 'lobby' {id} · 'people'
const COLORS = ['#8f5ff5', '#c4314b', '#13805f', '#b5530c', '#2f6fd0', '#a4367c', '#5a7a1d', '#6b5bd2', '#0b7a86', '#9b4a2a', '#4f6bed', '#8764b8', '#986f0b', '#ca5010'];
export const nice = (s = '') => s === s.toUpperCase() ? s.toLowerCase().replace(/(^|[\s\-'.“"(])([a-zà-ÿ])/g, (m, a, b) => a + b.toUpperCase()) : s;
export const initials = (s = '') => { const w = nice(s).replace(/[^\p{L}\s]/gu, '').split(/\s+/).filter(Boolean); return ((w[0] || '?')[0] + (w.length > 1 ? w[w.length - 1][0] : '')).toUpperCase(); };

const fresh = (p, i) => ({ muted: p.id !== 'boss', hand: 0, speaking: 0, speakUntil: 0, initials: initials(p.name), color: COLORS[i % COLORS.length], ...p });

export function createState(G) {
  const subs = {};
  const M = {
    title: 'Quick Company Update', people: [], chatLog: [], notes: [], panel: 'chat', toasts: [], rec: true, frozen: 0, version: 1, started: 0, presenter: 'boss',
    on(ev, fn) { (subs[ev] ||= new Set()).add(fn); return () => subs[ev].delete(fn); },
    emit(ev, d) { M.version++; for (const f of subs[ev] || []) try { f(d); } catch (e) { console.error('[meeting ' + ev + ']', e); } },
    touch() { M.version++; },
    person: id => M.people.find(p => p.id === id),
    left: () => M.people.filter(p => p.status !== 'left').length,
    remaining: () => M.people.filter(p => p.id !== 'boss' && p.status !== 'left').length,
    speak(id, sec = 1.6) { const p = M.person(id); if (p) { if (!(p.speakUntil > G.rt)) M.version++; p.speakUntil = G.rt + sec; p.speaking = 1; M.emit('speak', { id, sec }); } },
    chat(id, text) { const p = M.person(id); const m = { id, name: p?.name || nice(id), text, t: M.clock(), rt: G.rt }; M.chatLog.push(m); if (M.chatLog.length > 80) M.chatLog.shift(); M.emit('chat', m); return m; },
    react(id, kind = 'like') { M.emit('react', { id, kind }); },
    hand(id, on = true) { const p = M.person(id); if (!p || !!p.hand === !!on) return; p.hand = on ? M.people.reduce((n, q) => Math.max(n, q.hand || 0), 0) + 1 : 0; if (!on) { let k = 0; for (const q of M.people.filter(q => q.hand).sort((a, b) => a.hand - b.hand)) q.hand = ++k; } M.emit('hand', { id, on }); },
    toast(o) { if (typeof o === 'string') o = { title: o }; o.until = G.rt + (o.sec || 4); M.toasts.push(o); M.emit('toast', o); return o; },
    setStatus(id, s) { const p = M.person(id); if (!p || p.status === s) return; p.status = s; if (s === 'left') { p.hand = 0; p.speaking = 0; p.leftAt = G.rt; } M.emit(s === 'left' ? 'leave' : s === 'lobby' ? 'lobby' : 'people', { id }); M.emit('people', {}); },
    leave: id => M.setStatus(id, 'left'), lobby: id => M.setStatus(id, 'lobby'),
    clock() { const m = 9 * 60 + 2 + Math.floor((G.rt - M.started) / 20); const h = Math.floor(m / 60) % 24; return (h % 12 || 12) + ':' + String(m % 60).padStart(2, '0') + (h < 12 ? ' AM' : ' PM'); },
    timer() { const s = Math.max(0, Math.floor(G.rt - M.started)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); },
    build(list) {
      const defs = list || G.run?.list || G.employees || [];
      M.people = [{ id: 'boss', name: 'Will Portcullis', title: 'Chief Executive Officer', status: 'in', organizer: true }, ...defs.map(d => ({ id: d.id, name: nice(d.name), title: d.title, years: d.years, status: 'in', def: d }))]
        .map(fresh);
      M.emit('people', { reset: true });
    },
    // somebody who wasn't invited: a guest, the replacement, the board
    join(d) { if (!d || M.person(d.id)) return M.person(d?.id); const p = fresh({ id: d.id, name: nice(d.name), title: d.title, years: d.years, status: 'in', def: d }, M.people.length); M.people.push(p); M.emit('people', { reset: true }); return p; },
    tick() {
      for (const p of M.people) if (p.speaking && !(p.speakUntil > G.rt)) { p.speaking = 0; M.version++; }
      for (let i = M.toasts.length - 1; i >= 0; i--) if (M.toasts[i].until < G.rt) { M.toasts.splice(i, 1); M.version++; }
    },
  };
  M.build(G.employees?.filter(e => !e.secret));
  const B = G.bus, idOf = d => d?.emp?.def?.id;
  B.on('run', () => { M.started = G.rt; M.presenter = 'boss'; M.frozen = 0; M.chatLog.length = 0; M.build(); });
  B.on('empEnter', d => { if (d.emp?.def) M.join(d.emp.def); const i = d.index ?? G.run?.index ?? 0; M.people.forEach((p, k) => { if (k > 0 && k - 1 < i && p.status !== 'left') p.status = 'left'; }); M.setStatus(idOf(d), 'live'); M.hand(idOf(d), false); });
  B.on('empDead', d => { if (!G.practice) M.leave(idOf(d)); });
  B.on('bossDead', d => { M.presenter = idOf(d); const p = M.person(M.presenter); if (p) { p.organizer = true; p.status = 'in'; } const b = M.person('boss'); if (b) { b.organizer = false; b.status = 'left'; } M.emit('people', {}); });
  B.on('say', d => { const id = d.who === 'emp' ? G.emp?.def.id : d.who; if (M.person(id)) M.speak(id, d.sec || Math.min(4, .6 + (d.text || '').length * .055)); });
  B.on('half', () => { M.frozen = 1; M.version++; });
  B.on('phase', () => { M.frozen = 0; M.version++; });
  return M;
}
