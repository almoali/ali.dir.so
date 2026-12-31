// Runs before the page is painted, so night mode never flashes and a chosen language opens straight away.
try {
  const saved = JSON.parse(localStorage.getItem('ads.v1') || '{}');
  if (saved.theme === 'dark') document.documentElement.dataset.theme = 'dark';
  if (localStorage.getItem('ads.session')) document.documentElement.toggleAttribute('data-signed', true); // the header shows the right buttons from the start
  const arabic = saved.lang === 'ar' && document.documentElement.lang === 'en' && document.querySelector('link[hreflang="ar"]');
  if (arabic) location.replace(new URL(arabic.href).pathname + location.search + location.hash);
} catch { /* storage blocked: light theme, and the language of the page */ }
