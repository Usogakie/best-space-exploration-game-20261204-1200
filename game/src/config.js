// SLINGSHOT THE VEIL — config.js
// Every tuning number, world, anomaly, feat and log fragment in one place.
// Pilot Ilya Voss, survey ship Kestrel, has 12 minutes before the Veil Storm
// swallows the nebula. Thrust is expensive; gravity slingshots are free.

export const STORM_LIMIT_SECONDS = 12 * 60;
export const SALVAGE_TO_WIN = 250;
export const WORLD_COUNT = 18;
export const ANOMALY_COUNT = 8;
export const FRAGMENT_COUNT = 6;
export const FEAT_COUNT = 15;

export const SHIP = {
  thrust: 260,
  brake: 3.2,
  maxSpeed: 620,
  drag: 0.12,
  fuelMax: 100,
  thrustFuelPerSecond: 7.5,
  scanFuel: 0,
  radius: 11,
};

export const SLINGSHOT = {
  // Entry speed (px/s) bands that decide the grade at closest approach.
  perfectMinEntrySpeed: 300,
  goodMinEntrySpeed: 180,
  // Closest-approach band (fraction of the gravity ring radius) for PERFECT.
  perfectBandMin: 0.18,
  perfectBandMax: 0.42,
  goodBandMax: 0.68,
  boostPerfect: 340,
  boostGood: 210,
  boostWide: 80,
  crystalPerfect: 6,
  crystalGood: 2,
  crystalWide: 0,
};

