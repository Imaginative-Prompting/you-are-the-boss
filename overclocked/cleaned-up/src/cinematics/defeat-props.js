/**
 * src/cinematics/defeat-props.js
 * Procedural 3D Props, Lighting Accent Rig, and Per-Employee Takeover Profiles
 * for the Defeat Chair-Takeover directed scene (src/cinematics/scene-defeat.js).
 *
 * Owner: Session 87 (@cinematics)
 *
 * Features:
 *  - Skidding rimless titanium glasses (+ repeat-loss cracked glasses pile!)
 *  - Draped quilted black biker leather jacket (procedural diamond-stitch bump/roughness)
 *  - Phase 2 Backup Chair hydraulic emerald floor hatch & coolant vapor
 *  - 13 bespoke procedural 3D foreground desk props (1 unique signature prop per employee)
 *  - Curved holographic executive desk takeover ticker ribbon
 *  - Per-employee signature rim/key accent light blend
 *  - Clean dispose() freeing all temporary geometries, materials, and CanvasTextures
 */

// ---------------------------------------------------------------------------
// CANONICAL 13-EMPLOYEE TAKEOVER PROFILES
// ---------------------------------------------------------------------------

export const TAKEOVER_PROFILES = Object.freeze([
  {
    index: 1,
    id: 'emp-01',
    slug: 'emp-01-devon',
    voiceId: 'emp_01_takeover',
    name: 'Devon',
    fullName: 'Devon Park',
    role: 'Summer Intern (2 wks)',
    newTitle: 'Interim CEO (Unpaid Extension)',
    accentHex: '#4CFF88',
    keyTintHex: '#FFE0B5',
    rimTintHex: '#35FF82',
    tickerText: '$VRDT +4.2%  •  INTERNSHIP EXTENDED  •  GOOD OAT MILK RESTORED IMMEDIATELY',
    fallbackSpeech:
      "Uh—hi everyone? Am I unmuted? Cool. Effective immediately, layoffs are canceled, my internship is extended, and we're getting the good oat milk back.",
    coworkerChats: [
      { sender: 'Chloe', text: 'Wait did the summer intern just beat Jett?!' },
      { sender: 'Priya', text: 'Honestly the oat milk policy already beats Q3 guidance.' },
      { sender: 'Toby', text: 'Putting Devon on the exec distro right now.' },
    ],
    reactions: ['👏', '🔥', '🎉'],
    posture: {
      recline: 0.10,
      swivelOvershoot: 0.42, // spins slightly too far, catches desk!
      chairDrop: 0.20,
      jacketScale: 1.18, // hilariously oversized leather jacket
      gestureStyle: 'nervous',
      hipOffsetY: -0.02,
    },
    propKind: 'coldbrew_cardboard',
    repeatBadgeText: 'CEO DEVON (STILL TEMP)',
    speechDurationSec: 12.3,
  },
  {
    index: 2,
    id: 'emp-02',
    slug: 'emp-02-chloe',
    voiceId: 'emp_02_takeover',
    name: 'Chloe',
    fullName: 'Chloe Bennett',
    role: 'UX Designer (4 mos)',
    newTitle: 'Chief Design Officer & CEO',
    accentHex: '#7BE8D8',
    keyTintHex: '#FFF0E6',
    rimTintHex: '#5CE6D2',
    tickerText: '$VRDT  •  BRAND REFRESH LIVE  •  NEON GREEN GRADIENTS DEPRECATED',
    fallbackSpeech:
      'First executive order: layoffs are canceled, we are deleting every neon green gradient in this building, and we are finally shipping a usable font.',
    coworkerChats: [
      { sender: 'Devon', text: 'The kerning on the layoff banner WAS pretty bad.' },
      { sender: 'Elena', text: 'Please keep dark mode though!' },
      { sender: 'Marcus', text: 'Rebranding mid-call is actually elite growth.' },
    ],
    reactions: ['👏', '✨', '👍'],
    posture: {
      recline: 0.14,
      swivelOvershoot: 0.14,
      chairDrop: 0.16,
      jacketScale: 1.05,
      gestureStyle: 'crisp',
      hipOffsetY: 0.0,
    },
    propKind: 'swatch_ringlight',
    repeatBadgeText: 'DESIGN SYSTEM v2.0',
    speechDurationSec: 11.3,
  },
  {
    index: 3,
    id: 'emp-03',
    slug: 'emp-03-marcus',
    voiceId: 'emp_03_takeover',
    name: 'Marcus',
    fullName: 'Marcus Vance',
    role: 'Growth Hacker (11 mos)',
    newTitle: 'Chief Disruption Officer',
    accentHex: '#FFB830',
    keyTintHex: '#FFE2B8',
    rimTintHex: '#FF9E22',
    tickerText: '$VRDT +1000X  •  LEGACY LEADERSHIP SUNSETTED  •  Q1 GROWTH SPRINT LIVE',
    fallbackSpeech:
      "Hey team, quick pivot. Legacy leadership has been sunsetted. Good news: layoffs are reversed. Bad news: we're moving to a hundred percent commission-only growth sprint. Let's crush Q1.",
    coworkerChats: [
      { sender: 'Priya', text: 'He literally vested 30 days early by throwing a chair.' },
      { sender: 'Toby', text: 'Wait—commission-only for engineering?!' },
      { sender: 'Devon', text: 'Did he just stick a sticky note on the keynote camera?' },
    ],
    reactions: ['🔥', '👏', '💀'],
    posture: {
      recline: 0.06, // leans way too close to webcam!
      swivelOvershoot: 0.28,
      chairDrop: 0.14,
      jacketScale: 1.02,
      gestureStyle: 'fingerguns',
      hipOffsetY: 0.0,
    },
    propKind: 'sticky_funnel',
    repeatBadgeText: 'VARIANT B APPROVED',
    speechDurationSec: 12.2,
  },
  {
    index: 4,
    id: 'emp-04',
    slug: 'emp-04-priya',
    voiceId: 'emp_04_takeover',
    name: 'Priya',
    fullName: 'Priya Nair',
    role: 'DevOps Engineer (2 yrs)',
    newTitle: 'Incident Commander & CEO',
    accentHex: '#30E8C8',
    keyTintHex: '#D8F2EE',
    rimTintHex: '#20D8B8',
    tickerText: '$VRDT  •  SEV-0 RESOLVED  •  ROOT CAUSE: EXECUTIVE LAYER  •  NO FRIDAY DEPLOYS',
    fallbackSpeech:
      "Incident resolved. Root cause was the executive layer. I've rolled back the layoffs, locked production for Friday, and I'm going back to sleep.",
    coworkerChats: [
      { sender: 'Darius', text: 'Cleanest rollback of the fiscal year.' },
      { sender: 'Sora', text: 'Post-mortem is one sentence long.' },
      { sender: 'Elena', text: 'No Friday deploys? She has my vote forever.' },
    ],
    reactions: ['👏', '👍', '☕'],
    posture: {
      recline: 0.20,
      swivelOvershoot: 0.06,
      chairDrop: 0.18,
      jacketScale: 1.0,
      gestureStyle: 'deadpan',
      hipOffsetY: 0.0,
    },
    propKind: 'uptime_thermos',
    repeatBadgeText: '99.999% UPTIME',
    speechDurationSec: 12.0,
  },
  {
    index: 5,
    id: 'emp-05',
    slug: 'emp-05-toby',
    voiceId: 'emp_05_takeover',
    name: 'Toby',
    fullName: 'Toby Brooks',
    role: 'Product Manager (3.5 yrs)',
    newTitle: 'VP of Executive Alignment',
    accentHex: '#6E9CFF',
    keyTintHex: '#E0EAFF',
    rimTintHex: '#5A8CFF',
    tickerText: '$VRDT  •  LAYOFFS DE-SCOPED  •  JETT MOVED TO Q4 ICEBOX BACKLOG',
    fallbackSpeech:
      "Love the energy in this room. Let's put a pin in the layoffs—I'm moving Jett to the Q4 backlog and scheduling a quick alignment sync for everyone.",
    coworkerChats: [
      { sender: 'Chloe', text: 'Please not another recurring sync...' },
      { sender: 'Gideon', text: 'He brought a second whiteboard into the penthouse.' },
      { sender: 'Priya', text: 'Moving the CEO to the icebox is ruthless.' },
    ],
    reactions: ['👏', '✋', '📋'],
    posture: {
      recline: 0.12,
      swivelOvershoot: 0.10,
      chairDrop: 0.16,
      jacketScale: 1.0,
      gestureStyle: 'presenter',
      hipOffsetY: 0.0,
    },
    propKind: 'roadmap_board',
    repeatBadgeText: 'Q4 BACKLOG: JETT',
    speechDurationSec: 11.1,
  },
  {
    index: 6,
    id: 'emp-06',
    slug: 'emp-06-elena',
    voiceId: 'emp_06_takeover',
    name: 'Elena',
    fullName: 'Elena Novak',
    role: 'Sr. Graphics Eng (5 yrs)',
    newTitle: 'Chief Rendering Officer',
    accentHex: '#38E4FF',
    keyTintHex: '#DCF4FF',
    rimTintHex: '#E048FF',
    tickerText: '$VRDT  •  NATIVE RESOLUTION RESTORED  •  PHANTOM FRAMES DISABLED',
    fallbackSpeech:
      "Turns out real frames beat fake ones. Effective immediately, layoffs are canceled and we're reallocating the leather-jacket budget to the shader team.",
    coworkerChats: [
      { sender: 'Sora', text: 'Wait—did she just toggle wireframe on the penthouse?!' },
      { sender: 'Gideon', text: 'About time we shipped real geometry.' },
      { sender: 'Chloe', text: 'The frame pacing in here feels way better already.' },
    ],
    reactions: ['🔥', '👏', '✨'],
    posture: {
      recline: 0.15,
      swivelOvershoot: 0.08,
      chairDrop: 0.15,
      jacketScale: 1.02,
      gestureStyle: 'cool',
      hipOffsetY: 0.0,
    },
    propKind: 'wireframe_holo',
    repeatBadgeText: 'NATIVE 4K // 0 FAKE',
    speechDurationSec: 10.8,
  },
  {
    index: 7,
    id: 'emp-07',
    slug: 'emp-07-darius',
    voiceId: 'emp_07_takeover',
    name: 'Darius',
    fullName: 'Darius Grant',
    role: 'Staff Security (7 yrs)',
    newTitle: 'Chief Zero-Trust Officer',
    accentHex: '#FF385C',
    keyTintHex: '#D6ECFF',
    rimTintHex: '#FF2A50',
    tickerText: '$VRDT  •  EXECUTIVE CREDENTIALS REVOKED  •  ROTATE PASSWORDS BY 5 PM',
    fallbackSpeech:
      'Access revoked. Zero-trust starts at the top. Layoffs are nullified—everybody rotate your hardware keys by five, and stop sharing root passwords in chat.',
    coworkerChats: [
      { sender: 'Priya', text: 'He shredded Jett’s keycard live on camera.' },
      { sender: 'Toby', text: 'My badge still works, right?!' },
      { sender: 'Maren', text: 'Good form, Darius.' },
    ],
    reactions: ['👏', '🔒', '🔥'],
    posture: {
      recline: 0.08,
      swivelOvershoot: 0.02,
      chairDrop: 0.12,
      jacketScale: 0.98,
      gestureStyle: 'stern',
      hipOffsetY: 0.02,
    },
    propKind: 'shredder_lock',
    repeatBadgeText: 'ACCESS: REVOKED',
    speechDurationSec: 12.4,
  },
  {
    index: 8,
    id: 'emp-08',
    slug: 'emp-08-sora',
    voiceId: 'emp_08_takeover',
    name: 'Sora',
    fullName: 'Sora Takahashi',
    role: 'Principal ML (9 yrs)',
    newTitle: 'Principal Architecture Lead',
    accentHex: '#B678FF',
    keyTintHex: '#ECE0FF',
    rimTintHex: '#38E8FF',
    tickerText: '$VRDT  •  LOSS CONVERGED  •  1 REDUNDANT EXECUTIVE PARAMETER PRUNED',
    fallbackSpeech:
      'The model converged on a simpler architecture. We pruned one redundant parameter at the executive node. Layoffs are reverted; compute clusters are back online.',
    coworkerChats: [
      { sender: 'Elena', text: 'Coldest loss-curve joke in company history.' },
      { sender: 'Darius', text: 'She predicted his swivel on frame three.' },
      { sender: 'Gideon', text: 'Statistically sound.' },
    ],
    reactions: ['👏', '🧠', '✨'],
    posture: {
      recline: 0.16,
      swivelOvershoot: 0.03,
      chairDrop: 0.14,
      jacketScale: 1.0,
      gestureStyle: 'analytical',
      hipOffsetY: 0.0,
    },
    propKind: 'neural_holo',
    repeatBadgeText: 'PARAMS PRUNED: 1',
    speechDurationSec: 12.2,
  },
  {
    index: 9,
    id: 'emp-09',
    slug: 'emp-09-gideon',
    voiceId: 'emp_09_takeover',
    name: 'Gideon',
    fullName: 'Gideon Shaw',
    role: 'Distinguished Architect (12 yrs)',
    newTitle: 'Chief Silicon Architect',
    accentHex: '#F0B84C',
    keyTintHex: '#FFE8C2',
    rimTintHex: '#E6A832',
    tickerText: '$VRDT  •  12 YEARS OF EXEC DEBT REFACTORED  •  TAPE-OUT BACK ON SCHEDULE',
    fallbackSpeech:
      'Twelve years of executive technical debt, finally refactored. Take the afternoon off. Tomorrow morning we build real silicon without the kitchen oven.',
    coworkerChats: [
      { sender: 'Maren', text: 'Took us twelve years, Gideon.' },
      { sender: 'Priya', text: 'Wait—we actually get the afternoon off?!' },
      { sender: 'Elena', text: 'Absolute legend.' },
    ],
    reactions: ['👏', '🔥', '👍'],
    posture: {
      recline: 0.18,
      swivelOvershoot: 0.0,
      chairDrop: 0.10,
      jacketScale: 0.98,
      gestureStyle: 'gravitas',
      hipOffsetY: 0.02,
    },
    propKind: 'wafer_gavel',
    repeatBadgeText: 'TAPE-OUT: APPROVED',
    speechDurationSec: 12.1,
  },
  {
    index: 10,
    id: 'emp-10',
    slug: 'emp-10-maren',
    voiceId: 'emp_10_takeover',
    name: 'Maren',
    fullName: 'Maren Lindqvist',
    role: 'Co-Founder & Fellow (16 yrs)',
    newTitle: 'Co-Founder & CEO (#001)',
    accentHex: '#F5D076',
    keyTintHex: '#FFF0D4',
    rimTintHex: '#4CFF6A',
    tickerText: '$VRDT  •  FOUNDER #001 ASSUMES COMMAND  •  ALL-HANDS ADJOURNED',
    fallbackSpeech:
      'I etched the first wafer in this company, Jett. You just wore the jacket. Layoffs are rescinded. All-hands adjourned—everybody back to your benches.',
    coworkerChats: [
      { sender: 'Gideon', text: 'Welcome back to the chair, Number One.' },
      { sender: 'Sora', text: 'Original silicon never loses.' },
      { sender: 'Devon', text: 'Chills. Literal chills.' },
    ],
    reactions: ['👏', '👑', '🔥'],
    posture: {
      recline: 0.20,
      swivelOvershoot: 0.0,
      chairDrop: 0.08,
      jacketScale: 0.96, // fits her effortlessly, poised
      gestureStyle: 'founder',
      hipOffsetY: 0.02,
    },
    propKind: 'founder_badge',
    repeatBadgeText: 'REV 0.1 // #001',
    speechDurationSec: 14.8,
  },
  {
    index: 11,
    id: 'emp-11',
    slug: 'emp-11-auditor',
    voiceId: 'emp_11_takeover',
    name: 'Quinn Hale',
    fullName: 'Quinn Hale (External)',
    role: 'Compliance Auditor (Secret)',
    newTitle: 'Court-Appointed Receiver',
    accentHex: '#E02444',
    keyTintHex: '#FFE4E8',
    rimTintHex: '#FF2A4B',
    tickerText: '$VRDT TRADING HALTED  •  SECTION 4B-9 VIOLATION  •  PENTHOUSE IN RECEIVERSHIP',
    fallbackSpeech:
      'Section four-B, subsection nine: unilateral mass severance without documented H R sign-off. The penthouse, the jacket vault, and this chair are now under receivership.',
    coworkerChats: [
      { sender: 'Toby', text: 'She literally stamped the camera lens!!' },
      { sender: 'Darius', text: 'Honestly the paperwork checks out.' },
      { sender: 'Priya', text: 'Does receivership include dental?' },
    ],
    reactions: ['😱', '📋', '👏'],
    posture: {
      recline: 0.06,
      swivelOvershoot: 0.0,
      chairDrop: 0.10,
      jacketScale: 0.98,
      gestureStyle: 'stamp',
      hipOffsetY: 0.01,
    },
    propKind: 'compliance_stamp',
    repeatBadgeText: 'NON-COMPLIANT',
    speechDurationSec: 11.1,
  },
  {
    index: 12,
    id: 'emp-12',
    slug: 'emp-12-hank',
    voiceId: 'emp_12_takeover',
    name: 'Hank',
    fullName: 'Hank Kowalski (Building Ops)',
    role: 'Building Ops (18 yrs, Secret)',
    newTitle: 'Chief Facilities Warden',
    accentHex: '#F2DC22',
    keyTintHex: '#FFF6CC',
    rimTintHex: '#FFB820',
    tickerText: '$VRDT  •  PENTHOUSE CLOSED FOR MARBLE RESTORATION  •  NO LIQUID COOLANT',
    fallbackSpeech:
      "Told you three times not to dump liquid coolant over my Italian marble. Meeting's over, layoffs are canceled, and somebody grab a squeegee.",
    coworkerChats: [
      { sender: 'Devon', text: 'Hank just turned off the skylight and lowered the AC.' },
      { sender: 'Gideon', text: 'Never mess with an 18-year facilities vet.' },
      { sender: 'Chloe', text: 'The Wet Floor sign on the exec desk is iconic.' },
    ],
    reactions: ['👏', '🧹', '🔥'],
    posture: {
      recline: 0.22,
      swivelOvershoot: 0.05,
      chairDrop: 0.22,
      jacketScale: 0.95,
      gestureStyle: 'heavy',
      hipOffsetY: 0.02,
    },
    propKind: 'wet_floor_keys',
    repeatBadgeText: 'NO COOLANT ON MARBLE',
    speechDurationSec: 14.0,
  },
  {
    index: 13,
    id: 'emp-13',
    slug: 'emp-13-kyle',
    voiceId: 'emp_13_takeover',
    name: 'Kyle',
    fullName: 'Kyle Briggs (QA)',
    role: 'QA Night Shift (Secret)',
    newTitle: 'Any% World Record Holder',
    accentHex: '#30FFB0',
    keyTintHex: '#E0FFE8',
    rimTintHex: '#FF40E8',
    tickerText: '$VRDT  •  ANY% CEO SKIP PB!  •  PATCH NOTES: NERFING CHAIR SWIVEL TONIGHT',
    fallbackSpeech:
      'Any-percent C E O skip, gold split! Chat, clip that. Layoffs are rolled back until we fix the chair hitbox, and patch notes drop at midnight.',
    coworkerChats: [
      { sender: 'Elena', text: 'He is wearing Jett’s leather jacket OVER a VTX box.' },
      { sender: 'Devon', text: 'GG!! NEW WORLD RECORD!!' },
      { sender: 'Sora', text: 'Frame-perfect dodge on frame 14. Unbelievable.' },
    ],
    reactions: ['🔥', '👑', '👏'],
    posture: {
      recline: 0.14,
      swivelOvershoot: 0.55, // ecstatic full spin!
      chairDrop: 0.22,
      jacketScale: 1.12, // draped like a superhero cape over cargo shorts + box helmet!
      gestureStyle: 'hype',
      hipOffsetY: 0.0,
    },
    propKind: 'speedrun_rgb',
    repeatBadgeText: 'GOLD SPLIT // PB',
    speechDurationSec: 12.6,
  },
]);

