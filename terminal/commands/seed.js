// seed - deterministic PRNG for repeatable games: seed 12345

import { mulberry32 } from '../util.js';

export default {
  name: 'seed',
  key: 'seed',
  run(ctx) {
    const value = Number(ctx.args[0]);
    if (!Number.isFinite(value)) {
      ctx.print(ctx.messages.seedInvalid);
      return;
    }
    const seed = Math.floor(value) >>> 0;
    ctx.seed = seed;
    ctx.rng = mulberry32(seed);
    ctx.print(ctx.messages.seedSet.replace('{seed}', String(seed)));
  },
};
