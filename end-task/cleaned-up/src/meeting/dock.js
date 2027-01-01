// The game picture itself is the live camera of the call: shrink the #gl canvas into a hole of the call window and grow it back.
// import {dock, undock, docked} from './dock.js'   dock(element, ms) · undock(ms) · one owner of #gl's transform: here.
let bg = null, cur = null, timer = 0;
export const docked = () => !!cur;
function back() {
  if (bg || typeof document === 'undefined') return bg;
  bg = document.createElement('div'); bg.id = 'callbg';
  const gl = document.getElementById('gl'); gl?.parentNode.insertBefore(bg, gl);
  addEventListener('resize', () => cur && place(0));
  return bg;
}
function place(ms) {
  const gl = document.getElementById('gl'); if (!gl || !cur) return;
  const r = cur.getBoundingClientRect(); if (!r.width) return;
  const s = Math.min(r.width / innerWidth, r.height / innerHeight) || 1;
  const x = r.left + (r.width - innerWidth * s) / 2, y = r.top + (r.height - innerHeight * s) / 2;
  gl.style.transformOrigin = '0 0';
  gl.style.transition = ms ? `transform ${ms}ms cubic-bezier(.22,.8,.2,1), border-radius ${ms}ms` : 'none';
  gl.style.transform = `translate(${x}px,${y}px) scale(${s})`;
  gl.style.borderRadius = 10 / s + 'px';
}
// el must have the shape of the window (aspect innerWidth/innerHeight); it can move or grow: call follow() every frame while it does
export function dock(el, ms = 800) {
  if (!el) return undock(ms);
  back()?.classList.add('on'); clearTimeout(timer); cur = el;
  const gl = document.getElementById('gl'); if (!gl) return;
  gl.classList.add('docked'); gl.style.position = 'fixed'; place(ms);
}
export const follow = () => place(0);
export function undock(ms = 420) {
  const gl = document.getElementById('gl'); cur = null; clearTimeout(timer);
  if (!gl) return;
  gl.style.transition = `transform ${ms}ms cubic-bezier(.3,.75,.1,1), border-radius ${ms}ms`;
  gl.style.transform = 'none'; gl.style.borderRadius = '0'; gl.classList.remove('docked');
  timer = setTimeout(() => { if (!cur) { gl.style.transition = ''; gl.style.transform = ''; bg?.classList.remove('on'); } }, ms + 30);
}
