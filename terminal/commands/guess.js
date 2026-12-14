// guess - number guessing game. Any number typed while active is a guess.

import { fill } from '../util.js';

let state = null;

function exit(ctx) {
  state = null;
  ctx.setMode(null, null);
  ctx.print(ctx.messages.backToShell);
}

const game = {
  onInput(ctx, value) {
    if (!state) return;
    const guess = Number(value);
    if (!Number.isInteger(guess) || guess < 1 || guess > 100) {
      ctx.print(ctx.messages.guessInvalid);
      return;
    }
    state.tries += 1;
    if (guess === state.target) {
      ctx.print(fill(ctx.messages.guessWin, { n: state.tries }));
      exit(ctx);
      return;
    }
    ctx.print(guess > state.target ? ctx.messages.guessHigh : ctx.messages.guessLow);
  },
  exit,
};

export default {
  name: 'guess',
  key: 'guess',
  aliases: ['adivinha'],
  run(ctx) {
    state = { target: Math.floor(Math.random() * 100) + 1, tries: 0 };
    ctx.setMode('guess', game);
    ctx.print(ctx.messages.guessStart);
  },
  onInput: game.onInput,
  exit,
};
