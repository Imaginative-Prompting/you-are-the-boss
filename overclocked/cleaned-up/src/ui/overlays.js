/**
 * OVERCLOCKED: THE LAST ALL-HANDS — Subtitles, Phase Banners, Challenger Cards & End Overlays
 * Owner: Session 80 (src/ui/overlays.js)
 *
 * Pure Native ES Module (.js), zero external dependencies, 100% offline.
 * Auto-injects ./overlays.css and mounts cleanly inside #overlays-root (fallback #overlay-layer).
 *
 * Key capabilities:
 *  1. True .json Word-Timed Subtitles / WorkLink Live Captions:
 *     - Supports tuple format [["Fresh", 0.24, 0.56], ...] (exact `voice` tool output!),
 *       object format [{ word, start, end }], { words: [...] }, { segments: [...] },
 *       live getTime() / audioEl sync, push highlightWord(), and smart cadence fallback.
 *  2. Monumental AAA Soulslike Title Banners:
 *     - Opening, Boss Intro, Phase II ('MERCER, OVERCLOCKED SINGULARITY'),
 *       Employee Finisher ('POSITION ELIMINATED' / 'OFFBOARDED' / 'SEVERANCE DELIVERED'),
 *       Secret Boss Alerts, Victory ('HEADCOUNT OPTIMIZED'), Defeat ('TRANSITIONED').
 *  3. Challenger Entrance Lower-Third / Security Badge Card (all 13 employees + secrets).
 *  4. 1:1 WorkLink System Toasts (Transcription, AI Call Adaptation, Bait Broken, Achievements).
 *  5. Tactical Soulslike Micro-Callouts (Roll-Catch, Guard Broken, Heal Punished, Exhausted).
 *  6. Cinematic Letterbox, Hold-to-Skip Circular Progress Pill, Damage/Phase2 Vignettes & Flash.
 *  7. Victory & Defeat Dramatic Overlays (defers buttons to @79 menus when present, or provides
 *     complete KB+M + Gamepad interactive fallback dock standalone).
 */

import { EVENTS } from '../contracts/events.js';
import { GAME_STATE } from '../contracts/constants.js';
import * as DialogueMod from '../data/dialogue.js';
import { panelOpen } from './panel-keys.js';

function getDialogueSpeakers() {
  return DialogueMod?.SPEAKERS || DialogueMod?.default?.SPEAKERS || null;
}

function getDialogueBanners() {
  return DialogueMod?.BANNERS || DialogueMod?.default?.BANNERS || null;
}

function lookupDialogueLine(lineId) {
  if (!lineId) return null;
  if (typeof DialogueMod?.getLine === 'function') return DialogueMod.getLine(lineId);
  if (typeof DialogueMod?.default?.getLine === 'function') return DialogueMod.default.getLine(lineId);
  const map = DialogueMod?.VOICE_LINES || DialogueMod?.default?.VOICE_LINES;
  return map ? map[lineId] || null : null;
}

const CSS_LINK_ID = 'ov-overlays-stylesheet';
const SKIP_RING_CIRCUMFERENCE = 2 * Math.PI * 11; // r=11 -> ~69.115

/** Canonical speaker roster (zero duplicate surnames, Emp #11 = Quinn Hale, zero real trademarks) */
export const SPEAKER_DEFAULTS = Object.freeze({
  jett: {
    id: 'jett',
    name: 'Jett Mercer',
    role: 'Founder & CEO · Verdant Silicon',
    initials: 'JM',
    color: '#4cff1a',
    glow: 'rgba(76, 255, 26, 0.5)',
  },
  jett_p2: {
    id: 'jett_p2',
    name: 'Mercer, Overclocked Singularity',
    role: 'Six-Winged Silicon Seraph',
    initials: 'JM',
    color: '#00f0a8',
    glow: 'rgba(0, 240, 168, 0.62)',
  },
  system: {
    id: 'system',
    name: 'WorkLink',
    role: 'All-Hands Broadcast',
    initials: 'WL',
    color: '#7b83eb',
    glow: 'rgba(123, 131, 235, 0.45)',
  },
  'emp-01-devon': { id: 'emp-01-devon', index: 1, name: 'Devon Park', role: 'Summer Intern', tenure: '2 Weeks', weapon: 'Lanyard Whip', initials: 'DP', color: '#4ecdc4' },
  'emp-02-chloe': { id: 'emp-02-chloe', index: 2, name: 'Chloe Bennett', role: 'UX Designer', tenure: '4 Months', weapon: 'Stylus Rapier & Buckler', initials: 'CB', color: '#ff6b9d' },
  'emp-03-marcus': { id: 'emp-03-marcus', index: 3, name: 'Marcus Vance', role: 'Growth Hacker', tenure: '11 Months', weapon: 'Dual Dash Blades', initials: 'MV', color: '#ffb703' },
  'emp-04-priya': { id: 'emp-04-priya', index: 4, name: 'Priya Nair', role: 'DevOps Engineer', tenure: '2 Years', weapon: 'Server Halberd & Mines', initials: 'PN', color: '#38bdf8' },
  'emp-05-toby': { id: 'emp-05-toby', index: 5, name: 'Toby Brooks', role: 'Product Manager', tenure: '3.5 Years', weapon: 'Roadmap Greatshield & Spear', initials: 'TB', color: '#a78bfa' },
  'emp-06-elena': { id: 'emp-06-elena', index: 6, name: 'Elena Novak', role: 'Sr. Graphics Engineer', tenure: '5 Years', weapon: 'Shader Twinblades', initials: 'EN', color: '#10b981' },
  'emp-07-darius': { id: 'emp-07-darius', index: 7, name: 'Darius Grant', role: 'Staff Security Engineer', tenure: '7 Years', weapon: 'Zero-Trust Katana', initials: 'DG', color: '#f43f5e' },
  'emp-08-sora': { id: 'emp-08-sora', index: 8, name: 'Sora Takahashi', role: 'Principal ML Scientist', tenure: '9 Years', weapon: 'Gradient Scythe', initials: 'ST', color: '#c084fc' },
  'emp-09-gideon': { id: 'emp-09-gideon', index: 9, name: 'Gideon Shaw', role: 'Distinguished Architect', tenure: '12 Years', weapon: 'Wafer Greatsword', initials: 'GS', color: '#f59e0b' },
  'emp-10-maren': { id: 'emp-10-maren', index: 10, name: 'Maren Lindqvist', role: 'Co-Founder & Fellow', tenure: '16 Years', badgeCode: '#001', weapon: 'Prototype Twin-Spear', initials: 'ML', color: '#eab308' },
  'emp-11-auditor': { id: 'emp-11-auditor', index: 11, name: 'Quinn Hale', role: 'Compliance Auditor', tenure: 'UNSCHEDULED AUDIT', weapon: 'Red-Tape Chains & Policy Hammer', initials: 'QH', color: '#ef4444', isSecret: true },
  'emp-12-hank': { id: 'emp-12-hank', index: 12, name: 'Hank Kowalski', role: 'Building Operations', tenure: '18 Years · Facilities', weapon: 'Floor Buffer Hammer & Breaker Shield', initials: 'HK', color: '#fb923c', isSecret: true },
  'emp-13-kyle': { id: 'emp-13-kyle', index: 13, name: 'Kyle Briggs', role: 'QA Speedrunner', tenure: '6 Years · Any% Pace', weapon: 'Dual Mechanical Keyboards', initials: 'KB', color: '#22d3ee', isSecret: true },
});

const SPEAKER_SHORT_ALIASES = Object.freeze({
  boss: 'jett',
  mercer: 'jett',
  'jett-mercer': 'jett',
  jett_mercer: 'jett',
  seraph: 'jett_p2',
  overclocked: 'jett_p2',
  devon: 'emp-01-devon',
  chloe: 'emp-02-chloe',
  marcus: 'emp-03-marcus',
  priya: 'emp-04-priya',
  toby: 'emp-05-toby',
  elena: 'emp-06-elena',
  darius: 'emp-07-darius',
  sora: 'emp-08-sora',
  gideon: 'emp-09-gideon',
  maren: 'emp-10-maren',
  auditor: 'emp-11-auditor',
  quinn: 'emp-11-auditor',
  hank: 'emp-12-hank',
  kyle: 'emp-13-kyle',
});

export const BANNER_PRESETS = Object.freeze({
  opening: {
    variant: 'opening',
    eyebrow: 'VERDANT SILICON // WORKLINK ALL-HANDS',
    title: 'OVERCLOCKED',
    subtitle: 'THE LAST ALL-HANDS',
    durationMs: 3200,
  },
  boss: {
    variant: 'boss',
    eyebrow: 'FOUNDER & CHIEF EXECUTIVE OFFICER',
    title: 'JETT MERCER',
    subtitle: 'THE PRISM PENTHOUSE · $4.2T MARKET CAP',
    durationMs: 3000,
  },
  phase2: {
    variant: 'phase2',
    eyebrow: 'PHASE II · THERMAL LIMIT OVERRIDDEN',
    title: 'MERCER, OVERCLOCKED SINGULARITY',
    subtitle: 'THE MORE YOU BUY, THE MORE YOU SAVE',
    durationMs: 4200,
  },
  eliminated: {
    variant: 'eliminated',
    eyebrow: 'WORKLINK PARTICIPANT DISCONNECTED',
    title: 'POSITION ELIMINATED',
    subtitle: 'SEVERANCE PACKAGE TRANSMITTED',
    durationMs: 2100,
  },
  secret: {
    variant: 'secret',
    eyebrow: 'UNSCHEDULED PARTICIPANT CONNECTED',
    title: 'EMERGENCY INTERVENTION',
    subtitle: 'SECURITY OVERRIDE ENGAGED',
    durationMs: 3200,
  },
  victory: {
    variant: 'victory',
    eyebrow: 'ALL-HANDS CONCLUDED · WORKFORCE STREAMLINED',
    title: 'HEADCOUNT OPTIMIZED',
    subtitle: "YOU'RE THE ONLY ONE HERE.",
    durationMs: 4800,
  },
  defeat: {
    variant: 'defeat',
    eyebrow: 'EXECUTIVE SUCCESSION COMPLETE',
    title: 'TRANSITIONED',
    subtitle: 'YOUR POSITION HAS BEEN ELIMINATED',
    durationMs: 4200,
  },
});

const CALLOUT_STYLES = Object.freeze({
  roll_catch: { label: 'ROLL-CATCH', accent: '#4cff1a', glow: 'rgba(76, 255, 26, 0.4)' },
  guard_break: { label: 'GUARD BROKEN', accent: '#f59e0b', glow: 'rgba(245, 158, 11, 0.45)' },
  heal_punish: { label: 'HEAL PUNISHED', accent: '#ff2a4b', glow: 'rgba(255, 42, 75, 0.45)' },
  exhausted: { label: 'TARGET EXHAUSTED', accent: '#00f0a8', glow: 'rgba(0, 240, 168, 0.42)' },
  counter: { label: 'COUNTER PUNISH', accent: '#e6b84c', glow: 'rgba(230, 184, 76, 0.45)' },
  bait_broken: { label: 'CALL BAITED', accent: '#7b83eb', glow: 'rgba(123, 131, 235, 0.48)' },
  grab_slam: { label: 'TAKEN OFFLINE', accent: '#ff5a1f', glow: 'rgba(255, 90, 31, 0.46)' },
  oven_blast: { label: 'KEYNOTE OVEN DETONATED', accent: '#ff7024', glow: 'rgba(255, 112, 36, 0.5)' },
  parried: { label: 'PARRIED!', accent: '#ff2a4b', glow: 'rgba(255, 42, 75, 0.52)' },
});

const ONBOARDING_STEPS = Object.freeze({
  move_and_attack: {
    kbm: [
      { kbd: 'WASD', text: 'Roll Chair' },
      { kbd: 'LMB / RMB', text: 'Tap or Hold Attacks' },
      { kbd: 'Q / E / F / R', text: 'Keynote, Deploy, Grab & Overclock' },
    ],
    gamepad: [
      { kbd: 'L-STICK', text: 'Roll Chair' },
      { kbd: 'RB / RT', text: 'Tap or Hold Attacks' },
      { kbd: 'X / Y / B / LB', text: 'Keynote, Deploy, Grab & Overclock' },
    ],
  },
  punish_tell: {
    kbm: [
      { kbd: 'HOLD LMB', text: 'Delay swings to catch panic-rolls' },
      { kbd: 'F', text: 'Pink-Slip Grab breaks heavy shields' },
    ],
    gamepad: [
      { kbd: 'HOLD RB', text: 'Delay swings to catch panic-rolls' },
      { kbd: 'B', text: 'Pink-Slip Grab breaks heavy shields' },
    ],
  },
  phase2: {
    kbm: [
      { kbd: 'PHASE II', text: 'All 12 Overclocked Singularity attacks unlocked — watch the room transform' },
    ],
    gamepad: [
      { kbd: 'PHASE II', text: 'All 12 Overclocked Singularity attacks unlocked — watch the room transform' },
    ],
  },
});

