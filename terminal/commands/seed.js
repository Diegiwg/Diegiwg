// seed - deterministic PRNG. Without args, seed from the current time.
// Accepts a number or any string (hashed from its UTF-8 bytes).

import { mulberry32, seedFromString } from '../util.js';

export default {
  name: 'seed',
  key: 'seed',
  run(ctx) {
    const raw = ctx.args[0];
    let seed;
    let label;

    if (!raw) {
      seed = Date.now() >>> 0;
      label = String(seed);
    } else {
      const numeric = Number(raw);
      const isNumber = Number.isFinite(numeric);
      seed = isNumber ? Math.floor(numeric) >>> 0 : seedFromString(raw);
      label = isNumber ? String(seed) : raw;
    }

    ctx.seed = seed;
    ctx.rng = mulberry32(seed);
    ctx.print(ctx.messages.seedSet.replace('{seed}', label));
  },
};
