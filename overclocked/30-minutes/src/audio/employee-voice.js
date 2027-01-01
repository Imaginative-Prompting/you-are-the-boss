/**
 * Employee Voice Director & Live Talking-Envelope Bridge — OVERCLOCKED: THE LAST ALL-HANDS
 * Owned by Session 91 (@audio).
 *
 * Bridges EMP_VOICE_MANIFEST (174+ voiced MP3 + word-timed JSON lines across all 13 employees)
 * with @88 AudioManager, @80 Overlays (word-timed subtitles), @76 WorkLink Tiles (live active-speaker
 * glow), and @87 Defeat Chair-Takeover animations (`getTalkingAmplitude()`).
 *
 * When attached to AudioManager, delegates playback cleanly through AudioManager's unified
 * `buses.voice` (Penthouse live) and `buses.voiceCall` (WorkLink VoIP EQ) with sidechain ducking
 * and passive AnalyserNode metering — ZERO duplicate playback!
 */

import {
  EMP_VOICE_MANIFEST,
  EMP_VOICE_ACTORS,
  normalizeEmpVoiceId,
  getEmployeeVoiceById,
  getEmployeeVoiceCue,
  getEmployeePreloadList,
} from "./voice-emp-manifest.js";

const SLOT_COOLDOWN_MS = {
  combat: 5200,
  combat_1: 5200,
  combat_2: 5200,
  combat_3: 5200,
  hit_heavy: 5500,
  heal: 3600,
  heal_int: 2800,
  exhausted: 3800,
  feinted: 3200,
  parry: 3200,
  guard_break: 3000,
  pager_stun: 3000,
  tether: 4000,
  tether_snap: 3000,
  fake_heal: 3500,
  call_learn: 5500,
  call_shock: 0,
  call_hijack: 0,
  run10_unmute: 0,
  intro: 0,
  acting_ceo: 0,
  room_wreck_intro: 0,
  p2_react: 0,
  override_p2: 0,
  force_p2: 0,
  helmet_pop: 0,
  defeat: 0,
  takeover: 0,
};

const WORKLINK_SLOTS = new Set([
  "takeover", "call_learn", "call_shock", "call_reaction", "call_hijack", "run10_unmute",
  "react_oven", "react_jacket_swap", "react_hockey_chart", "react_fake_frames",
  "react_keepaway", "react_ticker_up", "react_ticker_dip", "react_supernova",
  "react_p2_call", "react_room_wreck", "react_grab_spam", "react_oven_boom", "react_chandelier",
  "react_chair_spin", "react_wafer_discus", "react_buy_more", "react_pink_slip",
  "react_caster_drift", "react_coolant", "react_laser", "react_rack_drop", "react_quake",
  "react_prism_web", "react_maelstrom", "react_meteor", "react_monolith",
  "react_halos", "react_blink", "react_skybeam",
  "run4_reorg", "run5_brownout", "run7_leak", "run8_halt", "run9_override",
]);

/**
 * Systemic "Living WorkLink Call" reactions:
 * Each gag is tied to a specific colleague watching on WorkLink.
 * ONLY plays if that colleague is STILL ALIVE on the call (not defeated & not actively fighting),
 * so as employees fall and their tiles go dark, the call organically grows eerily quieter
 * until "You're the only one here."
 */
