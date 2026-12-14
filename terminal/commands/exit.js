// exit - leave the active game, or say there is nothing to leave.

export default {
  name: 'exit',
  key: 'exit',
  run(ctx) {
    if (ctx.activeGame) ctx.activeGame.exit(ctx);
    else ctx.print(ctx.messages.backToShell);
  },
};