/**
 * Resolves any employee identifier ('emp-01', 'emp_01', 'emp-03-marcus', 'marcus', 3, { id })
 * into its canonical TAKEOVER_PROFILES entry.
 */
export function resolveTakeoverProfile(empOrId) {
  if (!empOrId) return TAKEOVER_PROFILES[0];
  if (typeof empOrId === 'number') {
    const idx = Math.max(1, Math.min(TAKEOVER_PROFILES.length, Math.round(empOrId)));
    return TAKEOVER_PROFILES[idx - 1];
  }
  const raw =
    typeof empOrId === 'string'
      ? empOrId
      : empOrId.id || empOrId.slug || empOrId.employeeId || empOrId.name || empOrId.index;

  if (typeof raw === 'number') {
    const idx = Math.max(1, Math.min(TAKEOVER_PROFILES.length, Math.round(raw)));
    return TAKEOVER_PROFILES[idx - 1];
  }

  const norm = String(raw || '')
    .trim()
    .toLowerCase();

  // Direct numeric match like "emp-07" or "emp_13_kyle"
  const numMatch = norm.match(/(\d{1,2})/);
  if (numMatch) {
    const num = parseInt(numMatch[1], 10);
    if (num >= 1 && num <= TAKEOVER_PROFILES.length) {
      return TAKEOVER_PROFILES[num - 1];
    }
  }

  for (let i = 0; i < TAKEOVER_PROFILES.length; i++) {
    const p = TAKEOVER_PROFILES[i];
    if (
      p.id === norm ||
      p.slug === norm ||
      p.name.toLowerCase() === norm ||
      p.fullName.toLowerCase().includes(norm) ||
      norm.includes(p.name.toLowerCase())
    ) {
      return p;
    }
  }
  if (norm.includes('audit') || norm.includes('vera')) return TAKEOVER_PROFILES[10];
  if (norm.includes('hank') || norm.includes('ops')) return TAKEOVER_PROFILES[11];
  if (norm.includes('kyle') || norm.includes('qa') || norm.includes('box')) return TAKEOVER_PROFILES[12];
  return TAKEOVER_PROFILES[0];
}

