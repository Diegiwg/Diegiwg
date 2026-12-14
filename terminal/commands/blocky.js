// blocky - Breakout with levels generated from the timestamp seed.

import { startGame } from '../engine.js';
import { fill, mulberry32 } from '../util.js';
import { playBounce, playBrick, playHit, playLevel } from '../audio.js';

const BEST_KEY = 'diegiwg-blocky-best';
const W = 32;
const H = 18;
const PADDLE_Y = H - 2;
const BASE_PADDLE = 9;
let paddleW = BASE_PADDLE;
let powerups = [];

let bricks = [];
let levelRng = null;
let paddleX = 13;
let ballX = 16;
let ballY = PADDLE_Y - 1;
let vx = 0.3;
let vy = -0.5;
let launched = false;
let over = false;
let score = 0;
let best = 0;
let lives = 3;
let level = 1;

function makeLevel(ctx) {
  levelRng = mulberry32((ctx.seed + level * 0x9E3779B9) >>> 0);
  const rows = 3 + Math.floor(levelRng() * 2);
  bricks = [];
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < 6; col += 1) {
      if (levelRng() > 0.15) bricks.push({ x: 2 + col * 5, y: 2 + row, row, alive: true });
    }
  }
  if (!bricks.length) bricks.push({ x: 14, y: 2, row: 0, alive: true });
}

function resetBall(ctx) {
  launched = false;
  paddleX = Math.floor((W - paddleW) / 2);
  ballX = paddleX + paddleW / 2;
  ballY = PADDLE_Y - 1;
  const base = (0.16 + (level - 1) * 0.04) * (ctx.speed || 1);
  vx = (levelRng() > 0.5 ? 1 : -1) * base * (0.6 + levelRng() * 0.5);
  vy = -base;
}

function spawnPowerup(ctx, brick) {
  if (levelRng() > 0.2) return;
  const roll = levelRng();
  const type = roll < 0.34 ? 'W' : (roll < 0.67 ? '♥' : 'S');
  powerups.push({ x: brick.x + 1, y: brick.y, type, dead: false });
}

function updatePowerups(ctx) {
  for (const item of powerups) {
    item.y += 0.12;
    const row = Math.floor(item.y);
    const left = Math.floor(paddleX);
    if (row === PADDLE_Y && item.x >= left && item.x < left + paddleW) {
      if (item.type === 'W') {
        paddleW = Math.min(13, paddleW + 2);
        ctx.ui?.notice(ctx.messages.powerWide);
      } else if (item.type === '♥') {
        lives = Math.min(5, lives + 1);
        ctx.ui?.notice(ctx.messages.powerLife);
      } else {
        vx *= 0.75;
        vy *= 0.75;
        ctx.ui?.notice(ctx.messages.powerSlow);
      }
      item.dead = true;
      updateStatus(ctx);
    }
    if (item.y > H) item.dead = true;
  }
  powerups = powerups.filter((item) => !item.dead);
}

function updateStatus(ctx) {
  if (ctx.ui?.score) ctx.ui.score.textContent = `${ctx.messages.score}: ${score}`;
  if (ctx.ui?.best) {
    ctx.ui.best.textContent = `Lv ${level}  ${'♥'.repeat(Math.max(0, lives))}  ${ctx.messages.best}: ${best}`;
  }
}

function setup(ctx) {
  ctx.resetRandom();
  paddleW = BASE_PADDLE;
  powerups = [];
  score = 0;
  lives = 3;
  level = 1;
  over = false;
  try { best = Number(localStorage.getItem(BEST_KEY)) || 0; } catch { best = 0; }
  makeLevel(ctx);
  resetBall(ctx);
  updateStatus(ctx);
  ctx.ui?.notice(ctx.messages.blockyLaunch);
}

function movePaddle(delta) {
  paddleX = Math.max(0, Math.min(W - paddleW, paddleX + delta));
}

function launch() {
  launched = true;
}

