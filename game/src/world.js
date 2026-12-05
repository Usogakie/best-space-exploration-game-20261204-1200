// SLINGSHOT THE VEIL — world.js
// World generation and layout: the seeded starfield, the 18 worlds plus
// Kestrel Home, the 8 anomalies and the 3 refuel stations. Layout is fixed
// by the spec's coordinates; the seed only shuffles the background stars
// and nebula clouds, so every screenshot seed renders the same map.

import { ANOMALIES, HOME, MAP, WORLDS } from './config.js';

// A small deterministic RNG (mulberry32) so seeded renders are stable.
export function seededRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Build the whole nebula for a seed: bodies (home + 18 worlds), anomalies,
// stars and nebula clouds.
export function buildNebula(seed) {
  const rand = seededRandom(seed);
  const bodies = [HOME, ...WORLDS].map((w) => ({ ...w }));
  const anomalies = ANOMALIES.map((a) => ({ ...a, scanned: false }));
  const stars = [];
  for (let i = 0; i < 520; i++) {
    stars.push({
      x: rand() * MAP.width,
      y: rand() * MAP.height,
      r: 0.6 + rand() * 1.8,
      twinkle: rand() * Math.PI * 2,
      warm: rand() < 0.25,
    });
  }
  const clouds = [];
  const cloudColors = ['#3b2d6e', '#1d3a5f', '#4a2b52', '#143d3a', '#5f2a3a'];
  for (let i = 0; i < 26; i++) {
    clouds.push({
      x: rand() * MAP.width,
      y: rand() * MAP.height,
      r: 260 + rand() * 520,
      color: cloudColors[i % cloudColors.length],
      alpha: 0.10 + rand() * 0.10,
    });
  }
  return { bodies, anomalies, stars, clouds, seed };
}

export function bodyByName(nebula, name) {
  return nebula.bodies.find((b) => b.name === name) ?? null;
}

export function homeBody(nebula) {
  return nebula.bodies[0];
}

export function refuelStations(nebula) {
  return nebula.bodies.filter((b) => b.station);
}

// The nearest body whose gravity ring the ship is inside, if any.
export function bodyInRing(nebula, ship) {
  let best = null;
  let bestD = Infinity;
  for (const body of nebula.bodies) {
    const d = Math.hypot(body.x - ship.x, body.y - ship.y);
    if (d < body.ring && d < bestD) {
      best = body;
      bestD = d;
    }
  }
  return best;
}