// ---------------------------------------------------------------------------
// PROCEDURAL CANVAS TEXTURE HELPERS
// ---------------------------------------------------------------------------

function makeCanvasTexture(THREE, width, height, drawFn, opts = {}) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = opts.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (opts.repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(opts.repeat[0], opts.repeat[1]);
  }
  tex.needsUpdate = true;
  return tex;
}

function createQuiltedLeatherTextures(THREE) {
  const bump = makeCanvasTexture(
    THREE,
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#a8a8a8';
      ctx.fillRect(0, 0, w, h);
      const step = 32;
      // Diamond quilted stitching
      ctx.strokeStyle = '#242424';
      ctx.lineWidth = 3;
      for (let i = -h; i < w + h; i += step) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + h, h);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(i + h, 0);
        ctx.lineTo(i, h);
        ctx.stroke();
      }
      // Subtle puffed leather center highlights
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      for (let y = 0; y < h; y += step) {
        for (let x = 0; x < w; x += step) {
          ctx.beginPath();
          ctx.arc(x + step * 0.5, y + step * 0.5, step * 0.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    },
    { linear: true, repeat: [3, 3] }
  );

  const rough = makeCanvasTexture(
    THREE,
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#484848'; // glossy biker leather ridge (~0.28)
      ctx.fillRect(0, 0, w, h);
      const step = 32;
      ctx.strokeStyle = '#b4b4b4'; // matte stitch crease (~0.70)
      ctx.lineWidth = 4;
      for (let i = -h; i < w + h; i += step) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + h, h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(i + h, 0);
        ctx.lineTo(i, h);
        ctx.stroke();
      }
    },
    { linear: true, repeat: [3, 3] }
  );

  return { bump, rough };
}

