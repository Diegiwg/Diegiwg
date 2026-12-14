// cat - read a virtual file: cat about.txt

import { fill } from '../util.js';

export default {
  name: 'cat',
  key: 'cat',
  run(ctx) {
    const name = ctx.args[0];
    if (!name || !(name in ctx.t.files)) {
      ctx.print(fill(ctx.messages.unknown, { cmd: `cat ${name || ''}` }));
      return;
    }
    ctx.print(ctx.t.files[name]);
  },
};
