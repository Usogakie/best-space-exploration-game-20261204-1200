// SLINGSHOT THE VEIL — shots.js
// Deterministic screenshot modes: ?shot=start|play|survey|storm|end&seed=N.
// Each mode builds a fixed, seeded game state so a screenshot taken from
// it is reproducible — the same seed always renders the same frame.
// No user input is needed: the mode stages the ship, the trail and the
// log itself, then the game loop draws exactly one composed scene.

import { HOME } from './config.js';
import { newChainTracker, pushTrailPoint } from './slingshot.js';
import { addLogEntry, newSurveyState, surveyWorld } from './survey.js';
import { newStormState } from './storm.js';
import { newFeatState } from './crew.js';
import { buildNebula, bodyByName } from './world.js';

// Stage a curved slingshot trajectory around `world`: points along an arc
// that bends around the planet and ends exactly where the ship sits now.
function stageSlingshotArc(state, world, shipX, shipY) {
  const cx = world.x;
  const cy = world.y;
  const r = world.ring * 0.55;
  const shipAngle = Math.atan2(shipY - cy, shipX - cx);
  for (let i = 0; i <= 60; i++) {
    const a = shipAngle - 2.1 + (i / 60) * 2.1;
    pushTrailPoint(state.trail, cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.85);
  }
  state.ship.x = shipX;
  state.ship.y = shipY;
  state.ship.vx = 420;
  state.ship.vy = -160;
  state.ship.angle = Math.atan2(state.ship.vy, state.ship.vx);
  state.ship.thrusting = true;
}

// Build the base state every shot mode starts from.
function baseShotState(seed) {
  const nebula = buildNebula(seed);
  return {
    mode: 'play',
    seed,
    nebula,
    ship: { x: HOME.x + 260, y: HOME.y, vx: 0, vy: 0, angle: 0, fuel: 100, thrusting: false },
    survey: newSurveyState(),
    chain: newChainTracker(),
    feats: newFeatState(),
    storm: newStormState(),
    trail: { points: [] },
    flash: null,
    scanResults: null,
    scanAge: 99,
    scanRipple: null,
    waypoint: null,
    arcPoints: null,
    nearStorm: false,
    endStats: null,
    time: 0,
    camera: { x: 0, y: 0 },
  };
}

function logOpeningLines(state) {
  addLogEntry(state.survey, 'Kestrel Home — Launch. The Veil Storm is 12 minutes out.');
  addLogEntry(state.survey, 'Emberfall — Lava rivers crack a black basalt crust; the ground glows through.');
}

// ?shot=start — the title screen over the nebula, ship parked at home.
export function shotStart(seed) {
  const state = baseShotState(seed);
  state.mode = 'title';
  state.ship.x = HOME.x + 420;
  state.ship.y = HOME.y - 60;
  logOpeningLines(state);
  return state;
}

// ?shot=play — the cover: the ship MID-SLINGSHOT around Stormgate, the
// big gas giant, with the curved glowing trajectory bending around it,
// the gravity ring visible, HUD and Discovery Log on screen, the storm
// front visible at the western map edge.
export function shotPlay(seed) {
  const state = baseShotState(seed);
  const stormgate = bodyByName(state.nebula, 'Stormgate');
  state.storm.elapsed = 200; // 3:20 in — the storm wall is on screen, just behind the ship.
  state.survey.salvage = 64;
  state.survey.crystal = 18;
  state.survey.surveyed.add('Emberfall');
  state.survey.surveyed.add('Glacier Tarn');
  surveyWorld(state.survey, stormgate);
  state.chain.total = 2;
  state.chain.grades = ['GOOD', 'PERFECT'];
  state.chain.perfectStreak = 1;
  state.chain.bestStreak = 1;
  state.feats.unlocked.add('first-slingshot');
  state.feats.unlocked.add('perfect-slingshot');
  state.feats.unlocked.add('first-survey');
  logOpeningLines(state);
  addLogEntry(state.survey, "Meridian's Rest — The dead freighter Meridian, adrift with her running lights still on.");
  stageSlingshotArc(state, stormgate, stormgate.x - 150, stormgate.y - 185);
  state.flash = { text: 'PERFECT SLINGSHOT!', sub: '+340 boost  •  +6 crystal  •  chain x2', t: 99, color: '#4ade80' };
  state.arcPoints = null;
  state.ship.fuel = 78;
  return state;
}

