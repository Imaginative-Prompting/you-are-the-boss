import { emblemPath } from '../arena/emblem.js';
import { icon } from './chrome.js';

// The matching stationery appears in the chat as Voss turns his copy over.
export function makeNotice() {
  const message = document.createElement('div');
  message.className = 'fncall-msg fncall-notice';
  message.innerHTML = `
    <div class="fncall-photo" style="background:#dec0dc">SV</div>
    <div>
      <div class="fncall-by">Sterling Voss<span>4:59 PM</span></div>
      <div style="width:235px;overflow:hidden;background:#2d2d2d;border:1px solid #505050;border-radius:5px">
        <svg style="display:block" role="img" aria-label="All staff fired" viewBox="0 0 235 106">
          <rect width="235" height="106" fill="#fffaf0"/>
          <g stroke="#b78945" fill="none">
            <rect x="5" y="4" width="225" height="120"/>
            <path d="M19 20H69M166 20H216" stroke-width="2"/>
          </g>
          <g fill="#b78945" transform="translate(106 7)scale(.23)"><path d="${emblemPath}"/></g>
          <g text-anchor="middle" font-family="Arial,sans-serif" font-weight="700">
            <text x="119" y="34" font-size="12" letter-spacing="2" fill="#281d32">ALL STAFF</text>
            <g transform="translate(117 68)rotate(-5)" fill="#a1141d">
              <rect x="-80" y="-23" width="160" height="46" stroke="#a1141d" fill="none" stroke-width="3"/>
              <rect x="-76" y="-19" width="152" height="38" stroke="#a1141d" fill="none"/>
              <text y="12" font-size="33" letter-spacing="-.5" font-weight="900">FIRED ×8</text>
            </g>
          </g>
        </svg>
        <div style="display:flex;align-items:center;gap:8px;padding:8px 11px;font-size:13px">
          <svg viewBox="0 0 24 26" width="19" height="20" aria-hidden="true">
            <path fill="#fafafa" d="M4 1H16L22 7V25H4Z"/><path fill="#bdbdbd" d="M16 1V7H22Z"/>
            <rect x="0" y="11" width="20" height="11" rx="1" fill="#c82f43"/>
            <text fill="white" x="10" y="19" font-size="8" text-anchor="middle" font-weight="700">PDF</text>
          </svg>
          <span style="flex:auto;font-weight:500">Saved jobs.pdf</span>${icon('more',17)}
        </div>
      </div>
    </div>`;
  return message;
}
