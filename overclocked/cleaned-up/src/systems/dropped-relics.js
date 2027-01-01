/**
 * OVERCLOCKED: THE LAST ALL-HANDS
 * src/systems/dropped-relics.js — "Confiscated IP Relics" (Fallen Employee Desk Artifacts)
 *
 * Owner: Session 61 (@employees)
 * PURE HEADLESS ES2022 MODULE: ZERO Three.js, ZERO unguarded DOM/localStorage access.
 *
 * Design Philosophy ("Fun is the degree to which the game recognizes and responds to players'
 * choices and actions"):
 *  - Every defeated employee drops their iconic personal desk artifact onto the Prism Penthouse
 *    marble floor (Devon's Intern Lanyard, Priya's Blinking Pager, Toby's P0 Sticky Notes,
 *    Elena's PrismTrace Glasses, Gideon's 300mm Wafer Shard, Maren's Booth #4 Napkin, etc.).
 *  - As Boss, YOU CHOOSE how to treat your former colleagues' belongings:
 *      1. ROLL OVER TO CONFISCATE ("IP RECLAMATION"):
 *         - Grants a subtle, strictly balance-capped micro-perk for the current run (never breaks
 *           @4/@96 difficulty gates!), triggers dry WorkLink outrage commentary from watching staff,
 *           and nudges $VRDT stock ("IP RETAINED +0.6%").
 *      2. LEAVE UNTOUCHED ("CLEAN SEVERANCE"):
 *         - Reaching Maren (#10) with 0 confiscated relics triggers her SECRET RESPECT LINE
 *           ("You left their badges on the marble, Jett. Almost makes me remember Booth Four.")
 *           and unlocks secret achievement `clean_severance`!
 *      3. CONFISCATE >= 7 RELICS BEFORE MAREN ("HOSTILE IP ACQUISITION"):
 *         - Maren calls you out furiously on arrival ("You rolled over every single badge on this
 *           floor, Jett. Put them down.") and unlocks secret achievement `hostile_ip_acquisition`!
 *
 * Zero real trademarks. 100% deterministic & headless Node 24 compatible.
 */

import { EVENTS } from '../contracts/events.js';

const PICKUP_RADIUS = 2.15;
const MAX_ARENA_DROP_RADIUS = 14.8;

/**
 * Canonical catalog of all 13 employee dropped desk artifacts.
 * Balance guardrails: every perk is a subtle feel/clarity/momentum bonus, strictly capped.
 */
