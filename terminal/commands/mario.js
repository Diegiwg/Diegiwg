// mario - side-scrolling platformer with levels generated from the seed.

import { startGame } from '../engine.js';
import { fill, mulberry32 } from '../util.js';
import { playJump, playCoin, playStomp, playHurt, playClear } from '../audio.js';

const W = 40;
const H = 16;
const SPRITE = [' ^ ', '/M\\'];

let level = 1;
let score = 0;
let lives = 3;
let coins = 0;
let map = [];
let mapW = 0;
let px = 2;
let py = H - 4;
let vy = 0;
let onGround = true;
let enemies = [];
let invuln = 0;
let over = false;

function solid(x, y) {
  if (y < 0 || y >= H || x < 0 || x >= mapW) return false;
  return map[y][x] === '#' || map[y][x] === '-';
}

function columns() {
  const left = Math.floor(px);
  return [left, left + 1, left + 2];
}

function updateStatus(ctx) {
  if (ctx.ui?.score) ctx.ui.score.textContent = `${ctx.messages.score}: ${score}`;
  if (ctx.ui?.best) {
    ctx.ui.best.textContent = `Lv ${level}  ${'♥'.repeat(Math.max(0, lives))}  ${ctx.messages.best}: ${coins}`;
  }
}

function makeLevel(ctx) {
  const rng = mulberry32((ctx.seed + level * 0x9E3779B9) >>> 0);
  mapW = Math.min(110, 70 + level * 8);
  map = Array.from({ length: H }, () => Array(mapW).fill(' '));

  for (let x = 0; x < mapW; x += 1) {
    map[H - 1][x] = '#';
    map[H - 2][x] = '#';
  }

  const gaps = 2 + Math.floor(level / 2);
  for (let g = 0; g < gaps; g += 1) {
    const start = 14 + Math.floor(rng() * (mapW - 32));
    const width = 3 + Math.floor(rng() * 2);
    for (let x = start; x < start + width && x < mapW - 5; x += 1) {
      map[H - 1][x] = ' ';
      map[H - 2][x] = ' ';
    }
  }

  const platforms = 3 + level;
  for (let p = 0; p < platforms; p += 1) {
    const y = H - 6 - Math.floor(rng() * 4);
    const x = 6 + Math.floor(rng() * (mapW - 18));
    const length = 4 + Math.floor(rng() * 5);
    for (let i = 0; i < length && x + i < mapW; i += 1) map[y][x + i] = '-';
    if (rng() > 0.35 && y > 1) map[y - 1][x + 1] = 'o';
  }

  for (let x = 8; x < mapW - 7; x += 3 + Math.floor(rng() * 3)) {
    if (map[H - 3][x] === ' ') map[H - 3][x] = 'o';
  }

  enemies = [];
  for (let i = 0; i < 2 + level; i += 1) {
    const x = 16 + Math.floor(rng() * (mapW - 28));
    enemies.push({ x, y: H - 3, dir: rng() > 0.5 ? 1 : -1, dead: false });
  }

  map[H - 3][mapW - 3] = 'F';
  map[H - 2][mapW - 3] = '#';

  px = 2;
  py = H - 4;
  vy = 0;
  onGround = true;
  invuln = 0;
}

function setup(ctx) {
  ctx.resetRandom();
  level = 1;
  score = 0;
  lives = 3;
  coins = 0;
  over = false;
  makeLevel(ctx);
  updateStatus(ctx);
}

function hurt(ctx, reason) {
  if (invuln > 0) return;
  lives -= 1;
  invuln = 20;
  playHurt();
  if (lives <= 0) {
    over = true;
    ctx.ui?.notice(fill(ctx.messages.marioOver, { score }), 5000);
  } else {
    ctx.ui?.notice(fill(ctx.messages.marioHurt, { n: lives }), 2000);
    px = 2;
    py = H - 4;
    vy = 0;
    void reason;
  }
  updateStatus(ctx);
}

function clearLevel(ctx) {
  level += 1;
  playClear();
  makeLevel(ctx);
  updateStatus(ctx);
  ctx.ui?.notice(fill(ctx.messages.marioClear, { n: level }), 3000);
}

