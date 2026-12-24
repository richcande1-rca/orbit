// Orbit: RUN SKIES. Every run of a cycle has its own nebula palette, painted
// once into a cached background and cross-faded when the run changes.
// Run 1 keeps the original sky exactly. Late-loaded: no gameplay, hazard,
// collision or movement changes; the LITE path still draws one cached image
// per frame (two only during the 1.6-second cross-fade).

(() => {
  if (window.orbitSkiesInstalled) return;
  window.orbitSkiesInstalled = true;

  // Each sky: four gradient stops (centre to edge) and four nebula clouds,
  // placed exactly where the original clouds sit.
  const SKIES = [
    { name: "Original", core: ["#1a2369", "#120d39", "#06051d", "#01020d"],
      clouds: ["rgba(182,57,255,0.21)", "rgba(26,210,220,0.16)", "rgba(255,124,65,0.12)", "rgba(255,62,173,0.14)"] },
    { name: "Lagoon", core: ["#0f3a5c", "#0a1f3a", "#041021", "#01040b"],
      clouds: ["rgba(20,220,200,0.20)", "rgba(40,120,255,0.17)", "rgba(120,255,210,0.10)", "rgba(90,60,255,0.13)"] },
    { name: "Sunset", core: ["#4a1f5e", "#2a0f35", "#12061c", "#04020a"],
      clouds: ["rgba(255,120,60,0.21)", "rgba(255,200,80,0.12)", "rgba(255,70,120,0.13)", "rgba(150,60,255,0.15)"] },
    { name: "Aurora", core: ["#0c3d3a", "#082528", "#031214", "#010607"],
      clouds: ["rgba(60,255,150,0.18)", "rgba(30,200,255,0.15)", "rgba(170,255,90,0.10)", "rgba(120,80,255,0.15)"] },
    { name: "Storm", core: ["#2a1450", "#170b30", "#080418", "#02010a"],
      clouds: ["rgba(120,80,255,0.21)", "rgba(60,200,255,0.17)", "rgba(230,230,255,0.08)", "rgba(180,40,255,0.15)"] },
    { name: "Deep current", core: ["#0b2a6e", "#061740", "#020a20", "#00030c"],
      clouds: ["rgba(40,140,255,0.21)", "rgba(0,230,255,0.15)", "rgba(120,90,255,0.12)", "rgba(30,80,200,0.17)"] },
    { name: "Gold dust", core: ["#3f2a0c", "#241706", "#110a03", "#050301"],
      clouds: ["rgba(255,190,60,0.18)", "rgba(255,140,40,0.13)", "rgba(255,230,140,0.10)", "rgba(200,90,255,0.13)"] },
    { name: "Rose", core: ["#3d1540", "#240b26", "#110512", "#050106"],
      clouds: ["rgba(255,110,190,0.15)", "rgba(80,200,255,0.12)", "rgba(150,80,255,0.15)", "rgba(255,170,210,0.10)"] },
    { name: "Ice", core: ["#1c3f63", "#0f2440", "#06111f", "#01050b"],
      clouds: ["rgba(170,230,255,0.17)", "rgba(120,160,255,0.15)", "rgba(220,240,255,0.08)", "rgba(150,110,255,0.13)"] },
    { name: "Event horizon", core: ["#1a0a2e", "#0e061c", "#05020c", "#000000"],
      clouds: ["rgba(130,40,255,0.19)", "rgba(160,255,60,0.11)", "rgba(255,255,255,0.05)", "rgba(60,0,140,0.20)"] },
    { name: "Ember", core: ["#4a1a0c", "#2b0e08", "#130504", "#050101"],
      clouds: ["rgba(255,100,40,0.18)", "rgba(170,40,255,0.15)", "rgba(255,170,60,0.12)", "rgba(255,60,90,0.10)"] },
    { name: "Prism", core: ["#1d1e5c", "#121038", "#07061d", "#01010b"],
      clouds: ["rgba(255,80,200,0.15)", "rgba(40,230,255,0.16)", "rgba(255,200,60,0.13)", "rgba(90,255,140,0.12)"] },
  ];
  const CLOUD_PLACES = [
    { x: 0.22, y: 0.24, radius: 0.52 },
    { x: 0.84, y: 0.66, radius: 0.47 },
    { x: 0.72, y: 0.16, radius: 0.34 },
    { x: 0.15, y: 0.82, radius: 0.35 },
  ];
  const STAR_COLORS = ["#ffffff", "#e4dbff", "#c7f9ff", "#ffe5bb", "#ffc6ee"];
  const FADE_MS = 1600;

  const caches = new Map();
  let cacheWidth = 0;
  let cacheHeight = 0;
  let shownSky = -1;
  let previousSky = -1;
  let fadeStartedAt = 0;

  function skyIndexForRun() {
    return (Math.max(1, level | 0) - 1) % SKIES.length;
  }

  // Deep space: each palette keeps only a faint share of its colour over a
  // near-black base, and every sky shares one painted starfield with a faint
  // Milky Way band and a few distant galaxies.
  const DEEP = [2, 3, 10];
  const TINT_KEEP = 0.3;
  const CLOUD_KEEP = 0.45;

  function mixWithDeep(hex) {
    const n = parseInt(hex.slice(1), 16);
    const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    return "rgb(" + c.map((v, i) => Math.round(DEEP[i] + (v - DEEP[i]) * TINT_KEEP)).join(",") + ")";
  }

  function dimCloud(rgba) {
    return rgba.replace(/([\d.]+)\)$/, (m, a) => (parseFloat(a) * CLOUD_KEEP).toFixed(3) + ")");
  }

  function seeded(seed) {
    let state = seed >>> 0;
    return () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }

  function paintGalaxy(g, rnd, x, y, size, tilt, spiral) {
    g.save();
    g.translate(x, y);
    g.rotate(tilt);
    g.save();
    g.scale(1, 0.38);
    const core = g.createRadialGradient(0, 0, 0, 0, 0, size);
    core.addColorStop(0, "rgba(255,246,228,0.42)");
    core.addColorStop(0.25, "rgba(210,215,255,0.14)");
    core.addColorStop(1, "rgba(160,170,255,0)");
    g.fillStyle = core;
    g.beginPath();
    g.arc(0, 0, size, 0, TAU);
    g.fill();
    g.restore();
    if (spiral) {
      for (const arm of [0, Math.PI]) {
        for (let t = 0; t < 3.4; t += 0.06) {
          const r = size * 0.12 * Math.exp(0.55 * t);
          if (r > size * 1.05) break;
          const a = t + arm;
          g.fillStyle = "rgba(215,225,255," + (0.16 * (1 - t / 3.4)).toFixed(3) + ")";
          g.fillRect(Math.cos(a) * r + (rnd() - 0.5) * 1.5, Math.sin(a) * r * 0.38 + (rnd() - 0.5) * 1.2, 0.9, 0.9);
        }
      }
    }
    g.restore();
  }

  let deepSpace = null;
  function paintDeepSpace() {
    const layer = document.createElement("canvas");
    layer.width = Math.max(1, Math.floor(width));
    layer.height = Math.max(1, Math.floor(height));
    const g = layer.getContext("2d");
    if (!g) return null;
    const rnd = seeded(20261224);
    const area = width * height;
    const diagonal = Math.hypot(width, height);

    // Milky Way: a soft diagonal haze, dense with very small stars.
    const tilt = -0.55;
    const bx = width * 0.5;
    const by = height * 0.42;
    g.save();
    g.translate(bx, by);
    g.rotate(tilt);
    g.scale(1, 0.15);
    const haze = g.createRadialGradient(0, 0, 0, 0, 0, diagonal * 0.6);
    haze.addColorStop(0, "rgba(205,212,255,0.075)");
    haze.addColorStop(0.55, "rgba(170,180,235,0.03)");
    haze.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = haze;
    g.beginPath();
    g.arc(0, 0, diagonal * 0.6, 0, TAU);
    g.fill();
    g.restore();
    const bandStars = Math.round(area / 700);
    for (let i = 0; i < bandStars; i++) {
      const along = (rnd() - 0.5) * diagonal;
      const across = (rnd() + rnd() + rnd() - 1.5) * height * 0.06;
      const x = bx + Math.cos(tilt) * along - Math.sin(tilt) * across;
      const y = by + Math.sin(tilt) * along + Math.cos(tilt) * across;
      g.fillStyle = "rgba(235,240,255," + (0.12 + rnd() * 0.3).toFixed(3) + ")";
      const r = 0.3 + rnd() * 0.45;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }

    // Field stars: mostly tiny and white, a few larger.
    const fieldStars = Math.round(area / 1100);
    const tints = ["255,255,255", "255,255,255", "255,255,255", "220,230,255", "255,240,220"];
    for (let i = 0; i < fieldStars; i++) {
      const x = rnd() * width;
      const y = rnd() * height;
      const r = rnd() < 0.9 ? 0.3 + rnd() * 0.5 : 0.8 + rnd() * 0.6;
      g.fillStyle = "rgba(" + tints[i % tints.length] + "," + (0.3 + rnd() * 0.6).toFixed(3) + ")";
      g.beginPath();
      g.arc(x, y, r, 0, TAU);
      g.fill();
    }

    // A handful of bright stars with a four-point glint.
    const bright = Math.max(5, Math.round(area / 90000));
    for (let i = 0; i < bright; i++) {
      const x = rnd() * width;
      const y = rnd() * height;
      const len = 5 + rnd() * 7;
      const glow = g.createRadialGradient(x, y, 0, x, y, len * 0.8);
      glow.addColorStop(0, "rgba(255,255,255,0.5)");
      glow.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = glow;
      g.fillRect(x - len, y - len, len * 2, len * 2);
      g.strokeStyle = "rgba(255,255,255,0.45)";
      g.lineWidth = 0.7;
      g.beginPath();
      g.moveTo(x - len, y); g.lineTo(x + len, y);
      g.moveTo(x, y - len); g.lineTo(x, y + len);
      g.stroke();
      g.fillStyle = "#ffffff";
      g.beginPath();
      g.arc(x, y, 1.2, 0, TAU);
      g.fill();
    }

    // Distant galaxies, kept to the corners, away from the rings.
    const unit = Math.min(width, height);
    paintGalaxy(g, rnd, width * 0.13, height * 0.17, unit * 0.07, 0.5, true);
    paintGalaxy(g, rnd, width * 0.87, height * 0.11, unit * 0.04, -0.3, false);
    paintGalaxy(g, rnd, width * 0.83, height * 0.88, unit * 0.055, 2.3, true);
    return layer;
  }

  function deepSpaceLayer() {
    if (!deepSpace || deepSpace.w !== width || deepSpace.h !== height) {
      deepSpace = { w: width, h: height, canvas: paintDeepSpace() };
    }
    return deepSpace.canvas;
  }

  function buildSky(index) {
    const sky = SKIES[index];
    const canvasCache = document.createElement("canvas");
    canvasCache.width = Math.max(1, Math.floor(width));
    canvasCache.height = Math.max(1, Math.floor(height));
    const g = canvasCache.getContext("2d");
    if (!g) return null;

    const gradient = g.createRadialGradient(centerX, centerY, 10, centerX, centerY, Math.max(width, height));
    [0, 0.29, 0.64, 1].forEach((stop, i) => gradient.addColorStop(stop, mixWithDeep(sky.core[i])));
    g.fillStyle = gradient;
    g.fillRect(0, 0, width, height);

    CLOUD_PLACES.forEach((place, i) => {
      const cx = width * place.x;
      const cy = height * place.y;
      const outer = Math.max(width, height) * place.radius;
      const haze = g.createRadialGradient(cx, cy, 0, cx, cy, outer);
      haze.addColorStop(0, dimCloud(sky.clouds[i]));
      haze.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = haze;
      g.fillRect(0, 0, width, height);
    });

    const stars = deepSpaceLayer();
    if (stars) g.drawImage(stars, 0, 0);

    for (let i = 0; i < bgStars.length; i++) {
      const star = bgStars[i];
      g.globalAlpha = 0.42;
      g.fillStyle = STAR_COLORS[i % STAR_COLORS.length];
      g.beginPath();
      g.arc(star.x, star.y, star.r, 0, TAU);
      g.fill();
    }
    g.globalAlpha = 1;
    return canvasCache;
  }

  function skyCache(index) {
    if (width !== cacheWidth || height !== cacheHeight) {
      caches.clear();
      cacheWidth = width;
      cacheHeight = height;
    }
    if (!caches.has(index)) caches.set(index, buildSky(index));
    return caches.get(index);
  }

  // Paint the next run's sky ahead of time so a run change never stutters.
  function prepareNextSky(index) {
    const next = (index + 1) % SKIES.length;
    if (caches.has(next)) return;
    const idle = window.requestIdleCallback || ((fn) => window.setTimeout(fn, 200));
    idle(() => { if (width > 0 && !caches.has(next)) skyCache(next); });
  }

  const originalDrawBackground = drawBackground;
  drawBackground = function drawBackgroundWithRunSkies() {
    if (!orbitUseLowPowerMode() || !(width > 0) || !(height > 0)) {
      originalDrawBackground();
      return;
    }

    const index = skyIndexForRun();
    if (index !== shownSky) {
      previousSky = shownSky;
      shownSky = index;
      fadeStartedAt = performance.now();
      prepareNextSky(index);
    }

    const current = skyCache(shownSky);
    if (!current) {
      originalDrawBackground();
      return;
    }

    const t = previousSky < 0 ? 1 : Math.min(1, (performance.now() - fadeStartedAt) / FADE_MS);
    ctx.globalAlpha = 1;
    if (t < 1) {
      const before = skyCache(previousSky);
      if (before) ctx.drawImage(before, 0, 0, width, height);
      ctx.globalAlpha = t;
    } else {
      previousSky = -1;
    }
    ctx.drawImage(current, 0, 0, width, height);
    ctx.globalAlpha = 1;
  };

  // Stars are regenerated on resize; drop the painted skies so they follow.
  const originalMakeBackground = makeBackground;
  makeBackground = function makeBackgroundWithRunSkies() {
    originalMakeBackground();
    caches.clear();
    deepSpace = null;
  };

  window.orbitSkyName = () => SKIES[skyIndexForRun()].name;
})();
