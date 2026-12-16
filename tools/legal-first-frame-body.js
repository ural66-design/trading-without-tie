(() => {
  const root = document.documentElement;
  const doc = new URLSearchParams(location.search).get('legal');
  function restore(copy, scroller) {
    let transfer;
    try { transfer = JSON.parse(sessionStorage.getItem('vladimir1:transfer')); } catch {}
    const reading = transfer?.reading;
    if (transfer?.target !== location.pathname || Date.now() - transfer.time >= 30000 ||
        !reading || reading.atStart || !Number.isInteger(reading.index) || !Number.isFinite(reading.ratio)) return;
    const sections = [copy, ...copy.querySelectorAll(':scope > h2, :scope > h3')];
    const index = Math.max(0, Math.min(reading.index, sections.length - 1));
    const start = sections[index].getBoundingClientRect().top;
    const end = sections[index + 1]?.getBoundingClientRect().top ?? copy.getBoundingClientRect().bottom;
    const edge = scroller === document.scrollingElement ? 0 :
      scroller.querySelector('.legal-dialog-header').getBoundingClientRect().bottom;
    scroller.scrollTop += start + (end - start) * Math.max(0, Math.min(reading.ratio, 1)) - edge;
  }

  try {
    const standalone = document.querySelector('main.legal-copy');
    if (standalone) {
      // CSS and the complete HTML are already parsed; no font swap occurs on legal pages.
      if ('legalPreparing' in root.dataset) restore(standalone, document.scrollingElement);
      return;
    }
    if (!['legal', 'privacy', 'risks'].includes(doc)) return;
    const dialog = document.querySelector('#dialog');
    const template = document.getElementById('legal-initial-' + doc);
    const copy = dialog.querySelector('[data-legal-doc="' + doc + '"]');
    if (!template || !copy || typeof dialog.showModal !== 'function') return;
    const picker = document.querySelector('.language-picker');
    const anchor = document.createComment('language-picker');
    const previousFocus = document.activeElement;
    const scrollTop = scrollY;
    picker.before(anchor);
    const links = [...picker.querySelectorAll('a')];
    const originalLanguageLinks = links.map(a => a.href);
    const target = new URL(location.href);
    target.searchParams.delete('legal');

    copy.replaceChildren(template.content.cloneNode(true));
    copy.dataset.loaded = 'true';
    dialog.querySelectorAll('[data-panel]').forEach(p => p.hidden = p.dataset.panel !== 'legal');
    dialog.querySelectorAll('[data-legal-doc]').forEach(p => p.hidden = p !== copy);
    dialog.querySelectorAll('[data-legal-tab]').forEach(button => {
      const current = button.dataset.legalTab === doc;
      button.setAttribute('aria-selected', String(current));
      button.tabIndex = current ? 0 : -1;
    });
    dialog.querySelector('.legal-language-slot').append(picker);
    links.forEach((a, i) => {
      const url = new URL(originalLanguageLinks[i]);
      url.searchParams.set('legal', doc);
      a.href = url.href;
    });

    let gutter = null;
    if (innerWidth - root.clientWidth < 1) {
      gutter = [root.style.getPropertyValue('scrollbar-gutter'), root.style.getPropertyPriority('scrollbar-gutter')];
      root.style.setProperty('scrollbar-gutter', 'auto');
    }
    root.classList.add('modal-open');
    dialog.classList.add('legal-dialog');
    dialog.setAttribute('aria-labelledby', 'legal-dialog-title');
    dialog.showModal();
    dialog.querySelector('[data-legal-tab][aria-selected="true"]')?.focus({preventScroll: true});
    restore(copy, dialog);

    // Keep basic controls usable even if app.js never loads. The module takes
    // over these handlers without rerendering the document or changing its scroll.
    const fallback = new AbortController();
    const options = {signal: fallback.signal};
    dialog.querySelectorAll('[data-close]').forEach(button => {
      button.addEventListener('click', () => location.replace(target.href), options);
    });
    dialog.addEventListener('cancel', event => {
      event.preventDefault();
      location.replace(target.href);
    }, options);
    dialog.querySelectorAll('[data-legal-tab]').forEach(button => {
      button.addEventListener('click', () => {
        if (button.dataset.legalTab === doc) return;
        const url = new URL(target);
        url.searchParams.set('legal', button.dataset.legalTab);
        location.replace(url.href);
      }, options);
    });
    document.legalFirstFrame = {doc, anchor, originalLanguageLinks, previousFocus, scrollTop, gutter, fallback};
  } finally {
    delete root.dataset.legalPreparing;
  }
})();
