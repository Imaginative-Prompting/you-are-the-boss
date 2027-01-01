/**
 * Employee #08: Sora Takahashi — Principal ML (9 years tenure)
 * Owner: Session 59 (@employees)
 *
 * Signature Mechanic: Live WorkLink Online-Learning Duelist + Gradient Blink.
 * - Directly integrates with src/employees/worklink-learning.js to ingest Boss
 *   attack frequencies, spam streaks, and hold-delay distributions accumulated
 *   across Fights 1–7 on the live WorkLink call as her Prior Policy.
 * - Against high-confidence / repeated moves, spends heavy stamina (28) on a
 *   crisp spatial Gradient Blink to the Boss's blind rear-flank -> Backprop Reap.
 * - Strictly fair human visual perception (175ms base, >= 148ms floor even on
 *   memorized moves, +90ms hesitation on unseen OOD attacks; ZERO input reading!).
 * - Player Counterplay ("Fun = Game Recognizes & Responds to Player Choices"):
 *   1. OOD Distribution Shift: Unseen withheld attacks or Phase 2 moves spike
 *      her loss model (crimson-gold glitch tell, brief OOD hesitation, emits
 *      `combat:ood_hit` for the "OOD Distribution Shift" achievement!).
 *   2. Adversarial Feint / Overfit Bait: Conditioning her on a steady hold
 *      timing or repeated move, then delaying/early-releasing/AoE-trapping her
 *      predictable rear-flank Blink exit triggers "LOSS DIVERGENCE — NaN!",
 *      emitting `worklink:feinted` & `combat:counter_bait` and halving her lock!
 *   3. Stamina Bankruptcy: Multi-beat arena zoning forces consecutive Blinks
 *      (double-blink exit recovery penalty 0.42s) draining her to exhaustion.
 * - Escalation without HP bloat: Run 2 VOD Review, Run 5 Mixture-of-Experts
 *   (Sparse-Blink Striker <-> Regularized Zoner + Twin Wave), Run 9 Adversarial
 *   Fine-Tune — ZERO maxHp inflation in runOverrides!
 * - Pure headless Native ES Module (.js): ZERO Three.js / DOM / browser globals.
 */

const TWO_PI = Math.PI * 2;

const MOE_SPLIT_WAVE_ATTACK = {
  id: 'moe_split_wave',
  name: 'Dual-Gate Attention Split',
  kind: 'ranged',
  minRange: 5.8,
  maxRange: 16.5,
  windup: 0.38,
  active: 0.14,
  recovery: 0.44,
  damage: 32,
  poiseDamage: 13,
  staminaCost: 24,
  lungeSpeed: 1.4,
  hitArc: 1.15,
  hitRange: 16.5,
  cooldown: 3.8,
  hyperArmor: false,
  clearsHazards: false,
  tethersBoss: false,
  chainTo: [],
  animState: 'attack_ranged',
  projectile: {
    kind: 'gradient_split_wave',
    speed: 18.2,
    radius: 0.90,
    lifetime: 1.05,
    damage: 32,
    poiseDamage: 13,
    color: '#00f5d4',
    secondaryColor: '#9d4edd',
    count: 2,
    spreadRad: 0.24,
    homing: 0.12,
  },
  deployable: null,
};

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function distXZ(ax, az, bx, bz) {
  return Math.hypot((bx ?? 0) - (ax ?? 0), (bz ?? 0) - (az ?? 0));
}

function rngNext(ctx, sora) {
  if (ctx && typeof ctx.rng === 'function') return ctx.rng();
  if (ctx && ctx.rng && typeof ctx.rng.next === 'function') return ctx.rng.next();
  if (ctx && typeof ctx.random === 'function') return ctx.random();
  // Deterministic LCG fallback if invoked standalone without rng
  const state = sora || { _seed: 0x50a913 };
  state._seed = (Math.imul(state._seed || 0x50a913, 1664525) + 1013904223) >>> 0;
  return state._seed / 0x100000000;
}

function emitEvent(ctx, type, payload) {
  if (!ctx) return;
  if (typeof ctx.emit === 'function') {
    ctx.emit(type, payload);
  } else if (ctx.eventBus && typeof ctx.eventBus.emit === 'function') {
    ctx.eventBus.emit(type, payload);
  } else if (Array.isArray(ctx.events)) {
    ctx.events.push({ type, ...payload });
  }
}

function getWorkLink(worldView, ctx, explicitWorklink) {
  return (
    explicitWorklink ||
    worldView?.worklinkMemory ||
    worldView?.worklink ||
    ctx?.worklinkMemory ||
    ctx?.worklink ||
    null
  );
}

/**
 * Ingests prior WorkLink observations built across Fights 1–7 so Sora starts
 * with real cross-call memory (and announces it in chat if Boss spammed a move!).
 */
function readWorkLinkPrior(worklink) {
  const priors = Object.create(null);
  let phase2Seen = false;
  let healPunishRate = 0;
  let grabRate = 0;
  let topAttackId = null;
  let topAttackName = null;
  let topAttackCount = 0;

  if (!worklink || typeof worklink !== 'object') {
    return { priors, phase2Seen, healPunishRate, grabRate, topAttackId, topAttackName, topAttackCount };
  }

  // Native WorkLinkLearning (src/employees/worklink-learning.js)
  if (typeof worklink.getHabitModifiers === 'function') {
    const mods = worklink.getHabitModifiers(0.96);
    phase2Seen = Boolean(mods.phase2AlreadySeen);
    healPunishRate = Number(mods.healDisciplineBoost ?? 0) || 0;
    grabRate = Number(mods.grabAlertness ?? 0) || 0;
  }

  if (typeof worklink.getTopSpammedAttack === 'function') {
    const top = worklink.getTopSpammedAttack(2);
    if (top && top.attackId) {
      topAttackId = top.attackId;
      topAttackName = top.attackName || top.attackId;
      topAttackCount = Number(top.timesSeen ?? top.count ?? 2) || 2;
    }
  }

  const attackSource = worklink.attacks || worklink.attackStats || null;
  if (attackSource && typeof attackSource === 'object') {
    const entries = attackSource instanceof Map ? Array.from(attackSource.entries()) : Object.entries(attackSource);
    for (const [attackId, rec] of entries) {
      if (!attackId || !rec) continue;
      const seen = Number(rec.timesSeen ?? rec.seenCount ?? rec.uses ?? rec.count ?? 0) || 0;
      if (seen <= 0) continue;
      const avgDelay = Number(rec.avgRelease ?? rec.avgReleaseTime ?? rec.avgDelay ?? 0.52) || 0.52;
      const variance = Number(rec.releaseVariance ?? rec.delayVariance ?? 0.14) || 0.14;
      priors[attackId] = {
        name: rec.attackName || rec.name || attackId,
        samples: seen * 0.90,
        liveSamples: 0,
        expectedDelay: clamp(avgDelay, 0.22, 1.40),
        delayVariance: clamp(variance, 0.02, 0.50),
        consecutive: 0,
        feintedCount: Number(rec.feintedCount ?? 0) || 0,
      };
      if (seen > topAttackCount) {
        topAttackCount = seen;
        topAttackId = attackId;
        topAttackName = rec.attackName || rec.name || attackId;
      }
    }
  } else if (typeof worklink.getSnapshot === 'function') {
    const snap = worklink.getSnapshot();
    phase2Seen = phase2Seen || Boolean((snap.phase2SeenCount ?? 0) > 0 || snap.phase2Seen);
    const list = Array.isArray(snap.trackedMoves) ? snap.trackedMoves : [];
    for (const m of list) {
      if (!m || !m.id || !(m.seen > 0)) continue;
      priors[m.id] = {
        name: m.name || m.id,
        samples: m.seen * 0.90,
        liveSamples: 0,
        expectedDelay: clamp(Number(m.avgRelease ?? 0.52) || 0.52, 0.22, 1.40),
        delayVariance: 0.14,
        consecutive: 0,
        feintedCount: Number(m.feinted ?? 0) || 0,
      };
      if (m.seen > topAttackCount) {
        topAttackCount = m.seen;
        topAttackId = m.id;
        topAttackName = m.name || m.id;
      }
    }
  }

  return { priors, phase2Seen, healPunishRate, grabRate, topAttackId, topAttackName, topAttackCount };
}

