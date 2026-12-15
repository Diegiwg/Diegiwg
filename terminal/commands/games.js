// games - list playable commands.

export default {
  name: 'games',
  key: 'games',
  run(ctx) {
    ctx.printLines(ctx.commands
      .filter((cmd) => ['2048', 'guess', 'flappy', 'blocky', 'drive', 'mario'].includes(cmd.name))
      .map((cmd) => `  ${cmd.name.padEnd(8)} ${ctx.t.commands[cmd.key] || ''}`));
  },
};
