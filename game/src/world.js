// world.js — builds the Veil Nebula from a seed and owns expedition state:
// ship, surveyed worlds, found anomalies, resources, log and feats.
import {
  WORLD_WIDTH, WORLD_HEIGHT, WORLD_DEFS, ANOMALY_DEFS, FUEL_MAX,
  STORM_LIMIT_SECONDS, makeSeededRandom,
} from "./config.js";

export function buildWorld(seed) {
  const rand = makeSeededRandom(seed);
  // Home station sits near the centre; the other 11 worlds ring outwards on
  // fixed angles with seeded jitter so every seed lays out differently.
  const worlds = WORLD_DEFS.map((def, i) => {
    if (i === 0) {
      return { ...def, x: WORLD_WIDTH / 2, y: WORLD_HEIGHT / 2, surveyed: false, surveyProgress: 0 };
    }
    const angle = ((i - 1) / 11) * Math.PI * 2 + (rand() - 0.5) * 0.35;
    const dist = 620 + ((i - 1) % 4) * 420 + rand() * 180;
    const x = Math.max(220, Math.min(WORLD_WIDTH - 220, WORLD_WIDTH / 2 + Math.cos(angle) * dist));
    const y = Math.max(220, Math.min(WORLD_HEIGHT - 220, WORLD_HEIGHT / 2 + Math.sin(angle) * dist * 0.72));
    return { ...def, x, y, surveyed: false, surveyProgress: 0 };
  });
  // Anomalies drift between worlds, never on top of one.
  const anomalies = ANOMALY_DEFS.map((def) => {
    let x, y, ok = false, tries = 0;
    while (!ok && tries < 40) {
      tries++;
      x = 300 + rand() * (WORLD_WIDTH - 600);
      y = 300 + rand() * (WORLD_HEIGHT - 600);
      ok = worlds.every((w) => Math.hypot(w.x - x, w.y - y) > 320);
    }
    return { ...def, x, y, found: false };
  });
  // Starfield: three parallax layers, seeded so screenshots reproduce.
  const stars = [];
  for (let layer = 0; layer < 3; layer++) {
    for (let i = 0; i < 160; i++) {
      stars.push({
        x: rand() * WORLD_WIDTH, y: rand() * WORLD_HEIGHT,
        r: 0.6 + rand() * (layer + 1) * 0.7, layer, tw: rand() * Math.PI * 2,
      });
    }
  }
  const nebulae = [];
  for (let i = 0; i < 9; i++) {
    nebulae.push({
      x: rand() * WORLD_WIDTH, y: rand() * WORLD_HEIGHT,
      r: 380 + rand() * 420,
      color: ["#7c3aed", "#0ea5e9", "#db2777", "#059669"][i % 4],
    });
  }
  return { worlds, anomalies, stars, nebulae };
}

export function createExpedition(seed) {
  const world = buildWorld(seed);
  return {
    seed,
    world,
    ship: { x: WORLD_WIDTH / 2 + 170, y: WORLD_HEIGHT / 2 + 120, vx: 0, vy: 0, angle: -0.6, thrusting: false },
    waypoint: null,
    fuel: FUEL_MAX,
    salvage: 0,
    crystal: 0,
    score: 0,
    worldsSurveyed: 0,
    anomaliesFound: 0,
    feats: [],
    log: [{ text: "Expedition launched from Kestrel Home. Chart the Veil Nebula before the storm hits.", kind: "info" }],
    stormLeft: STORM_LIMIT_SECONDS,
    elapsed: 0,
    status: "title", // title | playing | victory | gameover
    endReason: "",
    returnedHome: false,
    fuelEmptySeconds: 0,
    scanPulse: 0,
    particles: [],
    toast: "",
    toastUntil: 0,
  };
}

export function addLogEntry(state, text, kind) {
  state.log.unshift({ text, kind: kind || "info" });
  if (state.log.length > 40) state.log.length = 40;
}

export function awardFeat(state, featId, label) {
  if (state.feats.includes(featId)) return;
  state.feats.push(featId);
  addLogEntry(state, "FEAT UNLOCKED — " + label + " (" + state.feats.length + " of 9 crew feats)", "feat");
}

export function surveyWorld(state, world) {
  if (world.surveyed) return;
  world.surveyed = true;
  state.worldsSurveyed++;
  state.salvage += world.salvage;
  state.score += 100 + world.salvage * 2;
  addLogEntry(state, "SURVEYED " + world.name + " — " + world.flavor + " (+" + world.salvage + " salvage)", "discovery");
  if (world.fuel) addLogEntry(state, world.name + " refuels the ship. Tanks topped up.", "info");
}

export function findAnomaly(state, anomaly) {
  if (anomaly.found) return;
  anomaly.found = true;
  state.anomaliesFound++;
  state.crystal += 10;
  state.score += 150;
  addLogEntry(state, "ANOMALY FOUND — " + anomaly.name + ": " + anomaly.flavor + " (+10 crystal)", "discovery");
}

export function refuelShip(state, rate, dt) {
  if (state.fuel >= FUEL_MAX) return;
  state.fuel = Math.min(FUEL_MAX, state.fuel + rate * dt);
}

export function computeFinalScore(state) {
  const timeBonus = state.status === "victory" ? Math.max(0, Math.round(state.stormLeft)) * 2 : 0;
  return state.score + state.salvage * 10 + state.crystal * 25 + timeBonus;
}
