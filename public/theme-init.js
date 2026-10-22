// Apply the professional (dark) theme before first paint so pro pages
// don't flash white on load. ThemeContext keeps it in sync afterwards.
// Kept as an external file so the CSP needs no inline-script allowance.
(function () {
  try {
    var pro = location.pathname.indexOf('/pro') === 0 || location.pathname.indexOf('/teacher') === 0;
    if (pro) document.documentElement.classList.add('pro-mode');
  } catch (err) {}
})();
