// drive - dodge traffic. Choose car or bike at start.

import { startGame } from '../engine.js';
import { fill } from '../util.js';
import { playHit, playBounce } from '../audio.js';

const W = 30;
const H = 16;
const PLAYER_Y = H - 3;

const VEHICLES = {
  car: { lanes: 3, width: 3, glyph: '▣', accel: 0.07, brake: 0.11, max: 2.2, name: 'CAR' },
  bike: { lanes: 4, width: 1, glyph: '^', accel: 0.1, brake: 0.15, max: 2.6, name: 'BIKE' },
};

let vehicle = 'car';
let speed = 1;
let distance = 0;
let obstacles = [];
let playerX = 13;
let spawnCounter = 0;
let over = false;
let best = 0;
let ctxRef = null;

function stats() {
  return VEHICLES[vehicle];
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function laneCenters(count) {
  const step = (W - 2) / Math.max(1, count - 1);
  return Array.from({ length: count }, (_, i) => 1 + Math.round(i * step));
}

function updateStatus(ctx) {
  const config = stats();
  if (ctx.ui?.score) ctx.ui.score.textContent = `${Math.floor(distance)} m`;
  if (ctx.ui?.best) {
    ctx.ui.best.textContent = `${config.name}  ${speed.toFixed(1)}x  ${ctx.messages.best}: ${best}`;
  }
}

function setup(ctx) {
  ctxRef = ctx;
  ctx.resetRandom();
  const config = stats();
  speed = 1;
  distance = 0;
  obstacles = [];
  spawnCounter = 0;
  over = false;
  playerX = laneCenters(config.lanes)[Math.floor(config.lanes / 2)] - Math.floor(config.width / 2);
  try { best = Number(localStorage.getItem(`diegiwg-drive-best-${vehicle}`)) || 0; } catch { best = 0; }
  updateStatus(ctx);
  ctx.ui?.notice(fill(ctx.messages.driveSelected, { name: config.name }));
}

function spawnObstacle(ctx) {
  const roll = ctx.random();
  const type = roll < 0.5 ? 'car' : (roll < 0.8 ? 'moto' : 'person');
  const width = type === 'car' ? 3 : (type === 'moto' ? 2 : 1);
  const x = Math.floor(ctx.random() * (W - width - 2)) + 1;
  obstacles.push({ x, y: -1, width, type });
}

function crash(ctx) {
  over = true;
  playHit();
  if (distance > best) {
    best = Math.floor(distance);
    try { localStorage.setItem(`diegiwg-drive-best-${vehicle}`, String(best)); } catch { /* private mode */ }
  }
  updateStatus(ctx);
  ctx.ui?.notice(fill(ctx.messages.driveOver, { distance: Math.floor(distance) }), 5000);
}

function update(ctx) {
  if (over) return;
  const config = stats();
  const held = ctx.ui?.held;

  const direction = (held?.has('arrowleft') || held?.has('a') ? -1 : 0)
    + (held?.has('arrowright') || held?.has('d') ? 1 : 0);
  if (direction) playerX = clamp(playerX + direction * 0.55, 1, W - config.width - 1);

  if (held?.has('arrowup') || held?.has('w')) speed = Math.min(config.max, speed + config.accel);
  if (held?.has('arrowdown') || held?.has('s')) speed = Math.max(0.35, speed - config.brake);

  distance += speed * 0.12;
  spawnCounter += speed;
  if (spawnCounter > 9 - Math.min(5, distance / 250)) {
    spawnCounter = 0;
    spawnObstacle(ctx);
  }

  for (const obstacle of obstacles) obstacle.y += speed * 0.32;
  obstacles = obstacles.filter((obstacle) => obstacle.y < H);

  for (const obstacle of obstacles) {
    if (Math.floor(obstacle.y) === PLAYER_Y
        && obstacle.x <= playerX + config.width - 1
        && obstacle.x + obstacle.width - 1 >= playerX) {
      crash(ctx);
      return;
    }
  }
  updateStatus(ctx);
}

function draw() {
  const config = stats();
  const dividers = [];
  for (let i = 1; i < config.lanes; i += 1) dividers.push(Math.round((W - 1) * i / config.lanes));

  const lines = [];
  for (let y = 0; y < H; y += 1) {
    let line = '';
    for (let x = 0; x < W; x += 1) {
      let char = ' ';
      let css = '';
      if (x === 0 || x === W - 1) {
        char = '│';
        css = 'drive-divider';
      } else if (dividers.includes(x) && y !== PLAYER_Y) {
        char = '┆';
        css = 'drive-divider';
      }

      for (const obstacle of obstacles) {
        if (y === Math.floor(obstacle.y) && x >= obstacle.x && x < obstacle.x + obstacle.width) {
          if (obstacle.type === 'car') { char = '█'; css = 'obs-car'; }
          else if (obstacle.type === 'moto') { char = '▐'; css = 'obs-moto'; }
          else { char = '☻'; css = 'obs-person'; }
          break;
        }
      }

      const left = Math.floor(playerX);
      if (y === PLAYER_Y && x >= left && x < left + config.width) {
        char = config.glyph;
        css = 'drive-player';
      }

      line += css ? `<span class="${css}">${char}</span>` : char;
    }
    lines.push(line);
  }
  return lines.join('\n');
}

function steer(delta) {
  if (over) return;
  playerX = clamp(playerX + delta, 1, W - stats().width - 1);
}

function accelerate() {
  if (over) return;
  speed = Math.min(stats().max, speed + stats().accel * 2);
  playBounce();
}

function brake() {
  if (over) return;
  speed = Math.max(0.35, speed - stats().brake * 2);
}

const spec = {
  name: 'drive',
  title: 'DRIVE',
  instructions: (ctx) => ctx.messages.gameKeysDrive,
  fps: 24,
  setup,
  update,
  draw,
  onKey(ctx, key) {
    if (key === 'arrowleft' || key === 'a') { steer(-1); return true; }
    if (key === 'arrowright' || key === 'd') { steer(1); return true; }
    if (key === 'arrowup' || key === 'w' || key === ' ') { accelerate(); return true; }
    if (key === 'arrowdown' || key === 's') { brake(); return true; }
    return false;
  },
  actions: [
    { id: 'left', label: () => '◀', run: () => steer(-1) },
    { id: 'accel', label: (ctx) => ctx.messages.accelButton, run: () => accelerate() },
    { id: 'brake', label: (ctx) => ctx.messages.brakeButton, run: () => brake() },
    { id: 'right', label: () => '▶', run: () => steer(1) },
  ],
};

export default {
  name: 'drive',
  key: 'drive',
  aliases: ['racer', 'traffic'],
  async run(ctx) {
    let choice = null;
    if (ctx.args.includes('--bike')) choice = 'bike';
    else if (ctx.args.includes('--car')) choice = 'car';

    if (!choice) {
      ctx.print(ctx.messages.driveChoose, 'line out ascii-out');
      await new Promise((resolve) => {
        const handler = (event) => {
          const key = event.key.toLowerCase();
          if (key !== '1' && key !== '2') return;
          event.preventDefault();
          document.removeEventListener('keydown', handler);
          choice = key === '1' ? 'car' : 'bike';
          resolve();
        };
        document.addEventListener('keydown', handler);
      });
      ctx.clear();
    }

    vehicle = choice;
    startGame(ctx, spec);
  },
};
