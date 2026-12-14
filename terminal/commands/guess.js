// guess - number guessing game, implemented as engine callbacks.

import { startGame } from '../engine.js';
import { playHint, playWin } from '../audio.js';

let target = 0;
let tries = 0;
let buffer = '';
let done = false;

function setup(ctx) {
  ctx.resetRandom();
  target = Math.floor(ctx.random() * 100) + 1;
  tries = 0;
  buffer = '';
  done = false;
  ctx.ui?.notice(ctx.messages.guessStart);
}

function draw() {
  return `&gt; ${buffer}`;
}

function submit(ctx) {
  const guess = Number(buffer);
  buffer = '';
  if (!Number.isInteger(guess) || guess < 1 || guess > 100) {
    ctx.ui?.notice(ctx.messages.guessInvalid);
    return;
  }
  tries += 1;
  if (guess === target) {
    playWin();
    done = true;
    ctx.ui?.notice(ctx.messages.guessWin.replace('{n}', String(tries)), 1800);
    setTimeout(() => ctx.ui?.exit(), 1400);
    return;
  }
  playHint();
  ctx.ui?.notice(guess > target ? ctx.messages.guessHigh : ctx.messages.guessLow);
}

const spec = {
  name: 'guess',
  title: 'GUESS',
  instructions: (ctx) => ctx.messages.gameKeysGuess,
  setup,
  draw,
  onKey(ctx, key) {
    if (done) return false;
    if (key >= '0' && key <= '9') {
      if (buffer.length < 3) buffer += key;
      return true;
    }
    if (key === 'Backspace') {
      buffer = buffer.slice(0, -1);
      return true;
    }
    if (key === 'Enter') {
      submit(ctx);
      return true;
    }
    return false;
  },
};

export default {
  name: 'guess',
  key: 'guess',
  aliases: ['adivinha'],
  run(ctx) {
    startGame(ctx, spec);
  },
};