export const RELIC_CATALOG = Object.freeze({
  emp_01: Object.freeze({
    id: 'relic_devon_lanyard',
    empKey: 'emp_01',
    index: 1,
    ownerName: 'Devon',
    name: 'Retractable Intern Lanyard',
    propKind: 'lanyard_coil',
    colorHex: '#10e890',
    accentHex: '#ffe066',
    perkKey: 'casterTractionBonus',
    perkValue: 0.08,
    perkLabel: '+8% Chair Caster Drift Traction',
    bossQuip: 'Badge revoked. Retractable clip is company property.',
    chatReaction: 'Did he just roll over Devon’s intern lanyard?!',
    chatSpeaker: 'Chloe',
  }),
  emp_02: Object.freeze({
    id: 'relic_chloe_stylus',
    empKey: 'emp_02',
    index: 2,
    ownerName: 'Chloe',
    name: 'Bezier Precision Stylus',
    propKind: 'stylus_nib',
    colorHex: '#38f2ff',
    accentHex: '#ff6b9d',
    perkKey: 'rollCatchBonus',
    perkValue: 0.06,
    perkLabel: '+6% Roll-Catch Bonus Damage',
    bossQuip: 'Clean typography. We own the design system anyway.',
    chatReaction: 'He literally confiscated the design system stylus.',
    chatSpeaker: 'Marcus',
  }),
  emp_03: Object.freeze({
    id: 'relic_marcus_shaker',
    empKey: 'emp_03',
    index: 3,
    ownerName: 'Marcus',
    name: 'KPI Cold-Brew Shaker',
    propKind: 'shaker_cup',
    colorHex: '#ffaa22',
    accentHex: '#10e890',
    perkKey: 'overclockGainBonus',
    perkValue: 0.08,
    perkLabel: '+8% Overclock Gauge Gain',
    bossQuip: 'Ten-X hustle, zero vesting cliff.',
    chatReaction: 'My shaker still had three scoops of pre-workout in it!',
    chatSpeaker: 'Marcus',
  }),
  emp_04: Object.freeze({
    id: 'relic_priya_pager',
    empKey: 'emp_04',
    index: 4,
    ownerName: 'Priya',
    name: '99.99% Uptime Hip Pager',
    propKind: 'blinking_pager',
    colorHex: '#ff4d4d',
    accentHex: '#22d3ee',
    perkKey: 'revealHealPulse',
    perkValue: 1,
    perkLabel: 'Highlights Enemy Flask-Ready Tell',
    bossQuip: 'On-call rotation simplified to zero engineers.',
    chatReaction: 'He took Priya’s pager. Who is answering SEV-0 now?!',
    chatSpeaker: 'Toby',
  }),
  emp_05: Object.freeze({
    id: 'relic_toby_stickies',
    empKey: 'emp_05',
    index: 5,
    ownerName: 'Toby',
    name: 'P0 Roadmap Sticky Stack',
    propKind: 'sticky_cube',
    colorHex: '#facc15',
    accentHex: '#10e890',
    perkKey: 'bonusPoise',
    perkValue: 12,
    perkLabel: '+12 Initial Executive Poise',
    bossQuip: 'Q4 roadmap streamlined to a single bullet point.',
    chatReaction: 'Two quarters of sprint planning crushed under chrome casters.',
    chatSpeaker: 'Elena',
  }),
  emp_06: Object.freeze({
    id: 'relic_elena_glasses',
    empKey: 'emp_06',
    index: 6,
    ownerName: 'Elena',
    name: 'PrismTrace Wireframe Glasses',
    propKind: 'ar_glasses',
    colorHex: '#00f0b5',
    accentHex: '#ff4d94',
    perkKey: 'revealRollTailHalo',
    perkValue: 1,
    perkLabel: 'Highlights Enemy Roll-Recovery Halo',
    bossQuip: 'Keeping the ray-tracer and the eyewear.',
    chatReaction: 'Wait — he can see our roll recovery frames now.',
    chatSpeaker: 'Darius',
  }),
  emp_07: Object.freeze({
    id: 'relic_darius_yubikey',
    empKey: 'emp_07',
    index: 7,
    ownerName: 'Darius',
    name: 'Zero-Trust Hardware Key',
    propKind: 'security_key',
    colorHex: '#38bdf8',
    accentHex: '#e2e8f0',
    perkKey: 'lightPoiseResist',
    perkValue: 0.14,
    perkLabel: '-14% Poise Damage Taken from Light Pokes',
    bossQuip: 'Root privileges successfully consolidated.',
    chatReaction: 'Rotate the keys. He has Darius’s hardware token.',
    chatSpeaker: 'Sora',
  }),
  emp_08: Object.freeze({
    id: 'relic_sora_vial',
    empKey: 'emp_08',
    index: 8,
    ownerName: 'Sora',
    name: 'Gradient Telemetry Vial',
    propKind: 'telemetry_vial',
    colorHex: '#a855f7',
    accentHex: '#22d3ee',
    perkKey: 'feintBonus',
    perkValue: 0.10,
    perkLabel: '+10% Conditioned Feint / OOD Counter Bonus',
    bossQuip: 'Weights frozen. Architecture patented.',
    chatReaction: 'He just acquired our entire telemetry checkpoint.',
    chatSpeaker: 'Gideon',
  }),
  emp_09: Object.freeze({
    id: 'relic_gideon_wafer',
    empKey: 'emp_09',
    index: 9,
    ownerName: 'Gideon',
    name: '300mm Etched Wafer Shard',
    propKind: 'wafer_shard',
    colorHex: '#f5c542',
    accentHex: '#10e890',
    perkKey: 'heatCoolingBonus',
    perkValue: 0.12,
    perkLabel: '+12% Passive Thermal Heat Cooling',
    bossQuip: 'Three hundred millimeters of pure yield.',
    chatReaction: 'Twelve years of lithography, pocketed in one spin.',
    chatSpeaker: 'Maren',
  }),
  emp_10: Object.freeze({
    id: 'relic_maren_napkin',
    empKey: 'emp_10',
    index: 10,
    ownerName: 'Maren',
    name: 'Booth #4 Napkin Schematic (#001)',
    propKind: 'napkin_plaque',
    colorHex: '#10e890',
    accentHex: '#f59e0b',
    perkKey: 'foundersLegacy',
    perkValue: 1,
    perkLabel: 'Co-Founder Souvenir — One Founder Left',
    bossQuip: 'Booth Four, 1993. Only one signature left on the lease.',
    chatReaction: 'Badge zero-zero-one just went offline.',
    chatSpeaker: 'WorkLink',
  }),
  emp_11: Object.freeze({
    id: 'relic_quinn_seal',
    empKey: 'emp_11',
    index: 11,
    ownerName: 'Quinn',
    name: 'Level-9 Subpoena Wax Seal',
    propKind: 'wax_seal',
    colorHex: '#dc2626',
    accentHex: '#fbbf24',
    perkKey: 'grabPoiseBonus',
    perkValue: 0.10,
    perkLabel: '+10% Command-Grab Slam Impact',
    bossQuip: 'Governance audit closed. Exhibit archived.',
    chatReaction: 'He stamped his own compliance waiver.',
    chatSpeaker: 'Gideon',
  }),
  emp_12: Object.freeze({
    id: 'relic_hank_keyring',
    empKey: 'emp_12',
    index: 12,
    ownerName: 'Hank',
    name: 'Master Facilities Keyring',
    propKind: 'brass_keyring',
    colorHex: '#d8f020',
    accentHex: '#f59e0b',
    perkKey: 'propWreckBonus',
    perkValue: 0.15,
    perkLabel: '+15% Penthouse Prop Demolition Force',
    bossQuip: 'Executive suite now manages its own wattage.',
    chatReaction: 'Nobody left with the service elevator keys now.',
    chatSpeaker: 'Maren',
  }),
  emp_13: Object.freeze({
    id: 'relic_kyle_boxtab',
    empKey: 'emp_13',
    index: 13,
    ownerName: 'Kyle',
    name: 'VTX-9090 Retail Box Tab',
    propKind: 'gpu_box_mini',
    colorHex: '#22dc5c',
    accentHex: '#00d8ff',
    perkKey: 'speedrunTrophy',
    perkValue: 1,
    perkLabel: 'QA Legend Trophy — Ticket #0001 Closed',
    bossQuip: 'Marked as Working As Intended.',
    chatReaction: 'Sub-three-minute dream is over. GG.',
    chatSpeaker: 'Kyle',
  }),
});