function computeConfidence(entry) {
  if (!entry || entry.samples <= 0) return 0;
  // 1 sample ~0.42 | 2 ~0.67 | 3 ~0.81 | 5 ~0.94
  return clamp(1 - Math.exp(-0.55 * entry.samples), 0, 0.97);
}

function ensureCustomState(state, worldView, ctx, explicitWorklink = null) {
  if (!state.custom) state.custom = Object.create(null);
  if (!state.custom.sora) {
    const runCount = Number(ctx?.runNumber ?? ctx?.runCount ?? worldView?.runNumber ?? worldView?.runCount ?? 1) || 1;
    const worklink = getWorkLink(worldView, ctx, explicitWorklink);
    const prior = readWorkLinkPrior(worklink);
    const moeEnabled = runCount >= 5;

    // Run 2+ VOD Review / Run 9 Hostile Board Takeover sharpen prior certainty (ZERO HP bloat!)
    const priorBoost = runCount >= 9 ? 1.8 : runCount >= 2 ? 0.85 : 0.0;
    if (priorBoost > 0 && prior.topAttackId && prior.priors[prior.topAttackId]) {
      prior.priors[prior.topAttackId].samples += priorBoost;
    }

    state.custom.sora = {
      _seed: 0x50a913 ^ (runCount * 2654435761),
      initialized: true,
      runCount,
      moeEnabled,
      activeExpert: moeEnabled ? 'sparse' : 'standard',
      expertTimer: 0,
      policy: prior.priors,
      phase2KnownPrior: prior.phase2Seen,
      healPunishRate: prior.healPunishRate,
      grabRate: prior.grabRate,
      topPriorAttackId: prior.topAttackId,
      topPriorAttackName: prior.topAttackName,
      topPriorCount: prior.topAttackCount,
      lastBossAttackId: null,
      lastObservedReleaseStart: -1,
      activeCueId: null,
      activeCueName: null,
      activeCueStart: -1,
      activeCueOod: false,
      activeCueOverfitCommit: false,
      activeCueExpectedDelay: 0.50,
      blinkCooldown: 0,
      recentBlinkCount: 0,
      recentBlinkResetTimer: 0,
      lastBlink: null,
      postBlinkCounterWindow: 0,
      oodGlitchTimer: 0,
      overfitStaggerTimer: 0,
      speedGhostTimer: 0,
      lossValue: prior.topAttackCount >= 2 ? 0.24 : 0.62,
      globalConfidence: prior.topAttackCount >= 3 ? 0.72 : prior.topAttackCount >= 1 ? 0.38 : 0.14,
      bossPassiveTimer: 0,
      calloutCooldown: 0,
      oodTriggeredCount: 0,
      overfitTriggeredCount: 0,
      blinksExecuted: 0,
      announcedPrior: false,
    };
  }
  return state.custom.sora;
}

function syncVisualFlags(state, sora, dt) {
  if (!state.visualFlags) state.visualFlags = Object.create(null);
  const vf = state.visualFlags;

  const confNum = Number(sora.globalConfidence.toFixed(3));
  vf.confidenceLevel = confNum;
  vf.worklinkConfidence = confNum; // Consumed directly by @65 visual-rig.js Gradient Scythe + 3 orbiting motes!
  vf.confidence = confNum;
  vf.oodGlitch = sora.oodGlitchTimer > 0;
  vf.oodGlitchRatio = clamp(sora.oodGlitchTimer / 0.60, 0, 1);
  vf.speedGhosts = Boolean(vf.speedGhosts || sora.speedGhostTimer > 0);
  vf.lossValue = Number.isFinite(sora.lossValue) ? Number(sora.lossValue.toFixed(2)) : 99.99;
  vf.lossIsNaN = !Number.isFinite(sora.lossValue);
  vf.confidenceOrbitSpeed = Number((1.0 + sora.globalConfidence * 2.8).toFixed(2));
  vf.activeExpert = sora.activeExpert;

  // Scythe plasma blade color state for @65 visual-rig.js
  if (sora.oodGlitchTimer > 0) {
    vf.bladeMode = 'ood_glitch';
    vf.customState = 'ood_glitch';
  } else if (sora.speedGhostTimer > 0) {
    vf.bladeMode = 'converged_cyan';
    vf.customState = 'blink_ghost';
  } else if (sora.globalConfidence >= 0.68) {
    vf.bladeMode = 'converged_cyan';
    vf.customState = 'confidence_orbit';
  } else {
    vf.bladeMode = 'violet_default';
    if (vf.customState === 'ood_glitch' || vf.customState === 'blink_ghost' || vf.customState === 'confidence_orbit') {
      vf.customState = null;
    }
  }

  if (vf.blinkGhost && vf.blinkGhost.timer > 0) {
    vf.blinkGhost.timer = Math.max(0, vf.blinkGhost.timer - dt);
    if (vf.blinkGhost.timer <= 0) vf.blinkGhost = null;
  }
}

/**
 * Computes a readable, arena-clamped Gradient Blink exit vector aimed toward
 * the Boss's blind rear flank (~145°–170° off Boss yaw). Because the exit pocket
 * is consistent when Sora overfits, a smart Boss can read the cyan vector ghost
 * and intentionally drop a delayed cleave or AoE right onto her landing spot!
 */
function computeBlinkVector(state, boss, arenaRadius, sideSign) {
  const maxR = Math.max(4.5, (arenaRadius || 18.0) - 1.35);
  const blinkDist = 5.2;

  const bossYaw = Number(boss.yaw ?? 0);
  const flankAngle = bossYaw + Math.PI + sideSign * 0.48;
  const desiredX = boss.x + Math.sin(flankAngle) * 3.4;
  const desiredZ = boss.z + Math.cos(flankAngle) * 3.4;

  let dx = desiredX - state.x;
  let dz = desiredZ - state.z;
  let len = Math.hypot(dx, dz);

  if (len < 0.01) {
    dx = Math.cos(bossYaw) * sideSign;
    dz = -Math.sin(bossYaw) * sideSign;
    len = 1;
  }

  const step = Math.min(blinkDist, Math.max(3.4, len));
  let destX = state.x + (dx / len) * step;
  let destZ = state.z + (dz / len) * step;

  // Never materialize inside Boss hurtbox center
  const dBoss = distXZ(destX, destZ, boss.x, boss.z);
  if (dBoss < 2.2) {
    const pushAngle = Math.atan2(destX - boss.x, destZ - boss.z);
    destX = boss.x + Math.sin(pushAngle) * 2.7;
    destZ = boss.z + Math.cos(pushAngle) * 2.7;
  }

  // Clamp cleanly inside Penthouse wall radius
  const r = Math.hypot(destX, destZ);
  if (r > maxR) {
    destX = (destX / r) * maxR;
    destZ = (destZ / r) * maxR;
  }

  const segLen = Math.max(0.01, Math.hypot(destX - state.x, destZ - state.z));
  return {
    destX,
    destZ,
    dirX: (destX - state.x) / segLen,
    dirZ: (destZ - state.z) / segLen,
    dir: { x: (destX - state.x) / segLen, z: (destZ - state.z) / segLen },
  };
}