const TOAST_ICONS = Object.freeze({
  transcription: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M7 10h4M7 14h10M13 10h4"/></svg>`,
  worklink: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><polygon points="12,2 21,7 21,17 12,22 3,17 3,7"/><circle cx="12" cy="12" r="2.8"/></svg>`,
  adaptation: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>`,
  bait: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
  achievement: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3"/></svg>`,
  secret: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 3 2 20h20L12 3z"/><path d="M12 10v4M12 17h.01"/></svg>`,
  warning: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/></svg>`,
});

/**
 * Normalize any employee/boss speaker identifier into canonical metadata.
 */
export function resolveSpeakerMeta(speakerId, overrides = {}) {
  const raw = String(speakerId || '').trim().toLowerCase();
  const dashed = raw.replace(/_/g, '-'); // emp_12_hank and emp-12-hank are the same person
  let key = SPEAKER_DEFAULTS[raw] ? raw : SPEAKER_DEFAULTS[dashed] ? dashed : SPEAKER_SHORT_ALIASES[raw];

  if (!key && raw) {
    // Support emp_01, emp-01, 1..13, or partial substring matches
    const numMatch = raw.match(/(?:emp[-_]?)?0?(\d{1,2})\b/);
    if (numMatch) {
      const idx = parseInt(numMatch[1], 10);
      const found = Object.values(SPEAKER_DEFAULTS).find((s) => s.index === idx);
      if (found) key = found.id;
    } else {
      const byName = Object.values(SPEAKER_DEFAULTS).find(
        (s) => s.name.toLowerCase().includes(raw) || s.id.includes(raw)
      );
      if (byName) key = byName.id;
    }
  }

  const base = SPEAKER_DEFAULTS[key] || (() => {
    const numMatch = raw.match(/(?:emp[-_]?)?0?(\d{1,2})\b/);
    const dlgKey = numMatch ? `emp_${String(numMatch[1]).padStart(2, '0')}` : raw;
    const dlg = getDialogueSpeakers()?.[dlgKey];
    if (dlg) {
      return {
        id: key || dlg.id,
        name: dlg.fullName || dlg.name,
        role: dlg.title || dlg.role || '',
        tenure: dlg.tenure || '',
        weapon: dlg.weapon || '',
        initials: dlg.initials || makeInitials(dlg.name),
        color: dlg.accentColor || '#7b83eb',
        glow: 'rgba(123, 131, 235, 0.45)',
        isSecret: Boolean(dlg.isSecret),
      };
    }
    return {
      id: raw || 'system',
      name: overrides.speakerName || overrides.name || 'WorkLink Participant',
      role: overrides.speakerRole || overrides.role || '',
      initials: makeInitials(overrides.speakerName || overrides.name || 'WL'),
      color: overrides.speakerColor || overrides.accentColor || overrides.color || '#7b83eb',
      glow: 'rgba(123, 131, 235, 0.42)',
    };
  })();

  return {
    ...base,
    name: overrides.speakerName || overrides.killerName || overrides.fullName || overrides.name || overrides.speaker || base.name,
    role: overrides.speakerRole ?? overrides.killerRole ?? overrides.role ?? overrides.title ?? base.role ?? '',
    color: overrides.speakerColor || overrides.accentColor || overrides.color || base.color || '#4cff1a',
    glow: overrides.glow || base.glow || 'rgba(76, 255, 26, 0.45)',
    initials: overrides.initials || base.initials || makeInitials(overrides.speakerName || overrides.killerName || overrides.name || base.name),
    avatarUrl: overrides.avatarUrl || null,
  };
}

function makeInitials(name) {
  const parts = String(name || 'WL').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'WL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const DELIVERY_DIRECTION_RE = /^\[(shouting|whispering|whispers|calm|dry|cold|excited|sarcastic|deadpan|dramatic|quiet|loud|angry|tired|serious|cheerful)\]$/i;
const AUDIBLE_CUE_RE = /^\[([a-z\s-]{2,20})\]$/i;

function normalizeWordToken(rawWord) {
  const w = String(rawWord ?? '').trim();
  if (!w) return null;
  // Strip pure voice-acting delivery tags like [shouting] so raw TTS hints never leak onto screen
  if (DELIVERY_DIRECTION_RE.test(w)) return null;
  // Format genuine audible nonverbals like [sighs] / [laughs] as clean closed-caption italics: (sighs)
  const cueMatch = w.match(AUDIBLE_CUE_RE);
  if (cueMatch) {
    return { word: `(${cueMatch[1].toLowerCase()})`, isSfx: true };
  }
  return { word: w, isSfx: false };
}

/**
 * Parse ANY word-timing JSON structure into normalized [{ word, start, end, isSfx? }].
 * Explicitly supports:
 *  - `voice` CLI tuple format: { voice, text, seconds, words: [["Fresh", 0.24, 0.56], ...] }
 *  - Direct tuple array: [["Fresh", 0.24, 0.56], ...]
 *  - Object array: [{ word, start, end }, ...] or { words: [...] } / { timestamps: [...] } / { alignment: [...] }
 *  - Whisper-style segments: { segments: [{ words: [...] }] }
 *  - Synthesized punctuation-aware cadence fallback when unvoiced or timing missing.
 */
export function parseWordTimings(data, fallbackText = '', fallbackDurationSec = 0) {
  let rawList = null;
  let declaredText = fallbackText || '';
  let declaredDuration = Number(fallbackDurationSec) || 0;

  if (Array.isArray(data)) {
    rawList = data;
  } else if (data && typeof data === 'object') {
    if (typeof data.text === 'string' && data.text.trim()) {
      declaredText = declaredText || data.text.trim();
    }
    if (typeof data.seconds === 'number' && data.seconds > 0) {
      declaredDuration = declaredDuration || data.seconds;
    } else if (typeof data.duration === 'number' && data.duration > 0) {
      declaredDuration = declaredDuration || data.duration;
    }

    if (Array.isArray(data.words)) {
      rawList = data.words;
    } else if (Array.isArray(data.timestamps)) {
      rawList = data.timestamps;
    } else if (Array.isArray(data.alignment)) {
      rawList = data.alignment;
    } else if (Array.isArray(data.segments)) {
      rawList = [];
      for (const seg of data.segments) {
        if (Array.isArray(seg?.words)) rawList.push(...seg.words);
      }
    }
  }

  const parsed = [];
  if (Array.isArray(rawList) && rawList.length > 0) {
    for (let i = 0; i < rawList.length; i++) {
      const item = rawList[i];
      if (Array.isArray(item) && item.length >= 2) {
        // Exact `voice` CLI tuple format: ["Word", startSec, endSec]
        const tok = normalizeWordToken(item[0]);
        const s = Number(item[1]);
        const e = item.length >= 3 ? Number(item[2]) : s + 0.22;
        if (tok && Number.isFinite(s)) {
          parsed.push({
            word: tok.word,
            isSfx: tok.isSfx,
            start: Math.max(0, s),
            end: Number.isFinite(e) ? Math.max(s + 0.04, e) : s + 0.22,
          });
        }
      } else if (item && typeof item === 'object') {
        const tok = normalizeWordToken(item.word ?? item.w ?? item.text ?? item.token ?? '');
        const s = Number(item.start ?? item.s ?? item.startTime ?? item.begin ?? item.t0);
        const e = Number(item.end ?? item.e ?? item.endTime ?? item.t1);
        if (tok && Number.isFinite(s)) {
          parsed.push({
            word: tok.word,
            isSfx: tok.isSfx,
            start: Math.max(0, s),
            end: Number.isFinite(e) ? Math.max(s + 0.04, e) : s + 0.22,
          });
        }
      }
    }
  }

  if (parsed.length > 0) {
    // Detect milliseconds mistakenly passed instead of seconds (if first start > 40 or span > 120s for short line)
    const lastEnd = parsed[parsed.length - 1].end;
    if (lastEnd > 120 && parsed.length < 80) {
      for (const tok of parsed) {
        tok.start /= 1000;
        tok.end /= 1000;
      }
    }
    const finalDur = Math.max(declaredDuration, parsed[parsed.length - 1].end);
    return {
      words: parsed,
      text: declaredText || parsed.map((p) => p.word).join(' '),
      duration: finalDur,
      timed: true,
    };
  }

  // Synthesize natural speech-weighted timings from text (so even unvoiced lines highlight smoothly!)
  const cleanText = String(declaredText || '').trim();
  if (!cleanText) {
    return { words: [], text: '', duration: declaredDuration || 1.5, timed: false };
  }

  const tokens = cleanText
    .split(/\s+/)
    .map(normalizeWordToken)
    .filter(Boolean);
  const weights = tokens.map((tok) => {
    const letters = tok.word.replace(/[^a-zA-Z0-9]/g, '').length;
    let w = Math.max(2.2, letters * 0.85 + 1.4);
    if (/[.!?]["']?$/.test(tok.word)) w += 3.6;
    else if (/[,;:—–-]["']?$/.test(tok.word)) w += 1.8;
    return w;
  });

  const totalWeight = weights.reduce((a, b) => a + b, 0) || 1;
  const estDuration =
    declaredDuration > 0.35
      ? declaredDuration
      : Math.max(1.4, Math.min(14, tokens.length * 0.34 + 0.45));

  const leadIn = 0.06;
  const usable = Math.max(0.4, estDuration - leadIn);
  const synth = [];
  let cursor = leadIn;
  for (let i = 0; i < tokens.length; i++) {
    const span = (weights[i] / totalWeight) * usable;
    synth.push({ word: tokens[i].word, isSfx: tokens[i].isSfx, start: cursor, end: cursor + span });
    cursor += span;
  }

  return {
    words: synth,
    text: cleanText,
    duration: estDuration,
    timed: false,
  };
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function ensureStylesheetLoaded() {
  if (typeof document === 'undefined') return;
  if (document.getElementById(CSS_LINK_ID)) return;
  const link = document.createElement('link');
  link.id = CSS_LINK_ID;
  link.rel = 'stylesheet';
  try {
    link.href = new URL('./overlays.css', import.meta.url).href;
  } catch {
    link.href = './src/ui/overlays.css';
  }
  document.head.appendChild(link);
}

/**
 * OverlaysController — owns #overlays-root (z:40)
 */
export class OverlaysController {
  /**
   * @param {HTMLElement|null} [rootEl]
   * @param {object} [opts]
   */
  constructor(rootEl = null, opts = {}) {
    this._opts = {
      captionsEnabled: true,
      delegateEndActionsToMenus: false,
      getAvatarUrl: null,
      ...opts,
    };

    this._rootHost = null;
    this._el = null;
    this._stageEl = null;

    // Layer refs
    this._vignetteEl = null;
    this._phase2AuraEl = null;
    this._damageVignetteEl = null;
    this._impactFlashEl = null;
    this._screenFadeEl = null;
    this._skipPillEl = null;
    this._skipRingFillEl = null;
    this._skipGlyphEl = null;
    this._skipLabelEl = null;
    this._bannerEl = null;
    this._challengerEl = null;
    this._takeoverRibbonEl = null;
    this._subtitleDockEl = null;
    this._toastRightEl = null;
    this._toastCenterEl = null;
    this._calloutSlotEl = null;
    this._onboardingEl = null;
    this._endOverlayEl = null;

    // State
    this._mode = 'menu';
    this._inputMode = 'kbm';
    this._phase = 1;
    this._captionsEnabled = this._opts.captionsEnabled !== false;
    this._letterboxActive = false;
    this._skipCallback = null;

    // Active subtitle slots (up to 2 stacked: newest active + previous secondary)
    /** @type {Array<object>} */
    this._subtitles = [];
    this._jsonCache = new Map();
    this._lastSubDedup = { key: '', time: 0 };

    // Timers / animation tracking
    this._bannerTimer = 0;
    this._bannerExitTimer = 0;
    this._bannerOnComplete = null;
    this._challengerTimer = 0;
    this._onboardingTimer = 0;
    this._damageFadeTimer = 0;
    this._impactAnim = null;
    this._toastCounter = 0;
    this._activeToasts = new Set();
    this._reasonTimer = 0;
    this._lastCoachMs = 0;
    this._t5tVisible = false;

    // Live run telemetry for dynamic T5T ("Top 5 Takeaways") executive memo & coaching
    this._runStats = this._createFreshRunStats();

    // End overlay interactive state (for standalone KB+M + Gamepad nav)
    this._endVisible = false;
    this._endButtons = [];
    this._endFocusIdx = 0;
    this._endKeyHandler = null;
    this._endGamepadCooldown = 0;

    // EventBus subscriptions
    this._unsubs = [];
    this._bus = null;
    this._windowListeners = [];

    // Internal rAF loop fallback when host doesn't call update(dt)
    this._rafId = 0;
    this._lastRafTs = 0;
    this._externalUpdateSeen = false;

    if (typeof document !== 'undefined') {
      ensureStylesheetLoaded();
      const target =
        rootEl ||
        document.getElementById('overlays-root') ||
        document.getElementById('overlay-layer') ||
        document.body;
      this.mount(target);
    }
  }

  /**
   * Mount all overlay layers into the target DOM container.
   * @param {HTMLElement} hostEl
   */
  mount(hostEl) {
    if (typeof document === 'undefined' || !hostEl) return this;
    if (this._el && this._rootHost === hostEl) return this;
    this.unmount();

    this._rootHost = hostEl;

    const root = document.createElement('div');
    root.className = 'ov-root';
    root.dataset.mode = this._mode;
    root.setAttribute('aria-live', 'polite');

    root.innerHTML = `
      <div class="ov-vignette"></div>
      <div class="ov-phase2-aura"></div>
      <div class="ov-damage-vignette"></div>
      <div class="ov-impact-flash"></div>
      <div class="ov-letterbox-bar ov-letterbox-top"></div>
      <div class="ov-letterbox-bar ov-letterbox-bottom"></div>
      <div class="ov-screen-fade"></div>

      <div class="ov-stage">
        <div class="ov-toast-stack" data-pos="top-right"></div>
        <div class="ov-toast-stack-center" data-pos="top-center"></div>

        <div class="ov-practice-pill" aria-hidden="true">
          <span class="ov-practice-dot"></span>
          <span class="ov-practice-text">KEYNOTE REHEARSAL · INVINCIBLE CEO</span>
        </div>

        <div class="ov-ticker-slot" aria-hidden="true"></div>
        <div class="ov-callout-slot"></div>
        <div class="ov-onboarding" role="status"></div>
        <div class="ov-reason-whisper" role="status" aria-hidden="true"></div>

        <div class="ov-takeover-ribbon" aria-hidden="true">
          <span class="ov-takeover-dot"></span>
          <div>
            <div class="ov-takeover-label">LIVE TAKEOVER · NEW INTERIM CEO</div>
            <div class="ov-takeover-name"></div>
          </div>
        </div>

        <div class="ov-challenger-card" aria-hidden="true">
          <div class="ov-ch-badge-col">
            <div class="ov-ch-avatar"></div>
            <div class="ov-ch-num"></div>
          </div>
          <div class="ov-ch-info">
            <div class="ov-ch-top-row">
              <span class="ov-ch-pill"><span class="ov-ch-pill-dot"></span><span class="ov-ch-status">INCOMING</span></span>
              <span class="ov-ch-tenure"></span>
            </div>
            <div class="ov-ch-name"></div>
            <div class="ov-ch-role"></div>
            <div class="ov-ch-weapon"></div>
          </div>
        </div>

        <div class="ov-banner-layer">
          <div class="ov-banner" data-variant="opening" aria-hidden="true">
            <div class="ov-banner-scrim"></div>
            <div class="ov-banner-flare"></div>
            <svg class="ov-banner-crest" width="210" height="210" viewBox="0 0 120 120" fill="none" stroke="currentColor" aria-hidden="true">
              <polygon points="60,6 108,34 108,86 60,114 12,86 12,34" stroke-width="1.6"/>
              <polygon points="60,22 94,82 26,82" stroke-width="1.6"/>
              <polygon points="60,36 82,74 38,74" stroke-width="0.9" opacity="0.65"/>
              <circle cx="60" cy="60" r="5" fill="currentColor"/>
            </svg>
            <div class="ov-banner-rule ov-banner-rule-top"><span class="ov-banner-reticle"></span></div>
            <div class="ov-banner-eyebrow"></div>
            <div class="ov-banner-title-wrap">
              <div class="ov-banner-ghost" aria-hidden="true"></div>
              <div class="ov-banner-title"></div>
            </div>
            <div class="ov-banner-subtitle"></div>
            <div class="ov-banner-meta"></div>
            <div class="ov-banner-rule ov-banner-rule-bottom"><span class="ov-banner-reticle"></span></div>
          </div>
        </div>

        <div class="ov-subtitle-dock" role="region" aria-label="Live Captions"></div>
        <div class="ov-end-overlay" data-kind="victory" aria-hidden="true"></div>
        <div class="ov-t5t-backdrop" aria-hidden="true"></div>
      </div>

      <button type="button" class="ov-skip-pill" data-testid="cinematic-skip" aria-label="Hold to skip cinematic">
        <span class="ov-skip-ring-wrap">
          <svg class="ov-skip-ring-svg" width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
            <circle class="ov-skip-ring-track" cx="14" cy="14" r="11"></circle>
            <circle class="ov-skip-ring-fill" cx="14" cy="14" r="11"></circle>
          </svg>
          <span class="ov-skip-glyph">SPC</span>
        </span>
        <span class="ov-skip-label">Hold to Skip</span>
      </button>
    `;

    hostEl.appendChild(root);
    this._el = root;
    this._stageEl = root.querySelector('.ov-stage');
    this._vignetteEl = root.querySelector('.ov-vignette');
    this._phase2AuraEl = root.querySelector('.ov-phase2-aura');
    this._damageVignetteEl = root.querySelector('.ov-damage-vignette');
    this._impactFlashEl = root.querySelector('.ov-impact-flash');
    this._screenFadeEl = root.querySelector('.ov-screen-fade');
    this._skipPillEl = root.querySelector('.ov-skip-pill');
    this._skipRingFillEl = root.querySelector('.ov-skip-ring-fill');
    this._skipGlyphEl = root.querySelector('.ov-skip-glyph');
    this._skipLabelEl = root.querySelector('.ov-skip-label');
    this._bannerEl = root.querySelector('.ov-banner');
    this._challengerEl = root.querySelector('.ov-challenger-card');
    this._takeoverRibbonEl = root.querySelector('.ov-takeover-ribbon');
    this._subtitleDockEl = root.querySelector('.ov-subtitle-dock');
    this._toastRightEl = root.querySelector('.ov-toast-stack');
    this._toastCenterEl = root.querySelector('.ov-toast-stack-center');
    this._calloutSlotEl = root.querySelector('.ov-callout-slot');
    this._tickerSlotEl = root.querySelector('.ov-ticker-slot');
    this._reasonWhisperEl = root.querySelector('.ov-reason-whisper');
    this._t5tBackdropEl = root.querySelector('.ov-t5t-backdrop');
    this._practicePillEl = root.querySelector('.ov-practice-pill');
    this._onboardingEl = root.querySelector('.ov-onboarding');
    this._endOverlayEl = root.querySelector('.ov-end-overlay');

    // Click fallback on skip pill
    this._skipPillEl.addEventListener('click', () => {
      if (typeof this._skipCallback === 'function') this._skipCallback();
      if (this._bus) this._bus.emit(EVENTS.CINEMATIC_SKIP, { source: 'click' });
    });

    // Listen to zero-coupling window CustomEvents fallback
    this._bindWindowEvents();
    this._startInternalLoop();

    return this;
  }

  unmount() {
    this._stopInternalLoop();
    this._unbindWindowEvents();
    this._unbindEndKeys();
    if (this._el && this._el.parentNode) {
      this._el.parentNode.removeChild(this._el);
    }
    this._el = null;
    this._rootHost = null;
  }

  destroy() {
    this.clear();
    for (const off of this._unsubs) {
      try { off(); } catch { /* ignore */ }
    }
    this._unsubs = [];
    this._bus = null;
    this.unmount();
  }

  /* ========================================================================
     LAYOUT, MODE, INPUT & CONFIG
     ======================================================================== */

  setMode(mode) {
    const normalized = String(mode || 'combat').toLowerCase();
    this._mode = normalized;
    if (this._el) {
      this._el.dataset.mode = normalized;
    }
    if (normalized === 'menu') {
      this.hideOnboardingHint();
      this.setTakeoverRibbon(false);
    }
    return this;
  }

  setInsets({ top, right, bottom, left } = {}) {
    if (!this._el) return this;
    if (top !== undefined) this._el.style.setProperty('--ov-inset-top', typeof top === 'number' ? `${top}px` : top);
    if (right !== undefined) this._el.style.setProperty('--ov-inset-right', typeof right === 'number' ? `${right}px` : right);
    if (bottom !== undefined) this._el.style.setProperty('--ov-inset-bottom', typeof bottom === 'number' ? `${bottom}px` : bottom);
    if (left !== undefined) this._el.style.setProperty('--ov-inset-left', typeof left === 'number' ? `${left}px` : left);
    return this;
  }

  setInputMode(inputMode) {
    const next = inputMode === 'gamepad' ? 'gamepad' : 'kbm';
    if (this._inputMode === next) return this;
    this._inputMode = next;
    if (this._skipGlyphEl) {
      this._skipGlyphEl.textContent = next === 'gamepad' ? 'A' : 'SPC';
    }
    if (this._currentOnboardingKey) {
      this._renderOnboarding(this._currentOnboardingKey);
    }
    if (this._endVisible) {
      this._updateEndButtonHints();
    }
    return this;
  }

  setCaptionsEnabled(enabled) {
    this._captionsEnabled = Boolean(enabled);
    if (!this._captionsEnabled) {
      this.clearSubtitles();
    }
    return this;
  }

  setPhase(phase) {
    this._phase = phase === 2 ? 2 : 1;
    if (this._el) {
      this._el.classList.toggle('is-phase2', this._phase === 2);
    }
    return this;
  }

  setAvatarProvider(fn) {
    this._opts.getAvatarUrl = typeof fn === 'function' ? fn : null;
    return this;
  }

  setDelegateEndActions(delegate) {
    this._opts.delegateEndActionsToMenus = Boolean(delegate);
    return this;
  }

  /* ========================================================================
     LAYER A: LETTERBOX, SKIP PILL, VIGNETTE & IMPACT FLASHES
     ======================================================================== */

  setPracticeBadge(active, label = 'KEYNOTE REHEARSAL · INVINCIBLE CEO') {
    if (!this._practicePillEl) return this;
    const textEl = this._practicePillEl.querySelector('.ov-practice-text');
    if (textEl && label) textEl.textContent = label;
    this._practicePillEl.classList.toggle('is-visible', Boolean(active));
    this._practicePillEl.setAttribute('aria-hidden', active ? 'false' : 'true');
    return this;
  }

  setLetterbox(active, heightPx = 76) {
    this._letterboxActive = Boolean(active);
    if (this._el) {
      this._el.style.setProperty('--ov-letterbox-h', `${Math.max(0, Number(heightPx) || 76)}px`);
      const seqHasBars =
        typeof document !== 'undefined' &&
        Boolean(document.querySelector('#cinematic-grade .cin-bar'));
      this._el.classList.toggle('is-letterbox-sub-offset', this._letterboxActive);
      this._el.classList.toggle('is-letterbox', this._letterboxActive && !seqHasBars);
    }
    return this;
  }

  setSkipPrompt(opts = {}) {
    if (!this._skipPillEl) return this;
    const seqHasSkip =
      typeof document !== 'undefined' &&
      Boolean(document.querySelector('#cinematic-letterbox .cin-skip-pill, #cinematic-letterbox .cine-skip-pill'));
    const requestedVisible = typeof opts === 'boolean' ? opts : Boolean(opts.visible);
    const visible = requestedVisible && !seqHasSkip;
    const progress = typeof opts === 'object' ? Math.max(0, Math.min(1, Number(opts.progress) || 0)) : 0;
    if (opts && opts.inputMode) this.setInputMode(opts.inputMode);
    if (opts && typeof opts.onSkip === 'function') this._skipCallback = opts.onSkip;

    this._skipPillEl.classList.toggle('is-visible', visible);
    if (this._skipGlyphEl) {
      this._skipGlyphEl.textContent = this._inputMode === 'gamepad' ? 'A' : 'SPC';
    }
    if (this._skipLabelEl && opts && opts.label) {
      this._skipLabelEl.textContent = opts.label;
    }
    if (this._skipRingFillEl) {
      const offset = SKIP_RING_CIRCUMFERENCE * (1 - progress);
      this._skipRingFillEl.style.strokeDashoffset = offset.toFixed(2);
    }
    return this;
  }

  /** Alias matching sync message */
  showSkipPrompt(progress, visible = true, inputMode) {
    return this.setSkipPrompt({ visible, progress, inputMode });
  }

  flashDamage(intensity = 0.6) {
    if (!this._damageVignetteEl) return this;
    const clamped = Math.max(0.15, Math.min(0.95, Number(intensity) || 0.6));
    this._damageVignetteEl.style.opacity = String(clamped);
    clearTimeout(this._damageFadeTimer);
    this._damageFadeTimer = setTimeout(() => {
      if (this._damageVignetteEl && !this._damageVignetteEl.classList.contains('is-low-hp')) {
        this._damageVignetteEl.style.opacity = '0';
      }
    }, 240);
    return this;
  }

  setLowHpVignette(active) {
    if (!this._damageVignetteEl) return this;
    this._damageVignetteEl.classList.toggle('is-low-hp', Boolean(active));
    if (!active) this._damageVignetteEl.style.opacity = '0';
    return this;
  }

  flashImpact(color = '#4cff1a', intensity = 0.42, durationMs = 280) {
    if (!this._impactFlashEl) return this;
    // Light over the whole picture: it swells over about ten pictures and fades over many, and never twice in a second
    const now = performance.now();
    if (now - (this._impactFlashAt ?? -1e6) < 1000) return this;
    this._impactFlashAt = now;
    const el = this._impactFlashEl;
    el.style.background = `radial-gradient(ellipse at 50% 50%, ${color} 0%, transparent 78%)`;
    el.style.transition = 'opacity 170ms ease-in-out';
    el.style.opacity = String(Math.max(0.05, Math.min(0.9, intensity) * 0.4));
    clearTimeout(this._impactFlashTimer);
    this._impactFlashTimer = setTimeout(() => {
      el.style.transition = `opacity ${Math.max(480, durationMs * 1.6)}ms ease-out`;
      el.style.opacity = '0';
    }, 180);
    return this;
  }

  setFade(opacity = 0, color = '#000000', durationMs = 350) {
    if (!this._screenFadeEl) return this;
    this._screenFadeEl.style.background = color;
    this._screenFadeEl.style.transition = `opacity ${Math.max(0, durationMs)}ms ease`;
    this._screenFadeEl.style.opacity = String(Math.max(0, Math.min(1, Number(opacity) || 0)));
    return this;
  }

  /* ========================================================================
     LAYER B: MONUMENTAL AAA SOULSLIKE BANNERS
     ======================================================================== */

  showBanner(spec, posSubtitle, posVariant, posDurationSec) {
    if (!this._bannerEl) return this;
    let cfg;
    if (typeof spec === 'string') {
      if (posSubtitle !== undefined || posVariant !== undefined) {
        cfg = {
          ...(BANNER_PRESETS[posVariant] || {}),
          variant: posVariant || 'custom',
          title: spec,
          subtitle: posSubtitle || '',
          durationMs: posDurationSec !== undefined ? normalizeDurationMs(posDurationSec, 3200) : 3200,
        };
      } else {
        cfg = { ...(BANNER_PRESETS[spec] || { variant: 'custom', title: spec }) };
      }
    } else {
      const rawStyle = spec?.variant || spec?.style || (spec?.phase === 2 ? 'phase2' : undefined);
      const styleKey = rawStyle === 'phase' ? (this._phase === 2 ? 'phase2' : 'boss') : rawStyle;
      cfg = { ...(BANNER_PRESETS[styleKey] || {}), ...(spec || {}) };
      if (styleKey && (!cfg.variant || cfg.variant === 'phase')) cfg.variant = styleKey;
      if (cfg.durationMs === undefined) {
        const rawDur = cfg.durationSec ?? cfg.duration;
        if (rawDur !== undefined) {
          cfg.durationMs = normalizeDurationMs(rawDur, 3200);
        }
      }
    }

    const variant = cfg.variant || 'custom';
    const title = cfg.title || 'OVERCLOCKED';
    const subtitle = cfg.subtitle || '';
    const eyebrow = cfg.eyebrow || '';
    const meta = cfg.meta || '';
    const durationMs = cfg.persistent ? 0 : cfg.durationMs !== undefined ? cfg.durationMs : 3200;

    clearTimeout(this._bannerTimer);
    clearTimeout(this._bannerExitTimer);
    this._bannerOnComplete = typeof cfg.onComplete === 'function' ? cfg.onComplete : null;

    const el = this._bannerEl;
    el.classList.remove('is-visible', 'is-exiting');
    el.dataset.variant = variant;
    el.setAttribute('aria-hidden', 'false');

    if (cfg.accentColor) {
      el.style.setProperty('--bn-accent', cfg.accentColor);
      el.style.setProperty('--bn-accent-2', cfg.accentColor);
    } else {
      el.style.removeProperty('--bn-accent');
      el.style.removeProperty('--bn-accent-2');
    }

    const eyebrowEl = el.querySelector('.ov-banner-eyebrow');
    const titleEl = el.querySelector('.ov-banner-title');
    const ghostEl = el.querySelector('.ov-banner-ghost');
    const subEl = el.querySelector('.ov-banner-subtitle');
    const metaEl = el.querySelector('.ov-banner-meta');

    eyebrowEl.textContent = eyebrow;
    eyebrowEl.style.display = eyebrow ? '' : 'none';
    titleEl.textContent = title;
    ghostEl.textContent = title;
    subEl.textContent = subtitle;
    subEl.style.display = subtitle ? '' : 'none';
    metaEl.textContent = meta;
    metaEl.style.display = meta ? '' : 'none';

    // Restart keyframe animations cleanly
    void el.offsetWidth;
    el.classList.add('is-visible');

    if (durationMs > 0) {
      this._bannerTimer = setTimeout(() => this.hideBanner(), durationMs);
    }

    return this;
  }

  hideBanner() {
    if (!this._bannerEl) return this;
    clearTimeout(this._bannerTimer);
    clearTimeout(this._bannerExitTimer);
    if (!this._bannerEl.classList.contains('is-visible')) return this;

    this._bannerEl.classList.add('is-exiting');
    this._bannerExitTimer = setTimeout(() => {
      if (!this._bannerEl) return;
      this._bannerEl.classList.remove('is-visible', 'is-exiting');
      this._bannerEl.setAttribute('aria-hidden', 'true');
      const cb = this._bannerOnComplete;
      this._bannerOnComplete = null;
      if (cb) {
        try { cb(); } catch { /* ignore */ }
      }
    }, 560);
    return this;
  }

  clearBanner() {
    return this.hideBanner();
  }

  /** Compat alias called by src/cinematics/scene-phase2.js */
  showPhaseBanner(opts = {}) {
    const isP2 = opts.phase === 2 || opts.style === 'phase2' || opts.variant === 'phase2';
    const preset = isP2 ? BANNER_PRESETS.phase2 : BANNER_PRESETS.boss;
    const durationMs =
      opts.durationMs !== undefined
        ? opts.durationMs
        : opts.duration !== undefined
        ? normalizeDurationMs(opts.duration, preset.durationMs)
        : preset.durationMs;
    if (isP2) this.flashImpact('#4cff1a', 0.52, 420);
    return this.showBanner({
      ...preset,
      ...opts,
      variant: isP2 ? 'phase2' : opts.variant || 'boss',
      durationMs,
    });
  }

  /** Compat alias called by src/cinematics/scene-phase2.js */
  showBossBanner(title, subtitle, opts = {}) {
    return this.showPhaseBanner({ ...opts, title, subtitle });
  }

  // Convenience directed-scene banner helpers
  showOpeningTitle(opts = {}) {
    return this.showBanner({ ...BANNER_PRESETS.opening, ...opts });
  }

  showBossIntro(opts = {}) {
    return this.showBanner({ ...BANNER_PRESETS.boss, ...opts });
  }

  showPhase2Banner(opts = {}) {
    this.flashImpact('#4cff1a', 0.55, 420);
    return this.showBanner({ ...BANNER_PRESETS.phase2, ...opts });
  }

  showFinisherBanner(opts = {}) {
    const titles = ['POSITION ELIMINATED', 'OFFBOARDED', 'SEVERANCE DELIVERED', 'ACCESS REVOKED'];
    const remaining = typeof opts.remaining === 'number' ? opts.remaining : null;
    const chosenTitle = opts.title || titles[(opts.waveIndex || 0) % titles.length];
    const meta =
      opts.meta ||
      (remaining !== null
        ? remaining === 0
          ? '0 PARTICIPANTS REMAINING'
          : `${remaining} PARTICIPANT${remaining === 1 ? '' : 'S'} REMAINING ON CALL`
        : '');
    this.flashImpact('#e6b84c', 0.34, 300);
    return this.showBanner({
      ...BANNER_PRESETS.eliminated,
      title: chosenTitle,
      subtitle: opts.subtitle || (opts.employeeName ? `${opts.employeeName.toUpperCase()} LEFT THE MEETING` : 'SEVERANCE PACKAGE TRANSMITTED'),
      meta,
      ...opts,
    });
  }

  showSecretBanner(opts = {}) {
    this.flashImpact('#ff2a4b', 0.45, 360);
    return this.showBanner({ ...BANNER_PRESETS.secret, ...opts });
  }

  showVictoryBanner(opts = {}) {
    this.flashImpact('#e6b84c', 0.48, 480);
    return this.showBanner({ ...BANNER_PRESETS.victory, ...opts });
  }

  showDefeatBanner(opts = {}) {
    this.flashImpact('#ff2a4b', 0.5, 440);
    return this.showBanner({ ...BANNER_PRESETS.defeat, ...opts });
  }

  /* ========================================================================
     LAYER B2: CHALLENGER ENTRANCE PLATE & TAKEOVER RIBBON
     ======================================================================== */

  showChallengerPlate(emp = {}, durationSecOpt = undefined) {
    if (!this._challengerEl) return this;
    clearTimeout(this._challengerTimer);

    const meta = resolveSpeakerMeta(emp.id || emp.employeeId || emp.name, emp);
    const isSecret = Boolean(emp.isSecret ?? meta.isSecret);
    const isActingCeo = Boolean(emp.isActingCeo);
    const index = emp.index ?? (emp.waveIndex !== undefined ? emp.waveIndex + 1 : meta.index ?? 1);
    const badgeNum =
      emp.badgeCode ||
      meta.badgeCode ||
      (isSecret ? `SEC-${String(index).padStart(2, '0')}` : `#${String(index).padStart(3, '0')}`);
    const tenure = emp.tenure || meta.tenure || '';
    const weapon = emp.weapon || meta.weapon || '';
    const statusText = isActingCeo
      ? 'ACTING CEO · NEMESIS'
      : isSecret
      ? 'SECURITY OVERRIDE'
      : emp.watchedCount > 0
      ? `WATCHED ${emp.watchedCount} FIGHT${emp.watchedCount === 1 ? '' : 'S'}`
      : 'JOINED PENTHOUSE';

    const el = this._challengerEl;
    el.style.setProperty('--ch-accent', isActingCeo ? '#e6b84c' : meta.color);
    el.classList.toggle('is-secret', isSecret);
    el.classList.toggle('is-acting-ceo', isActingCeo);
    el.setAttribute('aria-hidden', 'false');

    const avatarEl = el.querySelector('.ov-ch-avatar');
    const avatarUrl =
      emp.avatarUrl ||
      (typeof this._opts.getAvatarUrl === 'function' ? this._opts.getAvatarUrl(meta.id, 64) : null);
    if (avatarUrl) {
      avatarEl.innerHTML = `<img src="${escapeHtml(avatarUrl)}" alt="${escapeHtml(meta.name)}" />`;
    } else {
      avatarEl.textContent = meta.initials;
    }

    el.querySelector('.ov-ch-num').textContent = badgeNum;
    el.querySelector('.ov-ch-status').textContent = statusText;
    el.querySelector('.ov-ch-tenure').textContent = tenure ? `TENURE: ${tenure}` : '';
    el.querySelector('.ov-ch-name').textContent = meta.name;
    el.querySelector('.ov-ch-role').textContent = emp.department
      ? `${meta.role} · ${emp.department}`
      : meta.role;

    const weaponEl = el.querySelector('.ov-ch-weapon');
    if (weapon) {
      weaponEl.innerHTML = `<span>WEAPON</span> <strong>${escapeHtml(weapon)}</strong>`;
      weaponEl.style.display = '';
    } else {
      weaponEl.style.display = 'none';
    }

    el.classList.add('is-visible');

    const durationMs =
      emp.durationMs !== undefined
        ? emp.durationMs
        : durationSecOpt !== undefined
        ? normalizeDurationMs(durationSecOpt, 3600)
        : 3600;
    if (durationMs > 0) {
      this._challengerTimer = setTimeout(() => this.hideChallengerPlate(), durationMs);
    }
    return this;
  }

  /** Alias for @85 / earlier sync */
  showChallengerCard(emp) {
    return this.showChallengerPlate(emp);
  }

  hideChallengerPlate() {
    clearTimeout(this._challengerTimer);
    if (this._challengerEl) {
      this._challengerEl.classList.remove('is-visible');
      this._challengerEl.setAttribute('aria-hidden', 'true');
    }
    return this;
  }

  hideChallengerCard() {
    return this.hideChallengerPlate();
  }

  setTakeoverRibbon(visible, emp = null) {
    if (!this._takeoverRibbonEl) return this;
    if (visible && emp) {
      const meta = resolveSpeakerMeta(emp.id || emp.employeeId || emp.name, emp);
      const nameEl = this._takeoverRibbonEl.querySelector('.ov-takeover-name');
      const labelEl = this._takeoverRibbonEl.querySelector('.ov-takeover-label');
      if (labelEl) labelEl.textContent = emp.label || 'LIVE TAKEOVER · NEW INTERIM CEO';
      if (nameEl) nameEl.textContent = `${meta.name}${meta.role ? ` — Formerly ${meta.role}` : ''}`;
    }
    this._takeoverRibbonEl.classList.toggle('is-visible', Boolean(visible));
    this._takeoverRibbonEl.setAttribute('aria-hidden', visible ? 'false' : 'true');
    return this;
  }

  /* ========================================================================
     LAYER C: WORD-TIMED SUBTITLES & WORKLINK LIVE CAPTIONS (.json SYNCED!)
     ======================================================================== */

  /**
   * Display a word-timed subtitle/caption.
   * Supports tuple JSON [["word", s, e]], object JSON [{word, start, end}],
   * live audio getTime()/audioEl sync, jsonUrl local fetch, or cadence fallback.
   */
  showSubtitle(spec = {}, posText, posDurationSec, posOpts) {
    if (!this._captionsEnabled || !this._subtitleDockEl) return null;
    if (typeof spec === 'string') {
      if (posText !== undefined) {
        spec = {
          ...(posOpts || {}),
          speakerId: spec,
          speakerName: spec,
          text: posText,
          duration: posDurationSec,
        };
      } else {
        const dlg = lookupDialogueLine(spec);
        spec = dlg
          ? {
              id: dlg.id,
              speakerId: dlg.speaker,
              speakerName: dlg.speakerName,
              text: dlg.text,
              jsonUrl: dlg.timingUrl,
              priority: dlg.priority,
            }
          : { text: spec };
      }
    }

    const lookupId = spec.lineId || spec.id;
    if (lookupId && (!spec.text || !spec.jsonUrl)) {
      const dlg = lookupDialogueLine(lookupId);
      if (dlg) {
        spec = {
          speakerId: dlg.speaker,
          speakerName: dlg.speakerName,
          text: dlg.text,
          jsonUrl: dlg.timingUrl,
          priority: dlg.priority,
          ...spec,
        };
      }
    }

    const id = spec.id || spec.lineId || `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const text = String(spec.text || '').trim();

    // Deduplicate identical burst calls (e.g. direct call + EventBus emit within 80ms)
    const now = performance.now();
    const dedupKey = `${spec.id || spec.lineId || ''}|${spec.speakerId || ''}|${text}`;
    if (dedupKey === this._lastSubDedup.key && now - this._lastSubDedup.time < 90) {
      return id;
    }
    this._lastSubDedup = { key: dedupKey, time: now };

    if (!text && !spec.words && !spec.jsonUrl) return null;

    const speaker = resolveSpeakerMeta(spec.speakerId || (this._phase === 2 && !spec.speakerId ? 'jett_p2' : 'jett'), spec);
    if (!speaker.avatarUrl && typeof this._opts.getAvatarUrl === 'function' && speaker.id.startsWith('emp-')) {
      speaker.avatarUrl = this._opts.getAvatarUrl(speaker.id, 48);
    }

    const parsed = parseWordTimings(
      spec.words || spec.wordTimings || spec.timings || null,
      text,
      spec.duration || spec.durationSec || spec.seconds || 0
    );
    const styleMode = spec.mode === 'cinematic' || (spec.mode !== 'live' && this._letterboxActive) ? 'cinematic' : 'live';
    const priority = Number(spec.priority) || 0;
    const holdAfterSec = spec.holdAfterSec !== undefined ? Number(spec.holdAfterSec) : 0.85;

    // If same ID already active, replace cleanly; if high priority, demote/remove existing
    const existingIdx = this._subtitles.findIndex((s) => s.id === id);
    if (existingIdx >= 0) {
      this._removeSubtitleEntry(this._subtitles[existingIdx], true);
    }

    // Only one person talks at a time, so only one line stands on the screen: the new one replaces the last one
    while (this._subtitles.length >= 1) {
      this._removeSubtitleEntry(this._subtitles[0], true);
    }
    for (const prev of this._subtitles) {
      if (priority > prev.priority) {
        this._removeSubtitleEntry(prev, true);
      } else {
        prev.el.classList.add('is-secondary');
      }
    }

    // Build DOM card
    const card = document.createElement('div');
    card.className = 'ov-sub-card';
    card.dataset.subId = id;
    card.dataset.style = styleMode;
    card.style.setProperty('--sub-accent', speaker.color);
    card.style.setProperty('--sub-glow', speaker.glow);

    const avatarHtml = speaker.avatarUrl
      ? `<img src="${escapeHtml(speaker.avatarUrl)}" alt="${escapeHtml(speaker.name)}" />`
      : escapeHtml(speaker.initials);

    card.innerHTML = `
      <div class="ov-sub-avatar">${avatarHtml}</div>
      <div class="ov-sub-body">
        <div class="ov-sub-header">
          <span class="ov-sub-speaker">${escapeHtml(speaker.name)}</span>
          ${speaker.role ? `<span class="ov-sub-role">${escapeHtml(speaker.role)}</span>` : ''}
          <span class="ov-sub-eq" aria-hidden="true"><i></i><i></i><i></i></span>
        </div>
        <div class="ov-sub-text"></div>
      </div>
      <div class="ov-sub-progress" aria-hidden="true"><div class="ov-sub-progress-fill"></div></div>
    `;

    const textEl = card.querySelector('.ov-sub-text');
    const progressFillEl = card.querySelector('.ov-sub-progress-fill');
    const entry = {
      id,
      speaker,
      priority,
      el: card,
      textEl,
      progressFillEl,
      wordEls: [],
      words: parsed.words,
      duration: parsed.duration,
      holdAfterSec,
      startedAtMs: performance.now(),
      elapsedSec: 0,
      manualTimeSec: null,
      manualWordIdx: -1,
      lastRenderedIdx: -2,
      getTime: typeof spec.getTime === 'function' ? spec.getTime : null,
      audioEl: spec.audioEl || null,
      finished: false,
      exiting: false,
    };

    this._populateWordSpans(entry, parsed.words);

    this._subtitleDockEl.appendChild(card);
    this._subtitles.push(entry);

    // Reveal on next micro-frame
    requestAnimationFrame(() => {
      if (card.isConnected) card.classList.add('is-visible');
    });

    // Optional async fetch of local .json word timings (cached, zero throw on 404)
    if (spec.jsonUrl && !parsed.timed) {
      this._loadTimingJson(spec.jsonUrl).then((jsonData) => {
        if (!jsonData || entry.exiting || !entry.el.isConnected) return;
        const nextParsed = parseWordTimings(jsonData, text || jsonData.text, spec.duration || jsonData.seconds || 0);
        if (nextParsed.words.length > 0) {
          entry.words = nextParsed.words;
          entry.duration = nextParsed.duration;
          entry.lastRenderedIdx = -2;
          this._populateWordSpans(entry, nextParsed.words);
          this._syncSubtitleEntry(entry);
        }
      });
    }

    return id;
  }

  _populateWordSpans(entry, words) {
    const frag = document.createDocumentFragment();
    const spans = [];
    for (let i = 0; i < words.length; i++) {
      if (i > 0) frag.appendChild(document.createTextNode(' '));
      const span = document.createElement('span');
      span.className = words[i].isSfx ? 'ov-w ov-w-sfx is-upcoming' : 'ov-w is-upcoming';
      span.textContent = words[i].word;
      frag.appendChild(span);
      spans.push(span);
    }
    entry.textEl.textContent = '';
    entry.textEl.appendChild(frag);
    entry.wordEls = spans;
  }

  async _loadTimingJson(url) {
    if (!url || typeof fetch !== 'function') return null;
    if (this._jsonCache.has(url)) return this._jsonCache.get(url);
    try {
      const res = await fetch(url);
      if (!res.ok) return null;
      const data = await res.json();
      this._jsonCache.set(url, data);
      return data;
    } catch {
      return null;
    }
  }

  /** Push audio playback position in seconds for an active subtitle */
  updateSubtitleTime(id, currentSeconds) {
    const entry = id
      ? this._subtitles.find((s) => s.id === id)
      : this._subtitles[this._subtitles.length - 1];
    if (!entry) return;
    entry.manualTimeSec = Math.max(0, Number(currentSeconds) || 0);
    this._syncSubtitleEntry(entry);
  }

  /** Direct word-index callback (for @90 boss-voice.js onWord hooks) */
  highlightSubtitleWord(id, wordIndex) {
    const entry = id
      ? this._subtitles.find((s) => s.id === id)
      : this._subtitles[this._subtitles.length - 1];
    if (!entry) return;
    entry.manualWordIdx = Number(wordIndex);
    this._applyWordHighlight(entry, entry.manualWordIdx);
  }

  hideSubtitle(id = null) {
    if (!id) {
      this.clearSubtitles();
      return this;
    }
    const entry = this._subtitles.find((s) => s.id === id);
    if (entry) this._removeSubtitleEntry(entry, false);
    return this;
  }

  clearSubtitle() {
    return this.clearSubtitles();
  }

  clearSubtitles() {
    for (const entry of [...this._subtitles]) {
      this._removeSubtitleEntry(entry, true);
    }
    return this;
  }

  _removeSubtitleEntry(entry, immediate = false) {
    if (!entry || entry.exiting) return;
    entry.exiting = true;
    const idx = this._subtitles.indexOf(entry);
    if (idx >= 0) this._subtitles.splice(idx, 1);

    if (immediate) {
      if (entry.el.parentNode) entry.el.parentNode.removeChild(entry.el);
      return;
    }
    entry.el.classList.add('is-exiting');
    entry.el.classList.remove('is-visible');
    setTimeout(() => {
      if (entry.el.parentNode) entry.el.parentNode.removeChild(entry.el);
    }, 240);
  }

  _syncSubtitleEntry(entry) {
    if (entry.exiting) return;

    let t = (performance.now() - entry.startedAtMs) / 1000;
    if (entry.getTime) {
      try {
        const externalT = entry.getTime();
        if (Number.isFinite(externalT) && externalT >= 0) t = externalT;
      } catch { /* fallback to wall clock */ }
    } else if (entry.audioEl && Number.isFinite(entry.audioEl.currentTime)) {
      t = entry.audioEl.currentTime;
    } else if (entry.manualTimeSec !== null) {
      t = entry.manualTimeSec;
    }
    entry.elapsedSec = t;

    const words = entry.words;
    if (words.length > 0 && entry.manualWordIdx < 0) {
      let activeIdx = -1;
      for (let i = 0; i < words.length; i++) {
        if (t >= words[i].start) {
          activeIdx = i;
        } else {
          break;
        }
      }
      // Once past the end of the last word, mark all as spoken cleanly
      if (t > words[words.length - 1].end + 0.08) {
        activeIdx = words.length;
      }
      this._applyWordHighlight(entry, activeIdx);
    }

    if (entry.progressFillEl && entry.duration > 0) {
      const pct = Math.max(0, Math.min(100, (t / entry.duration) * 100));
      entry.progressFillEl.style.width = `${pct.toFixed(1)}%`;
    }

    if (t >= entry.duration) {
      if (!entry.finished) {
        entry.finished = true;
        entry.el.classList.add('is-finished');
      }
      if (t >= entry.duration + entry.holdAfterSec) {
        this._removeSubtitleEntry(entry, false);
      }
    }
  }

  _applyWordHighlight(entry, activeIdx) {
    if (entry.lastRenderedIdx === activeIdx) return;
    entry.lastRenderedIdx = activeIdx;

    const els = entry.wordEls;
    const words = entry.words;
    for (let i = 0; i < els.length; i++) {
      const el = els[i];
      const base = words[i]?.isSfx ? 'ov-w ov-w-sfx ' : 'ov-w ';
      if (i < activeIdx) {
        el.className = base + 'is-spoken';
      } else if (i === activeIdx) {
        el.className = base + 'is-active';
      } else {
        el.className = base + 'is-upcoming';
      }
    }
  }

  /* ========================================================================
     LAYER D: WORKLINK 1:1 SYSTEM TOASTS, CALL-LEARNING & ACHIEVEMENTS
     ======================================================================== */

  showToast(spec = {}) {
    if (typeof spec === 'string') spec = { title: spec };
    const type = spec.type || 'worklink';
    const title = spec.title || 'WorkLink Notification';
    const message = spec.message || spec.desc || '';
    const kicker = spec.kicker || (type === 'achievement' ? 'ACHIEVEMENT UNLOCKED' : '');
    const durationMs = spec.durationMs !== undefined ? spec.durationMs : type === 'achievement' ? 4600 : 3800;

    // Position: top-center during cinematics, top-right inside fight stage during combat
    // so ZERO overlap with @24 top-center Employee Bar!
    const pos =
      spec.position ||
      (type === 'transcription' || this._mode === 'cinematic' ? 'top-center' : 'top-right');
    const host = pos === 'top-center' ? this._toastCenterEl : this._toastRightEl;
    if (!host) return null;

    // Cap visible toasts per stack at 3
    while (host.children.length >= 3) {
      host.removeChild(host.firstElementChild);
    }

    const id = `toast-${++this._toastCounter}`;
    const toast = document.createElement('div');
    toast.className = 'ov-toast';
    toast.dataset.type = type;
    toast.dataset.toastId = id;

    const iconSvg = TOAST_ICONS[spec.icon || type] || TOAST_ICONS.worklink;

    toast.innerHTML = `
      <div class="ov-toast-icon" aria-hidden="true">${iconSvg}</div>
      <div class="ov-toast-content">
        ${kicker ? `<div class="ov-toast-kicker">${escapeHtml(kicker)}</div>` : ''}
        <div class="ov-toast-title">${escapeHtml(title)}</div>
        ${message ? `<div class="ov-toast-msg">${escapeHtml(message)}</div>` : ''}
      </div>
    `;

    host.appendChild(toast);
    this._activeToasts.add(toast);

    requestAnimationFrame(() => {
      if (toast.isConnected) toast.classList.add('is-visible');
    });

    if (durationMs > 0) {
      setTimeout(() => {
        if (!toast.isConnected) return;
        toast.classList.add('is-exiting');
        toast.classList.remove('is-visible');
        setTimeout(() => {
          this._activeToasts.delete(toast);
          if (toast.parentNode) toast.parentNode.removeChild(toast);
        }, 260);
      }, durationMs);
    }
    return id;
  }

  showAchievement({ id, title, description, desc } = {}) {
    return this.showToast({
      type: 'achievement',
      kicker: 'ACHIEVEMENT UNLOCKED',
      title: title || id || 'Executive Milestone',
      message: description || desc || '',
      durationMs: 4800,
    });
  }

  /* ========================================================================
     LAYER E: TACTICAL SOULSLIKE MICRO-CALLOUTS & 10-SECOND ONBOARDING
     ======================================================================== */

  showCallout(type = 'roll_catch', customLabel = '', detail = '') {
    if (!this._calloutSlotEl) return this;
    const preset = CALLOUT_STYLES[type] || {
      label: customLabel || String(type).toUpperCase(),
      accent: '#4cff1a',
      glow: 'rgba(76, 255, 26, 0.35)',
    };

    // Keep slot crisp: max 2 stacked callouts
    while (this._calloutSlotEl.children.length >= 2) {
      this._calloutSlotEl.removeChild(this._calloutSlotEl.firstElementChild);
    }

    const pill = document.createElement('div');
    pill.className = 'ov-callout-pill';
    pill.style.setProperty('--co-accent', preset.accent);
    pill.style.setProperty('--co-glow', preset.glow);
    pill.innerHTML = `
      <span>${escapeHtml(customLabel || preset.label)}</span>
      ${detail ? `<span class="ov-callout-detail">${escapeHtml(detail)}</span>` : ''}
    `;

    this._calloutSlotEl.appendChild(pill);
    setTimeout(() => {
      if (pill.parentNode) pill.parentNode.removeChild(pill);
    }, 1280);
    return this;
  }

  /**
   * Diegetic "Why did that hit or miss?" coaching whisper (cooldown-gated, non-intrusive).
   */
  showCombatReason({ tag = 'TIP', detail = '', accent = '#e6b84c', durationMs = 2600, cooldownMs = 0 } = {}) {
    if (!this._reasonWhisperEl || this._mode !== 'combat') return this;
    const now = performance.now();
    if (cooldownMs > 0 && now - this._lastCoachMs < cooldownMs) return this;
    if (cooldownMs > 0) this._lastCoachMs = now;

    clearTimeout(this._reasonTimer);
    this._reasonWhisperEl.style.setProperty('--rw-accent', accent);
    this._reasonWhisperEl.innerHTML = `<span class="ov-rw-tag">${escapeHtml(tag)}</span><span>${escapeHtml(detail)}</span>`;
    this._reasonWhisperEl.classList.add('is-visible');
    this._reasonWhisperEl.setAttribute('aria-hidden', 'false');

    if (durationMs > 0) {
      this._reasonTimer = setTimeout(() => {
        if (!this._reasonWhisperEl) return;
        this._reasonWhisperEl.classList.remove('is-visible');
        this._reasonWhisperEl.setAttribute('aria-hidden', 'true');
      }, durationMs);
    }
    return this;
  }

  /**
   * Live $VRDT Market-Cap Delta or Phase 2 4x Phantom-Frame satirical metric pulse.
   */
  showMarketPulse({ ticker = '$VRDT +4.2% ▲', reason = 'HEADCOUNT EFFICIENCY', kind = 'up' } = {}) {
    if (!this._tickerSlotEl) return this;
    while (this._tickerSlotEl.children.length >= 2) {
      this._tickerSlotEl.removeChild(this._tickerSlotEl.firstElementChild);
    }
    const chip = document.createElement('div');
    chip.className = `ov-ticker-chip${kind === 'down' ? ' is-down' : kind === 'phantom' ? ' is-phantom' : ''}`;
    chip.innerHTML = `<span>${escapeHtml(ticker)}</span><span class="ov-ticker-reason">${escapeHtml(reason)}</span>`;
    this._tickerSlotEl.appendChild(chip);
    setTimeout(() => {
      if (chip.parentNode) chip.parentNode.removeChild(chip);
    }, 2650);
    return this;
  }

  _createFreshRunStats() {
    return {
      runNumber: 1,
      defeated: 0,
      rollCatches: 0,
      guardBreaks: 0,
      grabsLanded: 0,
      healsInterrupted: 0,
      baitsBroken: 0,
      propsWrecked: 0,
      ovenBlasts: 0,
      phase2Count: 0,
      phase2ForcedBy: null,
      attackCounts: Object.create(null),
      timesParried: 0,
      bossHitsTaken: 0,
      victory: false,
      defeatedBy: null,
    };
  }

  /**
   * Generates and displays the satirical Verdant Silicon "T5T — Top 5 Takeaways"
   * executive recap modal reflecting the player's actual run choices & habits!
   */
  showT5TModal(overrideStats = {}) {
    if (!this._t5tBackdropEl) return this;
    const s = { ...this._runStats, ...overrideStats };
    const topEntry = Object.entries(s.attackCounts || {}).sort((a, b) => b[1] - a[1])[0];
    const favAttack = topEntry ? topEntry[0].replace(/[_-]/g, ' ').toUpperCase() : 'EXECUTIVE SWIVEL';
    const score =
      s.defeated * 18 +
      s.rollCatches * 12 +
      s.baitsBroken * 20 +
      s.healsInterrupted * 15 +
      s.guardBreaks * 10 +
      (s.victory ? 60 : 0);
    const grade = score >= 220 ? 'S+' : score >= 150 ? 'A' : score >= 90 ? 'B' : score >= 45 ? 'C' : 'PIP';

    const bullets = [
      s.victory
        ? `Streamlined ${s.defeated || 10} direct reports with zero 1-on-1s. Everyone else has left the meeting.`
        : `Completed ${s.defeated} offboardings before executive succession${s.defeatedBy ? ` by ${resolveSpeakerMeta(s.defeatedBy).name}` : ''}.`,
      s.rollCatches > 0
        ? `Caught ${s.rollCatches} roll${s.rollCatches === 1 ? '' : 's'} — operating cleanly at the speed of light.`
        : `No roll caught. Memo to self: hold the button, let go when their roll ends.`,
      s.baitsBroken > 0
        ? `Conditioned and broke ${s.baitsBroken} WorkLink call read${s.baitsBroken === 1 ? '' : 's'} — turned their own transcript against them.`
        : `Signature keynote move: ${favAttack}${topEntry ? ` (${topEntry[1]}×)` : ''}. Remind attendees the more they buy, the more they save.`,
      s.ovenBlasts > 0 || s.propsWrecked >= 3
        ? `Penthouse fixtures destroyed: ${Math.max(s.propsWrecked, s.ovenBlasts)}. Legal confirmed the kitchen island was a PrismVerse digital twin.`
        : s.healsInterrupted > 0
        ? `Denied ${s.healsInterrupted} unauthorized espresso break${s.healsInterrupted === 1 ? '' : 's'} during mandatory All-Hands.`
        : `Penthouse marble mostly intact — Facilities (Hank) remains cautiously muted.`,
      s.phase2Count > 0
        ? `Ascended into 135 kW Overclocked Singularity (${s.phase2Count}×)${s.phase2ForcedBy ? ` triggered by ${resolveSpeakerMeta(s.phase2ForcedBy).name}` : ''}. 4× Phantom-Frame Gen exceeded guidance.`
        : `Maintained Phase 1 executive posture throughout. Thermal budget under 1000W TDP.`,
    ];

    this._t5tBackdropEl.innerHTML = `
      <div class="ov-t5t-card" role="dialog" aria-label="T5T Top 5 Takeaways">
        <div class="ov-t5t-head">
          <div>
            <div class="ov-t5t-kicker">VERDANT SILICON // FLAT-ORG DISPATCH</div>
            <div class="ov-t5t-title">T5T — Top 5 Takeaways (Run ${s.runNumber || 1})</div>
          </div>
          <div class="ov-t5t-grade">
            <span class="ov-t5t-grade-lbl">$VRDT GRADE</span>
            <span class="ov-t5t-grade-val">${escapeHtml(grade)}</span>
          </div>
        </div>
        <div class="ov-t5t-body">
          <div class="ov-t5t-meta">TO: 60 DIRECT REPORTS (0 REMAINING) · FROM: JETT MERCER · PRIORITY: SPEED OF LIGHT</div>
          <ol class="ov-t5t-list">
            ${bullets
              .map((b, i) => `<li><span class="ov-t5t-num">0${i + 1}</span><span>${escapeHtml(b)}</span></li>`)
              .join('')}
          </ol>
        </div>
        <div class="ov-t5t-foot">
          <span>*Performance metrics include 4× AI-Interpolated Phantom Value</span>
          <button type="button" class="ov-btn ov-btn-primary" data-t5t-close>Acknowledge</button>
        </div>
      </div>
    `;

    this._t5tBackdropEl.querySelector('[data-t5t-close]')?.addEventListener('click', () => this.hideT5TModal());
    this._t5tBackdropEl.onclick = (e) => {
      if (e.target === this._t5tBackdropEl) this.hideT5TModal();
    };
    this._t5tVisible = true;
    this._t5tBackdropEl.classList.add('is-visible');
    this._t5tBackdropEl.setAttribute('aria-hidden', 'false');
    return this;
  }

  hideT5TModal() {
    this._t5tVisible = false;
    if (this._t5tBackdropEl) {
      this._t5tBackdropEl.classList.remove('is-visible');
      this._t5tBackdropEl.setAttribute('aria-hidden', 'true');
    }
    return this;
  }

  getRunStats() {
    return { ...this._runStats, attackCounts: { ...this._runStats.attackCounts } };
  }

  showOnboardingHint(stepKey = 'move_and_attack', { durationMs = 7500 } = {}) {
    if (!this._onboardingEl) return this;
    clearTimeout(this._onboardingTimer);
    this._currentOnboardingKey = stepKey;
    this._renderOnboarding(stepKey);
    this._onboardingEl.classList.add('is-visible');
    if (durationMs > 0) {
      this._onboardingTimer = setTimeout(() => this.hideOnboardingHint(), durationMs);
    }
    return this;
  }

  _renderOnboarding(stepKey) {
    if (!this._onboardingEl) return;
    const step = ONBOARDING_STEPS[stepKey];
    if (!step) {
      this._onboardingEl.textContent = String(stepKey);
      return;
    }
    const items = step[this._inputMode] || step.kbm;
    this._onboardingEl.innerHTML = items
      .map(
        (it, i) =>
          `${i > 0 ? '<span class="ov-onb-sep"></span>' : ''}<span class="ov-kbd">${escapeHtml(it.kbd)}</span><span>${escapeHtml(it.text)}</span>`
      )
      .join('');
  }

  hideOnboardingHint() {
    clearTimeout(this._onboardingTimer);
    this._currentOnboardingKey = null;
    if (this._onboardingEl) {
      this._onboardingEl.classList.remove('is-visible');
    }
    return this;
  }

  /* ========================================================================
     LAYER F: VICTORY ("HEADCOUNT OPTIMIZED") & DEFEAT ("TRANSITIONED") OVERLAYS
     ======================================================================== */

  /**
   * Unified result display matching notes/ui-meeting-spec.md (`showResult('victory'|'defeat', data)`).
   */
  showResult(kind, data = {}, callbacks = {}) {
    if (kind === 'victory') return this.showVictoryOverlay(data, callbacks);
    return this.showDefeatOverlay(data, callbacks);
  }

  _menusOwnsEndActions(callbacks = null) {
    if (this._opts.delegateEndActionsToMenus) return true;
    // If caller explicitly passed interactive callbacks (e.g. worklink-ui-hub.js), render our card
    // unless #menus-root currently has a visibly open Victory/Defeat menu screen!
    if (typeof document === 'undefined') return false;
    const menusRoot = document.getElementById('menus-root') || document.getElementById('menu-layer');
    if (!menusRoot) return false;
    const activeEndMenu = menusRoot.querySelector(
      '[data-screen="victory"].is-visible, [data-screen="defeat"].is-visible, .mn-postmatch.is-visible, .menu-postmatch.is-visible'
    );
    if (activeEndMenu) return true;
    if (callbacks && (callbacks.onRematch || callbacks.onPlayAgain || callbacks.onMenu)) {
      return false;
    }
    return false;
  }

  showVictoryOverlay(data = {}, callbacks = {}) {
    this.setMode('victory');
    const bannerOpts = {
      title: data.bannerTitle || getDialogueBanners()?.victory?.title || 'HEADCOUNT OPTIMIZED',
      subtitle: data.bannerSubtitle || getDialogueBanners()?.victory?.subtitle || "YOU'RE THE ONLY ONE HERE.",
      meta: data.runNumber ? `RUN ${data.runNumber} COMPLETE · $VRDT AFTER-HOURS +42.8%` : '$VRDT AFTER-HOURS +42.8%',
      durationMs: data.bannerOnly ? 4600 : 4200,
    };
    this.showVictoryBanner(bannerOpts);

    if (data.bannerOnly || (this._menusOwnsEndActions(callbacks) && !data.forceCard)) {
      return this;
    }

    const runNum = Number(data.runNumber) || 1;
    const defeated = data.defeatedCount ?? data.wavesCleared ?? 10;
    const total = data.totalCount ?? 10;
    const timeStr = formatDuration(data.durationSec ?? data.elapsedSec ?? data.timeSec ?? 0);
    const p2Count = data.phase2Count ?? this._runStats.phase2Count ?? 1;
    const rollCatches = data.rollCatches ?? this._runStats.rollCatches ?? 0;

    const actions = [
      {
        id: 'play-again',
        testid: 'victory-next-run',
        label: `Start Run ${runNum + 1} (All-Hands)`,
        primary: true,
        kbd: 'SPACE',
        pad: 'A',
        onClick: callbacks.onPlayAgain || callbacks.onRematch || (() => this._emitAction('run:restart')),
      },
      {
        id: 'practice',
        testid: 'victory-practice',
        label: 'Practice Mode',
        onClick: callbacks.onPractice || (() => this._emitAction('mode:practice')),
      },
      {
        id: 't5t',
        testid: 'victory-t5t',
        label: 'Top 5 Takeaways',
        kbd: 'T',
        keepOpen: true,
        onClick: () => this.showT5TModal({ ...data, victory: true, defeated: defeated }),
      },
      {
        id: 'menu',
        testid: 'victory-menu',
        label: 'Main Menu',
        kbd: 'ESC',
        pad: 'B',
        onClick: callbacks.onMenu || (() => this._emitAction('menu:open')),
      },
    ];

    const tease =
      data.nextRunTease ||
      (runNum < 3
        ? 'Board Memo: Rumors of an unscheduled Compliance Audit are circulating for future runs.'
        : runNum < 6
        ? 'Facilities Alert: Building Operations is reviewing your penthouse repair invoices.'
        : runNum < 10
        ? 'QA Legend: Someone in Building 4 has been speedrunning your keynote tapes.'
        : 'All-Hands Mastery: Every corner of The Prism Campus remembers your swivel.');

    this._renderEndCard({
      kind: 'victory',
      kicker: `WORKLINK SOLO SESSION · RUN ${runNum} CLEARED`,
      headline: "You're the only one here.",
      ticker: '$VRDT +42.8% ▲',
      debrief: `<strong>Executive Summary:</strong> ${escapeHtml(tease)}`,
      stats: [
        { label: 'Offboarded', val: `${defeated} / ${total}` },
        { label: 'Call Time', val: timeStr },
        { label: 'Overclocks', val: String(p2Count) },
        { label: 'Rolls Caught', val: String(rollCatches) },
      ],
      actions,
    });
    return this;
  }

  showDefeatOverlay(data = {}, callbacks = {}) {
    this.setMode('defeat');
    const winner = resolveSpeakerMeta(data.defeatedBy || data.killerId || data.employeeId || 'emp-01-devon', data);

    this.showDefeatBanner({
      title: data.bannerTitle || 'TRANSITIONED',
      subtitle: data.bannerSubtitle || `REPLACED AS CEO BY ${winner.name.toUpperCase()}`,
      meta: data.waveIndex ? `FELL ON EMPLOYEE #${data.waveIndex} · ${winner.role.toUpperCase()}` : winner.role.toUpperCase(),
      durationMs: data.bannerOnly ? 4000 : 3400,
    });

    if (data.showTakeoverRibbon !== false) {
      this.setTakeoverRibbon(true, winner);
    }

    if (data.bannerOnly || (this._menusOwnsEndActions(callbacks) && !data.forceCard)) {
      return this;
    }

    const quote = data.takeoverQuote || data.takeoverLine || '';
    const debriefText =
      data.callDebrief ||
      data.learningSummary ||
      `${winner.name} studied your attack rhythm on the WorkLink call and capitalized on your recovery frames. Mix delayed swings, grabs, and feints to break their read.`;

    const actions = [
      {
        id: 'rematch',
        testid: 'rematch-instant',
        label: 'Instant Rematch',
        primary: true,
        kbd: 'R / SPACE',
        pad: 'A',
        onClick: callbacks.onRematch || (() => this._emitAction('run:rematch')),
      },
      {
        id: 'practice-opponent',
        testid: 'rematch-practice-opponent',
        label: `Practice vs ${winner.name.split(' ')[0]}`,
        onClick:
          callbacks.onPracticeOpponent ||
          callbacks.onPractice ||
          (() => this._emitAction('mode:practice', { employeeId: winner.id })),
      },
      {
        id: 't5t',
        testid: 'defeat-t5t',
        label: 'Top 5 Takeaways',
        kbd: 'T',
        keepOpen: true,
        onClick: () => this.showT5TModal({ ...data, victory: false, defeatedBy: winner.id }),
      },
      {
        id: 'menu',
        testid: 'defeat-menu',
        label: 'Main Menu',
        kbd: 'ESC',
        pad: 'B',
        onClick: callbacks.onMenu || (() => this._emitAction('menu:open')),
      },
    ];

    this._renderEndCard({
      kind: 'defeat',
      kicker: `EXECUTIVE SUCCESSION · ${winner.name.toUpperCase()} TOOK THE CHAIR`,
      headline: quote ? `"${quote}"` : 'Your Position Has Been Eliminated',
      ticker: '$VRDT -14.2% ▼',
      debrief: `<strong>WorkLink Call Debrief:</strong> ${escapeHtml(debriefText)}`,
      stats: [
        { label: 'Interim CEO', val: winner.name.split(' ')[0] },
        { label: 'Reached', val: `Wave ${data.waveIndex || 1}` },
        { label: 'Enemy HP Left', val: data.enemyHpPct !== undefined ? `${Math.round(data.enemyHpPct)}%` : '—' },
        { label: 'Run #', val: String(data.runNumber || 1) },
      ],
      actions,
    });
    return this;
  }

  _renderEndCard({ kind, kicker, headline, ticker, debrief, stats, actions }) {
    if (!this._endOverlayEl) return;
    this._unbindEndKeys();

    this._endOverlayEl.dataset.kind = kind;
    this._endOverlayEl.setAttribute('aria-hidden', 'false');
    this._endOverlayEl.innerHTML = `
      <div class="ov-end-card" role="dialog" aria-label="${escapeHtml(headline)}">
        <div class="ov-end-header">
          <div>
            <div class="ov-end-kicker">${escapeHtml(kicker)}</div>
            <div class="ov-end-headline">${escapeHtml(headline)}</div>
          </div>
          <div class="ov-end-ticker">${escapeHtml(ticker)}</div>
        </div>
        <div class="ov-end-debrief">${debrief}</div>
        <div class="ov-end-stats">
          ${stats
            .map(
              (s) =>
                `<div class="ov-stat-box"><div class="ov-stat-label">${escapeHtml(s.label)}</div><div class="ov-stat-val">${escapeHtml(s.val)}</div></div>`
            )
            .join('')}
        </div>
        <div class="ov-end-actions"></div>
      </div>
    `;

    const actionsHost = this._endOverlayEl.querySelector('.ov-end-actions');
    this._endButtons = [];

    actions.forEach((act, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `ov-btn${act.primary ? ' ov-btn-primary' : ''}`;
      if (act.testid) btn.dataset.testid = act.testid;
      btn.dataset.kbd = act.kbd || '';
      btn.dataset.pad = act.pad || '';
      btn.innerHTML = `
        <span>${escapeHtml(act.label)}</span>
        ${act.kbd || act.pad ? `<span class="ov-btn-hint">${escapeHtml(this._inputMode === 'gamepad' ? act.pad || '' : act.kbd || '')}</span>` : ''}
      `;
      btn.addEventListener('click', () => {
        if (!act.keepOpen) {
          this.hideEndOverlay();
          this.hideBanner();
        }
        if (typeof act.onClick === 'function') act.onClick();
      });
      actionsHost.appendChild(btn);
      this._endButtons.push({ btn, action: act });
      if (idx === 0) btn.classList.add('is-focused');
    });

    this._endFocusIdx = 0;
    this._endVisible = true;
    this._endOverlayEl.classList.add('is-visible');
    this._bindEndKeys();
  }

  _updateEndButtonHints() {
    for (const { btn } of this._endButtons) {
      const hintEl = btn.querySelector('.ov-btn-hint');
      if (!hintEl) continue;
      hintEl.textContent = this._inputMode === 'gamepad' ? btn.dataset.pad || '' : btn.dataset.kbd || '';
    }
  }

  _setEndFocus(idx) {
    if (!this._endButtons.length) return;
    const len = this._endButtons.length;
    this._endFocusIdx = ((idx % len) + len) % len;
    this._endButtons.forEach(({ btn }, i) => {
      btn.classList.toggle('is-focused', i === this._endFocusIdx);
    });
  }

  _bindEndKeys() {
    if (typeof window === 'undefined') return;
    this._endKeyHandler = (e) => {
      if (!this._endVisible) return;
      // A panel or a menu lies on top: the keys are for that one
      if (panelOpen() || document.querySelector('.om-root:not(.om-hidden)')) return;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        this._setEndFocus(this._endFocusIdx + 1);
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        this._setEndFocus(this._endFocusIdx - 1);
      } else if (e.code === 'KeyR') {
        e.preventDefault();
        const primary = this._endButtons[0];
        if (primary) primary.btn.click();
      } else if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        const cur = this._endButtons[this._endFocusIdx];
        if (cur) cur.btn.click();
      } else if (e.code === 'KeyT') {
        e.preventDefault();
        if (this._t5tVisible) this.hideT5TModal();
        else this.showT5TModal();
      } else if (e.code === 'Escape' || e.code === 'Backspace') {
        e.preventDefault();
        if (this._t5tVisible) {
          this.hideT5TModal();
          return;
        }
        const last = this._endButtons[this._endButtons.length - 1];
        if (last) last.btn.click();
      }
    };
    window.addEventListener('keydown', this._endKeyHandler);
  }

  _unbindEndKeys() {
    if (typeof window !== 'undefined' && this._endKeyHandler) {
      window.removeEventListener('keydown', this._endKeyHandler);
    }
    this._endKeyHandler = null;
  }

  _pollEndOverlayGamepad(dt) {
    if (!this._endVisible || typeof navigator === 'undefined' || !navigator.getGamepads) return;
    // A panel or a menu lies on top: the pad is for that one, and the press that closes it isn't meant for this card
    if (panelOpen() || document.querySelector('.om-root:not(.om-hidden)')) {
      this._endGamepadCooldown = 0.35;
      return;
    }
    this._endGamepadCooldown = Math.max(0, this._endGamepadCooldown - dt);
    if (this._endGamepadCooldown > 0) return;

    const pads = navigator.getGamepads();
    for (const pad of pads) {
      if (!pad || !pad.connected) continue;
      const axX = pad.axes[0] || 0;
      const left = pad.buttons[14]?.pressed || axX < -0.55;
      const right = pad.buttons[15]?.pressed || axX > 0.55;
      const confirm = pad.buttons[0]?.pressed; // A
      const back = pad.buttons[1]?.pressed;    // B

      if (left || right || confirm || back) {
        this.setInputMode('gamepad');
      }
      if (this._t5tVisible) {
        if (confirm || back) {
          this._endGamepadCooldown = 0.35;
          this.hideT5TModal();
        }
        return;
      }
      if (right) {
        this._setEndFocus(this._endFocusIdx + 1);
        this._endGamepadCooldown = 0.22;
        return;
      }
      if (left) {
        this._setEndFocus(this._endFocusIdx - 1);
        this._endGamepadCooldown = 0.22;
        return;
      }
      if (confirm) {
        this._endGamepadCooldown = 0.35;
        const cur = this._endButtons[this._endFocusIdx];
        if (cur) cur.btn.click();
        return;
      }
      if (back) {
        this._endGamepadCooldown = 0.35;
        const last = this._endButtons[this._endButtons.length - 1];
        if (last) last.btn.click();
        return;
      }
    }
  }

  hideEndOverlay() {
    this._endVisible = false;
    this._unbindEndKeys();
    this.setTakeoverRibbon(false);
    if (this._endOverlayEl) {
      this._endOverlayEl.classList.remove('is-visible');
      this._endOverlayEl.setAttribute('aria-hidden', 'true');
    }
    return this;
  }

  _emitAction(name, payload = {}) {
    if (this._bus) this._bus.emit(name, payload);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(`overclocked:${name}`, { detail: payload }));
    }
  }

  /* ========================================================================
     EVENT BUS INTEGRATION & FRAME LOOP
     ======================================================================== */

  bindEventBus(bus) {
    if (!bus || typeof bus.on !== 'function') return this;
    this._bus = bus;

    const add = (ev, fn) => {
      const off = bus.on(ev, fn);
      if (typeof off === 'function') this._unsubs.push(off);
    };

    // Game State machine sync
    add(EVENTS.STATE_CHANGED, ({ next }) => {
      if (next === GAME_STATE.MENU) {
        this.clear();
        this.setMode('menu');
      } else if (next === GAME_STATE.FIGHTING) {
        this.setMode('combat');
        this.setLetterbox(false);
        this.setSkipPrompt({ visible: false });
        this.hideEndOverlay();
      } else if (
        next === GAME_STATE.CINEMATIC_OPENING ||
        next === GAME_STATE.CINEMATIC_PHASE2 ||
        next === GAME_STATE.EMPLOYEE_ENTRANCE ||
        next === GAME_STATE.EMPLOYEE_FINISHER
      ) {
        this.setMode('cinematic');
      } else if (next === GAME_STATE.CINEMATIC_VICTORY) {
        this.setMode('victory');
      } else if (next === GAME_STATE.CINEMATIC_DEFEAT) {
        this.setMode('defeat');
      } else if (next === GAME_STATE.PAUSED) {
        this.setMode('paused');
      }
    });

    // Wave / Employee lifecycle
    add(EVENTS.WAVE_STARTED, ({ waveIndex, employee, watchedCount }) => {
      if (employee) {
        this.showChallengerPlate({
          ...employee,
          index: employee.index ?? (waveIndex !== undefined ? waveIndex + 1 : 1),
          watchedCount: watchedCount ?? waveIndex ?? 0,
        });
      }
    });

    add(EVENTS.BOSS_PHASE_SHIFT_TRIGGERED, ({ forcedByEmployeeId } = {}) => {
      this.setPhase(2);
      this._runStats.phase2Count++;
      if (forcedByEmployeeId) this._runStats.phase2ForcedBy = forcedByEmployeeId;
      this.flashImpact('#4cff1a', 0.55, 380);
      // The title banner belongs to the scene (scene-phase2.js shows it once, at its own moment).
      this.showMarketPulse({ ticker: 'VTX 4× PHANTOM FRAMES', reason: '135 kW LIQUID-COOLED MODE', kind: 'phantom' });
    });

    add(EVENTS.RUN_STARTED, ({ practice, phase, runNumber } = {}) => {
      this._runStats = this._createFreshRunStats();
      if (runNumber) this._runStats.runNumber = runNumber;
      this.setPhase(phase === 2 ? 2 : 1);
      this.setPracticeBadge(Boolean(practice));
      this.setLowHpVignette(false);
      this.hideBanner();
      this.hideEndOverlay();
      this.hideT5TModal();
    });

    add(EVENTS.RUN_ENDED, ({ victory, defeatedBy, runNumber } = {}) => {
      this._runStats.victory = Boolean(victory);
      if (defeatedBy) this._runStats.defeatedBy = defeatedBy;
      if (runNumber) this._runStats.runNumber = runNumber;
    });

    add(EVENTS.WAVE_CLEARED, () => {
      this._runStats.defeated++;
      this.showMarketPulse({ ticker: '$VRDT +4.2% ▲', reason: 'HEADCOUNT EFFICIENCY', kind: 'up' });
    });

    add(EVENTS.BOSS_ATTACK_ACTIVE, ({ attackId } = {}) => {
      if (attackId) {
        this._runStats.attackCounts[attackId] = (this._runStats.attackCounts[attackId] || 0) + 1;
        if (this._phase === 2 && /frame|phantom|supernova/i.test(attackId)) {
          this.showMarketPulse({ ticker: '60 → 240 FPS*', reason: '3 OF 4 SLASHES AI-GENERATED', kind: 'phantom' });
        }
      }
    });

    // Boss & Employee tactical feedback + "Why did that hit/miss?" clarity
    add(EVENTS.BOSS_HIT, ({ damage, boss } = {}) => {
      this._runStats.bossHitsTaken++;
      const ratio = damage ? Math.min(0.75, 0.22 + damage / 180) : 0.35;
      this.flashDamage(ratio);
      if (boss && boss.maxHp > 0) {
        this.setLowHpVignette(boss.hp / boss.maxHp <= 0.22);
      }
    });

    add(EVENTS.BOSS_STAGGERED, () => {
      this.showMarketPulse({ ticker: '$VRDT -1.8% ▼', reason: 'KEY-MAN RISK DETECTED', kind: 'down' });
      this.showCombatReason({
        tag: 'STAGGERED',
        detail: 'Too many hits in a row. Your executive posture needs a second.',
        accent: '#ff2a4b',
        durationMs: 2200,
      });
    });

    add(EVENTS.BOSS_GRAB_SLAM, () => {
      this._runStats.grabsLanded++;
      this.flashImpact('#ff5a1f', 0.4, 240);
      this.showCallout('grab_slam');
    });

    add(EVENTS.EMP_DODGE, ({ isPanicRoll } = {}) => {
      if (isPanicRoll && this._runStats.rollCatches < 2) {
        const keyHint = this._inputMode === 'gamepad' ? 'Hold RB / RT' : 'Hold LMB / RMB';
        this.showCombatReason({
          tag: 'THEY ROLL TOO EARLY',
          detail: `${keyHint}, and let go when their roll ends.`,
          accent: '#4cff1a',
          cooldownMs: 11000,
          durationMs: 3200,
        });
      }
    });

    add(EVENTS.EMP_HIT, ({ isRollCatch, isCounter } = {}) => {
      if (isRollCatch) {
        this._runStats.rollCatches++;
        this.showCallout('roll_catch', 'ROLL CAUGHT!', '+25% damage');
      } else if (isCounter) {
        this.showCallout('counter');
      }
    });

    add(EVENTS.EMP_BLOCK, ({ guardBroken } = {}) => {
      if (guardBroken) {
        this._runStats.guardBreaks++;
        this.showCallout('guard_break', 'GUARD BROKEN', 'Hit now');
      } else {
        const grabKey = this._inputMode === 'gamepad' ? '[B]' : '[F]';
        this.showCombatReason({
          tag: 'BLOCKED',
          detail: `The pink-slip grab ${grabKey} goes straight through a guard.`,
          accent: '#f59e0b',
          cooldownMs: 9500,
          durationMs: 2800,
        });
      }
    });

    add(EVENTS.EMP_PARRY, () => {
      this._runStats.timesParried++;
      this.showCallout('parried');
      this.showMarketPulse({ ticker: '$VRDT -1.5% ▼', reason: 'TIMING READ BY SECURITY', kind: 'down' });
      this.showCombatReason({
        tag: 'PARRIED',
        detail: 'They read your timing. Hold longer, feint, or grab.',
        accent: '#ff2a4b',
        cooldownMs: 8000,
        durationMs: 2600,
      });
    });

    add(EVENTS.EMP_EXHAUSTED, () => {
      this.showCallout('exhausted', 'OUT OF STAMINA', 'Hit now!');
    });

    add(EVENTS.EMP_HEAL_INTERRUPTED, () => {
      this._runStats.healsInterrupted++;
      this.showCallout('heal_punish', 'HEAL INTERRUPTED', 'No coffee for them');
    });

    add(EVENTS.PROP_DESTROYED, () => {
      this._runStats.propsWrecked++;
    });

    add(EVENTS.ARENA_INTERACTIVE, ({ kind } = {}) => {
      if (String(kind || '').includes('oven')) {
        this._runStats.ovenBlasts++;
        this.showCallout('oven_blast');
      }
    });

    // WorkLink Call Learning, Achievements & Secrets
    add(EVENTS.WORKLINK_LEARNING_UPDATE, ({ attackName, reason, calloutText, baited } = {}) => {
      if (baited) {
        this._runStats.baitsBroken++;
        this.showCallout('bait_broken', 'CALL BAITED', calloutText || '');
        this.showToast({
          type: 'bait',
          title: 'You fooled the call',
          message: calloutText || 'They dodged too early. Hit them now.',
          durationMs: 3200,
        });
      } else {
        this.showToast({
          type: 'adaptation',
          title: reason === 'phase2' ? 'They have seen your second form' : `The call learned: ${attackName || 'your habit'}`,
          message: calloutText || 'Everyone still waiting now dodges it better. Mix it up.',
          durationMs: 3600,
        });
      }
    });

    add(EVENTS.ACHIEVEMENT_UNLOCKED, (ach) => {
      this.showAchievement(ach);
    });

    add(EVENTS.SECRET_TRIGGERED, ({ employeeId, title } = {}) => {
      const key = String(employeeId || '').toLowerCase();
      const who = /hank/.test(key)
        ? ['Hank from Building Ops', 'You wrecked his floor. He takes the elevator next.']
        : /audit|quinn/.test(key)
          ? ['Quinn from Compliance', 'You grab people too often. Compliance takes the elevator next.']
          : /kyle/.test(key)
            ? ['Kyle from Night-Shift QA', 'He has filed you as a bug. He takes the elevator next.']
            : ['a surprise guest', 'Somebody who was not on the list takes the elevator next.'];
      // Several systems notice the same arrival: it is said once
      if (this._lastArrival?.who === who[0] && Date.now() - this._lastArrival.at < 30000) return;
      this._lastArrival = { who: who[0], at: Date.now() };
      this.showToast({
        type: 'secret',
        title: title || `Not invited: ${who[0]}`,
        message: who[1],
        durationMs: 5200,
      });
    });

    // Voice & Subtitle events (from @88 audio-manager, @90 boss-voice, @91 emp-voice, @82 cinematics)
    add(EVENTS.DIALOGUE_LINE, (payload) => {
      if (payload?.voiceKey) return; // a spoken line brings its subtitle itself, when it's really said (voice:play)
      if (payload && (payload.text || payload.words || payload.jsonUrl)) {
        this.showSubtitle(payload);
      }
    });
    add('voice:play', (payload) => {
      if (payload && (payload.text || payload.words || payload.jsonUrl)) {
        this.showSubtitle(payload);
      }
    });
    add('subtitle:show', (payload) => this.showSubtitle(payload));
    add('subtitle:hide', ({ id } = {}) => this.hideSubtitle(id));
    add('voice:word', ({ id, lineId, wordIndex } = {}) => {
      this.highlightSubtitleWord(id || lineId, wordIndex);
    });
    add('voice:time', ({ id, lineId, time } = {}) => {
      this.updateSubtitleTime(id || lineId, time);
    });
    add('voice:end', ({ id, lineId } = {}) => {
      const targetId = id || lineId;
      const entry = this._subtitles.find((s) => s.id === targetId);
      if (entry) {
        entry.finished = true;
        entry.el.classList.add('is-finished');
        setTimeout(() => this.hideSubtitle(targetId), Math.round(entry.holdAfterSec * 1000));
      }
    });

    // Direct banner/toast/cinematic/input events
    add('banner:show', (spec) => this.showBanner(spec));
    add('banner:hide', () => this.hideBanner());
    add('toast:show', (spec) => this.showToast(spec));
    add('input:mode', ({ mode } = {}) => this.setInputMode(mode));
    add('cinematic:skipProgress', (payload) => this.setSkipPrompt(payload));
    add(EVENTS.CINEMATIC_START, () => {
      this.setMode('cinematic');
      this._letterboxActive = true;
      if (this._el) this._el.classList.add('is-letterbox-sub-offset');
    });
    add(EVENTS.CINEMATIC_END, () => {
      this._letterboxActive = false;
      if (this._el) this._el.classList.remove('is-letterbox-sub-offset', 'is-letterbox');
      this.setSkipPrompt({ visible: false, progress: 0 });
    });

    return this;
  }

  _bindWindowEvents() {
    if (typeof window === 'undefined') return;
    const onSub = (e) => e.detail && this.showSubtitle(e.detail);
    const onBan = (e) => e.detail && this.showBanner(e.detail);
    const onToast = (e) => e.detail && this.showToast(e.detail);
    const onT5T = (e) => this.showT5TModal(e.detail || {});
    window.addEventListener('overclocked:subtitle', onSub);
    window.addEventListener('overclocked:banner', onBan);
    window.addEventListener('overclocked:toast', onToast);
    window.addEventListener('overclocked:t5t', onT5T);
    this._windowListeners.push(
      ['overclocked:subtitle', onSub],
      ['overclocked:banner', onBan],
      ['overclocked:toast', onToast],
      ['overclocked:t5t', onT5T]
    );
  }

  _unbindWindowEvents() {
    if (typeof window === 'undefined') return;
    for (const [ev, fn] of this._windowListeners) {
      window.removeEventListener(ev, fn);
    }
    this._windowListeners = [];
  }

  _startInternalLoop() {
    if (typeof requestAnimationFrame === 'undefined' || this._rafId) return;
    this._lastRafTs = performance.now();
    const tick = (ts) => {
      this._rafId = requestAnimationFrame(tick);
      if (this._externalUpdateSeen) return;
      const dt = Math.min(0.1, Math.max(0.001, (ts - this._lastRafTs) / 1000));
      this._lastRafTs = ts;
      this._step(dt);
    };
    this._rafId = requestAnimationFrame(tick);
  }

  _stopInternalLoop() {
    if (this._rafId && typeof cancelAnimationFrame !== 'undefined') {
      cancelAnimationFrame(this._rafId);
    }
    this._rafId = 0;
  }

  /**
   * Frame tick called from src/main.js (falls back to internal rAF if not driven externally).
   * @param {number} dt seconds
   */
  update(dt = 1 / 60) {
    this._externalUpdateSeen = true;
    this._step(dt);
  }

  _step(dt) {
    // Sync all active word-timed subtitles smoothly at 60fps
    for (let i = this._subtitles.length - 1; i >= 0; i--) {
      this._syncSubtitleEntry(this._subtitles[i]);
    }
    if (this._endVisible) {
      this._pollEndOverlayGamepad(dt);
    }
  }

  /** Clear all transient overlays cleanly (banners, subtitles, cards, end screens) */
  clear() {
    this.clearSubtitles();
    this.hideBanner();
    this.hideChallengerPlate();
    this.hideOnboardingHint();
    this.hideEndOverlay();
    this.hideT5TModal();
    this.setSkipPrompt({ visible: false, progress: 0 });
    this.setLetterbox(false);
    this.setLowHpVignette(false);
    if (this._toastRightEl) this._toastRightEl.textContent = '';
    if (this._toastCenterEl) this._toastCenterEl.textContent = '';
    if (this._calloutSlotEl) this._calloutSlotEl.textContent = '';
    if (this._tickerSlotEl) this._tickerSlotEl.textContent = '';
    this._activeToasts.clear();
    return this;
  }

  /** Snapshot for window.__QA__ debugging */
  getDebugState() {
    return {
      mode: this._mode,
      phase: this._phase,
      inputMode: this._inputMode,
      letterbox: this._letterboxActive,
      activeSubtitles: this._subtitles.map((s) => ({
        id: s.id,
        speaker: s.speaker.name,
        wordCount: s.words.length,
        activeWordIdx: s.lastRenderedIdx,
      })),
      bannerVisible: Boolean(this._bannerEl?.classList.contains('is-visible')),
      challengerVisible: Boolean(this._challengerEl?.classList.contains('is-visible')),
      endOverlayVisible: this._endVisible,
    };
  }
}

export function createOverlays(rootEl = null, opts = {}) {
  return new OverlaysController(rootEl, opts);
}

export const createOverlaysController = createOverlays;

export default OverlaysController;

function normalizeDurationMs(val, fallbackMs = 3200) {
  const n = Number(val);
  if (!Number.isFinite(n) || n <= 0) return fallbackMs;
  return n < 45 ? Math.round(n * 1000) : Math.round(n);
}

function formatDuration(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}
