// main.js — game loop and expedition rules: thrust physics, surveying,
// anomalies, fuel, the storm timer, objectives, feats, victory / game over,
// and the HUD + log panels.
import {
  WORLD_WIDTH, WORLD_HEIGHT, THRUST_FORCE, THRUST_FUEL_PER_SECOND, DRAG,
  MAX_SPEED, SURVEY_RADIUS, SURVEY_SECONDS, ANOMALY_RADIUS, DOCK_RADIUS,
  SCAN_COST_FUEL, FUEL_MAX, FEAT_DEFS, OBJECTIVE_DEFS,
} from "./config.js";
import { createExpedition, addLogEntry, surveyWorld, findAnomaly, refuelShip, computeFinalScore } from "./world.js";
import { createInput, thrustDirection, wantsBrake } from "./input.js";
import { createSoundEngine } from "./audio.js";
import { createCamera, followShip, renderScene } from "./render.js";
import { readShotParams, applyShotPreset } from "./shots.js";

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
const hudFuel = document.getElementById("hud-fuel");
const hudSalvage = document.getElementById("hud-salvage");
const hudCrystal = document.getElementById("hud-crystal");
const hudScore = document.getElementById("hud-score");
const hudStorm = document.getElementById("hud-storm");
const hudWorlds = document.getElementById("hud-worlds");
const hudAnomalies = document.getElementById("hud-anomalies");
const objectivesEl = document.getElementById("objectives-list");
const logEl = document.getElementById("discovery-log");
const toastEl = document.getElementById("toast");
const titleEl = document.getElementById("title-screen");
const endEl = document.getElementById("end-screen");
const endTitleEl = document.getElementById("end-title");
const endStatsEl = document.getElementById("end-stats");
const muteBtn = document.getElementById("mute-btn");
const startBtn = document.getElementById("start-btn");

const { shot, seed } = readShotParams();
let state = createExpedition(seed);
const input = createInput(canvas);
const sound = createSoundEngine();
const camera = createCamera(canvas.width, canvas.height);
let lastTime = performance.now();
let thrustSoundAt = 0;

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  camera.viewW = canvas.width; camera.viewH = canvas.height;
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

function showToast(text) {
  state.toast = text; state.toastUntil = performance.now() + 2600;
}

function startExpedition() {
  state.status = "playing";
  titleEl.classList.add("hidden");
  endEl.classList.add("hidden");
  sound.ensure();
  addLogEntry(state, "Engines warm. The Veil Nebula is yours to chart.", "info");
}

function restartExpedition() {
  state = createExpedition(seed);
  if (shot) applyShotPreset(state, shot);
  titleEl.classList.toggle("hidden", state.status !== "title");
  endEl.classList.add("hidden");
  input.waypoint = null;
  if (state.status === "playing") titleEl.classList.add("hidden");
}

startBtn.addEventListener("click", () => { sound.ensure(); startExpedition(); });
muteBtn.addEventListener("click", () => {
  const muted = sound.toggleMute();
  muteBtn.textContent = muted ? "🔇 SOUND OFF" : "🔊 SOUND ON";
});
document.getElementById("restart-btn").addEventListener("click", restartExpedition);
document.getElementById("end-restart-btn").addEventListener("click", restartExpedition);

