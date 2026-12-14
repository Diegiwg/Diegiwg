// cat - read a virtual file, or trigger a filename-based easter egg.

import { fill } from '../util.js';

export default {
  name: 'cat',
  key: 'cat',
  run(ctx) {
    const name = ctx.args[0];
    if (!name) {
      ctx.print(ctx.messages.catUsage);
      return;
    }
    if (name in ctx.t.files) {
      ctx.print(ctx.t.files[name]);
      return;
    }

    const key = name.toLowerCase().replace(/^.*\//, '').replace(/\.[^.]+$/, '');
    const eggs = ctx.t.easterEggs || {};
    if (key in eggs) {
      ctx.print(eggs[key], 'line out ascii-out');
      return;
    }

    ctx.print(fill(ctx.messages.fileNotFound, { file: name }));
  },
};
