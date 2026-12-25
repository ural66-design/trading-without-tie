(() => {
  const updateKey = Symbol.for('vladimir1.compact-legal-header');
  if (document[updateKey]) return;
  const states = new WeakMap();
  const layouts = new WeakMap();

  function createControl(header, tabs) {
    const box = document.createElement('label');
    box.className = 'legal-compact-switch';
    const label = document.createElement('span');
    label.setAttribute('aria-hidden', 'true');
    const select = document.createElement('select');
    select.setAttribute('aria-labelledby', header.querySelector('h2').id);
    for (const tab of tabs) {
      select.add(new Option(tab.textContent.trim(), tab.dataset.legalTab));
    }
    const showSelection = () => {
      const current = tabs.find(tab => tab.getAttribute('aria-selected') === 'true');
      if (!current) return;
      select.value = current.dataset.legalTab;
      label.textContent = select.selectedOptions[0].textContent;
    };
    select.addEventListener('change', () => {
      const requested = tabs.find(tab => tab.dataset.legalTab === select.value);
      // Keep the old selection visible until the existing loader makes the
      // new document active. This also keeps stale requests from winning.
      showSelection();
      requested?.click();
    });
    box.append(label, select);
    header.append(box);
    const state = {select, showSelection};
    states.set(header, state);
    return state;
  }

  document[updateKey] = function refreshCompactHeader(dialog) {
    if (!dialog?.open || !dialog.classList.contains('legal-dialog')) return null;
    // A direct document can paint before app.js loads. Measure the same
    // reduced Telegram header that the guide will use once it initializes.
    if (document.body.matches(':is(.fmb-guide,.tc-guide)[data-page="guide"]') &&
        new URLSearchParams(location.search).get('view') === 'telegram') {
      document.body.classList.add('telegram-guide');
    }
    const header = dialog.querySelector('.legal-dialog-header');
    const tabs = [...header.querySelectorAll('[data-legal-tab]')];
    const currentTab = tabs.find(tab => tab.getAttribute('aria-selected') === 'true');
    const language = header.querySelector('.legal-language-slot');
    // Decide the header layout once per open and width. A browser toolbar or
    // keyboard must not replace the controls while the document is being read.
    const width = dialog.getBoundingClientRect().width;
    const previousLayout = layouts.get(dialog);
    if (previousLayout && Math.abs(previousLayout.width - width) < .5) {
      const state = states.get(header);
      if (previousLayout.compact) state?.showSelection();
      return previousLayout.compact ? state?.select ?? null : null;
    }
    if (!previousLayout) dialog.addEventListener('close', () => layouts.delete(dialog), {once:true});
    const previousFocus = document.activeElement;
    const previousStyle = dialog.classList.contains('legal-header-compact');
    const previousTop = dialog.scrollTop;
    const headerSize = () => header.getBoundingClientRect().height + parseFloat(getComputedStyle(header).marginBottom);
    const previousHeight = previousStyle ? headerSize() : 0;

    // Always measure the ORIGINAL full header, even after rotating a device
    // with an already compact dialog. The test finishes within one frame.
    dialog.classList.remove('legal-header-compact', 'legal-header-no-language');
    const rects = tabs.map(tab => tab.getBoundingClientRect());
    const wraps = rects.some(rect => rect.top > rects[0].top + 2);
    // The shared root minimum is 100svh: independent of moving browser chrome.
    const stableHeight = parseFloat(getComputedStyle(document.documentElement).minHeight);
    const viewportHeight = stableHeight > 0 ? stableHeight : innerHeight;
    const fullHeight = header.getBoundingClientRect().height;
    const fullSize = headerSize();
    const compact = wraps && fullHeight > viewportHeight * .4;
    layouts.set(dialog, {width, compact});
    let state = states.get(header);

    if (compact) {
      if (!state) state = createControl(header, tabs);
      if (getComputedStyle(language).display === 'none') dialog.classList.add('legal-header-no-language');
      dialog.classList.add('legal-header-compact');
      state.showSelection();
    }
    if (previousStyle !== compact && previousTop > 1) {
      const oldHeight = previousStyle ? previousHeight : fullSize;
      dialog.scrollTop = Math.max(0, previousTop + headerSize() - oldHeight);
    } else if (dialog.scrollTop !== previousTop) {
      dialog.scrollTop = previousTop;
    }
    if (compact && (tabs.includes(previousFocus) || previousFocus === state.select)) {
      state.select.focus({preventScroll: true});
    } else if (!compact && previousFocus === state?.select) {
      currentTab?.focus({preventScroll: true});
    }
    return compact ? state.select : null;
  };

  let frame;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => document[updateKey](document.querySelector('#dialog')));
  });
})();
