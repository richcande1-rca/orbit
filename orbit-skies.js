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

  function buildSky(index) {
    const sky = SKIES[index];
    const canvasCache = document.createElement("canvas");
    canvasCache.width = Math.max(1, Math.floor(width));
    canvasCache.height = Math.max(1, Math.floor(height));
    const g = canvasCache.getContext("2d");
    if (!g) return null;

    const gradient = g.createRadialGradient(centerX, centerY, 10, centerX, centerY, Math.max(width, height));
    [0, 0.29, 0.64, 1].forEach((stop, i) => gradient.addColorStop(stop, sky.core[i]));
    g.fillStyle = gradient;
    g.fillRect(0, 0, width, height);

    CLOUD_PLACES.forEach((place, i) => {
      const cx = width * place.x;
      const cy = height * place.y;
      const outer = Math.max(width, height) * place.radius;
      const haze = g.createRadialGradient(cx, cy, 0, cx, cy, outer);
      haze.addColorStop(0, sky.clouds[i]);
      haze.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = haze;
      g.fillRect(0, 0, width, height);
    });

    for (let i = 0; i < bgStars.length; i++) {
      const star = bgStars[i];
      g.globalAlpha = 0.48;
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
  };

  window.orbitSkyName = () => SKIES[skyIndexForRun()].name;
})();
