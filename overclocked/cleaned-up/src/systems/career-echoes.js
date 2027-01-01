/**
 * OVERCLOCKED: THE LAST ALL-HANDS
 * src/systems/career-echoes.js — Persistent Soulslike Death Echoes ("Exit Interview Bloodstains"),
 * 5 Earnable Leather Jacket Prestige Finishes & 4 Persistent Penthouse Desk Trophies
 *
 * Owner: Session 10 (@research)
 * PURE HEADLESS ES2022 MODULE: ZERO Three.js, ZERO unguarded DOM/localStorage access.
 *
 * Makes The Prism Penthouse & Jett Mercer visually REMEMBER your entire career across Runs 1–10+:
 *  1. Exit Interview Death Echoes: Records the exact (x, z) marble tile of your last 5 defeats.
 *     Rolling over your own past death echo triggers a 1-time "REVENGE DIVIDEND" (+12% Overclock,
 *     +25 Poise, dry WorkLink call reaction!).
 *  2. 5 Earnable "Identical" Leather Jacket Finishes: Unlocked via real combat milestones and
 *     swappable live — subtly transforms Jett's jacket PBR specular, zipper accent & chair rim!
 *  3. 4 Persistent Penthouse Desk Trophies: Permanently placed around the North Executive Desk
 *     as you defeat Secret A (Quinn), Secret B (Hank), Secret C (Kyle), and achieve Campaign Victory!
 */

import { EVENTS } from '../contracts/events.js';

export const ECHOES_STORAGE_KEY = 'clean.overclocked_v1_echoes';
const MAX_STORED_ECHOES = 5;

export const JACKET_FINISHES = Object.freeze([
  {
    id: 'classic_biker',
    name: "KeyPulse '26 Matte Biker",
    unlockHint: 'Default executive wardrobe',
    unlockRule: 'always',
    leatherHex: 0x101216,
    emissiveHex: 0x04120b,
    emissiveIntensity: 0.18,
    roughness: 0.34,
    metalness: 0.22,
    accentHex: 0x00ff88,
    chairAccentHex: 0x00ff88,
  },
  {
    id: 'foundry_chrome',
    name: "KeyPulse '25 Titanium Weave",
    unlockHint: 'Trigger Phase 2: Silicon Seraph once',
    unlockRule: 'phase2',
    leatherHex: 0x151a22,
    emissiveHex: 0x073322,
    emissiveIntensity: 0.34,
    roughness: 0.22,
    metalness: 0.48,
    accentHex: 0x66ffdd,
    chairAccentHex: 0x38f8c4,
  },
  {
    id: 'audit_gold',
    name: 'Section-4B Audit-Proof Croc',
    unlockHint: 'Defeat Secret Boss A (Quinn Hale)',
    unlockRule: 'secret_auditor',
    leatherHex: 0x121210,
    emissiveHex: 0x241a04,
    emissiveIntensity: 0.32,
    roughness: 0.20,
    metalness: 0.42,
    accentHex: 0xffd700,
    chairAccentHex: 0xffc433,
  },
  {
    id: 'waxed_mirror',
    name: "Hank's 18-Yr Mirror Wax",
    unlockHint: 'Defeat Secret Boss B (Hank, Building Ops)',
    unlockRule: 'secret_hank',
    leatherHex: 0x090b0f,
    emissiveHex: 0x052c28,
    emissiveIntensity: 0.42,
    roughness: 0.10,
    metalness: 0.58,
    accentHex: 0x00ffe5,
    chairAccentHex: 0x00ffaa,
  },
  {
    id: 'speedrun_prism',
    name: 'VTX-9090 Box-Edition Prism',
    unlockHint: 'Beat Campaign OR defeat Secret Boss C (Kyle)',
    unlockRule: 'victory_or_kyle',
    leatherHex: 0x12101c,
    emissiveHex: 0x183828,
    emissiveIntensity: 0.52,
    roughness: 0.14,
    metalness: 0.65,
    accentHex: 0xffdf55,
    chairAccentHex: 0x00ff99,
  },
]);

export const PENTHOUSE_TROPHIES = Object.freeze([
  {
    id: 'trophy_quinn_gavel',
    title: 'Snapped Red-Tape & Policy Gavel',
    unlockKey: 'emp_11_auditor',
    pos: Object.freeze({ x: -5.4, y: 0, z: -15.6 }),
  },
  {
    id: 'trophy_hank_cone',
    title: 'Gleaming Wet-Floor Prism Cone',
    unlockKey: 'emp_12_hank',
    pos: Object.freeze({ x: 5.4, y: 0, z: -15.6 }),
  },
  {
    id: 'trophy_kyle_box',
    title: 'VTX-9090 Cardboard Speedrun Box',
    unlockKey: 'emp_13_kyle',
    pos: Object.freeze({ x: -8.6, y: 0, z: -13.8 }),
  },
  {
    id: 'trophy_ten_trillion_wafer',
    title: '$10.0T Golden Silicon Obelisk',
    unlockKey: 'victory',
    pos: Object.freeze({ x: 8.6, y: 0, z: -13.8 }),
  },
]);

