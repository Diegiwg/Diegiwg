// flappy - tiny ASCII Flappy Bird inside the terminal.

import { escapeHTML, fill, showNotice } from '../util.js';
import { playFlap, playScore, playHit, isMuted, toggleMute } from '../audio.js';

const BEST_KEY = 'diegiwg-flappy-best';
const W = 28;
const H = 13;
const BIRD_X = 6;
const GAP = 4;
const GRAVITY = 0.09;
const FLAP = -1.15;
const SPEED = 0.55;

let node = null;
let boardNode = null;
let scoreNode = null;
let bestNode = null;
let timer = null;
let handler = null;
let ctxRef = null;
let birdY = 6;
let velocity = 0;
let pipes = [];
let score = 0;
let best = 0;
let over = false;

function addPipe(x) {
  const gapTop = 2 + Math.floor(ctxRef.random() * (H - GAP - 4));
  pipes.push({ x, gapTop, scored: false });
}

function updateScore() {
  if (scoreNode) scoreNode.textContent = `${ctxRef.messages.score}: ${score}`;
  if (bestNode) bestNode.textContent = `${ctxRef.messages.best}: ${best}`;
}

function reset(ctx) {
  ctx.resetRandom();
  ctxRef = ctx;
  birdY = Math.floor(H / 2);
  velocity = 0;
  pipes = [];
  score = 0;
  over = false;
  try { best = Number(localStorage.getItem(BEST_KEY)) || 0; } catch { best = 0; }
  addPipe(W + 2);
  addPipe(W + 14);
  updateScore();
  render();
}

function flap() {
  if (over) return;
  velocity = FLAP;
  playFlap();
}

function crash(ctx) {
  over = true;
  playHit();
  if (score > best) {
    best = score;
    try { localStorage.setItem(BEST_KEY, String(best)); } catch { /* private mode */ }
  }
  updateScore();
  render();
  showNotice(fill(ctx.messages.flappyOver, { score }), 4000);
  clearInterval(timer);
  timer = null;
}

function tick(ctx) {
  if (over) return;
  velocity += GRAVITY;
  birdY += velocity;

  for (const pipe of pipes) {
    pipe.x -= SPEED;
    if (!pipe.scored && pipe.x + 2 < BIRD_X) {
      pipe.scored = true;
      score += 1;
      playScore();
      updateScore();
    }
  }
  while (pipes.length && pipes[0].x < -3) pipes.shift();
  const last = pipes[pipes.length - 1];
  if (!last || last.x < W - 10) addPipe(W + 2);

  const row = Math.round(birdY);
  if (row <= 0 || row >= H - 1) {
    crash(ctx);
    return;
  }
  for (const pipe of pipes) {
    const left = Math.floor(pipe.x);
    if (BIRD_X >= left && BIRD_X <= left + 2) {
      if (row < pipe.gapTop || row >= pipe.gapTop + GAP) {
        crash(ctx);
        return;
      }
    }
  }
  render();
}

function cellHTML(char) {
  if (char === '@') return '<span class="fly-bird">@</span>';
  if (char === '█') return '<span class="fly-pipe">█</span>';
  if (char === '░') return '<span class="fly-ground">░</span>';
  return char;
}

function render() {
  if (!boardNode) return;
  const lines = [];
  for (let y = 0; y < H; y += 1) {
    let line = '';
    for (let x = 0; x < W; x += 1) {
      let char = ' ';
      if (y === 0) char = '─';
      else if (y === H - 1) char = '░';
      for (const pipe of pipes) {
        const left = Math.floor(pipe.x);
        if (x >= left && x <= left + 2 && (y < pipe.gapTop || y >= pipe.gapTop + GAP)) {
          char = '█';
        }
      }
      if (x === BIRD_X && y === Math.round(birdY)) char = '@';
      line += cellHTML(char);
    }
    lines.push(line);
  }
  boardNode.innerHTML = lines.join('\n');
}

function toggleSound(ctx) {
  const muted = toggleMute();
  const label = muted ? ctx.messages.soundOff : ctx.messages.soundOn;
  const button = node?.querySelector('.sound-toggle');
  if (button) button.textContent = label;
  showNotice(label);
}

function handleAction(action, ctx) {
  if (action === 'flap') flap();
  if (action === 'new') reset(ctx);
  if (action === 'sound') toggleSound(ctx);
  if (action === 'exit') exit(ctx);
}

function buildNode(ctx) {
  const element = document.createElement('div');
  element.className = 'game game-flappy';
  element.innerHTML = `
    <div class="game-head">
      <span class="game-title">FLAPPY</span>
      <span class="game-score"></span>
      <span class="game-best"></span>
    </div>
    <p class="line out">${escapeHTML(ctx.messages.gameKeysFlappy)}</p>
    <pre class="game-board flappy-board" aria-label="Flappy Bird board"></pre>
    <div class="game-controls">
      <button type="button" data-action="flap">${escapeHTML(ctx.messages.flapLabel)}</button>
      <button type="button" data-action="new">${escapeHTML(ctx.messages.newGame)}</button>
      <button type="button" data-action="sound" class="sound-toggle">${escapeHTML(isMuted() ? ctx.messages.soundOff : ctx.messages.soundOn)}</button>
      <button type="button" data-action="exit">${escapeHTML(ctx.messages.exitGame)}</button>
    </div>
    <p class="game-notice" aria-live="polite"></p>`;

  element.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (button) {
      handleAction(button.dataset.action, ctxRef);
      return;
    }
    flap();
  });
  return element;
}

function exit(ctx) {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
  if (handler) {
    document.removeEventListener('keydown', handler);
    handler = null;
  }
  if (node) {
    node.remove();
    node = null;
  }
  ctx.leaveGame();
}

function onInput(ctx, value) {
  const key = value.toLowerCase();
  if (key === 'new' || key === 'r') reset(ctx);
}

const game = { onInput, exit };

export default {
  name: 'flappy',
  key: 'flappy',
  aliases: ['bird'],
  run(ctx) {
    if (node) exit(ctx);
    document.querySelector('.page')?.classList.add('terminal-focused');
    const expand = document.getElementById('term-expand');
    if (expand) {
      expand.textContent = '[ min ]';
      expand.title = ctx.messages.restoreTerminal;
      expand.setAttribute('aria-label', ctx.messages.restoreTerminal);
    }
    ctxRef = ctx;
    ctx.setMode('flappy', game);
    node = buildNode(ctx);
    boardNode = node.querySelector('.flappy-board');
    scoreNode = node.querySelector('.game-score');
    bestNode = node.querySelector('.game-best');
    ctx.printHTML(node);
    reset(ctx);

    handler = (event) => {
      if (ctx.mode !== 'flappy') return;
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      if (key === ' ' || key === 'ArrowUp' || key === 'w') {
        event.preventDefault();
        flap();
        return;
      }
      if (key === 'r') {
        event.preventDefault();
        reset(ctx);
        return;
      }
      if (key === 'm') {
        event.preventDefault();
        toggleSound(ctx);
        return;
      }
      if (key === 'Escape' || key === 'q') {
        event.preventDefault();
        exit(ctx);
      }
    };
    document.addEventListener('keydown', handler);
    timer = setInterval(() => tick(ctx), 60);
    document.getElementById('terminal-body')?.focus();
  },
  onInput,
  exit,
};
