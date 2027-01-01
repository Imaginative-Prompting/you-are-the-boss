/**
 * OVERCLOCKED: THE LAST ALL-HANDS
 * src/systems/facilities-grid.js
 *
 * Pure Headless Penthouse 480V Power Grid, 6-Breaker Overload/Brownout Risk-Reward,
 * Fresh-Wax Caster Slip Physics Bridge, Hank Secret-B Foreshadowing, & Live Itemized
 * Property-Damage Work-Order Invoice System.
 *
 * Owner: Session 63 (@employees / Go-Further Systems)
 * ZERO Three.js, ZERO DOM, ZERO window/document dependencies — 100% Node 24 & Browser safe.
 * Zero real trademarks (Verdant Silicon / $VRDT / WorkLink / VGX-7200 / PrismVerse only).
 */

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

export const BREAKER_DEFS = Object.freeze([
  { id: 'B-1', label: 'Exec Desk & $VRDT Ticker', zone: 'zone_01', ratedKw: 18, baseKw: 6 },
  { id: 'B-2', label: 'Keynote Kitchen & GPU Oven', zone: 'zone_02', ratedKw: 22, baseKw: 8 },
  { id: 'B-3', label: 'West Glass Elevator Atrium', zone: 'zone_03', ratedKw: 16, baseKw: 5 },
  { id: 'B-4', label: 'Skylight & Terrazzo Combat Ring', zone: 'zone_05', ratedKw: 38, baseKw: 9 },
  { id: 'B-5', label: 'South Boardroom & Teleprompter', zone: 'zone_04', ratedKw: 14, baseKw: 4 },
  { id: 'B-6', label: 'Sub-Basement HVAC & Coolant Loop', zone: 'zone_07', ratedKw: 22, baseKw: 6 },
]);

export const TOTAL_RATED_KW = 130; // 100% penthouse breaker bus ceiling (Phase 2 draws 135 kW!)
export const AVG_ANNUAL_SEVERANCE_SAVED_USD = 285000;

const ATTACK_POWER_PROFILES = Object.freeze({
  p1_oven_pull: { kw: 34, breaker: 'B-2', label: 'Unpermitted 50-lb GPU Oven Surge', billUsd: 16500, once: false },
  p1_chair_cleave: { kw: 8, breaker: 'B-4', label: 'Five-Caster Terrazzo Gouging', billUsd: 9500, once: false },
  p1_wafer_discus: { kw: 12, breaker: 'B-3', label: '300mm Wafer Drywall Slicing', billUsd: 11000, once: false },
  p1_hockey_stick: { kw: 22, breaker: 'B-4', label: 'Axis-Less Floor Pillar Eruption', billUsd: 24000, once: false },
  p1_buy_more_barrage: { kw: 26, breaker: 'B-4', label: 'Foundry Crate Impact Craters', billUsd: 19000, once: false },
  p1_pink_slip_grab: { kw: 6, breaker: 'B-1', label: 'Executive Desk Corner Dent', billUsd: 4500, once: false },
  p1_caster_drift: { kw: 14, breaker: 'B-4', label: 'Superheated Caster Skid Marks', billUsd: 14500, once: false },
  p1_coolant_spill: { kw: 28, breaker: 'B-6', label: 'Direct-to-Chip Coolant Line Rupture', billUsd: 32000, once: false },
  p1_flat_org_combo: { kw: 10, breaker: 'B-5', label: 'Curved Monitor & Whiteboard Scuff', billUsd: 8000, once: false },
  p1_laser_sweep: { kw: 30, breaker: 'B-4', label: 'Keynote Laser Curtain-Wall Scorch', billUsd: 27000, once: false },
  p1_rack_drop: { kw: 42, breaker: 'B-4', label: 'VGX-7200 Overhead Rack Slab Crack', billUsd: 125000, once: false },
  p1_table_quake: { kw: 38, breaker: 'B-5', label: 'Pneumatic Structural Floor Fracture', billUsd: 92000, once: false },

  p2_frame_gen_combo: { kw: 24, breaker: 'B-4', label: '4x Phantom-Frame Optical Burn', billUsd: 18000, once: false },
  p2_prism_cataclysm: { kw: 48, breaker: 'B-4', label: 'Path-Traced Prism Glass Etching', billUsd: 64000, once: false },
  p2_fan_maelstrom: { kw: 44, breaker: 'B-6', label: 'Six-Wing Intake HVAC Backdraft', billUsd: 54000, once: false },
  p2_wafer_judgment: { kw: 46, breaker: 'B-4', label: 'Molten Silicon Terrazzo Trench', billUsd: 78000, once: false },
  p2_matrix_meteor: { kw: 52, breaker: 'B-4', label: 'Matrix-Core Skylight Hail Impact', billUsd: 88000, once: false },
  p2_reorg_grab: { kw: 30, breaker: 'B-1', label: 'PrismVerse Wireframe Cage Burn-In', billUsd: 29000, once: false },
  p2_monolith_prison: { kw: 54, breaker: 'B-4', label: 'Rack-Scale Busbar Floor Anchor', billUsd: 145000, once: false },
  p2_prism_halos: { kw: 36, breaker: 'B-3', label: 'Prism-Core Orbital Rail Sawing', billUsd: 41000, once: false },
  p2_thermal_floor: { kw: 56, breaker: 'B-6', label: 'Radiant Floor Grid Superheating', billUsd: 112000, once: false },
  p2_bandwidth_blink: { kw: 38, breaker: 'B-3', label: 'Optical-Fiber Conduit Arcing', billUsd: 39000, once: false },
  p2_stock_skybeam: { kw: 62, breaker: 'B-1', label: '$10T Orbital Candlestick Beam Burn', billUsd: 195000, once: false },
  p2_sovereign_supernova: { kw: 82, breaker: 'B-4', label: 'Sovereign Supernova Penthouse Gutting', billUsd: 420000, once: false },
});