function update(ctx) {
  if (over) return;
  const held = ctx.ui?.held;
  const direction = (held?.has('arrowleft') || held?.has('a') ? -1 : 0)
    + (held?.has('arrowright') || held?.has('d') ? 1 : 0);
  px = Math.max(0, Math.min(mapW - 3, px + direction * 0.4));
  if (invuln > 0) invuln -= 1;

  onGround = false;
  vy += 0.3;
  py += vy;

  const cols = columns();
  if (vy > 0) {
    const feet = Math.floor(py + 2);
    for (const c of cols) {
      if (solid(c, feet)) {
        py = feet - 2;
        vy = 0;
        onGround = true;
        break;
      }
    }
  } else if (vy < 0) {
    const head = Math.floor(py);
    for (const c of cols) {
      if (solid(c, head)) {
        py = head + 2;
        vy = 0;
        break;
      }
    }
  }

  if (py >= H) {
    hurt(ctx, 'fall');
    return;
  }

  for (const enemy of enemies) {
    if (enemy.dead) continue;
    const next = Math.floor(enemy.x + enemy.dir);
    if (!solid(next, H - 2) || solid(next, H - 3)) enemy.dir *= -1;
    enemy.x = Math.max(0, Math.min(mapW - 1, enemy.x + enemy.dir * 0.1));

    const ex = Math.floor(enemy.x);
    const row = Math.floor(py);
    if (ex >= cols[0] - 1 && ex <= cols[2] && Math.floor(enemy.y) >= row && Math.floor(enemy.y) <= row + 1) {
      if (vy > 0 && row + 1 <= Math.floor(enemy.y) + 1) {
        enemy.dead = true;
        vy = -1.6;
        score += 20;
        playStomp();
        updateStatus(ctx);
      } else {
        hurt(ctx, 'enemy');
        return;
      }
    }
  }

  for (const c of cols) {
    for (let r = Math.floor(py); r <= Math.floor(py) + 1; r += 1) {
      if (r >= 0 && r < H && map[r][c] === 'o') {
        map[r][c] = ' ';
        coins += 1;
        score += 10;
        playCoin();
        updateStatus(ctx);
      }
    }
  }

  if (map[Math.floor(py) + 1]?.[Math.floor(px) + 1] === 'F') clearLevel(ctx);
}

function draw() {
  const camX = Math.max(0, Math.min(mapW - W, Math.floor(px) - 14));
  const lines = [];

  for (let y = 0; y < H; y += 1) {
    let line = '';
    for (let sx = 0; sx < W; sx += 1) {
      const x = camX + sx;
      const tile = map[y]?.[x] || ' ';
      let char = ' ';
      let css = '';

      if (tile === '#') { char = '█'; css = 'mario-ground'; }
      else if (tile === '-') { char = '▀'; css = 'mario-platform'; }
      else if (tile === 'o') { char = '●'; css = 'mario-coin'; }
      else if (tile === 'F') { char = '⚑'; css = 'mario-flag'; }

      for (const enemy of enemies) {
        if (!enemy.dead && y === Math.floor(enemy.y) && x === Math.floor(enemy.x)) {
          char = 'g';
          css = 'mario-enemy';
          break;
        }
      }

      const spriteRow = y - Math.floor(py);
      const offset = sx - (Math.floor(px) - camX);
      if (spriteRow >= 0 && spriteRow < SPRITE.length && offset >= 0 && offset < 3) {
        char = SPRITE[spriteRow][offset] || ' ';
        css = 'mario-player';
      }

      line += css ? `<span class="${css}">${char}</span>` : char;
    }
    lines.push(line);
  }
  return lines.join('\n');
}

function jump() {
  if (over || !onGround) return;
  vy = -4.6;
  onGround = false;
  playJump();
}

const spec = {
  name: 'mario',
  title: 'MARIO',
  instructions: (ctx) => ctx.messages.gameKeysMario,
  dpad: true,
  onPad(ctx, dir) {
    if (dir === 'up') jump();
    if (dir === 'left') px = Math.max(0, px - 1);
    if (dir === 'right') px = Math.min(mapW - 3, px + 1);
  },
  onKey(ctx, key) {
    if (key === 'arrowleft' || key === 'a') {
      px = Math.max(0, px - 1);
      return true;
    }
    if (key === 'arrowright' || key === 'd') {
      px = Math.min(mapW - 3, px + 1);
      return true;
    }
    if (key === ' ' || key === 'arrowup' || key === 'w') {
      jump();
      return true;
    }
    return false;
  },
  actions: [
    { id: 'jump', label: (ctx) => ctx.messages.jumpButton, run: () => jump() },
  ],
  fps: 30,
  setup,
  update,
  draw,
};

export default {
  name: 'mario',
  key: 'mario',
  aliases: ['platformer', 'plumber'],
  run(ctx) {
    startGame(ctx, spec);
  },
};
