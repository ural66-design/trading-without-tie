import './fmb-faq.js?v=faq-motion-1';
import {initBackButton} from './fmb-back-button.js?v=visual-262';

if (new URLSearchParams(location.search).get('view') === 'telegram') {
  document.body.classList.add('telegram-guide');
  const onSdkReady = () => initBackButton(globalThis.Telegram?.WebApp);
  if (globalThis.Telegram?.WebApp) {
    onSdkReady();
  } else {
    const sdk = document.createElement('script');
    sdk.src = 'https://telegram.org/js/telegram-web-app.js';
    sdk.addEventListener('load', onSdkReady, {once: true});
    document.head.append(sdk);
  }
}