const PROP_WORK_ORDERS = [
  { match: /oven|kitchen/i, code: 'WO-OVEN', item: 'Unpermitted Keynote Kitchen GPU Oven (Was Digital Twin)', usd: 185000, breaker: 'B-2', kw: 28 },
  { match: /jacket|vault/i, code: 'WO-JCKT', item: 'Glass Vault of 12 Identical Quilted Leather Jackets', usd: 72000, breaker: 'B-1', kw: 10 },
  { match: /ticker|monitor|screen/i, code: 'WO-TICK', item: 'Curved $VRDT Ultrawide Stock Ticker Array', usd: 68000, breaker: 'B-1', kw: 16 },
  { match: /desk/i, code: 'WO-DESK', item: 'Triangular Obsidian Executive Desk', usd: 115000, breaker: 'B-1', kw: 12 },
  { match: /table|boardroom|conference/i, code: 'WO-TBL', item: '30ft Cantilevered Boardroom Conference Table', usd: 210000, breaker: 'B-5', kw: 14 },
  { match: /chandelier|wafer_light/i, code: 'WO-CHAN', item: 'Suspended 300mm Golden Silicon Wafer Chandelier', usd: 890000, breaker: 'B-4', kw: 32 },
  { match: /elevator|atrium|glass/i, code: 'WO-GLAS', item: 'Curtain-Wall Structural Atrium Glass Panel', usd: 44000, breaker: 'B-3', kw: 10 },
  { match: /rack|server|vgx/i, code: 'WO-RACK', item: 'VGX-7200 Liquid-Cooled Rack Manifold', usd: 240000, breaker: 'B-4', kw: 30 },
  { match: /napkin|plaque|chart|whiteboard/i, code: 'WO-SIGN', item: 'Framed Axis-Less Hockey-Stick Chart / Flat-Org Board', usd: 19500, breaker: 'B-3', kw: 6 },
  { match: /chair|seat/i, code: 'WO-CHIR', item: 'Ergonomic Boardroom Swivel Chair (Totaled)', usd: 4200, breaker: 'B-5', kw: 4 },
  { match: /qa_devkit|devkit/i, code: 'WO-QADK', item: 'Night-Shift QA Dev-Kit Rig (Reopened Ticket #0001)', usd: 14800, breaker: 'B-6', kw: 14 },
];

const HANK_FORESHADOW_LINES = [
  {
    minUsd: 140000,
    text: 'Work Order #4091 opened: Floor 42 terrazzo caster scuffs. Whoever is drifting up there, knock it off.',
  },
  {
    minUsd: 420000,
    text: 'Breaker B-4 just spiked over 95%. Stop plugging residential ovens into a forty-amp penthouse line.',
  },
  {
    minUsd: 880000,
    text: 'Property damage just passed eight hundred grand. I am grabbing the floor buffer and taking the freight lift up.',
  },
];

