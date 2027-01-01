// A post-swing timing diagram for practice. Collect combat events rather than
// sampling the animation clock, so even multiple impacts per frame line up.
// Only the most recent completed action is shown. There are no future tells.
const styles = `
.fn-review {
  position:absolute; left:48px; top:198px; width:400px;
  padding:8px 16px 10px; color:var(--ivory);
  background:linear-gradient(105deg, #0b0e1cef, #111626db 72%, #111626b8);
  border-left:2px solid var(--gold);
  clip-path:polygon(0 0,100% 0,100% calc(100% - 12px),calc(100% - 12px) 100%,0 100%);
  font:500 19px/1.1 var(--body); font-variant-numeric:tabular-nums;
  text-shadow:0 1px 3px #060811;
  pointer-events:none;
}
@media (prefers-reduced-motion:no-preference) {
  .fn-review {animation:fn-review-show .16s ease-out both}
  @keyframes fn-review-show {from{opacity:0;transform:translateY(-4px)}}
}
.fn-review[hidden]{display:none}
.fn-review-head{display:flex;align-items:center;justify-content:space-between;height:24px}
.fn-review-head b{font:600 18px/1 var(--display);letter-spacing:.035em}
.fn-review-head span{font:600 17px/1 var(--body);letter-spacing:.09em;color:#ffda9b}
.fn-review-line{display:flex;align-items:center;gap:10px;margin:3px 0 4px}
.fn-review-label{flex:none;width:47px;font:600 16px/19px var(--body);letter-spacing:.06em}
.fn-review-label span{display:block}
.fn-review-line svg{display:block;flex:1;width:0;height:38px}
.fn-review-text{height:21px;color:#f7eddc;white-space:nowrap}
`;

const gold = '#ffd184';
const cyan = '#83e6ef';
const time = seconds => Math.max(.01, seconds).toFixed(2) + 's';
const last = array => array[array.length - 1];

// Prefer explaining a specific timing decision over reporting raw damage.
function caption({move,pulses,taken,delay}) {
  const end = last(pulses).at;
  const punished = taken.find(t => t > end);
  if (punished) return 'They hit you ' + time(punished-end) + ' into recovery.';
  const caught = pulses.find(p => p.result === 'hit' && p.after != null && p.after < .45);
  if (caught) return 'You hit ' + time(caught.after) + ' after dodge protection ended.';
  const hit = pulses.find(p => p.result === 'hit');
  if (!hit) {
    const avoided = pulses.find(p => p.result === 'roll');
    if (avoided) return 'Dodged with ' + time(avoided.left) + ' of protection left.';
    if (pulses.some(p => p.result === 'block')) return 'Blocked. A grab breaks their guard.';
    return 'They were outside the impact zone.';
  }
  if (taken.some(t => t <= pulses[0].at)) return 'They hit you during your ' + time(move.windup+delay) + ' windup.';
  if (taken.length) return 'They slipped a hit between your strikes.';
  return time(move.windup+delay) + ' windup  ·  ' + time(move.recovery) + ' recovery';
}

function timeline({move,pulses,rolls,delay,taken}) {
  const duration = move.duration + delay;
  const x = t => Math.round(7 + Math.min(1,Math.max(0,t/duration))*294);
  const finish = x(last(pulses).at);
  // Light ticks are quarter-second intervals. The hatched end is recovery.
  let svg = '<path d="M7 10H301M7 29H301" stroke="#fff0cf" opacity=".25"/>';
  for(let t = 0; t <= duration; t += .25) {
    svg += '<path d="M'+x(t)+' 7v25" stroke="#fcf5df" opacity=".13"/>';
  }
  svg += '<path d="M7 10H'+finish+'" stroke="'+gold+'" stroke-width="3" opacity=".75"/>';
  for (let p=finish + 4; p<300; p+=5) {
    svg += '<path d="M'+p+' 13l2 -6" stroke="'+gold+'" opacity=".47"/>';
  }
  for (const r of rolls) {
    const start = x(r.start), width = x(r.end) - start;
    if (width > 0) svg += '<rect x="'+start+'" y="25" width="'+width+'" height="8" fill="'+cyan+'"/>';
  }
  for (const p of pulses) {
    const color = p.result === 'roll' ? cyan : gold;
    svg += '<g transform="translate('+x(p.at)+' 10)">' +
      '<path d="M0 5v19" stroke="'+color+'" stroke-width="1.5" stroke-dasharray="3 2" opacity=".84"/>' +
      '<path d="M0 -6L6 0L0 6L-6 0Z" stroke="'+color+'" stroke-width="2" fill="'+
      (p.result === 'hit' ? gold : '#111626')+'"/></g>';
  }
  // Red pointers show the moments staff made contact during the commitment.
  for (const at of taken) {
    svg += '<path transform="translate('+x(at)+' 10)" d="M-5 10L0 2L5 10Z" fill="#ff7769" stroke="#250e1b"/>';
  }
  return svg;
}