export function resolveRelicKey(rawId) {
  if (!rawId) return null;
  const s = String(rawId).toLowerCase().replace(/-/g, '_');
  if (RELIC_CATALOG[s]) return s;
  const m = s.match(/emp_0?(\d{1,2})/);
  if (m) {
    const k = `emp_${String(Number(m[1])).padStart(2, '0')}`;
    if (RELIC_CATALOG[k]) return k;
  }
  const byName = {
    devon: 'emp_01', chloe: 'emp_02', marcus: 'emp_03', priya: 'emp_04',
    toby: 'emp_05', elena: 'emp_06', darius: 'emp_07', sora: 'emp_08',
    gideon: 'emp_09', maren: 'emp_10', quinn: 'emp_11', vera: 'emp_11',
    auditor: 'emp_11', hank: 'emp_12', kyle: 'emp_13',
  };
  for (const [alias, key] of Object.entries(byName)) {
    if (s.includes(alias)) return key;
  }
  const num = Number(rawId);
  if (Number.isInteger(num) && num >= 1 && num <= 13) {
    return `emp_${String(num).padStart(2, '0')}`;
  }
  return null;
}

function clampToArena(x, z) {
  const r = Math.hypot(x, z);
  if (r <= MAX_ARENA_DROP_RADIUS) return { x, z };
  const s = MAX_ARENA_DROP_RADIUS / r;
  return { x: x * s, z: z * s };
}