function endExpedition(victory, reason) {
  if (state.status !== "playing") return;
  state.status = victory ? "victory" : "gameover";
  state.endReason = reason;
  const finalScore = computeFinalScore(state);
  endTitleEl.textContent = victory ? "🏆 EXPEDITION COMPLETE" : "☠ EXPEDITION LOST";
  endTitleEl.style.color = victory ? "#fbbf24" : "#f87171";
  endStatsEl.innerHTML =
    "<p>Worlds surveyed: <b>" + state.worldsSurveyed + " / 12</b></p>" +
    "<p>Anomalies found: <b>" + state.anomaliesFound + " / 6</b></p>" +
    "<p>Salvage: <b>" + state.salvage + "</b> · Crystal: <b>" + state.crystal + "</b></p>" +
    "<p>Crew feats: <b>" + state.feats.length + " / 9</b> — " + state.feats.join(", ") + "</p>" +
    "<p>Time: <b>" + formatTime(state.elapsed) + "</b> · Storm left: <b>" + formatTime(Math.max(0, state.stormLeft)) + "</b></p>" +
    "<p class='final-score'>FINAL SCORE: " + finalScore + "</p>" +
    "<p>" + reason + "</p>";
  endEl.classList.remove("hidden");
  if (victory) { sound.playVictory(); } else { sound.playWarning(); }
  addLogEntry(state, (victory ? "EXPEDITION COMPLETE — " : "EXPEDITION LOST — ") + reason, victory ? "feat" : "info");
}

function formatTime(s) {
  const m = Math.floor(s / 60), sec = Math.floor(s % 60);
  return m + ":" + String(sec).padStart(2, "0");
}

function checkFeats() {
  for (const f of FEAT_DEFS) {
    if (!state.feats.includes(f.id) && f.test(state)) {
      state.feats.push(f.id);
      addLogEntry(state, "FEAT UNLOCKED — " + f.label + " (" + state.feats.length + " of 9 crew feats)", "feat");
      sound.playDiscovery();
    }
  }
}

function nearestWorld(dist) {
  let best = null, bestD = Infinity;
  for (const w of state.world.worlds) {
    const d = Math.hypot(w.x - state.ship.x, w.y - state.ship.y);
    if (d < bestD) { bestD = d; best = w; }
  }
  return { world: best, dist: bestD };
}

