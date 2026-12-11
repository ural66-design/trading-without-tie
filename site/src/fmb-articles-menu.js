try {
  if (new URLSearchParams(location.search).get('view') === 'telegram') {
    for (const link of document.querySelectorAll('[data-article-nav]')) {
      const url = new URL(link.href);
      url.searchParams.set('view', 'telegram');
      link.href = url.href;
    }
  }
  // Resolve the menu layout before waiting for its fonts.
  document.querySelector('main').getBoundingClientRect();
  await document.fonts.ready;
  await import('./prose-spacing.js?v=c78f4c0b34e4');
} finally {
  document.documentElement.removeAttribute('data-article-menu-loading');
}
