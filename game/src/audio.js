// SLINGSHOT THE VEIL — audio.js
// Synthesized WebAudio: every sound is built from oscillators, no audio
// files, no network. The audio context is created lazily on the first user
// gesture (or the first explicit enable), so a headless render stays silent
// and error-free.

export function newAudio() {
  return { ctx: null, master: null, enabled: false, thrustNodes: null };
}

export function enableAudio(audio) {
  if (audio.enabled) return;
  try {
    const Ctx = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctx) return;
    audio.ctx = new Ctx();
    audio.master = audio.ctx.createGain();
    audio.master.gain.value = 0.22;
    audio.master.connect(audio.ctx.destination);
    audio.enabled = true;
  } catch {
    audio.enabled = false;
  }
}

function tone(audio, freq, dur, type, vol, slideTo) {
  if (!audio.enabled || !audio.ctx) return;
  try {
    const t = audio.ctx.currentTime;
    const osc = audio.ctx.createOscillator();
    const gain = audio.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(audio.master);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  } catch {
    // Sound is garnish; a failure must never break the game.
  }
}

// A short thrust rumble while the engines burn.
export function playThrust(audio, on) {
  if (!audio.enabled || !audio.ctx) return;
  try {
    if (on && !audio.thrustNodes) {
      const osc = audio.ctx.createOscillator();
      const gain = audio.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = 70;
      gain.gain.value = 0.05;
      osc.connect(gain);
      gain.connect(audio.master);
      osc.start();
      audio.thrustNodes = { osc, gain };
    } else if (!on && audio.thrustNodes) {
      audio.thrustNodes.gain.gain.setValueAtTime(0.0001, audio.ctx.currentTime);
      audio.thrustNodes.osc.stop(audio.ctx.currentTime + 0.1);
      audio.thrustNodes = null;
    }
  } catch {
    audio.thrustNodes = null;
  }
}

// The slingshot whoosh: a rising sweep, higher for a PERFECT grade.
export function playSlingshotWhoosh(audio, grade) {
  const base = grade === 'PERFECT' ? 520 : grade === 'GOOD' ? 380 : 260;
  tone(audio, base, 0.7, 'sine', 0.35, base * 2.6);
  tone(audio, base / 2, 0.5, 'triangle', 0.2, base * 1.8);
}

// The E scan ping: a sonar-like blip.
export function playScanPing(audio) {
  tone(audio, 880, 0.5, 'sine', 0.3, 220);
  tone(audio, 1320, 0.35, 'sine', 0.15, 440);
}

// The discovery chime: two bright notes when something new is found.
export function playDiscoveryChime(audio) {
  tone(audio, 660, 0.25, 'sine', 0.28);
  setTimeout(() => tone(audio, 990, 0.4, 'sine', 0.28), 140);
}

// A low storm warning drone when the front gets close.
export function playStormWarning(audio) {
  tone(audio, 110, 1.2, 'sawtooth', 0.18, 55);
}