function createTextPlaqueTexture(THREE, width, height, {
  bg = '#14171c',
  border = '#4cff1a',
  header = '',
  title = '',
  sub = '',
  accent = '#4cff1a',
  textColor = '#f4f7fa',
  diagonalStripe = false,
}) {
  return makeCanvasTexture(THREE, width, height, (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    if (diagonalStripe) {
      ctx.fillStyle = 'rgba(0,0,0,0.14)';
      for (let i = -h; i < w + h; i += 28) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + 14, 0);
        ctx.lineTo(i + 14 - h * 0.4, h);
        ctx.lineTo(i - h * 0.4, h);
        ctx.closePath();
        ctx.fill();
      }
    }

    ctx.strokeStyle = border;
    ctx.lineWidth = Math.max(4, Math.round(h * 0.03));
    ctx.strokeRect(8, 8, w - 16, h - 16);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (header) {
      ctx.fillStyle = accent;
      ctx.font = `700 ${Math.round(h * 0.16)}px Inter, system-ui, sans-serif`;
      ctx.fillText(header, w * 0.5, h * 0.24, w - 36);
    }
    if (title) {
      ctx.fillStyle = textColor;
      ctx.font = `900 ${Math.round(h * 0.27)}px Inter, system-ui, sans-serif`;
      ctx.fillText(title, w * 0.5, header ? h * 0.54 : h * 0.45, w - 36);
    }
    if (sub) {
      ctx.fillStyle = accent;
      ctx.font = `600 ${Math.round(h * 0.14)}px Inter, system-ui, sans-serif`;
      ctx.fillText(sub, w * 0.5, h * 0.80, w - 36);
    }
  });
}

// ---------------------------------------------------------------------------
// REUSABLE 3D PROP BUILDERS
// ---------------------------------------------------------------------------

/**
 * Builds a sleek 3D pair of Jett Mercer's rimless titanium glasses.
 */
function buildRimlessGlasses(THREE, track, cracked = false) {
  const group = new THREE.Group();
  group.name = 'defeat-rimless-glasses';

  const titaniumMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd8e0ea,
      metalness: 0.94,
      roughness: 0.18,
    })
  );
  const lensMat = track(
    new THREE.MeshPhysicalMaterial({
      color: cracked ? 0xb8d8cc : 0xdff6ff,
      emissive: 0x1a4428,
      emissiveIntensity: 0.22,
      metalness: 0.15,
      roughness: 0.05,
      transparent: true,
      opacity: cracked ? 0.55 : 0.42,
      side: THREE.DoubleSide,
    })
  );

  const lensGeo = track(new THREE.BoxGeometry(0.068, 0.036, 0.004));
  const lensL = new THREE.Mesh(lensGeo, lensMat);
  lensL.position.set(-0.044, 0, 0);
  const lensR = new THREE.Mesh(lensGeo, lensMat);
  lensR.position.set(0.044, 0, 0);
  if (cracked) {
    lensR.rotation.z = 0.09;
  }

  // Bridge
  const bridgeGeo = track(new THREE.CylinderGeometry(0.003, 0.003, 0.028, 8));
  bridgeGeo.rotateZ(Math.PI * 0.5);
  const bridge = new THREE.Mesh(bridgeGeo, titaniumMat);
  bridge.position.set(0, 0.006, 0);

  // Temple arms
  const armGeo = track(new THREE.BoxGeometry(0.004, 0.005, 0.14));
  const armL = new THREE.Mesh(armGeo, titaniumMat);
  armL.position.set(-0.079, 0.004, -0.068);
  armL.rotation.y = cracked ? 0.22 : 0.06;

  const armR = new THREE.Mesh(armGeo, titaniumMat);
  armR.position.set(0.079, 0.004, -0.068);
  armR.rotation.y = cracked ? -0.35 : -0.06;

  group.add(lensL, lensR, bridge, armL, armR);
  // Scale slightly larger than real-life (1.55x) so it reads boldly in cinematic close-up!
  group.scale.setScalar(1.55);
  return group;
}

/**
 * Builds Jett Mercer's iconic quilted black biker leather jacket draped over shoulders / chair.
 */
function buildDrapedLeatherJacket(THREE, track) {
  const group = new THREE.Group();
  group.name = 'defeat-draped-jacket';

  const { bump, rough } = createQuiltedLeatherTextures(THREE);
  if (bump) track(bump);
  if (rough) track(rough);

  const leatherMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x161920, // >= #121318 per Art Bible so rim light carves silhouette!
      metalness: 0.18,
      roughness: 0.34,
      roughnessMap: rough || null,
      bumpMap: bump || null,
      bumpScale: 0.015,
    })
  );
  const chromeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xdce4ee,
      metalness: 0.95,
      roughness: 0.16,
    })
  );
  const liningMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1f252d,
      roughness: 0.72,
      metalness: 0.05,
    })
  );

  // Sculpted shoulder yoke
  const yokeGeo = track(new THREE.BoxGeometry(0.56, 0.14, 0.28));
  const yoke = new THREE.Mesh(yokeGeo, leatherMat);
  yoke.position.set(0, 0.26, 0);
  yoke.castShadow = true;

  // Popped band-collar café racer neck
  const collarGeo = track(
    new THREE.CylinderGeometry(0.115, 0.13, 0.075, 16, 1, true, Math.PI * 0.2, Math.PI * 1.6)
  );
  const collar = new THREE.Mesh(collarGeo, leatherMat);
  collar.position.set(0, 0.355, -0.01);

  // Chrome collar snap tab
  const snapGeo = track(new THREE.CylinderGeometry(0.012, 0.012, 0.008, 10));
  snapGeo.rotateX(Math.PI * 0.5);
  const snap = new THREE.Mesh(snapGeo, chromeMat);
  snap.position.set(0.06, 0.35, 0.105);

  // Back panel + open front lapels (draped over seated shoulders)
  const backGeo = track(new THREE.BoxGeometry(0.50, 0.52, 0.07));
  const back = new THREE.Mesh(backGeo, leatherMat);
  back.position.set(0, 0.0, -0.125);
  back.castShadow = true;

  const lapelGeo = track(new THREE.BoxGeometry(0.18, 0.48, 0.055));
  const lapelL = new THREE.Mesh(lapelGeo, leatherMat);
  lapelL.position.set(-0.18, 0.01, 0.11);
  lapelL.rotation.y = 0.22;
  const lapelR = new THREE.Mesh(lapelGeo, leatherMat);
  lapelR.position.set(0.18, 0.01, 0.11);
  lapelR.rotation.y = -0.22;

  // Asymmetric chrome chest zipper
  const zipGeo = track(new THREE.BoxGeometry(0.016, 0.38, 0.012));
  const zip = new THREE.Mesh(zipGeo, chromeMat);
  zip.position.set(0.11, 0.04, 0.145);
  zip.rotation.z = -0.08;

  // Draped empty/sleeved shoulders
  const sleeveGeo = track(new THREE.CylinderGeometry(0.082, 0.068, 0.42, 12));
  const sleeveL = new THREE.Mesh(sleeveGeo, leatherMat);
  sleeveL.position.set(-0.30, 0.07, 0.01);
  sleeveL.rotation.z = 0.14;
  const sleeveR = new THREE.Mesh(sleeveGeo, leatherMat);
  sleeveR.position.set(0.30, 0.07, 0.01);
  sleeveR.rotation.z = -0.14;

  // Cuff zippers
  const cuffGeo = track(new THREE.BoxGeometry(0.012, 0.09, 0.014));
  const cuffL = new THREE.Mesh(cuffGeo, chromeMat);
  cuffL.position.set(-0.33, -0.09, 0.07);
  const cuffR = new THREE.Mesh(cuffGeo, chromeMat);
  cuffR.position.set(0.33, -0.09, 0.07);

  // Subtle dark inner lining plane
  const liner = new THREE.Mesh(track(new THREE.PlaneGeometry(0.42, 0.46)), liningMat);
  liner.position.set(0, 0.02, -0.085);

  group.add(yoke, collar, snap, back, lapelL, lapelR, zip, sleeveL, sleeveR, cuffL, cuffR, liner);
  return group;
}

/**
 * Builds the Phase-2 Backup Chair hydraulic emerald floor lift ring.
 */
function buildBackupChairPlatform(THREE, track) {
  const group = new THREE.Group();
  group.name = 'defeat-backup-chair-lift';

  const ringGeo = track(new THREE.RingGeometry(0.75, 1.05, 6)); // hexagonal prism hatch!
  ringGeo.rotateX(-Math.PI * 0.5);
  const ringMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x4cff1a,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    })
  );
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.position.y = 0.025;

  const discGeo = track(new THREE.CylinderGeometry(0.76, 0.82, 0.08, 6));
  const discMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x181d24,
      metalness: 0.85,
      roughness: 0.24,
      emissive: 0x0a3214,
      emissiveIntensity: 0.6,
    })
  );
  const disc = new THREE.Mesh(discGeo, discMat);
  disc.position.y = -0.02;

  // Vertical emerald light column fading up as backup chair rises
  const beamGeo = track(new THREE.CylinderGeometry(0.88, 0.96, 2.2, 6, 1, true));
  const beamMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x30ff78,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const beam = new THREE.Mesh(beamGeo, beamMat);
  beam.position.y = 1.1;

  group.add(disc, ring, beam);
  group.userData = { ring, ringMat, disc, beam, beamMat };
  return group;
}

