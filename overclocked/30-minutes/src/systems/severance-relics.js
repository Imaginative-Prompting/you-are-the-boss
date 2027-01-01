/**
 * Severance Relics — Soulslike Employee Bloodstains & Dropped ID Badges
 * ----------------------------------------------------------------------
 * Owner: Session 58 (Unexpected AAA Feature — Gabe Newell Reactivity Pillar)
 * PURE HEADLESS NATIVE ES MODULE (.js) — ZERO Three.js, ZERO DOM, ZERO browser globals.
 * Runs identically in Node.js headless sims (@96) and 60Hz browser gameplay (@5/@11).
 *
 * Concept (FromSoftware Bloodstains Flipped to Boss POV):
 *  - Every defeated employee leaves behind a glowing cracked ID Badge + holographic
 *    "Severance Bloodstain" on the exact marble floor spot (x, z) where they fell.
 *  - When later employees approach a fallen coworker's badge (< 3.8m), a brief
 *    translucent Holographic Death-Echo plays showing how their colleague fell,
 *    triggering a dry WorkLink chat callout ("Note to self: do not roll here.").
 *  - TWO-WAY SPATIAL TACTICAL INTERACTION (zero HP bloat, pure skill & positioning!):
 *    1) BOSS CRUSHES / REVOKES BADGE (rolls chair over badge <1.4m or hits it <2.3m):
 *       -> "BADGE DEACTIVATED!" Sparks fly, Boss cools -14 Heat & gains +6% Overclock,
 *          $VRDT gets a +0.08T market blip, AND the active employee reacts with dry
 *          corporate outrage (+0.10 aggression surge for 4.0s — baitable!).
 *    2) EMPLOYEE SALVAGES COWORKER NOTES (stands near badge <1.75m for 0.65s):
 *       -> "BLOODSTAIN READ!" Recovers +20 Stamina (NEVER HP!) and injects a
 *          WorkLink intel boost on the exact attack that killed that coworker —
 *          OR a clever Boss baits them onto the bloodstain and drops an AoE on them!
 *  - HAUNTING VICTORY FINALE:
 *    - Any untouched badges glow softly across the dark empty Penthouse when WorkLink
 *      says "You're the only one here."
 *    - Secret Achievements:
 *        * 'clean_offboarding' — Deactivated every fallen badge before beating Maren!
 *        * 'open_floor_plan'   — Won the gauntlet without crushing a single badge!
 */

import { EVENTS } from '../contracts/events.js';

export const RELIC_EVENTS = Object.freeze({
  SPAWNED: 'relic:spawned',               // { relic }
  GHOST_ECHO: 'relic:ghost_echo',         // { relic, observerId, observerName, chatLine }
  REVOKED: 'relic:revoked',               // { relic, bossHeatDelta, overclockDelta, outrageLine, bossQuip, activeEmployeeId }
  SALVAGED: 'relic:salvaged',             // { relic, employeeId, employeeName, staminaGain, killerAttackId, chatLine }
  MEMORIAL_MODE: 'relic:memorial_mode',   // { untouchedCount, totalCount }
});

