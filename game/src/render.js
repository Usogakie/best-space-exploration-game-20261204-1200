// render.js — draws the whole scene on the canvas: nebula, starfield,
// worlds, anomalies, ship, waypoint, particles and the minimap.
import { WORLD_WIDTH, WORLD_HEIGHT } from "./config.js";

export function createCamera(viewW, viewH) {
  return { x: 0, y: 0, viewW, viewH };
}

export function followShip(camera, ship) {
  camera.x = Math.max(0, Math.min(WORLD_WIDTH - camera.viewW, ship.x - camera.viewW / 2));
  camera.y = Math.max(0, Math.min(WORLD_HEIGHT - camera.viewH, ship.y - camera.viewH / 2));
}

function drawWorldBody(ctx, w, time) {
  ctx.save();
  ctx.translate(w.x, w.y);
  const g = ctx.createRadialGradient(-w.radius * 0.3, -w.radius * 0.3, w.radius * 0.1, 0, 0, w.radius);
  g.addColorStop(0, lighten(w.color));
  g.addColorStop(1, w.color);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, w.radius, 0, Math.PI * 2); ctx.fill();
  // Surface character per kind: bands, craters, rings.
  ctx.strokeStyle = "rgba(0,0,0,0.25)"; ctx.lineWidth = 3;
  if (w.kind === "gas") {
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.arc(0, i * w.radius * 0.28, w.radius * 0.95, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
    }
  } else if (w.kind === "lava" || w.kind === "desert" || w.kind === "rock") {
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    for (let i = 0; i < 4; i++) {
      const a = i * 1.7 + w.radius;
      ctx.beginPath(); ctx.arc(Math.cos(a) * w.radius * 0.45, Math.sin(a) * w.radius * 0.4, w.radius * 0.14, 0, Math.PI * 2); ctx.fill();
    }
  } else if (w.kind === "ice") {
    ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-w.radius * 0.7, -w.radius * 0.2); ctx.lineTo(w.radius * 0.6, w.radius * 0.3); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-w.radius * 0.4, w.radius * 0.6); ctx.lineTo(w.radius * 0.5, -w.radius * 0.5); ctx.stroke();
  }
  if (w.kind === "station") {
    ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, w.radius + 10, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(-4, -w.radius - 16, 8, 12);
  }
  if (w.kind === "derelict") {
    ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-w.radius, 0); ctx.lineTo(w.radius, 0); ctx.stroke();
  }
  // Survey ring: surveyed worlds wear a gold ring; the next target pulses.
  if (w.surveyed) {
    ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, w.radius + 8, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

function lighten(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, (n >> 16) + 90), g = Math.min(255, ((n >> 8) & 255) + 90), b = Math.min(255, (n & 255) + 90);
  return "rgb(" + r + "," + g + "," + b + ")";
}