/**
 * Create the pure-sim Confiscated IP Relics manager.
 *
 * @param {object} [opts]
 * @param {any} [opts.bus] - EventBus instance
 * @param {any} [opts.marketEngine] - optional MarketShowmanshipEngine
 * @param {number} [opts.pickupRadius] - default 2.15m
 */
export function createDroppedRelicsSystem(opts = {}) {
  const bus = opts.bus || null;
  const marketEngine = opts.marketEngine || null;
  const pickupRadius = Number(opts.pickupRadius ?? PICKUP_RADIUS);

  /** @type {Array<object>} Active relics lying on the floor */
  const dropped = [];
  /** @type {Array<object>} Relics already confiscated this run */
  const confiscated = [];
  /** @type {Set<string>} Emp keys already dropped this run */
  const droppedEmpKeys = new Set();

  let simTime = 0;
  let totalDefeatedThisRun = 0;
  let marenPathEvaluated = false;
  let lastPathVerdict = null; // null | 'clean_severance' | 'hostile_ip_acquisition' | 'pragmatic'
  const recentBursts = [];

  const unsubs = [];

  function emit(eventName, payload) {
    if (bus && typeof bus.emit === 'function') {
      bus.emit(eventName, payload);
    }
  }

  function resetRun() {
    dropped.length = 0;
    confiscated.length = 0;
    droppedEmpKeys.clear();
    recentBursts.length = 0;
    simTime = 0;
    totalDefeatedThisRun = 0;
    marenPathEvaluated = false;
    lastPathVerdict = null;
  }

  /**
   * Drop an employee's desk relic at their defeat coordinates.
   */
  function dropForEmployee(employeeId, pos = { x: 0, z: 4 }) {
    const key = resolveRelicKey(employeeId);
    if (!key || droppedEmpKeys.has(key)) return null;
    const def = RELIC_CATALOG[key];
    if (!def) return null;

    droppedEmpKeys.add(key);
    totalDefeatedThisRun += 1;

    // Slight deterministic offset so overlapping defeats don't stack identically
    const angleOffset = (def.index * 1.17) % (Math.PI * 2);
    const rawX = Number(pos?.x ?? 0) + Math.cos(angleOffset) * 0.65;
    const rawZ = Number(pos?.z ?? 4) + Math.sin(angleOffset) * 0.65;
    const clamped = clampToArena(rawX, rawZ);

    const instance = {
      ...def,
      x: clamped.x,
      z: clamped.z,
      droppedAt: simTime,
      spawnAge: 0,
      collected: false,
      collectedAt: null,
    };
    dropped.push(instance);

    emit('relic:dropped', {
      relic: instance,
      totalDropped: dropped.length + confiscated.length,
    });
    return instance;
  }

  /**
   * Confiscate a specific dropped relic (triggered when Boss chair rolls over it).
   */
  function confiscateRelic(instance) {
    if (!instance || instance.collected) return false;
    instance.collected = true;
    instance.collectedAt = simTime;

    const idx = dropped.indexOf(instance);
    if (idx !== -1) dropped.splice(idx, 1);
    confiscated.push(instance);

    recentBursts.push({
      id: instance.id,
      name: instance.name,
      perkLabel: instance.perkLabel,
      x: instance.x,
      z: instance.z,
      colorHex: instance.colorHex,
      accentHex: instance.accentHex,
      time: simTime,
    });
    if (recentBursts.length > 8) recentBursts.shift();

    // Emit gameplay, chat, market, and VFX feedback events
    emit('relic:confiscated', {
      relic: instance,
      confiscatedCount: confiscated.length,
      modifiers: getModifiers(),
    });
    emit(EVENTS.WORKLINK_CHAT_MSG, {
      speakerId: instance.chatSpeaker.toLowerCase(),
      speakerName: instance.chatSpeaker,
      role: 'WorkLink',
      text: instance.chatReaction,
      tag: 'relic_confiscated',
    });
    emit(EVENTS.VFX_BURST, {
      kind: 'relic_reclaim',
      pos: { x: instance.x, y: 0.4, z: instance.z },
      color: instance.colorHex,
      scale: 1.15,
      meta: { relicId: instance.id, label: `IP RECLAIMED: ${instance.name}` },
    });
    emit(EVENTS.SFX_TRIGGER, {
      id: 'ui_relic_reclaim',
      pos: { x: instance.x, y: 0.4, z: instance.z },
      volume: 0.72,
      pitch: 1.0 + Math.min(0.25, confiscated.length * 0.025),
    });

    if (marketEngine && typeof marketEngine.applyShock === 'function') {
      try {
        marketEngine.applyShock(0.6, `IP RETAINED: ${instance.ownerName.toUpperCase()}`);
      } catch (_) {
        // Optional cross-system hook
      }
    }

    return true;
  }

  /**
   * Recognize player's confiscation choice when Maren (#10) enters the Penthouse!
   */
  function evaluateMarenArrival(employeeId) {
    const key = resolveRelicKey(employeeId);
    if (key !== 'emp_10' || marenPathEvaluated) return null;
    marenPathEvaluated = true;

    const totalPossible = totalDefeatedThisRun;
    if (totalPossible >= 3 && confiscated.length === 0) {
      lastPathVerdict = 'clean_severance';
      const line = 'You actually left their badges on the marble, Jett. Almost makes me remember Booth Four.';
      emit('relic:path_recognized', {
        path: 'clean_severance',
        confiscatedCount: 0,
        untouchedCount: dropped.length,
        speakerId: 'emp_10',
        speakerName: 'Maren',
        text: line,
      });
      emit(EVENTS.WORKLINK_CHAT_MSG, {
        speakerId: 'emp_10',
        speakerName: 'Maren',
        role: 'Co-Founder & Fellow',
        text: line,
        tag: 'secret_path',
      });
      emit(EVENTS.ACHIEVEMENT_UNLOCKED, {
        id: 'clean_severance',
        title: 'Clean Severance',
        desc: 'Reach Maren (#001) without rolling over or confiscating a single fallen employee badge.',
      });
      return lastPathVerdict;
    }

    if (confiscated.length >= 7) {
      lastPathVerdict = 'hostile_ip_acquisition';
      const line = 'You rolled over every single badge on this floor, Jett. Put them down.';
      emit('relic:path_recognized', {
        path: 'hostile_ip_acquisition',
        confiscatedCount: confiscated.length,
        untouchedCount: dropped.length,
        speakerId: 'emp_10',
        speakerName: 'Maren',
        text: line,
      });
      emit(EVENTS.WORKLINK_CHAT_MSG, {
        speakerId: 'emp_10',
        speakerName: 'Maren',
        role: 'Co-Founder & Fellow',
        text: line,
        tag: 'secret_path',
      });
      emit(EVENTS.ACHIEVEMENT_UNLOCKED, {
        id: 'hostile_ip_acquisition',
        title: 'Hostile IP Acquisition',
        desc: 'Confiscate 7 or more fallen employee desk artifacts before facing Maren (#001).',
      });
      return lastPathVerdict;
    }

    lastPathVerdict = 'pragmatic';
    return lastPathVerdict;
  }

  /**
   * Compute strictly balance-capped aggregate modifiers from confiscated relics.
   */
  function getModifiers() {
    const mods = {
      casterTractionBonus: 0,
      rollCatchBonus: 0,
      overclockGainBonus: 0,
      revealHealPulse: false,
      bonusPoise: 0,
      revealRollTailHalo: false,
      lightPoiseResist: 0,
      feintBonus: 0,
      heatCoolingBonus: 0,
      grabPoiseBonus: 0,
      propWreckBonus: 0,
      foundersLegacy: false,
      speedrunTrophy: false,
      confiscatedCount: confiscated.length,
      untouchedCount: dropped.length,
    };
    for (const r of confiscated) {
      if (typeof mods[r.perkKey] === 'boolean') {
        mods[r.perkKey] = true;
      } else if (typeof mods[r.perkKey] === 'number') {
        mods[r.perkKey] += Number(r.perkValue || 0);
      }
    }
    // Hard balance ceilings so micro-perks feel great without ever trivializing late fights!
    mods.rollCatchBonus = Math.min(0.10, mods.rollCatchBonus);
    mods.overclockGainBonus = Math.min(0.12, mods.overclockGainBonus);
    mods.heatCoolingBonus = Math.min(0.15, mods.heatCoolingBonus);
    mods.lightPoiseResist = Math.min(0.18, mods.lightPoiseResist);
    mods.bonusPoise = Math.min(18, mods.bonusPoise);
    return mods;
  }

  /**
   * Fixed 60Hz pure-sim step. Checks Boss chair proximity for smooth confiscation pickup.
   */
  function step(dt, bossPos = null) {
    const safeDt = Math.min(0.1, Math.max(0, Number(dt) || 0));
    simTime += safeDt;

    for (let i = dropped.length - 1; i >= 0; i--) {
      const r = dropped[i];
      r.spawnAge += safeDt;
      // Short 0.45s drop pop-in grace so the player visually sees the artifact land first!
      if (r.spawnAge < 0.45 || !bossPos) continue;
      const bx = Number(bossPos.x ?? 0);
      const bz = Number(bossPos.z ?? 0);
      if (Math.hypot(bx - r.x, bz - r.z) <= pickupRadius) {
        confiscateRelic(r);
      }
    }
  }

  function getSnapshot() {
    return {
      dropped: dropped.map((r) => ({
        id: r.id,
        empKey: r.empKey,
        name: r.name,
        ownerName: r.ownerName,
        propKind: r.propKind,
        colorHex: r.colorHex,
        accentHex: r.accentHex,
        x: r.x,
        z: r.z,
        spawnAge: r.spawnAge,
      })),
      confiscated: confiscated.map((r) => ({
        id: r.id,
        empKey: r.empKey,
        name: r.name,
        perkLabel: r.perkLabel,
      })),
      modifiers: getModifiers(),
      pathVerdict: lastPathVerdict,
      recentBursts: recentBursts.slice(),
    };
  }

  // Subscribe cleanly to EventBus lifecycle events
  if (bus && typeof bus.on === 'function') {
    unsubs.push(bus.on(EVENTS.RUN_STARTED, () => resetRun()));
    unsubs.push(
      bus.on(EVENTS.EMP_DEAD, (ev) => {
        if (!ev) return;
        dropForEmployee(ev.employeeId || ev.id, ev.pos || { x: 0, z: 4 });
      })
    );
    unsubs.push(
      bus.on(EVENTS.WAVE_STARTED, (ev) => {
        const empId = ev?.employee?.id || ev?.employeeId;
        if (empId) evaluateMarenArrival(empId);
      })
    );
  }

  function dispose() {
    while (unsubs.length > 0) {
      const off = unsubs.pop();
      try { off?.(); } catch (_) {}
    }
    resetRun();
  }

  return {
    step,
    dropForEmployee,
    confiscateRelic,
    evaluateMarenArrival,
    getModifiers,
    getSnapshot,
    resetRun,
    dispose,
    get dropped() { return dropped; },
    get confiscated() { return confiscated; },
    get pathVerdict() { return lastPathVerdict; },
  };
}

export default createDroppedRelicsSystem;