export function init(ctx, ui) {
  const s = ctx.state;
  let current = null, shownAt = -Infinity, panel;
  let name, count, tracks, text;
  // Defer even DOM construction until practice produces a finished swing.
  function build() {
    ui.style(styles);
    panel = document.createElement('aside');
    panel.className = 'fn-review';
    panel.setAttribute('aria-label', 'Performance review');
    panel.innerHTML = `<div class="fn-review-head"><b></b><span></span></div>
      <div class="fn-review-line">
        <div class="fn-review-label"><span style="color:${gold}">YOU</span><span style="color:${cyan}">DODGE</span></div>
        <svg aria-hidden="true" viewBox="0 0 308 38"></svg>
      </div><div class="fn-review-text"></div>`;
    name = panel.querySelector('b');
    count = panel.querySelector('.fn-review-head span');
    tracks = panel.querySelector('svg');
    text = panel.querySelector('.fn-review-text');
    ui.root.append(panel);
  }

  function finish() {
    if (current && s.practice && current.pulses.length) {
      if (!panel) build();
      const hits = current.pulses.filter(p => p.result === 'hit').length;
      name.textContent = current.move.name;
      count.textContent = hits + ' / ' + current.pulses.length + ' HIT' + (current.pulses.length === 1 ? '' : 'S');
      tracks.innerHTML = timeline(current);
      text.textContent = caption(current);
      shownAt = s.fightTime;
    }
    current = null;
  }

  function reset() {
    current = null;
    shownAt = -Infinity;
    if (panel) panel.hidden = true;
  }
  const elapsed = () => s.boss.actionTime + (s.boss.delay || 0);
  function roll(start) {
    const dash = s.enemy.action === 'dash';
    if (dash && !s.enemy.readStep) return;
    const end = start + (dash ? .205 : s.ai.rollSafe);
    if (end > 0) current.rolls.push({start:start+.03, end});
  }
  const off = [
    ctx.on('duel',reset),
    ctx.on('phase',reset),
    ctx.on('attack', ({move}) => {
      if (!s.practice) return;
      finish();
      current = {move, rolls:[], pulses:[], taken:[], delay:0};
      if (s.enemy.action === 'roll' || s.enemy.action === 'dash') roll(-s.enemy.actionTime);
    }),
    ctx.on('roll', () => {
      if (current && s.boss.move) roll(elapsed());
    }),
    ctx.on('dash', () => {
      if (current && s.boss.move) roll(elapsed());
    }),
    ctx.on('strike', ({move}) => {
      if (!current) return;
      current.move = move;
      current.delay = s.boss.delay || 0;
      const at = elapsed();
      const r = last(current.rolls);
      const after = r && at > r.end ? at-r.end : null;
      const left = r ? r.end-at : 0;
      current.pulses.push({at, after, left});
    }),
    ctx.on('hit', data => {
      if (!current || !s.boss.move) return;
      if (data.target === 'boss') current.taken.push(elapsed());
      if (data.target === 'enemy' && current.pulses.length) {
        const pulse = last(current.pulses);
        pulse.result = 'hit';
        if (last(current.rolls)?.start > pulse.at) current.rolls.pop();
      }
    }),
    ctx.on('miss', data => {
      if (current && data.target === 'enemy' && current.pulses.length) last(current.pulses).result = data.reason;
    })
  ];
  return {
    update() {
      if (current && !s.boss.move) finish();
      if (!panel) return;
      const hide = !s.practice || s.mode !== 'fight' || s.fightTime-shownAt > 6.5;
      if (hide !== panel.hidden) panel.hidden = hide;
    },
    dispose() {
      for (const fn of off) fn?.();
      panel?.remove();
    }
  };
}