/** Canonical metadata & dry bloodstain epitaphs for all 13 employees (zero trademarks!) */
export const EMPLOYEE_RELIC_PROFILES = Object.freeze({
  emp_01_devon: Object.freeze({
    name: 'Devon',
    badgeNumber: '#9482',
    badgeLabel: 'INTERN // TEMP',
    accentColor: '#10b981',
    epitaph: 'Expired mid-panic-roll',
    deathPose: 'rolled_back',
    coworkerSawLines: [
      'Is that Devon\'s intern badge melted into the terrazzo?',
      'Bloodstain check: Devon panic-rolled backward into {killerAttack}. Noted.',
    ],
    bossCrushQuips: [
      'Return offer officially rescinded.',
      'Badge deactivated. Swipe elsewhere.',
    ],
  }),
  emp_02_chloe: Object.freeze({
    name: 'Chloe',
    badgeNumber: '#7814',
    badgeLabel: 'DESIGN SYS',
    accentColor: '#38bdf8',
    epitaph: 'Over-committed on hit four',
    deathPose: 'lunge_overextended',
    coworkerSawLines: [
      'Chloe got greedy right on this tile. Stopping at two hits.',
      'Her drawing tablet is still blinking Low Battery over there.',
    ],
    bossCrushQuips: [
      'Design review concluded.',
      'Let us call that a hard deprecate.',
    ],
  }),
  emp_03_marcus: Object.freeze({
    name: 'Marcus',
    badgeNumber: '#6403',
    badgeLabel: 'GROWTH // 10X',
    accentColor: '#f59e0b',
    epitaph: 'Missed vesting cliff by 30 days',
    deathPose: 'skid_overshoot',
    coworkerSawLines: [
      'Marcus slid six meters straight into {killerAttack}. Do not linear-lunge.',
      'Ten-X velocity straight into the marble.',
    ],
    bossCrushQuips: [
      'Unvested equity returned to the pool.',
      'Growth funnel officially closed.',
    ],
  }),
  emp_04_priya: Object.freeze({
    name: 'Priya',
    badgeNumber: '#4120',
    badgeLabel: 'SRE // ON-CALL',
    accentColor: '#14b8a6',
    epitaph: 'Sniped mid-thermos sip',
    deathPose: 'flask_dropped',
    coworkerSawLines: [
      'Priya tried to drink right here and ate {killerAttack}. Wait for recovery.',
      'Her hip pager is still going off on the floor.',
    ],
    bossCrushQuips: [
      'PagerDuty ticket resolved.',
      'Five nines just became zero.',
    ],
  }),
  emp_05_toby: Object.freeze({
    name: 'Toby',
    badgeNumber: '#3095',
    badgeLabel: 'PM // ROADMAP',
    accentColor: '#60a5fa',
    epitaph: 'Greatshield bypassed by HR',
    deathPose: 'shield_shattered',
    coworkerSawLines: [
      'Toby\'s Q4 sticky notes are everywhere. Do NOT turtle on this floor.',
      'Note to self: {killerAttack} goes right through a roadmap.',
    ],
    bossCrushQuips: [
      'Moved that milestone to the backlog.',
      'Roadmap deprioritized.',
    ],
  }),
  emp_06_elena: Object.freeze({
    name: 'Elena',
    badgeNumber: '#1840',
    badgeLabel: 'GRAPHICS // RT',
    accentColor: '#ec4899',
    epitaph: 'Shader frame-time desync',
    deathPose: 'flank_caught',
    coworkerSawLines: [
      'Elena almost pushed him to six wings right here. Respect {killerAttack}.',
      'Her wireframe glasses cracked on the marble. Watch the delayed release.',
    ],
    bossCrushQuips: [
      'Keeping the ray-tracer, shredding the badge.',
      'Frame dropped.',
    ],
  }),
  emp_07_darius: Object.freeze({
    name: 'Darius',
    badgeNumber: '#09811',
    badgeLabel: 'SEC // ZERO-TRUST',
    accentColor: '#22d3ee',
    epitaph: 'Auth timeout on delayed swing',
    deathPose: 'parry_broken',
    coworkerSawLines: [
      'Darius missed a parry right here against {killerAttack}. Watch the hold delay.',
      'Even Security\'s hardware key got rolled over on this spot.',
    ],
    bossCrushQuips: [
      'Root credentials permanently revoked.',
      'Zero trust, zero access.',
    ],
  }),
  emp_08_sora: Object.freeze({
    name: 'Sora',
    badgeNumber: '#0512',
    badgeLabel: 'ML // PRINCIPAL',
    accentColor: '#a855f7',
    epitaph: 'Out-of-distribution loss spike',
    deathPose: 'blink_caught',
    coworkerSawLines: [
      'Sora\'s blink exit got trapped by {killerAttack}. Keep variance high.',
      'That is where her confidence telemetry flatlined.',
    ],
    bossCrushQuips: [
      'Weights pruned.',
      'Model deprecated in production.',
    ],
  }),
  emp_09_gideon: Object.freeze({
    name: 'Gideon',
    badgeNumber: '#0014',
    badgeLabel: 'ARCH // 12 YR',
    accentColor: '#eab308',
    epitaph: 'Blade embedded in marble',
    deathPose: 'heavy_embedded',
    coworkerSawLines: [
      'Gideon left a lithography scar right here. He fought to the last ounce.',
      'Twelve years of silicon architecture, downed by {killerAttack}.',
    ],
    bossCrushQuips: [
      'Legacy architecture retired.',
      'Tape-out cancelled.',
    ],
  }),
  emp_10_maren: Object.freeze({
    name: 'Maren',
    badgeNumber: '#0001',
    badgeLabel: 'REV 0.1 // #001',
    accentColor: '#34d399',
    epitaph: 'Founder #001 — Prototype spent',
    deathPose: 'kneel_spear',
    coworkerSawLines: [
      'Badge number zero-zero-one is on the floor... finishing what Maren started.',
    ],
    bossCrushQuips: [
      'Booth four was a long time ago.',
      'One founder is plenty.',
    ],
  }),
  emp_11_auditor: Object.freeze({
    name: 'Quinn',
    badgeNumber: '#AUD-9',
    badgeLabel: 'AUDIT // LVL-9',
    accentColor: '#f43f5e',
    epitaph: 'Red tape snapped clean',
    deathPose: 'chain_snapped',
    coworkerSawLines: [
      'Even Internal Audit\'s chains snapped here against {killerAttack}.',
    ],
    bossCrushQuips: [
      'Audit closed with zero findings.',
    ],
  }),
  emp_12_hank: Object.freeze({
    name: 'Hank',
    badgeNumber: '#OPS-18',
    badgeLabel: 'OPS // 18 YR',
    accentColor: '#d8f020',
    epitaph: '480V breaker tripped',
    deathPose: 'heavy_embedded',
    coworkerSawLines: [
      'Hank waxed this strip right before eating {killerAttack}. Watch your footing.',
    ],
    bossCrushQuips: [
      'Facilities outsourced.',
    ],
  }),
  emp_13_kyle: Object.freeze({
    name: 'Kyle',
    badgeNumber: '#QA-0001',
    badgeLabel: 'QA // NO EQUITY',
    accentColor: '#00ff88',
    epitaph: 'Any% WR split ended here',
    deathPose: 'rolled_back',
    coworkerSawLines: [
      'Loose keycaps everywhere — even QA got caught by {killerAttack}.',
    ],
    bossCrushQuips: [
      'Marked as working as intended.',
    ],
  }),
});

