(() => {
  const pageLanguage = document.documentElement.lang;
  const requested = new URLSearchParams(location.search).get('lang');
  let preferred;
  try {
    if (requested === 'fr' || requested === 'en') localStorage.setItem('portfolio-language', requested);
    preferred = localStorage.getItem('portfolio-language');
  } catch {}
  const explicitEnglishPage = location.pathname.endsWith('/en.html');
  const browserLanguage = (navigator.languages?.[0] || navigator.language || 'en').toLowerCase().startsWith('fr') ? 'fr' : 'en';
  const selected = requested === 'fr' || requested === 'en' ? requested : explicitEnglishPage ? 'en' : preferred || browserLanguage;
  if (selected !== pageLanguage) {
    const next = new URL(selected === 'en' ? 'en.html' : 'index.html', location.href);
    next.hash = location.hash;
    if (requested) next.searchParams.set('lang', selected);
    location.replace(next.href);
  }
})();