function updatePlaying(dt) {
  const ship = state.ship;
  state.elapsed += dt;
  state.stormLeft -= dt;
  if (state.stormLeft <= 0) {
    endExpedition(false, "The storm closed in over the Veil Nebula before the chart was finished.");
    return;
  }
  // Clicked waypoint -> world coordinates.
  if (input.clicked) {
    state.waypoint = { x: input.clicked.sx + camera.x, y: input.clicked.sy + camera.y };
    input.clicked = null;
    showToast("Waypoint set — autopilot engaged. Click empty space to retarget.");
    sound.playScan();
  }
  // Thrust: keys first, waypoint autopilot second.
  const dir = thrustDirection(input);
  let ax = 0, ay = 0;
  if (dir.dx !== 0 || dir.dy !== 0) {
    const len = Math.hypot(dir.dx, dir.dy);
    ax = (dir.dx / len) * THRUST_FORCE; ay = (dir.dy / len) * THRUST_FORCE;
    state.waypoint = null;
  } else if (state.waypoint) {
    const dx = state.waypoint.x - ship.x, dy = state.waypoint.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d < 30) { state.waypoint = null; }
    else {
      // Ease off and brake as the waypoint nears, so the ship arrives slow
      // enough to survey instead of screaming past the world.
      const f = Math.min(1, d / 220);
      ax = (dx / d) * THRUST_FORCE * 0.8 * f; ay = (dy / d) * THRUST_FORCE * 0.8 * f;
      if (d < 260) { ship.vx *= Math.pow(0.08, dt); ship.vy *= Math.pow(0.08, dt); }
    }
  }
  const thrusting = (ax !== 0 || ay !== 0) && state.fuel > 0;
  ship.thrusting = thrusting;
  if (thrusting) {
    ship.vx += ax * dt; ship.vy += ay * dt;
    state.fuel = Math.max(0, state.fuel - THRUST_FUEL_PER_SECOND * dt);
    ship.angle = Math.atan2(ay, ax);
    if (performance.now() - thrustSoundAt > 180) { thrustSoundAt = performance.now(); sound.playThrustBlip(); }
    state.particles.push({ x: ship.x - Math.cos(ship.angle) * 14, y: ship.y - Math.sin(ship.angle) * 14, r: 2 + Math.random() * 2, life: 0.6, color: "#fb923c" });
    if (state.particles.length > 120) state.particles.shift();
  }
  if (wantsBrake(input)) { ship.vx *= Math.pow(0.02, dt); ship.vy *= Math.pow(0.02, dt); }
  // Drag + speed cap + world bounds.
  ship.vx *= Math.pow(1 - DRAG, dt * 2); ship.vy *= Math.pow(1 - DRAG, dt * 2);
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > MAX_SPEED) { ship.vx *= MAX_SPEED / speed; ship.vy *= MAX_SPEED / speed; }
  ship.x = Math.max(40, Math.min(WORLD_WIDTH - 40, ship.x + ship.vx * dt));
  ship.y = Math.max(40, Math.min(WORLD_HEIGHT - 40, ship.y + ship.vy * dt));
  if (ship.x <= 40 || ship.x >= WORLD_WIDTH - 40) ship.vx *= -0.4;
  if (ship.y <= 40 || ship.y >= WORLD_HEIGHT - 40) ship.vy *= -0.4;
  for (const p of state.particles) { p.life -= dt; }
  state.particles = state.particles.filter((p) => p.life > 0);
  if (state.scanPulse > 0) state.scanPulse = Math.max(0, state.scanPulse - dt * 0.9);
  // Scan ping: reveals the nearest unsurveyed world / anomaly.
  if (input.scanRequested) {
    input.scanRequested = false;
    if (state.fuel >= SCAN_COST_FUEL) {
      state.fuel -= SCAN_COST_FUEL;
      state.scanPulse = 1;
      sound.playScan();
      const unsurveyed = state.world.worlds.filter((w) => !w.surveyed);
      if (unsurveyed.length) {
        let best = unsurveyed[0], bd = Infinity;
        for (const w of unsurveyed) { const d = Math.hypot(w.x - ship.x, w.y - ship.y); if (d < bd) { bd = d; best = w; } }
        showToast("SCAN: nearest unsurveyed world is " + best.name + " (" + Math.round(bd) + " units away).");
      } else showToast("SCAN: all worlds surveyed. Return to Kestrel Home.");
    }
  }
  // Survey: slow down near a world and the survey completes.
  const { world, dist } = nearestWorld();
  const inRange = world && dist < SURVEY_RADIUS + world.radius;
  if (inRange && !world.surveyed) {
    if (speed < 90) {
      world.surveyProgress = Math.min(1, world.surveyProgress + dt / SURVEY_SECONDS);
      if (world.surveyProgress >= 1) {
        surveyWorld(state, world);
        sound.playDiscovery();
        showToast("Surveyed " + world.name + "! +" + world.salvage + " salvage.");
        if (world.fuel) refuelShip(state, FUEL_MAX, 1);
      }
    } else {
      world.surveyProgress = Math.max(0, world.surveyProgress - dt * 0.5);
      showToast("Slow down near " + world.name + " to survey it (SPACE brakes).");
    }
  } else if (world) {
    world.surveyProgress = Math.max(0, world.surveyProgress - dt * 0.3);
  }
  // Anomalies: fly close and they are found.
  for (const a of state.world.anomalies) {
    if (!a.found && Math.hypot(a.x - ship.x, a.y - ship.y) < ANOMALY_RADIUS) {
      findAnomaly(state, a);
      sound.playAnomaly();
      showToast("Anomaly found: " + a.name + "! +10 crystal.");
    }
  }
  // Refuel at home station and fuel worlds.
  for (const w of state.world.worlds) {
    if (w.fuel && Math.hypot(w.x - ship.x, w.y - ship.y) < DOCK_RADIUS + w.radius) {
      if (state.fuel < FUEL_MAX) {
        refuelShip(state, 30, dt);
        if (Math.random() < dt * 0.5) showToast("Refuelling at " + w.name + "…");
      }
      if (w.name === "Kestrel Home" && state.worldsSurveyed >= 12 && state.anomaliesFound >= 6) {
        state.returnedHome = true;
        checkFeats();
        endExpedition(true, "All 12 worlds surveyed, all 6 anomalies found — home safe with " + formatTime(state.stormLeft) + " of storm to spare.");
        return;
      }
    }
  }
  // Out of fuel far from help: drift, then lost.
  const nearRefuel = state.world.worlds.some((w) => w.fuel && Math.hypot(w.x - ship.x, w.y - ship.y) < DOCK_RADIUS + w.radius + 200);
  if (state.fuel <= 0 && !nearRefuel) {
    state.fuelEmptySeconds += dt;
    if (state.fuelEmptySeconds > 4 && Math.floor(state.fuelEmptySeconds) % 3 === 0) sound.playWarning();
    showToast("⚠ FUEL EMPTY — drifting! Reach a refuel world before the ship goes dark.");
    if (state.fuelEmptySeconds > 15) {
      endExpedition(false, "Fuel ran dry far from any station. The Kestrel drifts silent in the dark.");
      return;
    }
  } else state.fuelEmptySeconds = 0;
  // Storm warnings.
  if (state.stormLeft < 120 && Math.floor(state.stormLeft) % 30 === 0 && Math.floor(state.stormLeft) !== Math.floor(state.stormLeft + dt)) sound.playWarning();
  checkFeats();
  followShip(camera, ship);
}

