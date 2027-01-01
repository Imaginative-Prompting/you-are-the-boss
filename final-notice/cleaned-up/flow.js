import { makeRoster } from './roster.js';

// All story beats share one clock. Cinematics, actors, HUD, and audio read
// modeTime so a skip can cut straight to the next beat without stale timers.
const seconds = {
  intro: 7, enter: 2.2, transform: 5, victory: 2.6, defeat: 5, win: 7,
  menu: Infinity, pause: Infinity, fight: Infinity
};
const storageKey = 'clean.halcyon.final-notice.progress.v1';
function readProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved && Number.isSafeInteger(saved.runs) && saved.runs >= 0) {
      const seen = {};
      for (const beat of Object.keys(seconds)) {
        if (saved.seen?.[beat] === true) seen[beat] = true;
      }
      return {
        runs: saved.runs, seen, lastWin: saved.lastWin === true,
        best: Number.isSafeInteger(saved.best) ? Math.max(0, saved.best) : 0,
        bestTime: Number.isFinite(saved.bestTime) && saved.bestTime > 0 ? saved.bestTime : 0,
        wins: Number.isSafeInteger(saved.wins) ? Math.max(0, saved.wins) : 0
      };
    }
  } catch {}
  return { runs: 0, seen: {}, best: 0, wins: 0, lastWin: false, bestTime: 0 };
}
const isResult = mode => mode === 'defeat' || mode === 'win';

// A press at a cut usually belongs to what came before it: the second half of
// a double tap, or one more Escape while hurrying through the scenes. A scene
// can only be skipped once it has begun, and what follows a scene (the fight's
// pause, the choices after a result) waits a moment before it takes a key.
// The first change of form gets longer: A, B and Space are tried as a dodge.
export const canSkip = s => s.modeTime >= (s.mode === 'transform' && !s.seen.transform ? 1 : .4);
// The report of a win took an hour to earn. It stays even for steady tapping.
const afterScene = .4, afterSkip = .6, afterWin = 1.6;

