import {initBackButton, setBackAction} from './fmb-back-button.js?v=visual-262';

// T-Capital uses Telegram navigation without syncing to the FMB endpoint.
const endpoint = document.querySelector('meta[name="fmb-timezone-endpoint"]')?.content;
const tcGuide = document.body.matches('.tc-guide[data-page="guide"]');
if ((endpoint || tcGuide) && new URLSearchParams(location.search).get('view') === 'telegram') {
  document.body.classList.add('telegram-view');
  if (document.body.classList.contains('fmb-articles')) {
    const backLink = document.querySelector('main > nav a[data-article-nav].back');
    setBackAction(() => {
      if (!backLink) return false;
      const contents = new URL(backLink.href);
      contents.searchParams.set('view', 'telegram');
      location.replace(contents.href);
      return true;
    });
  }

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
    initBackButton(webApp);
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