const WORKLINK_REACTION_MAP = {
  oven_pull: [{ empId: "emp_04", slot: "react_oven" }],
  chair_spin: [{ empId: "emp_01", slot: "react_chair_spin" }],
  wafer_discus: [{ empId: "emp_09", slot: "react_wafer_discus" }],
  hockey_stick: [{ empId: "emp_02", slot: "react_hockey_chart" }],
  buy_more: [{ empId: "emp_03", slot: "react_buy_more" }],
  pink_slip: [{ empId: "emp_05", slot: "react_pink_slip" }],
  caster_drift: [{ empId: "emp_12", slot: "react_caster_drift" }],
  coolant: [{ empId: "emp_04", slot: "react_coolant" }],
  laser: [{ empId: "emp_06", slot: "react_laser" }],
  rack_drop: [{ empId: "emp_04", slot: "react_rack_drop" }],
  quake: [{ empId: "emp_02", slot: "react_quake" }],
  frame_gen: [{ empId: "emp_06", slot: "react_fake_frames" }],
  prism_web: [{ empId: "emp_06", slot: "react_prism_web" }],
  maelstrom: [{ empId: "emp_05", slot: "react_maelstrom" }],
  meteor: [{ empId: "emp_08", slot: "react_meteor" }],
  monolith: [{ empId: "emp_07", slot: "react_monolith" }],
  halos: [{ empId: "emp_09", slot: "react_halos" }],
  blink: [{ empId: "emp_13", slot: "react_blink" }],
  skybeam: [{ empId: "emp_03", slot: "react_skybeam" }],
  supernova: [{ empId: "emp_08", slot: "react_supernova" }],
  jacket_vault_swap: [{ empId: "emp_01", slot: "react_jacket_swap" }],
  keepaway: [
    { empId: "emp_07", slot: "react_keepaway" },
    { empId: "emp_09", slot: "react_keepaway" },
  ],
  ticker_up: [{ empId: "emp_03", slot: "react_ticker_up" }],
  ticker_dip: [{ empId: "emp_05", slot: "react_ticker_dip" }],
  phase2_call: [{ empId: "emp_10", slot: "react_p2_call" }],
  room_wreck: [{ empId: "emp_12", slot: "react_room_wreck" }],
  grab_spam: [{ empId: "emp_11", slot: "react_grab_spam" }],
  oven_boom: [{ empId: "emp_04", slot: "react_oven_boom" }],
  chandelier: [{ empId: "emp_09", slot: "react_chandelier" }],
};

const RUN_TWIST_VOICES = {
  4: { empId: "emp_04", slot: "run4_reorg" },
  5: { empId: "emp_12", slot: "run5_brownout" },
  7: { empId: "emp_08", slot: "run7_leak" },
  8: { empId: "emp_03", slot: "run8_halt" },
  9: { empId: "emp_09", slot: "run9_override" },
};

export class EmployeeVoiceDirector {
  constructor({ audioManager = null, eventBus = null, overlays = null } = {}) {
    this.audioManager = audioManager;
    this.eventBus = eventBus;
    this.overlays = overlays;

    this._lastSlotTime = new Map();
    this._combatTurnCounter = new Map();
    this._activeEmployeeId = null;
    this._defeatedSet = new Set();
    this._firedReactions = new Set();
    this._lastCallReactionMs = -Infinity;
    this._grabCounter = 0;
    this._bossPhase = 1;
    this._practiceMode = false;
    this._practiceBarkDone = false;
    this._p2BanterIdx = new Map();
    this._kyleSplitIdx = 0;
    this._activeSpeaker = null;
    this._activeEndTimeMs = 0;
    this._pauseHoldTimer = null;
    this._pauseHoldIdx = 0;

    // Passive RMS envelope tap attached to AudioManager's voice & voiceCall buses
    this._ctx = null;
    this._analyser = null;
    this._analyserData = null;
    this._tappedBuses = new WeakSet();
    this._unsubs = [];
  }

  /**
   * Attach to AudioManager (supports both `attach(audioManager)` from @88 auto-wiring
   * and `attach({ audioManager, eventBus, overlays })`).
   */
  attach(target) {
    if (!target) return this;
    if (typeof target.playVoice === "function" || target.buses) {
      this.audioManager = target;
      if (target.registerModule && target.modules?.empVoice !== this) {
        try { target.registerModule("empVoice", this); } catch {}
      }
      const bus = target._eventBus || target.eventBus;
      if (bus && bus !== this.eventBus) {
        this.detachEvents();
        this.bindEvents(bus);
      }
      this._tapAudioManagerBuses();
      this._hookVoiceEvents();
      return this;
    }
    if (target.audioManager) {
      this.audioManager = target.audioManager;
      this._tapAudioManagerBuses();
      this._hookVoiceEvents();
    }
    const bus = target.eventBus || target.audioManager?._eventBus || target.audioManager?.eventBus;
    if (bus && bus !== this.eventBus) {
      this.detachEvents();
      this.bindEvents(bus);
    }
    if (target.overlays) this.overlays = target.overlays;
    return this;
  }