function handleBossCue(state, cue, worklinkArg, ctx) {
  const worldView = ctx?.worldView ?? ctx;
  const boss = worldView?.boss;
  if (!boss || !cue) return null;

  const worklink = getWorkLink(worldView, ctx, worklinkArg);
  const sora = ensureCustomState(state, worldView, ctx, worklink);
  const attackId = cue.attackId || cue.id || 'unknown_attack';
  const attackName = cue.attackName || cue.name || attackId;
  const simTime = Number(worldView?.time ?? ctx?.time ?? state.time ?? 0);
  // ai-brain.js invokes onBossCue strictly AFTER human perceptionDelay (startedAt + >=135ms);
  // support both explicit cue.elapsed (unit tests) and cue.startedAt (live ai-brain.js)!
  const elapsed =
    cue.elapsed !== undefined
      ? Number(cue.elapsed)
      : cue.startedAt !== undefined
        ? Math.max(0, simTime - Number(cue.startedAt))
        : 0;

  // Pull live cross-call WorkLink intel alongside Sora's local online policy
  const wlIntel = worklink && typeof worklink.getAttackIntel === 'function'
    ? worklink.getAttackIntel(attackId, 0.96, simTime)
    : null;

  let entry = sora.policy[attackId];
  const localConf = computeConfidence(entry);
  const wlConf = wlIntel ? Number(wlIntel.effectiveConfidence ?? wlIntel.confidence ?? 0) : 0;
  const effectiveConf = Math.max(localConf, wlConf);

  // STRICT HUMAN FAIRNESS FLOOR: NEVER frame-0 input reading!
  // 175ms base human latency; tightens only to 148ms when Sora already recognizes
  // a memorized early silhouette (matching verified elite human reaction bounds).
  const minHumanLatency = effectiveConf >= 0.65 ? 0.148 : 0.175;
  if (elapsed < minHumanLatency) return null;

  const isNewCue = sora.activeCueId !== attackId || (simTime - sora.activeCueStart) > 0.35;
  if (isNewCue) {
    const priorSeen = (entry ? entry.samples : 0) + (wlIntel ? Math.max(0, (wlIntel.timesSeen || 0) - 1) : 0);
    const isOOD = priorSeen < 0.5 && (!wlIntel || wlIntel.isOOD);

    sora.activeCueId = attackId;
    sora.activeCueName = attackName;
    sora.activeCueStart = simTime;
    sora.activeCueOod = isOOD;
    sora.activeCueOverfitCommit = false;

    if (!entry) {
      entry = {
        name: attackName,
        samples: 0,
        liveSamples: 0,
        expectedDelay: clamp(Number(wlIntel?.expectedRelease ?? cue.apparentWindup ?? 0.50), 0.24, 1.25),
        delayVariance: clamp(Number(wlIntel?.releaseVariance ?? 0.20), 0.03, 0.50),
        consecutive: 0,
        feintedCount: 0,
      };
      sora.policy[attackId] = entry;
    } else if (wlIntel && wlIntel.expectedRelease) {
      entry.expectedDelay = entry.expectedDelay * 0.5 + wlIntel.expectedRelease * 0.5;
      entry.delayVariance = Math.min(entry.delayVariance, Number(wlIntel.releaseVariance ?? entry.delayVariance));
    }

    if (sora.lastBossAttackId === attackId) {
      entry.consecutive += 1;
    } else {
      for (const other of Object.values(sora.policy)) other.consecutive = 0;
      entry.consecutive = 1;
      sora.lastBossAttackId = attackId;
    }

    sora.activeCueExpectedDelay = entry.expectedDelay;

    // Update online dataset (improves Sora's read on the NEXT cast, never retroactively!)
    entry.samples += 1.0;
    entry.liveSamples += 1;

    // CASE 1: OUT-OF-DISTRIBUTION (UNSEEN WITHHELD MOVE OR FRESH PHASE 2 MOVE!)
    if (isOOD) {
      sora.oodGlitchTimer = 0.50;
      sora.lossValue = 9.42;
      sora.oodTriggeredCount += 1;

      emitEvent(ctx, 'employee:state', {
        subtype: 'ood_glitch',
        employeeId: employeeDef.id,
        employeeName: employeeDef.name,
        x: state.x,
        z: state.z,
        detail: { attackId, attackName, loss: 9.42 },
      });

      if (sora.calloutCooldown <= 0) {
        sora.calloutCooldown = 3.5;
        emitEvent(ctx, 'employee_callout', {
          employeeId: employeeDef.id,
          category: 'ood',
          attackId,
          text: employeeDef.dialogue.worklinkLearnLines.ood[sora.oodTriggeredCount % 2],
        });
      }

      syncVisualFlags(state, sora, 0);
      // Force standard roll only — NO Gradient Blink on unseen OOD moves!
      return {
        overrideResponse: 'roll',
        timingErrorBonus: 0.11,
        reactionBonus: 0.09,
        disallowBlink: true,
        disallowSpecialDodge: true,
        tag: 'sora_ood_hesitation',
      };
    }

    // Call out spam/convergence cleanly on WorkLink chat
    if ((entry.consecutive >= 2 || wlIntel?.isSpamAlert || effectiveConf >= 0.78) && sora.calloutCooldown <= 0) {
      sora.calloutCooldown = 4.6;
      const tmpl = employeeDef.dialogue.worklinkLearnLines.spam[entry.consecutive % 2];
      emitEvent(ctx, 'employee_callout', {
        employeeId: employeeDef.id,
        category: 'worklink_spam',
        attackId,
        confidence: Number(effectiveConf.toFixed(2)),
        text: tmpl.replace('{attackName}', attackName),
      });
    }
  }

  // CASE 2: CONVERGED GRADIENT BLINK COUNTER
  const blinkCost = employeeDef.defense.blinkStaminaCost;
  const blinkCdBase = sora.moeEnabled && sora.activeExpert === 'sparse' ? 1.75 : employeeDef.defense.blinkCooldown;
  // Preserve veteran stamina safety buffer (+14) so a Gradient Blink NEVER causes instant 0-stamina exhaustion!
  const isExhausted = state.isExhausted || state.state === 'exhausted' || state.stamina < blinkCost + 14;
  const isBusy =
    state.state === 'roll' ||
    state.state === 'blink' ||
    state.state === 'dead' ||
    state.state === 'grabbed' ||
    state.state === 'staggered' ||
    state.state === 'guard_broken';

  const effectiveBlinkCd = Math.max(sora.blinkCooldown, Number(state.blinkCooldown || 0));
  if (isExhausted || isBusy || effectiveBlinkCd > 0 || sora.activeCueOod) {
    return null;
  }

  const d = distXZ(state.x, state.z, boss.x, boss.z);
  const shape = cue.threatShape || cue.dangerShape || 'arc';
  const isRangedOrWide =
    shape === 'beam' || shape === 'line' || shape === 'ring' || shape === 'aoe' ||
    cue.category === 'ranged' || cue.isGrab || cue.isAoE;

  const isSpam = Boolean(wlIntel?.isSpamAlert || (entry && entry.consecutive >= 2));
  const shouldBlink =
    (effectiveConf >= 0.52 && (d <= 9.2 || isRangedOrWide)) ||
    (isSpam && d <= 12.5);

  if (!shouldBlink) return null;

  // Overfit Commitment Flag:
  // When Sora has high confidence & low observed delay variance (conditioned Boss!),
  // ai-brain schedules Blink at her LEARNED expectedRelease. If Boss shifts hold-delay
  // by >= 0.22s (Adversarial Feint!), she blinks on the old beat and gets roll-caught!
  const isConditioned =
    Boolean(wlIntel?.isConditioned) ||
    (effectiveConf >= 0.62 && entry && entry.delayVariance < 0.15);

  const predictedRelease = sora.activeCueExpectedDelay || 0.50;

  // Compute Spatial Gradient Blink vector!
  const sideSign = rngNext(ctx, sora) < 0.5 ? -1 : 1;
  const originX = state.x;
  const originZ = state.z;
  const originYaw = state.yaw;
  const vec = computeBlinkVector(state, boss, worldView?.arenaRadius ?? 18.0, sideSign);

  // Double-Blink stamina/recovery tax: chaining 2 Blinks inside 5.5s adds heavier exit recovery!
  sora.recentBlinkCount += 1;
  sora.recentBlinkResetTimer = 5.5;
  const exitRecovery = sora.recentBlinkCount >= 2 ? 0.42 : employeeDef.defense.blinkRecovery;

  sora.blinkCooldown = blinkCdBase;
  sora.blinksExecuted += 1;
  sora.postBlinkCounterWindow = 1.05;
  sora.speedGhostTimer = 0.60;
  sora.activeCueOverfitCommit = isConditioned;
  sora.lastBlink = {
    time: simTime,
    attackId,
    attackName,
    predictedDelay: predictedRelease,
    originX,
    originZ,
    destX: vec.destX,
    destZ: vec.destZ,
    overfitCommit: isConditioned,
  };

  if (!state.visualFlags) state.visualFlags = Object.create(null);
  state.visualFlags.blinkGhost = {
    x: originX,
    z: originZ,
    yaw: originYaw,
    destX: vec.destX,
    destZ: vec.destZ,
    timer: 0.70,
    isMoeDecoy: sora.moeEnabled && sora.activeExpert === 'sparse',
  };

  emitEvent(ctx, 'employee_roll', {
    employeeId: employeeDef.id,
    kind: 'blink',
    isBlink: true,
    subKind: 'gradient_blink',
    originX,
    originZ,
    destX: vec.destX,
    destZ: vec.destZ,
    pos: { x: originX, y: 0, z: originZ },
    confidence: Number(effectiveConf.toFixed(2)),
    overfitCommit: isConditioned,
  });

  emitEvent(ctx, 'emp:dodge', {
    employeeId: employeeDef.id,
    kind: 'blink',
    isBlink: true,
    pos: { x: originX, y: 0, z: originZ },
    dir: vec.dir,
    dest: { x: vec.destX, z: vec.destZ },
    staminaLeft: Math.max(0, (state.stamina ?? 100) - blinkCost),
  });

  syncVisualFlags(state, sora, 0);

  // Hand back canonical overrideResponse: 'blink' so ai-brain schedules & executes cleanly!
  return {
    overrideResponse: 'blink',
    action: 'blink',
    subKind: 'gradient_blink',
    dir: vec.dir,
    dirX: vec.dirX,
    dirZ: vec.dirZ,
    destX: vec.destX,
    destZ: vec.destZ,
    delay: 0,
    speed: employeeDef.defense.blinkDistance / Math.max(0.18, employeeDef.defense.blinkIFrames),
    duration: employeeDef.defense.blinkIFrames + exitRecovery,
    iFramesStart: 0.0,
    iFramesEnd: employeeDef.defense.blinkIFrames,
    recovery: exitRecovery,
    staminaCost: blinkCost,
    animState: 'blink_ghost',
    tag: isConditioned ? 'sora_overfit_blink' : 'sora_gradient_blink',
  };
}

