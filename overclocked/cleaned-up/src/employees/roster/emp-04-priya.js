/**
 * Employee #04: Priya Nair — DevOps / Site Reliability Engineer (2 yrs)
 * File: src/employees/roster/emp-04-priya.js
 * Owner: Session 55 (@employees)
 *
 * Pure headless Native ES Module — ZERO Three.js / DOM / window / document imports.
 * Runs identically in Node.js 24 headless balance sims and the 60Hz browser simulation.
 *
 * Archetype: Mid-Range 1U Server-Rack Halberd Zoner & Predictable Heal-Fisher.
 * Signature Human Flaw:
 *   The moment her HP drops below 56%, her SRE "restore 99.99% uptime" reflex fires:
 *   she drops a Hex Alert Mine between you, retreats to ~10.6m, and chugs her matte-black
 *   99.99% Uptime Thermos (1.70s total, heals +45% HP at 0.85s) even in open sightlines.
 *   Teaches the Boss to read flask retreats and punish heals with lasers, wafers, missiles,
 *   drift flanks, or mine-smashes!
 * Unexpected Interactive Counterplay:
 *   1. Hex Alert Mines auto-link with a glowing cyan Fiber-Optic Tripwire if 2+ are within 6.8m.
 *   2. Any Boss sweep, shockwave, beam, wafer, or missile hitting an Alert Mine SHATTERS it
 *      harmlessly and blasts a SEV-0 Pager Ping to Priya's hip pager -> "ALERT FATIGUE"
 *      (0.85s pager_stun while she reflexively checks her flashing red pager!).
 *   3. Shattering 2+ linked mines within 0.42s triggers "MULTI-REGION OUTAGE"
 *      (1.35s stagger + 30 stamina burn + WorkLink chat panic + achievement hook!).
 *   4. Zero-Downtime Pole Vault: after fair human reaction delay (240ms, ZERO input reading!),
 *      she can pole-vault over low ground shockwaves on her Server Halberd into a heavy slam!
 *   5. ZERO HP bloat across Run 2+/5+ or Acting CEO Nemesis — repeat runs escalate strictly
 *      through tactics (Canary Fake-Heal bait, 3-mine Fiber Mesh, Auto-Failover linked surge).
 */

const ARENA_WALL_RADIUS = 17.6;

/**
 * Centralized Priya combat tuning (100% aligned with notes/soulslike-combat-spec.md).
 */
export const PRIYA_TUNING = {
  mine: {
    armDelay: 0.45,              // sec after toss/drop before mine arms
    duration: 15.0,              // sec before battery expires
    triggerRadius: 1.85,         // m proximity trigger for Boss
    blastRadius: 2.65,           // m detonation AoE
    tripDelay: 0.38,             // sec rapid amber->red strobe before detonation (fair escape!)
    damage: 42,                  // Boss HP damage if mine detonates on Boss
    poiseDamage: 22,             // Boss poise damage on detonation
    linkMaxDist: 6.8,            // m max distance to establish cyan Fiber-Optic Tripwire Link
    tripwireHitRadius: 0.78,     // m Boss distance to fiber line to trip both linked mines
    destroyHitPadding: 0.95,     // m generosity when Boss attacks/shockwaves smash a mine
    maxActiveRun1: 2,
    maxActiveRun2Plus: 3,
    failoverPulseDelay: 0.48,    // Run 5+ linked failover surge delay
    failoverDamage: 30,
  },
  pagerStun: {
    singleDuration: 0.85,        // sec Alert Fatigue stagger on 1 mine smashed
    cascadeDuration: 1.35,       // sec Multi-Region Outage stagger on 2+ mines smashed
    cascadeWindow: 0.42,         // sec window to count multi-mine wipe as cascade
    cascadeStaminaDrain: 30,
    cascadePoiseDamage: 38,
    internalCooldown: 3.0,       // sec anti-stunlock cooldown after pager_stun finishes
  },
  healRitual: {
    retreatTimeout: 0.75,        // sec brisk sprint-back before committing to thermos sip
    minCommitDist: 7.4,          // m minimum distance to commit thermos on Run 1 (visible & snipeable!)
    cooldownAfterComplete: 4.0,  // sec stay offensive after healing before fishing again
    cooldownAfterInterrupt: 2.0, // sec brief flustered window after heal gets interrupted
    fakeHealDuration: 0.36,      // sec crooked no-steam thermos lift (readable bait!)
    fakeHealStaminaCost: 14,
  },
  vault: {
    minRange: 3.6,
    maxRange: 7.8,
    minStamina: 30,
    airborneStart: 0.12,         // sec into windup where she clears low floor shockwaves
    airborneEnd: 0.42,
    triggerChance: 0.56,
  },
};

// Low ground-wave / shockwave attack keywords that Priya can attempt to pole-vault over
// ONLY after her fair 240ms human visual reaction delay (ZERO input reading!).
const VAULTABLE_GROUND_PATTERNS = [
  'quake',
  'table_quake',
  'table-quake',
  'hockey',
  'hockey_stick',
  'hockey-stick',
  'coolant',
  'thermal_floor',
  'thermal-floor',
  'shockwave',
  'floor',
  'wave',
  'ring',
];

// ============================================================================
// PURE GEOMETRY & DETERMINISTIC HELPERS (HEADLESS-SAFE)
// ============================================================================

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function hypot2(dx, dz) {
  return Math.sqrt(dx * dx + dz * dz);
}

/**
 * Shortest distance from point (px, pz) to 2D line segment (ax, az)-(bx, bz).
 */
export function distancePointToSegment2D(px, pz, ax, az, bx, bz) {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const lenSq = vx * vx + vz * vz;
  if (lenSq < 1e-8) return hypot2(px - ax, pz - az);
  const t = clamp((wx * vx + wz * vz) / lenSq, 0, 1);
  const cx = ax + t * vx;
  const cz = az + t * vz;
  return hypot2(px - cx, pz - cz);
}

function clampToArena(x, z, margin = 1.0) {
  const maxR = ARENA_WALL_RADIUS - margin;
  const r = hypot2(x, z);
  if (r <= maxR || r < 1e-6) return { x, z };
  const s = maxR / r;
  return { x: x * s, z: z * s };
}

/**
 * Wall-aware retreat point ~targetDist away from Boss, curving tangentially
 * if straight backward would pin Priya against the circular glass wall.
 */
function computeWallAwareRetreatPoint(empX, empZ, bossX, bossZ, targetDist) {
  const awayX = empX - bossX;
  const awayZ = empZ - bossZ;
  const dist = hypot2(awayX, awayZ) || 1;
  const dirX = awayX / dist;
  const dirZ = awayZ / dist;

  const rawX = bossX + dirX * targetDist;
  const rawZ = bossZ + dirZ * targetDist;
  if (hypot2(rawX, rawZ) <= ARENA_WALL_RADIUS - 1.4) {
    return { x: rawX, z: rawZ };
  }

  const leftX = -dirZ;
  const leftZ = dirX;
  const candA = clampToArena(empX + (dirX * 0.45 + leftX * 0.89) * 5.2, empZ + (dirZ * 0.45 + leftZ * 0.89) * 5.2, 1.5);
  const candB = clampToArena(empX + (dirX * 0.45 - leftX * 0.89) * 5.2, empZ + (dirZ * 0.45 - leftZ * 0.89) * 5.2, 1.5);
  const distA = hypot2(candA.x - bossX, candA.z - bossZ);
  const distB = hypot2(candB.x - bossX, candB.z - bossZ);
  return distA >= distB ? candA : candB;
}

/**
 * Pure collision check: does the Boss's currently active attack or any Boss hazard
 * smash an Alert Mine at (mx, mz)?
 */
