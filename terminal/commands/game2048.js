// 2048 - ASCII board, dynamic size (--board 9x9) and string seeds (--seed text).

import { fill, escapeHTML, mulberry32, seedFromString, showNotice } from '../util.js';
import { playMove, playMerge, playWin, playOver, toggleMute, isMuted } from '../audio.js';

const BEST_KEY = 'diegiwg-2048-best';

let rows = 4;
let cols = 4;
let board = [];
let score = 0;
let best = 0;
let node = null;
let handler = null;
let won = false;
let over = false;
let ctxRef = null;

function bestKey() {
  return `${BEST_KEY}-${rows}x${cols}`;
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
  render();

  if (!won && board.some((row) => row.includes(2048))) {
    won = true;
    playWin();
    showNotice(ctx.messages.win2048, 4000);
  }
  if (!canMove()) {
    over = true;
    playOver();
    showNotice(fill(ctx.messages.over2048, { score }), 4000);
  }
}

function renderBoard() {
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

function render() {
  if (!node) return;
  const boardNode = node.querySelector('.game-board');
  if (boardNode) {
    boardNode.innerHTML = renderBoard();
    boardNode.classList.toggle('board-wide', cols > 6 && cols <= 12);
    boardNode.classList.toggle('board-huge', cols > 12 && cols <= 20);
    boardNode.classList.toggle('board-massive', cols > 20);
  }
  const scoreNode = node.querySelector('.game-score');
  if (scoreNode) scoreNode.textContent = `${ctxRef.messages.score}: ${score}`;
  const bestNode = node.querySelector('.game-best');
  if (bestNode) bestNode.textContent = `${ctxRef.messages.best}: ${best}`;
}

function newGame(ctx, options = {}) {
  ctxRef = ctx;
  rows = options.rows || rows;
  cols = options.cols || cols;
  ctx.resetRandom();
  board = Array.from({ length: rows }, () => Array(cols).fill(0));
  score = 0;
  won = false;
  over = false;
  try { best = Number(localStorage.getItem(bestKey())) || 0; } catch { best = 0; }
  spawn(ctx);
  spawn(ctx);
  render();
}

function toggleSound(ctx) {
  const muted = toggleMute();
  const label = muted ? ctx.messages.soundOff : ctx.messages.soundOn;
  const button = node?.querySelector('.sound-toggle');
  if (button) button.textContent = label;
  showNotice(label);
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
      <button type="button" data-action="sound" class="sound-toggle">${escapeHTML(isMuted() ? ctx.messages.soundOff : ctx.messages.soundOn)}</button>
    </div>
    <p class="game-notice" aria-live="polite"></p>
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
    if (button.dataset.action === 'sound') toggleSound(ctxRef);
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
    if (ctx.args.includes('--help') || ctx.args.includes('-h')) {
      ctx.print(ctx.messages.gameHelp, 'line out ascii-out');
      return;
    }
    if (node) exit(ctx);

    const options = { rows: 4, cols: 4 };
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

    if (options.rows > 6 || options.cols > 6) {
      document.querySelector('.page')?.classList.add('terminal-focused');
      const button = document.getElementById('term-expand');
      if (button) {
        button.textContent = '[ min ]';
        button.title = ctx.messages.restoreTerminal;
        button.setAttribute('aria-label', ctx.messages.restoreTerminal);
      }
    }

    ctx.setMode('2048', game);
    newGame(ctx, options);
    node = buildNode(ctx);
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
      if (key === 'm') {
        event.preventDefault();
        toggleSound(ctx);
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
