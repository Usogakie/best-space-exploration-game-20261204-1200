// SLINGSHOT THE VEIL — survey.js
// Surveying worlds, the E scan ping, the Discovery Log, and the six
// Meridian log fragments. A survey reveals a world's gravity strength and
// what it holds — and that changes the next move, because a strong-gravity
// world becomes the next slingshot anchor.

import { LOG_FRAGMENTS, SALVAGE_TO_WIN } from './config.js';

export const SCAN_RANGE = 520;
export const SURVEY_RANGE = 260;

export function newSurveyState() {
  return {
    surveyed: new Set(),
    fragments: [],
    anomaliesScanned: new Set(),
    log: [],
    salvage: 0,
    crystal: 0,
  };
}

export function addLogEntry(state, text) {
  state.log.unshift(text);
  if (state.log.length > 9) state.log.length = 9;
}

export function worldsSurveyedCount(state) {
  return state.surveyed.size;
}

export function salvageNeeded(state) {
  return Math.max(0, SALVAGE_TO_WIN - state.salvage);
}

// Survey a world the ship is close to. First survey recovers its salvage
// and crystal, writes a Discovery Log line, and may recover a Meridian
// log fragment. Returns an object describing what happened, or null.
export function surveyWorld(state, world) {
  const first = !state.surveyed.has(world.name);
  if (!first) return { world, first: false, salvage: 0, crystal: 0, fragment: null };
  state.surveyed.add(world.name);
  state.salvage += world.salvage;
  state.crystal += world.crystal;
  addLogEntry(state, `${world.name} — ${world.terrain}`);
  let fragment = null;
  if (world.fragment) {
    const entry = LOG_FRAGMENTS.find((f) => f.world === world.name);
    if (entry && !state.fragments.includes(entry.text)) {
      state.fragments.push(entry.text);
      fragment = entry.text;
      addLogEntry(state, `MERIDIAN LOG RECOVERED — ${entry.text}`);
    }
  }
  return { world, first: true, salvage: world.salvage, crystal: world.crystal, fragment };
}

// The E scan ping: reveals every world and anomaly within range, with its
// gravity strength and contents. Returns the list of revealed items.
export function scanPing(state, ship, bodies, anomalies) {
  const revealed = [];
  for (const body of bodies) {
    const d = Math.hypot(body.x - ship.x, body.y - ship.y);
    if (d <= SCAN_RANGE + body.ring) {
      revealed.push({
        kind: 'world',
        name: body.name,
        gravity: body.gravity,
        salvage: body.salvage,
        surveyed: state.surveyed.has(body.name),
        station: body.station,
        fragment: body.fragment,
        distance: Math.round(d),
      });
    }
  }
  for (const anomaly of anomalies) {
    const d = Math.hypot(anomaly.x - ship.x, anomaly.y - ship.y);
    if (d <= SCAN_RANGE) {
      revealed.push({
        kind: 'anomaly',
        name: anomaly.name,
        crystal: anomaly.crystal,
        scanned: state.anomaliesScanned.has(anomaly.name),
        distance: Math.round(d),
      });
    }
  }
  return revealed;
}

// Scan an anomaly up close: crystal, a log line, and the feat hook.
export function scanAnomaly(state, anomaly) {
  if (state.anomaliesScanned.has(anomaly.name)) return null;
  state.anomaliesScanned.add(anomaly.name);
  state.crystal += anomaly.crystal;
  addLogEntry(state, `${anomaly.name} — ${anomaly.flavor}`);
  return { name: anomaly.name, crystal: anomaly.crystal };
}

export function allObjectivesDone(state) {
  return state.salvage >= SALVAGE_TO_WIN
    && state.anomaliesScanned.size >= 8
    && state.fragments.length >= 6;
}
