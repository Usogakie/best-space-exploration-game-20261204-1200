// SLINGSHOT THE VEIL — render.js
// Canvas drawing: the nebula, the worlds and their gravity rings, the
// glowing slingshot trajectory, the ship, the storm front, the HUD with
// fuel / salvage / crystal, the Discovery Log, the live minimap, and the
// title and end screens. All art is drawn on canvas — no image files.

import { SALVAGE_TO_WIN, STORM_LIMIT_SECONDS } from './config.js';
import { formatTimer, stormFrontX } from './storm.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

// Draw one world: a coloured disc with terrain accents for its kind,
// a name label, and its gravity ring.
function drawWorld(ctx, body, time, surveyed) {
  const x = body.x;
  const y = body.y;
  // Gravity ring: the visible pull radius.
  ctx.save();
  ctx.strokeStyle = body.color;
  ctx.globalAlpha = 0.45;
  ctx.setLineDash([10, 8]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, body.ring, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 0.14;
  ctx.fillStyle = body.color;
  ctx.beginPath();
  ctx.arc(x, y, body.ring, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // The world itself.
  const grad = ctx.createRadialGradient(x - body.radius * 0.35, y - body.radius * 0.35, body.radius * 0.1, x, y, body.radius);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.25, body.color);
  grad.addColorStop(1, '#0a0a18');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, body.radius, 0, Math.PI * 2);
  ctx.fill();

  // Terrain accents per kind.
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, body.radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 3;
  if (body.kind === 'gas giant') {
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.ellipse(x, y + i * body.radius * 0.32, body.radius, body.radius * 0.14, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (body.kind === 'ringed') {
    ctx.strokeStyle = 'rgba(255,209,102,0.85)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(x, y, body.radius * 1.7, body.radius * 0.42, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  } else if (body.kind === 'lava' || body.kind === 'volcanic') {
    ctx.strokeStyle = 'rgba(255,120,20,0.8)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(x - body.radius + i * 12, y - body.radius * 0.5);
      ctx.lineTo(x - body.radius * 0.4 + i * 14, y + body.radius * 0.6);
      ctx.stroke();
    }
  } else if (body.kind === 'ocean') {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.arc(x, y + i * body.radius * 0.4, body.radius * 0.55, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
  } else if (body.kind === 'crystal') {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 5; i++) {
      const ax = x - body.radius * 0.6 + i * body.radius * 0.3;
      ctx.beginPath();
      ctx.moveTo(ax, y + body.radius * 0.5);
      ctx.lineTo(ax + 6, y - body.radius * 0.5);
      ctx.lineTo(ax + 12, y + body.radius * 0.5);
      ctx.fill();
    }
  } else if (body.kind === 'storm') {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.arc(x, y, body.radius * 0.55, time * 0.4, time * 0.4 + Math.PI * 1.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, body.radius * 0.25, time * 0.4 + 2, time * 0.4 + Math.PI * 1.4);
    ctx.stroke();
  } else if (body.kind === 'tidal') {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(x, y - body.radius, body.radius, body.radius * 2);
  } else if (body.kind === 'dead star') {
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath();
    ctx.arc(x, y, body.radius * 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (body.kind === 'derelict') {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(x - body.radius * 0.8, y - 6, body.radius * 1.6, 12);
    ctx.fillRect(x - 8, y - body.radius * 0.6, 16, body.radius * 1.2);
  }
  ctx.restore();

  // Name label, brighter once surveyed.
  ctx.font = surveyed ? 'bold 13px sans-serif' : '12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = surveyed ? '#ffffff' : 'rgba(220,230,255,0.75)';
  ctx.fillText(body.name.toUpperCase(), x, y - body.radius - 10);
  if (surveyed) {
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#9ff5c0';
    ctx.fillText(`GRAV ${body.gravity.toFixed(2)}  •  SALVAGE ${body.salvage}`, x, y + body.radius + 16);
  }
  if (body.station) {
    ctx.font = 'bold 11px sans-serif';
    ctx.fillStyle = '#ffd166';
    ctx.fillText('⛽ REFUEL', x, y + body.radius + (surveyed ? 32 : 16));
  }
  if (body.fragment && !surveyed) {
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#f0abfc';
    ctx.fillText('◆ MERIDIAN SIGNAL', x, y - body.radius - 26);
  }
}

function drawShip(ctx, ship, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  // Engine flame when thrusting.
  if (ship.thrusting) {
    const flick = 22 + Math.sin(time * 40) * 8;
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath();
    ctx.moveTo(-16, 8);
    ctx.lineTo(-16 - flick, 0);
    ctx.lineTo(-16, -8);
    ctx.closePath();
    ctx.fill();
  }
  // Kestrel silhouette: a swept dart.
  ctx.fillStyle = '#e8f1ff';
  ctx.beginPath();
  ctx.moveTo(26, 0);
  ctx.lineTo(-16, -14);
  ctx.lineTo(-8, 0);
  ctx.lineTo(-16, 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(6, 0, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMinimap(ctx, state, view) {
  const mw = 210;
  const mh = 138;
  const mx = view.w - mw - 14;
  const my = view.h - mh - 14;
  const sx = mw / 6400;
  const sy = mh / 4200;
  ctx.save();
  ctx.fillStyle = 'rgba(6,10,24,0.78)';
  roundRect(ctx, mx, my, mw, mh, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(148,163,184,0.5)';
  ctx.lineWidth = 1;
  ctx.stroke();
  // Storm front line.
  const fx = mx + stormFrontX(state.storm) * sx;
  ctx.strokeStyle = '#f43f5e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(fx, my);
  ctx.lineTo(fx, my + mh);
  ctx.stroke();
  for (const body of state.nebula.bodies) {
    ctx.fillStyle = state.survey.surveyed.has(body.name) ? '#4ade80' : body.color;
    ctx.beginPath();
    ctx.arc(mx + body.x * sx, my + body.y * sy, body.station ? 4 : 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const an of state.nebula.anomalies) {
    ctx.fillStyle = state.survey.anomaliesScanned.has(an.name) ? '#4ade80' : '#f0abfc';
    ctx.fillRect(mx + an.x * sx - 2, my + an.y * sy - 2, 4, 4);
  }
  // Ship.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mx + state.ship.x * sx, my + state.ship.y * sy, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mx + state.ship.x * sx, my + state.ship.y * sy, 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = '10px sans-serif';
  ctx.fillStyle = 'rgba(226,232,240,0.85)';
  ctx.textAlign = 'left';
  ctx.fillText('VEIL MAP', mx + 6, my + 12);
  ctx.restore();
}

function drawHud(ctx, state, view) {
  const s = state.survey;
  ctx.save();
  ctx.textAlign = 'left';
  // Top-left status panel.
  ctx.fillStyle = 'rgba(6,10,24,0.78)';
  roundRect(ctx, 12, 12, 372, 132, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(148,163,184,0.4)';
  ctx.stroke();
  ctx.fillStyle = '#7dd3fc';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('SLINGSHOT THE VEIL', 24, 34);
  ctx.font = '11px sans-serif';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText('Pilot Ilya Voss  •  Ship Kestrel', 24, 52);
  // Fuel bar.
  ctx.fillStyle = '#334155';
  roundRect(ctx, 24, 62, 150, 10, 5);
  ctx.fill();
  ctx.fillStyle = state.ship.fuel > 30 ? '#4ade80' : '#f43f5e';
  roundRect(ctx, 24, 62, 150 * Math.max(0, state.ship.fuel / 100), 10, 5);
  ctx.fill();
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText(`FUEL ${Math.round(state.ship.fuel)}`, 182, 71);
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = '#fef08a';
  ctx.fillText(`SALVAGE ${s.salvage} / ${SALVAGE_TO_WIN}`, 24, 92);
  ctx.fillStyle = '#f0abfc';
  ctx.fillText(`◆ CRYSTAL ${s.crystal}`, 162, 92);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText(`ANOMALIES ${s.anomaliesScanned.size} / 8   LOG ${s.fragments.length} / 6`, 24, 110);
  ctx.fillStyle = '#a5f3fc';
  ctx.fillText(`SLINGSHOTS ${state.chain.total}  •  PERFECT ${state.chain.grades.filter((g) => g === 'PERFECT').length}  •  FEATS ${state.feats.unlocked.size} / 15`, 24, 130);

  // Storm timer, top centre.
  const left = state.storm ? (STORM_LIMIT_SECONDS - state.storm.elapsed) : STORM_LIMIT_SECONDS;
  const urgent = left < 120;
  ctx.fillStyle = 'rgba(6,10,24,0.78)';
  roundRect(ctx, view.w / 2 - 110, 12, 220, 52, 10);
  ctx.fill();
  ctx.strokeStyle = urgent ? '#f43f5e' : 'rgba(148,163,184,0.4)';
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = urgent ? '#fb7185' : '#fda4af';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('VEIL STORM ARRIVES IN', view.w / 2, 30);
  ctx.fillStyle = urgent ? '#ffffff' : '#f8fafc';
  ctx.font = 'bold 30px monospace';
  ctx.fillText(formatTimer(left), view.w / 2, 56);

  // Discovery Log panel, left side under the status panel.
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(6,10,24,0.72)';
  roundRect(ctx, 12, 156, 268, 184, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(148,163,184,0.35)';
  ctx.stroke();
  ctx.fillStyle = '#7dd3fc';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('DISCOVERY LOG', 24, 178);
  ctx.font = '13px sans-serif';
  let ly = 196;
  const entries = s.log.slice(0, 7);
  if (entries.length === 0) {
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('No discoveries yet. Fly to a world', 24, ly);
    ctx.fillText('and press E to scan it.', 24, ly + 17);
  }
  for (const entry of entries) {
    ctx.fillStyle = '#e2e8f0';
    const lines = wrapText(ctx, entry, 244);
    for (const line of lines.slice(0, 2)) {
      ctx.fillText(line, 24, ly);
      ly += 17;
    }
    ly += 5;
    if (ly > 324) break;
  }

  // Scan results panel, when a ping just fired.
  if (state.scanResults && state.scanResults.length > 0 && state.scanAge < 6) {
    const panelW = 300;
    const panelH = 24 + state.scanResults.slice(0, 5).length * 36;
    const px = view.w - panelW - 14;
    const py = 12;
    ctx.fillStyle = 'rgba(6,10,24,0.82)';
    roundRect(ctx, px, py, panelW, panelH, 10);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.stroke();
    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('SCAN PING — REVEALED', px + 12, py + 18);
    ctx.font = '13px sans-serif';
    let ry = py + 38;
    for (const item of state.scanResults.slice(0, 5)) {
      ctx.fillStyle = '#e2e8f0';
      if (item.kind === 'world') {
        ctx.fillText(`${item.name} — GRAV ${item.gravity.toFixed(2)}`, px + 12, ry);
        ctx.fillStyle = '#94a3b8';
        ctx.fillText(`salvage ${item.salvage}${item.fragment ? '  ◆ Meridian signal' : ''}${item.station ? '  ⛽ refuel' : ''}`, px + 12, ry + 15);
      } else {
        ctx.fillText(`${item.name} — anomaly`, px + 12, ry);
        ctx.fillStyle = '#94a3b8';
        ctx.fillText(`crystal ${item.crystal} when scanned`, px + 12, ry + 15);
      }
      ry += 36;
    }
  }

  // Controls hint, bottom-left.
  ctx.fillStyle = 'rgba(6,10,24,0.6)';
  roundRect(ctx, 12, view.h - 34, 430, 22, 8);
  ctx.fill();
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '11px sans-serif';
  ctx.fillText('WASD / arrows thrust   •   SPACE brake   •   E scan ping   •   CLICK set autopilot waypoint', 22, view.h - 19);
  ctx.restore();
}

function drawFlash(ctx, state, view) {
  if (!state.flash || state.flash.t <= 0) return;
  const alpha = Math.min(1, state.flash.t / 0.6);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillStyle = state.flash.color;
  ctx.shadowColor = state.flash.color;
  ctx.shadowBlur = 24;
  ctx.fillText(state.flash.text, view.w / 2, view.h * 0.30);
  ctx.shadowBlur = 0;
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(state.flash.sub, view.w / 2, view.h * 0.30 + 30);
  ctx.restore();
}

function drawTitle(ctx, view) {
  ctx.save();
  ctx.fillStyle = 'rgba(3,6,18,0.72)';
  ctx.fillRect(0, 0, view.w, view.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7dd3fc';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('PILOT ILYA VOSS  •  SURVEY SHIP KESTREL  •  THE VEIL NEBULA', view.w / 2, view.h * 0.22);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 58px sans-serif';
  ctx.fillText('SLINGSHOT THE VEIL', view.w / 2, view.h * 0.22 + 66);
  ctx.fillStyle = '#fda4af';
  ctx.font = '20px sans-serif';
  ctx.fillText('The Veil Storm swallows the nebula in 12 minutes. Fuel is too scarce to thrust', view.w / 2, view.h * 0.22 + 104);
  ctx.fillText('the whole way — chain gravity slingshots around the worlds themselves.', view.w / 2, view.h * 0.22 + 130);
  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText('18 WORLDS  •  8 ANOMALIES  •  15 CREW FEATS  •  250 SALVAGE  •  6 MERIDIAN LOG FRAGMENTS', view.w / 2, view.h * 0.22 + 172);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '15px sans-serif';
  ctx.fillText('WASD / arrows thrust  •  SPACE brake  •  E scan ping reveals gravity + contents  •  CLICK sets autopilot', view.w / 2, view.h * 0.22 + 214);
  ctx.fillText('Slingshot around a world for a free speed boost. A PERFECT entry earns bonus crystal.', view.w / 2, view.h * 0.22 + 238);
  ctx.fillStyle = '#4ade80';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('▶  PRESS ENTER OR CLICK TO LAUNCH', view.w / 2, view.h * 0.22 + 286);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '15px sans-serif';
  ctx.fillText('Recover 250 salvage, scan all 8 anomalies, find the 6 Meridian log fragments —', view.w / 2, view.h * 0.22 + 322);
  ctx.fillText('then fly home to Kestrel Home before the storm arrives.', view.w / 2, view.h * 0.22 + 342);
  ctx.restore();
}

function drawEnd(ctx, state, view) {
  const stats = state.endStats;
  ctx.save();
  ctx.fillStyle = 'rgba(3,6,18,0.78)';
  ctx.fillRect(0, 0, view.w, view.h);
  ctx.textAlign = 'center';
  const won = state.mode === 'won';
  ctx.fillStyle = won ? '#4ade80' : '#fb7185';
  ctx.font = 'bold 46px sans-serif';
  ctx.fillText(won ? 'MISSION COMPLETE' : 'LOST TO THE STORM', view.w / 2, view.h * 0.20);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '18px sans-serif';
  ctx.fillText(stats.reason, view.w / 2, view.h * 0.20 + 34);
  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`FINAL SCORE  ${stats.score.toLocaleString('en-US')}`, view.w / 2, view.h * 0.20 + 86);
  const rows = [
    `Salvage recovered: ${stats.salvage} / 250`,
    `Crystal: ${stats.crystal}  •  Anomalies scanned: ${stats.anomalies} / 8  •  Meridian log: ${stats.fragments} / 6`,
    `Worlds surveyed: ${stats.worlds} / 18  •  Slingshots: ${stats.slingshots} (PERFECT ${stats.perfect})`,
    `Best perfect chain: ${stats.bestChain}  •  Time used: ${stats.timeUsed}`,
    `Crew feats unlocked: ${stats.feats} / 15`,
  ];
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '16px sans-serif';
  let y = view.h * 0.20 + 128;
  for (const row of rows) {
    ctx.fillText(row, view.w / 2, y);
    y += 28;
  }
  if (stats.featNames.length > 0) {
    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('FEATS UNLOCKED', view.w / 2, y + 8);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '14px sans-serif';
    ctx.fillText(stats.featNames.join('  •  '), view.w / 2, y + 32);
  }
  ctx.fillStyle = '#94a3b8';
  ctx.font = '14px sans-serif';
  ctx.fillText('Press R to fly again.', view.w / 2, view.h - 48);
  ctx.restore();
}

// The main draw: world space through the camera, then screen-space HUD.
export function renderGame(ctx, state, view, time) {
  const w = view.w;
  const h = view.h;
  const camX = Math.max(0, Math.min(6400 - w, state.ship.x - w / 2));
  const camY = Math.max(0, Math.min(4200 - h, state.ship.y - h / 2));
  state.camera = { x: camX, y: camY };

  // Deep space background.
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#050914');
  bg.addColorStop(1, '#0b1030');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.translate(-camX, -camY);

  // Nebula clouds.
  for (const cloud of state.nebula.clouds) {
    const grad = ctx.createRadialGradient(cloud.x, cloud.y, 0, cloud.x, cloud.y, cloud.r);
    grad.addColorStop(0, cloud.color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = cloud.alpha;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cloud.x, cloud.y, cloud.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Stars.
  for (const star of state.nebula.stars) {
    if (star.x < camX - 20 || star.x > camX + w + 20 || star.y < camY - 20 || star.y > camY + h + 20) continue;
    const tw = 0.55 + 0.45 * Math.sin(time * 1.5 + star.twinkle);
    ctx.globalAlpha = tw;
    ctx.fillStyle = star.warm ? '#ffd9a0' : '#dbeafe';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // The Veil Storm front: a towering wall of red-violet cloud sweeping in
  // from the west, with lightning flicker.
  const frontX = stormFrontX(state.storm);
  if (frontX > camX - 500 && frontX < camX + w + 200) {
    const stormGrad = ctx.createLinearGradient(frontX - 420, 0, frontX + 60, 0);
    stormGrad.addColorStop(0, 'rgba(190,18,60,0)');
    stormGrad.addColorStop(0.75, 'rgba(190,18,60,0.55)');
    stormGrad.addColorStop(1, 'rgba(244,63,94,0.9)');
    ctx.fillStyle = stormGrad;
    ctx.fillRect(frontX - 420, camY - 40, 480, h + 80);
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(frontX, camY - 40);
    ctx.lineTo(frontX, camY + h + 40);
    ctx.stroke();
    // Lightning flicker.
    ctx.strokeStyle = `rgba(255,255,255,${0.25 + 0.35 * Math.abs(Math.sin(time * 7))})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const ly = camY + ((i * 197 + 80) % h);
      ctx.beginPath();
      ctx.moveTo(frontX - 30, ly);
      ctx.lineTo(frontX - 90, ly + 18);
      ctx.lineTo(frontX - 40, ly + 36);
      ctx.stroke();
    }
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fecdd3';
    ctx.fillText('⚠ VEIL STORM', frontX + 14, camY + 110);
  }

  // Predicted slingshot arc around the nearest ring world.
  if (state.arcPoints && state.arcPoints.length > 1 && state.mode === 'play') {
    ctx.strokeStyle = 'rgba(125,211,252,0.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(state.arcPoints[0].x, state.arcPoints[0].y);
    for (const p of state.arcPoints) ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // The glowing trajectory trail: the arc the ship actually flew.
  if (state.trail.points.length > 1) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 10;
    for (let i = 1; i < state.trail.points.length; i++) {
      const a = i / state.trail.points.length;
      ctx.strokeStyle = `rgba(56,189,248,${0.15 + a * 0.75})`;
      ctx.lineWidth = 2 + a * 6;
      ctx.beginPath();
      ctx.moveTo(state.trail.points[i - 1].x, state.trail.points[i - 1].y);
      ctx.lineTo(state.trail.points[i].x, state.trail.points[i].y);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Anomalies: pulsing diamonds.
  for (const an of state.nebula.anomalies) {
    const scanned = state.survey.anomaliesScanned.has(an.name);
    const pulse = 1 + 0.25 * Math.sin(time * 3 + an.x);
    ctx.save();
    ctx.translate(an.x, an.y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = scanned ? 'rgba(74,222,128,0.5)' : 'rgba(240,171,252,0.9)';
    ctx.shadowColor = '#f0abfc';
    ctx.shadowBlur = 16;
    ctx.fillRect(-9 * pulse, -9 * pulse, 18 * pulse, 18 * pulse);
    ctx.restore();
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = scanned ? '#86efac' : '#f5d0fe';
    ctx.fillText(an.name.toUpperCase(), an.x, an.y + 30);
  }

  // Worlds and their gravity rings.
  for (const body of state.nebula.bodies) {
    drawWorld(ctx, body, time, state.survey.surveyed.has(body.name));
  }

  // Autopilot waypoint marker.
  if (state.waypoint) {
    ctx.save();
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(state.waypoint.x, state.waypoint.y, 14 + 4 * Math.sin(time * 5), 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(state.waypoint.x - 20, state.waypoint.y);
    ctx.lineTo(state.waypoint.x + 20, state.waypoint.y);
    ctx.moveTo(state.waypoint.x, state.waypoint.y - 20);
    ctx.lineTo(state.waypoint.x, state.waypoint.y + 20);
    ctx.stroke();
    ctx.restore();
  }

  // Scan ping ripple.
  if (state.scanRipple) {
    const age = time - state.scanRipple.t;
    if (age < 1.2) {
      const r = 60 + age * 520;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 0.8 - age * 0.6);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(state.scanRipple.x, state.scanRipple.y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawShip(ctx, state.ship, time);
  ctx.restore();

  // Screen-space layers.
  if (state.mode === 'play') {
    drawHud(ctx, state, view);
    drawMinimap(ctx, state, view);
    drawFlash(ctx, state, view);
    if (state.nearStorm) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fb7185';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText('⚠ THE STORM IS ON YOU — BURN AWAY FROM IT ⚠', w / 2, 84);
      ctx.restore();
    }
  } else if (state.mode === 'title') {
    drawHud(ctx, state, view);
    drawTitle(ctx, view);
  } else {
    drawHud(ctx, state, view);
    drawEnd(ctx, state, view);
  }
}
