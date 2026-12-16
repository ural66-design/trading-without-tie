let webApp;
let active = false;
let pageActive = true;
let exitAction;

function onBack() {
  if (!document.dispatchEvent(new Event('vladimir1:telegram-header-back', {cancelable: true}))) return;
  if (exitAction) exitAction();
  else webApp.close();
}

function attach() {
  const button = webApp?.BackButton;
  if (active || !pageActive || !button) return;
  try {
    button.onClick(onBack);
    button.show();
  } catch {
    try { button.offClick(onBack); } catch {}
    return;
  }
  active = true;
  document.documentElement.dataset.nativeBack = '';
}

// Compatibility for Mini Apps that previously registered inline Back actions.
export function setBackAction() {}

export function initBackButton(sdk, articleBack) {
  const button = sdk?.BackButton;
  if (webApp || !(sdk?.initData || (sdk?.platform && sdk.platform !== 'unknown')) ||
      typeof sdk.close !== 'function') return;

  webApp = sdk;
  exitAction = articleBack;
  // Only the leading header arrow is a fallback for Telegram's Back button.
  document.addEventListener('click', event => {
    if (!event.target.closest?.('.mini-app-nav > a.back:first-child')) return;
    event.preventDefault();
    onBack();
  });
  if (sdk.isVersionAtLeast?.('6.1') === false ||
      !['onClick', 'offClick', 'show', 'hide'].every(key => typeof button?.[key] === 'function')) return;
  window.addEventListener('pagehide', () => {
    pageActive = false;
    if (!active) return;
    active = false;
    delete document.documentElement.dataset.nativeBack;
    try { button.offClick(onBack); } catch {}
    try { button.hide(); } catch {}
  });
  window.addEventListener('pageshow', () => {
    pageActive = true;
    attach();
  });
  attach();
}
