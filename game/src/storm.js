// SLINGSHOT THE VEIL — storm.js
// The Veil Storm: a named storm front sweeping the nebula from the west,
// and the 12-minute timer. When the timer ends the storm swallows the map.
// The front's position is a pure function of elapsed time, so a screenshot
// at a fixed time always shows the same storm.

import { MAP, STORM_LIMIT_SECONDS } from './config.js';

export function newStormState() {
  return { elapsed: 0, warned: false };
}

export function timeLeftSeconds(storm) {
  return Math.max(0, STORM_LIMIT_SECONDS - storm.elapsed);
}

export function stormFraction(storm) {
  return Math.min(1, storm.elapsed / STORM_LIMIT_SECONDS);
}

// The storm front's x position on the map: it starts off the western edge
// and sweeps east, reaching the far edge just as the timer runs out.
export function stormFrontX(storm) {
  const start = -700;
  const end = MAP.width + 500;
  return start + (end - start) * stormFraction(storm);
}

// True when the ship is inside the storm wall's danger band.
export function shipInStorm(ship, storm) {
  return ship.x < stormFrontX(storm) + 90;
}

// How close the ship is to the front, in px (negative = already swallowed).
export function distanceToStorm(ship, storm) {
  return ship.x - stormFrontX(storm);
}

export function formatTimer(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const rest = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
}

export function stormIsHere(storm) {
  return storm.elapsed >= STORM_LIMIT_SECONDS;
}
