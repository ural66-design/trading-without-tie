// Titles match the localized FMB article catalogue.
const articleTitles = {
  "ru": {
    "strategy": "Торговая стратегия FMB",
    "report": "Аналитический отчёт ИИ",
    "rules": "Правила торговли с FMB"
  },
  "en": {
    "strategy": "FMB trading strategy",
    "report": "AI analytical report",
    "rules": "Rules for trading with FMB"
  },
  "es": {
    "strategy": "Estrategia de trading de FMB",
    "report": "Informe analítico de IA",
    "rules": "Reglas para operar con FMB"
  },
  "pt-BR": {
    "strategy": "Estratégia de trading do FMB",
    "report": "Relatório analítico de IA",
    "rules": "Regras para operar com o FMB"
  },
  "tr": {
    "strategy": "FMB işlem stratejisi",
    "report": "YZ analiz raporu",
    "rules": "FMB ile işlem yapma kuralları"
  },
  "hi": {
    "strategy": "FMB की ट्रेडिंग रणनीति",
    "report": "एआई की विश्लेषणात्मक रिपोर्ट",
    "rules": "FMB के साथ ट्रेडिंग के नियम"
  },
  "id": {
    "strategy": "Strategi trading FMB",
    "report": "Laporan analisis AI",
    "rules": "Aturan trading dengan FMB"
  },
  "ms": {
    "strategy": "Strategi dagangan FMB",
    "report": "Laporan analisis AI",
    "rules": "Peraturan berdagang dengan FMB"
  },
  "th": {
    "strategy": "กลยุทธ์การเทรดของ FMB",
    "report": "รายงานการวิเคราะห์โดย AI",
    "rules": "กฎการเทรดด้วย FMB"
  },
  "vi": {
    "strategy": "Chiến lược giao dịch của FMB",
    "report": "Báo cáo phân tích AI",
    "rules": "Quy tắc giao dịch với FMB"
  },
  "fil": {
    "strategy": "Diskarte sa pag-trade ng FMB",
    "report": "Ulat ng pagsusuri ng AI",
    "rules": "Mga tuntunin sa pag-trade gamit ang FMB"
  }
};
const controls = {
  "ru": [
    "Все статьи",
    "Закрыть статьи"
  ],
  "en": [
    "All articles",
    "Close articles"
  ],
  "es": [
    "Todos los artículos",
    "Cerrar artículos"
  ],
  "pt-BR": [
    "Todos os artigos",
    "Fechar artigos"
  ],
  "tr": [
    "Tüm makaleler",
    "Makaleleri kapat"
  ],
  "hi": [
    "सभी लेख",
    "लेख बंद करें"
  ],
  "id": [
    "Semua artikel",
    "Tutup artikel"
  ],
  "ms": [
    "Semua artikel",
    "Tutup artikel"
  ],
  "th": [
    "บทความทั้งหมด",
    "ปิดบทความ"
  ],
  "vi": [
    "Tất cả bài viết",
    "Đóng bài viết"
  ],
  "fil": [
    "Lahat ng artikulo",
    "Isara ang mga artikulo"
  ]
};
const slugs = ['strategy', 'report', 'rules'];

export function initArticleNavigation(webApp, contents) {
  const article = document.querySelector('main > article');
  const current = location.pathname.split('/').filter(Boolean).at(-1);
  if (!article || !contents || !slugs.includes(current)) return;
  const existing = article.querySelector('[data-fmb-article-footer]');
  if (existing) {
    const close = existing.querySelector('button[hidden]');
    if (close) {
      close.addEventListener('click', () => webApp.close());
      close.hidden = false;
    }
    return;
  }
  const lang = document.documentElement.lang;
  const titles = Object.hasOwn(articleTitles, lang) ? articleTitles[lang] : articleTitles.en;
  const [allLabel, closeLabel] = Object.hasOwn(controls, lang) ? controls[lang] : controls.en;
  const footer = document.createElement('nav');
  footer.className = 'fmb-article-links';
  footer.setAttribute('data-fmb-article-footer', '');
  footer.setAttribute('aria-label', allLabel);

  const addLink = (title, href) => {
    const link = document.createElement('a');
    link.href = href.href;
    const label = document.createElement('span');
    label.textContent = title;
    link.append(label);
    footer.append(link);
  };
  for (const slug of slugs) {
    if (slug === current) continue;
    const href = new URL(slug + '/', contents);
    href.searchParams.set('view', 'telegram');
    addLink(titles[slug], href);
  }

  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'button secondary';
  close.textContent = closeLabel;
  close.addEventListener('click', () => webApp.close());
  footer.append(close);
  article.append(footer);
}

export function staticArticleNavigation(current, lang) {
  const title = Object.hasOwn(articleTitles, lang) ? articleTitles[lang] : articleTitles.en;
  const [label, close] = Object.hasOwn(controls, lang) ? controls[lang] : controls.en;
  const esc = text => text.replace(/[&<">]/g, c => ({'&':'&amp;','<':'&lt;','"':'&quot;','>':'&gt;'}[c]));
  return `<nav class="fmb-article-links" data-fmb-article-footer aria-label="${esc(label)}">`
    + slugs.filter(slug => slug !== current).map(slug =>
      `<a href="../${slug}/?view=telegram"><span>${esc(title[slug])}</span></a>`).join('')
    + `<button type="button" class="button secondary" hidden>${esc(close)}</button></nav>`;
}