function drawShip(ctx, ship, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = 14 + Math.sin(time * 40) * 6;
    ctx.fillStyle = "#fb923c";
    ctx.beginPath(); ctx.moveTo(-12, 6); ctx.lineTo(-12 - flick, 0); ctx.lineTo(-12, -6); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = "#e2e8f0";
  ctx.strokeStyle = "#0ea5e9"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(-12, 11); ctx.lineTo(-6, 0); ctx.lineTo(-12, -11); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#0ea5e9";
  ctx.beginPath(); ctx.arc(4, 0, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function renderScene(ctx, state, camera, time) {
  const { world } = state;
  ctx.fillStyle = "#040718";
  ctx.fillRect(0, 0, camera.viewW, camera.viewH);
  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  // Nebula blobs (screen-space soft gradients).
  for (const n of world.nebulae) {
    const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    g.addColorStop(0, n.color + "2e");
    g.addColorStop(1, n.color + "00");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx.fill();
  }
  // Stars, three parallax layers.
  for (const s of world.stars) {
    const px = s.x - camera.x * (0.25 + s.layer * 0.2);
    const py = s.y - camera.y * (0.25 + s.layer * 0.2);
    if (px < camera.x - 20 || px > camera.x + camera.viewW + 20 || py < camera.y - 20 || py > camera.y + camera.viewH + 20) continue;
    ctx.globalAlpha = 0.5 + 0.5 * Math.sin(time * 2 + s.tw);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(px, py, s.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Scan pulse expanding from the ship.
  if (state.scanPulse > 0) {
    ctx.strokeStyle = "rgba(125,211,252," + Math.max(0, state.scanPulse) + ")";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(state.ship.x, state.ship.y, (1 - state.scanPulse) * 700 + 40, 0, Math.PI * 2); ctx.stroke();
  }
  // Waypoint line.
  if (state.waypoint) {
    ctx.strokeStyle = "rgba(125,211,252,0.7)"; ctx.setLineDash([8, 8]); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(state.ship.x, state.ship.y); ctx.lineTo(state.waypoint.x, state.waypoint.y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = "#7dd3fc";
    ctx.beginPath(); ctx.arc(state.waypoint.x, state.waypoint.y, 12, 0, Math.PI * 2); ctx.stroke();
  }
  // Anomalies: pulsing diamonds, found ones dimmed with a check ring.
  for (const a of world.anomalies) {
    const pulse = 1 + Math.sin(time * 3 + a.x) * 0.15;
    ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(Math.PI / 4); ctx.scale(pulse, pulse);
    ctx.fillStyle = a.found ? "rgba(240,171,252,0.35)" : a.color;
    ctx.fillRect(-9, -9, 18, 18);
    ctx.restore();
    ctx.fillStyle = a.found ? "#94a3b8" : "#fdf4ff";
    ctx.font = "bold 13px sans-serif"; ctx.textAlign = "center";
    ctx.fillText(a.found ? "✓ " + a.name : "? " + a.name, a.x, a.y - 22);
  }
  // Worlds.
  for (const w of world.worlds) {
    drawWorldBody(ctx, w, time);
    // Survey progress ring.
    if (w.surveyProgress > 0 && !w.surveyed) {
      ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(w.x, w.y, w.radius + 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * w.surveyProgress); ctx.stroke();
    }
    ctx.fillStyle = w.surveyed ? "#fbbf24" : "#ffffff";
    ctx.font = "bold 15px sans-serif"; ctx.textAlign = "center";
    ctx.fillText((w.surveyed ? "✓ " : "") + w.name, w.x, w.y + w.radius + 22);
    if (w.fuel) {
      ctx.fillStyle = "#4ade80"; ctx.font = "bold 12px sans-serif";
      ctx.fillText("⛽ REFUEL", w.x, w.y + w.radius + 40);
    }
  }
  // Exhaust particles.
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawShip(ctx, state.ship, time);
  ctx.restore();
  drawMinimap(ctx, state, camera);
}

function drawMinimap(ctx, state, camera) {
  const mw = 190, mh = 124, mx = camera.viewW - mw - 16, my = camera.viewH - mh - 16;
  ctx.fillStyle = "rgba(2,6,23,0.82)";
  ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2; ctx.strokeRect(mx, my, mw, mh);
  const sx = mw / WORLD_WIDTH, sy = mh / WORLD_HEIGHT;
  for (const w of state.world.worlds) {
    ctx.fillStyle = w.surveyed ? "#fbbf24" : w.color;
    ctx.beginPath(); ctx.arc(mx + w.x * sx, my + w.y * sy, w.surveyed ? 4 : 3, 0, Math.PI * 2); ctx.fill();
  }
  for (const a of state.world.anomalies) {
    ctx.fillStyle = a.found ? "#64748b" : "#f0abfc";
    ctx.fillRect(mx + a.x * sx - 2, my + a.y * sy - 2, 4, 4);
  }
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(mx + state.ship.x * sx, my + state.ship.y * sy, 4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.strokeRect(mx + camera.x * sx, my + camera.y * sy, camera.viewW * sx, camera.viewH * sy);
  ctx.fillStyle = "#e2e8f0"; ctx.font = "bold 12px sans-serif"; ctx.textAlign = "left";
  ctx.fillText("VEIL NEBULA — MINIMAP", mx + 4, my - 6);
}