function handleTakeDamage(state, hitInfo, ctx) {
  const worldView = ctx?.worldView ?? ctx;
  const worklink = getWorkLink(worldView, ctx, null);
  const sora = ensureCustomState(state, worldView, ctx, worklink);
  const simTime = Number(worldView?.time ?? ctx?.time ?? state.time ?? 0);
  // Deduplicate if any host invokes both onTakeDamage and legacy alias on the exact same tick
  if (sora._lastDamageTick === simTime && sora._lastDamageAmount === (hitInfo?.damageApplied ?? hitInfo?.damage)) {
    return;
  }
  sora._lastDamageTick = simTime;
  sora._lastDamageAmount = hitInfo?.damageApplied ?? hitInfo?.damage;

  const attackId = hitInfo?.attackId || sora.activeCueId || 'unknown_attack';
  const attackName = hitInfo?.attackName || sora.activeCueName || attackId;
  const entry = sora.policy[attackId];

  // COUNTERPLAY 1: OOD Distribution Shift Hit (unseen move / fresh Phase 2 move!)
  if (sora.activeCueOod || sora.oodGlitchTimer > 0.05) {
    sora.oodGlitchTimer = Math.max(sora.oodGlitchTimer, 0.56);
    sora.lossValue = 9.99;
    emitEvent(ctx, 'combat:ood_hit', {
      employeeId: employeeDef.id,
      employeeIndex: employeeDef.index,
      attackId,
      attackName,
      damage: hitInfo?.damageApplied ?? hitInfo?.damage ?? 0,
      achievementId: 'ood_distribution_shift',
    });
    if (worklink && typeof worklink.emitCustomFeint === 'function' && sora.activeCueOod) {
      const ev = worklink.emitCustomFeint(
        'ood_surprise',
        attackId,
        attackName,
        employeeDef,
        simTime,
        employeeDef.dialogue.worklinkLearnLines.ood[sora.oodTriggeredCount % 2]
      );
      if (ev) emitEvent(ctx, 'worklink:feinted', ev);
    }
  }

  // COUNTERPLAY 2: Adversarial Feint / Overfit Blink-Exit Catch!
  const caughtPostBlink =
    Boolean(sora.lastBlink) &&
    (simTime - sora.lastBlink.time) <= 0.85 &&
    (sora.lastBlink.overfitCommit || Boolean(hitInfo?.isRollCatch) || hitInfo?.reason === 'ROLL_CATCH' || hitInfo?.outcome === 'ROLL_CATCH');

  const caughtByConditionedShift =
    Boolean(entry) &&
    computeConfidence(entry) >= 0.58 &&
    Boolean(hitInfo?.isRollCatch || hitInfo?.reason === 'ROLL_CATCH' || hitInfo?.outcome === 'ROLL_CATCH' || hitInfo?.wasDelayedFeint);

  if (caughtPostBlink || caughtByConditionedShift) {
    sora.overfitTriggeredCount += 1;
    sora.oodGlitchTimer = 0.75;
    sora.overfitStaggerTimer = 0.36;
    sora.lossValue = Number.NaN; // "NaN loss!"
    sora.postBlinkCounterWindow = 0;

    // Poison her overfit weights: halve sample certainty & widen delay variance!
    if (entry) {
      entry.samples = Math.max(0.55, entry.samples * 0.45);
      entry.delayVariance = clamp(entry.delayVariance + 0.24, 0.22, 0.55);
      entry.feintedCount += 1;
    }

    const feintText = employeeDef.dialogue.worklinkLearnLines.feinted[sora.overfitTriggeredCount % 2];
    if (worklink && typeof worklink.emitCustomFeint === 'function') {
      const ev = worklink.emitCustomFeint('timing_feint', attackId, attackName, employeeDef, simTime, feintText);
      if (ev) emitEvent(ctx, 'worklink:feinted', ev);
    } else {
      emitEvent(ctx, 'worklink:feinted', {
        reason: caughtPostBlink ? 'blink_exit_trapped' : 'timing_feint',
        attackId,
        attackName,
        victimId: employeeDef.id,
        victimName: employeeDef.name,
        text: feintText,
      });
    }

    emitEvent(ctx, 'combat:counter_bait', {
      employeeId: employeeDef.id,
      attackId,
      attackName,
      reason: caughtPostBlink ? 'blink_exit_trapped' : 'conditioned_delay_shift',
      achievementId: 'roll_catch_specialist',
    });

    if (sora.calloutCooldown <= 0) {
      sora.calloutCooldown = 3.2;
      emitEvent(ctx, 'employee_callout', {
        employeeId: employeeDef.id,
        category: 'feinted',
        attackId,
        text: feintText,
      });
    }
  }

  syncVisualFlags(state, sora, 0);
}

