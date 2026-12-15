// drive - dodge traffic. Cars and bikes drawn as multi-row ASCII sprites.

import { startGame } from '../engine.js';
import { fill } from '../util.js';
import { playHit, playBounce } from '../audio.js';

const W = 40;
const H = 22;
const PLAYER_Y = H - 3;

const CAR_SPRITE = [' /█\\ ', '[███]', ' o o '];
const BIKE_SPRITE = [' ^ ', '[o]', ' | '];

const VEHICLES = {
  car: {
    lanes: 3, width: 5, sprite: CAR_SPRITE,
    accel: 0.07, brake: 0.11, max: 2.2, name: 'CAR',
  },
  bike: {
    lanes: 4, width: 3, sprite: BIKE_SPRITE,
    accel: 0.1, brake: 0.15, max: 2.6, name: 'BIKE',
  },
};

const TRAFFIC = {
  car: { width: 5, glyph: '█████', css: 'obs-car' },
  moto: { width: 3, glyph: '▐▐▐', css: 'obs-moto' },
  person: { width: 1, glyph: '☻', css: 'obs-person' },
};

let vehicle = 'car';
let speed = 1;
let distance = 0;
let obstacles = [];
let playerX = 17;
let spawnCounter = 0;
let over = false;
let best = 0;

function config() {
  return VEHICLES[vehicle];
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function laneCenters(count, objectWidth) {
  const usable = W - objectWidth - 2;
  const step = count > 1 ? usable / (count - 1) : 0;
  return Array.from({ length: count }, (_, i) => 1 + Math.round(i * step));
}

function updateStatus(ctx) {
  const current = config();
  if (ctx.ui?.score) ctx.ui.score.textContent = `${Math.floor(distance)} m`;
  if (ctx.ui?.best) {
    ctx.ui.best.textContent = `${current.name}  ${speed.toFixed(1)}x  ${ctx.messages.best}: ${best}`;
  }
}

function setup(ctx) {
  ctx.resetRandom();
  const current = config();
  speed = 1;
  distance = 0;
  obstacles = [];
  spawnCounter = 0;
  over = false;
  const centers = laneCenters(current.lanes, current.width);
  playerX = centers[Math.floor(current.lanes / 2)] - Math.floor(current.width / 2);
  try { best = Number(localStorage.getItem(`diegiwg-drive-best-${vehicle}`)) || 0; } catch { best = 0; }
  updateStatus(ctx);
  ctx.ui?.notice(fill(ctx.messages.driveSelected, { name: current.name }));
}

function spawnObstacle(ctx) {
  const current = config();
  const roll = ctx.random();
  const type = roll < 0.5 ? 'car' : (roll < 0.8 ? 'moto' : 'person');
  const traffic = TRAFFIC[type];
  const centers = laneCenters(current.lanes, traffic.width);
  const lane = centers[Math.floor(ctx.random() * centers.length)];
  obstacles.push({ x: clamp(lane, 0, W - traffic.width), y: -1, type });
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
  const current = config();
  const held = ctx.ui?.held;

  const direction = (held?.has('arrowleft') || held?.has('a') ? -1 : 0)
    + (held?.has('arrowright') || held?.has('d') ? 1 : 0);
  if (direction) playerX = clamp(playerX + direction * 0.7, 0, W - current.width);

  if (held?.has('arrowup') || held?.has('w')) speed = Math.min(current.max, speed + current.accel);
  if (held?.has('arrowdown') || held?.has('s')) speed = Math.max(0.35, speed - current.brake);

  distance += speed * 0.12;
  spawnCounter += speed;
  if (spawnCounter > 9 - Math.min(5, distance / 250)) {
    spawnCounter = 0;
    spawnObstacle(ctx);
  }

  for (const obstacle of obstacles) obstacle.y += speed * 0.4;
  obstacles = obstacles.filter((obstacle) => obstacle.y < H);

  for (const obstacle of obstacles) {
    const traffic = TRAFFIC[obstacle.type];
    const row = Math.floor(obstacle.y);
    if (row < PLAYER_Y - 2 || row > PLAYER_Y) continue;
    if (obstacle.x <= playerX + current.width - 1 && obstacle.x + traffic.width - 1 >= playerX) {
      crash(ctx);
      return;
    }
  }
  updateStatus(ctx);
}

function draw() {
  const current = config();
  const dividers = [];
  for (let i = 1; i < current.lanes; i += 1) {
    dividers.push(Math.round((W - 1) * i / current.lanes));
  }

  const lines = [];
  for (let y = 0; y < H; y += 1) {
    let line = '';
    for (let x = 0; x < W; x += 1) {
      let char = ' ';
      let css = '';
      if (x === 0 || x === W - 1) {
        char = '│';
        css = 'drive-divider';
      } else if (dividers.includes(x) && y < PLAYER_Y - 2) {
        char = '┆';
        css = 'drive-divider';
      }

      for (const obstacle of obstacles) {
        if (y === Math.floor(obstacle.y) && x >= obstacle.x && x < obstacle.x + TRAFFIC[obstacle.type].width) {
          char = TRAFFIC[obstacle.type].glyph[x - obstacle.x];
          css = TRAFFIC[obstacle.type].css;
          break;
        }
      }

      const spriteRow = y - (PLAYER_Y - 2);
      if (spriteRow >= 0 && spriteRow < current.sprite.length) {
        const offset = x - Math.floor(playerX);
        if (offset >= 0 && offset < current.width) {
          char = current.sprite[spriteRow][offset] || ' ';
          css = 'drive-player';
        }
      }

      line += css ? `<span class="${css}">${char}</span>` : char;
    }
    lines.push(line);
  }
  return lines.join('\n');
}

function steer(delta) {
  if (over) return;
  playerX = clamp(playerX + delta, 0, W - config().width);
}

function accelerate() {
  if (over) return;
  speed = Math.min(config().max, speed + config().accel * 2);
  playBounce();
}

function brake() {
  if (over) return;
  speed = Math.max(0.35, speed - config().brake * 2);
}

const spec = {
  name: 'drive',
  title: 'DRIVE',
  instructions: (ctx) => ctx.messages.gameKeysDrive,
  dpad: true,
  onPad(ctx, dir) {
    if (dir === 'left') steer(-1);
    if (dir === 'right') steer(1);
    if (dir === 'up') accelerate();
    if (dir === 'down') brake();
  },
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
