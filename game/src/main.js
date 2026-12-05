// SLINGSHOT THE VEIL — main.js
// The game loop and state machine: title -> play -> won / lost, and the
// wiring between input, gravity, slingshots, surveying, the storm, feats
// and audio. The ship flies a real physics sim: thrust, drag, and every
// world's gravity pull — slingshots are the only free speed in the Veil.

import { HOME, MAP, SHIP, STORM_LIMIT_SECONDS } from './config.js';
import { bodyInRing, buildNebula, homeBody } from './world.js';
import { gravityPull, newSlingshotPass, updateSlingshotPass, vectorTo } from './gravity.js';
import { applySlingshotBoost, newChainTracker, newTrail, predictArc, pushTrailPoint } from './slingshot.js';
import { addLogEntry, allObjectivesDone, newSurveyState, scanAnomaly, scanPing, surveyWorld, SURVEY_RANGE } from './survey.js';
import { distanceToStorm, formatTimer, newStormState, shipInStorm, stormIsHere } from './storm.js';
import { checkFeats, newFeatState } from './crew.js';
import { renderGame } from './render.js';
import { attachInput, consumeEnter, consumeScan, newInput, thrustVector } from './input.js';
import { enableAudio, newAudio, playDiscoveryChime, playScanPing, playSlingshotWhoosh, playStormWarning, playThrust } from './audio.js';
import { shotStateFromUrl } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function fitCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

function newShip() {
  return { x: HOME.x + 260, y: HOME.y, vx: 0, vy: 0, angle: 0, fuel: SHIP.fuelMax, thrusting: false };
}

function newGameState(seed) {
  return {
    mode: 'title',
    seed,
    nebula: buildNebula(seed),
    ship: newShip(),
    survey: newSurveyState(),
    chain: newChainTracker(),
    feats: newFeatState(),
    storm: newStormState(),
    trail: newTrail(),
    flash: null,
    scanResults: null,
    scanAge: 99,
    scanRipple: null,
    waypoint: null,
    arcPoints: null,
    nearStorm: false,
    nearStormEscape: false,
    wasNearStorm: false,
    endStats: null,
    time: 0,
    camera: { x: 0, y: 0 },
    frozen: false,
    finished: false,
    won: false,
  };
}

function computeScore(state) {
  const perfect = state.chain.grades.filter((g) => g === 'PERFECT').length;
  const timeLeft = Math.max(0, STORM_LIMIT_SECONDS - state.storm.elapsed);
  return state.survey.salvage * 10
    + state.survey.crystal * 25
    + state.chain.total * 50
    + perfect * 100
    + state.feats.unlocked.size * 150
    + (state.won ? Math.round(timeLeft) * 5 : 0);
}

function finishGame(state, won, reason) {
  state.finished = true;
  state.won = won;
  state.mode = won ? 'won' : 'lost';
  const perfect = state.chain.grades.filter((g) => g === 'PERFECT').length;
  state.endStats = {
    reason,
    score: computeScore(state),
    salvage: state.survey.salvage,
    crystal: state.survey.crystal,
    anomalies: state.survey.anomaliesScanned.size,
    fragments: state.survey.fragments.length,
    worlds: state.survey.surveyed.size,
    slingshots: state.chain.total,
    perfect,
    bestChain: state.chain.bestStreak,
    timeUsed: formatTimer(state.storm.elapsed),
    feats: state.feats.unlocked.size,
    featNames: [...state.feats.unlocked].map((id) => {
      const defs = { 'first-slingshot': 'First Slingshot', 'perfect-slingshot': 'Perfect Arc', 'perfect-chain': 'Perfect Chain', 'five-slingshots': 'Slingshot Ace', 'ten-slingshots': 'Gravity Dancer', 'first-survey': 'First Chart', 'half-charted': 'Half the Veil', 'all-charted': 'Master Cartographer', 'first-anomaly': 'Anomaly Hunter', 'all-anomalies': 'Veil Scholar', 'first-fragment': 'Meridian’s Trail', 'meridian-heir': "Meridian's Heir", 'storm-runner': 'Storm Runner', 'fuel-saver': 'Fuel Saver', 'home-in-time': 'Home Before the Storm' };
      return defs[id] ?? id;
    }),
  };
  checkFeats(state.feats, { chain: state.chain, survey: state.survey, ship: state.ship, nearStormEscape: state.nearStormEscape, finished: true, won });
  if (statusEl) statusEl.textContent = won ? `Mission complete. Score ${state.endStats.score}.` : 'Lost to the storm.';
}