export function doesBossAttackHitPoint(mx, mz, worldView, padding = PRIYA_TUNING.mine.destroyHitPadding) {
  const boss = worldView?.boss;
  if (boss?.activeAttack) {
    const atk = boss.activeAttack;
    const elapsed = atk.elapsed ?? 0;
    const windup = atk.windup ?? 0.4;
    const activeEnd = atk.activeEnd ?? (windup + 0.25);
    const stage = String(atk.stage || atk.phase || '').toLowerCase();
    const isInActiveWindow =
      atk.isActive === true ||
      stage === 'active' ||
      (elapsed >= windup && elapsed <= activeEnd);

    if (isInActiveWindow) {
      const ox = atk.dangerOrigin?.x ?? boss.x ?? 0;
      const oz = atk.dangerOrigin?.z ?? boss.z ?? 0;
      const radius = (atk.dangerRadius ?? 3.6) + padding;
      const shape = String(atk.dangerShape || 'circle').toLowerCase();

      if (shape === 'beam' || shape === 'line' || shape === 'rect' || shape === 'charge') {
        const len = atk.dangerLength ?? 14.0;
        const dx = atk.dangerDir?.x ?? Math.sin(boss.yaw || 0);
        const dz = atk.dangerDir?.z ?? Math.cos(boss.yaw || 0);
        const ex = ox + dx * len;
        const ez = oz + dz * len;
        const halfW = (atk.dangerWidth ? atk.dangerWidth * 0.5 : atk.dangerRadius ?? 1.8) + padding;
        if (distancePointToSegment2D(mx, mz, ox, oz, ex, ez) <= halfW) {
          return { hit: true, source: atk.id || 'boss_beam' };
        }
      } else {
        const d = hypot2(mx - ox, mz - oz);
        if (d <= radius) {
          return { hit: true, source: atk.id || 'boss_attack' };
        }
      }
    }
  }

  const hazards = worldView?.hazards;
  if (Array.isArray(hazards)) {
    for (let i = 0; i < hazards.length; i++) {
      const h = hazards[i];
      if (!h || h.owner === 'employee' || h.owner === 'emp_04_priya' || h.owner === 'emp-04-priya') continue;
      if (h.active === false) continue;
      const hr = (h.radius ?? 1.5) + padding;
      const hx = h.x ?? 0;
      const hz = h.z ?? 0;
      if (hypot2(mx - hx, mz - hz) <= hr) {
        return { hit: true, source: h.kind || h.id || 'boss_hazard' };
      }
    }
  }

  return { hit: false, source: null };
}

function isVaultableGroundCue(cue) {
  if (!cue) return false;
  if (cue.isGrab) return false;
  const shape = String(cue.dangerShape || cue.threatShape || '').toLowerCase();
  if (shape === 'ring' || shape === 'shockwave' || shape === 'ground_wave' || shape === 'wave') {
    return true;
  }
  const haystack = `${cue.id || ''} ${cue.name || ''} ${cue.visualFamily || ''} ${cue.category || ''}`.toLowerCase();
  for (let i = 0; i < VAULTABLE_GROUND_PATTERNS.length; i++) {
    if (haystack.includes(VAULTABLE_GROUND_PATTERNS[i])) return true;
  }
  return false;
}

function emit(ctx, event) {
  if (!ctx) return;
  if (typeof ctx.emit === 'function') {
    ctx.emit(event);
  } else if (Array.isArray(ctx.events)) {
    ctx.events.push(event);
  }
}

function nextRand(ctx) {
  if (ctx?.rng && typeof ctx.rng.next === 'function') return ctx.rng.next();
  if (typeof ctx?.rng === 'function') return ctx.rng();
  if (ctx?.brainCtx?.rng && typeof ctx.brainCtx.rng.next === 'function') return ctx.brainCtx.rng.next();
  return 0.5;
}

function pickLine(list, index = 0) {
  if (!Array.isArray(list) || list.length === 0) return '';
  return list[Math.abs(index) % list.length];
}

// ============================================================================
// PRIYA CUSTOM STATE & ALERT MINE / FIBER-TRIPWIRE ENGINE
// ============================================================================

export function createPriyaCustomState(runCount = 1, isActingCeo = false) {
  const isRun2Plus = runCount >= 2 || isActingCeo;
  const isRun5Plus = runCount >= 5;
  return {
    runCount,
    isActingCeo,
    nextMineSeq: 1,
    mines: [],
    tethers: [],
    maxMines: isRun2Plus ? PRIYA_TUNING.mine.maxActiveRun2Plus : PRIYA_TUNING.mine.maxActiveRun1,
    multiRegionFailover: isRun5Plus,
    openerPerimeterPlaced: false,

    // Predictable Heal-Fisher ritual tracking
    healPhase: 'none',              // 'none' | 'retreat'
    healRetreatTimer: 0,
    healCooldown: 0,
    healsCompleted: 0,
    healsPunished: 0,
    fakeHealsUsed: 0,
    maxFakeHeals: isRun5Plus ? 2 : isRun2Plus ? 1 : 0,
    fakeHealActiveTimer: 0,
    fakeHealBaitReady: false,

    // Cascade Pager-Stun ("Alert Fatigue" / "Multi-Region Outage") tracking
    pagerStunTimer: 0,
    pagerStunCooldown: 0,
    recentDestroyedTimes: [],
    totalMinesDestroyed: 0,
    outagesTriggered: 0,

    // Pole-Vault & keep-away pressure tracking
    vaultCooldown: 0,
    mineTossCooldown: isActingCeo ? 2.8 : 1.8,
    isAirborneVault: false,
    phase2Protocol: false,
    passivePressureTimer: 0,
    calloutSeq: 0,
  };
}

function ensureCustomState(empState, ctx) {
  if (!empState.custom || !Array.isArray(empState.custom.mines)) {
    const runCount = ctx?.runCount ?? empState.runCount ?? 1;
    const isActingCeo = Boolean(ctx?.isActingCeo ?? empState.isActingCeo ?? false);
    empState.custom = createPriyaCustomState(runCount, isActingCeo);
  }
  return empState.custom;
}

function rebuildMineTethers(custom, time, ctx) {
  const armed = custom.mines.filter((m) => m.state === 'armed' || m.state === 'tripped');
  const nextTethers = [];

  for (let i = 0; i < armed.length; i++) {
    armed[i].linkedIds = [];
  }

  for (let i = 0; i < armed.length; i++) {
    for (let j = i + 1; j < armed.length; j++) {
      const a = armed[i];
      const b = armed[j];
      const d = hypot2(a.x - b.x, a.z - b.z);
      if (d <= PRIYA_TUNING.mine.linkMaxDist) {
        a.linkedIds.push(b.id);
        b.linkedIds.push(a.id);
        const key = `${a.id}__${b.id}`;
        const existed = custom.tethers.some((t) => t.id === key);
        const tether = {
          id: key,
          aId: a.id,
          bId: b.id,
          ax: a.x,
          az: a.z,
          bx: b.x,
          bz: b.z,
          length: d,
          alertLevel: a.state === 'tripped' || b.state === 'tripped' ? 'crit' : 'armed',
        };
        nextTethers.push(tether);

        if (!existed) {
          emit(ctx, {
            type: 'employee_deploy',
            employeeId: 'emp_04_priya',
            kind: 'fiber_tether',
            id: key,
            from: { x: a.x, y: 0.14, z: a.z },
            to: { x: b.x, y: 0.14, z: b.z },
            time,
          });
        }
      }
    }
  }

  custom.tethers = nextTethers;
}

function spawnAlertMine(empState, custom, x, z, time, ctx, emitWorldSpawn = true) {
  const pos = clampToArena(x, z, 1.3);

  while (custom.mines.length >= custom.maxMines) {
    const oldest = custom.mines.shift();
    if (oldest) {
      emit(ctx, {
        type: 'employee_hazard_expired',
        employeeId: 'emp_04_priya',
        kind: 'alert_mine',
        id: oldest.id,
        x: oldest.x,
        z: oldest.z,
        time,
      });
    }
  }

  const mineId = `priya_mine_${custom.nextMineSeq++}`;
  const mine = {
    id: mineId,
    owner: 'emp_04_priya',
    kind: 'alert_mine',
    x: pos.x,
    z: pos.z,
    createdAt: time,
    armedAt: time + PRIYA_TUNING.mine.armDelay,
    expiresAt: time + PRIYA_TUNING.mine.duration,
    trippedAt: null,
    detonateAt: null,
    state: 'arming',
    triggerRadius: PRIYA_TUNING.mine.triggerRadius,
    blastRadius: PRIYA_TUNING.mine.blastRadius,
    linkedIds: [],
    failoverArmed: false,
  };
  custom.mines.push(mine);
  custom.lastMineAt = time;

  if (emitWorldSpawn) {
    emit(ctx, {
      type: 'world:hazard:spawn',
      id: mine.id,
      kind: 'alert_mine',
      owner: 'employee',
      employeeId: 'emp_04_priya',
      pos: { x: mine.x, y: 0, z: mine.z },
      radius: mine.blastRadius,
      triggerRadius: mine.triggerRadius,
      armDelay: PRIYA_TUNING.mine.armDelay,
      duration: PRIYA_TUNING.mine.duration,
      damage: PRIYA_TUNING.mine.damage,
      poiseDamage: PRIYA_TUNING.mine.poiseDamage,
      time,
    });
  }

  emit(ctx, {
    type: 'employee_deploy',
    employeeId: 'emp_04_priya',
    kind: 'alert_mine',
    id: mine.id,
    x: mine.x,
    y: 0,
    z: mine.z,
    armDelay: PRIYA_TUNING.mine.armDelay,
    triggerRadius: mine.triggerRadius,
    blastRadius: mine.blastRadius,
    duration: PRIYA_TUNING.mine.duration,
    time,
  });

  if (custom.calloutSeq % 2 === 0) {
    emit(ctx, {
      type: 'employee_callout',
      employeeId: 'emp_04_priya',
      slot: 'combat_1',
      text: pickLine(employeeDef.dialogue.minePlantBarks, custom.calloutSeq),
      time,
    });
  }
  custom.calloutSeq++;

  return mine;
}