function normalizeAttackId(id) {
  return String(id || '').trim().toLowerCase().replace(/-/g, '_');
}

export class FacilitiesGridSystem {
  /**
   * @param {Object} [opts]
   * @param {any} [opts.eventBus]
   * @param {any} [opts.marketEngine]
   * @param {number} [opts.runNumber]
   */
  constructor(opts = {}) {
    this.eventBus = opts.eventBus || null;
    this.marketEngine = opts.marketEngine || null;
    this.runNumber = Number(opts.runNumber ?? 1);
    this._unsubs = [];
    this._workOrderSeq = 4090;

    this.reset(this.runNumber);
    if (this.eventBus) {
      this.attachEventBus(this.eventBus);
    }
  }

  reset(runNumber = this.runNumber) {
    this.runNumber = Math.max(1, Number(runNumber ?? 1));
    this.simTime = 0;
    this.bossPhase = 1;
    this.activeEmployeeId = null;
    this.employeesTerminated = 0;

    /** @type {Map<string, { id: string, label: string, zone: string, ratedKw: number, baseKw: number, loadKw: number, tripped: boolean, tripTimer: number }>} */
    this.breakers = new Map();
    for (const def of BREAKER_DEFS) {
      this.breakers.set(def.id, {
        ...def,
        loadKw: def.baseKw,
        tripped: false,
        tripTimer: 0,
      });
    }

    // Electrical brownout & Fresh Wax caster slip state
    this.totalKw = 38;
    this.peakKw = 38;
    this.loadRatio = 38 / TOTAL_RATED_KW;
    this.brownoutTimer = 0;
    this.brownoutCooldown = 0;
    this.brownoutCount = 0;
    this.lastTrippedBreaker = null;

    this.waxSlipTimer = 0;
    this.waxTractionMult = 1.0;
    this.waxSpinDriftMult = 1.0;
    this.hankPolishesCount = 0;
    this.pylonsSmashed = 0;
    this.shortCircuitsCount = 0;
    this.skylightBlown = false;

    // Itemized Property Damage Work-Order Ledger
    /** @type {Map<string, { code: string, item: string, count: number, unitUsd: number, totalUsd: number, category: string, personal?: boolean }>} */
    this.ledger = new Map();
    this.recentToasts = [];
    this.totalDamageUsd = 0;
    this.totalCreditsUsd = 0;
    this.foreshadowStage = 0;
    this.runEnded = false;
    this.finalInvoice = null;
  }

  attachEventBus(bus) {
    this.dispose();
    if (!bus || typeof bus.on !== 'function') return;
    this.eventBus = bus;

    const sub = (ev, fn) => {
      const off = bus.on(ev, (payload) => {
        try {
          fn(payload || {});
        } catch (err) {
          if (typeof console !== 'undefined' && console.warn) {
            console.warn(`[FacilitiesGrid:${ev}]`, err);
          }
        }
      });
      if (typeof off === 'function') this._unsubs.push(off);
    };

    sub('run:started', (p) => this.reset(p.runNumber ?? this.runNumber));
    sub('wave:started', (p) => {
      this.activeEmployeeId = p.employee?.id || p.employeeId || null;
      this.bossPhase = 1; // Boss resets to P1 per employee
      this.waxSlipTimer = 0;
    });
    sub('wave:cleared', () => {
      this.employeesTerminated += 1;
      // Office gets slightly dimmer/emptier as each tile goes dark (-2 kW ambient!)
      const b3 = this.breakers.get('B-3');
      if (b3) b3.baseKw = Math.max(1.5, b3.baseKw - 0.35);
    });
    sub('emp:dead', () => {
      // Defensive counter if wave:cleared wasn't emitted in headless micro-tests
      if (this.employeesTerminated === 0) this.employeesTerminated = 1;
    });

    sub('boss:attack:active', (p) => this.recordBossAttack(p.attackId || p.id, p.phase ?? this.bossPhase));
    sub('boss:phase2:start', () => this.recordPhase2Surge());

    sub('arena:prop:destroyed', (p) => this.recordPropDestroyed(p.propId || p.id || p.kind, p.zoneId));
    sub('arena:interactive', (p) => this.recordInteractiveEvent(p.kind || p.id));
    sub('arena:easter_egg_triggered', (p) => this.recordInteractiveEvent(p.id || p.kind));

    sub('hank:buffer-sweep', (p) => this.recordHankWaxPolish(p));
    sub('hazard:clear', (p) => {
      if (String(p.source || p.employeeId || '').includes('hank')) {
        this.recordHankWaxPolish(p);
      }
    });
    sub('hank:pylon-smashed', () => this.recordPylonSmashed());
    sub('hank:panel-short-circuit', () => this.recordPanelShortCircuit());
    sub('arena:brownout', (p) => this.triggerBrownout(p.duration ?? 2.6, 'B-4', p.source || 'emp-12-hank'));
    sub('boss_surface_effect', (p) => {
      if (p.kind === 'fresh_wax') {
        this.waxSlipTimer = Math.max(this.waxSlipTimer, Number(p.duration ?? 0.35));
        this.waxTractionMult = clamp(Number(p.tractionMult ?? 0.34), 0.2, 1.0);
        this.waxSpinDriftMult = clamp(Number(p.spinDriftMult ?? 1.60), 1.0, 2.2);
      }
    });

    sub('run:ended', (p) => {
      this.runEnded = true;
      this.finalInvoice = this.buildInvoice({
        victory: Boolean(p.victory),
        defeatedBy: p.defeatedBy || this.activeEmployeeId,
        employeesTerminated: Number(p.employeesDefeated ?? p.stats?.employeesDefeated ?? this.employeesTerminated),
      });
      this._emit('facilities:invoice:ready', this.finalInvoice);
    });
  }

