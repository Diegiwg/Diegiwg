// clear - wipe output, leaving the banner and the prompt.

export default {
  name: 'clear',
  key: 'clear',
  run(ctx) {
    if (ctx.activeGame) ctx.activeGame.exit(ctx);
    ctx.clear();
    ctx.focus();
  },
};
