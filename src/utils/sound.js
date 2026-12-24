// Subtle Web Audio API holiday sound effects.
// Never autoplays; only triggered by explicit user interactions when sound is enabled.
let audioCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq, startOffset, duration, volume, type = 'sine') {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.001, volume * 0.14), now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playChime(volume = 0.5) {
  playTone(587.33, 0, 0.35, volume, 'triangle'); // D5
  playTone(739.99, 0.09, 0.4, volume, 'triangle'); // F#5
  playTone(880.0, 0.18, 0.55, volume, 'sine'); // A5
}

export function playWishSentSound(volume = 0.5) {
  playTone(523.25, 0, 0.25, volume, 'sine');
  playTone(659.25, 0.1, 0.25, volume, 'sine');
  playTone(783.99, 0.2, 0.35, volume, 'sine');
  playTone(1046.5, 0.32, 0.7, volume, 'triangle');
}

export function playGiftUnwrapSound(volume = 0.5) {
  const notes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5];
  notes.forEach((n, idx) => playTone(n, idx * 0.075, 0.65, volume * 0.85, 'triangle'));
}

export function playWheelTickSound(volume = 0.4) {
  playTone(440, 0, 0.06, volume * 0.6, 'square');
}