export function init(ctx) {
  const s = ctx.state;
  const history = readProgress();
  const query = new URLSearchParams(globalThis.location?.search || '');
  const preview = query.get('start') === '1' || query.get('practice') === '1';
  let first = true;
  let trainingPhase = 1;
  let complete = false;
  let pausedTime = 0;
  let previousDuels = 0;
  const save = () => {
    if (preview) return;
    try { localStorage.setItem(storageKey, JSON.stringify(history)); } catch {}
  };
  function useRoster(run) {
    s.runNumber = s.run = run;
    s.roster = makeRoster(run);
  }
  Object.assign(s, {
    mode: 'menu', previousMode: null, modeTime: 0, time: 0, modeDuration: Infinity,
    phase: 1, practice: false, paused: false, index: 0, seen: history.seen,
    best: history.best, wins: history.wins, lastWin: history.lastWin, cleared: 0,
    bestTime: history.bestTime, runTime: 0, personalBest: false, keyWait: 0
  });
  useRoster(history.runs + 1);

  function change(mode, reset = false, resumeAt = 0) {
    const previousMode = s.mode;
    s.previousMode = previousMode;
    s.mode = mode;
    s.modeTime = resumeAt;
    s.modeDuration = mode === 'transform' && s.seen.transform ? 1.6 : seconds[mode];
    s.paused = mode === 'pause';
    complete = false;
    if (reset) ctx.emit('duel', { index: s.index, phase: s.phase, practice: s.practice });
    ctx.emit('mode', { mode, previousMode });
  }
  function enter(index) {
    if (s.practice) previousDuels = s.runTime = 0;
    s.index = index;
    s.phase = s.practice ? trainingPhase : 1;
    change('enter', true);
  }
  function clearClock() {
    previousDuels = s.runTime = 0;
    s.personalBest = false;
  }
  function readClock() {
    // Use simulation time. Neither watching a scene nor skipping one
    // affects the time on the final report.
    s.runTime = previousDuels + (s.fightTime || 0);
  }
  function begin(practice, data, replayIntro = false) {
    // A practice shortcut from defeat keeps the exact shift and opening
    // that ended the call, without spending a campaign attempt.
    let run = history.runs + 1;
    if (practice && s.practice) run = s.run;
    const requested = Number(data.run ?? (preview ? query.get('run') : 0));
    if ((practice || preview) && Number.isSafeInteger(requested) && requested > 0) run = requested;
    s.practice = practice;
    trainingPhase = practice && Number(data.phase) === 2 ? 2 : 1;
    clearClock();
    s.cleared = 0;
    if (!practice) {
      history.runs++;
      save();
    }
    useRoster(run);
    s.index = practice || preview ? Math.min(s.roster.length - 1, Math.max(0, Number(data.index) | 0)) : 0;
    if (preview && !practice) s.cleared = s.index;
    s.phase = 1;
    if (!practice && (!s.seen.intro || replayIntro) && !preview) change('intro', true);
    else enter(s.index);
  }
  function transform() {
    if (s.phase === 2) return;
    s.phase = 2;
    ctx.emit('phase', { phase: 2 });
  }
  function finishScene() {
    if (complete || !Number.isFinite(s.modeDuration)) return;
    complete = true;
    s.keyWait = s.mode === 'win' ? afterWin : afterScene;
    if (!s.seen[s.mode]) {
      s.seen[s.mode] = true;
      save();
    }
    switch (s.mode) {
      case 'intro': enter(0); break;
      case 'transform': transform(); change('fight'); break;
      case 'enter': change('fight'); break;
      case 'victory':
        if (s.practice) enter(s.index);
        else if (s.index + 1 < s.roster.length) enter(s.index + 1);
        else change('win');
        break;
      default:
        s.modeTime = Math.max(s.modeTime, s.modeDuration);
        ctx.emit('results', { won: s.mode === 'win', cleared: s.cleared });
    }
  }
  function action(type, data = {}) {
    switch (type) {
      case 'announce':
      case 'start':
      case 'restart':
      case 'practice':
        if (s.mode === 'menu' || isResult(s.mode) || s.mode === 'pause' || type === 'restart') {
          const repeat = type === 'restart' && s.practice;
          begin(type === 'practice' || repeat, repeat ? { index: s.index, phase: trainingPhase } : data, type === 'announce');
        }
        break;
      case 'menu':
        if (s.mode === 'menu') return;
        s.index = 0;
        s.phase = 1;
        s.cleared = 0;
        s.practice = false;
        clearClock();
        useRoster(history.runs + 1);
        change('menu', true);
        break;
      case 'skip':
        if (complete || !Number.isFinite(s.modeDuration) || !canSkip(s)) break;
        finishScene();
        s.keyWait = Math.max(s.keyWait, afterSkip);
        break;
      case 'pause':
        if (data.key && s.keyWait > 0) break;
        if (s.mode === 'fight') {
          pausedTime = s.modeTime;
          change('pause');
        } else if (s.paused) change('fight', false, pausedTime);
        break;
      case 'resume': if (s.paused) change('fight', false, pausedTime); break;
      case 'transform':
        if (s.mode === 'fight' && s.phase === 1) change('transform');
        break;
      case 'kill':
      case 'victory':
        if (s.mode !== 'fight') return;
        readClock();
        if (!s.practice) {
          previousDuels = s.runTime;
          s.cleared = s.index + 1;
          s.best = history.best = Math.max(s.best, s.cleared);
          if (s.cleared === s.roster.length) {
            history.wins = ++s.wins;
            history.lastWin = s.lastWin = true;
            if (s.runTime > 0 && (!s.bestTime || s.runTime < s.bestTime)) {
              history.bestTime = s.bestTime = s.runTime;
              s.personalBest = true;
            }
          }
          save();
        }
        change('victory');
        break;
      case 'die':
      case 'defeat':
        if (s.mode === 'fight' && !s.practice) {
          readClock();
          history.lastWin = s.lastWin = false;
          save();
          change('defeat');
        }
        break;
    }
  }
  ctx.on('nav', event => {
    if (event.mode && event.mode !== s.mode) return;
    if (!['intro', 'enter', 'transform', 'victory'].includes(s.mode)) return;
    if (event.key === 'confirm' || event.key === 'back') {
      event.handled = true;
      action('skip');
    }
  });

  // Direct scene entry for the studio's offline captures and smoke tests.
  function previewScene() {
    const scene = query.get('scene');
    const phase = +query.get('phase') || 1;
    const index = scene === 'win' ? s.roster.length - 1 : +query.get('index');
    begin(query.get('practice') === '1', { index, phase });
    finishScene();
    if (phase === 2 && s.phase !== 2) transform();
    if (scene === 'transform' || scene === 'defeat' || scene === 'victory') action(scene);
    if (scene === 'win') { action('victory'); finishScene(); }
  }
  function update(dt) {
    if (first) {
      first = false;
      if (preview) previewScene();
      else if (s.mode === 'menu') change('menu', true);
    }
    if (!s.paused) s.time += dt;
    if (s.mode === 'fight') readClock();
    if (s.keyWait > 0) s.keyWait -= dt;
    s.modeTime += dt;
    if (s.mode === 'transform' && s.modeTime >= s.modeDuration * 0.5) transform();
    if (s.modeTime >= s.modeDuration) finishScene();
  }
  return { update, action };
}
