// 2048 - ASCII board, now implemented as engine callbacks.

import { fill, mulberry32, seedFromString } from '../util.js';
import { startGame } from '../engine.js';
import { playMove, playMerge, playWin, playOver } from '../audio.js';

const BEST_KEY = 'diegiwg-2048-best';

let rows = 4;
let cols = 4;
let board = [];
let score = 0;
let best = 0;
let won = false;
let over = false;
let options = { rows: 4, cols: 4 };

function bestKey() {
  return `${BEST_KEY}-${rows}x${cols}`;
}

function updateScore(ctx) {
  if (ctx.ui?.score) ctx.ui.score.textContent = `${ctx.messages.score}: ${score}`;
  if (ctx.ui?.best) ctx.ui.best.textContent = `${ctx.messages.best}: ${best}`;
}

function spawn(ctx) {
  const empty = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) if (board[r][c] === 0) empty.push([r, c]);
  }
  if (!empty.length) return;
  const [r, c] = empty[Math.floor(ctx.random() * empty.length)];
  board[r][c] = ctx.random() < 0.9 ? 2 : 4;
}

function setup(ctx) {
  ctx.resetRandom();
  rows = options.rows;
  cols = options.cols;
  board = Array.from({ length: rows }, () => Array(cols).fill(0));
  score = 0;
  won = false;
  over = false;
  try { best = Number(localStorage.getItem(bestKey())) || 0; } catch { best = 0; }
  const boardNode = ctx.ui?.board;
  if (boardNode) {
    boardNode.classList.toggle('board-wide', cols > 6 && cols <= 12);
    boardNode.classList.toggle('board-huge', cols > 12 && cols <= 20);
    boardNode.classList.toggle('board-massive', cols > 20);
  }
  spawn(ctx);
  spawn(ctx);
  updateScore(ctx);
}

function lineIndices(dir, index) {
  const limit = (dir === 'left' || dir === 'right') ? cols : rows;
  const cells = [];
  for (let k = 0; k < limit; k += 1) {
    if (dir === 'left') cells.push([index, k]);
    else if (dir === 'right') cells.push([index, cols - 1 - k]);
    else if (dir === 'up') cells.push([k, index]);
    else cells.push([rows - 1 - k, index]);
  }
  return cells;
}

function canMove() {
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (board[r][c] === 0) return true;
      if (c < cols - 1 && board[r][c] === board[r][c + 1]) return true;
      if (r < rows - 1 && board[r][c] === board[r + 1][c]) return true;
    }
  }
  return false;
}

function move(ctx, dir) {
  if (over) return;
  const horizontal = dir === 'left' || dir === 'right';
  const limit = horizontal ? cols : rows;
  const lines = horizontal ? rows : cols;
  let changed = false;
  let gained = 0;

  for (let i = 0; i < lines; i += 1) {
    const cells = lineIndices(dir, i);
    const values = cells.map(([r, c]) => board[r][c]).filter((v) => v !== 0);
    const merged = [];
    for (let j = 0; j < values.length; j += 1) {
      if (values[j] === values[j + 1]) {
        const doubled = values[j] * 2;
        merged.push(doubled);
        gained += doubled;
        j += 1;
      } else {
        merged.push(values[j]);
      }
    }
    while (merged.length < limit) merged.push(0);
    cells.forEach(([r, c], index) => {
      if (board[r][c] !== merged[index]) changed = true;
      board[r][c] = merged[index];
    });
  }

  if (!changed) return;
  playMove();
  if (gained > 0) playMerge();
  score += gained;
  if (score > best) {
    best = score;
    try { localStorage.setItem(bestKey(), String(best)); } catch { /* private mode */ }
  }
  spawn(ctx);
  updateScore(ctx);

  if (!won && board.some((row) => row.includes(2048))) {
    won = true;
    playWin();
    ctx.ui?.notice(ctx.messages.win2048, 4000);
  }
  if (!canMove()) {
    over = true;
    playOver();
    ctx.ui?.notice(fill(ctx.messages.over2048, { score }), 4000);
  }
}

function draw() {
  const segment = '─'.repeat(4);
  const top = `┌${Array(cols).fill(segment).join('┬')}┐`;
  const middle = `├${Array(cols).fill(segment).join('┼')}┤`;
  const bottom = `└${Array(cols).fill(segment).join('┴')}┘`;
  const cell = (value) => {
    if (!value) return '    ';
    const bucket = value >= 2048 ? 2048 : value;
    return `<span class="tile-v v${bucket}">${String(value).padStart(4)}</span>`;
  };
  const row = (values) => `│${values.map(cell).join('│')}│`;
  const lines = [top];
  for (let r = 0; r < rows; r += 1) {
    lines.push(row(board[r]));
    if (r < rows - 1) lines.push(middle);
  }
  lines.push(bottom);
  return lines.join('\n');
}

const spec = {
  name: '2048',
  title: '2048',
  instructions: (ctx) => ctx.messages.gameKeys2048,
  dpad: true,
  onPad(ctx, dir) { move(ctx, dir); },
  setup,
  draw,
  onKey(ctx, key) {
    const dirs = {
      arrowleft: 'left', arrowright: 'right', arrowup: 'up', arrowdown: 'down',
      a: 'left', d: 'right', w: 'up', s: 'down',
    };
    const dir = dirs[key];
    if (!dir) return false;
    move(ctx, dir);
    return true;
  },
  actions: [
    { id: 'new', label: (ctx) => ctx.messages.newGame, run: (ctx) => setup(ctx) },
  ],
};

export default {
  name: '2048',
  key: '2048',
  aliases: ['game'],
  run(ctx) {
    if (ctx.args.includes('--help') || ctx.args.includes('-h')) {
      ctx.print(ctx.messages.gameHelp, 'line out ascii-out');
      return;
    }

    options = { rows: 4, cols: 4 };
    for (let i = 0; i < ctx.args.length; i += 1) {
      const arg = ctx.args[i];
      if (arg === '--board') {
        const raw = ctx.args[i + 1] || '';
        const match = raw.match(/^(\d+)(?:[xX](\d+))?$/);
        if (!match) {
          ctx.print(ctx.messages.boardInvalid);
          return;
        }
        options.rows = Math.min(30, Math.max(2, Number(match[1])));
        options.cols = Math.min(30, Math.max(2, Number(match[2] || match[1])));
        i += 1;
      } else if (arg === '--seed') {
        ctx.seed = seedFromString(ctx.args[i + 1] || '');
        ctx.rng = mulberry32(ctx.seed);
        i += 1;
      }
    }

    startGame(ctx, spec);
  },
};