function triggerPagerStun(empState, custom, isCascade, time, ctx) {
  if (empState.state === 'dead' || empState.state === 'grabbed') return;
  if (custom.pagerStunCooldown > 0 && !isCascade) return;

  const duration = isCascade
    ? PRIYA_TUNING.pagerStun.cascadeDuration
    : PRIYA_TUNING.pagerStun.singleDuration;

  custom.pagerStunTimer = Math.max(custom.pagerStunTimer, duration);
  custom.pagerStunCooldown = duration + PRIYA_TUNING.pagerStun.internalCooldown;

  if (empState.state === 'heal' || empState.state === 'fake_heal') {
    custom.healsPunished++;
    custom.healPhase = 'none';
    custom.healCooldown = PRIYA_TUNING.healRitual.cooldownAfterInterrupt;
  }

  empState.state = 'staggered';
  empState.stateTimer = Math.max(empState.stateTimer || 0, duration);
  empState.vx = 0;
  empState.vz = 0;
  empState.isHealing = false;
  empState.isInvulnerable = false;
  empState.activeAttack = null;
  empState.activeHitbox = null;
  empState.animState = 'pager_stun';
  empState.animTime = 0;
  if (empState.visualFlags) {
    empState.visualFlags.pagerFlash = true;
    empState.visualFlags.customState = 'pager_stun';
  }

  if (isCascade) {
    custom.outagesTriggered++;
    empState.stamina = Math.max(0, (empState.stamina ?? 60) - PRIYA_TUNING.pagerStun.cascadeStaminaDrain);
    empState.poise = Math.max(0, (empState.poise ?? 46) - PRIYA_TUNING.pagerStun.cascadePoiseDamage);

    emit(ctx, {
      type: 'employee:state',
      subtype: 'pager_stun',
      employeeId: 'emp_04_priya',
      employeeName: 'Priya',
      x: empState.x ?? 0,
      z: empState.z ?? 0,
      detail: { cascade: true, duration, label: 'MULTI-REGION OUTAGE' },
    });
    emit(ctx, {
      type: 'employee_callout',
      employeeId: 'emp_04_priya',
      slot: 'exhausted',
      tag: 'multi_region_outage',
      text: 'MULTI-REGION OUTAGE! Both availability zones are down!',
      time,
    });
    emit(ctx, {
      type: 'achievement_progress',
      achievementId: 'multi_region_outage',
      employeeId: 'emp_04_priya',
      value: 1,
      time,
    });
  } else {
    emit(ctx, {
      type: 'employee:state',
      subtype: 'pager_stun',
      employeeId: 'emp_04_priya',
      employeeName: 'Priya',
      x: empState.x ?? 0,
      z: empState.z ?? 0,
      detail: { cascade: false, duration, label: 'ALERT FATIGUE' },
    });
    emit(ctx, {
      type: 'employee_callout',
      employeeId: 'emp_04_priya',
      slot: 'combat_2',
      tag: 'pager_stun',
      text: pickLine(employeeDef.dialogue.pagerStunBarks, custom.totalMinesDestroyed),
      time,
    });
  }

  emit(ctx, {
    type: 'priya_pager_stun',
    employeeId: 'emp_04_priya',
    cascade: isCascade,
    duration,
    time,
  });
}

function stepMineNetwork(empState, custom, worldView, dt, ctx) {
  const time = worldView?.time ?? 0;
  const boss = worldView?.boss;
  const bx = boss?.x ?? 0;
  const bz = boss?.z ?? 0;
  const bossAirborne = (boss?.phase === 2 && (boss?.y ?? 0) > 1.6) || false;

  const destroyedThisTick = [];
  const remaining = [];

  for (let i = 0; i < custom.mines.length; i++) {
    const m = custom.mines[i];

    // 1. Boss attack / shockwave / hazard smashes mine -> harmless shatter + Pager-Stun!
    const hitCheck = doesBossAttackHitPoint(m.x, m.z, worldView);
    if (hitCheck.hit) {
      m.state = 'destroyed';
      custom.totalMinesDestroyed++;
      custom.recentDestroyedTimes.push(time);
      destroyedThisTick.push({ mine: m, source: hitCheck.source });

      emit(ctx, {
        type: 'employee_hazard_destroyed',
        employeeId: 'emp_04_priya',
        kind: 'alert_mine',
        id: m.id,
        x: m.x,
        z: m.z,
        bySource: hitCheck.source,
        wasLinked: m.linkedIds.length > 0,
        time,
      });
      continue;
    }

    // 2. Expiry check
    if (time >= m.expiresAt && m.state !== 'tripped') {
      emit(ctx, {
        type: 'employee_hazard_expired',
        employeeId: 'emp_04_priya',
        kind: 'alert_mine',
        id: m.id,
        x: m.x,
        z: m.z,
        time,
      });
      continue;
    }

    // 3. Arming transition
    if (m.state === 'arming' && time >= m.armedAt) {
      m.state = 'armed';
      emit(ctx, {
        type: 'employee_hazard_armed',
        employeeId: 'emp_04_priya',
        kind: 'alert_mine',
        id: m.id,
        x: m.x,
        z: m.z,
        time,
      });
    }

    // 4. Boss proximity trip check
    if (m.state === 'armed' && boss) {
      const d = hypot2(bx - m.x, bz - m.z);
      if (d <= m.triggerRadius && !bossAirborne) {
        m.state = 'tripped';
        m.trippedAt = time;
        m.detonateAt = time + PRIYA_TUNING.mine.tripDelay;
        emit(ctx, {
          type: 'employee_hazard_tripped',
          employeeId: 'emp_04_priya',
          kind: 'alert_mine',
          id: m.id,
          x: m.x,
          z: m.z,
          detonateAt: m.detonateAt,
          time,
        });
      }
    }

    // 5. Detonation execution
    if (m.state === 'tripped' && m.detonateAt !== null && time >= m.detonateAt) {
      m.state = 'detonated';
      const distBoss = boss ? hypot2(bx - m.x, bz - m.z) : 999;
      const hitBoss = distBoss <= m.blastRadius;

      emit(ctx, {
        type: 'world:hazard:detonate',
        employeeId: 'emp_04_priya',
        owner: 'employee',
        kind: 'alert_mine',
        id: m.id,
        pos: { x: m.x, y: 0, z: m.z },
        x: m.x,
        z: m.z,
        radius: m.blastRadius,
        damage: m.failoverArmed ? PRIYA_TUNING.mine.failoverDamage : PRIYA_TUNING.mine.damage,
        poiseDamage: PRIYA_TUNING.mine.poiseDamage,
        hitBoss,
        time,
      });
      emit(ctx, {
        type: 'employee_hazard_detonate',
        employeeId: 'emp_04_priya',
        kind: 'alert_mine',
        id: m.id,
        x: m.x,
        z: m.z,
        radius: m.blastRadius,
        damage: m.failoverArmed ? PRIYA_TUNING.mine.failoverDamage : PRIYA_TUNING.mine.damage,
        poiseDamage: PRIYA_TUNING.mine.poiseDamage,
        hitBoss,
        time,
      });

      // Run 5+ Multi-Region Failover: linked partner trips on short delay!
      if (custom.multiRegionFailover && m.linkedIds.length > 0) {
        for (let k = 0; k < custom.mines.length; k++) {
          const partner = custom.mines[k];
          if (partner && m.linkedIds.includes(partner.id) && partner.state === 'armed') {
            partner.state = 'tripped';
            partner.trippedAt = time;
            partner.detonateAt = time + PRIYA_TUNING.mine.failoverPulseDelay;
            partner.failoverArmed = true;
            emit(ctx, {
              type: 'employee_hazard_tripped',
              employeeId: 'emp_04_priya',
              kind: 'alert_mine_failover',
              id: partner.id,
              x: partner.x,
              z: partner.z,
              detonateAt: partner.detonateAt,
              time,
            });
          }
        }
      }
      continue;
    }

    remaining.push(m);
  }

  custom.mines = remaining;

  // 6. Check Fiber-Optic Tripwire crossings BEFORE rebuilding links
  if (boss && !bossAirborne && custom.tethers.length > 0) {
    for (let i = 0; i < custom.tethers.length; i++) {
      const t = custom.tethers[i];
      const segDist = distancePointToSegment2D(bx, bz, t.ax, t.az, t.bx, t.bz);
      if (segDist <= PRIYA_TUNING.mine.tripwireHitRadius) {
        for (let j = 0; j < custom.mines.length; j++) {
          const m = custom.mines[j];
          if ((m.id === t.aId || m.id === t.bId) && m.state === 'armed') {
            m.state = 'tripped';
            m.trippedAt = time;
            m.detonateAt = time + PRIYA_TUNING.mine.tripDelay;
            emit(ctx, {
              type: 'employee_hazard_tripped',
              employeeId: 'emp_04_priya',
              kind: 'fiber_tripwire',
              id: m.id,
              tetherId: t.id,
              x: m.x,
              z: m.z,
              detonateAt: m.detonateAt,
              time,
            });
          }
        }
      }
    }
  }

  // 7. Rebuild active cyan Fiber-Optic Tripwire Links between armed mines
  rebuildMineTethers(custom, time, ctx);

  // 8. Prune cascade window & trigger Cascade Pager-Stun if Boss smashed mines!
  custom.recentDestroyedTimes = custom.recentDestroyedTimes.filter(
    (t) => time - t <= PRIYA_TUNING.pagerStun.cascadeWindow
  );

  if (destroyedThisTick.length > 0) {
    const isCascade = custom.recentDestroyedTimes.length >= 2;
    triggerPagerStun(empState, custom, isCascade, time, ctx);
  }
}

