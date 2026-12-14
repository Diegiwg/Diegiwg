// Interactive terminal. Commands live in ./commands/ and are registered by build.py.

import { commands } from './registry.js';
import { fill, escapeHTML, mulberry32 } from './util.js';

const node = document.getElementById('terminal-data');
if (!node) throw new Error('terminal-data missing');

const payload = JSON.parse(node.textContent);
const t = payload.strings;
const m = t.messages;

const byName = new Map();
for (const cmd of commands) {
  byName.set(cmd.name, cmd);
  for (const alias of cmd.aliases || []) byName.set(alias, cmd);
}

const output = document.getElementById('term-output');
const body = document.getElementById('terminal-body');
const banner = document.getElementById('term-banner');
const form = document.getElementById('term-form');
const input = document.getElementById('term-input');
const prompt = payload.prompt;
const promptHTML = `<span class="user">${escapeHTML(prompt.user)}</span>:<span class="path">${escapeHTML(prompt.path)}</span>$`;

const ctx = {
  t,
  strings: t,
  messages: m,
  lang: payload.lang,
  owner: payload.owner,
  commands,
  output,
  body,
  input,
  args: [],
  mode: null,
  activeGame: null,
  history: [],
  historyIndex: 0,
  rng: null,
  seed: null,

  random() {
    return this.rng ? this.rng() : Math.random();
  },

  resetRandom() {
    if (this.seed === null) {
      this.rng = null;
      return;
    }
    this.rng = mulberry32(this.seed);
  },

  print(text, className = 'line out') {
    const p = document.createElement('p');
    p.className = className;
    p.textContent = text;
    output.appendChild(p);
    this.scroll();
  },

  printLines(lines) {
    lines.forEach((line) => this.print(line));
  },

  printHTML(element) {
    output.appendChild(element);
    this.scroll();
  },

  echo(command) {
    const p = document.createElement('p');
    p.className = 'line';
    p.innerHTML = `${promptHTML} ${escapeHTML(command)}`;
    output.appendChild(p);
    this.scroll();
  },

  clear() {
    output.replaceChildren();
  },

  scroll() {
    body.scrollTop = body.scrollHeight;
  },

  focus() {
    input.focus();
  },

  setMode(mode, game = null) {
    this.mode = mode;
    this.activeGame = game;
    const inGame = Boolean(mode);
    if (banner) banner.hidden = inGame;
    form.hidden = inGame;
    input.placeholder = inGame ? '' : (t.hint || '');
    if (inGame) {
      this.clear();
      body.focus();
    } else {
      this.focus();
    }
  },

  leaveGame() {
    this.setMode(null, null);
    this.clear();
  },
};

input.placeholder = t.hint || '';

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const raw = input.value;
  input.value = '';
  const value = raw.trim();
  ctx.echo(raw);

  if (!value) return;
  ctx.history.push(raw);
  ctx.historyIndex = ctx.history.length;

  if (ctx.mode && ctx.activeGame) {
    if (value.toLowerCase() === 'exit') {
      ctx.activeGame.exit(ctx);
      return;
    }
    ctx.activeGame.onInput?.(ctx, value);
    return;
  }

  const [name, ...args] = value.split(/\s+/);
  const cmd = byName.get(name.toLowerCase());
  if (!cmd) {
    ctx.print(fill(m.unknown, { cmd: name }));
    return;
  }
  ctx.args = args;
  cmd.run(ctx);
});

input.addEventListener('keydown', (event) => {
  if (ctx.mode) return;

  if (event.key === 'ArrowUp') {
    event.preventDefault();
    ctx.historyIndex = Math.max(0, ctx.historyIndex - 1);
    input.value = ctx.history[ctx.historyIndex] || '';
  }

  if (event.key === 'ArrowDown') {
    event.preventDefault();
    ctx.historyIndex = Math.min(ctx.history.length, ctx.historyIndex + 1);
    input.value = ctx.history[ctx.historyIndex] || '';
  }

  if (event.key === 'Tab') {
    const current = input.value.trim().toLowerCase();
    if (!current) return;
    const matches = commands.filter((cmd) => cmd.name.startsWith(current));
    if (matches.length === 1) {
      event.preventDefault();
      input.value = `${matches[0].name} `;
    }
  }
});

body.addEventListener('click', (event) => {
  if (event.target.closest('button, a, input')) return;
  ctx.focus();
});

const expand = document.getElementById('term-expand');
const page = document.querySelector('.page');
if (expand && page) {
  expand.addEventListener('click', () => {
    const focused = page.classList.toggle('terminal-focused');
    expand.textContent = focused ? '[ min ]' : '[ max ]';
    const label = focused ? m.restoreTerminal : m.expandTerminal;
    expand.setAttribute('aria-label', label);
    expand.title = label;
    ctx.scroll();
    ctx.focus();
  });
}

ctx.focus();