function stepGame(state, input, audio, dt) {
  const ship = state.ship;
  state.time += dt;
  state.storm.elapsed += dt;

  // --- Input: thrust, brake, autopilot waypoint steering. ---
  const thrust = thrustVector(input);
  let ax = 0;
  let ay = 0;
  if (thrust.active && ship.fuel > 0) {
    ax += thrust.x * SHIP.thrust;
    ay += thrust.y * SHIP.thrust;
    ship.fuel = Math.max(0, ship.fuel - SHIP.thrustFuelPerSecond * dt);
    ship.thrusting = true;
  } else if (state.waypoint && ship.fuel > 0) {
    const dx = state.waypoint.x - ship.x;
    const dy = state.waypoint.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d < 50) {
      state.waypoint = null;
    } else {
      const speed = Math.hypot(ship.vx, ship.vy);
      if (speed < 320) {
        ax += (dx / d) * SHIP.thrust * 0.7;
        ay += (dy / d) * SHIP.thrust * 0.7;
        ship.fuel = Math.max(0, ship.fuel - SHIP.thrustFuelPerSecond * 0.7 * dt);
        ship.thrusting = true;
      }
    }
  } else {
    ship.thrusting = false;
  }
  if (input.keys.has('brake')) {
    ship.vx *= Math.max(0, 1 - SHIP.brake * dt);
    ship.vy *= Math.max(0, 1 - SHIP.brake * dt);
  }

  // --- Gravity: every world's pull bends the flight path. ---
  for (const body of state.nebula.bodies) {
    const { dx, dy, d } = vectorTo(body, ship);
    if (d > body.ring * 3) continue;
    const pull = gravityPull(body, d);
    ax += dx * pull;
    ay += dy * pull;
  }

  ship.vx += ax * dt;
  ship.vy += ay * dt;
  // Gentle drag keeps speeds sane; the cap stops runaway slingshots.
  ship.vx *= Math.max(0, 1 - SHIP.drag * dt);
  ship.vy *= Math.max(0, 1 - SHIP.drag * dt);
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(40, Math.min(MAP.width - 40, ship.x));
  ship.y = Math.max(40, Math.min(MAP.height - 40, ship.y));
  if (speed > 12) ship.angle = Math.atan2(ship.vy, ship.vx);
  pushTrailPoint(state.trail, ship.x, ship.y);

  // --- Slingshot detection: entering and leaving a gravity ring. ---
  if (!state.passes) state.passes = new Map();
  const nowSpeed = Math.hypot(ship.vx, ship.vy);
  for (const body of state.nebula.bodies) {
    let pass = state.passes.get(body.name);
    if (!pass) {
      pass = newSlingshotPass(body);
      state.passes.set(body.name, pass);
    }
    const grade = updateSlingshotPass(pass, ship, nowSpeed);
    if (grade) {
      const { boost, crystal } = applySlingshotBoost(ship, grade, state.chain);
      state.survey.crystal += crystal;
      const color = grade === 'PERFECT' ? '#4ade80' : grade === 'GOOD' ? '#7dd3fc' : '#fbbf24';
      state.flash = {
        text: grade === 'PERFECT' ? 'PERFECT SLINGSHOT!' : grade === 'GOOD' ? 'GOOD SLINGSHOT' : 'WIDE SLINGSHOT',
        sub: `+${boost} boost${crystal ? `  •  +${crystal} crystal` : ''}  •  chain x${state.chain.total}`,
        t: 1.6,
        color,
      };
      addLogEntry(state.survey, `${grade} slingshot around ${body.name} — chain x${state.chain.total}.`);
      playSlingshotWhoosh(audio, grade);
      if (grade === 'PERFECT') playDiscoveryChime(audio);
    }
  }

  // --- Surveying: fly close to a world to chart it. ---
  for (const body of state.nebula.bodies) {
    const d = Math.hypot(body.x - ship.x, body.y - ship.y);
    if (d < SURVEY_RANGE + body.radius * 0.4 && !state.survey.surveyed.has(body.name)) {
      const result = surveyWorld(state.survey, body);
      if (result.first) {
        playDiscoveryChime(audio);
        state.flash = { text: `SURVEYED ${body.name.toUpperCase()}`, sub: `+${result.salvage} salvage  •  +${result.crystal} crystal${result.fragment ? '  •  MERIDIAN LOG FRAGMENT!' : ''}`, t: 1.8, color: '#fef08a' };
      }
    }
    // Refuel at stations.
    if (body.station && d < 170) {
      ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + 45 * dt);
    }
  }

  // --- Anomalies: fly close to scan them. ---
  for (const an of state.nebula.anomalies) {
    const d = Math.hypot(an.x - ship.x, an.y - ship.y);
    if (d < 110) {
      const result = scanAnomaly(state.survey, an);
      if (result) {
        playDiscoveryChime(audio);
        state.flash = { text: `ANOMALY SCANNED: ${an.name.toUpperCase()}`, sub: `+${result.crystal} crystal`, t: 1.8, color: '#f0abfc' };
      }
    }
  }

  // --- Scan ping (E): reveal gravity + contents nearby. ---
  if (consumeScan(input)) {
    state.scanResults = scanPing(state.survey, ship, state.nebula.bodies, state.nebula.anomalies);
    state.scanAge = 0;
    state.scanRipple = { x: ship.x, y: ship.y, t: state.time };
    playScanPing(audio);
  }
  state.scanAge += dt;

  // --- Predicted slingshot arc around the nearest ring world. ---
  const ringBody = bodyInRing(state.nebula, ship);
  state.arcPoints = ringBody ? predictArc(ship, ringBody, 46, 0.09) : null;

  // --- The storm. ---
  const distStorm = distanceToStorm(ship, state.storm);
  state.nearStorm = distStorm < 420 && distStorm > -50;
  if (state.nearStorm) state.wasNearStorm = true;
  if (state.wasNearStorm && distStorm > 520) state.nearStormEscape = true;
  if (state.nearStorm && !state.storm.warned) {
    state.storm.warned = true;
    playStormWarning(audio);
  }
  if (state.storm.warned && distStorm > 600) state.storm.warned = false;

  // --- Feats. ---
  const newly = checkFeats(state.feats, { chain: state.chain, survey: state.survey, ship, nearStormEscape: state.nearStormEscape, finished: false, won: false });
  for (const feat of newly) {
    addLogEntry(state.survey, `FEAT UNLOCKED — ${feat.name}: ${feat.desc}`);
    playDiscoveryChime(audio);
  }

  // --- Flash decay. ---
  if (state.flash) {
    state.flash.t -= dt;
    if (state.flash.t <= 0) state.flash = null;
  }

  playThrust(audio, ship.thrusting);

  // --- Win / lose. ---
  const home = homeBody(state.nebula);
  const homeDist = Math.hypot(home.x - ship.x, home.y - ship.y);
  if (allObjectivesDone(state.survey) && homeDist < 220) {
    finishGame(state, true, 'Ilya Voss brought the Kestrel home with the full haul before the storm arrived.');
    return;
  }
  if (stormIsHere(state.storm) || shipInStorm(ship, state.storm)) {
    finishGame(state, false, 'The Veil Storm swallowed the nebula — the Kestrel never made it home.');
  }
}