const OUTRAGE_LINES = [
  'Did you just roll your chair over {victimName}\'s badge?!',
  'You could not even wait for IT to deactivate {victimName}\'s card?!',
  'Rolling over {victimName}\'s lanyard is a new low, Jett.',
  'That badge crush is going straight into the board minutes.',
];

const SALVAGE_LINES = [
  'Pulled {victimName}\'s timing notes on {killerAttack}. Ready for it now.',
  'Got {victimName}\'s frame log off the badge — {killerAttack} will not catch me.',
  'Read {victimName}\'s bloodstain. Stamina steady, watching {killerAttack}.',
];

function normalizeEmpKey(idOrIndex) {
  if (typeof idOrIndex === 'number') {
    const keys = Object.keys(EMPLOYEE_RELIC_PROFILES);
    return keys[idOrIndex - 1] || 'emp_01_devon';
  }
  const s = String(idOrIndex || '').trim().toLowerCase().replace(/-/g, '_');
  if (EMPLOYEE_RELIC_PROFILES[s]) return s;
  for (const key of Object.keys(EMPLOYEE_RELIC_PROFILES)) {
    const p = EMPLOYEE_RELIC_PROFILES[key];
    if (s.includes(p.name.toLowerCase()) || key.startsWith(s)) return key;
  }
  const m = s.match(/(\d+)/);
  if (m) {
    const idx = Number(m[1]);
    const keys = Object.keys(EMPLOYEE_RELIC_PROFILES);
    if (keys[idx - 1]) return keys[idx - 1];
  }
  return 'emp_01_devon';
}

