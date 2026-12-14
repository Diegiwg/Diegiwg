// 2048 - playable inside the terminal, with keyboard and on-screen arrows.

import { fill, escapeHTML } from '../util.js';

const BEST_KEY = 'diegiwg-2048-best';

let board = [];
let score = 0;
let best = 0;
let node = null;
let handler = null;
let won = false;
let over = false;
let ctxRef = null;

function spawn(ctx) {
  const empty = [];
  for (let r = 0; r < 4; r += 1) {
    for (let c = 0; c < 4; c += 1) if (board[r][c] === 0) empty.push([r, c]);
  }
  if (!empty.length) return;
  const [r, c] = empty[Math.floor(ctx.random() * empty.length)];
  board[r][c] = ctx.random() < 0.9 ? 2 : 4;
}

function lineIndices(dir, index) {
  const cells = [];
  for (let k = 0; k < 4; k += 1) {
    if (dir === 'left') cells.push([index, k]);
    else if (dir === 'right') cells.push([index, 3 - k]);
    else if (dir === 'up') cells.push([k, index]);
    else cells.push([3 - k, index]);
  }
  return cells;
}

function canMove() {
  for (let r = 0; r < 4; r += 1) {
    for (let c = 0; c < 4; c += 1) {
      if (board[r][c] === 0) return true;
      if (c < 3 && board[r][c] === board[r][c + 1]) return true;
      if (r < 3 && board[r][c] === board[r + 1][c]) return true;
    }
  }
  return false;
}

function move(ctx, dir) {
  if (over) return;
  let changed = false;
  let gained = 0;

  for (let i = 0; i < 4; i += 1) {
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
    while (merged.length < 4) merged.push(0);
    cells.forEach(([r, c], index) => {
      if (board[r][c] !== merged[index]) changed = true;
      board[r][c] = merged[index];
    });
  }

  if (!changed) return;
  score += gained;
  if (score > best) {
    best = score;
    try { localStorage.setItem(BEST_KEY, String(best)); } catch { /* private mode */ }
  }
  spawn(ctx);
  render();

  if (!won && board.some((row) => row.includes(2048))) {
    won = true;
    ctx.print(ctx.messages.win2048);
  }
  if (!canMove()) {
    over = true;
    ctx.print(fill(ctx.messages.over2048, { score }));
  }
}

function renderBoard() {
  const cell = (value) => (value ? String(value).padStart(4) : '    ');
  const row = (values) => `│${values.map(cell).join('│')}│`;
  const middle = '├────┼────┼────┼────┤';
  return [
    '┌────┬────┬────┬────┐',
    row(board[0]),
    middle,
    row(board[1]),
    middle,
    row(board[2]),
    middle,
    row(board[3]),
    '└────┴────┴────┴────┘',
  ].join('\n');
}

function render() {
  if (!node) return;
  const boardNode = node.querySelector('.game-board');
  if (boardNode) boardNode.textContent = renderBoard();
  const scoreNode = node.querySelector('.game-score');
  if (scoreNode) scoreNode.textContent = `${ctxRef.messages.score}: ${score}`;
  const bestNode = node.querySelector('.game-best');
  if (bestNode) bestNode.textContent = `${ctxRef.messages.best}: ${best}`;
}

function newGame(ctx) {
  ctxRef = ctx;
  ctx.resetRandom();
  board = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
  score = 0;
  won = false;
  over = false;
  try { best = Number(localStorage.getItem(BEST_KEY)) || 0; } catch { best = 0; }
  spawn(ctx);
  spawn(ctx);
  render();
}

function buildNode(ctx) {
  const el = document.createElement('div');
  el.className = 'game';
  el.innerHTML = `
    <div class="game-head">
      <span class="game-title">2048</span>
      <span class="game-score"></span>
      <span class="game-best"></span>
    </div>
    <p class="line out">${escapeHTML(ctx.messages.gameKeys2048)}</p>
    <pre class="game-board" aria-label="2048 board"></pre>
    <div class="game-controls">
      <button type="button" data-action="new">${escapeHTML(ctx.messages.newGame)}</button>
      <button type="button" data-action="exit">${escapeHTML(ctx.messages.exitGame)}</button>
    </div>
    <div class="game-dpad">
      <button type="button" data-dir="up">↑</button>
      <button type="button" data-dir="left">←</button>
      <button type="button" data-dir="down">↓</button>
      <button type="button" data-dir="right">→</button>
    </div>`;

  el.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.action === 'new') newGame(ctxRef);
    if (button.dataset.action === 'exit') exit(ctxRef);
    if (button.dataset.dir) move(ctxRef, button.dataset.dir);
    document.getElementById('terminal-body')?.focus();
  });
  return el;
}

function exit(ctx) {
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
  if (key === 'new' || key === 'r') {
    newGame(ctx);
    return;
  }
  ctx.print(ctx.messages.gameKeys2048);
}

const game = { onInput, exit };

export default {
  name: '2048',
  key: '2048',
  aliases: ['game'],
  run(ctx) {
    if (node) exit(ctx);
    ctxRef = ctx;
    newGame(ctx);
    node = buildNode(ctx);
    ctx.setMode('2048', game);
    ctx.printHTML(node);
    handler = (event) => {
      if (ctx.mode !== '2048') return;
      const dirs = {
        ArrowLeft: 'left',
        ArrowRight: 'right',
        ArrowUp: 'up',
        ArrowDown: 'down',
        a: 'left',
        d: 'right',
        w: 'up',
        s: 'down',
      };
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      if (key === 'r') {
        event.preventDefault();
        newGame(ctx);
        return;
      }
      if (key === 'Escape' || key === 'q') {
        event.preventDefault();
        exit(ctx);
        return;
      }
      const dir = dirs[key];
      if (!dir) return;
      event.preventDefault();
      move(ctx, dir);
    };
    document.addEventListener('keydown', handler);
    render();
    document.getElementById('terminal-body')?.focus();
  },
  onInput,
  exit,
};
