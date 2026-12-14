// help - list every registered command.

export default {
  name: 'help',
  key: 'help',
  run(ctx) {
    ctx.printLines(ctx.commands.map(
      (cmd) => `  ${cmd.name.padEnd(8)} ${ctx.t.commands[cmd.key] || ''}`,
    ));
  },
};