function formatTemplate(template, tokens) {
  return String(template || '').replace(/\{(\w+)\}/g, (_, k) =>
    tokens[k] !== undefined && tokens[k] !== null ? String(tokens[k]) : `{${k}}`
  );
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export class SeveranceRelicDirector {
  /**
   * @param {object} [options]
   * @param {import('../contracts/events.js').EventBus} [options.eventBus]
   * @param {number} [options.maxRelics=13]
   */
  constructor(options = {}) {
    this.eventBus = options.eventBus || null;
    this.maxRelics = options.maxRelics ?? 13;

    /** @type {Array<object>} */
    this.relics = [];
    this.revokedCount = 0;
    this.salvagedCount = 0;
    this.ghostEchoesTriggered = 0;
    this.memorialMode = false;

    this._seq = 0;
    this._lastHitOutcomeByEmp = new Map();
    this._currentEmployeeMeta = null;
    this._aggressionBoostRemaining = 0;
    this._unsubs = [];

    if (this.eventBus) {
      this._attachEventBus(this.eventBus);
    }
  }

  _attachEventBus(bus) {
    this._unsubs.push(
      bus.on(EVENTS.RUN_STARTED, () => {
        this.reset();
      }),
      bus.on(EVENTS.WAVE_STARTED, (ev) => {
        this._currentEmployeeMeta = ev?.employee || null;
        this._aggressionBoostRemaining = 0;
        // Allow the new employee to inspect any remaining active relics once!
        for (const r of this.relics) {
          r.seenByCurrentEmp = false;
          r.salvageProgress = 0;
        }
      }),
      bus.on(EVENTS.EMP_HIT, (ev) => {
        const key = normalizeEmpKey(ev?.employeeId);
        this._lastHitOutcomeByEmp.set(key, {
          attackId: ev?.attackId || 'boss_attack',
          attackName: ev?.attackName || ev?.attackId || 'that swing',
          outcome: ev?.outcome || (ev?.isRollCatch ? 'ROLL_CATCH' : 'HIT'),
        });
      }),
      bus.on(EVENTS.EMP_DEAD, (ev) => {
        this.recordEmployeeFall({
          employeeId: ev?.employeeId || this._currentEmployeeMeta?.id || 'emp_01_devon',
          x: ev?.pos?.x ?? 0,
          z: ev?.pos?.z ?? 4.0,
          killerAttackId: ev?.killerAttackId || null,
          killerAttackName: ev?.killerAttackName || null,
          phase: ev?.phase ?? 1,
          simTime: ev?.time ?? 0,
        });
      }),
      bus.on(EVENTS.RUN_ENDED, (ev) => {
        if (ev?.victory) {
          this.onRunVictory();
        }
      })
    );
  }

  reset() {
    this.relics = [];
    this.revokedCount = 0;
    this.salvagedCount = 0;
    this.ghostEchoesTriggered = 0;
    this.memorialMode = false;
    this._lastHitOutcomeByEmp.clear();
    this._aggressionBoostRemaining = 0;
  }

  /**
   * Spawn a Severance Relic (cracked glowing ID badge + bloodstain) at exact fall position.
   */
  recordEmployeeFall({
    employeeId,
    x = 0,
    z = 4.0,
    killerAttackId = null,
    killerAttackName = null,
    killerOutcome = null,
    phase = 1,
    simTime = 0,
  }) {
    const key = normalizeEmpKey(employeeId);
    const profile = EMPLOYEE_RELIC_PROFILES[key] || EMPLOYEE_RELIC_PROFILES.emp_01_devon;
    const lastHit = this._lastHitOutcomeByEmp.get(key);

    // Avoid spawning exact duplicate relic for same employee in same wave
    if (this.relics.some((r) => r.employeeKey === key && r.status === 'active')) {
      return null;
    }

    // Clamp cleanly inside walkable marble arena (R <= 16.4m)
    const distFromCenter = Math.hypot(x, z);
    let rx = x;
    let rz = z;
    if (distFromCenter > 16.4) {
      const scale = 16.4 / distFromCenter;
      rx *= scale;
      rz *= scale;
    }

    const keys = Object.keys(EMPLOYEE_RELIC_PROFILES);
    const empIndex = keys.indexOf(key) + 1;

    const relic = {
      id: `relic_${key}_${++this._seq}`,
      employeeKey: key,
      employeeId: key,
      employeeIndex: empIndex,
      employeeName: profile.name,
      badgeNumber: profile.badgeNumber,
      badgeLabel: profile.badgeLabel,
      accentColor: profile.accentColor,
      epitaph: profile.epitaph,
      deathPose: profile.deathPose,
      x: Number(rx.toFixed(3)),
      z: Number(rz.toFixed(3)),
      yaw: ((this._seq * 1.618) % (Math.PI * 2)),
      killerAttackId: killerAttackId || lastHit?.attackId || 'boss_attack',
      killerAttackName: killerAttackName || lastHit?.attackName || 'that keynote slam',
      killerOutcome: killerOutcome || lastHit?.outcome || 'HIT',
      phaseAtDeath: phase,
      spawnedAtSec: simTime,
      status: 'active', // 'active' | 'revoked_by_boss' | 'salvaged_by_emp'
      ghostReplayTimer: 0,
      salvageProgress: 0,
      seenByCurrentEmp: true, // Current dying employee won't inspect their own badge!
      cautionRadius: 2.8,
      crushFlashTimer: 0,
    };

    this.relics.push(relic);
    if (this.relics.length > this.maxRelics) {
      this.relics.shift();
    }

    this._emit(RELIC_EVENTS.SPAWNED, { relic });
    return relic;
  }

  /**
   * Fixed-timestep 60Hz update. Checks Boss badge-crushing AND Employee bloodstain
   * ghost-echo inspection & note-salvaging.
   *
   * @param {number} dt
   * @param {object} simState - { time, boss, employee, worklink, marketEngine }
   * @returns {{ bossHeatDelta: number, bossOverclockDelta: number, empStaminaDelta: number, empAggressionBonus: number, events: object[] }}
   */
  step(dt, simState = {}) {
    const safeDt = clamp(Number(dt) || 0, 0, 0.1);
    const boss = simState.boss || null;
    const emp = simState.employee || null;
    const worklink = simState.worklink || null;
    const simTime = simState.time ?? 0;

    let bossHeatDelta = 0;
    let bossOverclockDelta = 0;
    let empStaminaDelta = 0;
    const frameEvents = [];

    if (this._aggressionBoostRemaining > 0) {
      this._aggressionBoostRemaining = Math.max(0, this._aggressionBoostRemaining - safeDt);
    }

    const empKey = emp ? normalizeEmpKey(emp.id || emp.employeeId || emp.index) : null;
    const empAlive = Boolean(emp && emp.state !== 'dead' && (emp.hp ?? 1) > 0);
    const bossAttackActive = Boolean(
      boss &&
        (boss.activeAttack?.stage === 'ACTIVE' ||
          boss.actionState === 'ACTIVE' ||
          boss.state === 'attack_active')
    );

    for (const relic of this.relics) {
      if (relic.ghostReplayTimer > 0) {
        relic.ghostReplayTimer = Math.max(0, relic.ghostReplayTimer - safeDt);
      }
      if (relic.crushFlashTimer > 0) {
        relic.crushFlashTimer = Math.max(0, relic.crushFlashTimer - safeDt);
      }
      if (relic.status !== 'active') continue;

      // 1) BOSS INTERACTION — CRUSH / DEACTIVATE FALLEN BADGE!
      if (boss) {
        const bx = boss.x ?? boss.pos?.x ?? 0;
        const bz = boss.z ?? boss.pos?.z ?? 0;
        const distBoss = Math.hypot(bx - relic.x, bz - relic.z);
        const crushRadius = bossAttackActive ? 2.35 : 1.38;

        // Require the badge to belong to an earlier employee (not the one dying right this tick)
        if (distBoss <= crushRadius && relic.employeeKey !== empKey) {
          relic.status = 'revoked_by_boss';
          relic.crushFlashTimer = 0.65;
          relic.ghostReplayTimer = 0;
          this.revokedCount += 1;

          // Balanced tactical payoff: cools Boss Heat & nudges Overclock!
          bossHeatDelta -= 14;
          bossOverclockDelta += 6;
          this._aggressionBoostRemaining = 4.0;

          if (boss.heat !== undefined && typeof boss.heat === 'number') {
            boss.heat = Math.max(0, boss.heat - 14);
          }

          const profile = EMPLOYEE_RELIC_PROFILES[relic.employeeKey] || EMPLOYEE_RELIC_PROFILES.emp_01_devon;
          const bossQuip = profile.bossCrushQuips[this.revokedCount % profile.bossCrushQuips.length];
          const outrageLine = formatTemplate(OUTRAGE_LINES[this.revokedCount % OUTRAGE_LINES.length], {
            victimName: relic.employeeName,
          });

          const ev = {
            type: RELIC_EVENTS.REVOKED,
            relic,
            bossHeatDelta: -14,
            overclockDelta: 6,
            bossQuip,
            outrageLine,
            activeEmployeeId: empKey,
            activeEmployeeName: emp?.name || null,
          };
          frameEvents.push(ev);
          this._emit(RELIC_EVENTS.REVOKED, ev);
          this._emit(EVENTS.VFX_BURST, {
            kind: 'badge_shred',
            pos: { x: relic.x, y: 0.15, z: relic.z },
            color: relic.accentColor,
            scale: 1.0,
          });
          this._emit(EVENTS.CAMERA_TRAUMA, { amount: 0.12 });

          if (empAlive && emp?.name) {
            this._emit(EVENTS.WORKLINK_CHAT_MSG, {
              speakerId: empKey,
              speakerName: emp.name,
              role: emp.role || 'Employee',
              text: outrageLine,
              tag: 'relic_outrage',
            });
          }

          // Optional synergy with @9 MarketEngine if passed in
          if (simState.marketEngine && typeof simState.marketEngine.applyExternalShock === 'function') {
            simState.marketEngine.applyExternalShock({
              deltaT: 0.08,
              headline: `HEADCOUNT SYNERGY: ${relic.employeeName}'s badge physically revoked`,
              tag: 'RELIC',
            });
          }
          continue;
        }
      }

      // 2) EMPLOYEE INTERACTION — TOUCH BLOODSTAIN (GHOST ECHO + SALVAGE NOTES!)
      if (empAlive && relic.employeeKey !== empKey) {
        const ex = emp.x ?? emp.pos?.x ?? 0;
        const ez = emp.z ?? emp.pos?.z ?? 0;
        const distEmp = Math.hypot(ex - relic.x, ez - relic.z);

        // 2a. First approach (< 3.8m): trigger Holographic Ghost Echo + coworker reaction!
        if (!relic.seenByCurrentEmp && distEmp <= 3.8) {
          relic.seenByCurrentEmp = true;
          relic.ghostReplayTimer = 1.65;
          this.ghostEchoesTriggered += 1;

          const profile = EMPLOYEE_RELIC_PROFILES[relic.employeeKey] || EMPLOYEE_RELIC_PROFILES.emp_01_devon;
          const chatLine = formatTemplate(
            profile.coworkerSawLines[this.ghostEchoesTriggered % profile.coworkerSawLines.length],
            { killerAttack: relic.killerAttackName, victimName: relic.employeeName }
          );

          const echoEv = {
            type: RELIC_EVENTS.GHOST_ECHO,
            relic,
            observerId: empKey,
            observerName: emp.name || 'Employee',
            chatLine,
          };
          frameEvents.push(echoEv);
          this._emit(RELIC_EVENTS.GHOST_ECHO, echoEv);
          this._emit(EVENTS.WORKLINK_CHAT_MSG, {
            speakerId: empKey,
            speakerName: emp.name || 'Employee',
            role: emp.role || 'Employee',
            text: chatLine,
            tag: 'bloodstain_echo',
          });
        }

        // 2b. Standing near badge (< 1.75m while mobile) salvages coworker's notes (0.65s)!
        const canSalvage =
          distEmp <= 1.75 &&
          emp.state !== 'staggered' &&
          emp.state !== 'grabbed' &&
          emp.state !== 'guard_broken' &&
          emp.state !== 'exhausted';

        if (canSalvage) {
          relic.salvageProgress = Math.min(1.0, relic.salvageProgress + safeDt / 0.65);
          if (relic.salvageProgress >= 1.0) {
            relic.status = 'salvaged_by_emp';
            relic.ghostReplayTimer = 0.9;
            this.salvagedCount += 1;

            // Fair tactical boost: +20 Stamina (ZERO HP bloat!) + killer-attack WorkLink intel!
            empStaminaDelta += 20;
            if (typeof emp.stamina === 'number' && typeof emp.maxStamina === 'number') {
              emp.stamina = Math.min(emp.maxStamina, emp.stamina + 20);
            }

            if (worklink && typeof worklink.observeTelegraph === 'function' && relic.killerAttackId) {
              worklink.observeTelegraph(
                {
                  attackId: relic.killerAttackId,
                  attackName: relic.killerAttackName,
                  phase: relic.phaseAtDeath,
                  apparentWindup: 0.50,
                },
                simTime
              );
            }

            const chatLine = formatTemplate(SALVAGE_LINES[this.salvagedCount % SALVAGE_LINES.length], {
              victimName: relic.employeeName,
              killerAttack: relic.killerAttackName,
            });
            const salvageEv = {
              type: RELIC_EVENTS.SALVAGED,
              relic,
              employeeId: empKey,
              employeeName: emp.name || 'Employee',
              staminaGain: 20,
              killerAttackId: relic.killerAttackId,
              chatLine,
            };
            frameEvents.push(salvageEv);
            this._emit(RELIC_EVENTS.SALVAGED, salvageEv);
            this._emit(EVENTS.WORKLINK_CHAT_MSG, {
              speakerId: empKey,
              speakerName: emp.name || 'Employee',
              role: emp.role || 'Employee',
              text: chatLine,
              tag: 'bloodstain_salvage',
            });
          }
        } else {
          relic.salvageProgress = Math.max(0, relic.salvageProgress - safeDt * 0.8);
        }
      }
    }

    return {
      bossHeatDelta,
      bossOverclockDelta,
      empStaminaDelta,
      empAggressionBonus: this._aggressionBoostRemaining > 0 ? 0.10 : 0,
      events: frameEvents,
    };
  }

  /**
   * Called on Gauntlet Victory ("You're the only one here."):
   * Dims untouched badges into haunting emerald floor embers & awards hidden achievements!
   */
  onRunVictory() {
    this.memorialMode = true;
    const untouchedCount = this.relics.filter((r) => r.status === 'active').length;
    const totalCount = this.relics.length;

    this._emit(RELIC_EVENTS.MEMORIAL_MODE, { untouchedCount, totalCount });

    if (totalCount >= 9 && this.revokedCount >= 9) {
      this._emit(EVENTS.ACHIEVEMENT_UNLOCKED, {
        id: 'clean_offboarding',
        title: 'Clean Offboarding',
        desc: 'Personally deactivated every fallen employee badge on the Penthouse floor.',
      });
    } else if (totalCount >= 9 && this.revokedCount === 0) {
      this._emit(EVENTS.ACHIEVEMENT_UNLOCKED, {
        id: 'open_floor_plan',
        title: 'Open Floor Plan',
        desc: 'Cleared the entire call without crushing a single fallen employee badge.',
      });
    }
  }

  /** Spatial caution zones usable by AI or VFX */
  getCautionZones() {
    return this.relics
      .filter((r) => r.status === 'active')
      .map((r) => ({
        id: r.id,
        x: r.x,
        z: r.z,
        radius: r.cautionRadius,
        killerAttackId: r.killerAttackId,
      }));
  }

  getActiveRelics() {
    return this.relics.filter((r) => r.status === 'active');
  }

  getSnapshot() {
    return {
      totalRelics: this.relics.length,
      activeCount: this.relics.filter((r) => r.status === 'active').length,
      revokedCount: this.revokedCount,
      salvagedCount: this.salvagedCount,
      ghostEchoesTriggered: this.ghostEchoesTriggered,
      memorialMode: this.memorialMode,
      relics: this.relics.map((r) => ({
        id: r.id,
        employeeId: r.employeeId,
        employeeName: r.employeeName,
        badgeNumber: r.badgeNumber,
        accentColor: r.accentColor,
        x: r.x,
        z: r.z,
        yaw: r.yaw,
        status: r.status,
        deathPose: r.deathPose,
        ghostReplayTimer: Number(r.ghostReplayTimer.toFixed(2)),
        salvageProgress: Number(r.salvageProgress.toFixed(2)),
        crushFlashTimer: Number(r.crushFlashTimer.toFixed(2)),
      })),
    };
  }

  _emit(type, payload) {
    if (this.eventBus && typeof this.eventBus.emit === 'function') {
      this.eventBus.emit(type, payload);
    }
  }

  dispose() {
    for (const off of this._unsubs) {
      try { off(); } catch (_) { /* noop */ }
    }
    this._unsubs = [];
  }
}

export function createSeveranceRelicDirector(options = {}) {
  return new SeveranceRelicDirector(options);
}

export default SeveranceRelicDirector;
