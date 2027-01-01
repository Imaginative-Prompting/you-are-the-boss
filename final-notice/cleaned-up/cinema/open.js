// The opening address. All lens moves are evaluated in scene time so skipping,
// pausing and slow frames cannot leave the camera halfway through a cut.
const RAD = Math.PI / 180;
const easing = t => t * t * (3 - 2 * t);

export function init(ctx) {
  const camera = ctx.camera;
  const gentle = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

  // Aim a lens from a known angle at a chosen point in the frame. Solving yaw
  // and pitch independently preserves a level horizon on the off-centre shot.
  function portrait(angle, rise, distance, fov, u, v, aperture, spin = 0) {
    const boss = ctx.state.boss;
    const yaw = (boss?.yaw || 0) + spin * RAD;
    if (spin && ctx.bossRoot) {
      // Turn just the seated model for the victory portrait. Its ordinary
      // placement is reapplied by the actor before every camera update.
      ctx.bossRoot.rotation.y = yaw;
      ctx.bossRoot.updateMatrixWorld(true);
    }
    const bearing = yaw + angle * RAD;
    const elevation = rise * RAD;
    const arm = distance * Math.cos(elevation);
    // The visor is slightly in front of the head joint at seated eye height.
    camera.position.set(
      (boss?.x || 0) - .046 * Math.sin(yaw) - arm * Math.sin(bearing),
      2.14 - distance * Math.sin(elevation),
      (boss?.z ?? 5) - .046 * Math.cos(yaw) - arm * Math.cos(bearing)
    );

    // On a narrow laptop the meeting masks the upper and lower edge of the
    // canvas. Frame for the visible aperture, preserving the hair and hands.
    const frame = ctx.state.mode === 'intro' ? 1110 / 618 : 16 / 9;
    const lens = Math.tan(fov * RAD / 2);
    const x = lens * frame * (2 * u - 1);
    const y = lens * (1 - 2 * v);
    const ray = Math.hypot(x, y, 1);
    const pitch = Math.asin(Math.sin(elevation) * ray / Math.hypot(y, 1)) - Math.atan(y);
    const pan = Math.atan2(x, Math.cos(pitch) - y * Math.sin(pitch));

    camera.rotation.set(pitch, bearing + Math.PI + pan, 0, 'YXZ');
    camera.fov = Math.atan(lens * Math.max(1, frame / camera.aspect)) * 2 / RAD;
    ctx.focusDistance = distance / ray;
    ctx.aperture = aperture;
  }

  // A narrow dolly arc. The camera moves while his eyes stay on the same mark.
  // Mouse movement nudges the arc without disturbing the layout of the title.
  let mouseX = 0, mouseY = 0, x = 0, y = 0;
  function drift(event) {
    if (ctx.state.mode !== 'menu') return;
    mouseX = event.clientX / window.innerWidth - .5;
    mouseY = event.clientY / window.innerHeight - .5;
  }
  globalThis.addEventListener?.('pointermove', drift, { passive: true });

  // Give a changed suit a few seconds in full view. Repeated selections hold
  // the shot rather than starting a separate camera move for each swatch.
  let reveal = 0;
  const tailor = ctx.on('tailor', () => {
    if (ctx.state.mode === 'menu') ctx.state.tailorTime = ctx.state.modeTime;
  });
  const reset = ctx.on('mode', () => {
    ctx.state.tailorTime = undefined;
    reveal = 0;
  });

  function update(dt) {
    const t = ctx.state.modeTime;
    const still = ctx.state.reduceFX ?? gentle?.matches;
    if (ctx.state.mode === 'menu') {
      const speed = 1 - Math.exp(-dt * 3);
      x += (mouseX - x) * speed;
      y += (mouseY - y) * speed;
      // Hold the silhouette between two gold window mullions.
      const inspect = t - (ctx.state.tailorTime ?? -Infinity) < 3.5;
      reveal += ((inspect ? 1 : 0) - reveal) * (1 - Math.exp(-dt * (inspect ? 4.6 : 3.1)));
      if (reveal < .0001) reveal = 0;
      const pull = still ? Number(inspect) : easing(reveal);
      const move = still ? 0 : 1 - pull;
      const arc = 30.1 + move * (.49 * Math.sin(.23 * t) + x * .84) - 12 * pull;
      const lift = 7.6 + move * (.84 * Math.sin(.34 * t) + y * 2.6);
      const d = 3.55 - move * .074 * Math.sin(.41 * t) + 3.5 * pull;
      // The sole proprietor gets the sunset window, with the sun behind his
      // head, echoing the second form's halo.
      portrait(arc, lift, d, 19.8 + 9 * pull, .724 - .024 * pull,
        .329 - .157 * pull, 1.08, (ctx.state.lastWin ? 171 : 0) + 12 * pull);
      return;
    }

    // Audio starts .24 s in. Keep the sheet visible through "every job",
    // with a gentle push and a pause just before the punchline.
    if (t < 3.87) {
      const q = Math.min(t / 3.67, 1);
      const advance = still ? .45 : 1 - (1 - q) ** 1.65;
      portrait(0, .5 + advance * 1.8, 5.36 - advance * 1.69,
        19.5, .5, .38 - advance * .02, .82);
    } else if (t < 5.3) {
      // "As a PDF." A deadpan punch-in, almost still.
      const q = still ? 0 : easing((t - 3.87) / 1.43);
      portrait(0, 1.4, 2.24 - .06 * q, 19.2, .5, .472, .88);
    } else {
      // "You're all fired." Hold for the stamp, then reveal the chair.
      const hold = still ? 0 : easing(Math.min(1, (t - 5.3) / .82));
      const pull = still ? Number(t >= 6.26) : easing(Math.min(1, Math.max(0, (t - 6.12) / .74)));
      portrait(16 - 16 * pull, 10.5 + 7.5 * pull,
        2.95 + .06 * hold + 2.33 * pull, 29 + 6.7 * pull,
        .475 + .025 * pull, .315 - .107 * pull, .64);
    }
  }
  return { update, dispose() {
    globalThis.removeEventListener?.('pointermove', drift);
    tailor();
    reset();
  } };
}