// ?shot=survey — the ship beside Cinder Spire with the scan ping fired,
// revealing gravity strength and contents in the scan panel.
export function shotSurvey(seed) {
  const state = baseShotState(seed);
  const spire = bodyByName(state.nebula, 'Cinder Spire');
  state.storm.elapsed = 320;
  state.survey.salvage = 96;
  state.survey.crystal = 26;
  state.survey.surveyed.add('Emberfall');
  state.survey.surveyed.add('Glacier Tarn');
  state.survey.surveyed.add('Stormgate');
  surveyWorld(state.survey, spire);
  state.chain.total = 4;
  state.chain.grades = ['GOOD', 'PERFECT', 'GOOD', 'PERFECT'];
  state.chain.perfectStreak = 1;
  state.chain.bestStreak = 1;
  state.feats.unlocked.add('first-slingshot');
  state.feats.unlocked.add('perfect-slingshot');
  state.feats.unlocked.add('first-survey');
  state.feats.unlocked.add('half-charted');
  logOpeningLines(state);
  // Ship tucked inside Cinder Spire's gravity ring (ring 190, planet
  // radius 48): ~150 px from the centre, so planet + ring + ship sit in
  // one dense frame instead of a sparse scan circle.
  state.ship.x = spire.x + 120;
  state.ship.y = spire.y + 90;
  state.ship.vx = 40;
  state.ship.vy = -20;
  state.ship.angle = Math.atan2(state.ship.vy, state.ship.vx);
  state.ship.fuel = 71;
  state.scanRipple = { x: state.ship.x, y: state.ship.y, t: 0 };
  state.time = 0.25;
  state.scanResults = [
    { kind: 'world', name: 'Cinder Spire', gravity: 1.0, salvage: 16, surveyed: true, station: false, fragment: false, distance: 288 },
    { kind: 'world', name: 'Pelagia', gravity: 1.25, salvage: 16, surveyed: false, station: false, fragment: false, distance: 640 },
    { kind: 'anomaly', name: 'Glass Monolith', crystal: 10, scanned: false, distance: 420 },
  ];
  state.scanAge = 0;
  return state;
}

// ?shot=storm — the storm front closing in, the ship racing home with its
// route trail behind it and the timer nearly out.
export function shotStorm(seed) {
  const state = baseShotState(seed);
  // Storm front just 278 px behind the ship: elapsed 400 s (timer 05:20),
  // front at x=3522, ship racing west toward Kestrel Home at x=3800.
  state.storm.elapsed = 400;
  state.survey.salvage = 250;
  state.survey.crystal = 74;
  state.survey.fragments = [
    'Meridian log 1/6 — "Day 41. The Veil bends light. Our charts are wrong by whole degrees."',
    'Meridian log 2/6 — "Day 58. The dunes hide a canal. Something built here before us."',
    'Meridian log 3/6 — "Day 63. The geysers vent light, not water. We stopped asking why."',
    'Meridian log 4/6 — "Day 77. The rings are a map. The shepherd moons are the key."',
    'Meridian log 5/6 — "Day 90. The hollow world is warm inside. We are going in."',
    'Meridian log 6/6 — "Day 94. The fungus knew we were coming. Tell Ilya: slingshot the storm."',
  ];
  for (const name of ['Emberfall', 'Glacier Tarn', 'Stormgate', "Meridian's Rest", 'Cinder Spire', 'Pelagia', 'Kharuun', 'Verdant Maw', 'Halcyon', 'Ashen Choir', 'Aurelia', 'Tempest']) {
    state.survey.surveyed.add(name);
  }
  for (const an of state.nebula.anomalies) state.survey.anomaliesScanned.add(an.name);
  state.chain.total = 11;
  state.chain.grades = ['PERFECT', 'PERFECT', 'PERFECT', 'GOOD', 'PERFECT', 'GOOD', 'PERFECT', 'PERFECT', 'GOOD', 'PERFECT', 'PERFECT'];
  state.chain.bestStreak = 3;
  state.chain.perfectStreak = 2;
  for (const id of ['first-slingshot', 'perfect-slingshot', 'perfect-chain', 'five-slingshots', 'ten-slingshots', 'first-survey', 'half-charted', 'first-anomaly', 'all-anomalies', 'first-fragment', 'meridian-heir']) {
    state.feats.unlocked.add(id);
  }
  addLogEntry(state.survey, "Meridian's Heir — all 6 log fragments recovered. Fly home, Ilya.");
  addLogEntry(state.survey, 'Tempest — A storm-wracked world where lightning never stops striking the sea.');
  addLogEntry(state.survey, 'Beacon Prime — A dead star’s ember, the far beacon of the Veil.');
  // Route trail home: a long curve from the far east back toward the ship.
  for (let i = 0; i <= 90; i++) {
    const t = i / 90;
    const x = 6100 - t * 2300;
    const y = 2050 + Math.sin(t * Math.PI * 2.2) * 380 * (1 - t) + (1 - t) * 200;
    pushTrailPoint(state.trail, x, y);
  }
  state.ship.x = 3800;
  state.ship.y = 2050;
  state.ship.vx = -480;
  state.ship.vy = -40;
  state.ship.angle = Math.atan2(state.ship.vy, state.ship.vx);
  state.ship.thrusting = true;
  state.ship.fuel = 34;
  state.nearStorm = true;
  state.waypoint = { x: HOME.x, y: HOME.y };
  return state;
}

