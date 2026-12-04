// shots.js — deterministic screenshot presets. ?shot=start|play|end&seed=1
// puts the game into a fixed, reproducible state so each screenshot can be
// retaken exactly. Play and end states are hand-built, never random.
import { addLogEntry, surveyWorld, findAnomaly } from "./world.js";
import { WORLD_DEFS, FEAT_DEFS } from "./config.js";

export function readShotParams() {
  const q = new URLSearchParams(window.location.search);
  return { shot: q.get("shot") || "", seed: parseInt(q.get("seed") || "1", 10) || 1 };
}

export function applyShotPreset(state, shot) {
  if (shot === "start") {
    state.status = "title";
    state.ship.x = 2600 + 170; state.ship.y = 1800 + 120;
    state.log = [
      { text: "Expedition launched from Kestrel Home. Chart the Veil Nebula before the storm hits.", kind: "info" },
      { text: "12 worlds to survey · 6 anomalies to find · storm arrives in 12:00.", kind: "info" },
    ];
    return;
  }
  if (shot === "play") {
    state.status = "playing";
    // Six worlds already surveyed, three anomalies found, mid-expedition.
    const order = [1, 2, 3, 4, 5, 6];
    for (const i of order) surveyWorld(state, state.world.worlds[i]);
    for (let i = 0; i < 3; i++) findAnomaly(state, state.world.anomalies[i]);
    state.feats = ["first-survey", "three-worlds", "six-worlds", "first-anomaly", "three-anomalies"];
    state.salvage = 118; state.crystal = 30;
    state.fuel = 64;
    state.elapsed = 274;
    state.stormLeft = 720 - 274;
    // Park the ship beside Cinder Reef, surveying it, waypoint on Stormgate.
    const reef = state.world.worlds[7];
    state.ship.x = reef.x + reef.radius + 70; state.ship.y = reef.y - 40;
    state.ship.vx = 12; state.ship.vy = -8; state.ship.angle = 2.4;
    reef.surveyProgress = 0.55;
    const gate = state.world.worlds[11];
    state.waypoint = { x: gate.x, y: gate.y };
    addLogEntry(state, "En route to Stormgate — waypoint set, survey of Cinder Reef underway.", "info");
    return;
  }
  if (shot === "end") {
    state.status = "victory";
    for (const w of state.world.worlds) if (!w.surveyed) surveyWorld(state, w);
    for (const a of state.world.anomalies) if (!a.found) findAnomaly(state, a);
    state.returnedHome = true;
    state.feats = FEAT_DEFS.map((f) => f.id);
    state.salvage = 264; state.crystal = 60;
    state.fuel = 41;
    state.elapsed = 512;
    state.stormLeft = 208;
    state.endReason = "All 12 worlds surveyed, all 6 anomalies found — home safe with 3:28 of storm to spare.";
    const home = state.world.worlds[0];
    state.ship.x = home.x + 120; state.ship.y = home.y + 60;
    state.waypoint = null;
    addLogEntry(state, "EXPEDITION COMPLETE — the Veil Nebula is charted. Kestrel Home welcomes you back.", "feat");
    return;
  }
}

export function shotTitle(shot) {
  if (shot === "start") return "KESTREL REACH — title";
  if (shot === "play") return "KESTREL REACH — mid-expedition";
  if (shot === "end") return "KESTREL REACH — expedition complete";
  return "KESTREL REACH";
}
