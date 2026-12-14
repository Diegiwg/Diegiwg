// flappy - ASCII Flappy Bird, implemented as engine callbacks.

import { startGame } from '../engine.js';
import { fill } from '../util.js';
import { playFlap, playScore, playHit } from '../audio.js';

const BEST_KEY = 'diegiwg-flappy-best';
const W = 28;
const H = 13;
const BIRD_X = 6;
const GAP = 6;
const GRAVITY = 0.05;
const FLAP = -0.62;
const SPEED = 0.42;

let stateCtx = null;
let birdY = 6;
let velocity = 0;
let pipes = [];
let score = 0;
let best = 0;
let over = false;

function addPipe(x) {
  const gapTop = 2 + Math.floor(stateCtx.random() * (H - GAP - 4));
  pipes.push({ x, gapTop, scored: false });
}

function updateScore() {
  if (stateCtx?.ui?.score) stateCtx.ui.score.textContent = `${stateCtx.messages.score}: ${score}`;
  if (stateCtx?.ui?.best) stateCtx.ui.best.textContent = `${stateCtx.messages.best}: ${best}`;
}

function setup(ctx) {
  stateCtx = ctx;
  ctx.resetRandom();
  birdY = Math.floor(H / 2);
  velocity = 0;
  pipes = [];
  score = 0;
  over = false;
  try { best = Number(localStorage.getItem(BEST_KEY)) || 0; } catch { best = 0; }
  addPipe(W + 4);
  addPipe(W + 18);
  updateScore();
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
  ctx.ui?.notice(fill(ctx.messages.flappyOver, { score }), 4000);
}

function update(ctx) {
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
    if (BIRD_X >= left && BIRD_X <= left + 1 && (row < pipe.gapTop || row >= pipe.gapTop + GAP)) {
      crash(ctx);
      return;
    }
  }
}

function draw() {
  const lines = [];
  for (let y = 0; y < H; y += 1) {
    let line = '';
    for (let x = 0; x < W; x += 1) {
      let char = ' ';
      if (y === H - 1) char = '░';
      for (const pipe of pipes) {
        const left = Math.floor(pipe.x);
        if (x < left || x > left + 2 || y >= H - 1) continue;
        if (y < pipe.gapTop) char = y === pipe.gapTop - 1 ? '▄' : '█';
        else if (y >= pipe.gapTop + GAP) char = y === pipe.gapTop + GAP ? '▀' : '█';
      }
      if (x === BIRD_X && y === Math.round(birdY)) char = '@';
      if (char === '@') line += '<span class="fly-bird">@</span>';
      else if (char === '█' || char === '▄' || char === '▀') line += `<span class="fly-pipe">${char}</span>`;
      else if (char === '░') line += '<span class="fly-ground">░</span>';
      else line += char;
    }
    lines.push(line);
  }
  return lines.join('\n');
}

const spec = {
  name: 'flappy',
  title: 'FLAPPY',
  instructions: (ctx) => ctx.messages.gameKeysFlappy,
  fps: 17,
  setup,
  update,
  draw,
  onKey(ctx, key) {
    if (key === ' ' || key === 'arrowup' || key === 'w') {
      flap();
      return true;
    }
    return false;
  },
  onPointer() { flap(); },
  actions: [
    { id: 'flap', label: (ctx) => ctx.messages.flapLabel, run: () => flap() },
    { id: 'new', label: (ctx) => ctx.messages.newGame, run: (ctx) => setup(ctx) },
  ],
};

export default {
  name: 'flappy',
  key: 'flappy',
  aliases: ['bird'],
  run(ctx) {
    startGame(ctx, spec);
  },
};
