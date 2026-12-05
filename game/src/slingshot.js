// SLINGSHOT THE VEIL — slingshot.js
// The slingshot boost, the glowing trajectory trail, and the chain tracker.
// A slingshot bends the ship around a world and throws it out faster along
// the arc; three PERFECT slingshots in a row make a Perfect Chain.

import { boostForGrade, crystalForGrade } from './gravity.js';

export const TRAIL_MAX_POINTS = 420;

// A fresh chain tracker: how many slingshots, how many perfect in a row,
// and the best chain this expedition has seen.
export function newChainTracker() {
  return { total: 0, perfectStreak: 0, bestStreak: 0, lastGrade: null, grades: [] };
}

// Apply a graded slingshot to the ship: a boost along the ship's current
// direction of travel (the arc throws the ship onward), plus crystal.
// Returns { boost, crystal } so the caller can flash and log them.
export function applySlingshotBoost(ship, grade, chain) {
  const boost = boostForGrade(grade);
  const crystal = crystalForGrade(grade);
  const speed = Math.hypot(ship.vx, ship.vy) || 1;
  const nx = ship.vx / speed;
  const ny = ship.vy / speed;
  ship.vx += nx * boost;
  ship.vy += ny * boost;
  chain.total += 1;
  chain.grades.push(grade);
  if (grade === 'PERFECT') {
    chain.perfectStreak += 1;
    if (chain.perfectStreak > chain.bestStreak) chain.bestStreak = chain.perfectStreak;
  } else {
    chain.perfectStreak = 0;
  }
  chain.lastGrade = grade;
  return { boost, crystal };
}

// The glowing trajectory trail: the ship's recent path, kept short so the
// curve around a world reads clearly in a screenshot.
export function newTrail() {
  return { points: [] };
}

export function pushTrailPoint(trail, x, y) {
  const pts = trail.points;
  const last = pts[pts.length - 1];
  if (last && Math.hypot(x - last.x, y - last.y) < 6) return;
  pts.push({ x, y });
  if (pts.length > TRAIL_MAX_POINTS) pts.splice(0, pts.length - TRAIL_MAX_POINTS);
}

// A predicted arc: where the ship will go if it keeps its velocity while
// the world's gravity bends it. Used to draw the curving trajectory line
// that makes the mechanic visible before the player commits.
export function predictArc(ship, world, steps, dt) {
  const pts = [];
  let x = ship.x;
  let y = ship.y;
  let vx = ship.vx;
  let vy = ship.vy;
  for (let i = 0; i < steps; i++) {
    const dx = world.x - x;
    const dy = world.y - y;
    const d = Math.hypot(dx, dy) || 1;
    const pull = world.gravity * 420 * (world.radius / Math.max(d, world.radius * 0.6));
    vx += (dx / d) * pull * dt;
    vy += (dy / d) * pull * dt;
    x += vx * dt;
    y += vy * dt;
    pts.push({ x, y });
    if (d > world.ring * 1.6 && i > 12) break;
  }
  return pts;
}