function update(ctx) {
  if (over) return;
  const held = ctx.ui?.held;
  const direction = (held?.has('arrowleft') || held?.has('a') ? -1 : 0)
    + (held?.has('arrowright') || held?.has('d') ? 1 : 0);
  if (direction) movePaddle(direction * 0.6);
  if (!launched) {
    ballX = paddleX + paddleW / 2;
    ballY = PADDLE_Y - 1;
    return;
  }

  ballX += vx;
  ballY += vy;

  if (ballX <= 0) { ballX = 0; vx = Math.abs(vx); playBounce(); }
  if (ballX >= W - 1) { ballX = W - 1; vx = -Math.abs(vx); playBounce(); }
  if (ballY <= 0) { ballY = 0; vy = Math.abs(vy); playBounce(); }

  if (vy > 0 && ballY >= PADDLE_Y - 1 && ballY <= PADDLE_Y
      && ballX >= paddleX && ballX <= paddleX + paddleW) {
    ballY = PADDLE_Y - 1;
    vy = -Math.abs(vy);
    const hit = (ballX - (paddleX + paddleW / 2)) / (paddleW / 2);
    vx = Math.max(-0.6, Math.min(0.6, hit * 0.6));
    playBounce();
  }

  updatePowerups(ctx);

  const bx = Math.floor(ballX);
  const by = Math.floor(ballY);
  for (const brick of bricks) {
    if (!brick.alive) continue;
    if (by === brick.y && bx >= brick.x && bx < brick.x + 4) {
      brick.alive = false;
      score += 10 * level;
      vy = -vy;
      playBrick();
      spawnPowerup(ctx, brick);
      if (score > best) {
        best = score;
        try { localStorage.setItem(BEST_KEY, String(best)); } catch { /* private mode */ }
      }
      updateStatus(ctx);
      if (bricks.every((item) => !item.alive)) {
        level += 1;
        playLevel();
        makeLevel(ctx);
        resetBall(ctx);
        updateStatus(ctx);
        ctx.ui?.notice(fill(ctx.messages.blockyLevel, { n: level }), 3000);
      }
      break;
    }
  }

  if (ballY > H) {
    lives -= 1;
    playHit();
    updateStatus(ctx);
    if (lives <= 0) {
      over = true;
      ctx.ui?.notice(fill(ctx.messages.blockyOver, { score }), 5000);
    } else {
      resetBall(ctx);
      ctx.ui?.notice(ctx.messages.blockyLaunch, 2000);
    }
  }
}

function draw() {
  const lines = [];
  for (let y = 0; y < H; y += 1) {
    let line = '';
    for (let x = 0; x < W; x += 1) {
      let char = ' ';
      let css = '';

      for (const brick of bricks) {
        if (brick.alive && y === brick.y && x >= brick.x && x < brick.x + 4) {
          char = '▓';
          css = `brick b${brick.row % 4}`;
          break;
        }
      }
      for (const item of powerups) {
        if (y === Math.floor(item.y) && x === item.x) {
          char = item.type;
          css = 'powerup';
          break;
        }
      }

      const left = Math.floor(paddleX);
      if (y === PADDLE_Y && x >= left && x < left + paddleW) {
        char = '═';
        css = 'brick-paddle';
      }
      if (y === Math.round(ballY) && x === Math.round(ballX)) {
        char = '@';
        css = 'brick-ball';
      }

      line += css ? `<span class="${css}">${char}</span>` : char;
    }
    lines.push(line);
  }
  return lines.join('\n');
}

const spec = {
  name: 'blocky',
  title: 'BLOCKY',
  instructions: (ctx) => ctx.messages.gameKeysBlocky,
  fps: 22,
  setup,
  update,
  draw,
  onKey(ctx, key) {
    if (key === 'ArrowLeft' || key === 'a') { movePaddle(-1); return true; }
    if (key === 'ArrowRight' || key === 'd') { movePaddle(1); return true; }
    if (key === ' ' || key === 'arrowup' || key === 'w') { launch(); return true; }
    return false;
  },
  actions: [
    { id: 'left', label: () => '◀', run: () => movePaddle(-2) },
    { id: 'launch', label: (ctx) => ctx.messages.launchButton, run: () => launch() },
    { id: 'right', label: () => '▶', run: () => movePaddle(2) },
  ],
};

export default {
  name: 'blocky',
  key: 'blocky',
  aliases: ['breakout', 'arkanoid'],
  run(ctx) {
    for (let i = 0; i < ctx.args.length; i += 1) {
      if (ctx.args[i] === '--speed') {
        const value = Number(ctx.args[i + 1]);
        if (!Number.isFinite(value) || value < 0.5 || value > 3) {
          ctx.print(ctx.messages.speedInvalid);
          return;
        }
        ctx.speed = Math.round(value * 10) / 10;
        i += 1;
      }
    }
    startGame(ctx, spec);
  },
};
