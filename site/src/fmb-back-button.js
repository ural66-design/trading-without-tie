let webApp;
let active = false;
let back;
let pageActive = true;

function onBack() {
  if (!back?.()) webApp.close();
}

function attach() {
  const button = webApp?.BackButton;
  if (active || !pageActive || !back || !button) return;
  button.onClick(onBack);
  button.show();
  active = true;
}

export function setBackAction(action) {
  back = action;
  attach();
}

export function initBackButton(sdk) {
  const button = sdk?.BackButton;
  if (webApp || !(sdk?.initData || (sdk?.platform && sdk.platform !== 'unknown')) ||
      sdk.isVersionAtLeast?.('6.1') === false || typeof sdk.close !== 'function' ||
      !['onClick', 'offClick', 'show', 'hide'].every(key => typeof button?.[key] === 'function')) return;

  webApp = sdk;
  window.addEventListener('pagehide', () => {
    pageActive = false;
    if (!active) return;
    button.offClick(onBack);
    button.hide();
    active = false;
  });
  window.addEventListener('pageshow', () => {
    pageActive = true;
    attach();
  });
  attach();
}
