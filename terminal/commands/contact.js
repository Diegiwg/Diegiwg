// contact - print the virtual links.txt file.

export default {
  name: 'contact',
  key: 'contact',
  run(ctx) {
    ctx.print(ctx.t.files['links.txt']);
  },
};
