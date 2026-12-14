// about - print the virtual about.txt file.

export default {
  name: 'about',
  key: 'about',
  run(ctx) {
    ctx.print(ctx.t.files['about.txt']);
  },
};