// Shared post-perception Boss cue handler (supports both v2 onBossCue & v1 onBossTelegraph)
function handleBossCue(empState, cue, worklink, brainCtx) {
  const ctx = brainCtx || worklink || {};
  const custom = ensureCustomState(empState, ctx);
  if (custom.pagerStunTimer > 0) return null;

  const stamina = empState.stamina ?? 0;
  const dist = ctx?.distToBoss ?? cue?.distToEmployee ?? 5.5;

  // Canary Fake-Heal bait payoff: she baited the laser/lunge and now dodges cleanly!
  if (custom.fakeHealBaitReady && custom.fakeHealActiveTimer > 0) {
    custom.fakeHealBaitReady = false;
    custom.fakeHealActiveTimer = 0;
    if (stamina >= 22) {
      emit(ctx, {
        type: 'employee_callout',
        employeeId: 'emp_04_priya',
        slot: 'combat_2',
        text: 'Canary deployment succeeded—rolling back to staging!',
        time: ctx?.time ?? 0,
      });
      return {
        overrideResponse: 'roll',
        action: 'roll',
        dir: 'lateral',
        direction: 'lateral',
        delay: 0,
        reason: 'priya_fake_heal_punish_dodge',
      };
    }
  }

  // Signature showstopper: queue pole-vault over low ground waves / floor shockwaves!
  // Recorded on custom.pendingVault so evaluateCustomAction dispatches zero_downtime_vault cleanly
  // inside ai-brain.js right before the shockwave arrives!
  if (
    custom.vaultCooldown <= 0 &&
    stamina >= PRIYA_TUNING.vault.minStamina &&
    dist >= PRIYA_TUNING.vault.minRange &&
    dist <= PRIYA_TUNING.vault.maxRange &&
    isVaultableGroundCue(cue) &&
    nextRand(ctx) < PRIYA_TUNING.vault.triggerChance
  ) {
    const now = ctx?.time ?? 0;
    custom.vaultCooldown = 4.6;
    custom.pendingVault = {
      cueKey: cue.key || cue.id || 'shockwave',
      expiresAt: now + 0.45,
    };
    return {
      overrideResponse: 'strafe_dodge',
      action: 'attack',
      attackId: 'zero_downtime_vault',
      delay: 0.25,
      reason: 'priya_pole_vault_over_shockwave',
    };
  }

  return null;
}

// Shared damage handler (supports both v2 onTakeDamage & v1 onTakeHit)
function handleTakeDamage(empState, hitInfo, ctx) {
  const custom = ensureCustomState(empState, ctx);
  const time = ctx?.time ?? 0;

  // Boss called Priya's Canary Fake-Heal bluff -> emit achievement hook!
  if (empState.state === 'fake_heal' || custom.fakeHealActiveTimer > 0) {
    custom.fakeHealBaitReady = false;
    custom.fakeHealActiveTimer = 0;
    emit(ctx, {
      type: 'combat:fake_heal_punished',
      employeeId: 'emp_04_priya',
      time,
    });
    emit(ctx, {
      type: 'worklink:feinted',
      reason: 'bluff_called',
      attackId: hitInfo?.attackId || 'boss_punish',
      attackName: hitInfo?.attackName || 'Boss Punish',
      victimId: 'emp_04_priya',
      victimName: 'Priya',
      text: 'He did NOT bite the canary heal—aborting rollback!',
      time,
    });
  }

  // Caught mid-thermos sip -> celebrate the Boss's textbook Heal-Intercept!
  if (hitInfo?.wasHealing || empState.state === 'heal') {
    custom.healsPunished++;
    custom.healPhase = 'none';
    custom.healCooldown = PRIYA_TUNING.healRitual.cooldownAfterInterrupt;

    emit(ctx, {
      type: 'employee:state',
      subtype: 'heal_cancelled',
      employeeId: 'emp_04_priya',
      employeeName: 'Priya',
      x: empState.x ?? 0,
      z: empState.z ?? 0,
      detail: { healsPunished: custom.healsPunished },
    });
    emit(ctx, {
      type: 'priya_heal_punished',
      employeeId: 'emp_04_priya',
      count: custom.healsPunished,
      time,
    });
    emit(ctx, {
      type: 'employee_callout',
      employeeId: 'emp_04_priya',
      slot: 'combat_2',
      text: pickLine(employeeDef.dialogue.healInterruptBarks, custom.healsPunished),
      time,
    });
  }

  // Taking a heavy hit spikes her SRE uptime anxiety -> trims heal cooldown slightly
  if ((hitInfo?.damage ?? 0) >= 85 && custom.healCooldown > 0.8) {
    custom.healCooldown = 0.8;
  }
}

function handleHazardDestroyed(empState, hazard, ctx) {
  const custom = ensureCustomState(empState, ctx);
  if (!hazard) return;
  const isOurs =
    hazard.owner === 'emp_04_priya' ||
    hazard.owner === 'emp-04-priya' ||
    String(hazard.id || '').startsWith('priya_mine_');
  if (!isOurs) return;

  const time = hazard.time ?? ctx?.time ?? 0;
  const idx = custom.mines.findIndex((m) => m.id === hazard.id);
  if (idx >= 0) {
    custom.mines.splice(idx, 1);
  }
  custom.totalMinesDestroyed++;
  custom.recentDestroyedTimes.push(time);
  custom.recentDestroyedTimes = custom.recentDestroyedTimes.filter(
    (t) => time - t <= PRIYA_TUNING.pagerStun.cascadeWindow
  );
  triggerPagerStun(empState, custom, custom.recentDestroyedTimes.length >= 2, time, ctx);
}

// ============================================================================
// CANONICAL EMPLOYEE DEFINITION (100% synced to @6, @4, @11, @51, @65, @78, @91)
// ============================================================================

