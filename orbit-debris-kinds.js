// Orbit: DEBRIS WITH CHARACTER. Each ring carries its own kind of debris
// inside the original pink danger glow, with a hot pink core, so danger still
// reads as pink at a glance. Ring 1 ice shards, ring 2 tumbling rock, ring 3
// satellite junk, ring 4 molten fragments, ring 5 crystal clusters, ring 6
// plasma (the original look). Sprites are cached once and rotated per hazard.
// Hazard sizes, hitboxes, speeds and collisions are unchanged.

(() => {
  if (window.orbitDebrisKindsInstalled) return;
  window.orbitDebrisKindsInstalled = true;

  const SIZE = 72; // same sprite box as the original LITE hazard
  const RING_RGB = [
    [59, 224, 255], [173, 107, 255], [255, 98, 190],
    [255, 186, 97], [75, 238, 177], [255, 125, 142],
  ];

  function rgb(c, a) {
    return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")";
  }

  function polygon(g, cx, cy, points) {
    g.beginPath();
    points.forEach(([r, a], i) => {
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    });
    g.closePath();
  }

  // Halo in the ring's colour, then the body, then the shared pink danger core.
  function paint(lane, body) {
    const c = RING_RGB[lane];
    const sprite = document.createElement("canvas");
    sprite.width = sprite.height = SIZE;
    const g = sprite.getContext("2d");
    const cx = SIZE / 2;
    const cy = SIZE / 2;
    // Danger pink halo, as on the original hazard: pink is the one loud colour.
    g.fillStyle = "rgba(255,56,112,0.12)";
    g.beginPath(); g.arc(cx, cy, 27, 0, TAU); g.fill();
    g.fillStyle = "rgba(255,66,118,0.24)";
    g.beginPath(); g.arc(cx, cy, 19, 0, TAU); g.fill();
    body(g, cx, cy, c);
    g.fillStyle = "rgba(255,82,111,0.95)";
    g.beginPath(); g.arc(cx, cy, 4.6, 0, TAU); g.fill();
    g.fillStyle = "rgba(255,214,224,0.9)";
    g.beginPath(); g.arc(cx - 1.4, cy - 1.4, 1.6, 0, TAU); g.fill();
    return sprite;
  }

  const BODIES = [
    // Ice shard: a long crystal with a pale face.
    (g, cx, cy) => {
      polygon(g, cx, cy, [[15, -Math.PI / 2], [6, -0.25], [13, 0.55], [5, 1.5], [15, Math.PI / 2 + 0.25], [6, 2.7], [10, 3.6], [6, 4.3]]);
      g.fillStyle = "#bff4ff"; g.fill();
      g.strokeStyle = "rgba(255,82,111,0.85)"; g.lineWidth = 1.6; g.stroke();
      g.fillStyle = "rgba(255,255,255,0.65)";
      polygon(g, cx, cy, [[13, -Math.PI / 2], [5, -0.4], [4, 3.4]]); g.fill();
    },
    // Tumbling rock: an irregular boulder with glowing cracks.
    (g, cx, cy) => {
      polygon(g, cx, cy, [[14, 0], [11, 0.8], [15, 1.6], [12, 2.4], [14, 3.1], [10, 3.9], [15, 4.7], [11, 5.5]]);
      g.fillStyle = "#6c5a8c"; g.fill();
      g.strokeStyle = "rgba(255,82,111,0.85)"; g.lineWidth = 1.6; g.stroke();
      g.strokeStyle = "rgba(255,120,150,0.8)"; g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(cx - 9, cy - 4); g.lineTo(cx - 2, cy); g.lineTo(cx + 5, cy - 7); g.stroke();
      g.beginPath(); g.moveTo(cx + 2, cy + 2); g.lineTo(cx + 8, cy + 8); g.stroke();
    },
    // Satellite junk: a box with two solar panels and a bent antenna.
    (g, cx, cy) => {
      g.fillStyle = "#4b6cff"; g.fillRect(cx - 17, cy - 4, 9, 8); g.fillRect(cx + 8, cy - 4, 9, 8);
      g.strokeStyle = "rgba(200,220,255,0.7)"; g.lineWidth = 0.8;
      for (const x of [-14, -11, 11, 14]) { g.beginPath(); g.moveTo(cx + x, cy - 4); g.lineTo(cx + x, cy + 4); g.stroke(); }
      g.fillStyle = "#d9dbe8"; g.fillRect(cx - 8, cy - 7, 16, 14);
      g.strokeStyle = "rgba(255,82,111,0.9)"; g.lineWidth = 1.6; g.strokeRect(cx - 8, cy - 7, 16, 14);
      g.strokeStyle = "#d9dbe8"; g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(cx + 3, cy - 7); g.lineTo(cx + 6, cy - 13); g.lineTo(cx + 10, cy - 12); g.stroke();
    },
    // Molten fragment: a glowing blob with a darker crust.
    (g, cx, cy) => {
      const hot = g.createRadialGradient(cx, cy, 1, cx, cy, 15);
      hot.addColorStop(0, "#fff1a8"); hot.addColorStop(0.45, "#ff9a2e"); hot.addColorStop(1, "#b8331a");
      polygon(g, cx, cy, [[14, 0.2], [12, 1.0], [15, 1.9], [11, 2.7], [14, 3.5], [12, 4.4], [15, 5.3]]);
      g.fillStyle = hot; g.fill();
      g.strokeStyle = "rgba(255,82,111,0.85)"; g.lineWidth = 1.6; g.stroke();
    },
    // Crystal cluster: three diamonds.
    (g, cx, cy) => {
      const diamond = (dx, dy, s, a) => {
        g.save(); g.translate(cx + dx, cy + dy); g.rotate(a);
        g.beginPath(); g.moveTo(0, -s); g.lineTo(s * 0.5, 0); g.lineTo(0, s); g.lineTo(-s * 0.5, 0); g.closePath();
        g.fillStyle = "#8ff5d0"; g.fill();
        g.strokeStyle = "rgba(255,82,111,0.85)"; g.lineWidth = 1.4; g.stroke();
        g.restore();
      };
      diamond(-6, 3, 10, -0.5); diamond(6, 3, 10, 0.5); diamond(0, -4, 13, 0);
    },
    // Plasma: the original hazard look.
    (g, cx, cy) => {
      g.fillStyle = "rgba(255, 82, 111, 0.96)";
      g.beginPath(); g.arc(cx, cy, 14, 0, TAU); g.fill();
      g.fillStyle = "rgba(255, 208, 218, 0.75)";
      g.beginPath(); g.arc(cx - 4, cy - 4.2, 3.4, 0, TAU); g.fill();
    },
  ];

  let sprites = null;
  function ensureSprites() {
    if (!sprites) sprites = BODIES.map((body, lane) => paint(lane, body));
    return sprites;
  }

  function drawKinds() {
    const kinds = ensureSprites();
    for (const hazard of hazards) {
      if (!rings[hazard.lane]) continue;
      const p = pointOnRing(hazard.lane, hazard.angle);
      const wobbleSize = hazard.size + Math.sin(hazard.wobble) * 1.6 * (hazard.orbitViewportSizeScale || 1);
      const size = SIZE * (wobbleSize / 14);
      const lane = hazard.lane % kinds.length;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(lane === 5 ? 0 : hazard.wobble * 0.35);
      ctx.drawImage(kinds[lane], -size / 2, -size / 2, size, size);
      ctx.restore();
    }
  }

  // Draw the new debris first, then let the existing chain (Star Chase,
  // Orbital Surge, Ringfall) draw its extras on top, with the original pink
  // sprites skipped for this frame only.
  const originalDrawHazards = drawHazards;
  drawHazards = function drawHazardsWithCharacter() {
    if (!orbitUseLowPowerMode()) {
      originalDrawHazards();
      return;
    }
    drawKinds();
    const saved = hazards;
    hazards = [];
    try {
      originalDrawHazards();
    } finally {
      hazards = saved;
    }
  };
})();