  _tapAudioManagerBuses() {
    const am = this.audioManager;
    const ctx = am?.ctx || am?.context;
    const buses = am?.getBuses ? am.getBuses() : am?.buses;
    if (!ctx || !buses) return;

    if (this._ctx !== ctx || !this._analyser) {
      this._ctx = ctx;
      this._analyser = ctx.createAnalyser();
      this._analyser.fftSize = 256;
      this._analyser.smoothingTimeConstant = 0.62;
      this._analyserData = new Uint8Array(this._analyser.fftSize);
    }

    // Passive side-tap (analyser is a sink without connecting to destination — zero double audio!)
    for (const key of ["voice", "voiceCall"]) {
      const bus = buses[key];
      if (bus && !this._tappedBuses.has(bus)) {
        try {
          bus.connect(this._analyser);
          this._tappedBuses.add(bus);
        } catch {}
      }
    }
  }

  _hookVoiceEvents() {
    if (this._voiceEventUnsub) return;
    if (typeof this.audioManager?.onVoiceEvent === "function") {
      this._voiceEventUnsub = this.audioManager.onVoiceEvent((ev) => {
        if (!ev) return;
        const empId = normalizeEmpVoiceId(ev.speakerId || ev.empId || ev.lineId);
        if (ev.type === "start" && empId) {
          this._activeSpeaker = {
            id: ev.lineId || ev.id,
            empId,
            speaker: ev.speakerId,
            speakerName: ev.speakerName || EMP_VOICE_ACTORS[empId]?.speakerName || empId,
            mode: ev.mode || "normal",
          };
          this._activeEndTimeMs = performance.now() + ((ev.duration || 3) * 1000);
        } else if (ev.type === "end" && this._activeSpeaker && (!ev.lineId || ev.lineId === this._activeSpeaker.id)) {
          this._activeSpeaker = null;
          this._activeEndTimeMs = 0;
        }
      });
    }
  }

  /** Preload audio buffers + word-timing JSON for an employee via AudioManager cache. */
  async preloadEmployee(empRef) {
    const cues = getEmployeePreloadList(empRef);
    if (!cues.length || !this.audioManager) return;
    await Promise.allSettled(
      cues.map((cue) =>
        Promise.all([
          this.audioManager.loadBuffer ? this.audioManager.loadBuffer(cue.src) : Promise.resolve(),
          this.audioManager.loadWordTimings ? this.audioManager.loadWordTimings(cue.timingSrc) : Promise.resolve(),
        ])
      )
    );
  }

  stop() {
    this._activeSpeaker = null;
    this._activeEndTimeMs = 0;
    if (this.audioManager?.stopVoice) {
      this.audioManager.stopVoice("stopped_by_emp_director");
    }
  }

  /**
   * Play an employee voice line by exact cue ID OR by (empRef, slot).
   * Delegates cleanly through @88 AudioManager so voice ducking, WorkLink VoIP bus,
   * and word-timed subtitles stay 100% unified.
   */
  async play(empRefOrCueId, slot = null, opts = {}) {
    let cue = null;
    if (!slot) {
      cue = getEmployeeVoiceById(empRefOrCueId);
    } else {
      const normSlot = String(slot).replace(/-/g, "_").toLowerCase();
      let variant = opts.variantIndex ?? null;
      if (normSlot === "combat" && variant === null) {
        const eid = normalizeEmpVoiceId(empRefOrCueId) || empRefOrCueId;
        const c = this._combatTurnCounter.get(eid) || 0;
        this._combatTurnCounter.set(eid, c + 1);
        variant = c;
      }
      cue = getEmployeeVoiceCue(empRefOrCueId, normSlot, variant);
    }
    if (!cue) return null;

    const nowMs = performance.now();
    const cooldown = SLOT_COOLDOWN_MS[cue.slot] ?? SLOT_COOLDOWN_MS[cue.category] ?? 2500;
    const cooldownKey = `${cue.empId}:${cue.category || cue.slot}`;
    if (!opts.force && cooldown > 0) {
      const last = this._lastSlotTime.has(cooldownKey) ? this._lastSlotTime.get(cooldownKey) : -Infinity;
      if (nowMs - last < cooldown) return null;
    }
    this._lastSlotTime.set(cooldownKey, nowMs);

    const mode = opts.mode || (WORKLINK_SLOTS.has(cue.slot) || cue.mode === "worklink" ? "worklink" : "normal");
    const priority = opts.priority ?? cue.priority ?? 42;

    this._tapAudioManagerBuses();
    this._activeSpeaker = {
      id: cue.id,
      empId: cue.empId,
      speaker: cue.speaker,
      speakerName: cue.speakerName,
      mode,
    };
    this._activeEndTimeMs = nowMs + ((cue.duration || 3.2) * 1000);

    if (this.audioManager?.playVoice) {
      return this.audioManager.playVoice(cue.id, {
        mode,
        priority,
        interrupt: Boolean(opts.force),
        speakerId: cue.empId,
        speakerName: cue.speakerName,
        speakerRole: cue.speakerRole,
        speakerColor: cue.speakerColor || cue.accentColor,
        text: cue.text,
        ...opts,
      });
    }

    // Fallback if AudioManager not yet initialized: still emit subtitle event
    const duration = cue.duration || Math.max(1.8, cue.text.length * 0.055);
    const startWall = performance.now();
    const payload = {
      id: cue.id,
      empId: cue.empId,
      speakerId: cue.empId,
      speakerName: cue.speakerName,
      speakerRole: cue.speakerRole,
      speakerColor: cue.accentColor,
      text: cue.text,
      jsonUrl: cue.ready ? cue.timingSrc : undefined,
      duration,
      getTime: () => (performance.now() - startWall) / 1000,
      mode,
      priority,
    };
    this.overlays?.showSubtitle?.(payload);
    this.eventBus?.emit?.("subtitle:show", payload);
    return { cue, duration };
  }