export const employeeDef = {
  // === IDENTITY & ROSTER ===
  id: 'emp_04_priya',
  index: 4,
  order: 4,
  isSecret: false,
  secretTrigger: null,
  name: 'Priya',
  fullName: 'Priya Nair',
  role: 'DevOps Engineer',
  title: 'DevOps Engineer',
  department: 'Platform Infrastructure',
  tenure: '2 yrs',
  tenureMonths: 24,
  badgeNumber: '#4091',
  tier: 'mid',
  expectedFlaw: 'heal_fisher',
  forcesPhase2: false,

  // Top-level stat mirrors for dual compatibility with src/contracts/employee.js
  maxHp: 330,
  maxStamina: 100,
  moveSpeed: 5.8,
  sprintSpeed: 8.5,
  flasks: 3,

  // === CORE COMBAT STATS (EXACT notes/soulslike-combat-spec.md Emp #4 numbers!) ===
  stats: {
    maxHp: 330,                 // Exact @6 spec target for #4 Priya (band 290..400)
    maxStamina: 100,            // Exact @6 spec stamina pool
    staminaRegen: 36,           // Aligned with research-player-habits.md (34-40/s)
    staminaRegenDelay: 0.50,
    exhaustedDuration: 1.35,    // Exact @6 exhaustion panting window
    poise: 46,
    moveSpeed: 5.8,
    sprintSpeed: 8.5,
    sprintStaminaPerSec: 18,
    radius: 0.50,
    flasks: 3,                  // Matte-black 99.99% Uptime Thermos (exact @6 target: 3)
    flaskHealFraction: 0.45,    // Exact @6 spec: +45% maxHp
    flaskHealAmount: 149,       // Math.round(330 * 0.45)
    flaskDuration: 1.70,        // Exact @6/@4 spec: 1.70s total, interruptible!
    flaskHealAt: 0.50,          // Exact @6/@4 spec: heals at 0.85s (0.50 * 1.70s)!
  },

  // === DEFENSE (Medium Roll — exact @8/@51 spec!) ===
  defense: {
    rollClass: 'medium',        // 0.35s i-frames + 0.27s vulnerable tail
    rollSpeed: 10.6,
    rollDuration: 0.64,
    rollIFramesStart: 0.02,
    rollIFramesEnd: 0.37,
    rollRecovery: 0.27,
    rollStaminaCost: 22,        // Exact @6 roll stamina cost
    canBlock: false,            // Halberd/mine zoner — relies on spacing, mines, rolls, and pole-vault
    blockDamageMult: 0.40,
    blockStaminaMult: 0.90,
    guardBreakDuration: 1.60,
    guardBreakDamageMult: 1.50,
    canParry: false,
    parryWindup: 0.14,
    parryActive: 0.16,
    parryRecovery: 0.44,
    parryStaminaCost: 20,
    canBlink: false,
  },

  // === HUMAN-LIKE AI PSYCHOLOGY (STRICT ZERO INPUT READING — exact @6/@4/@51!) ===
  ai: {
    skillTier: 4,
    reactionDelayMs: 240,       // Exact @6 spec for #4 Priya: 240ms (NEVER < 120ms!)
    reactionDelaySec: 0.24,     // Alias for src/contracts/employee.js & spec-auditor.mjs
    perceptionDelay: 0.24,      // Alias for ai-brain.js
    reactionJitterMs: 25,       // Natural ±25ms human timing variance
    timingErrorStd: 0.10,       // Tightens cleanly with WorkLink intel
    naiveWindupGuess: 0.48,     // Still roll-catchable by unseen delayed Boss swings!
    delayReadSkill: 0.42,
    dodgeAccuracy: 0.64,
    delayVulnerability: 0.56,
    backRollBias: 0.38,
    strafeDodgeSkill: 0.30,
    staminaReserve: 0.15,       // Exact @6 spec: 15% stamina reserve
    panicRollChance: 0.22,
    panicRollTendency: 0.22,
    greedFactor: 0.32,          // Disciplined 1-2 hit punishes (contrasts Chloe's 4-hit greed!)
    greedTendency: 0.32,
    maxPunishHits: 2,
    preferredRange: 5.6,        // Halberd poke + Alert Mine perimeter spacing
    activeEdgeRange: 6.8,
    healThreshold: 0.66,        // SIGNATURE FLAW: retreats early (<66% HP, after 1 big hit!) to protect 99.99% uptime
    healSafeDist: 9.0,          // Drops mine + sprints to ~9.0m before sipping
    healDiscipline: 0.24,       // SIGNATURE FLAW: heals predictably in neutral behind her mine!
    fakeHealChance: 0.0,        // 0.0 on Run 1; unlocks dynamically after 2 heal-punishes OR Run 2+
    blockTendency: 0.0,
    parryTendency: 0.0,
    parrySkill: 0.0,
    grabBaitTendency: 0.0,
    oneTrickBias: 0.14,
    callLearnWeight: 0.45,      // Exact @6 spec: 0.45 WorkLink call learning
    learningWeight: 0.45,
    learningRate: 0.45,
    feintSusceptibility: 0.58,
    oodSensitivity: 0.18,
    openingObserveSec: 1.2,     // Measures Boss spacing briefly like a real mid-tier player
    phase2ShockSec: 1.30,
    phase2ShockDuration: 1.30,
    aggression: 0.56,
    flankBias: 0.58,
    antiPassiveRate: 1.15,      // Pushes passive Bosses with Canary Mines + Pole-Vault!
    primaryFlaw: 'heal_fisher',
  },

  // === HERO MOVESET: 1U SERVER-RACK HALBERD + HEX ALERT MINES ===
  // Damage strictly aligned to notes/soulslike-combat-spec.md (Light 24-32, Heavy 60-78)!
  attacks: [
    {
      id: 'rack_rail_poke',
      name: 'Rack-Rail Thrust',
      kind: 'light',
      minRange: 1.4,
      maxRange: 4.3,
      windup: 0.28,
      active: 0.13,
      recovery: 0.34,
      damage: 26,               // Spec Light: 24-32
      poiseDamage: 10,
      staminaCost: 14,
      lungeSpeed: 3.4,
      hitArc: 0.75,
      hitRange: 4.4,
      cooldown: 0.60,
      hyperArmor: false,
      chainTo: ['hotfix_cleave'],
      animState: 'attack_light',
      projectile: null,
      deployable: null,
    },
    {
      id: 'hotfix_cleave',
      name: 'Hotfix Cross-Slash',
      kind: 'light',
      minRange: 0.0,
      maxRange: 3.8,
      windup: 0.28,
      active: 0.15,
      recovery: 0.38,
      damage: 30,               // Spec Light: 24-32
      poiseDamage: 12,
      staminaCost: 16,
      lungeSpeed: 2.2,
      hitArc: 2.1,
      hitRange: 3.9,
      cooldown: 0.85,
      hyperArmor: false,
      chainTo: ['cable_sweep_disengage'],
      animState: 'attack_heavy',
      projectile: null,
      deployable: null,
    },
    {
      id: 'cable_sweep_disengage',
      name: 'Rollback Sweep + Mine Drop',
      kind: 'deploy',
      minRange: 0.0,
      maxRange: 4.4,
      windup: 0.34,
      active: 0.14,
      recovery: 0.40,
      damage: 24,               // Spec Light: 24-32
      poiseDamage: 10,
      staminaCost: 22,
      lungeSpeed: -5.8,         // Jumps backward while slashing & dropping Alert Mine at takeoff!
      hitArc: 2.5,
      hitRange: 4.0,
      cooldown: 3.4,
      hyperArmor: false,
      chainTo: [],
      animState: 'mine_toss',
      projectile: null,
      deployable: {
        kind: 'alert_mine',
        radius: PRIYA_TUNING.mine.blastRadius,
        triggerRadius: PRIYA_TUNING.mine.triggerRadius,
        armDelay: PRIYA_TUNING.mine.armDelay,
        duration: PRIYA_TUNING.mine.duration,
        maxActive: PRIYA_TUNING.mine.maxActiveRun1,
        damage: PRIYA_TUNING.mine.damage,
        linkRange: PRIYA_TUNING.mine.linkMaxDist,
        offsetForward: 0.4,
      },
    },
    {
      id: 'canary_mine_toss',
      name: 'Deploy Canary Mine',
      kind: 'deploy',
      minRange: 4.6,
      maxRange: 12.0,
      windup: 0.34,
      active: 0.10,
      recovery: 0.36,
      damage: 0,
      poiseDamage: 0,
      staminaCost: 16,
      lungeSpeed: -1.2,
      hitArc: 0.6,
      hitRange: 0.0,
      cooldown: 4.2,
      hyperArmor: false,
      chainTo: [],
      animState: 'mine_toss',
      projectile: null,
      deployable: {
        kind: 'alert_mine',
        radius: PRIYA_TUNING.mine.blastRadius,
        triggerRadius: PRIYA_TUNING.mine.triggerRadius,
        armDelay: PRIYA_TUNING.mine.armDelay,
        duration: PRIYA_TUNING.mine.duration,
        maxActive: PRIYA_TUNING.mine.maxActiveRun1,
        damage: PRIYA_TUNING.mine.damage,
        linkRange: PRIYA_TUNING.mine.linkMaxDist,
        offsetForward: 3.9,
      },
    },
    {
      id: 'zero_downtime_vault',
      name: 'Zero-Downtime Pole Vault',
      kind: 'heavy',
      minRange: 3.6,
      maxRange: 7.8,
      windup: 0.52,             // Spec Heavy startup (~0.55s)
      active: 0.18,
      recovery: 0.50,           // Clean punishable landing recovery if Boss delays or pivots!
      damage: 66,               // Exact Spec Heavy: 60-78
      poiseDamage: 26,          // Exact Spec Heavy poise: 26
      staminaCost: 26,          // Exact Spec Heavy stamina: 26
      lungeSpeed: 10.6,         // Vaults cleanly over low shockwaves into overhead blade slam!
      hitArc: 1.5,
      hitRange: 3.4,
      cooldown: 4.6,
      hyperArmor: false,
      chainTo: [],
      animState: 'vault_slam',
      airborneWindow: [PRIYA_TUNING.vault.airborneStart, PRIYA_TUNING.vault.airborneEnd],
      projectile: null,
      deployable: null,
    },
    {
      id: 'fiber_ping_bolt',
      name: 'Fiber-Optic Ping Bolt',
      kind: 'ranged',
      minRange: 7.5,
      maxRange: 15.0,
      windup: 0.34,
      active: 0.12,
      recovery: 0.38,
      damage: 28,               // Spec Light: 24-32 (punishes passive keep-away Bosses!)
      poiseDamage: 12,
      staminaCost: 16,
      lungeSpeed: 0.0,
      hitArc: 0.5,
      hitRange: 15.0,
      cooldown: 3.2,
      hyperArmor: false,
      chainTo: [],
      animState: 'mine_toss',
      projectile: {
        kind: 'fiber_ping_bolt',
        speed: 20.0,
        radius: 0.44,
        lifetime: 1.4,
        damage: 28,
        poiseDamage: 12,
        color: '#00e5ff',
      },
      deployable: null,
    },
  ],

  // === RUN 2+ ESCALATION / ALT BUILDS (STRICT ZERO HP BLOAT — pure tactical mastery!) ===
  runOverrides: {
    2: {
      buildName: 'Canary Rollback',
      note: 'Upgrades to 3 linked Alert Mines + unlocks 1 Canary Fake-Heal bait if Boss punishes her thermos.',
      aiPatch: {
        reactionDelayMs: 215,
        reactionDelaySec: 0.215,
        perceptionDelay: 0.215,
        delayReadSkill: 0.54,
        healDiscipline: 0.38,
        fakeHealChance: 0.38,
        callLearnWeight: 0.58,
        learningWeight: 0.58,
      },
      statsPatch: {
        staminaRegen: 38,
      },
      extraAttacks: [],
    },
    5: {
      buildName: 'Multi-Region Chaos',
      note: '4 Thermos charges, 3 mines with Auto-Failover linked surge, Failover Arc Surge slam, tighter recovery heals.',
      aiPatch: {
        reactionDelayMs: 190,
        reactionDelaySec: 0.19,
        perceptionDelay: 0.19,
        delayReadSkill: 0.66,
        healDiscipline: 0.56,
        fakeHealChance: 0.48,
        callLearnWeight: 0.72,
        learningWeight: 0.72,
        aggression: 0.64,
      },
      statsPatch: {
        staminaRegen: 40,
        flasks: 4,
      },
      extraAttacks: [
        {
          id: 'failover_arc_surge',
          name: 'Failover Arc Surge',
          kind: 'special',
          minRange: 2.2,
          maxRange: 5.8,
          windup: 0.48,
          active: 0.16,
          recovery: 0.46,
          damage: 62,
          poiseDamage: 24,
          staminaCost: 26,
          lungeSpeed: 4.5,
          hitArc: 2.4,
          hitRange: 4.8,
          cooldown: 5.5,
          hyperArmor: false,
          chainTo: [],
          animState: 'attack_heavy',
          projectile: null,
          deployable: null,
        },
      ],
    },
  },

  // === ACTING CEO NEMESIS OVERRIDE (ZERO HP bloat — tactical opener + faster reads!) ===
  actingCeoOverride: {
    title: 'Acting CEO (Former DevOps)',
    hpMult: 1.0,
    statsPatch: {
      flasks: 4,
    },
    aiPatch: {
      reactionDelayMs: 205,
      reactionDelaySec: 0.205,
      perceptionDelay: 0.205,
      healDiscipline: 0.48,
      fakeHealChance: 0.42,
      aggression: 0.66,
    },
    introLine: 'I ran this company for forty-eight hours. Zero incidents, four-day week, stock up twelve percent. You are not getting the chair back.',
  },

  // === VISUAL SPEC (100% synced with notes/employee-appearance-bible.md @65) ===
  visual: {
    archetype: 'devops',
    height: 1.70,
    heightScale: 0.97,
    build: 'athletic',
    outfitStyle: 'sre_hoodie_cargo_pager',
    primaryColor: '#282c34',
    accentColor: '#00e5a0',
    hairColor: '#15161a',
    weaponType: 'server_halberd',
    offhandType: 'alert_mine_puck',
    palette: {
      primary: '#282c34',       // Charcoal SRE hoodie
      secondary: '#333a42',     // Slate cargo pants
      accent: '#00e5a0',        // Emerald SRE // ON-CALL trim & cyan fiber LEDs
      skin: '#8d5b3e',
      hair: '#15161a',          // Jet-black high ponytail/bun
      pagerLed: '#ff3b30',      // Flashing SEV-0 red hip pager strobe
    },
    outfit: 'sre_hoodie_cargo_pager',
    headgear: 'neck_headset',
    lanyardText: 'SRE // ON-CALL',
    weaponModel: 'server_rack_halberd',
    offhandModel: 'alert_mine_puck',
    flaskModel: 'uptime_thermos',
    customStates: ['mine_toss', 'vault_slam', 'pager_stun', 'fake_heal'],
  },

  // === DIALOGUE & WORKLINK CALLOUTS (100% synced with @78 & @91, safe corporate satire only!) ===
  dialogue: {
    voiceActor: 'sarah',
    entrance: 'I kept your KeyPulse demo cluster alive at three A M. Now I am taking it down.',
    elevatorIntro: [
      'I kept your KeyPulse demo cluster alive at three A M. Now I am taking it down.',
      'Ticket opened: SEV-zero executive outage. Assigned to me.',
    ],
    actingCeoIntro: [
      'I ran this company for forty-eight hours. Zero incidents, four-day week, stock up twelve percent. You are not getting the chair back.',
    ],
    combatBarks: [
      'Deploying to production. No rollback.',
      'Alert threshold armed.',
      'Your VGX-7200 rack only stayed online because of my cron jobs.',
    ],
    callReaction: [
      'Did he just terminate the entire platform team mid-deploy?!',
      'Nobody touch production. Actually—no, let it burn.',
    ],
    minePlantBarks: [
      'Deploying to production. No rollback.',
      'Alert threshold armed.',
      'Rate-limiting ingress traffic.',
    ],
    pagerStunBarks: [
      'Who paged me?! I do not even work here anymore!',
      'Wait—that alert is from my own node!',
      'Not the hip pager—I muted that channel!',
    ],
    healInterruptBarks: [
      'Hotfix interrupted—rolling back!',
      'Hey! That was a scheduled maintenance window!',
    ],
    worklinkLearnLines: {
      spam: [
        'Logging pattern: {attackName} repeated. Updating runbook—strafe wide!',
        'He is hammering {attackName} on a loop. Rate-limit that lane.',
      ],
      delay: [
        'Latency spike on {attackName}—hold your dodge half a beat!',
      ],
      grab: [
        'Close-range grab detected. Drop a mine before he drifts in.',
      ],
      healPunish: [
        'Careful—he tracks thermos sips from across the room. Bait him first!',
      ],
      feinted: [
        'Wait—he released early?! That timing was not in the logs!',
      ],
      ood: [
        'Unlogged attack signature—updating incident runbook!',
      ],
    },
    learningCallout: 'Logging pattern: watch the delay on that windup, he repeats the same timing!',
    phase2Reaction: 'Thermal runaway on main node—that is NOT in the runbook!',
    phase2Shock: [
      'Thermal runaway on main node—that is NOT in the runbook!',
      'Six cooling fans?! Where is he drawing one thousand watts from?!',
    ],
    exhaustedBark: [
      'Memory leak... need cold brew...',
      'Throttling... stamina at zero...',
    ],
    healLine: 'Quick hotfix—do not touch anything.',
    healBark: [
      'Quick hotfix—do not touch anything.',
      'Spinning up a healthy replica.',
    ],
    eliminatedLine: 'Paging... literally nobody... uptime... zero...',
    defeated: [
      'Paging... literally nobody... uptime... zero...',
    ],
    defeatBossLine: 'All-hands update: effective immediately, no Friday deploys, on-call rotation is now executive-only, and we are migrating off proprietary silicon by Monday. Meeting adjourned.',
    chairTakeover: [
      'All-hands update: effective immediately, no Friday deploys, on-call rotation is now executive-only, and we are migrating off proprietary silicon by Monday. Meeting adjourned.',
    ],
  },

  // === PURE-SIM CUSTOM HOOKS (consumed by @51 ai-brain.js — zero DOM/Three!) ===
  hooks: {
    onInit(empState, ctx) {
      const runCount = ctx?.runCount ?? empState.runCount ?? 1;
      const isActingCeo = Boolean(ctx?.isActingCeo ?? empState.isActingCeo ?? false);
      empState.custom = createPriyaCustomState(runCount, isActingCeo);
      empState.visualFlags = {
        ...(empState.visualFlags || {}),
        exhausted: false,
        healing: false,
        healProgress: 0,
        fakeHealBait: false,
        pagerFlash: false,
        speedGhosts: false,
        phase2Shock: false,
        customState: null,
        mineCount: 0,
        tetherCount: 0,
        mines: [],
        tethers: [],
        vaultAirborne: false,
      };
    },

    onUpdate(empState, worldView, dt, ctx) {
      const custom = ensureCustomState(empState, ctx);
      const time = worldView?.time ?? 0;

      // Acting CEO Nemesis opener: deploys an immediate twin Fiber-Tripwire perimeter!
      if (custom.isActingCeo && !custom.openerPerimeterPlaced && empState.state !== 'intro' && empState.state !== 'dead') {
        custom.openerPerimeterPlaced = true;
        spawnAlertMine(empState, custom, (empState.x ?? 0) - 2.4, (empState.z ?? 6) - 2.6, time, ctx);
        spawnAlertMine(empState, custom, (empState.x ?? 0) + 2.4, (empState.z ?? 6) - 2.6, time, ctx);
      }

      if (custom.healCooldown > 0) custom.healCooldown = Math.max(0, custom.healCooldown - dt);
      if (custom.pagerStunCooldown > 0) custom.pagerStunCooldown = Math.max(0, custom.pagerStunCooldown - dt);
      if (custom.vaultCooldown > 0) custom.vaultCooldown = Math.max(0, custom.vaultCooldown - dt);
      if (custom.mineTossCooldown > 0) custom.mineTossCooldown = Math.max(0, custom.mineTossCooldown - dt);
      if (custom.fakeHealActiveTimer > 0) {
        custom.fakeHealActiveTimer = Math.max(0, custom.fakeHealActiveTimer - dt);
      }

      // Active Pager-Stun timer (Priya checks flashing red hip pager -> clean Boss punish window!)
      if (custom.pagerStunTimer > 0) {
        custom.pagerStunTimer = Math.max(0, custom.pagerStunTimer - dt);
        empState.animState = 'pager_stun';
        if (custom.pagerStunTimer <= 0 && empState.state === 'staggered') {
          empState.state = 'idle';
          empState.animState = 'idle';
        }
      }

      // Airborne check during Zero-Downtime Pole Vault (clears low ground shockwaves!)
      const activeAtk = empState.activeAttack;
      let vaultAirborne = false;
      if (empState.state === 'attack' && activeAtk && (activeAtk.id === 'zero_downtime_vault' || activeAtk === 'zero_downtime_vault')) {
        const elapsed = empState.moveElapsed ?? activeAtk.elapsed ?? empState.animTime ?? 0;
        if (elapsed >= PRIYA_TUNING.vault.airborneStart && elapsed <= PRIYA_TUNING.vault.airborneEnd) {
          vaultAirborne = true;
          empState.y = Math.sin(((elapsed - PRIYA_TUNING.vault.airborneStart) / (PRIYA_TUNING.vault.airborneEnd - PRIYA_TUNING.vault.airborneStart)) * Math.PI) * 1.45;
          empState.isInvulnerable = true;
        } else {
          empState.y = 0;
          if (empState.state === 'attack') empState.isInvulnerable = false;
        }
      } else if (empState.y > 0) {
        empState.y = 0;
      }
      custom.isAirborneVault = vaultAirborne;

      // Clear expired pending vault trigger
      if (custom.pendingVault && time > custom.pendingVault.expiresAt) {
        custom.pendingVault = null;
      }

      // Every throw one sees leaves a mine one sees: the general brain may pick these two moves by itself.
      if (activeAtk && (activeAtk.id === 'canary_mine_toss' || activeAtk.id === 'cable_sweep_disengage')) {
        const elapsed = empState.moveElapsed ?? 0;
        if (elapsed < (custom.tossElapsed ?? 99)) custom.tossDone = false;
        custom.tossElapsed = elapsed;
        if (!custom.tossDone && elapsed >= (activeAtk.windup ?? 0.34)) {
          custom.tossDone = true;
          if (time - (custom.lastMineAt ?? -99) > (activeAtk.windup ?? 0.34) + 0.3) {
            spawnAlertMine(empState, custom, empState.x + Math.sin(empState.yaw ?? 0) * 1.4, empState.z + Math.cos(empState.yaw ?? 0) * 1.4, time, ctx, false);
          }
        }
      } else {
        custom.tossElapsed = 99;
      }

      // Step the live Hex Alert Mine Network + Fiber Tripwires + Boss Mine-Smash Pager-Stun!
      stepMineNetwork(empState, custom, worldView, dt, ctx);

      if (custom.healPhase === 'retreat') {
        custom.healRetreatTimer += dt;
      }

      if ((worldView?.boss?.passiveTimer ?? 0) > 1.8) {
        custom.passivePressureTimer += dt;
      } else {
        custom.passivePressureTimer = 0;
      }

      const customState =
        custom.pagerStunTimer > 0
          ? 'pager_stun'
          : vaultAirborne
            ? 'vault_slam'
            : empState.animState === 'mine_toss'
              ? 'mine_toss'
              : null;

      // Keep canonical v2 visualFlags 100% populated for @65 visual-rig.js & QA
      empState.visualFlags = {
        ...(empState.visualFlags || {}),
        exhausted: empState.state === 'exhausted' || Boolean(empState.isExhausted),
        healing: empState.state === 'heal' || Boolean(empState.isHealing),
        fakeHealBait: empState.state === 'fake_heal' || custom.fakeHealActiveTimer > 0,
        fakeHealFeint: empState.state === 'fake_heal' || custom.fakeHealActiveTimer > 0,
        pagerFlash: custom.pagerStunTimer > 0,
        speedGhosts: empState.state === 'roll' || vaultAirborne,
        phase2Shock: empState.state === 'phase2_shock',
        customState,
        mineCount: custom.mines.length,
        tetherCount: custom.tethers.length,
        mines: custom.mines.map((m) => ({
          id: m.id,
          x: m.x,
          z: m.z,
          state: m.state,
          radius: m.triggerRadius,
          blastRadius: m.blastRadius,
        })),
        tethers: custom.tethers.map((t) => ({
          id: t.id,
          ax: t.ax,
          az: t.az,
          bx: t.bx,
          bz: t.bz,
          alertLevel: t.alertLevel,
        })),
        vaultAirborne,
      };
    },

    /**
     * Core tactical brain override for Priya's iconic human-like behaviors:
     *   1. Textbook Predictable Heal-Fisher ritual (Mine Drop -> Wall-Aware Backdash -> Thermos!)
     *   2. Tactical Canary Mine linking (forms glowing cyan Fiber Tripwires & punishes passive Boss)
     *   3. Dynamic Canary Fake-Heal bait (ONLY once Boss punished her heal, or on Run 2+)
     */
    evaluateCustomAction(empState, worldView, brainCtx) {
      const custom = ensureCustomState(empState, brainCtx);
      const time = worldView?.time ?? 0;

      if (
        custom.pagerStunTimer > 0 ||
        empState.state === 'dead' ||
        empState.state === 'grabbed' ||
        empState.state === 'staggered' ||
        empState.state === 'exhausted' ||
        empState.state === 'phase2_shock'
      ) {
        return null;
      }

      const boss = worldView?.boss;
      if (!boss) return null;

      const dx = boss.x - empState.x;
      const dz = boss.z - empState.z;
      const dist = hypot2(dx, dz);
      const hpRatio = empState.maxHp > 0 ? empState.hp / empState.maxHp : 1;
      const flasks = empState.flasks ?? 0;
      const stamina = empState.stamina ?? 0;
      const healThreshold = empState.ai?.healThreshold ?? employeeDef.ai.healThreshold;

      // --- 0. EXECUTE QUEUED ZERO-DOWNTIME POLE VAULT OVER GROUND SHOCKWAVE ---
      if (custom.pendingVault && time <= custom.pendingVault.expiresAt && stamina >= PRIYA_TUNING.vault.minStamina) {
        custom.pendingVault = null;
        return {
          type: 'attack',
          action: 'attack',
          attackId: 'zero_downtime_vault',
          reason: 'priya_pole_vault_over_shockwave',
        };
      }

      // --- 1. PREDICTABLE HEAL-FISHER RITUAL ---
      if (flasks > 0 && hpRatio < healThreshold && custom.healCooldown <= 0) {
        // Step A: If Boss is right in her face (<5.0m), drop defensive Alert Mine while back-sweeping!
        if (
          custom.healPhase === 'none' &&
          dist < 5.0 &&
          custom.mines.length < custom.maxMines &&
          stamina >= 32
        ) {
          custom.healPhase = 'retreat';
          custom.healRetreatTimer = 0;
          const dirX = dist > 0.01 ? dx / dist : 0;
          const dirZ = dist > 0.01 ? dz / dist : 1;
          custom.pendingMinePos = { x: empState.x + dirX * 1.1, z: empState.z + dirZ * 1.1 };
          spawnAlertMine(empState, custom, custom.pendingMinePos.x, custom.pendingMinePos.z, time, brainCtx, false);
          return {
            type: 'attack',
            action: 'attack',
            attackId: 'cable_sweep_disengage',
            reason: 'priya_heal_setup_mine',
          };
        }

        // Step B: Wall-aware retreat toward safe heal range (curves away from glass wall, preserves roll stamina!)
        const targetDist = empState.ai?.healSafeDist ?? employeeDef.ai.healSafeDist;
        const reachedSafeDist = dist >= PRIYA_TUNING.healRitual.minCommitDist;
        const timedOutRetreat = custom.healRetreatTimer >= PRIYA_TUNING.healRitual.retreatTimeout;

        if (!reachedSafeDist && !timedOutRetreat) {
          custom.healPhase = 'retreat';
          const retreatPos = computeWallAwareRetreatPoint(empState.x, empState.z, boss.x, boss.z, targetDist);
          const rx = retreatPos.x - empState.x;
          const rz = retreatPos.z - empState.z;
          const rLen = hypot2(rx, rz) || 1;
          const canSprint = stamina > 38;
          const speed = canSprint ? employeeDef.stats.sprintSpeed : employeeDef.stats.moveSpeed;
          return {
            type: 'hold_pose',
            action: 'retreat',
            state: 'retreat',
            animState: canSprint ? 'sprint_retreat' : 'jog',
            moveX: (rx / rLen) * speed,
            moveZ: (rz / rLen) * speed,
            targetX: retreatPos.x,
            targetZ: retreatPos.z,
            sprint: canSprint,
            faceBoss: true,
            reason: 'priya_heal_fish_retreat',
          };
        }

        // Step C: Commit heal OR readable Canary Fake-Heal bait (if unlocked!)
        const worklinkHealPunish = worldView?.worklinkMemory?.healPunishRate ?? 0;
        const canFakeHeal =
          custom.fakeHealsUsed < custom.maxFakeHeals ||
          (custom.healsPunished >= 2 && custom.fakeHealsUsed < 1);
        const shouldFakeHeal =
          canFakeHeal &&
          (custom.healsPunished >= 1 || worklinkHealPunish >= 0.45) &&
          !boss.isRecovering &&
          stamina >= 40 &&
          nextRand(brainCtx) < Math.max(0.45, empState.ai?.fakeHealChance ?? 0);

        if (shouldFakeHeal) {
          custom.fakeHealsUsed++;
          custom.fakeHealActiveTimer = PRIYA_TUNING.healRitual.fakeHealDuration;
          custom.fakeHealBaitReady = true;
          custom.healPhase = 'none';
          custom.healRetreatTimer = 0;
          custom.healCooldown = 1.1;
          emit(brainCtx, {
            type: 'employee:state',
            subtype: 'fake_heal_bait',
            employeeId: 'emp_04_priya',
            employeeName: 'Priya',
            x: empState.x ?? 0,
            z: empState.z ?? 0,
            detail: { duration: PRIYA_TUNING.healRitual.fakeHealDuration },
          });
          return {
            type: 'fake_heal',
            action: 'fake_heal',
            duration: PRIYA_TUNING.healRitual.fakeHealDuration,
            staminaCost: PRIYA_TUNING.healRitual.fakeHealStaminaCost,
            reason: 'priya_canary_fake_heal',
          };
        }

        // Textbook Run 1 flaw: commits to 1.70s thermos sip right behind her mine (snipeable!)
        custom.healPhase = 'none';
        custom.healRetreatTimer = 0;
        custom.healCooldown = PRIYA_TUNING.healRitual.cooldownAfterComplete;
        return {
          type: 'heal',
          action: 'heal',
          reason: 'priya_predictable_thermos_heal',
        };
      } else if (hpRatio >= healThreshold) {
        custom.healPhase = 'none';
        custom.healRetreatTimer = 0;
      }

      // --- 2. TACTICAL MINE LINKING & ANTI-KEEP-AWAY PRESSURE ---
      if (
        custom.mineTossCooldown <= 0 &&
        custom.mines.length < custom.maxMines &&
        stamina >= 30 &&
        dist >= 4.8 &&
        dist <= 13.5 &&
        !boss.isRecovering
      ) {
        const wantsLink = custom.mines.length === 1;
        const bossCamping = (boss.passiveTimer ?? 0) > 1.6 || dist > 8.8;
        if (wantsLink || bossCamping || nextRand(brainCtx) < 0.22) {
          custom.mineTossCooldown = custom.phase2Protocol ? 3.4 : 4.4;
          const dirX = dist > 0.01 ? dx / dist : 0;
          const dirZ = dist > 0.01 ? dz / dist : 1;
          let tx = empState.x + dirX * Math.min(4.2, dist * 0.52);
          let tz = empState.z + dirZ * Math.min(4.2, dist * 0.52);
          if (wantsLink) {
            const m0 = custom.mines[0];
            const perpX = -dirZ;
            const perpZ = dirX;
            const side = nextRand(brainCtx) < 0.5 ? 1 : -1;
            tx = m0.x + perpX * side * 4.4 + dirX * 0.8;
            tz = m0.z + perpZ * side * 4.4 + dirZ * 0.8;
          }
          spawnAlertMine(empState, custom, tx, tz, time, brainCtx, false);
          return {
            type: 'attack',
            action: 'attack',
            attackId: 'canary_mine_toss',
            reason: wantsLink ? 'priya_link_fiber_tripwire' : 'priya_zone_mine_toss',
          };
        }
      }

      // --- 3. ANTI-KEEP-AWAY GAP CLOSER (Zero-Downtime Pole Vault!) ---
      if (
        custom.vaultCooldown <= 0 &&
        custom.passivePressureTimer > 1.4 &&
        dist >= PRIYA_TUNING.vault.minRange &&
        dist <= PRIYA_TUNING.vault.maxRange &&
        stamina >= PRIYA_TUNING.vault.minStamina
      ) {
        custom.vaultCooldown = 4.6;
        return {
          type: 'attack',
          action: 'attack',
          attackId: 'zero_downtime_vault',
          reason: 'priya_anti_keepaway_vault',
        };
      }

      return null;
    },

    // v2 canonical hook + v1 alias
    onBossCue: handleBossCue,
    onBossTelegraph(empState, telegraph, brainCtx) {
      return handleBossCue(empState, telegraph, null, brainCtx);
    },

    // One name only: the brain calls onTakeDamage AND onTakeHit for every hit, she would react twice.
    onTakeDamage: handleTakeDamage,

    // v2 canonical hook + v1 alias
    onDealDamage(empState, hitInfo, ctx) {
      const custom = ensureCustomState(empState, ctx);
      if (hitInfo?.attackId === 'cable_sweep_disengage' && custom.mines.length === 0) {
        spawnAlertMine(empState, custom, empState.x, empState.z, ctx?.time ?? 0, ctx);
      }
    },
    onDealHit(empState, hitInfo, ctx) {
      const custom = ensureCustomState(empState, ctx);
      if (hitInfo?.attackId === 'cable_sweep_disengage' && custom.mines.length === 0) {
        spawnAlertMine(empState, custom, empState.x, empState.z, ctx?.time ?? 0, ctx);
      }
    },

    // v2 canonical hook + v1 alias
    onHazardDestroyed: handleHazardDestroyed,
    onHazardEvent(empState, hazardEvent, ctx) {
      if (hazardEvent?.type === 'mine_destroyed') {
        handleHazardDestroyed(empState, hazardEvent, ctx);
      }
    },

    onPhase2Shift(empState, worldView, ctx) {
      const custom = ensureCustomState(empState, ctx);
      custom.phase2Protocol = true;
      custom.mines = [];
      custom.tethers = [];
      emit(ctx, {
        type: 'employee:state',
        subtype: 'phase2_shock',
        employeeId: 'emp_04_priya',
        employeeName: 'Priya',
        x: empState.x ?? 0,
        z: empState.z ?? 0,
        detail: { reaction: employeeDef.dialogue.phase2Shock[0] },
      });
      emit(ctx, {
        type: 'employee_callout',
        employeeId: 'emp_04_priya',
        slot: 'p2_react',
        text: employeeDef.dialogue.phase2Shock[0],
        time: worldView?.time ?? 0,
      });
    },
  },
};

export default employeeDef;
