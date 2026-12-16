if (new URLSearchParams(location.search).get('view') === 'telegram') {
  for (const link of document.querySelectorAll('[data-article-nav]')) {
    const url = new URL(link.href);
    url.searchParams.set('view', 'telegram');
    link.href = url.href;
  }
}
// Resolve the menu layout before waiting for its fonts.
