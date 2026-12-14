// Tiny chiptune-style sound effects. No audio files, no dependencies.
// The context is created lazily, on the first key press (user gesture).

let context = null;
let muted = false;

function getContext() {
  if (!context) {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return null;
    context = new Audio();
  }
  if (context.state === 'suspended') context.resume();
  return context;
}

export function tone(frequency, duration = 0.08, type = 'square', volume = 0.03) {
  if (muted) return;
  const audio = getContext();
  if (!audio) return;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(volume, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + duration);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start();
  oscillator.stop(audio.currentTime + duration);
}

export function playMove() { tone(200, 0.035, 'square', 0.018); }
export function playMerge() { tone(480, 0.09, 'square', 0.035); }
export function playHint() { tone(300, 0.06, 'triangle', 0.03); }
export function playWin() {
  tone(660, 0.14, 'triangle', 0.05);
  setTimeout(() => tone(880, 0.2, 'triangle', 0.05), 130);
}
export function playOver() { tone(160, 0.3, 'sawtooth', 0.04); }
export function playFlap() { tone(620, 0.045, 'triangle', 0.025); }
export function playScore() { tone(900, 0.07, 'square', 0.03); }
export function playHit() { tone(110, 0.28, 'sawtooth', 0.045); }
export function playBounce() { tone(260, 0.04, 'square', 0.02); }
export function playBrick() { tone(560, 0.05, 'square', 0.028); }
export function playLevel() {
  tone(520, 0.1, 'triangle', 0.04);
  setTimeout(() => tone(780, 0.14, 'triangle', 0.04), 100);
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}