  /**
   * Real-time normalized speaking amplitude (0..1) for @87 Chair-Takeover gestures
   * (`rig.setTakeoverPose(..., talkingAmplitude)`) and @76 WorkLink speaking rings!
   * Falls back to natural speech cadence modulation when muted/headless.
   */
  getTalkingAmplitude() {
    const now = performance.now();
    if (!this._activeSpeaker || now > this._activeEndTimeMs) return 0;

    if (this._analyser && this._analyserData && this._ctx?.state === "running" && !this.audioManager?.muted) {
      this._analyser.getByteTimeDomainData(this._analyserData);
      let sumSq = 0;
      for (let i = 0; i < this._analyserData.length; i++) {
        const v = (this._analyserData[i] - 128) / 128;
        sumSq += v * v;
      }
      const rms = Math.sqrt(sumSq / this._analyserData.length);
      if (rms > 0.004) return Math.min(1, rms * 3.6);
    }

    // Smooth syllable-rate fallback envelope when muted/headless so visual animations still live-sync!
    const t = now * 0.001;
    return Math.max(0.12, Math.min(0.85, 0.42 + 0.28 * Math.sin(t * 14.5) + 0.16 * Math.sin(t * 23.1)));
  }

  /** Currently speaking employee metadata (for @76 WorkLink active-speaker border). */
  getActiveSpeaker() {
    if (!this._activeSpeaker || performance.now() > this._activeEndTimeMs) return null;
    return {
      ...this._activeSpeaker,
      amplitude: this.getTalkingAmplitude(),
    };
  }

  /** Start / stop automated WorkLink Corporate Hold announcements while game is paused (@89 Muzak pair!). */
  _startPauseHoldOperator() {
    this._stopPauseHoldOperator();
    const HOLD_IDS = ["worklink_hold_01", "worklink_hold_02", "worklink_hold_03", "worklink_hold_04"];
    const scheduleNext = (delayMs) => {
      this._pauseHoldTimer = setTimeout(() => {
        const cid = HOLD_IDS[this._pauseHoldIdx % HOLD_IDS.length];
        this._pauseHoldIdx += 1;
        const cue = getEmployeeVoiceById(cid);
        if (cue?.ready) {
          this.play(cid, null, { mode: "worklink", priority: 35, force: true });
        }
        scheduleNext(16500);
      }, delayMs);
    };
    scheduleNext(3400);
  }

  _stopPauseHoldOperator() {
    if (this._pauseHoldTimer) {
      clearTimeout(this._pauseHoldTimer);
      this._pauseHoldTimer = null;
    }
    if (this._activeSpeaker?.id?.startsWith("worklink_hold_")) {
      this.stop();
    }
  }

  /** Reset per-run surviving-colleague & reaction dedupe trackers cleanly. */
  resetRunState() {
    this._defeatedSet.clear();
    this._firedReactions.clear();
    this._grabCounter = 0;
    this._bossPhase = 1;
    this._practiceBarkDone = false;
    this._p2BanterIdx.clear();
    this._kyleSplitIdx = 0;
    this._lastCallReactionMs = -Infinity;
  }

