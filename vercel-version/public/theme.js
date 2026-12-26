/* Hell/Dunkel vor dem ersten Zeichnen setzen (eigene Datei wegen CSP). Startet dunkel. */
(function () {
  var t = 'dark';
  try { t = localStorage.getItem('ayvo.theme') || 'dark'; } catch (e) { }
  document.documentElement.setAttribute('data-theme', t === 'light' ? 'light' : 'dark');
  document.documentElement.classList.add('js');
})();