/**
 * Builds the curved holographic executive desk takeover ticker ribbon.
 */
function buildTakeoverTicker(THREE, track, profile) {
  const tex = makeCanvasTexture(THREE, 1024, 128, (ctx, w, h) => {
    ctx.fillStyle = 'rgba(13, 16, 22, 0.92)';
    ctx.fillRect(0, 0, w, h);

    // Top & bottom glowing border lines
    ctx.fillStyle = profile.accentHex;
    ctx.fillRect(0, 0, w, 6);
    ctx.fillRect(0, h - 6, w, 6);

    // Live badge pill on left
    ctx.fillStyle = '#c4314b';
    ctx.fillRect(16, 24, 118, 80);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 32px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('LIVE', 75, 65);

    // Ticker headline
    ctx.fillStyle = profile.accentHex;
    ctx.font = '800 32px Inter, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(profile.tickerText, 156, 48, w - 180);

    // New organizer subline
    ctx.fillStyle = '#e4ebf5';
    ctx.font = '600 24px Inter, system-ui, sans-serif';
    ctx.fillText(`ORGANIZER: ${profile.fullName.toUpperCase()}  //  ${profile.newTitle.toUpperCase()}`, 156, 92, w - 180);
  });
  if (tex) track(tex);

  const geo = track(new THREE.PlaneGeometry(2.5, 0.30));
  const mat = track(
    new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'defeat-takeover-ticker';
  return { mesh, mat };
}

/**
 * Builds 1 of 13 bespoke procedural 3D desk props for the victorious employee.
 */
function buildEmployeeDeskProp(THREE, track, profile, runStats = {}) {
  const group = new THREE.Group();
  group.name = `defeat-prop-${profile.id}`;
  const accentColor = new THREE.Color(profile.accentHex);

  const metalMat = track(
    new THREE.MeshStandardMaterial({ color: 0xbac4d0, metalness: 0.88, roughness: 0.24 })
  );
  const darkMetalMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1b2028, metalness: 0.72, roughness: 0.32 })
  );

  let updateProp = null;

  switch (profile.propKind) {
    case 'coldbrew_cardboard': {
      // Devon: Oversized Iced Oat Cold-Brew + Taped Cardboard Nameplate
      const cupMat = track(
        new THREE.MeshPhysicalMaterial({
          color: 0xd9b382,
          roughness: 0.14,
          transparent: true,
          opacity: 0.84,
        })
      );
      const cup = new THREE.Mesh(track(new THREE.CylinderGeometry(0.085, 0.064, 0.24, 16)), cupMat);
      cup.position.set(-0.34, 0.12, 0.04);
      const lid = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.09, 0.09, 0.018, 16)),
        track(new THREE.MeshStandardMaterial({ color: 0xeef3f6, roughness: 0.2, transparent: true, opacity: 0.75 }))
      );
      lid.position.set(-0.34, 0.245, 0.04);
      const straw = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.008, 0.008, 0.34, 8)),
        track(new THREE.MeshStandardMaterial({ color: 0x00d96b, emissive: 0x005528, emissiveIntensity: 0.4 }))
      );
      straw.position.set(-0.32, 0.20, 0.05);
      straw.rotation.z = -0.18;

      const cardTex = createTextPlaqueTexture(THREE, 512, 180, {
        bg: '#b58d5b',
        border: '#2d2419',
        header: 'SHARPIE NAMEPLATE',
        title: 'CEO DEVON',
        sub: '(TEMP — OAT MILK MANDATORY)',
        accent: '#1a150e',
        textColor: '#111111',
      });
      if (cardTex) track(cardTex);
      const plate = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.56, 0.19, 0.03)),
        track(new THREE.MeshStandardMaterial({ map: cardTex, roughness: 0.88 }))
      );
      plate.position.set(0.20, 0.10, 0.08);
      plate.rotation.set(-0.22, -0.14, 0.03);
      group.add(cup, lid, straw, plate);
      break;
    }

    case 'swatch_ringlight': {
      // Chloe: Glowing circular webcam ring-light + Color Swatch Spec Slate
      const ringMat = track(
        new THREE.MeshBasicMaterial({ color: 0xfff5ec })
      );
      const ring = new THREE.Mesh(track(new THREE.TorusGeometry(0.18, 0.018, 12, 28)), ringMat);
      ring.position.set(-0.46, 0.34, -0.02);
      ring.rotation.y = 0.28;
      const stand = new THREE.Mesh(track(new THREE.CylinderGeometry(0.014, 0.02, 0.20, 10)), metalMat);
      stand.position.set(-0.46, 0.10, -0.02);

      const slateTex = createTextPlaqueTexture(THREE, 512, 256, {
        bg: '#1c2228',
        border: '#7be8d8',
        header: 'DESIGN SYSTEM v2.0',
        title: 'FONT: FIXED',
        sub: 'NEON GREEN GRADIENTS: DELETED',
        accent: '#7be8d8',
        textColor: '#f7f4ee',
      });
      if (slateTex) track(slateTex);
      const slate = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.46, 0.25, 0.022)),
        track(new THREE.MeshStandardMaterial({ map: slateTex, emissive: 0x163834, emissiveIntensity: 0.35, roughness: 0.25 }))
      );
      slate.position.set(0.26, 0.14, 0.06);
      slate.rotation.set(-0.28, -0.22, 0);
      group.add(ring, stand, slate);
      break;
    }

    case 'sticky_funnel': {
      // Marcus: Oversized bright-yellow Sticky Note (1000X PIVOT!) + Cold-Brew Shaker
      const stickyTex = makeCanvasTexture(THREE, 256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#ffe44d';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = 'rgba(0,0,0,0.08)';
        ctx.fillRect(0, 0, w, 32);
        // Ridiculous sharpie hockey-stick arrow
        ctx.strokeStyle = '#181818';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(32, 210);
        ctx.lineTo(135, 195);
        ctx.lineTo(222, 42);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(188, 52);
        ctx.lineTo(224, 38);
        ctx.lineTo(226, 78);
        ctx.stroke();
        ctx.fillStyle = '#111111';
        ctx.font = '900 34px Inter, system-ui, sans-serif';
        ctx.fillText('1000X', 24, 72);
        ctx.font = '800 24px Inter, system-ui, sans-serif';
        ctx.fillText('PIVOT!!', 24, 108);
      });
      if (stickyTex) track(stickyTex);
      const sticky = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.32, 0.32, 0.014)),
        track(new THREE.MeshStandardMaterial({ map: stickyTex, roughness: 0.78 }))
      );
      sticky.position.set(0.32, 0.22, 0.14);
      sticky.rotation.set(-0.12, -0.25, -0.09);

      const shaker = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.072, 0.062, 0.28, 14)),
        track(new THREE.MeshStandardMaterial({ color: 0x202938, metalness: 0.5, roughness: 0.3 }))
      );
      shaker.position.set(-0.34, 0.14, 0.04);
      const cap = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.075, 0.075, 0.055, 14)),
        track(new THREE.MeshStandardMaterial({ color: 0xffb830, emissive: 0x442600, emissiveIntensity: 0.4 }))
      );
      cap.position.set(-0.34, 0.30, 0.04);
      group.add(sticky, shaker, cap);
      break;
    }

    case 'uptime_thermos': {
      // Priya: Matte-black 99.999% Uptime Thermos + OLED Incident Strip
      const thermos = new THREE.Mesh(track(new THREE.CylinderGeometry(0.068, 0.068, 0.30, 16)), darkMetalMat);
      thermos.position.set(-0.36, 0.15, 0.04);
      const band = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.071, 0.071, 0.045, 16)),
        track(new THREE.MeshStandardMaterial({ color: 0x30e8c8, emissive: 0x15a888, emissiveIntensity: 0.7 }))
      );
      band.position.set(-0.36, 0.20, 0.04);

      const oledTex = createTextPlaqueTexture(THREE, 512, 160, {
        bg: '#0d1416',
        border: '#30e8c8',
        header: 'SRE INCIDENT STATUS',
        title: '99.999% UPTIME',
        sub: 'NO FRIDAY DEPLOYS — ENFORCED',
        accent: '#30e8c8',
      });
      if (oledTex) track(oledTex);
      const strip = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.58, 0.18, 0.04)),
        track(new THREE.MeshStandardMaterial({ map: oledTex, emissive: 0x0c342e, emissiveIntensity: 0.55 }))
      );
      strip.position.set(0.22, 0.10, 0.08);
      strip.rotation.set(-0.24, -0.15, 0);
      group.add(thermos, band, strip);
      break;
    }

    case 'roadmap_board': {
      // Toby: Frosted-glass Q4 Roadmap Gantt Mini-Board + Red Laser Dot
      const boardTex = makeCanvasTexture(THREE, 512, 320, (ctx, w, h) => {
        ctx.fillStyle = 'rgba(28, 38, 56, 0.92)';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#6e9cff';
        ctx.lineWidth = 6;
        ctx.strokeRect(8, 8, w - 16, h - 16);
        ctx.fillStyle = '#ffffff';
        ctx.font = '800 28px Inter, system-ui, sans-serif';
        ctx.fillText('Q4 ALIGNMENT ROADMAP', 26, 48);
        const bars = [
          { y: 84, x: 30, bw: 260, c: '#4cff88', t: 'REVERSE LAYOFFS [P0]' },
          { y: 146, x: 90, bw: 240, c: '#6e9cff', t: 'COFFEE BUDGET [P1]' },
          { y: 208, x: 220, bw: 250, c: '#ff5a5a', t: 'JETT -> ICEBOX [P4]' },
        ];
        for (const b of bars) {
          ctx.fillStyle = b.c;
          ctx.fillRect(b.x, b.y, b.bw, 38);
          ctx.fillStyle = '#0e1218';
          ctx.font = '800 18px Inter, system-ui, sans-serif';
          ctx.fillText(b.t, b.x + 10, b.y + 25);
        }
      });
      if (boardTex) track(boardTex);
      const board = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.64, 0.40, 0.024)),
        track(new THREE.MeshStandardMaterial({ map: boardTex, emissive: 0x162444, emissiveIntensity: 0.4, roughness: 0.2 }))
      );
      board.position.set(0.28, 0.22, 0.06);
      board.rotation.set(-0.14, -0.24, 0);

      const dot = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.018, 10, 10)),
        track(new THREE.MeshBasicMaterial({ color: 0xff2233 }))
      );
      dot.position.set(0.32, 0.18, 0.09);
      group.add(board, dot);
      updateProp = (t) => {
        dot.position.x = 0.26 + Math.sin(t * 2.6) * 0.14;
        dot.position.y = 0.20 + Math.cos(t * 1.9) * 0.06;
      };
      break;
    }

    case 'wireframe_holo': {
      // Elena: Spinning Wireframe Prism Debug Holo + Real-Frames Readout
      const icoGeo = track(new THREE.IcosahedronGeometry(0.18, 1));
      const wireMat = track(
        new THREE.MeshBasicMaterial({ color: 0x38e4ff, wireframe: true })
      );
      const innerMat = track(
        new THREE.MeshBasicMaterial({ color: 0xe048ff, transparent: true, opacity: 0.3, wireframe: true })
      );
      const outer = new THREE.Mesh(icoGeo, wireMat);
      outer.position.set(-0.34, 0.28, 0.04);
      const inner = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.11, 0)), innerMat);
      inner.position.copy(outer.position);

      const dbgTex = createTextPlaqueTexture(THREE, 512, 180, {
        bg: '#10141e',
        border: '#38e4ff',
        header: 'PRISMTRACE DEBUGGER',
        title: 'REAL FRAMES: 100%',
        sub: 'PHANTOM-GEN: DISABLED',
        accent: '#e048ff',
      });
      if (dbgTex) track(dbgTex);
      const plaque = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.54, 0.19, 0.024)),
        track(new THREE.MeshStandardMaterial({ map: dbgTex, emissive: 0x102838, emissiveIntensity: 0.45 }))
      );
      plaque.position.set(0.26, 0.12, 0.06);
      plaque.rotation.set(-0.22, -0.18, 0);
      group.add(outer, inner, plaque);
      updateProp = (t) => {
        outer.rotation.y = t * 1.3;
        outer.rotation.x = t * 0.6;
        inner.rotation.y = -t * 1.9;
      };
      break;
    }

    case 'shredder_lock': {
      // Darius: Keycard Shredder + Hovering Zero-Trust Red Lock Holo
      const shredder = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.24, 0.18)), darkMetalMat);
      shredder.position.set(-0.34, 0.12, 0.04);
      const slot = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.22, 0.014, 0.03)),
        track(new THREE.MeshBasicMaterial({ color: 0xff2a50 }))
      );
      slot.position.set(-0.34, 0.245, 0.04);

      const lockTex = createTextPlaqueTexture(THREE, 512, 200, {
        bg: '#1a0c12',
        border: '#ff2a50',
        header: 'ZERO-TRUST ENFORCED',
        title: 'ACCESS REVOKED',
        sub: 'KEYCARD #000 SHREDDED',
        accent: '#ff4868',
      });
      if (lockTex) track(lockTex);
      const holo = new THREE.Mesh(
        track(new THREE.PlaneGeometry(0.58, 0.23)),
        track(new THREE.MeshBasicMaterial({ map: lockTex, transparent: true, opacity: 0.92, side: THREE.DoubleSide }))
      );
      holo.position.set(0.25, 0.24, 0.08);
      holo.rotation.y = -0.18;
      group.add(shredder, slot, holo);
      updateProp = (t) => {
        holo.position.y = 0.24 + Math.sin(t * 2.4) * 0.02;
      };
      break;
    }

    case 'neural_holo': {
      // Sora: Swirling Violet-Cyan Neural Loss-Curve Hologram
      const ringA = new THREE.Mesh(
        track(new THREE.TorusGeometry(0.18, 0.01, 10, 32)),
        track(new THREE.MeshBasicMaterial({ color: 0xb678ff }))
      );
      ringA.position.set(-0.34, 0.28, 0.04);
      const ringB = new THREE.Mesh(
        track(new THREE.TorusGeometry(0.13, 0.008, 10, 28)),
        track(new THREE.MeshBasicMaterial({ color: 0x38e8ff }))
      );
      ringB.position.copy(ringA.position);

      const mlTex = createTextPlaqueTexture(THREE, 512, 200, {
        bg: '#141022',
        border: '#b678ff',
        header: 'CONVERGENCE REPORT',
        title: 'NODE PRUNED',
        sub: 'EXECUTIVE LAYER LOSS: 0.0001',
        accent: '#38e8ff',
      });
      if (mlTex) track(mlTex);
      const panel = new THREE.Mesh(
        track(new THREE.PlaneGeometry(0.56, 0.22)),
        track(new THREE.MeshBasicMaterial({ map: mlTex, transparent: true, opacity: 0.92, side: THREE.DoubleSide }))
      );
      panel.position.set(0.24, 0.22, 0.07);
      panel.rotation.y = -0.16;
      group.add(ringA, ringB, panel);
      updateProp = (t) => {
        ringA.rotation.x = t * 1.1;
        ringA.rotation.y = t * 0.9;
        ringB.rotation.x = -t * 1.4;
        ringB.rotation.z = t * 0.8;
      };
      break;
    }

    case 'wafer_gavel': {
      // Gideon: Monumental 300mm Iridescent Golden Silicon Wafer laid flat on desk
      const waferTex = makeCanvasTexture(THREE, 256, 256, (ctx, w, h) => {
        const grad = ctx.createLinearGradient(0, 0, w, h);
        grad.addColorStop(0, '#f2c14e');
        grad.addColorStop(0.5, '#ffe082');
        grad.addColorStop(1, '#4cff94');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = 'rgba(20, 28, 22, 0.45)';
        ctx.lineWidth = 2;
        for (let i = 0; i < w; i += 22) {
          ctx.beginPath();
          ctx.moveTo(i, 0);
          ctx.lineTo(i, h);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(0, i);
          ctx.lineTo(w, i);
          ctx.stroke();
        }
      });
      if (waferTex) track(waferTex);
      const wafer = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.24, 0.24, 0.016, 32)),
        track(
          new THREE.MeshStandardMaterial({
            map: waferTex,
            metalness: 0.9,
            roughness: 0.14,
            emissive: 0x3a2a08,
            emissiveIntensity: 0.35,
          })
        )
      );
      wafer.position.set(0.05, 0.02, 0.06);
      const hilt = new THREE.Mesh(track(new THREE.BoxGeometry(0.68, 0.045, 0.06)), darkMetalMat);
      hilt.position.set(0.05, 0.04, 0.06);
      hilt.rotation.y = 0.24;
      group.add(wafer, hilt);
      updateProp = (t) => {
        wafer.rotation.y = t * 0.4;
      };
      break;
    }

    case 'founder_badge': {
      // Maren (#001): Vintage REV 0.1 / #001 Founder Badge + Original 1993 Golden Die
      const badgeTex = createTextPlaqueTexture(THREE, 384, 240, {
        bg: '#12171a',
        border: '#f5d076',
        header: 'VERDANT SILICON • EST. 1993',
        title: 'FOUNDER #001',
        sub: 'REV 0.1 // MAREN SOLIS',
        accent: '#4cff6a',
        textColor: '#fff5d8',
      });
      if (badgeTex) track(badgeTex);
      const badge = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.36, 0.22, 0.018)),
        track(new THREE.MeshStandardMaterial({ map: badgeTex, metalness: 0.45, roughness: 0.25 }))
      );
      badge.position.set(-0.24, 0.12, 0.08);
      badge.rotation.set(-0.34, 0.22, 0);

      // Golden rotating original silicon die hologram
      const die = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.20, 0.20, 0.028)),
        track(
          new THREE.MeshStandardMaterial({
            color: 0xf5d076,
            emissive: 0x996e1c,
            emissiveIntensity: 0.65,
            metalness: 0.92,
            roughness: 0.15,
          })
        )
      );
      die.position.set(0.30, 0.22, 0.04);
      group.add(badge, die);
      updateProp = (t) => {
        die.rotation.y = t * 0.7;
        die.position.y = 0.22 + Math.sin(t * 1.8) * 0.02;
      };
      break;
    }

    case 'compliance_stamp': {
      // Vera Vance (Secret A): 1,400-Page Policy Binder + Floating NON-COMPLIANT Crimson Seal
      const binder = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.38, 0.16, 0.30)),
        track(new THREE.MeshStandardMaterial({ color: 0x5c1420, roughness: 0.62 }))
      );
      binder.position.set(-0.30, 0.08, 0.04);
      binder.rotation.y = 0.18;

      const stampTex = createTextPlaqueTexture(THREE, 512, 180, {
        bg: 'rgba(180, 18, 42, 0.24)',
        border: '#ff2a4b',
        header: 'SECTION 4B-9 // RECEIVERSHIP',
        title: 'NON-COMPLIANT',
        sub: 'SEIZED BY INTERNAL AUDIT',
        accent: '#ff4868',
        textColor: '#ff3655',
      });
      if (stampTex) track(stampTex);
      const stamp = new THREE.Mesh(
        track(new THREE.PlaneGeometry(0.72, 0.25)),
        track(new THREE.MeshBasicMaterial({ map: stampTex, transparent: true, opacity: 0.92, side: THREE.DoubleSide }))
      );
      stamp.position.set(0.22, 0.28, 0.14);
      stamp.rotation.z = -0.11;
      group.add(binder, stamp);
      break;
    }

    case 'wet_floor_keys': {
      // Hank (Secret B): Miniature Yellow WET FLOOR A-Frame Sign + Steel Thermos
      const signTex = createTextPlaqueTexture(THREE, 256, 320, {
        bg: '#f2dc22',
        border: '#181818',
        header: 'CAUTION',
        title: 'WET MARBLE',
        sub: 'NO COOLANT!',
        accent: '#181818',
        textColor: '#111111',
        diagonalStripe: true,
      });
      if (signTex) track(signTex);
      const signMat = track(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.42 }));
      const panelF = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.36, 0.018)), signMat);
      panelF.position.set(0.26, 0.17, 0.10);
      panelF.rotation.x = -0.22;
      const panelB = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.36, 0.018)), signMat);
      panelB.position.set(0.26, 0.17, -0.04);
      panelB.rotation.x = 0.22;

      const thermos = new THREE.Mesh(track(new THREE.CylinderGeometry(0.075, 0.075, 0.30, 14)), metalMat);
      thermos.position.set(-0.34, 0.15, 0.04);
      group.add(panelF, panelB, thermos);
      break;
    }

    case 'speedrun_rgb':
    default: {
      // Kyle (Secret C): 65% RGB Mechanical Keyboard + LiveSplit Speedrun Timer showing actual fight time!
      const secTotal = Math.max(8, Number(runStats?.fightDurationSec || runStats?.elapsedSec || 94.37));
      const mins = Math.floor(secTotal / 60);
      const secs = (secTotal % 60).toFixed(2).padStart(5, '0');
      const timeStr = `${String(mins).padStart(2, '0')}:${secs}`;

      const kbBase = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.036, 0.18)), darkMetalMat);
      kbBase.position.set(-0.24, 0.02, 0.08);
      kbBase.rotation.y = 0.12;
      const rgbMat = track(
        new THREE.MeshStandardMaterial({
          color: 0x30ffb0,
          emissive: 0x30ffb0,
          emissiveIntensity: 1.1,
          roughness: 0.3,
        })
      );
      const keys = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.016, 0.14)), rgbMat);
      keys.position.set(-0.24, 0.045, 0.08);
      keys.rotation.y = 0.12;

      const splitTex = createTextPlaqueTexture(THREE, 512, 220, {
        bg: '#0c1016',
        border: '#30ffb0',
        header: 'ANY% CEO SKIP  •  GOLD SPLIT',
        title: `${timeStr} PB`,
        sub: 'CHAT CLIP THAT // NERFING SWIVEL',
        accent: '#ffd84d',
        textColor: '#30ffb0',
      });
      if (splitTex) track(splitTex);
      const timer = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.52, 0.22, 0.026)),
        track(new THREE.MeshStandardMaterial({ map: splitTex, emissive: 0x0a2e22, emissiveIntensity: 0.55 }))
      );
      timer.position.set(0.32, 0.14, 0.06);
      timer.rotation.set(-0.20, -0.22, 0);

      group.add(kbBase, keys, timer);
      updateProp = (t) => {
        rgbMat.emissive.setHSL((t * 0.45) % 1, 0.95, 0.52);
        rgbMat.color.copy(rgbMat.emissive);
      };
      break;
    }
  }

  // Subtle underglow accent strip so the prop always reads richly in dark luxury penthouse lighting
  const glowStrip = new THREE.Mesh(
    track(new THREE.PlaneGeometry(1.15, 0.03)),
    track(
      new THREE.MeshBasicMaterial({
        color: accentColor,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
      })
    )
  );
  glowStrip.rotation.x = -Math.PI * 0.5;
  glowStrip.position.set(0, 0.008, 0.18);
  group.add(glowStrip);

  return { group, update: updateProp };
}

