// guess - number guessing game. The browser input is hidden; keys drive the game.

import { escapeHTML, showNotice } from '../util.js';
import { playHint, playWin } from '../audio.js';

let state = null;
let buffer = '';
let handler = null;
let typedNode = null;

function renderBuffer() {
  if (typedNode) typedNode.textContent = buffer;
}

function restart(ctx) {
  ctx.resetRandom();
  state = { target: Math.floor(ctx.random() * 100) + 1, tries: 0 };
  buffer = '';
  renderBuffer();
  ctx.print(ctx.messages.guessStart);
}

function exit(ctx) {
  if (handler) {
    document.removeEventListener('keydown', handler);
    handler = null;
  }
  state = null;
  buffer = '';
  typedNode = null;
  ctx.leaveGame();
}

function submit(ctx) {
  const guess = Number(buffer);
  buffer = '';
  renderBuffer();
  if (!Number.isInteger(guess) || guess < 1 || guess > 100) {
    showNotice(ctx.messages.guessInvalid);
    return;
  }
  state.tries += 1;
  if (guess === state.target) {
    playWin();
    state.done = true;
    showNotice(ctx.messages.guessWin.replace('{n}', String(state.tries)), 1800);
    setTimeout(() => exit(ctx), 1400);
    return;
  }
  playHint();
  showNotice(guess > state.target ? ctx.messages.guessHigh : ctx.messages.guessLow);
}

const game = { exit };

export default {
  name: 'guess',
  key: 'guess',
  aliases: ['adivinha'],
  run(ctx) {
    if (handler) document.removeEventListener('keydown', handler);
    ctx.setMode('guess', game);
    restart(ctx);

    const node = document.createElement('div');
    node.className = 'game game-guess';
    node.innerHTML = `
      <p class="line out">${escapeHTML(ctx.messages.gameKeysGuess)}</p>
      <p class="game-input-line">&gt; <span class="game-typed"></span></p>
      <p class="game-notice" aria-live="polite"></p>`;
    typedNode = node.querySelector('.game-typed');
    ctx.printHTML(node);
    renderBuffer();

    handler = (event) => {
      if (ctx.mode !== 'guess' || !state || state.done) return;
      const key = event.key;

      if (key >= '0' && key <= '9') {
        event.preventDefault();
        if (buffer.length < 3) {
          buffer += key;
          renderBuffer();
        }
        return;
      }
      if (key === 'Backspace') {
        event.preventDefault();
        buffer = buffer.slice(0, -1);
        renderBuffer();
        return;
      }
      if (key === 'Enter') {
        event.preventDefault();
        submit(ctx);
        return;
      }
      if (key.toLowerCase() === 'r') {
        event.preventDefault();
        restart(ctx);
        return;
      }
      if (key === 'Escape' || key.toLowerCase() === 'q') {
        event.preventDefault();
        exit(ctx);
      }
    };
    document.addEventListener('keydown', handler);
  },
  exit,
};
