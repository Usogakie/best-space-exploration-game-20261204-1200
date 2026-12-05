// SLINGSHOT THE VEIL — crew.js
// The 15 crew feats: named achievements with unlock conditions, checked
// every frame against the expedition state. Unlocking one writes a line
// to the Discovery Log and plays the discovery chime.

import { FEATS } from './config.js';

export function newFeatState() {
  return { unlocked: new Set(), justUnlocked: [] };
}

// Check every feat against the current expedition. Returns the feats
// unlocked by this call (so the caller can announce them once).
export function checkFeats(feats, ctx) {
  const newly = [];
  const has = (id) => feats.unlocked.has(id);
  const unlock = (id) => {
    if (!has(id)) {
      feats.unlocked.add(id);
      const def = FEATS.find((f) => f.id === id);
      if (def) newly.push(def);
    }
  };

  if (ctx.chain.total >= 1) unlock('first-slingshot');
  if (ctx.chain.grades.includes('PERFECT')) unlock('perfect-slingshot');
  if (ctx.chain.bestStreak >= 3) unlock('perfect-chain');
  if (ctx.chain.total >= 5) unlock('five-slingshots');
  if (ctx.chain.total >= 10) unlock('ten-slingshots');
  if (ctx.survey.surveyed.size >= 1) unlock('first-survey');
  if (ctx.survey.surveyed.size >= 9) unlock('half-charted');
  if (ctx.survey.surveyed.size >= 18) unlock('all-charted');
  if (ctx.survey.anomaliesScanned.size >= 1) unlock('first-anomaly');
  if (ctx.survey.anomaliesScanned.size >= 8) unlock('all-anomalies');
  if (ctx.survey.fragments.length >= 1) unlock('first-fragment');
  if (ctx.survey.fragments.length >= 6) unlock('meridian-heir');
  if (ctx.nearStormEscape) unlock('storm-runner');
  if (ctx.finished && ctx.ship.fuel > 60) unlock('fuel-saver');
  if (ctx.finished && ctx.won) unlock('home-in-time');

  feats.justUnlocked = newly;
  return newly;
}

export function featById(id) {
  return FEATS.find((f) => f.id === id) ?? null;
}

export function featsUnlockedCount(feats) {
  return feats.unlocked.size;
}
