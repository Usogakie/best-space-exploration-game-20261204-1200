// SLINGSHOT THE VEIL — gravity.js
// Gravity wells: the pull every world exerts, plus slingshot detection
// and grading (PERFECT / GOOD / WIDE). A slingshot is graded at closest
// approach, from the entry speed and how deep the ship dived into the ring.

import { SLINGSHOT } from './config.js';

// Pull acceleration (px/s^2) a world exerts on a ship at distance d.
export function gravityPull(world, d) {
  if (d <= 0) return 0;
  const inside = d < world.ring;
  const falloff = inside ? 1 : Math.pow(world.ring / d, 2);
  return world.gravity * 420 * falloff * (world.radius / Math.max(d, world.radius * 0.6));
}

// Unit vector from the ship toward the world, and the distance.
export function vectorTo(world, ship) {
  const dx = world.x - ship.x;
  const dy = world.y - ship.y;
  const d = Math.hypot(dx, dy) || 1;
  return { dx: dx / d, dy: dy / d, d };
}

// Grade a slingshot from the entry speed and the closest approach
// (closest approach expressed as a fraction of the ring radius).
export function gradeSlingshot(entrySpeed, closestFraction) {
  if (entrySpeed >= SLINGSHOT.perfectMinEntrySpeed
    && closestFraction >= SLINGSHOT.perfectBandMin
    && closestFraction <= SLINGSHOT.perfectBandMax) {
    return 'PERFECT';
  }
  if (entrySpeed >= SLINGSHOT.goodMinEntrySpeed && closestFraction <= SLINGSHOT.goodBandMax) {
    return 'GOOD';
  }
  return 'WIDE';
}

export function boostForGrade(grade) {
  if (grade === 'PERFECT') return SLINGSHOT.boostPerfect;
  if (grade === 'GOOD') return SLINGSHOT.boostGood;
  return SLINGSHOT.boostWide;
}

export function crystalForGrade(grade) {
  if (grade === 'PERFECT') return SLINGSHOT.crystalPerfect;
  if (grade === 'GOOD') return SLINGSHOT.crystalGood;
  return SLINGSHOT.crystalWide;
}

// A fresh slingshot tracker for one pass through one world's ring.
export function newSlingshotPass(world) {
  return {
    world,
    entrySpeed: 0,
    closest: Infinity,
    active: false,
    graded: false,
  };
}

// Update the pass while the ship is inside the ring. Returns the grade
// (or null) the moment the ship leaves the ring with a completed pass.
export function updateSlingshotPass(pass, ship, speed) {
  const d = Math.hypot(ship.x - pass.world.x, ship.y - pass.world.y);
  if (d < pass.world.ring) {
    if (!pass.active) {
      pass.active = true;
      pass.entrySpeed = speed;
      pass.closest = d;
    } else if (d < pass.closest) {
      pass.closest = d;
    }
    return null;
  }
  if (pass.active && !pass.graded) {
    pass.graded = true;
    const closestFraction = pass.closest / pass.world.ring;
    return gradeSlingshot(pass.entrySpeed, closestFraction);
  }
  return null;
}
