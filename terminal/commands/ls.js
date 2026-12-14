// ls - list virtual files.

export default {
  name: 'ls',
  key: 'ls',
  run(ctx) {
    const files = Object.keys(ctx.t.files);
    const eggs = Object.keys(ctx.t.easterEggs || {}).map((name) => `${name}.txt`);
    ctx.printLines([[ ...files, ...eggs ].join('   ')]);
  },
};
