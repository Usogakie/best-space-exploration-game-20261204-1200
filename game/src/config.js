// config.js — fixed data for STARFALL / KESTREL REACH: worlds, anomalies,
// feats, tuning constants. No logic here, only the numbers and names that
// define the Veil Nebula expedition.
export const WORLD_WIDTH = 5200;
export const WORLD_HEIGHT = 3600;
export const STORM_LIMIT_SECONDS = 720;
export const FUEL_MAX = 100;
export const THRUST_FORCE = 260;
export const THRUST_FUEL_PER_SECOND = 5.5;
export const DRAG = 0.35;
export const MAX_SPEED = 320;
export const SURVEY_RADIUS = 110;
export const SURVEY_SECONDS = 2.5;
export const ANOMALY_RADIUS = 90;
export const DOCK_RADIUS = 130;
export const SCAN_COST_FUEL = 2;

// Twelve named worlds. kind drives the palette, the survey yield and the
// flavor line logged on first visit. fuel: this world refuels the ship.
export const WORLD_DEFS = [
  { name: "Kestrel Home", kind: "station", color: "#7dd3fc", radius: 46, fuel: true, salvage: 0, flavor: "Home station Kestrel Home — fuel tanks full, crew waving from the ring." },
  { name: "Emberfall", kind: "lava", color: "#f97316", radius: 52, fuel: false, salvage: 28, flavor: "Emberfall boils under a black crust — lava rivers glow through the cracks." },
  { name: "Glacier Tarn", kind: "ice", color: "#bae6fd", radius: 48, fuel: true, salvage: 22, flavor: "Glacier Tarn: frozen methane seas, and a fuel depot buried in the ice." },
  { name: "Verdant Mire", kind: "jungle", color: "#4ade80", radius: 54, fuel: false, salvage: 24, flavor: "Verdant Mire breathes — spores drift for kilometres above the canopy." },
  { name: "Rust Hollow", kind: "desert", color: "#fbbf24", radius: 44, fuel: false, salvage: 18, flavor: "Rust Hollow: dune seas of iron oxide, and a crashed probe half-buried." },
  { name: "The Derelict", kind: "derelict", color: "#a78bfa", radius: 40, fuel: false, salvage: 42, flavor: "The Derelict — a dead freighter, lights dark, cargo holds still sealed." },
  { name: "Pale Choir", kind: "ice", color: "#e0e7ff", radius: 42, fuel: false, salvage: 20, flavor: "Pale Choir sings: ice spires hum in the solar wind." },
  { name: "Cinder Reef", kind: "lava", color: "#ef4444", radius: 50, fuel: false, salvage: 26, flavor: "Cinder Reef: a shattered world, its core laid open like a wound." },
  { name: "Mosslight", kind: "jungle", color: "#86efac", radius: 46, fuel: false, salvage: 21, flavor: "Mosslight glows at night — the whole forest is bioluminescent." },
  { name: "Salt Flats", kind: "desert", color: "#fde68a", radius: 40, fuel: false, salvage: 16, flavor: "Salt Flats: a mirror of white crystal stretching to the horizon." },
  { name: "Hollow Moon", kind: "rock", color: "#94a3b8", radius: 38, fuel: false, salvage: 19, flavor: "Hollow Moon rings when struck — something vast sleeps inside." },
  { name: "Stormgate", kind: "gas", color: "#c084fc", radius: 64, fuel: false, salvage: 30, flavor: "Stormgate: a gas giant wearing a permanent violet hurricane." },
];

// Six anomalies: strange signals worth chasing. Each pays crystal.
export const ANOMALY_DEFS = [
  { name: "Whisper Signal", color: "#f0abfc", flavor: "The Whisper Signal repeats your own call sign, three seconds late." },
  { name: "Glass Monolith", color: "#67e8f9", flavor: "A glass monolith, perfectly smooth, older than the nebula around it." },
  { name: "Frozen Lightning", color: "#fde047", flavor: "Lightning frozen mid-strike, hanging in the dark like a sculpture." },
  { name: "The Choir Stone", color: "#fda4af", flavor: "The Choir Stone hums a chord no human instrument can hold." },
  { name: "Dead Star Beacon", color: "#fdba74", flavor: "A beacon from a star that died a million years ago — still transmitting." },
  { name: "Mirror Wreck", color: "#a5b4fc", flavor: "The Mirror Wreck reflects a ship that is not yours, and never was." },
];

// Nine crew feats — the expedition's honours list.
export const FEAT_DEFS = [
  { id: "first-survey", label: "First Footfall", test: (s) => s.worldsSurveyed >= 1 },
  { id: "three-worlds", label: "Trailblazer", test: (s) => s.worldsSurveyed >= 3 },
  { id: "six-worlds", label: "Star-Mapper", test: (s) => s.worldsSurveyed >= 6 },
  { id: "all-worlds", label: "Veil Cartographer", test: (s) => s.worldsSurveyed >= 12 },
  { id: "first-anomaly", label: "Signal Hunter", test: (s) => s.anomaliesFound >= 1 },
  { id: "three-anomalies", label: "Anomaly Chaser", test: (s) => s.anomaliesFound >= 3 },
  { id: "all-anomalies", label: "Mystery Solver", test: (s) => s.anomaliesFound >= 6 },
  { id: "rich-salvage", label: "Salvage Baron", test: (s) => s.salvage >= 200 },
  { id: "home-again", label: "Home Again", test: (s) => s.returnedHome },
];

export const OBJECTIVE_DEFS = [
  { id: "survey", label: "Survey 12 worlds", done: (s) => s.worldsSurveyed >= 12 },
  { id: "anomalies", label: "Find 6 anomalies", done: (s) => s.anomaliesFound >= 6 },
  { id: "salvage", label: "Collect 200 salvage", done: (s) => s.salvage >= 200 },
  { id: "return", label: "Return to Kestrel Home", done: (s) => s.returnedHome },
];

// Deterministic seeded random (mulberry32). Same seed -> same nebula.
export function makeSeededRandom(seed) {
  let a = seed >>> 0;
  return function seededRandom() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