  _emit(name, payload) {
    if (this.eventBus && typeof this.eventBus.emit === 'function') {
      this.eventBus.emit(name, payload);
    }
  }

  _addLedgerEntry({ code, item, usd, category = 'damage', personal = false, emitToast = false }) {
    const existing = this.ledger.get(code);
    if (existing) {
      existing.count += 1;
      existing.totalUsd += usd;
    } else {
      this.ledger.set(code, {
        code,
        item,
        count: 1,
        unitUsd: usd,
        totalUsd: usd,
        category,
        personal,
      });
    }

    if (usd >= 0) {
      this.totalDamageUsd += usd;
    } else {
      this.totalCreditsUsd += Math.abs(usd);
    }

    if (emitToast) {
      const woId = `WO-${++this._workOrderSeq}`;
      const toast = {
        id: woId,
        code,
        item,
        usd,
        personal,
        time: this.simTime,
        expiresAt: this.simTime + 3.0,
      };
      this.recentToasts.push(toast);
      if (this.recentToasts.length > 4) this.recentToasts.shift();
      this._emit('facilities:work_order', toast);
    }

    this._checkHankForeshadow();
  }

  _checkHankForeshadow() {
    // Only foreshadow Hank before he's already in the room!
    if (String(this.activeEmployeeId || '').includes('hank')) return;
    const netUsd = Math.max(0, this.totalDamageUsd - this.totalCreditsUsd);
    while (this.foreshadowStage < HANK_FORESHADOW_LINES.length) {
      const tier = HANK_FORESHADOW_LINES[this.foreshadowStage];
      if (netUsd < tier.minUsd) break;
      this.foreshadowStage += 1;
      this._emit('worklink:chat', {
        speakerId: 'emp_12',
        speakerName: 'Hank Kowalski',
        role: 'Building Ops (Basement B2)',
        text: tier.text,
        tag: 'FACILITIES',
      });
    }
  }

  recordBossAttack(rawAttackId, phase = 1) {
    const id = normalizeAttackId(rawAttackId);
    const prof = ATTACK_POWER_PROFILES[id];
    if (!prof) return;

    const breaker = this.breakers.get(prof.breaker) || this.breakers.get('B-4');
    if (breaker) {
      breaker.loadKw = Math.min(breaker.ratedKw * 1.9, breaker.loadKw + prof.kw);
    }

    // Bill notable environmental attacks (throttle repetitive cheap pokes by sampling)
    if (prof.billUsd >= 18000 || phase === 2) {
      this._addLedgerEntry({
        code: `ATK-${id.slice(0, 8).toUpperCase()}`,
        item: prof.label,
        usd: prof.billUsd,
        category: phase === 2 ? 'overclock_damage' : 'combat_damage',
        emitToast: prof.billUsd >= 90000,
      });
    }
    this._recomputeGridLoad();
  }