// The 18 named worlds of the Veil Nebula. x/y are nebula-map coordinates
// (the map is 6400 x 4200); ring is the visible gravity-ring radius in px;
// gravity is the pull strength; salvage is what a survey recovers here.
// Far worlds (distance from Kestrel Home) hold more salvage and crystal.
// Kestrel Home itself is the separate HOME base below, not one of the 18.
export const WORLDS = [
  { name: 'Emberfall', kind: 'lava', color: '#ff5a2a', terrain: 'Lava rivers crack a black basalt crust; the ground glows through.', x: 1050, y: 1550, radius: 52, ring: 210, gravity: 1.35, salvage: 12, crystal: 4, station: false, fragment: false },
  { name: 'Glacier Tarn', kind: 'frozen', color: '#bfe9ff', terrain: 'A frozen mirror sea under pale auroras; refuel depot dug into the ice.', x: 1250, y: 2750, radius: 56, ring: 200, gravity: 1.05, salvage: 12, crystal: 4, station: true, fragment: false },
  { name: 'Stormgate', kind: 'gas giant', color: '#e8a34c', terrain: 'A banded gas giant whose storms never sleep; the strongest pull near home.', x: 1750, y: 2050, radius: 96, ring: 330, gravity: 2.1, salvage: 14, crystal: 6, station: false, fragment: false },
  { name: "Meridian's Rest", kind: 'derelict', color: '#9aa7b8', terrain: 'The dead freighter Meridian, adrift with her running lights still on.', x: 2350, y: 1300, radius: 44, ring: 170, gravity: 0.8, salvage: 16, crystal: 8, station: false, fragment: true },
  { name: 'Cinder Spire', kind: 'crystal', color: '#ff7ad9', terrain: 'Crystal spires sing when the wind crosses them; the air hums pink.', x: 2550, y: 2900, radius: 48, ring: 190, gravity: 1.0, salvage: 16, crystal: 8, station: false, fragment: false },
  { name: 'Pelagia', kind: 'ocean', color: '#2fa8ff', terrain: 'One endless ocean, no land at all; survey buoys ride the swells.', x: 3050, y: 1900, radius: 62, ring: 220, gravity: 1.25, salvage: 16, crystal: 6, station: false, fragment: false },
  { name: 'Kharuun', kind: 'desert', color: '#e0b25e', terrain: 'Dune seas bury a dead canal network; the sand remembers rivers.', x: 3450, y: 1150, radius: 54, ring: 200, gravity: 1.1, salvage: 18, crystal: 6, station: false, fragment: true },
  { name: 'Verdant Maw', kind: 'jungle', color: '#4ade80', terrain: 'A jungle that eats its own ruins; vines swallow survey markers overnight.', x: 3650, y: 2850, radius: 58, ring: 210, gravity: 1.2, salvage: 18, crystal: 8, station: false, fragment: false },
  { name: 'Halcyon', kind: 'ice moon', color: '#d8f4ff', terrain: 'An ice moon in permanent twilight; geysers vent frozen light.', x: 4150, y: 1750, radius: 40, ring: 160, gravity: 0.7, salvage: 20, crystal: 8, station: false, fragment: true },
  { name: 'Ashen Choir', kind: 'volcanic', color: '#ff8c42', terrain: 'Volcanoes erupt in rhythm, a slow choir of ash and fire.', x: 4450, y: 3050, radius: 56, ring: 215, gravity: 1.3, salvage: 20, crystal: 8, station: false, fragment: false },
  { name: 'Aurelia', kind: 'ringed', color: '#ffd166', terrain: 'A ringed jewel; shepherd moons herd ice into perfect circles.', x: 4750, y: 1250, radius: 66, ring: 250, gravity: 1.5, salvage: 22, crystal: 10, station: false, fragment: true },
  { name: 'Tempest', kind: 'storm', color: '#a78bfa', terrain: 'A storm-wracked world where lightning never stops striking the sea.', x: 5050, y: 2150, radius: 60, ring: 235, gravity: 1.45, salvage: 22, crystal: 10, station: false, fragment: false },
  { name: 'Lumen Deep', kind: 'hollow', color: '#67e8f9', terrain: 'A hollow world; light leaks out of cracks into the dark.', x: 5350, y: 3150, radius: 50, ring: 200, gravity: 1.05, salvage: 24, crystal: 10, station: false, fragment: true },
  { name: 'Janus', kind: 'tidal', color: '#f472b6', terrain: 'Tidally locked: one face burns, one freezes, and the terminator blooms.', x: 5650, y: 1650, radius: 52, ring: 205, gravity: 1.15, salvage: 24, crystal: 12, station: false, fragment: false },
  { name: 'Mycelia', kind: 'fungal', color: '#c084fc', terrain: 'One vast fungus thinks slowly across the whole continent.', x: 5850, y: 2600, radius: 58, ring: 220, gravity: 1.2, salvage: 26, crystal: 12, station: false, fragment: true },
  { name: 'Ferrum', kind: 'metallic', color: '#cbd5e1', terrain: 'A metallic world of iron plains and magnetic storms.', x: 6100, y: 1050, radius: 55, ring: 215, gravity: 1.35, salvage: 26, crystal: 12, station: false, fragment: false },
  { name: 'Nimbus Reach', kind: 'cloud city', color: '#fef3c7', terrain: 'A cloud city floats above the storms; the last refuel before the edge.', x: 6000, y: 3500, radius: 48, ring: 195, gravity: 0.95, salvage: 0, crystal: 0, station: true, fragment: false },
  { name: 'Beacon Prime', kind: 'dead star', color: '#f8fafc', terrain: 'A dead star’s ember, the far beacon of the Veil; the Meridian died here.', x: 6250, y: 2100, radius: 46, ring: 185, gravity: 1.6, salvage: 30, crystal: 14, station: false, fragment: false },
];

// The 8 anomalies. Each one scanned gives crystal.
export const ANOMALIES = [
  { name: 'Whisper Signal', flavor: 'A signal that repeats your own call sign, one second late.', x: 900, y: 2300, crystal: 10 },
  { name: 'Glass Monolith', flavor: 'A black glass slab, taller than a city, with no shadow.', x: 2100, y: 2400, crystal: 10 },
  { name: 'Dead Star Beacon', flavor: 'A beacon pulsing in a dead star’s rhythm. Someone lit it.', x: 2900, y: 900, crystal: 12 },
  { name: 'The Hollow Note', flavor: 'A single musical note, held forever, coming from nowhere.', x: 3900, y: 2300, crystal: 12 },
  { name: 'Mirror Tide', flavor: 'A tide of light that reflects ships that were never there.', x: 4600, y: 800, crystal: 14 },
  { name: 'The Patient Eye', flavor: 'An eye-shaped nebula that follows your ship. It blinks.', x: 5200, y: 1500, crystal: 14 },
  { name: 'Choir Static', flavor: 'Static that resolves, briefly, into a hundred voices singing.', x: 5600, y: 2900, crystal: 16 },
  { name: 'The Last Door', flavor: 'A doorframe floating in open space. It is warm to the touch.', x: 6150, y: 2600, crystal: 16 },
];