function start() {
  fitCanvas();
  window.addEventListener('resize', fitCanvas);
  const audio = newAudio();
  const input = newInput();
  let state = shotStateFromUrl();
  if (state) {
    state.frozen = true;
  } else {
    state = newGameState(1);
  }
  attachInput(input, canvas, (sx, sy) => {
    const cam = state.camera ?? { x: 0, y: 0 };
    return { x: sx + cam.x, y: sy + cam.y };
  });

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.033, Math.max(0, (now - last) / 1000));
    last = now;
    if (input.anyGesture) enableAudio(audio);

    if (!state.frozen) {
      if (state.mode === 'title') {
        if (consumeEnter(input) || input.clicked) {
          input.clicked = false;
          state.mode = 'play';
          addLogEntry(state.survey, 'Kestrel Home — Launch. The Veil Storm is 12 minutes out.');
          if (statusEl) statusEl.textContent = 'Flying. Chain slingshots to cross the Veil before the storm arrives.';
        }
        state.time += dt;
      } else if (state.mode === 'play') {
        stepGame(state, input, audio, dt);
      } else if (input.keys.has('restart') || consumeEnter(input)) {
        // Restart after the end screen.
        state = newGameState(state.seed);
        state.mode = 'play';
      }
    } else {
      // Frozen screenshot mode: time advances only for twinkle/pulse.
      state.time += 0.016;
    }
    renderGame(ctx, state, { w: canvas.width, h: canvas.height }, state.time);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

start();
