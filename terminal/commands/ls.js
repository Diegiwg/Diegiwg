// ls - list virtual files.

export default {
  name: 'ls',
  key: 'ls',
  run(ctx) {
    ctx.printLines([Object.keys(ctx.t.files).join('   ')]);
  },
};