function safeNormalizeId(id) {
  return String(id || '').trim().toLowerCase().replace(/-/g, '_');
}

function getDefaultStorage() {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch { /* sandboxed */ }
  const mem = new Map();
  return {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k),
  };
}

export class CareerEchoesSystem {
  /**
   * @param {Object} [opts]
   * @param {import('../contracts/events.js').EventBus | null} [opts.eventBus]
   * @param {Object | null} [opts.progression]
   * @param {Storage | Map | null} [opts.storage]
   */
  constructor(opts = {}) {
    this.eventBus = opts.eventBus || null;
    this.progression = opts.progression || null;
    this._storage = this._wrapStorage(opts.storage || getDefaultStorage());
    this._unsubs = [];

    this.data = this._load();
    this.claimedThisRun = new Set();
    this._bindEvents();
  }

  _wrapStorage(store) {
    if (store instanceof Map) {
      return {
        getItem: (k) => (store.has(k) ? store.get(k) : null),
        setItem: (k, v) => store.set(k, String(v)),
        removeItem: (k) => store.delete(k),
      };
    }
    return store;
  }

  _load() {
    const fallback = {
      schemaVersion: 1,
      equippedJacketId: 'classic_biker',
      deathEchoes: [],
    };
    try {
      const raw = this._storage.getItem(ECHOES_STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return fallback;
      return {
        schemaVersion: 1,
        equippedJacketId: typeof parsed.equippedJacketId === 'string' ? parsed.equippedJacketId : 'classic_biker',
        deathEchoes: Array.isArray(parsed.deathEchoes) ? parsed.deathEchoes.slice(0, MAX_STORED_ECHOES) : [],
      };
    } catch {
      return fallback;
    }
  }

  _save() {
    try {
      this._storage.setItem(ECHOES_STORAGE_KEY, JSON.stringify(this.data));
    } catch { /* quota or headless */ }
  }

  dispose() {
    for (const off of this._unsubs) {
      try { off(); } catch { /* noop */ }
    }
    this._unsubs.length = 0;
  }

  destroy() {
    this.dispose();
  }

  resetForRun() {
    this.claimedThisRun.clear();
  }

  /**
   * Record a Soulslike Death Echo ("Exit Interview Bloodstain") at Boss's exact fall coordinates.
   */
  recordDefeatEcho(info = {}) {
    const x = Math.max(-15.5, Math.min(15.5, Number(info.x ?? 0)));
    const z = Math.max(-15.5, Math.min(15.5, Number(info.z ?? 0)));
    const echo = {
      id: `echo_${Date.now()}_${Math.floor(Math.abs(x * 10 + z * 10))}`,
      runNumber: Math.max(1, Number(info.runNumber ?? 1)),
      employeeId: safeNormalizeId(info.employeeId || 'emp_01_devon'),
      employeeName: String(info.employeeName || 'Former Employee'),
      phase: Number(info.phase ?? 1),
      x: Number(x.toFixed(2)),
      z: Number(z.toFixed(2)),
      timestamp: Date.now(),
    };
    this.data.deathEchoes.unshift(echo);
    if (this.data.deathEchoes.length > MAX_STORED_ECHOES) {
      this.data.deathEchoes.length = MAX_STORED_ECHOES;
    }
    this._save();
    return echo;
  }

  /**
   * Check whether Boss rolled over one of their own past Death Echoes for a 1-time Revenge Dividend!
   */
  step(bossState = null) {
    if (!bossState) return null;
    const bx = Number(bossState.x ?? 0);
    const bz = Number(bossState.z ?? 0);
    for (const echo of this.data.deathEchoes) {
      if (this.claimedThisRun.has(echo.id)) continue;
      const dist = Math.hypot(bx - echo.x, bz - echo.z);
      if (dist <= 1.85) {
        this.claimedThisRun.add(echo.id);
        const dividend = {
          echoId: echo.id,
          runNumber: echo.runNumber,
          employeeName: echo.employeeName,
          bossOverclockAdd: 12,
          bossPoiseAdd: 25,
        };
        if (this.eventBus?.emit) {
          this.eventBus.emit('career:echo_reclaimed', dividend);
          this.eventBus.emit(EVENTS.WORKLINK_CHAT_MSG, {
            speakerId: 'worklink_echo',
            speakerName: 'WorkLink Archive',
            role: 'VOD Echo',
            text: `He is rolling over the exact tile where ${echo.employeeName} broke his chair on Run ${echo.runNumber}...`,
            tag: 'echo',
          });
          this.eventBus.emit(EVENTS.VFX_BURST, {
            kind: 'echo_reclaim',
            pos: { x: echo.x, y: 0.4, z: echo.z },
            color: '#00ffaa',
            scale: 1.5,
          });
        }
        return dividend;
      }
    }
    return null;
  }

  /** Compute which Leather Jacket finishes are unlocked from progression save state. */
  getUnlockedJackets(saveOverride = null) {
    const save = saveOverride || this.progression?.getSave?.() || {};
    const defeated = save.defeatedSecrets || {};
    const seenP2 = Boolean(save.seenCinematics?.phase2Full || save.achievements?.overclocked_ascension);
    const hasWin = Number(save.victories || 0) >= 1;
    const beatQuinn = Boolean(defeated.emp_11_auditor || defeated['emp-11-auditor'] || save.achievements?.audit_passed);
    const beatHank = Boolean(defeated.emp_12_hank || defeated['emp-12-hank'] || save.achievements?.janitorial_dispute);
    const beatKyle = Boolean(defeated.emp_13_kyle || defeated['emp-13-kyle'] || save.achievements?.box_head_dethroned);

    return JACKET_FINISHES.filter((j) => {
      if (j.unlockRule === 'always') return true;
      if (j.unlockRule === 'phase2') return seenP2;
      if (j.unlockRule === 'secret_auditor') return beatQuinn;
      if (j.unlockRule === 'secret_hank') return beatHank;
      if (j.unlockRule === 'victory_or_kyle') return hasWin || beatKyle;
      return false;
    });
  }

  getEquippedJacket(saveOverride = null) {
    const unlocked = this.getUnlockedJackets(saveOverride);
    const match = unlocked.find((j) => j.id === this.data.equippedJacketId);
    return match || JACKET_FINISHES[0];
  }

  equipJacket(jacketId, saveOverride = null) {
    const unlocked = this.getUnlockedJackets(saveOverride);
    const match = unlocked.find((j) => j.id === jacketId);
    if (!match) return null;
    this.data.equippedJacketId = match.id;
    this._save();
    this.eventBus?.emit?.('career:jacket_equipped', { jacket: match });
    return match;
  }

  cycleJacket(saveOverride = null) {
    const unlocked = this.getUnlockedJackets(saveOverride);
    if (unlocked.length <= 1) return unlocked[0];
    const idx = unlocked.findIndex((j) => j.id === this.data.equippedJacketId);
    const next = unlocked[(idx + 1) % unlocked.length];
    return this.equipJacket(next.id, saveOverride);
  }

  /** Compute which persistent 3D Penthouse Desk Trophies are earned and visible! */
  getUnlockedTrophies(saveOverride = null) {
    const save = saveOverride || this.progression?.getSave?.() || {};
    const defeated = save.defeatedSecrets || {};
    const hasWin = Number(save.victories || 0) >= 1;

    return PENTHOUSE_TROPHIES.filter((t) => {
      if (t.unlockKey === 'victory') return hasWin;
      const hyphenKey = t.unlockKey.replace(/_/g, '-');
      return Boolean(defeated[t.unlockKey] || defeated[hyphenKey]);
    });
  }

  _bindEvents() {
    if (!this.eventBus?.on) return;
    this._unsubs.push(
      this.eventBus.on(EVENTS.BOSS_DEAD, (p = {}) => {
        if (p.practice) return;
        this.recordDefeatEcho({
          runNumber: p.runNumber || this.progression?.getSave?.()?.runCount || 1,
          employeeId: p.killerEmployeeId || p.employeeId,
          employeeName: p.killerName || p.employeeName || 'Former Employee',
          phase: p.phase || 1,
          x: p.pos?.x ?? p.x ?? 0,
          z: p.pos?.z ?? p.z ?? 0,
        });
      })
    );
  }

  getSnapshot(saveOverride = null) {
    return {
      equippedJacket: this.getEquippedJacket(saveOverride),
      unlockedJackets: this.getUnlockedJackets(saveOverride).map((j) => j.id),
      unlockedTrophies: this.getUnlockedTrophies(saveOverride),
      deathEchoes: this.data.deathEchoes.map((e) => ({
        ...e,
        claimed: this.claimedThisRun.has(e.id),
      })),
    };
  }
}

export default CareerEchoesSystem;
