// Orbit: CELEBRATIONS. Small bursts of colour for things the game already
// recognises: stars burst into confetti, near misses throw a streak of sparks,
// a cleared run fires fireworks from the outer orbit, SPACE WARP fills the
// sky, and a near-miss combo colours Nova's tail (x2 cyan, x3 gold, x4 prism).
// Purely visual: no scoring, timing, collision or movement changes.

(() => {
  if (window.orbitCelebrationsInstalled) return;
  window.orbitCelebrationsInstalled = true;

  const RING_RGB = [
    [59, 224, 255], [173, 107, 255], [255, 98, 190],
    [255, 186, 97], [75, 238, 177], [255, 125, 142],
  ];
  const STAR_COLORS = ["#ffe991", "#fff8d8", "#ffd15c", "#ffffff"];
  const FIREWORK_COLORS = ["#3be0ff", "#ad6bff", "#ff62be", "#ffba61", "#4beeb1", "#ffe991"];
  const MAX_PARTICLES = 220;
  const COMBO_WINDOW_MS = 9000; // matches orbit-moments.js
  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const amount = (n) => (reducedMotion ? Math.ceil(n / 3) : n);

  const particles = [];
  const rockets = [];
  const shocks = [];
  const tail = [];
  let combo = 0;
  let lastNearMissAt = -Infinity;
  let lastLevel = level;
  let lastCycle = window.orbitGetCycle?.() || 1;

  function rgb(c, a) {
    return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")";
  }

  function addParticle(p) {
    if (particles.length >= MAX_PARTICLES) particles.shift();
    particles.push(p);
  }

  function spark(x, y, color, speed, life) {
    const a = rand(0, TAU);
    const s = speed * rand(0.35, 1);
    addParticle({ kind: "spark", x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life, max: life, color, drag: 2.6 });
  }

  function confetti(x, y, color) {
    const a = rand(0, TAU);
    const s = rand(40, 150);
    addParticle({
      kind: "confetti", x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30,
      life: 1.1, max: 1.1, color, rot: rand(0, TAU), vr: rand(-9, 9), size: rand(2.2, 4), drag: 1.8,
    });
  }

  function burstStar(x, y) {
    for (let i = 0; i < amount(22); i++) confetti(x, y, STAR_COLORS[i % STAR_COLORS.length]);
    for (let i = 0; i < amount(10); i++) spark(x, y, "#fff3b0", 190, 0.4);
  }

  function burstNearMiss() {
    const lane = Math.min(player.lane, rings.length - 1);
    if (lane < 0 || !rings[lane]) return;
    const p = pointOnRing(lane, player.angle);
    const color = RING_RGB[lane % RING_RGB.length];
    // A streak thrown out along Nova's direction of travel.
    const heading = player.angle + Math.PI / 2;
    for (let i = 0; i < amount(14); i++) {
      const a = heading + rand(-0.5, 0.5) + Math.PI;
      const s = rand(80, 230);
      addParticle({ kind: "spark", x: p.x, y: p.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.45, max: 0.45, color: rgb(color, 1), drag: 3 });
    }
  }

  function fireworks(count) {
    const outer = rings[rings.length - 1] || Math.min(width, height) * 0.4;
    for (let i = 0; i < count; i++) {
      const a = rand(0, TAU);
      const x = centerX + Math.cos(a) * outer;
      const y = centerY + Math.sin(a) * outer;
      const s = rand(90, 150);
      rockets.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, fuse: rand(0.35, 0.6), color: FIREWORK_COLORS[(i + Math.floor(rand(0, 6))) % FIREWORK_COLORS.length] });
    }
    shocks.push({ r: outer, age: 0, max: 0.7, color: "255,255,255" });
  }

  function warpBurst() {
    for (let i = 0; i < amount(70); i++) {
      spark(centerX, centerY, FIREWORK_COLORS[i % FIREWORK_COLORS.length], Math.max(width, height) * 0.55, 1.1);
    }
    shocks.push({ r: planetRadius, age: 0, max: 1.1, color: "180,240,255" });
  }

  // --- event hooks -------------------------------------------------------

  const originalCheckBonusStar = checkBonusStar;
  checkBonusStar = function checkBonusStarWithConfetti() {
    const before = starsCollected;
    const p = bonusStar && rings[bonusStar.lane] ? pointOnRing(bonusStar.lane, bonusStar.angle) : null;
    originalCheckBonusStar();
    if (p && starsCollected > before) burstStar(p.x, p.y);
  };

  const originalCharge = window.orbitOverdriveCharge;
  window.orbitOverdriveCharge = function chargeWithCelebration(kind, ...args) {
    if (kind === "nearMiss") {
      const now = performance.now();
      combo = now - lastNearMissAt < COMBO_WINDOW_MS ? Math.min(4, combo + 1) : 1;
      lastNearMissAt = now;
      burstNearMiss();
    } else if (kind === "chaseStar" || kind === "orbitalSurge") {
      const lane = Math.min(player.lane, rings.length - 1);
      if (rings[lane]) {
        const p = pointOnRing(lane, player.angle);
        burstStar(p.x, p.y);
      }
    }
    return originalCharge ? originalCharge.call(this, kind, ...args) : undefined;
  };

  const originalCrash = crash;
  crash = function crashEndsCombo(...args) {
    combo = 0;
    lastNearMissAt = -Infinity;
    return originalCrash.apply(this, args);
  };

  const originalUpdate = update;
  update = function updateWithCelebrations(dt) {
    originalUpdate(dt);
    if (state === "paused") return;

    const cycle = window.orbitGetCycle?.() || 1;
    if (cycle > lastCycle) warpBurst();
    else if (level > lastLevel) fireworks(reducedMotion ? 2 : 6);
    lastLevel = level;
    lastCycle = cycle;

    if (combo && performance.now() - lastNearMissAt > COMBO_WINDOW_MS) combo = 0;

    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.fuse -= dt;
      if (r.fuse <= 0) {
        for (let k = 0; k < amount(26); k++) spark(r.x, r.y, r.color, 210, 0.9);
        rockets.splice(i, 1);
      }
    }
    for (const p of particles) {
      const d = Math.exp(-p.drag * dt);
      p.vx *= d;
      p.vy *= d;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.rot !== undefined) p.rot += p.vr * dt;
    }
    for (let i = particles.length - 1; i >= 0; i--) if (particles[i].life <= 0) particles.splice(i, 1);
    for (const s of shocks) s.age += dt;
    for (let i = shocks.length - 1; i >= 0; i--) if (shocks[i].age >= shocks[i].max) shocks.splice(i, 1);
  };

  // --- drawing -----------------------------------------------------------

  function comboColor(i) {
    if (combo >= 4) return "hsla(" + ((performance.now() / 4 + i * 28) % 360) + ",100%,65%,";
    if (combo === 3) return "rgba(255,209,92,";
    return "rgba(59,224,255,";
  }

  const originalDrawPlayer = drawPlayer;
  drawPlayer = function drawPlayerWithComboTail() {
    const lane = player.lane;
    if (rings[lane] && state === "running") {
      const p = pointOnRing(lane, player.angle);
      tail.push(p);
      if (tail.length > 16) tail.shift();
    } else {
      tail.length = 0;
    }
    if (combo >= 2 && tail.length > 2) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < tail.length - 1; i++) {
        const f = i / tail.length;
        ctx.fillStyle = comboColor(i) + (0.6 * f) + ")";
        ctx.beginPath();
        ctx.arc(tail[i].x, tail[i].y, 1.5 + 4.5 * f, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
    originalDrawPlayer();
  };

  const originalDraw = draw;
  draw = function drawWithCelebrations() {
    originalDraw();
    if (!particles.length && !rockets.length && !shocks.length) return;
    ctx.save();
    for (const s of shocks) {
      const t = s.age / s.max;
      ctx.strokeStyle = "rgba(" + s.color + "," + (0.6 * (1 - t)) + ")";
      ctx.lineWidth = 3 * (1 - t) + 0.5;
      ctx.beginPath();
      ctx.arc(centerX, centerY, s.r + t * Math.max(width, height) * 0.25, 0, TAU);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = "lighter";
    for (const r of rockets) {
      ctx.fillStyle = r.color;
      ctx.beginPath();
      ctx.arc(r.x, r.y, 2.2, 0, TAU);
      ctx.fill();
    }
    ctx.lineCap = "round";
    for (const p of particles) {
      if (p.kind !== "spark") continue;
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = "source-over";
    for (const p of particles) {
      if (p.kind !== "confetti") continue;
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillRect(-p.size, -p.size * 0.45, p.size * 2, p.size * 0.9);
      ctx.restore();
    }
    ctx.restore();
  };
})();