function renderHud() {
  hudFuel.textContent = "⛽ FUEL " + Math.round(state.fuel) + "%";
  hudFuel.classList.toggle("low", state.fuel < 25);
  hudSalvage.textContent = "⬢ SALVAGE " + state.salvage;
  hudCrystal.textContent = "◆ CRYSTAL " + state.crystal;
  hudScore.textContent = "SCORE " + state.score;
  hudStorm.textContent = "⛈ STORM " + formatTime(Math.max(0, state.stormLeft));
  hudStorm.classList.toggle("low", state.stormLeft < 120);
  hudWorlds.textContent = "WORLDS " + state.worldsSurveyed + "/12";
  hudAnomalies.textContent = "ANOMALIES " + state.anomaliesFound + "/6";
  objectivesEl.innerHTML = OBJECTIVE_DEFS.map((o) => {
    const done = o.done(state);
    return "<li class='" + (done ? "done" : "") + "'>" + (done ? "✓ " : "○ ") + o.label + "</li>";
  }).join("") + "<li>★ Feats " + state.feats.length + " / 9</li>";
  logEl.innerHTML = state.log.slice(0, 8).map((e) => "<li class='log-" + e.kind + "'>" + escapeHtml(e.text) + "</li>").join("");
  toastEl.textContent = performance.now() < state.toastUntil ? state.toast : "";
  toastEl.classList.toggle("hidden", !toastEl.textContent);
}

function escapeHtml(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (input.restartRequested) { input.restartRequested = false; restartExpedition(); }
  if (input.muteRequested) { input.muteRequested = false; muteBtn.click(); }
  if (input.startRequested) { input.startRequested = false; if (state.status === "title") startExpedition(); }
  if (state.status === "playing") updatePlaying(dt);
  else if (state.status === "title") followShip(camera, state.ship);
  renderScene(ctx, state, camera, now / 1000);
  renderHud();
  requestAnimationFrame(frame);
}

if (shot) {
  applyShotPreset(state, shot);
  titleEl.classList.toggle("hidden", state.status !== "title");
  if (state.status === "victory" || state.status === "gameover") {
    const wasVictory = state.status === "victory";
    const reason = state.endReason;
    state.status = "playing"; // let endExpedition run its full display path
    endExpedition(wasVictory, reason);
  }
} else {
  titleEl.classList.remove("hidden");
}
window.__kestrelState = state;
requestAnimationFrame(frame);
