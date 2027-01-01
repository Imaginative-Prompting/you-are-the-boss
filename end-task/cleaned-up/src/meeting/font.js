// UI font for the call, the menus and the HUD: family 'MeetUI' = the machine's own UI font if it has it, else Open Sans (OFL, lib/fonts/opensans).
// import './font.js' is enough: DOM gets the faces, canvases can wait for `fontReady`.
export const UI_FONT = "'MeetUI','Segoe UI',system-ui,-apple-system,'Helvetica Neue',Arial,sans-serif";
export let fontReady = Promise.resolve(false);
if (typeof document !== 'undefined' && document.fonts && !globalThis.__meetFont) {
  globalThis.__meetFont = true;
  const base = new URL('../../lib/fonts/opensans/', import.meta.url).href;
  const LOCAL = { 300: 'Segoe UI Light', 400: 'Segoe UI', 600: 'Segoe UI Semibold', 700: 'Segoe UI Bold' };
  const load = async w => {
    try { const f = new FontFace('MeetUI', `local('${LOCAL[w]}')`, { weight: String(w) }); await f.load(); document.fonts.add(f); return f; } catch { }
    try { const f = new FontFace('MeetUI', `url(${base}latin-${w}.woff2) format('woff2')`, { weight: String(w), display: 'swap', sizeAdjust: '95%' }); document.fonts.add(f); return await f.load(); } catch { return null; }
  };
  globalThis.__meetFontReady = Promise.all([300, 400, 600, 700].map(load)).then(() => true);
}
if (globalThis.__meetFontReady) fontReady = globalThis.__meetFontReady;
