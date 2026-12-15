// Mini game engine: each game provides setup / update / draw / onKey callbacks.
// The engine owns the terminal chrome, keyboard, loop, sound toggle and notices.

import { escapeHTML, showNotice } from './util.js';
import { toggleMute, isMuted, tone, playStart } from './audio.js';

function maximizeTerminal(ctx) {
  document.querySelector('.page')?.classList.add('terminal-focused');
  const button = document.getElementById('term-expand');
  if (button) {
    button.textContent = '[ min ]';
    button.title = ctx.messages.restoreTerminal;
    button.setAttribute('aria-label', ctx.messages.restoreTerminal);
  }
}

export function startGame(ctx, spec) {
  if (ctx.activeGame) ctx.activeGame.exit(ctx);

  maximizeTerminal(ctx);

  const {
    name,
    title = name.toUpperCase(),
    instructions = () => '',
    actions = [],
    fps = 0,
    setup = () => {},
    update = () => {},
    draw = () => '',
    onKey = () => false,
  } = spec;

  let node = null;
  let boardNode = null;
  let timer = null;
  let keyHandler = null;
  let keyUpHandler = null;
  const held = new Set();
  const gameCtx = ctx;

  function render() {
    if (boardNode) boardNode.innerHTML = draw(gameCtx);
  }

  function restart() {
    setup(gameCtx);
    render();
  }

  function notice(text, duration) {
    showNotice(text, duration);
  }

  function toggleSound() {
    const muted = toggleMute();
    const label = muted ? ctx.messages.soundOff : ctx.messages.soundOn;
    const button = node?.querySelector('.sound-toggle');
    if (button) button.textContent = label;
    if (!muted) tone(700, 0.08, 'triangle', 0.06);
    notice(label);
  }

  function exit() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    if (keyHandler) {
      document.removeEventListener('keydown', keyHandler);
      keyHandler = null;
    }
    if (keyUpHandler) {
      document.removeEventListener('keyup', keyUpHandler);
      keyUpHandler = null;
    }
    held.clear();
    if (node) {
      node.remove();
      node = null;
    }
    if (gameCtx.ui) gameCtx.ui = null;
    gameCtx.leaveGame();
  }

  function buildNode() {
    const element = document.createElement('div');
    element.className = `game game-${name}`;
    const buttons = actions.map((action) => `
      <button type="button" data-action="${escapeHTML(action.id)}">${escapeHTML(action.label(gameCtx))}</button>`).join('');

    element.innerHTML = `
      <div class="game-head">
        <span class="game-title">${escapeHTML(title)}</span>
        <span class="game-score"></span>
        <span class="game-best"></span>
      </div>
      <p class="line out">${escapeHTML(instructions(gameCtx))}</p>
      <pre class="game-board" aria-label="${escapeHTML(name)} board"></pre>
      <div class="game-controls">
        ${buttons}
        <button type="button" data-action="sound" class="sound-toggle">${escapeHTML(isMuted() ? ctx.messages.soundOff : ctx.messages.soundOn)}</button>
        <button type="button" data-action="exit">${escapeHTML(ctx.messages.exitGame)}</button>
      </div>
      ${spec.dpad ? `
      <div class="game-dpad">
        <button type="button" data-action="pad-up" aria-label="up">↑</button>
        <button type="button" data-action="pad-left" aria-label="left">←</button>
        <button type="button" data-action="pad-down" aria-label="down">↓</button>
        <button type="button" data-action="pad-right" aria-label="right">→</button>
      </div>` : ''}
      <p class="game-notice" aria-live="polite"></p>`;

    element.addEventListener('click', (event) => {
      const button = event.target.closest('button');
      if (button) {
        const action = button.dataset.action;
        if (action === 'sound') toggleSound();
        else if (action === 'exit') exit();
        else if (action.startsWith('pad-')) {
          spec.onPad?.(gameCtx, action.slice(4));
          render();
        } else actions.find((item) => item.id === action)?.run(gameCtx);
        return;
      }
      spec.onPointer?.(gameCtx);
    });

    return element;
  }

  ctx.setMode(name, {
    onInput(value) {
      const key = value.toLowerCase();
      if (key === 'new' || key === 'r') restart();
    },
    exit,
  });

  node = buildNode();
  boardNode = node.querySelector('.game-board');
  ctx.printHTML(node);
  ctx.ui = {
    node,
    board: boardNode,
    held,
    score: node.querySelector('.game-score'),
    best: node.querySelector('.game-best'),
    notice: (text, duration) => notice(text, duration),
    restart,
    exit,
  };

  setup(ctx);
  render();
  playStart();

  keyHandler = (event) => {
    if (gameCtx.mode !== name) return;
    const key = event.key.toLowerCase();
    held.add(key);
    if (onKey(gameCtx, key) === true) {
      event.preventDefault();
      render();
      return;
    }
    if (key === 'r') {
      event.preventDefault();
      restart();
      return;
    }
    if (key === 'm') {
      event.preventDefault();
      toggleSound();
      return;
    }
    if (key === 'escape' || key === 'q') {
      event.preventDefault();
      exit();
    }
  };
  document.addEventListener('keydown', keyHandler);

  keyUpHandler = (event) => {
    held.delete(event.key.toLowerCase());
  };
  document.addEventListener('keyup', keyUpHandler);

  if (fps > 0) timer = setInterval(() => {
    update(gameCtx);
    render();
  }, 1000 / fps);

  document.getElementById('terminal-body')?.focus();
}
