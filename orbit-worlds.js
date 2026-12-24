// Orbit: CYCLE WORLDS. Cycle 1 keeps the blue gas giant. Each later cycle
// recolours the same rotating planet as a new world (ice, lava, amber giant,
// emerald, violet giant, then around again) with a matching atmospheric glow,
// and announces it after SPACE WARP. The planet's texture, weather, rotation,
// rings and every gameplay rule are unchanged; the colour is one clipped
// blend over the globe per frame.

(() => {
  if (window.orbitWorldsInstalled) return;
  window.orbitWorldsInstalled = true;

  const WORLDS = [
    null, // Cycle 1: the original gas giant
    { name: "ICE WORLD", tint: "#bfeeff", strength: 0.7, glow: "200,245,255", sheen: "rgba(255,255,255,0.22)", lift: "rgba(170,225,255,0.42)" },
    { name: "LAVA WORLD", tint: "#ff4a1c", strength: 0.75, glow: "255,110,40", sheen: "rgba(255,190,60,0.14)" },
    { name: "AMBER GIANT", tint: "#ffb247", strength: 0.65, glow: "255,190,90", sheen: "rgba(255,240,190,0.12)" },
    { name: "EMERALD WORLD", tint: "#3fe0a0", strength: 0.62, glow: "80,240,170", sheen: "rgba(200,255,230,0.12)" },
    { name: "VIOLET GIANT", tint: "#b06cff", strength: 0.62, glow: "180,120,255", sheen: "rgba(230,210,255,0.12)" },
  ];

  let announcedCycle = window.orbitGetCycle?.() || 1;

  function currentWorld() {
    const cycle = Math.max(1, window.orbitGetCycle?.() || 1);
    return WORLDS[(cycle - 1) % WORLDS.length];
  }

  const originalDrawPlanet = drawPlanet;
  drawPlanet = function drawPlanetForCycle() {
    const world = currentWorld();
    const r = planetRadius;
    if (!world || !(r > 0)) {
      originalDrawPlanet();
      return;
    }

    // Atmospheric glow behind the globe, in the world's colour.
    ctx.save();
    const air = ctx.createRadialGradient(centerX, centerY, r * 0.9, centerX, centerY, r * 2.1);
    air.addColorStop(0, "rgba(" + world.glow + ",0.26)");
    air.addColorStop(1, "rgba(" + world.glow + ",0)");
    ctx.fillStyle = air;
    ctx.beginPath();
    ctx.arc(centerX, centerY, r * 2.1, 0, TAU);
    ctx.fill();
    ctx.restore();

    originalDrawPlanet();

    // Recolour the globe only: keep its light, shadow and moving clouds,
    // replace the hue. Clipped so space and the outer ring stay untouched.
    ctx.save();
    ctx.beginPath();
    ctx.arc(centerX, centerY, r * 0.995, 0, TAU);
    ctx.clip();
    ctx.globalCompositeOperation = "color";
    ctx.globalAlpha = world.strength;
    ctx.fillStyle = world.tint;
    ctx.fillRect(centerX - r, centerY - r, r * 2, r * 2);
    if (world.lift) {
      // Pale worlds need brightness as well as hue.
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = 1;
      ctx.fillStyle = world.lift;
      ctx.fillRect(centerX - r, centerY - r, r * 2, r * 2);
    }
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 1;
    const sheen = ctx.createRadialGradient(centerX - r * 0.4, centerY - r * 0.45, 0, centerX, centerY, r);
    sheen.addColorStop(0, world.sheen);
    sheen.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = sheen;
    ctx.fillRect(centerX - r, centerY - r, r * 2, r * 2);
    ctx.restore();
  };

  const originalUpdate = update;
  update = function updateWithCycleWorlds(dt) {
    originalUpdate(dt);
    const cycle = window.orbitGetCycle?.() || 1;
    if (cycle === announcedCycle) return;
    announcedCycle = cycle;
    const world = currentWorld();
    if (world && cycle > 1) updateHud("Cycle " + cycle + ": " + world.name + ".");
  };
})();
