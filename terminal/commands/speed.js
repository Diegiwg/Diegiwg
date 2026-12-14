// speed - global game speed multiplier (0.5x to 3x).

export default {
  name: 'speed',
  key: 'speed',
  run(ctx) {
    const value = Number(ctx.args[0]);
    if (!Number.isFinite(value) || value < 0.5 || value > 3) {
      ctx.print(ctx.messages.speedInvalid);
      return;
    }
    ctx.speed = Math.round(value * 10) / 10;
    ctx.print(ctx.messages.speedSet.replace('{n}', String(ctx.speed)));
  },
};
