import {initBackButton} from './fmb-back-button.js?v=legal-hub';

// T-Capital uses Telegram navigation without syncing to the FMB endpoint.
const endpoint = document.querySelector('meta[name="fmb-timezone-endpoint"]')?.content;
const tcGuide = document.body.matches('.tc-guide[data-page="guide"]');
if ((endpoint || tcGuide) && new URLSearchParams(location.search).get('view') === 'telegram') {
  document.body.classList.add('telegram-view');
  const sync = async () => {
    try {
      const initData = globalThis.Telegram?.WebApp?.initData;
      const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (!initData || !zone) return;
      const url = new URL(endpoint);
      if (url.protocol !== 'https:') return;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4000);
      try {
        await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ initData, zone }),
          credentials: 'omit',
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timeout);
      }
    } catch {
      // The guide remains usable when sync is unavailable.
    }
  };
  const onSdkReady = () => {
    const webApp = globalThis.Telegram?.WebApp;
    const connectionGuide = document.body.matches(':is(.fmb-guide,.tc-guide)[data-page="guide"]');
    const articleDetail = document.body.matches('.fmb-articles') && document.querySelector('main > nav a[data-article-nav].back');
    if ((connectionGuide || articleDetail) && (webApp?.initData || (webApp?.platform && webApp.platform !== 'unknown'))) {
      if (connectionGuide) webApp.ready?.();
      // Keep the first vertical gesture inside article content, not the Telegram sheet.
      webApp.expand?.();
      if (webApp.isVersionAtLeast?.('7.7') !== false) webApp.disableVerticalSwipes?.();
    }
    let articleContents;
    if (articleDetail && typeof webApp?.close === 'function' &&
        (webApp.initData || (webApp.platform && webApp.platform !== 'unknown'))) {
      articleContents = new URL(articleDetail.href);
      articleContents.searchParams.set('view', 'telegram');
    }
    initBackButton(webApp, articleContents ? () => location.replace(articleContents.href) : undefined);
    if (articleContents) {
      // Only detail pages need the footer; do not make other Mini Apps download it.
      void import('./fmb-article-navigation.js?v=articles-nav-static-1')
        .then(({initArticleNavigation}) => initArticleNavigation(webApp, articleContents))
        .catch(() => { /* Header Back is already available if the footer fails to load. */ });
    }
    if (endpoint) void sync();
  };
  if (globalThis.Telegram?.WebApp) {
    onSdkReady();
  } else {
    const sdk = document.createElement('script');
    sdk.src = 'https://telegram.org/js/telegram-web-app.js';
    sdk.addEventListener('load', onSdkReady, { once: true });
    document.head.append(sdk);
  }
}