// ---------------------------------------------------------------------------
// MASTER TAKEOVER PROPS RIG CONTROLLER
// ---------------------------------------------------------------------------

/**
 * Creates a self-contained, leak-free 3D props & takeover accent lighting rig
 * attached to the scene for the duration of the Defeat Chair-Takeover scene.
 *
 * @param {typeof import('three')} THREE
 * @param {THREE.Scene} scene
 * @param {object} opts
 * @param {object} opts.profile           - From resolveTakeoverProfile()
 * @param {number[]} [opts.deskAnchor]    - [x, y, z] executive desk chair anchor (default [0, 0, -19.6])
 * @param {boolean} [opts.fromPhase2]     - Whether boss fell in Phase 2 (activates backup chair lift!)
 * @param {number} [opts.lossesToEmp]     - How many times this employee has defeated the player (1+)
 * @param {object} [opts.runStats]        - { fightDurationSec, runNumber, ... }
 */
export function createDefeatPropsRig(THREE, scene, opts = {}) {
  const profile = opts.profile || TAKEOVER_PROFILES[0];
  const anchor = opts.deskAnchor || [0, 0, -20.1];
  const fromPhase2 = Boolean(opts.fromPhase2);
  const lossesToEmp = Math.max(1, Number(opts.lossesToEmp || 1));
  const runStats = opts.runStats || {};

  const disposable = [];
  const track = (obj) => {
    if (obj) disposable.push(obj);
    return obj;
  };

  const root = new THREE.Group();
  root.name = 'cinematic-defeat-props-root';
  scene.add(root);

  // 1. Primary Skidding Rimless Glasses (open marble floor cleanly outside South desk apex Z=-17.35!)
  const primaryGlasses = buildRimlessGlasses(THREE, track, false);
  primaryGlasses.position.set(anchor[0] + 2.3, 0.06, anchor[2] + 5.0);
  root.add(primaryGlasses);

  // 2. Repeat-Loss Easter Egg: Extra cracked pairs of glasses littering the open marble!
  const repeatGlasses = [];
  const extraPairs = Math.min(6, Math.max(0, lossesToEmp - 1));
  for (let i = 0; i < extraPairs; i++) {
    const g = buildRimlessGlasses(THREE, track, true);
    const angle = (i * 1.17 + 0.4) % (Math.PI * 2);
    const rad = 0.55 + (i % 3) * 0.34;
    g.position.set(
      anchor[0] + 1.65 + Math.cos(angle) * rad,
      0.035,
      anchor[2] + 4.35 + Math.sin(angle) * rad * 0.7
    );
    g.rotation.set(Math.PI * 0.46, angle * 1.4, (i % 2 === 0 ? 1 : -1) * 0.3);
    root.add(g);
    repeatGlasses.push(g);
  }

  // 3. Draped Quilted Black Biker Leather Jacket
  const jacket = buildDrapedLeatherJacket(THREE, track);
  jacket.scale.setScalar(profile.posture.jacketScale || 1.0);
  jacket.position.set(anchor[0], 0.92, anchor[2] - 0.14);
  jacket.visible = true;
  root.add(jacket);

  // 4. Phase 2 Backup Chair Hydraulic Emerald Floor Lift (only allocate meshes when fromPhase2!)
  const backupLift = fromPhase2 ? buildBackupChairPlatform(THREE, track) : null;
  if (backupLift) {
    backupLift.position.set(anchor[0], 0.0, anchor[2]);
    backupLift.visible = true;
    root.add(backupLift);
  }

  // 5. Employee's Bespoke 3D Foreground Desk Prop
  // Exact @67 zone-01-exec-desk.js slab top surface = Y 0.905m, center obsidian spine = Z -18.35m!
  const deskSurfaceY = 0.905;
  const deskPropZ = anchor[2] + 1.75; // -20.1 + 1.75 = -18.35m (dead-center on triangular obsidian desk!)
  const deskProp = buildEmployeeDeskProp(THREE, track, profile, runStats);
  deskProp.group.position.set(anchor[0], deskSurfaceY, deskPropZ);
  deskProp.group.scale.setScalar(0.001); // scales/slams cleanly in during Beat 2-3!
  deskProp.group.visible = false;
  root.add(deskProp.group);

  // 6. Curved Holographic Takeover Desk Ticker Ribbon (hovers cleanly at South desk apex Z = -17.42!)
  const ticker = buildTakeoverTicker(THREE, track, profile);
  ticker.mesh.position.set(anchor[0], deskSurfaceY + 0.24, anchor[2] + 2.68);
  ticker.mesh.visible = false;
  ticker.mat.opacity = 0;
  root.add(ticker.mesh);

  // 7. Temporary Cinema-Grade Takeover Accent Lights (2 lightweight point lights, smoothly blended)
  const keyLight = new THREE.PointLight(new THREE.Color(profile.keyTintHex), 0, 14, 1.5);
  keyLight.position.set(anchor[0] - 1.6, 2.75, anchor[2] + 3.2);
  const rimLight = new THREE.PointLight(new THREE.Color(profile.rimTintHex), 0, 12, 1.45);
  rimLight.position.set(anchor[0] + 1.85, 2.6, anchor[2] - 1.45);
  root.add(keyLight, rimLight);

  let disposed = false;

  return {
    root,
    profile,
    primaryGlasses,
    jacket,
    backupLift,
    deskProp: deskProp.group,
    tickerMesh: ticker.mesh,

    /**
     * Animates the skidding rimless glasses across the open obsidian marble floor (t in 0..1).
     */
    setGlassesSkid(progress) {
      if (disposed) return;
      const p = Math.max(0, Math.min(1, progress));
      const ease = 1 - Math.pow(1 - p, 3);
      const startX = anchor[0] + 2.9;
      const startZ = anchor[2] + 5.6; // -14.5m open marble
      const endX = anchor[0] + 1.35;
      const endZ = anchor[2] + 3.95;  // -16.15m cleanly in front of desk apex!
      primaryGlasses.position.x = startX + (endX - startX) * ease;
      primaryGlasses.position.z = startZ + (endZ - startZ) * ease;
      const bounce = p < 0.35 ? Math.abs(Math.sin((p / 0.35) * Math.PI * 2)) * 0.22 * (1 - p / 0.35) : 0;
      primaryGlasses.position.y = 0.036 + bounce;
      primaryGlasses.rotation.x = Math.PI * 0.48 * ease;
      primaryGlasses.rotation.y = 0.3 + ease * Math.PI * 2.6;
      primaryGlasses.rotation.z = 0.14 * (1 - ease);
    },

    /**
     * Drives the Phase 2 backup chair hydraulic lift glow (0..1).
     */
    setBackupLiftProgress(progress) {
      if (disposed || !fromPhase2 || !backupLift) return;
      const p = Math.max(0, Math.min(1, progress));
      backupLift.visible = p > 0.01 && p < 0.99;
      const fade = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3;
      backupLift.userData.ringMat.opacity = 0.9 * fade;
      backupLift.userData.beamMat.opacity = 0.22 * fade;
      backupLift.userData.ring.rotation.y = p * Math.PI * 1.5;
    },

    /**
     * Positions the draped quilted leather jacket onto the chair or seated employee shoulders.
     */
    setJacketTransform(x, y, z, yaw, pitch = 0, visible = true) {
      if (disposed) return;
      jacket.visible = visible;
      jacket.position.set(x, y, z);
      jacket.rotation.set(pitch, yaw, 0);
    },

    /**
     * Slams/reveals the employee's unique foreground desk prop + holographic ticker (0..1).
     */
    setPropReveal(progress, elapsedSec = 0) {
      if (disposed) return;
      const p = Math.max(0, Math.min(1, progress));
      deskProp.group.visible = p > 0.01;
      if (p > 0.01) {
        // Elastic punch-in settle!
        const overshoot = p < 0.7
          ? (p / 0.7) * 1.12
          : 1.12 - ((p - 0.7) / 0.3) * 0.12;
        deskProp.group.scale.setScalar(Math.max(0.001, overshoot));
        deskProp.group.position.y = deskSurfaceY + (1 - p) * 0.26;
        if (deskProp.update) deskProp.update(elapsedSec);
      }

      const tickerP = Math.max(0, Math.min(1, (p - 0.25) / 0.75));
      ticker.mesh.visible = tickerP > 0.01;
      ticker.mat.opacity = 0.94 * tickerP;
      ticker.mesh.position.y = deskSurfaceY + 0.26 + Math.sin(elapsedSec * 2.1) * 0.012;
    },

    /**
     * Smoothly blends the employee's signature takeover accent lights (0..1).
     */
    setLightingBlend(weight) {
      if (disposed) return;
      const w = Math.max(0, Math.min(1, weight));
      keyLight.intensity = 4.2 * w;
      rimLight.intensity = 5.4 * w;
    },

    /**
     * Removes all temporary takeover props & frees GPU memory cleanly.
     */
    dispose() {
      if (disposed) return;
      disposed = true;
      if (root.parent) root.parent.remove(root);
      for (let i = 0; i < disposable.length; i++) {
        try {
          if (typeof disposable[i].dispose === 'function') disposable[i].dispose();
        } catch {
          // Ignore disposal errors
        }
      }
      disposable.length = 0;
    },
  };
}

export default {
  TAKEOVER_PROFILES,
  resolveTakeoverProfile,
  createDefeatPropsRig,
};
