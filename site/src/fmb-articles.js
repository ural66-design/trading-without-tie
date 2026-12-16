if (new URLSearchParams(location.search).get('view') === 'telegram') {
  document.documentElement.dataset.fmbArticleView = 'telegram';
  for (const link of document.querySelectorAll('[data-article-nav]')) {
    const url = new URL(link.href);
    url.searchParams.set('view', 'telegram');
    link.href = url.href;
  }
}

// Figures and their localized labels are part of the static document.