// ?shot=end — the end screen: final score with full expedition stats and
// the feats unlocked.
export function shotEnd(seed) {
  const state = baseShotState(seed);
  state.mode = 'won';
  state.storm.elapsed = 665;
  state.survey.salvage = 262;
  state.survey.crystal = 86;
  state.survey.fragments = [
    'Meridian log 1/6 — "Day 41. The Veil bends light. Our charts are wrong by whole degrees."',
    'Meridian log 2/6 — "Day 58. The dunes hide a canal. Something built here before us."',
    'Meridian log 3/6 — "Day 63. The geysers vent light, not water. We stopped asking why."',
    'Meridian log 4/6 — "Day 77. The rings are a map. The shepherd moons are the key."',
    'Meridian log 5/6 — "Day 90. The hollow world is warm inside. We are going in."',
    'Meridian log 6/6 — "Day 94. The fungus knew we were coming. Tell Ilya: slingshot the storm."',
  ];
  for (const name of ['Emberfall', 'Glacier Tarn', 'Stormgate', "Meridian's Rest", 'Cinder Spire', 'Pelagia', 'Kharuun', 'Verdant Maw', 'Halcyon', 'Ashen Choir', 'Aurelia', 'Tempest', 'Lumen Deep', 'Janus', 'Mycelia', 'Ferrum', 'Nimbus Reach', 'Beacon Prime']) {
    state.survey.surveyed.add(name);
  }
  for (const an of state.nebula.anomalies) state.survey.anomaliesScanned.add(an.name);
  state.chain.total = 12;
  state.chain.grades = ['PERFECT', 'PERFECT', 'PERFECT', 'GOOD', 'PERFECT', 'GOOD', 'PERFECT', 'PERFECT', 'GOOD', 'PERFECT', 'PERFECT', 'PERFECT'];
  state.chain.bestStreak = 3;
  for (const id of ['first-slingshot', 'perfect-slingshot', 'perfect-chain', 'five-slingshots', 'ten-slingshots', 'first-survey', 'half-charted', 'all-charted', 'first-anomaly', 'all-anomalies', 'first-fragment', 'meridian-heir', 'storm-runner', 'fuel-saver', 'home-in-time']) {
    state.feats.unlocked.add(id);
  }
  state.ship.x = HOME.x + 90;
  state.ship.y = HOME.y + 30;
  state.ship.fuel = 64;
  addLogEntry(state.survey, "Meridian's Heir — all 6 log fragments recovered. Fly home, Ilya.");
  addLogEntry(state.survey, 'Beacon Prime — A dead star’s ember, the far beacon of the Veil.');
  addLogEntry(state.survey, 'Tempest — A storm-wracked world where lightning never stops striking the sea.');
  state.endStats = {
    reason: 'Ilya Voss brought the Kestrel home with the full haul — 55 seconds before the storm arrived.',
    score: 8795,
    salvage: 262,
    crystal: 86,
    anomalies: 8,
    fragments: 6,
    worlds: 18,
    slingshots: 12,
    perfect: 9,
    bestChain: 3,
    timeUsed: '11:05',
    feats: 15,
    featNames: ['First Slingshot', 'Perfect Arc', 'Perfect Chain', 'Slingshot Ace', 'Gravity Dancer', 'Master Cartographer', 'Veil Scholar', "Meridian's Heir", 'Storm Runner', 'Fuel Saver', 'Home Before the Storm'],
  };
  return state;
}

// Pick a shot mode from the URL (?shot=...&seed=...). Returns null when
// no ?shot= parameter is present, so normal play is untouched.
export function shotStateFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return null;
  const seed = Number.parseInt(params.get('seed') ?? '1', 10) || 1;
  if (shot === 'start') return shotStart(seed);
  if (shot === 'play') return shotPlay(seed);
  if (shot === 'survey') return shotSurvey(seed);
  if (shot === 'storm') return shotStorm(seed);
  if (shot === 'end') return shotEnd(seed);
  return shotStart(seed);
}
