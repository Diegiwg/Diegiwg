// lang - jump to the other language page (plain link, no JS routing).

export default {
  name: 'lang',
  key: 'lang',
  run() {
    const link = document.querySelector('nav a.lang');
    if (link) window.location.href = link.href;
  },
};
