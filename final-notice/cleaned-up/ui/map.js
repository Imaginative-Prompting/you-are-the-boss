// Top-down floor plan of the boardroom. X and Z are mapped directly to canvas
// coordinates. Combat uses -Z as forward, with positive yaw toward -X.
const tau = Math.PI * 2;
const gold = '#ffcf79';
const red = '#ff8575';
const cyan = '#82f8f8';
const unit = 17.6;
const center = 301;
const radius = unit * 15;

function ring(c, x, y, r, fill, stroke, width = 1) {
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.stroke();
  }
}
function plate(c) {
  c.save();
  c.translate(center, center);
  c.textAlign = 'center';
  c.fillStyle = '#e5c38c';
  c.font = '600 16px "Barlow Semi Condensed"';
  c.letterSpacing = '3px';
  c.fillText('ELEVATOR', 0, -283);
  c.fillText('EXECUTIVE DESK', 0, 295);
  const floor = c.createRadialGradient(0, 0, 0, 0, 0, radius);
  floor.addColorStop(0, '#272840');
  floor.addColorStop(.78, '#11182a');
  floor.addColorStop(1, '#0d1020');
  ring(c, 0, 0, radius, floor, '#d9ac69', 1.4);
  ring(c, 0, 0, radius+5, '', '#a77f4a');
  ring(c, 0, 0, radius-6, '', '#77542f');
  for (let i = 0; i < 12; i++) {
    c.rotate(tau/12);
    c.fillStyle = '#d3a865';
    c.fillRect(-1, radius+3, 2, 6);
    c.fillStyle = '#dbbe8925';
    c.fillRect(-.5, 3, 1, radius-10);
  }
  for (let i = 0; i < 96; i++) {
    c.rotate(tau/96);
    c.fillStyle = i % 4 ? '#9e7647a1' : '#b7945d';
    c.fillRect(-1, radius - 6, 2, i % 4 ? 2.2 : 4.8);
  }
  for (let i = 5; i <= 10; i+=5) {
    ring(c, 0, 0, i*unit, '', '#9d906558');
    for (const side of [-1,1]) {
      c.fillStyle = '#171d30';
      c.fillRect(i*unit*side-18, -12, 36, 24);
      c.fillStyle = '#bda682';
      c.letterSpacing = '0';
      c.fillText(i + ' m', i*unit*side, 5);
    }
  }
  c.rotate(Math.PI/4);
  c.strokeStyle = '#a37c4e6a';
  c.strokeRect(-27,-27,54,54);
  c.strokeRect(-23,-23,46,46);
  c.restore();
}

function area(c, z, color) {
  c.save();
  c.translate(z.x * unit, z.z * unit);
  c.rotate(-z.yaw);
  c.beginPath();
  if (z.shape === 'line') {
    c.rect(-z.width*unit/2, -z.range*unit, z.width*unit, z.range*unit);
  } else if (z.shape === 'spots') {
    c.arc(0, 0, z.radius*unit, 0, tau);
  } else {
    const half = z.shape === 'arc' ? z.angle/2 : Math.PI;
    const a = -Math.PI/2-half, b = a+half*2;
    if (half >= Math.PI) {
      c.arc(0, 0, z.range*unit, 0, tau);
      if (z.inner) {
        c.moveTo(z.inner*unit, 0);
        c.arc(0, 0, z.inner*unit, 0, tau, true);
      }
    } else {
      c.arc(0, 0, z.range*unit, a, b);
      if (z.inner) c.arc(0, 0, z.inner*unit, b, a, true);
      else c.lineTo(0,0);
    }
    c.closePath();
  }
  c.fillStyle = color + '47';
  c.fill();
  c.strokeStyle = color;
  c.lineWidth = 2;
  c.stroke();
  c.restore();
}

function trail(c, frames, key, t, color) {
  let last;
  c.lineWidth = 2.7;
  c.lineCap = 'round';
  for (const f of frames) {
    if (f.t > t) break;
    if (f.t < t - 2.35) continue;
    if (last && last.phase === f.phase) {
      c.globalAlpha = .86 * (1 - (t-f.t)/2.35);
      c.strokeStyle = f[key].protected ? cyan : color;
      c.beginPath();
      c.moveTo(last[key].x * unit, last[key].z * unit);
      c.lineTo(f[key].x * unit, f[key].z * unit);
      c.stroke();
    }
    last = f;
  }
  c.globalAlpha = 1;
}

function token(c, p, boss, pulse) {
  const color = boss ? gold : red;
  c.save();
  c.translate(p.x*unit, p.z*unit);
  if (p.protected) ring(c,0,0,18,'#122738',cyan,2.7);
  if (pulse > 0) {
    c.globalAlpha = pulse;
    ring(c, 0, 0, 18 + 24*(1-pulse),'', '#fff1cf', 2);
    c.globalAlpha = 1;
  }
  c.rotate(-p.yaw);
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(-4,-14);
  c.lineTo(0,-23);
  c.lineTo(4,-14);
  c.fill();
  c.rotate(p.yaw);
  if (boss) c.rotate(Math.PI/4);
  c.shadowBlur = 9;
  c.shadowColor = '#030711';
  if (boss) {
    c.fillStyle = color;
    c.fillRect(-10,-10,20,20);
    c.fillStyle = '#221925';
    c.fillRect(-6,-6,12,12);
  } else {
    ring(c,0,0,10,'#2f1625',color,4);
  }
  c.shadowBlur = 0;
  ring(c,0,0,3,color);
  c.restore();
}

function interpolate(frames, time, selected) {
  if (Math.abs(time - selected.t) < 1e-6) return selected;
  let index = frames.findIndex(f => f.t >= time);
  if (index === -1) return frames.at(-1);
  const b = frames[index];
  if (index === 0 || b.t === time) return b;
  const a = frames[index-1];
  if (b.phase !== a.phase) return a;
  const u = (time-a.t)/(b.t-a.t);
  const tween = (p,q) => ({
    ...p, x:p.x+(q.x-p.x)*u, z:p.z+(q.z-p.z)*u,
    yaw:p.yaw+Math.atan2(Math.sin(q.yaw-p.yaw),Math.cos(q.yaw-p.yaw))*u
  });
  return {phase:a.phase,boss:tween(a.boss,b.boss),enemy:tween(a.enemy,b.enemy)};
}

export function mapRenderer(canvas) {
  const c = canvas.getContext('2d');
  const backing = document.createElement('canvas');
  backing.width = backing.height = canvas.width;
  const base = backing.getContext('2d');
  base.scale(2,2);
  plate(base);
  c.scale(2,2);
  return (frames, hit, time) => {
    const pose = interpolate(frames, time, hit);
    c.clearRect(0,0,602,602);
    c.drawImage(backing,0,0,602,602);
    c.save();
    c.translate(center,center);
    const delta = time - hit.t;
    const outgoing = hit.target === 'enemy';
    const pulse = delta < 0 ? 0 : Math.max(0,1-delta/.35);
    const show = delta >= 0 && delta <= .56 && hit.phase === pose.phase;
    if (show) {
      c.save();
      c.beginPath();
      c.arc(0,0,radius,0,tau);
      c.clip();
      c.globalAlpha = Math.min(1, (.56-delta)/.19);
      for (const zone of hit.zones) area(c, zone, outgoing ? gold : red);
      c.restore();
    }
    trail(c,frames,'boss',time,gold);
    trail(c,frames,'enemy',time,red);
    token(c,pose.boss,true,outgoing ? 0 : pulse);
    token(c,pose.enemy,false,outgoing ? pulse : 0);
    c.restore();
    return pose;
  };
}
