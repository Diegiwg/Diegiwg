// whoami - short identity line.

export default {
  name: 'whoami',
  key: 'whoami',
  run(ctx) {
    ctx.print(ctx.messages.whoami);
  },
};
