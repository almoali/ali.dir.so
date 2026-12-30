// Runs before the page is painted so night mode never flashes.
try {
  if (JSON.parse(localStorage.getItem('ads.v1') || '{}').theme === 'dark') document.documentElement.dataset.theme = 'dark';
} catch { /* storage blocked: keep the light theme */ }
