// date - local date and time.

export default {
  name: 'date',
  key: 'date',
  run(ctx) {
    const locale = ctx.lang === 'pt-BR' ? 'pt-BR' : 'en-US';
    ctx.print(new Date().toLocaleString(locale));
  },
};
