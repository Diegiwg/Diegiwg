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

export function tone(frequency, duration = 0.08, type = 'square', volume = 0.06) {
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

export function playMove() { tone(200, 0.04, 'square', 0.04); }
export function playMerge() { tone(480, 0.1, 'square', 0.07); }
export function playHint() { tone(300, 0.07, 'triangle', 0.07); }
export function playWin() {
  tone(660, 0.15, 'triangle', 0.08);
  setTimeout(() => tone(880, 0.2, 'triangle', 0.08), 130);
}
export function playOver() { tone(160, 0.3, 'sawtooth', 0.08); }
export function playFlap() { tone(620, 0.06, 'triangle', 0.06); }
export function playScore() { tone(900, 0.08, 'square', 0.07); }
export function playHit() { tone(110, 0.3, 'sawtooth', 0.08); }
export function playBounce() { tone(260, 0.05, 'square', 0.05); }
export function playBrick() { tone(560, 0.06, 'square', 0.07); }
export function playLevel() {
  tone(520, 0.12, 'triangle', 0.07);
  setTimeout(() => tone(780, 0.16, 'triangle', 0.07), 100);
}
export function playStart() {
  tone(440, 0.08, 'triangle', 0.05);
  setTimeout(() => tone(660, 0.1, 'triangle', 0.05), 90);
}
export function playJump() { tone(520, 0.09, 'square', 0.05); }
export function playCoin() { tone(880, 0.06, 'square', 0.05); }
export function playStomp() { tone(180, 0.07, 'sawtooth', 0.06); }
export function playHurt() { tone(140, 0.25, 'sawtooth', 0.07); }
export function playClear() {
  tone(520, 0.1, 'triangle', 0.06);
  setTimeout(() => tone(660, 0.1, 'triangle', 0.06), 100);
  setTimeout(() => tone(880, 0.16, 'triangle', 0.06), 200);
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}
