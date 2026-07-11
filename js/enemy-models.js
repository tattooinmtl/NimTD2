(function () {
  const TAU = Math.PI * 2;

  // Shared body orb — same look the engine used to draw inline.
  function orb(ctx, p, sz, color, scale = 1) {
    const r = sz * 0.55 * scale;
    const g = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.35, r * 0.2, p.x, p.y, r * 1.25);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.4, color);
    g.addColorStop(1, '#000');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, TAU);
    ctx.fill();
  }

  // ===== CORE (body) — one look per archetype =====
  const cores = {
    basic(ctx, p, sz, c) { orb(ctx, p, sz, c); },
    fast(ctx, p, sz, c) {
      orb(ctx, p, sz, c, 0.9);
      // Speed streaks trailing left
      ctx.strokeStyle = '#ffffff77';
      ctx.lineWidth = Math.max(1, sz * 0.08);
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(p.x - sz * 1.15, p.y + i * sz * 0.25);
        ctx.lineTo(p.x - sz * 0.55, p.y + i * sz * 0.25);
        ctx.stroke();
      }
    },
    tank(ctx, p, sz, c) {
      orb(ctx, p, sz, c, 1.05);
      // Armor plating seams
      ctx.strokeStyle = '#00000066';
      ctx.lineWidth = Math.max(1, sz * 0.07);
      ctx.beginPath();
      ctx.moveTo(p.x - sz * 0.5, p.y);
      ctx.lineTo(p.x + sz * 0.5, p.y);
      ctx.moveTo(p.x, p.y - sz * 0.5);
      ctx.lineTo(p.x, p.y + sz * 0.5);
      ctx.stroke();
      // Rivets
      ctx.fillStyle = '#00000088';
      for (const [dx, dy] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) {
        ctx.beginPath();
        ctx.arc(p.x + dx * sz, p.y + dy * sz, sz * 0.06, 0, TAU);
        ctx.fill();
      }
    },
    healer(ctx, p, sz, c) {
      orb(ctx, p, sz, c);
      // Medic cross
      ctx.fillStyle = '#ffffffcc';
      ctx.fillRect(p.x - sz * 0.3, p.y - sz * 0.09, sz * 0.6, sz * 0.18);
      ctx.fillRect(p.x - sz * 0.09, p.y - sz * 0.3, sz * 0.18, sz * 0.6);
    },
    boss(ctx, p, sz, c) {
      orb(ctx, p, sz, c, 1.1);
      // Pulsing menace ring inside the body
      const pulse = (Math.sin(Date.now() * 0.006) + 1) * 0.5;
      ctx.strokeStyle = `rgba(255,255,255,${0.25 + pulse * 0.4})`;
      ctx.lineWidth = Math.max(1, sz * 0.06);
      ctx.beginPath();
      ctx.arc(p.x, p.y, sz * 0.38, 0, TAU);
      ctx.stroke();
    }
  };

  // ===== SHELL (armor / aura around the body) =====
  const shells = {
    basic(ctx, p, sz, c) {
      ctx.strokeStyle = c;
      ctx.lineWidth = Math.max(1, sz * 0.06);
      ctx.beginPath();
      ctx.arc(p.x, p.y, sz * 0.72, 0, TAU);
      ctx.stroke();
    },
    fast(ctx, p, sz, c) {
      // Swept dashes that spin
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(Date.now() * 0.006);
      ctx.strokeStyle = c;
      ctx.lineWidth = Math.max(1, sz * 0.08);
      ctx.setLineDash([sz * 0.35, sz * 0.35]);
      ctx.beginPath();
      ctx.arc(0, 0, sz * 0.75, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    },
    tank(ctx, p, sz, c) {
      // Heavy segmented plates
      ctx.strokeStyle = c;
      ctx.lineWidth = Math.max(2, sz * 0.16);
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2 + Math.PI / 4;
        ctx.beginPath();
        ctx.arc(p.x, p.y, sz * 0.78, a - 0.55, a + 0.55);
        ctx.stroke();
      }
    },
    healer(ctx, p, sz, c) {
      // Soft pulsing halo
      const pulse = (Math.sin(Date.now() * 0.005) + 1) * 0.5;
      ctx.strokeStyle = c;
      ctx.globalAlpha = 0.35 + pulse * 0.4;
      ctx.lineWidth = Math.max(1, sz * 0.1);
      ctx.beginPath();
      ctx.arc(p.x, p.y, sz * (0.7 + pulse * 0.12), 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = 1;
    },
    boss(ctx, p, sz, c) {
      // Double ring
      ctx.strokeStyle = c;
      ctx.lineWidth = Math.max(1, sz * 0.05);
      ctx.beginPath();
      ctx.arc(p.x, p.y, sz * 0.72, 0, TAU);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(p.x, p.y, sz * 0.88, 0, TAU);
      ctx.stroke();
    }
  };

  // ===== CREST (decoration above the body) =====
  const crests = {
    basic(ctx, p, sz, c) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(p.x, p.y - sz * 0.78, sz * 0.14, 0, TAU);
      ctx.fill();
    },
    fast(ctx, p, sz, c) {
      // Swept-back fin
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(p.x + sz * 0.1, p.y - sz * 0.5);
      ctx.lineTo(p.x - sz * 0.55, p.y - sz * 0.95);
      ctx.lineTo(p.x - sz * 0.15, p.y - sz * 0.5);
      ctx.closePath();
      ctx.fill();
    },
    tank(ctx, p, sz, c) {
      // Three armored spikes
      ctx.fillStyle = c;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(p.x + i * sz * 0.3 - sz * 0.1, p.y - sz * 0.55);
        ctx.lineTo(p.x + i * sz * 0.3, p.y - sz * (0.9 - Math.abs(i) * 0.12));
        ctx.lineTo(p.x + i * sz * 0.3 + sz * 0.1, p.y - sz * 0.55);
        ctx.closePath();
        ctx.fill();
      }
    },
    healer(ctx, p, sz, c) {
      // Floating gem
      const bob = Math.sin(Date.now() * 0.004) * sz * 0.06;
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - sz * 1 + bob);
      ctx.lineTo(p.x + sz * 0.12, p.y - sz * 0.82 + bob);
      ctx.lineTo(p.x, p.y - sz * 0.64 + bob);
      ctx.lineTo(p.x - sz * 0.12, p.y - sz * 0.82 + bob);
      ctx.closePath();
      ctx.fill();
    },
    boss(ctx, p, sz, c) {
      // Crown
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(p.x - sz * 0.4, p.y - sz * 0.6);
      ctx.lineTo(p.x - sz * 0.4, p.y - sz * 0.95);
      ctx.lineTo(p.x - sz * 0.18, p.y - sz * 0.72);
      ctx.lineTo(p.x, p.y - sz * 1.02);
      ctx.lineTo(p.x + sz * 0.18, p.y - sz * 0.72);
      ctx.lineTo(p.x + sz * 0.4, p.y - sz * 0.95);
      ctx.lineTo(p.x + sz * 0.4, p.y - sz * 0.6);
      ctx.closePath();
      ctx.fill();
    }
  };

  // Draw an enemy body. Mixed units carry e.parts = {core, shell?, crest?}
  // and e.partColors; plain units fall back to the classic single orb.
  function render(ctx, p, sz, e) {
    const parts = e.parts;
    if (!parts) { orb(ctx, p, sz, e.color); return; }
    const colors = e.partColors || {};
    if (parts.shell) (shells[parts.shell] || shells.basic)(ctx, p, sz, colors.shell || e.color);
    (cores[parts.core] || cores.basic)(ctx, p, sz, colors.core || e.color);
    if (parts.crest) (crests[parts.crest] || crests.basic)(ctx, p, sz, colors.crest || e.color);
  }

  window.NimTD = window.NimTD || {};
  window.NimTD.enemyModels = { cores, shells, crests, render };
})();