  recordPhase2Surge() {
    this.bossPhase = 2;
    const b4 = this.breakers.get('B-4');
    const b6 = this.breakers.get('B-6');
    if (b4) b4.loadKw += 56;
    if (b6) b6.loadKw += 24;

    if (!this.skylightBlown) {
      this.skylightBlown = true;
      this._addLedgerEntry({
        code: 'WO-SKYLIGHT',
        item: 'Retractable Triangular Skylight Motor (135 kW Overclock Surge)',
        usd: 1450000,
        category: 'overclock_damage',
        emitToast: true,
      });
    }
    this._recomputeGridLoad();
  }

  recordPropDestroyed(propId, zoneId = '') {
    const key = `${propId || ''} ${zoneId || ''}`;
    const matched = PROP_WORK_ORDERS.find((r) => r.match.test(key));
    const entry = matched || {
      code: 'WO-FIXT',
      item: 'Custom Prism Penthouse Architectural Fixture',
      usd: 28500,
      breaker: 'B-4',
      kw: 8,
    };

    const breaker = this.breakers.get(entry.breaker);
    if (breaker) breaker.loadKw += entry.kw;

    this._addLedgerEntry({
      code: entry.code,
      item: entry.item,
      usd: entry.usd,
      category: 'property_damage',
      emitToast: entry.usd >= 40000,
    });
    this._recomputeGridLoad();
  }

  recordInteractiveEvent(kind) {
    const k = String(kind || '').toLowerCase();
    if (k.includes('oven')) {
      this._addLedgerEntry({
        code: 'WO-OVEN-CGI',
        item: 'Keynote Kitchen Thermal Detonation (PrismVerse Twin — Still Billed)',
        usd: 185000,
        category: 'property_damage',
        emitToast: true,
      });
    } else if (k.includes('jacket')) {
      this._addLedgerEntry({
        code: 'WO-JCKT-SWAP',
        item: 'Emergency Replacement Quilted Biker Jacket (Identical Model)',
        usd: 6000,
        category: 'wardrobe',
        emitToast: true,
      });
    } else if (k.includes('chandelier')) {
      this._addLedgerEntry({
        code: 'WO-CHAN',
        item: 'Suspended 300mm Golden Silicon Wafer Chandelier Drop',
        usd: 890000,
        category: 'property_damage',
        emitToast: true,
      });
    }
  }

  recordHankWaxPolish() {
    // Avoid double counting if both hank:buffer-sweep and hazard:clear emit same tick
    if (this._lastPolishTime != null && this.simTime - this._lastPolishTime < 0.08) return;
    this._lastPolishTime = this.simTime;
    this.hankPolishesCount += 1;

    this._addLedgerEntry({
      code: 'WO-WAX-CREDIT',
      item: 'Emergency Terrazzo Wax Polish (H. Kowalski, 1.5x Union Overtime)',
      usd: -16650, // Saved $18,500 marble replacement minus $1,850 union labor!
      category: 'facilities_credit',
      emitToast: this.hankPolishesCount === 1,
    });
  }

  recordPylonSmashed() {
    this.pylonsSmashed += 1;
    this._addLedgerEntry({
      code: 'WO-PYLON',
      item: 'OSHA Yellow "WET FLOOR — DO NOT ROLL" A-Frame Pylon (PERSONAL)',
      usd: 45,
      category: 'personal',
      personal: true,
      emitToast: true,
    });
  }

  recordPanelShortCircuit() {
    this.shortCircuitsCount += 1;
    this._addLedgerEntry({
      code: 'WO-480V',
      item: '480V Main-Panel Breaker Box Arc-Flash Rebuild (Neutral-to-Ground)',
      usd: 14200,
      category: 'electrical',
      emitToast: true,
    });
    this.triggerBrownout(1.8, 'B-4', 'panel_short_circuit');
  }

