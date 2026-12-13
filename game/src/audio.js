// Tiny WebAudio synth: card snaps, coin clinks, page burns. No audio files.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (!ctx) {
    if (typeof window === 'undefined') return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, slideTo) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  const now = ac.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
  amp.gain.setValueAtTime(gain, now);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

export const sfx = {
  card() { tone(700, 0.07, 'triangle', 0.05, 1100); },
  hit() { tone(160, 0.14, 'sawtooth', 0.07, 70); },
  block() { tone(300, 0.12, 'square', 0.04, 220); },
  coin() { tone(1320, 0.12, 'sine', 0.06); setTimeout(() => tone(1760, 0.16, 'sine', 0.05), 70); },
  hurt() { tone(220, 0.3, 'sawtooth', 0.08, 80); },
  poison() { tone(500, 0.25, 'sine', 0.05, 240); },
  reward() { [659, 784, 988].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'sine', 0.07), i * 110)); },
  victory() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.6, 'sine', 0.08), i * 150)); },
  defeat() { tone(392, 1, 'sine', 0.08, 110); },
};
