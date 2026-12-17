// Set the theme before first paint so there's no flash of the wrong one. Mirrors src/lib/theme.js.
// It's a separate file (not inline in index.html) so the Content-Security-Policy can forbid inline scripts.
try {
  var p = localStorage.getItem('sg-theme') || 'system';
  var t = p === 'system' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'stone' : 'paper') : p;
  document.documentElement.dataset.theme = t === 'stone' ? 'stone' : 'paper';
} catch (e) { document.documentElement.dataset.theme = 'paper'; }
