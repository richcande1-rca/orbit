// Orbit: LIVING RINGS. The ring Nova rides glows in her wake, every hop leaves
// a ripple of colour where she left and where she landed, and the rings
// breathe softly at the music's tempo. Drawn under hazards with simple strokes.
// No changes to movement, cooldowns, hitboxes, hazards or scoring.

(() => {
  if (window.orbitLivingRingsInstalled) return;
  window.orbitLivingRingsInstalled = true;

  // Same lane colours as the LITE ring renderer.
  const RING_RGB = [
    [59, 224, 255], [173, 107, 255], [255, 98, 190],
    [255, 186, 97], [75, 238, 177], [255, 125, 142],
  ];
  const WAKE_LENGTH = 1.15; // radians of ring behind Nova
  const WAKE_SEGMENTS = 7;
  const RIPPLE_SECONDS = 0.5;
  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const ripples = [];

  function rgba(rgb, alpha) {
    return "rgba(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + "," + alpha + ")";
  }

  // Matches orbit-music.js beatMs(): the pulse follows the music's tempo.
  function beatMs() {
    const levelBoost = Math.min(8, Math.max(1, level | 0) - 1);
    return Math.max(245, 340 - levelBoost * 11);
  }

  function addRipple(lane, angle) {
    if (lane < 0 || lane >= ringCount || !rings[lane]) return;
    const p = pointOnRing(lane, angle);
    ripples.push({ x: p.x, y: p.y, rgb: RING_RGB[lane % RING_RGB.length], age: 0 });
    if (ripples.length > 8) ripples.shift();
  }

  const originalMovePlayer = movePlayer;
  movePlayer = function movePlayerWithRipples(direction) {
    const fromLane = player.lane;
    const fromAngle = player.angle;
    const fromLevel = level;
    originalMovePlayer(direction);
    if (player.lane === fromLane && level === fromLevel) return; // hop refused
    addRipple(fromLane, fromAngle);
    if (level === fromLevel) addRipple(player.lane, player.angle);
  };

  const originalUpdate = update;
  update = function updateWithLivingRings(dt) {
    originalUpdate(dt);
    if (state === "paused") return;
    for (const ripple of ripples) ripple.age += dt;
    while (ripples.length && ripples[0].age > RIPPLE_SECONDS) ripples.shift();
  };

  function drawBreath(now) {
    if (reducedMotion || state !== "running") return;
    const phase = (now % beatMs()) / beatMs();
    const beat = Math.pow(1 - phase, 3); // sharp attack, soft decay
    if (beat < 0.04) return;
    ctx.lineWidth = 1.2;
    rings.forEach((radius, lane) => {
      ctx.strokeStyle = rgba(RING_RGB[lane % RING_RGB.length], 0.16 * beat);
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius + 2.5 * beat, 0, TAU);
      ctx.stroke();
    });
  }

  function drawWake() {
    if (state !== "running" && state !== "waiting") return;
    const lane = player.lane;
    const radius = rings[lane];
    if (!radius) return;
    const rgb = RING_RGB[lane % RING_RGB.length];
    const dir = player.speed >= 0 ? 1 : -1;
    const step = WAKE_LENGTH / WAKE_SEGMENTS;
    ctx.lineCap = "round";
    for (let i = 0; i < WAKE_SEGMENTS; i++) {
      const fade = 1 - i / WAKE_SEGMENTS;
      const end = player.angle - dir * i * step;
      const start = end - dir * step;
      ctx.strokeStyle = rgba(rgb, 0.85 * fade * fade);
      ctx.lineWidth = 2 + 6 * fade;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, Math.min(start, end), Math.max(start, end));
      ctx.stroke();
    }
  }

  function drawRipples() {
    for (const ripple of ripples) {
      const t = Math.min(1, ripple.age / RIPPLE_SECONDS);
      const ease = 1 - (1 - t) * (1 - t);
      ctx.strokeStyle = rgba(ripple.rgb, 0.9 * (1 - t));
      ctx.lineWidth = 2.4 * (1 - t) + 0.6;
      ctx.beginPath();
      ctx.arc(ripple.x, ripple.y, reducedMotion ? 10 : 5 + 24 * ease, 0, TAU);
      ctx.stroke();
    }
  }

  const originalDrawOrbitGlow = drawOrbitGlow;
  drawOrbitGlow = function drawOrbitGlowLiving() {
    originalDrawOrbitGlow();
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    drawBreath(performance.now());
    drawWake();
    drawRipples();
    ctx.restore();
  };
})();
