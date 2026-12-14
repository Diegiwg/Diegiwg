// Small shared helpers for terminal commands.

export function fill(template, vars = {}) {
  return String(template).replace(/\{(\w+)\}/g, (_, key) => vars[key] ?? '');
}

// One transient notice area per game: replaces the previous message and fades out.
export function showNotice(text, duration = 2400) {
  const element = document.querySelector('.game-notice');
  if (!element) return;
  clearTimeout(element._noticeTimer);
  element.textContent = text;
  element.classList.add('visible');
  element._noticeTimer = setTimeout(() => {
    element.classList.remove('visible');
    setTimeout(() => {
      if (!element.classList.contains('visible')) element.textContent = '';
    }, 300);
  }, duration);
}

// Hash the UTF-8 bytes of a string into a 32-bit seed (FNV-1a).
export function seedFromString(value) {
  const bytes = new TextEncoder().encode(String(value));
  let hash = 2166136261 >>> 0;
  for (const byte of bytes) {
    hash ^= byte;
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash >>> 0;
}

// Deterministic PRNG so a seed replays the same game sequence.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char]);
}