  triggerBrownout(duration = 3.0, breakerId = 'B-4', source = 'grid_overload') {
    const dur = clamp(Number(duration) || 3.0, 1.0, 5.0);
    this.brownoutTimer = Math.max(this.brownoutTimer, dur);
    this.brownoutCooldown = dur + 8.0;
    this.brownoutCount += 1;
    this.lastTrippedBreaker = breakerId;

    const br = this.breakers.get(breakerId);
    if (br) {
      br.tripped = true;
      br.tripTimer = dur;
    }

    this._emit('facilities:brownout', {
      breakerId,
      source,
      duration: dur,
      kwLoad: Math.round(this.totalKw),
      loadRatio: Number(this.loadRatio.toFixed(2)),
      heatCoolMult: 0.70,
      overclockGainMult: 1.40,
    });

    if (this.marketEngine?.applyExternalShock && source === 'grid_overload') {
      this.marketEngine.applyExternalShock(
        0.04,
        `PENTHOUSE GRID SURGE (${Math.round(this.totalKw)} kW) — "AI DEMAND EXCEEDS POWER INFRASTRUCTURE!"`,
        'bullish',
        'GRID',
        12
      );
    }
  }

  _recomputeGridLoad() {
    let sum = this.bossPhase === 2 ? 42 : 0; // Six-wing Silicon Seraph passive busbar draw!
    let hottestBreaker = 'B-4';
    let highestRatio = 0;

    for (const br of this.breakers.values()) {
      sum += br.loadKw;
      const ratio = br.loadKw / Math.max(1, br.ratedKw);
      if (ratio > highestRatio) {
        highestRatio = ratio;
        hottestBreaker = br.id;
      }
    }

    this.totalKw = sum;
    if (sum > this.peakKw) this.peakKw = sum;
    this.loadRatio = sum / TOTAL_RATED_KW;

    // Automatic Breaker Overload Brownout if Boss pushes the penthouse past 105% rated kW!
    if (this.loadRatio >= 1.05 && this.brownoutTimer <= 0 && this.brownoutCooldown <= 0) {
      this.triggerBrownout(3.2, hottestBreaker, 'grid_overload');
    }
  }

  step(dt) {
    const safeDt = clamp(Number(dt) || 1 / 60, 0, 0.1);
    this.simTime += safeDt;

    if (this.brownoutTimer > 0) this.brownoutTimer = Math.max(0, this.brownoutTimer - safeDt);
    if (this.brownoutCooldown > 0) this.brownoutCooldown = Math.max(0, this.brownoutCooldown - safeDt);
    if (this.waxSlipTimer > 0) {
      this.waxSlipTimer = Math.max(0, this.waxSlipTimer - safeDt);
      if (this.waxSlipTimer <= 0) {
        this.waxTractionMult = 1.0;
        this.waxSpinDriftMult = 1.0;
      }
    }

    // Smoothly bleed breaker wattage spikes back toward base load
    for (const br of this.breakers.values()) {
      const target = br.baseKw + (this.bossPhase === 2 && br.id === 'B-4' ? 24 : 0);
      if (br.loadKw > target) {
        br.loadKw = Math.max(target, br.loadKw - 9.5 * safeDt);
      } else {
        br.loadKw = Math.min(target, br.loadKw + 4.0 * safeDt);
      }
      if (br.tripTimer > 0) {
        br.tripTimer = Math.max(0, br.tripTimer - safeDt);
        if (br.tripTimer <= 0) br.tripped = false;
      }
    }

    this.recentToasts = this.recentToasts.filter((t) => t.expiresAt > this.simTime);
    this._recomputeGridLoad();
  }

  /**
   * Real gameplay physics & resource modifiers consumable by src/main.js or boss-controller.js:
   * - During Fresh Wax (from Hank's Floor Buffer in P1): casters slip & over-drift!
   * - During 480V Brownout: Heat cools 30% slower, BUT Overclock gauge fills +40% faster!
   */
  getBossPhysicsModifiers() {
    const onWax = this.waxSlipTimer > 0 && this.bossPhase === 1;
    const inBrownout = this.brownoutTimer > 0;
    return {
      onFreshWax: onWax,
      tractionMult: onWax ? this.waxTractionMult : 1.0,
      spinDriftMult: onWax ? this.waxSpinDriftMult : 1.0,
      inBrownout,
      heatCoolMult: inBrownout ? 0.70 : 1.0,
      overclockGainMult: inBrownout ? 1.40 : 1.0,
      ambientLightMult: inBrownout ? 0.42 : 1.0,
    };
  }

