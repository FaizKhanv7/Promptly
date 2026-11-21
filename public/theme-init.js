// Apply the professional (dark) theme, and the visitor's light/dark choice,
// before first paint so pages don't flash the wrong colors on load.
// ThemeContext and AccessibilityContext keep them in sync afterwards.
// Kept as an external file so the CSP needs no inline-script allowance.
(function () {
  try {
    var path = location.pathname;
    var pro = (path === '/pro' || path.indexOf('/pro/') === 0) || path.indexOf('/teacher') === 0;
    var arena = path.indexOf('/arena') === 0;
    var root = document.documentElement;
    if (pro) root.classList.add('pro-mode');
    var prefs = JSON.parse(localStorage.getItem('neuron-accessibility-v2') || '{}');
    if (pro && prefs.proLightMode) root.classList.add('pro-light');
    if (!pro && !arena && prefs.lightMode === false) root.classList.add('dark-mode');
    if (prefs.highContrast) root.classList.add('high-contrast');
    if (prefs.reduceMotion) root.classList.add('reduce-motion');
    if (prefs.dyslexiaFont) root.classList.add('dyslexia-font');
    if (typeof prefs.fontScale === 'number' && prefs.fontScale !== 100) root.style.fontSize = prefs.fontScale + '%';
  } catch (err) {}
})();
