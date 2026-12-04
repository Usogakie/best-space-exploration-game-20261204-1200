// audio.js — synthesized WebAudio sound effects. No audio files: every
// sound is an oscillator + gain envelope built at runtime.
export function createSoundEngine() {
  const engine = { ctx: null, muted: false };
  engine.ensure = function ensureAudioContext() {
    if (!engine.ctx) {
      try { engine.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { engine.ctx = null; }
    }
    if (engine.ctx && engine.ctx.state === "suspended") engine.ctx.resume();
    return engine.ctx;
  };
  engine.toggleMute = function toggleMute() {
    engine.muted = !engine.muted;
    return engine.muted;
  };
  function blip(freq, dur, type, vol, slideTo) {
    if (engine.muted) return;
    const ctx = engine.ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    gain.gain.setValueAtTime(vol || 0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(); osc.stop(ctx.currentTime + dur);
  }
  engine.playThrustBlip = function playThrustBlip() { blip(90, 0.12, "sawtooth", 0.05, 140); };
  engine.playDiscovery = function playDiscovery() { blip(523, 0.35, "sine", 0.16, 784); setTimeout(() => blip(784, 0.4, "sine", 0.14, 1046), 120); };
  engine.playAnomaly = function playAnomaly() { blip(392, 0.5, "triangle", 0.16, 196); setTimeout(() => blip(587, 0.5, "triangle", 0.12, 880), 160); };
  engine.playScan = function playScan() { blip(1200, 0.25, "sine", 0.1, 300); };
  engine.playWarning = function playWarning() { blip(220, 0.3, "square", 0.08, 180); };
  engine.playVictory = function playVictory() {
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => blip(f, 0.5, "sine", 0.15), i * 150));
  };
  return engine;
}