// The 6 fragments of the lost survey ship Meridian's log.
export const LOG_FRAGMENTS = [
  { world: "Meridian's Rest", text: 'Meridian log 1/6 — "Day 41. The Veil bends light. Our charts are wrong by whole degrees."' },
  { world: 'Kharuun', text: 'Meridian log 2/6 — "Day 58. The dunes hide a canal. Something built here before us."' },
  { world: 'Halcyon', text: 'Meridian log 3/6 — "Day 63. The geysers vent light, not water. We stopped asking why."' },
  { world: 'Aurelia', text: 'Meridian log 4/6 — "Day 77. The rings are a map. The shepherd moons are the key."' },
  { world: 'Lumen Deep', text: 'Meridian log 5/6 — "Day 90. The hollow world is warm inside. We are going in."' },
  { world: 'Mycelia', text: 'Meridian log 6/6 — "Day 94. The fungus knew we were coming. Tell Ilya: slingshot the storm."' },
];

// The 15 crew feats. id, name, description, and the check key used by crew.js.
export const FEATS = [
  { id: 'first-slingshot', name: 'First Slingshot', desc: 'Complete your first gravity slingshot.' },
  { id: 'perfect-slingshot', name: 'Perfect Arc', desc: 'Score a PERFECT slingshot.' },
  { id: 'perfect-chain', name: 'Perfect Chain', desc: 'Chain 3 PERFECT slingshots in a row.' },
  { id: 'five-slingshots', name: 'Slingshot Ace', desc: 'Complete 5 slingshots in one expedition.' },
  { id: 'ten-slingshots', name: 'Gravity Dancer', desc: 'Complete 10 slingshots in one expedition.' },
  { id: 'first-survey', name: 'First Chart', desc: 'Survey your first world.' },
  { id: 'half-charted', name: 'Half the Veil', desc: 'Survey 9 of the 18 worlds.' },
  { id: 'all-charted', name: 'Master Cartographer', desc: 'Survey all 18 worlds.' },
  { id: 'first-anomaly', name: 'Anomaly Hunter', desc: 'Scan your first anomaly.' },
  { id: 'all-anomalies', name: 'Veil Scholar', desc: 'Scan all 8 anomalies.' },
  { id: 'first-fragment', name: 'Meridian’s Trail', desc: 'Recover your first Meridian log fragment.' },
  { id: 'meridian-heir', name: "Meridian's Heir", desc: 'Recover all 6 Meridian log fragments.' },
  { id: 'storm-runner', name: 'Storm Runner', desc: 'Be within 500 px of the storm front and escape it.' },
  { id: 'fuel-saver', name: 'Fuel Saver', desc: 'Finish with more than 60 fuel left.' },
  { id: 'home-in-time', name: 'Home Before the Storm', desc: 'Return to Kestrel Home with the full haul before the storm arrives.' },
];

export const MAP = { width: 6400, height: 4200 };
export const STATIONS = ['Kestrel Home', 'Glacier Tarn', 'Nimbus Reach'];

// Kestrel Home: the launch base and the place to fly back to. It has a
// gravity ring like any world, and it refuels the Kestrel for free.
export const HOME = { name: 'Kestrel Home', kind: 'home', color: '#7fd4ff', terrain: 'Terraced blue homeworld, launch cradle of the survey fleet.', x: 500, y: 2100, radius: 64, ring: 190, gravity: 1.15, salvage: 0, crystal: 0, station: true, fragment: false };