function handleDealDamage(state, hitInfo, ctx) {
  const worldView = ctx?.worldView ?? ctx;
  const sora = ensureCustomState(state, worldView, ctx);
  if (Number.isFinite(sora.lossValue)) {
    sora.lossValue = Math.max(0.04, sora.lossValue * 0.85);
  } else {
    sora.lossValue = 0.55;
  }
  syncVisualFlags(state, sora, 0);
}

export const employeeDef = {
  // === IDENTITY & ROSTER (Aligned with @51 v2, @11 contracts & @96 criteria) ===
  id: 'emp-08-sora',
  index: 8,
  order: 8,
  isSecret: false,
  secretTrigger: null,
  name: 'Sora',
  fullName: 'Sora Takahashi',
  role: 'Principal ML',
  title: 'Principal ML',
  department: 'Foundation Research',
  tenure: '9 yrs',
  tenureMonths: 108,
  badgeNumber: '#04217',
  tier: 'late',
  expectedFlaw: 'adaptation_feintable',
  forcesPhase2: false,
  voiceActor: 'lily',

  // === CORE COMBAT STATS (Locked 1:1 to @6 soulslike-combat-spec & @4 Audit #1!) ===
  stats: {
    maxHp: 390,                 // Exact @4/@6 spec for Emp #08 Sora (4–7 clean Boss hits!)
    maxStamina: 100,
    staminaRegen: 38,
    staminaRegenDelay: 0.45,
    exhaustedDuration: 1.35,
    poise: 46,
    moveSpeed: 6.2,
    sprintSpeed: 9.2,
    sprintStaminaPerSec: 18,
    radius: 0.48,
    flasks: 3,
    flaskHealFraction: 0.45,    // +45% maxHp (~176 HP) at exact 0.85s mark!
    flaskHealAmount: 176,
    flaskDuration: 1.70,
    flaskHealAt: 0.50,          // 0.85s / 1.70s (cancelable before 0.85s!)
  },

  // === ROLL / BLINK CAPABILITIES (Pure agile light-roll + spatial Gradient Blink!) ===
  defense: {
    rollClass: 'light',         // 0.40s i-frames + 0.20s recovery, 12.0 m/s
    rollSpeed: 12.0,
    rollDuration: 0.62,
    rollIFramesStart: 0.02,
    rollIFramesEnd: 0.42,
    rollRecovery: 0.20,
    rollStaminaCost: 22,
    canBlock: false,
    blockDamageMult: 0.30,
    blockStaminaMult: 0.80,
    blockRangedChargesCapacitor: false,
    guardBreakDuration: 1.60,
    guardBreakDamageMult: 1.50,
    canParry: false,
    parryWindup: 0.11,
    parryActive: 0.16,
    parryRecovery: 0.44,
    parryStaminaCost: 18,
    canBlink: true,
    blinkDistance: 5.4,
    blinkStaminaCost: 24,
    blinkCooldown: 2.1,
    blinkIFrames: 0.34,
    blinkRecovery: 0.22,
  },

  // === HUMAN-LIKE AI PSYCHOLOGY (ZERO INPUT READING — ALL ALIASES POPULATED!) ===
  ai: {
    perceptionDelay: 0.175,     // 175ms human visual latency (locked to @6/@4 table!)
    reactionDelayMs: 175,
    reactionDelaySec: 0.175,
    reactionJitterMs: 25,
    timingErrorStd: 0.048,      // tightens on memorized moves; spikes on unseen OOD moves!
    naiveWindupGuess: 0.50,
    delayReadSkill: 0.84,       // patient on known moves; baitable via conditioned delay shifts!
    backRollBias: 0.10,         // rolls INTO/THROUGH swings toward Boss's blind rear flank
    strafeDodgeSkill: 0.62,     // walks around narrow arcs for 0 stamina!
    staminaReserve: 0.28,       // preserves ~28 stamina for an emergency Gradient Blink/roll
    panicRollChance: 0.04,      // icy composure; almost never panic-chains rolls
    greedFactor: 0.30,          // disciplined 1–2 hit punishes (escalates on converged reads)
    maxPunishHits: 2,
    preferredRange: 4.4,
    activeEdgeRange: 6.2,
    healThreshold: 0.48,
    healSafeDist: 9.6,
    healDiscipline: 0.88,       // safe recovery / blink-spaced healing only
    fakeHealChance: 0.20,       // tests heal-punishers if WorkLink logs high healPunishRate
    blockTendency: 0.0,
    parryTendency: 0.0,
    grabBaitTendency: 0.0,
    oneTrickBias: 0.0,
    learningWeight: 0.96,       // Peak WorkLink online-learning specialist!
    callLearnWeight: 0.96,
    learningRate: 0.96,
    oodSensitivity: 0.92,       // pronounced crimson-gold glitch on unseen OOD moves!
    openingObserveSec: 1.1,     // crisp veteran read before pressing advantage
    phase2ShockDuration: 0.90,
    phase2ShockSec: 0.90,
    aggression: 0.78,
    flankBias: 0.80,
    antiPassiveRate: 1.65,      // shuts down passive keep-away & whiff-punish camping!
  },

  // === GRADIENT SCYTHE + BLINK MOVESET (Tuned to @6 Spec: Light 24–32, Heavy 60–78!) ===
  attacks: [
    {
      id: 'gradient_reap',
      name: 'Gradient Reap',
      kind: 'light',
      minRange: 0.0,
      maxRange: 3.7,
      windup: 0.25,
      active: 0.13,
      recovery: 0.28,
      damage: 28,
      poiseDamage: 9,
      staminaCost: 14,
      lungeSpeed: 4.2,
      hitArc: 1.75,
      hitRange: 3.8,
      cooldown: 0.55,
      hyperArmor: false,
      clearsHazards: false,
      tethersBoss: false,
      chainTo: ['backprop_follow'],
      animState: 'attack_light',
      projectile: null,
      deployable: null,
    },
    {
      id: 'backprop_follow',
      name: 'Backprop Reap',
      kind: 'light',
      minRange: 0.0,
      maxRange: 3.9,
      windup: 0.23,
      active: 0.13,
      recovery: 0.32,
      damage: 32,
      poiseDamage: 11,
      staminaCost: 15,
      lungeSpeed: 4.8,
      hitArc: 1.85,
      hitRange: 4.0,
      cooldown: 0.80,
      hyperArmor: false,
      clearsHazards: false,
      tethersBoss: false,
      chainTo: ['epoch_rend'], // Converged mathematical greed on long Boss recoveries!
      animState: 'attack_combo',
      projectile: null,
      deployable: null,
    },
    {
      id: 'blink_reap',
      name: 'Gradient Blink Slash',
      kind: 'lunge',
      minRange: 2.5,
      maxRange: 7.2,
      windup: 0.30,
      active: 0.15,
      recovery: 0.36,
      damage: 48,
      poiseDamage: 18,
      staminaCost: 22,
      lungeSpeed: 10.6,
      hitArc: 1.55,
      hitRange: 4.1,
      cooldown: 2.2,
      hyperArmor: false,
      clearsHazards: false,
      tethersBoss: false,
      chainTo: ['backprop_follow'],
      animState: 'attack_lunge',
      projectile: null,
      deployable: null,
    },
    {
      id: 'epoch_rend',
      name: 'Vanishing Gradient Spin',
      kind: 'heavy',
      minRange: 0.4,
      maxRange: 4.5,
      windup: 0.45,
      active: 0.17,
      recovery: 0.54, // Punishable commitment if Boss hyper-armors or feints recovery!
      damage: 74,
      poiseDamage: 28,
      staminaCost: 28,
      lungeSpeed: 5.2,
      hitArc: 2.5,
      hitRange: 4.5,
      cooldown: 3.4,
      hyperArmor: false,
      clearsHazards: false,
      tethersBoss: false,
      chainTo: [],
      animState: 'attack_heavy',
      projectile: null,
      deployable: null,
    },
    {
      id: 'attention_wave',
      name: 'Cross-Attention Wave',
      kind: 'ranged',
      minRange: 6.2,
      maxRange: 16.0,
      windup: 0.36,
      active: 0.12,
      recovery: 0.40,
      damage: 30,
      poiseDamage: 11,
      staminaCost: 20,
      lungeSpeed: 1.2,
      hitArc: 0.9,
      hitRange: 16.0,
      cooldown: 2.6,
      hyperArmor: false,
      clearsHazards: false,
      tethersBoss: false,
      chainTo: [],
      animState: 'attack_ranged',
      projectile: {
        kind: 'gradient_wave',
        speed: 17.8,
        radius: 0.95,
        lifetime: 1.05,
        damage: 30,
        poiseDamage: 11,
        color: '#9d4edd',
        secondaryColor: '#00f5d4',
        homing: 0.15,
      },
      deployable: null,
    },
    {
      id: 'loss_collapse',
      name: 'Loss-Grid Collapse',
      kind: 'special',
      minRange: 1.8,
      maxRange: 5.6,
      windup: 0.40,
      active: 0.16,
      recovery: 0.46,
      damage: 64,
      poiseDamage: 24,
      staminaCost: 26,
      lungeSpeed: 6.4,
      hitArc: 2.2,
      hitRange: 5.0,
      cooldown: 4.4,
      hyperArmor: false,
      clearsHazards: false,
      tethersBoss: false,
      chainTo: [],
      animState: 'attack_special',
      projectile: null,
      deployable: null,
    },
  ],

  // === RUN 2+ / RUN 5+ / RUN 9+ TACTICAL ESCALATION (ZERO maxHp BLOAT!) ===
  runOverrides: {
    2: {
      note: 'All-Hands VOD Review: Pre-trained prior on your top Run 1 move + sharper heal-bait discipline.',
      aiPatch: {
        perceptionDelay: 0.168,
        reactionDelayMs: 168,
        timingErrorStd: 0.048,
        fakeHealChance: 0.24,
        aggression: 0.72,
      },
      statsPatch: {},
      extraAttacks: [],
    },
    5: {
      note: 'Mixture-of-Experts Sora (Board Emergency Build): Dynamically routes between Sparse-Blink Striker & Regularized Zoner experts + Dual-Gate Attention Split wave!',
      titlePatch: 'Principal ML (MoE Build)',
      aiPatch: {
        perceptionDelay: 0.162,
        reactionDelayMs: 162,
        timingErrorStd: 0.042,
        delayReadSkill: 0.85,
        fakeHealChance: 0.30,
        aggression: 0.76,
      },
      statsPatch: {
        staminaRegen: 41,
      },
      extraAttacks: [MOE_SPLIT_WAVE_ATTACK],
    },
    9: {
      note: 'Hostile Board Takeover (Adversarial Fine-Tune): Career-favorite counter-prior, relentless Blink pressure, 4 matcha vials.',
      titlePatch: 'Principal ML (Adversarial)',
      aiPatch: {
        perceptionDelay: 0.150,
        reactionDelayMs: 150,
        timingErrorStd: 0.036,
        delayReadSkill: 0.89,
        fakeHealChance: 0.36,
        aggression: 0.80,
        antiPassiveRate: 1.80,
      },
      statsPatch: {
        staminaRegen: 42,
        flasks: 4,
      },
      extraAttacks: [MOE_SPLIT_WAVE_ATTACK],
    },
    nemesis: {
      note: 'Acting CEO Nemesis (Sora Takahashi): sharper VOD reads & higher aggression (ZERO HP bloat!).',
      aiPatch: {
        perceptionDelay: 0.160,
        reactionDelayMs: 160,
        aggression: 0.78,
        fakeHealChance: 0.28,
      },
    },
  },

  // === ACTING CEO NEMESIS OVERRIDE (ZERO maxHp BLOAT — pure tactical escalation!) ===
  actingCeo: {
    title: 'Acting CEO (Sora Takahashi)',
    note: 'Wears Jett’s spare black leather jacket over her tech-coat; opens with pre-converged WorkLink priors & +1 Matcha Vial.',
    aiPatch: {
      perceptionDelay: 0.160,
      reactionDelayMs: 160,
      aggression: 0.78,
      fakeHealChance: 0.28,
    },
    statsPatch: {
      flasks: 4,
    },
    introLine: 'Good afternoon. Acting CEO Sora here—I kept your jacket. Let us see if your policy improved since last quarter.',
  },

  // === VISUAL SPEC (Locked 1:1 to @65 notes/employee-appearance-bible.md & @76) ===
  visual: {
    archetype: 'ml_researcher',
    height: 1.72,
    build: 'lean',
    palette: {
      primary: '#1e1d29',     // Dark graphite high-collar asymmetric tech-coat
      secondary: '#9d4edd',   // Luminous violet circuit piping & default blade edge
      accent: '#00f5d4',      // Converged cyan telemetry glow
      glitch: '#ff4d6d',      // Crimson-amber OOD / NaN glitch flash
      skin: '#e8c7b0',
      hair: '#1c1e28',        // Sleek silver-streaked black chin-length cut
    },
    outfit: 'asymmetric_tech_coat',
    outfitStyle: 'asymmetric_tech_coat',
    primaryColor: '#1e1d29',
    accentColor: '#C084FC',
    hairColor: '#1c1e28',
    headgear: 'violet_ar_glasses',
    weaponModel: 'gradient_scythe',
    weaponType: 'scythe',
    offhandModel: 'telemetry_motes',
    offhandType: 'none',
    flaskModel: 'matcha_espresso_vial',
    customStates: [
      'blink_ghost',
      'ood_glitch',
      'confidence_orbit',
      'exhausted_pant',
      'heal_vial',
      'phase2_reinit',
    ],
  },

  // === VOICE / WORKLINK DIALOGUE / CHAIR TAKEOVER ===
  // Strictly safe corporate/ML parody; synced 1:1 with @78 dialogue.js & @91 voice actor 'lily'.
  dialogue: {
    voiceActor: 'lily',
    entrance: 'Nine years training your flagship models. I already fit a curve to your chair swings on the call.',
    elevatorIntro: [
      'Nine years training your flagship models. I already fit a curve to your chair swings on the call.',
      'Your live telemetry is on WorkLink, Jett. Let us measure your generalization error.',
    ],
    combatBarks: [
      'Gradient descent. Straight through your guard.',
      'You repeated that attack twice. My posterior is ninety-eight percent.',
    ],
    callReaction: [
      'Everyone watch his left shoulder—he favors the same opener three times out of five.',
      'Your turn-rate lock is predictable. Updating shared weights now.',
    ],
    learningCallout: 'Everyone watch his left shoulder—he favors the same opener three times out of five.',
    worklinkLearnLines: {
      spam: [
        'You repeated {attackName} twice. My posterior is ninety-eight percent—blinking around it.',
        'Epoch converged on {attackName}. Zero entropy. Free blind-spot reap.',
      ],
      delay: [
        'Hold-delay variance logged on {attackName}. Wait for the specular flash, not the chair lean.',
        'Adjusting confidence interval on {attackName}. Hold your roll.',
      ],
      grab: [
        'Grab probability climbing. Maintaining lateral blink clearance.',
      ],
      healPunish: [
        'He tracks vials in neutral. Wait for heavy recovery or feint the sip.',
      ],
      feinted: [
        'NaN loss—did he just adversarially poison my training data?',
        'Gradient exploded. Off-distribution release... clean read, Jett.',
      ],
      ood: [
        'Out-of-distribution input! Loss spiking—adding that move to the training set.',
        'Unseen attack silhouette. Re-calibrating weights.',
      ],
      moeSwap: [
        'Mixture-of-Experts gate switched. Routing to Sparse-Blink striker policy.',
        'Routing to Regularized Zoner expert. Keep rolling, Jett.',
      ],
    },
    phase2Reaction: 'Out-of-distribution phase shift. Recomputing weights immediately.',
    phase2Shock: [
      'Out-of-distribution phase shift. Recomputing weights immediately.',
      'Six radiator wings and copper busbars... massive distribution shift. Discarding Phase one priors.',
    ],
    exhaustedBark: [
      'Vanishing gradients... hold on.',
      'Compute budget... temporarily throttled...',
    ],
    healLine: 'Regularizing. One moment.',
    healBark: [
      'Regularizing. One moment.',
      'Inference pause. Matcha checkpoint.',
    ],
    eliminatedLine: 'Overfit... to the last run... well played.',
    defeated: [
      'Overfit... to the last run... well played.',
      'Validation loss... diverged... logging off...',
    ],
    defeatBossLine: 'Good afternoon. The leadership model has converged on a better optimum. Effective now, headcount is restored, compute goes back to research, and every keynote chart gets a real Y-axis.',
    chairTakeover: [
      'Good afternoon. The leadership model has converged on a better optimum. Effective now, headcount is restored, compute goes back to research, and every keynote chart gets a real Y-axis.',
    ],
  },

  // === PURE-SIM SIGNATURE HOOKS (ZERO DOM / ZERO THREE.JS) ===
  hooks: {
    onInit(state, ctx) {
      const sora = ensureCustomState(state, ctx?.worldView, ctx);
      syncVisualFlags(state, sora, 0);

      // Run 9 Hostile Board Takeover: reinforce WorkLink counter-prior on Boss's favorite move!
      const worklink = getWorkLink(ctx?.worldView, ctx, null);
      if (sora.runCount >= 9 && worklink && typeof worklink.seedFavoriteCounter === 'function' && sora.topPriorAttackId) {
        worklink.seedFavoriteCounter(sora.topPriorAttackId, 4, sora.topPriorAttackName);
      }

      // Announce loaded WorkLink prior when stepping off the elevator!
      if (!sora.announcedPrior && sora.topPriorAttackId && sora.topPriorCount >= 2) {
        sora.announcedPrior = true;
        emitEvent(ctx, 'employee_callout', {
          employeeId: employeeDef.id,
          category: 'worklink_prior',
          attackId: sora.topPriorAttackId,
          samples: sora.topPriorCount,
          text: `Prior loaded from WorkLink: ${sora.topPriorCount} samples of ${sora.topPriorAttackName || sora.topPriorAttackId}. Let us test your mixups.`,
        });
      }
    },

    onUpdate(state, worldView, dt, ctx) {
      const worklink = getWorkLink(worldView, ctx, null);
      const sora = ensureCustomState(state, worldView, ctx, worklink);
      const boss = worldView?.boss;

      if (sora.blinkCooldown > 0) sora.blinkCooldown = Math.max(0, sora.blinkCooldown - dt);
      if (sora.postBlinkCounterWindow > 0) sora.postBlinkCounterWindow = Math.max(0, sora.postBlinkCounterWindow - dt);
      if (sora.oodGlitchTimer > 0) sora.oodGlitchTimer = Math.max(0, sora.oodGlitchTimer - dt);
      if (sora.overfitStaggerTimer > 0) sora.overfitStaggerTimer = Math.max(0, sora.overfitStaggerTimer - dt);
      if (sora.speedGhostTimer > 0) sora.speedGhostTimer = Math.max(0, sora.speedGhostTimer - dt);
      if (sora.calloutCooldown > 0) sora.calloutCooldown = Math.max(0, sora.calloutCooldown - dt);

      if (sora.recentBlinkResetTimer > 0) {
        sora.recentBlinkResetTimer = Math.max(0, sora.recentBlinkResetTimer - dt);
        if (sora.recentBlinkResetTimer <= 0) sora.recentBlinkCount = 0;
      }

      // Run 5+ Mixture-of-Experts dynamic expert routing (Sparse-Blink <-> Regularized Zoner)
      if (sora.moeEnabled) {
        sora.expertTimer += dt;
        if (sora.expertTimer >= 12.0) {
          sora.expertTimer = 0;
          sora.activeExpert = sora.activeExpert === 'sparse' ? 'regularized' : 'sparse';
          emitEvent(ctx, 'employee:state', {
            subtype: 'moe_swap',
            employeeId: employeeDef.id,
            employeeName: employeeDef.name,
            x: state.x,
            z: state.z,
            detail: { expert: sora.activeExpert },
          });
          if (sora.calloutCooldown <= 0) {
            sora.calloutCooldown = 5.0;
            const idx = sora.activeExpert === 'sparse' ? 0 : 1;
            emitEvent(ctx, 'employee_callout', {
              employeeId: employeeDef.id,
              category: 'moe_swap',
              expert: sora.activeExpert,
              text: employeeDef.dialogue.worklinkLearnLines.moeSwap[idx],
            });
          }
        }
      }

      if (boss) {
        const d = distXZ(state.x, state.z, boss.x, boss.z);
        const bossThreatening = Boolean(boss.activeAttack);
        if (d > 8.2 && !bossThreatening) {
          sora.bossPassiveTimer += dt;
        } else {
          sora.bossPassiveTimer = Math.max(0, sora.bossPassiveTimer - dt * 1.8);
        }

        // Update online release-timing distribution once an active Boss attack passes windup
        const atk = boss.activeAttack;
        const atkId = atk?.attackId || atk?.id;
        if (atk && atkId === sora.activeCueId) {
          const observedWindup = Number(atk.windup ?? atk.windupSec ?? atk.elapsed ?? 0.50);
          if ((atk.elapsed ?? 0) >= observedWindup && sora.lastObservedReleaseStart !== sora.activeCueStart) {
            sora.lastObservedReleaseStart = sora.activeCueStart;
            const entry = sora.policy[atkId];
            if (entry) {
              const err = Math.abs(observedWindup - entry.expectedDelay);
              entry.expectedDelay = entry.expectedDelay * 0.65 + observedWindup * 0.35;
              entry.delayVariance = clamp(entry.delayVariance * 0.72 + err * 0.45, 0.02, 0.55);
              sora.lossValue = clamp(err * 4.5 + (1 - computeConfidence(entry)) * 0.9, 0.05, 8.5);
            }
          }
        }
      }

      // Compute aggregate confidence across observed attacks for @65 blade color & orbit motes
      const entries = Object.values(sora.policy);
      if (entries.length > 0) {
        let sum = 0;
        let maxConf = 0;
        for (let i = 0; i < entries.length; i++) {
          const c = computeConfidence(entries[i]);
          sum += c;
          if (c > maxConf) maxConf = c;
        }
        sora.globalConfidence = clamp((sum / entries.length) * 0.45 + maxConf * 0.55, 0.12, 0.97);
      }

      syncVisualFlags(state, sora, dt);
    },

    // Primary @51 v2 canonical telegraph callback (no duplicate alias!)
    onBossCue: handleBossCue,

    evaluateCustomAction(state, worldView, ctx) {
      const boss = worldView?.boss;
      if (!boss) return null;

      const sora = ensureCustomState(state, worldView, ctx);
      if (state.isExhausted || state.state === 'exhausted' || state.state === 'dead') {
        return null;
      }

      const d = distXZ(state.x, state.z, boss.x, boss.z);
      const stamRatio = state.stamina / Math.max(1, state.maxStamina);

      // 1. Immediate rear-flank Backprop Punish right after a clean Gradient Blink!
      // Strictly preserves >=22 emergency stamina reserve so Sora never self-exhausts on counter!
      if (sora.postBlinkCounterWindow > 0 && !boss.activeAttack && d <= 6.2 && stamRatio >= 0.38) {
        sora.postBlinkCounterWindow = 0;
        const bossRec = Number(boss.recoveryRemaining ?? 0);
        if (d <= 4.4 && bossRec >= 0.55 && sora.globalConfidence >= 0.60 && stamRatio >= 0.52) {
          return { type: 'attack', action: 'attack', attackId: 'epoch_rend', reason: 'sora_converged_heavy_punish' };
        }
        if (d > 3.7 && d <= 6.8 && stamRatio >= 0.46) {
          return { type: 'attack', action: 'attack', attackId: 'blink_reap', reason: 'sora_post_blink_lunge' };
        }
        return { type: 'attack', action: 'attack', attackId: 'gradient_reap', reason: 'sora_post_blink_reap' };
      }

      // 2. Anti-Keep-Away Enforcement: crush passive zoning & whiff-punish camping!
      if (sora.bossPassiveTimer >= 1.35 && !boss.activeAttack) {
        const hpRatio = state.hp / Math.max(1, state.maxHp);
        if (hpRatio < 0.64 && state.flasks > 0 && d >= 9.0) {
          return { type: 'heal', action: 'heal', reason: 'sora_punish_passive_heal' };
        }
        if (d >= 6.0 && d <= 16.0 && stamRatio >= 0.44) {
          const waveId = sora.moeEnabled && sora.activeExpert === 'regularized' ? 'moe_split_wave' : 'attention_wave';
          return { type: 'attack', action: 'attack', attackId: waveId, reason: 'sora_anti_keepaway_wave' };
        }
        if (d >= 3.6 && d <= 7.2 && stamRatio >= 0.46) {
          return { type: 'attack', action: 'attack', attackId: 'blink_reap', reason: 'sora_anti_keepaway_lunge' };
        }
      }

      // 3. MoE Regularized Zoner poke at optimal spacing
      if (
        sora.moeEnabled &&
        sora.activeExpert === 'regularized' &&
        d >= 6.5 &&
        d <= 14.0 &&
        stamRatio >= 0.56 &&
        rngNext(ctx, sora) < 0.18
      ) {
        return { type: 'attack', action: 'attack', attackId: 'moe_split_wave', reason: 'sora_moe_regularized_wave' };
      }

      return null;
    },

    // Primary @51 v2 canonical damage hooks (no duplicate double-firing!)
    onTakeDamage: handleTakeDamage,
    onDealDamage: handleDealDamage,

    onPhase2Shift(state, worldView, ctx) {
      const sora = ensureCustomState(state, worldView, ctx);
      // Phase 2 Silicon Seraph = total distribution shift!
      // P1 priors no longer apply -> loss spikes to NaN, brief glitch tell, Blink paused briefly.
      sora.oodGlitchTimer = sora.phase2KnownPrior ? 0.42 : 0.88;
      sora.lossValue = Number.NaN;
      sora.postBlinkCounterWindow = 0;
      sora.blinkCooldown = Math.max(sora.blinkCooldown, 1.05);

      if (sora.moeEnabled) {
        sora.activeExpert = 'sparse';
        sora.expertTimer = 0;
      }

      emitEvent(ctx, 'employee:state', {
        subtype: 'phase2_shock',
        employeeId: employeeDef.id,
        employeeName: employeeDef.name,
        x: state.x,
        z: state.z,
        detail: { knownPrior: sora.phase2KnownPrior },
      });

      emitEvent(ctx, 'employee_callout', {
        employeeId: employeeDef.id,
        category: 'phase2_shock',
        text: employeeDef.dialogue.phase2Shock[sora.phase2KnownPrior ? 1 : 0],
      });

      syncVisualFlags(state, sora, 0);
    },
  },
};

export default employeeDef;