  /**
   * Trigger a Living WorkLink call reaction from a STILL-ALIVE watching colleague.
   * Respects once-per-run dedupe & natural spacing so the call feels witty and alive early,
   * then hauntingly quiet as tiles go dark.
   */
  playWorkLinkReaction(topic, opts = {}) {
    if (!topic || this._firedReactions.has(topic)) return null;
    const now = performance.now();
    if (!opts.force && now - this._lastCallReactionMs < 8500) return null;

    const candidates = WORKLINK_REACTION_MAP[topic];
    if (!candidates?.length) return null;

    for (const c of candidates) {
      // Only surviving colleagues NOT currently fighting in the room speak from the call!
      if (this._defeatedSet.has(c.empId)) continue;
      if (c.empId === this._activeEmployeeId && !opts.allowActiveFighter) continue;
      const cue = getEmployeeVoiceCue(c.empId, c.slot);
      if (cue?.ready) {
        this._firedReactions.add(topic);
        this._lastCallReactionMs = now;
        return this.play(c.empId, c.slot, { mode: "worklink", priority: 48, ...opts });
      }
    }
    return null;
  }

  /** Wire canonical src/contracts/events.js & gameplay/cinematic events cleanly. */
  bindEvents(eventBus) {
    if (!eventBus?.on) return;
    this.eventBus = eventBus;
    const on = (evt, fn) => {
      const unsub = eventBus.on(evt, fn);
      if (typeof unsub === "function") this._unsubs.push(unsub);
    };

    const pickEmp = (p) => normalizeEmpVoiceId(p?.employeeId || p?.empId || p?.employee?.id || p?.employee?.index || p?.id) || this._activeEmployeeId;

    on("wave:started", (p) => {
      const emp = p?.employee || p;
      const eid = normalizeEmpVoiceId(emp?.id || emp?.index || ((p?.waveIndex ?? 0) + 1));
      if (!eid) return;
      this._activeEmployeeId = eid;
      this.preloadEmployee(eid);

      // Context-aware entrance line!
      this._bossPhase = p?.phase || 1;
      let slot = "intro";
      if ((emp?.isUsurper || p?.isUsurper) && getEmployeeVoiceCue(eid, "acting_ceo")?.ready) {
        slot = "acting_ceo";
      } else if (eid === "emp_10" && (emp?.isUsurper || p?.isUsurper) && getEmployeeVoiceCue("emp_10", "nemesis")?.ready) {
        slot = "nemesis";
      } else if (eid === "emp_12" && (p?.reason === "room_wreck" || emp?.roomWreckTrigger) && getEmployeeVoiceCue("emp_12", "room_wreck_intro")?.ready) {
        slot = "room_wreck_intro";
      } else if (eid === "emp_13" && (p?.kyleMode === "smoke_test" || emp?.kyleMode === "smoke_test") && getEmployeeVoiceCue("emp_13", "run10_smoke")?.ready) {
        slot = "run10_smoke";
      }
      this.play(eid, slot, { priority: 64 });
    });

    on("run:started", (p) => {
      this.resetRunState();
      this._practiceMode = Boolean(p?.mode === "PRACTICE" || p?.practice);
      const rc = Number(p?.runCount || p?.run || 0);
      const twist = RUN_TWIST_VOICES[rc];
      if (!this._practiceMode && twist) {
        setTimeout(() => this.play(twist.empId, twist.slot, { mode: "worklink", priority: 60 }), 3800);
      }
    });

    on("emp:attack:start", (p) => {
      const eid = pickEmp(p);
      if (!eid) return;
      const moveId = String(p?.moveId || p?.moveName || "").toLowerCase();
      if (eid === "emp_12" && moveId.includes("breaker") && getEmployeeVoiceCue(eid, "breaker")?.ready) {
        this.play(eid, "breaker", { priority: 46 });
        return;
      }
      if (eid === "emp_03" && moveId.includes("variant") && getEmployeeVoiceCue(eid, "pivot")?.ready) {
        this.play(eid, "pivot", { priority: 44 });
        return;
      }
      // Maren #001 & Kyle Phase 2 bespoke mid-fight banter!
      if (this._bossPhase === 2 && (eid === "emp_10" || eid === "emp_13") && Math.random() < 0.45) {
        const idx = this._p2BanterIdx.get(eid) || 0;
        this._p2BanterIdx.set(eid, idx + 1);
        const cue = getEmployeeVoiceCue(eid, "p2_banter", idx);
        if (cue?.ready) {
          this.play(cue.id, null, { priority: 50 });
          return;
        }
      }
      // Occasional organic combat bark (cooldown-gated at 5.2s in SLOT_COOLDOWN_MS)
      if (Math.random() < 0.34) {
        this.play(eid, "combat", { priority: 38 });
      }
    });

    on("kyle_gold_split", () => {
      const cue = getEmployeeVoiceCue("emp_13", "split", this._kyleSplitIdx++);
      if (cue?.ready) this.play(cue.id, null, { priority: 54 });
    });
    on("kyle_nohit_broken", () => this.play("emp_13", "nohit_broken", { priority: 56 }));

    on("employee_force_phase2", (p) => {
      const eid = pickEmp(p);
      if (eid === "emp_10" || p?.reason === "maren_override") {
        this.play("emp_10", "override_p2", { force: true, priority: 84 });
      } else if (eid === "emp_13" || p?.reason === "kyle_speedrun_push") {
        this.play("emp_13", "force_p2", { force: true, priority: 84 });
      }
    });

    on("employee:state", (p) => {
      const sub = p?.subtype;
      if (!sub) return;
      const eid = pickEmp(p);
      if (!eid) return;
      if (sub === "fake_heal_bait" && getEmployeeVoiceCue(eid, "fake_heal")?.ready) {
        this.play(eid, "fake_heal", { priority: 52 });
      } else if (sub === "ood_glitch" && getEmployeeVoiceCue(eid, "ood")?.ready) {
        this.play(eid, "ood", { priority: 48 });
      } else if (sub === "bow_interrupted" && getEmployeeVoiceCue("emp_13", "bow_hit")?.ready) {
        this.play("emp_13", "bow_hit", { force: true, priority: 66 });
      } else if (sub === "phase2_shock") {
        this.play(eid, "p2_react", { priority: 72 });
      }
    });

    on("emp:exhausted", (p) => this.play(pickEmp(p), "exhausted", { priority: 50 }));
    on("emp:heal:start", (p) => {
      const eid = pickEmp(p);
      const slot = (p?.isFake || p?.fake) && getEmployeeVoiceCue(eid, "fake_heal")?.ready ? "fake_heal" : "heal";
      this.play(eid, slot, { priority: 48 });
    });
    on("emp:heal:interrupted", (p) => {
      const eid = pickEmp(p);
      if (getEmployeeVoiceCue(eid, "heal_int")?.ready) this.play(eid, "heal_int", { priority: 54 });
    });
    on("emp:block", (p) => {
      if (!p?.guardBroken) return;
      const eid = pickEmp(p);
      if (getEmployeeVoiceCue(eid, "guard_break")?.ready) this.play(eid, "guard_break", { priority: 56 });
    });
    on("emp:parry", (p) => {
      const eid = pickEmp(p);
      if (getEmployeeVoiceCue(eid, "parry")?.ready) this.play(eid, "parry", { priority: 52 });
    });
    on("emp:pager_stun", () => this.play("emp_04", "pager_stun", { priority: 58 }));
    on("emp:tether_apply", () => this.play("emp_11", "tether", { priority: 52 }));
    on("emp:tether_break", () => this.play("emp_11", "tether_snap", { priority: 54 }));
    on("emp:helmet_pop", () => this.play("emp_13", "helmet_pop", { force: true, priority: 74 }));
    on("kyle_bow_honored", () => this.play("emp_13", "bow_honored", { priority: 58 }));
    on("kyle_bow_disrespected", () => this.play("emp_13", "bow_hit", { priority: 62 }));

    on("combat:counter_bait", (p) => this.play(pickEmp(p), "feinted", { priority: 62 }));
    on("worklink:feinted", (p) => this.play(pickEmp(p), "feinted", { priority: 62 }));
    on("worklink_feinted", (p) => this.play(pickEmp(p), "feinted", { priority: 62 }));

    on("boss:phase2:start", (p) => {
      this._bossPhase = 2;
      const eid = pickEmp(p) || normalizeEmpVoiceId(p?.forcedBy);
      if (!eid) return;
      const forced = Boolean(p?.forcedByEmployee || p?.forcedBy || p?.reason === "maren_override" || p?.reason === "kyle_speedrun_push");
      if (forced && eid === "emp_10" && getEmployeeVoiceCue("emp_10", "override_p2")?.ready) {
        this.play("emp_10", "override_p2", { priority: 72 });
      } else if (forced && eid === "emp_13" && getEmployeeVoiceCue("emp_13", "force_p2")?.ready) {
        this.play("emp_13", "force_p2", { priority: 72 });
      } else {
        this.play(eid, "p2_react", { priority: 70 });
      }
    });

    on("emp:dead", (p) => {
      const eid = pickEmp(p);
      if (eid) this._defeatedSet.add(eid);
      const slot = eid === "emp_13" && Math.random() < 0.45 && getEmployeeVoiceCue("emp_13", "defeat_alt")?.ready ? "defeat_alt" : "defeat";
      this.play(eid, slot, { force: true, priority: 78 });
    });

    on("emp:hit", (p) => {
      const dmg = Number(p?.damage || 0);
      const isHeavy = dmg >= 80 || Boolean(p?.isRollCatch || p?.isCounter);
      if (!isHeavy || Math.random() > 0.45) return;
      const eid = pickEmp(p);
      if (eid && getEmployeeVoiceCue(eid, "hit_heavy")?.ready) {
        this.play(eid, "hit_heavy", { priority: 36 });
      }
    });

    // Living WorkLink call reactions to Boss attacks, arena gags, stock moves & secret hijacks
    const handleState = (p) => {
      const st = String(p?.next || p?.state || p?.to || "").toUpperCase();
      if (st === "PAUSED") {
        this._startPauseHoldOperator();
      } else {
        this._stopPauseHoldOperator();
        if (st === "MENU" || st === "OPENING") this.resetRunState();
      }
    };
    on("game:state", handleState);
    on("state:changed", handleState);
    on("worklink:tile", (p) => {
      if (p?.state === "dark" || p?.defeated) {
        const eid = normalizeEmpVoiceId(p?.employeeId || p?.empId || p?.id);
        if (eid) this._defeatedSet.add(eid);
      }
    });
    on("boss:attack:active", (p) => {
      const aid = String(p?.attackId || p?.id || "").toLowerCase();
      if (aid.includes("oven")) this.playWorkLinkReaction("oven_pull");
      else if (aid.includes("cleave") || aid.includes("chair_cleave")) this.playWorkLinkReaction("chair_spin");
      else if (aid.includes("discus") || aid.includes("wafer_discus")) this.playWorkLinkReaction("wafer_discus");
      else if (aid.includes("hockey")) this.playWorkLinkReaction("hockey_stick");
      else if (aid.includes("buy_more") || aid.includes("barrage") || aid.includes("missile")) this.playWorkLinkReaction("buy_more");
      else if (aid.includes("pink_slip") || aid.includes("grab")) this.playWorkLinkReaction("pink_slip");
      else if (aid.includes("drift") || aid.includes("caster")) this.playWorkLinkReaction("caster_drift");
      else if (aid.includes("coolant")) this.playWorkLinkReaction("coolant");
      else if (aid.includes("laser")) this.playWorkLinkReaction("laser");
      else if (aid.includes("rack")) this.playWorkLinkReaction("rack_drop");
      else if (aid.includes("quake")) this.playWorkLinkReaction("quake");
      else if (aid.includes("frame")) this.playWorkLinkReaction("frame_gen");
      else if (aid.includes("prism_cataclysm") || aid.includes("prism_web")) this.playWorkLinkReaction("prism_web");
      else if (aid.includes("maelstrom") || aid.includes("fan")) this.playWorkLinkReaction("maelstrom");
      else if (aid.includes("meteor") || aid.includes("matrix")) this.playWorkLinkReaction("meteor");
      else if (aid.includes("monolith") || aid.includes("prison")) this.playWorkLinkReaction("monolith");
      else if (aid.includes("halo") || aid.includes("sawblade")) this.playWorkLinkReaction("halos");
      else if (aid.includes("blink") || aid.includes("bandwidth")) this.playWorkLinkReaction("blink");
      else if (aid.includes("skybeam") || aid.includes("stock_split")) this.playWorkLinkReaction("skybeam");
      else if (aid.includes("supernova")) {
        if (this._activeEmployeeId === "emp_10" && getEmployeeVoiceCue("emp_10", "p2_banter_5")?.ready) {
          this.play("emp_10", "p2_banter_5", { priority: 58 });
        } else {
          this.playWorkLinkReaction("supernova");
        }
      }
    });
    on("boss:grab:connect", () => {
      this._grabCounter += 1;
      if (this._grabCounter === 2) this.playWorkLinkReaction("grab_spam");
    });
    on("boss:hit", (p) => {
      if (this._practiceMode && !this._practiceBarkDone && this._activeEmployeeId === "emp_01") {
        this._practiceBarkDone = true;
        this.play("emp_01", "practice_mode", { priority: 60 });
        return;
      }
      if ((p?.damage || 0) >= 55) this.playWorkLinkReaction("ticker_dip");
    });
    on("wave:cleared", () => {
      setTimeout(() => this.playWorkLinkReaction("ticker_up"), 2600);
    });
    on("arena:easter_egg_triggered", (p) => {
      const id = String(p?.id || "").toLowerCase();
      if (id.includes("jacket")) this.playWorkLinkReaction("jacket_vault_swap");
      else if (id.includes("oven")) this.playWorkLinkReaction("oven_boom");
      else if (id.includes("chandelier")) this.playWorkLinkReaction("chandelier");
      else if (id.includes("qa_devkit")) this.play("emp_13", "run10_unmute", { mode: "worklink", priority: 76 });
    });
    on("arena:interactive", (p) => {
      const k = String(p?.kind || p?.id || "").toLowerCase();
      if (k.includes("jacket")) this.playWorkLinkReaction("jacket_vault_swap");
      else if (k.includes("oven")) this.playWorkLinkReaction("oven_boom");
      else if (k.includes("chandelier")) this.playWorkLinkReaction("chandelier");
    });
    on("arena:prop:destroyed", (p) => {
      if ((p?.destructionRatio || 0) >= 0.42) this.playWorkLinkReaction("room_wreck");
    });
    on("meta:secret", (p) => {
      const eid = normalizeEmpVoiceId(p?.secretId || p?.employeeId || p?.id);
      if (eid === "emp_11") this.play("emp_11", "call_hijack", { mode: "worklink", force: true, priority: 76 });
      else if (eid === "emp_12") this.play("emp_12", "call_hijack", { mode: "worklink", force: true, priority: 76 });
      else if (eid === "emp_13") this.play("emp_13", "run10_unmute", { mode: "worklink", force: true, priority: 76 });
    });
    on("emp:bark", (p) => this.play(pickEmp(p), p?.slot || "combat"));

    on("worklink:learning", (p) => {
      if (p?.habit === "keepaway" || p?.type === "keepaway" || p?.category === "keepaway") {
        if (this.playWorkLinkReaction("keepaway")) return;
      }
      const eid = normalizeEmpVoiceId(p?.speakerEmpId || p?.employeeId || p?.empId);
      if (eid && !this._defeatedSet.has(eid)) this.play(eid, "call_learn", { mode: "worklink", priority: 50 });
    });
    on("worklink:learn_callout", (p) => {
      if (p?.habit === "keepaway" || p?.type === "keepaway" || p?.category === "keepaway") {
        if (this.playWorkLinkReaction("keepaway")) return;
      }
      const eid = normalizeEmpVoiceId(p?.speakerEmpId || p?.employeeId || p?.empId);
      if (eid && !this._defeatedSet.has(eid)) this.play(eid, "call_learn", { mode: "worklink", priority: 50 });
    });

    on("cinematic:takeover", (p) => {
      const eid = pickEmp(p);
      if (eid) this.play(eid, "takeover", { mode: "worklink", force: true, priority: 95 });
    });
  }

  detachEvents() {
    this._stopPauseHoldOperator();
    for (const fn of this._unsubs) {
      try { fn(); } catch {}
    }
    this._unsubs = [];
    if (this._voiceEventUnsub) {
      try { this._voiceEventUnsub(); } catch {}
      this._voiceEventUnsub = null;
    }
  }
}

export const employeeVoiceDirector = new EmployeeVoiceDirector();
export { EMP_VOICE_MANIFEST, EMP_VOICE_ACTORS };
export default employeeVoiceDirector;