  getHudSnapshot() {
    const netDamageUsd = Math.max(0, this.totalDamageUsd - this.totalCreditsUsd);
    return {
      totalKw: Math.round(this.totalKw),
      ratedKw: TOTAL_RATED_KW,
      peakKw: Math.round(this.peakKw),
      loadPercent: Math.round(this.loadRatio * 100),
      inBrownout: this.brownoutTimer > 0,
      brownoutTimer: Number(this.brownoutTimer.toFixed(2)),
      lastTrippedBreaker: this.lastTrippedBreaker,
      onFreshWax: this.waxSlipTimer > 0 && this.bossPhase === 1,
      netDamageUsd,
      itemCount: this.ledger.size,
      toasts: this.recentToasts.slice(-3),
      breakers: Array.from(this.breakers.values()).map((b) => ({
        id: b.id,
        pct: Math.round((b.loadKw / Math.max(1, b.ratedKw)) * 100),
        tripped: b.tripped,
      })),
    };
  }

  /**
   * Build the hilarious itemized Property-Damage & Security Deposit Invoice for Run End!
   */
  buildInvoice(summary = {}) {
    const victory = Boolean(summary.victory);
    const defeatedBy = String(summary.defeatedBy || '');
    const terminated = Math.max(0, Number(summary.employeesTerminated ?? this.employeesTerminated));
    const severanceSavedUsd = terminated * AVG_ANNUAL_SEVERANCE_SAVED_USD;
    const grossDamageUsd = this.totalDamageUsd;
    const facilitiesCreditsUsd = this.totalCreditsUsd;
    const netDamageUsd = Math.max(0, grossDamageUsd - facilitiesCreditsUsd);
    const netShareholderDeltaUsd = severanceSavedUsd - netDamageUsd;

    const lineItems = Array.from(this.ledger.values()).sort((a, b) => Math.abs(b.totalUsd) - Math.abs(a.totalUsd));

    let stampText = 'APPROVED BY BOARD';
    let stampTone = 'emerald';
    let verdictNote = 'Headcount savings outweigh Prism Penthouse repairs. $VRDT up 4.2% after hours.';

    if (!victory && defeatedBy.includes('hank')) {
      stampText = 'DEPOSIT FORFEITED — H. KOWALSKI';
      stampTone = 'danger';
      verdictNote = 'Facilities assumed executive control. All chairs retrofitted with rubber wheels; thermostat locked at 68°F.';
    } else if (victory && this.pylonsSmashed > 0) {
      stampText = 'HEADCOUNT OPTIMIZED (OWE HANK $45)';
      stampTone = netDamageUsd > severanceSavedUsd ? 'warning' : 'emerald';
      verdictNote = 'You are the only one left in the building, and Facilities still left a $45 wet-floor invoice on your desk.';
    } else if (netDamageUsd > severanceSavedUsd && netDamageUsd > 0) {
      stampText = 'PROPERTY DAMAGE EXCEEDS SEVERANCE';
      stampTone = 'warning';
      verdictNote = 'Facilities billed executive catering. Please stop running 135 kW servers on a forty-amp breaker.';
    } else if (victory) {
      stampText = 'NET POSITIVE FOR SHAREHOLDERS';
      stampTone = 'emerald';
      verdictNote = `Terminated ${terminated} role(s). Peak grid draw: ${Math.round(this.peakKw)} kW. Security deposit: questionable.`;
    } else {
      stampText = 'EXPENSE REPORT REJECTED';
      stampTone = 'danger';
      verdictNote = 'Acting CEO declined to sign off on Floor 42 terrazzo restoration.';
    }

    return {
      invoiceNumber: `VRDT-OPS-${this.runNumber}-${String(this._workOrderSeq).slice(-4)}`,
      runNumber: this.runNumber,
      victory,
      defeatedBy,
      peakKw: Math.round(this.peakKw),
      brownoutCount: this.brownoutCount,
      hankPolishesCount: this.hankPolishesCount,
      pylonsSmashed: this.pylonsSmashed,
      shortCircuitsCount: this.shortCircuitsCount,
      employeesTerminated: terminated,
      severanceSavedUsd,
      grossDamageUsd,
      facilitiesCreditsUsd,
      netDamageUsd,
      netShareholderDeltaUsd,
      stampText,
      stampTone,
      verdictNote,
      lineItems,
    };
  }

  dispose() {
    for (const off of this._unsubs) {
      try { off(); } catch { /* noop */ }
    }
    this._unsubs = [];
  }
}

export function createFacilitiesGrid(opts = {}) {
  return new FacilitiesGridSystem(opts);
}

export default FacilitiesGridSystem;
