// Runs before first paint so the page never flashes the wrong theme.
// Light is the default; dark only when the user chose it (persisted).
// External file (not inline) so the Content-Security-Policy can forbid inline scripts.
(function () {
  var theme = 'light';
  try {
    if (localStorage.getItem('theme') === 'dark') theme = 'dark';
  } catch (e) {
    /* storage blocked: stay on light */
  }
  document.documentElement.dataset.theme = theme;
})();
