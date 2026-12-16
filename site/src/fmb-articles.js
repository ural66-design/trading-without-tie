export function metric(label, value, tone = 'primary', extra = '') {
  return `<div class="fmb-figure-metric ${tone}"><strong>${value}</strong>${extra}<span>${label}</span></div>`;
}

let nextBarPatternId = 0;

export function bar(segments, scale) {
  const patternId = segments.some(([, , tone]) => tone === 'secondary') ? `fmb-bar-hatch-${++nextBarPatternId}` : null;
  const pattern = patternId ? `<defs><pattern id="${patternId}" patternUnits="userSpaceOnUse"
    width="${scale / 40}" height="6" viewBox="0 0 6 6" preserveAspectRatio="none">
    <path d="M-1 1 1-1 M0 6 6 0 M5 7 7 5"/>
  </pattern></defs>` : '';
  return `<svg class="fmb-figure-bar" viewBox="0 0 ${scale} 12" preserveAspectRatio="none" aria-hidden="true">${pattern}${segments.map(
    ([start, length, tone]) => `<rect class="${tone}" x="${start}" y="0" width="${length}" height="12"${tone === 'secondary' ? ` fill="url(#${patternId})"` : ''}/>`
  ).join('')}</svg>`;
}

export function flow(cards, arrow = '→') {
  return `<div class="fmb-figure-flow">${cards.map((card, i) =>
    `${i ? `<div class="fmb-figure-arrow"><span>${arrow === '→' ? '' : arrow}</span><b aria-hidden="true">→</b></div>` : ''}${card}`
  ).join('')}</div>`;
}

const card = (title, body) => `<div class="fmb-figure-card"><strong>${title}</strong>${body}</div>`;
const note = text => `<p class="fmb-figure-note">${text}</p>`;
const layout = (content, className) => `<div class="fmb-figure-grid ${className}">${content.join('')}</div>`;
const capitalSplit = (entries, total) => layout(entries, 'fmb-figure-capital') + note(total);
const legend = (labels, tones) => `<ul class="fmb-figure-legend">${labels.map((label, i) =>
  `<li><i class="${tones[i]}" aria-hidden="true"></i>${label}</li>`
).join('')}</ul>`;

const series = [
  [['6,156 47,112 78,128 121,64 153,83 193,15 246,33', 'neutral'],
   ['47,112 78,128', 'primary'], ['121,64 153,83', 'primary'], ['193,15 246,33', 'primary']],
  [['6,85 44,25 82,106 121,20 164,102 205,28 246,72', 'secondary']],
  [['6,0 45,48 73,28 116,94 146,73 185,139 211,119 246,157', 'neutral'],
   ['45,48 73,28', 'primary'], ['116,94 146,73', 'primary'], ['185,139 211,119', 'primary']],
];

const marketTones = { neutral: 'trend', primary: 'pullback', secondary: 'sideways' };
const capitalIcons = [
  '<path d="M3 3v18h18M6 15l4-5 4 3 6-7"/>',
  '<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M3 10h18m-7 4h3"/>',
];

const renderers = {
  'strategy-1': d => `<div class="strategy-market-grid">${d.labels.map((label, i) =>
    `<div><svg viewBox="-8 -8 266 176" aria-hidden="true">
      <path class="strategy-gridlines" d="M0 10h250 M0 47h250 M0 85h250 M0 123h250 M0 158h250"/>
      ${series[i].map(([points, tone]) =>
        `<polyline class="${marketTones[tone]}" points="${points}"/>`
      ).join('')}
    </svg><strong>${label}</strong></div>`
  ).join('')}</div>` + legend(d.legend, Object.values(marketTones)) + note(d.note),
  'strategy-2': d => `<div class="strategy-capital-grid">${d.cards.map(([title, detail, entries], i) =>
    `<div><svg class="strategy-capital-icon" viewBox="0 0 24 24" aria-hidden="true">${capitalIcons[i]}</svg>
      <strong>${title}</strong><p>${detail}</p>
      ${entries.map(([label, sub]) => `<div class="strategy-account"><strong>${label}</strong><small>${sub}</small></div>`).join('')}
    </div>`
  ).join('')}
    <svg class="strategy-capital-arrow" aria-hidden="true">
      <line x1="75%" y1="0" x2="75%" y2="23"/>
      <line x1="75%" y1="23" x2="25%" y2="23"/>
      <line x1="25%" y1="23" x2="25%" y2="2"/>
      <svg x="25%" width="12" height="12" overflow="visible"><path d="M-5 7 0 2 5 7"/></svg>
    </svg>
  </div>` + note(d.note),
  'rules-1': d => capitalSplit(
    d.labels.map((label, i) => metric(label, '50%', i ? 'secondary' : 'primary', '<b>$200</b>')), d.note.replace('$400', '<strong>$400</strong>')),
  'rules-2': d => note(d.note) + table(d.columns, [
    ['0,5', 100], ['1', 200], ['1,5', 300], ['2', 400], ['3', 600],
  ].map(([factor, reserve]) => [
    factor,
    bar([[0, 200, 'primary'], [200, reserve, 'secondary']], 800),
    `$${reserve} / $${200 + reserve}`,
  ]), '1') + legend(d.labels, ['primary', 'secondary']),
  'rules-3': d => table(d.columns, [
    ['1', '50%', 50], ['1,5', '33,3%', 33.3], ['2', '25%', 25], ['3', '16,7%', 16.7],
  ].map(([factor, value, width]) => [factor, labeledBar(value, width, 'primary'), labeledBar('50%', 50, 'secondary')])) +
    note(d.note),
  'rules-4': d => flow([
    reserveCard(d.labels, 0, 200, 100, '50%'),
    reserveCard(d.labels, 1, 400, 300, '25%'),
  ], '+$200') + note(d.note),
  'rules-5': d => flow([200, 400].map((value, i) => card(d.labels[i],
    `<div class="fmb-figure-value primary"><span>${d.labels[2]}</span> <b>$${value}</b></div>
     <div class="fmb-figure-value secondary"><span>${d.labels[3]}</span> <b>$${value}</b></div>` +
    note(`${d.labels[4]} <strong>$${value * 2}</strong>`)))),
  'rules-6': d => flow(d.steps.map(([title, ...lines], i) =>
    card(title, note(lines.join(i === 2 ? '<br>' : ' '))))),
  'rules-7': d => `<ol class="fmb-figure-steps">${d.steps.map(([title, detail], i) =>
    `<li><span aria-hidden="true">${i + 1}</span><div><strong>${title}</strong><small>${detail}</small></div></li>`
  ).join('')}</ol>`,
};

function table(columns, rows, recommendedFactor) {
  return `<table class="fmb-figure-table"><thead><tr>${columns.map(label => `<th scope="col">${label}</th>`).join('')}</tr></thead>
  <tbody>${rows.map(([head, ...cells]) => `<tr${head === recommendedFactor ? ' class="recommended-factor"' : ''}><th scope="row">${head}</th>${cells.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}

function labeledBar(value, width, tone) {
  return `<div class="fmb-figure-labeled-bar">${bar([[0, width, tone]], 50)}<strong>${value}</strong></div>`;
}

function reserveCard(labels, phase, balance, equity, drawdown) {
  return card(labels[phase],
    `<div class="fmb-figure-value"><span>${labels[2]}</span> <b>$${balance}</b></div>` +
    bar([[0, balance, 'neutral']], 400) +
    `<div class="fmb-figure-value"><span>${labels[3]}</span> <b>$${equity}</b></div>` +
    bar([[0, equity, 'primary'], [equity, balance - equity, 'secondary']], 400) +
    note(`${labels[4]} <strong class="rules-drawdown">${drawdown}</strong>`));
}

if (new URLSearchParams(location.search).get('view') === 'telegram') {
  document.documentElement.dataset.fmbArticleView = 'telegram';
  for (const link of document.querySelectorAll('[data-article-nav]')) {
    const url = new URL(link.href);
    url.searchParams.set('view', 'telegram');
    link.href = url.href;
  }
}

const loadLocale = {
  ru: () => import('./fmb-articles-ru.js?v=fmb-table-a11y'),
  en: () => import('./fmb-articles-en.js?v=fmb-table-a11y'),
  hi: () => import('./fmb-articles-hi.js?v=fmb-table-a11y'),
  th: () => import('./fmb-articles-th.js?v=fmb-table-a11y'),
  fil: () => import('./fmb-articles-fil.js?v=fmb-table-a11y'),
  ms: () => import('./fmb-articles-ms.js?v=fmb-table-a11y'),
  id: () => import('./fmb-articles-id.js?v=fmb-table-a11y'),
  vi: () => import('./fmb-articles-vi.js?v=fmb-table-a11y'),
  tr: () => import('./fmb-articles-tr.js?v=fmb-table-a11y'),
  'pt-BR': () => import('./fmb-articles-pt-BR.js?v=fmb-table-a11y'),
  es: () => import('./fmb-articles-es.js?v=fmb-table-a11y'),
};
try {
  const locale = await (loadLocale[document.documentElement.lang] || loadLocale.ru)();
  const copy = locale.articles;
  for (const figure of document.querySelectorAll('[data-figure]:not([data-figure^="report-"])')) {
    const key = figure.dataset.figure;
    const data = copy[key];
    figure.innerHTML = `<figcaption>${data.title}</figcaption>${renderers[key](data)}`;
    const figureTable = figure.querySelector(':scope > table.fmb-figure-table');
    if (figureTable) {
      const caption = figure.querySelector(':scope > figcaption');
      caption.id = `fmb-${key}-caption`;
      figureTable.setAttribute('aria-labelledby', caption.id);
    }
  }


  const report = document.querySelectorAll('[data-figure^="report-"]');
  if (report.length) {
    const { reportFigures } = await import('./fmb-report-figures.js?v=mt4-equity');
    const text = (key, ...values) => locale.reportLabels[key].replace(/\{(\d+)\}/g,
      (_, index) => values[index]);
    const figures = reportFigures({ metric, layout, capitalSplit, bar, legend, note, text });
    for (const figure of report) {
      figure.innerHTML = figures[Number(figure.dataset.figure.slice(7)) - 1];
    }
  }

  // The source notation is shared by every figure. Localize text only, leaving SVG coordinates intact.
  const language = document.documentElement.lang;
  if (language !== 'ru') {
    const formatDate = new Intl.DateTimeFormat(language, { day: 'numeric', month: 'short', timeZone: 'UTC' });
    const localeNumber = (_, value, percent) => {
      const fraction = (value.split(',')[1] || '').length;
      const number = Number(value.replaceAll(' ', '').replace(',', '.'));
      return new Intl.NumberFormat(language, {
        style: percent ? 'percent' : 'decimal',
        minimumFractionDigits: fraction,
        maximumFractionDigits: fraction,
      }).format(percent ? number / 100 : number);
    };
    for (const figure of document.querySelectorAll('[data-figure]')) {
      const walker = document.createTreeWalker(figure, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        node.data = node.data.replace(/^(\d{2})\.(\d{2})$/, (_, day, month) =>
          formatDate.format(new Date(Date.UTC(2026, Number(month) - 1, Number(day)))))
          .replace(/(?<![\d.])(\d{1,3}(?: \d{3})+(?:,\d+)?|\d+,\d+|\d{5,}|\d+(?=%))(%?)(?![\d.])/g, localeNumber);
      }
    }
  }

  const phrases = {
    ru: ['за весь период', 'открытых позиций', 'Telegram-бот'],
    en: ['over the full period', 'open positions', 'Telegram bot'],
    es: ['durante todo el periodo', 'posiciones abiertas', 'Bot de Telegram'],
    'pt-BR': ['em todo o período', 'posições abertas', 'Bot do FMB no Telegram'],
    tr: ['Tüm dönem için', 'Açık pozisyonların', 'Telegram botu'],
    vi: ['trong toàn giai đoạn', 'vị thế mở', 'Bot Telegram'],
    th: ['ตลอดช่วงเวลา', 'สถานะเปิด', 'บอท Telegram'],
    ms: ['sepanjang tempoh', 'posisi terbuka', 'Bot Telegram'],
    id: ['selama seluruh periode', 'posisi terbuka', 'Bot Telegram'],
    fil: ['sa buong panahon', 'bukas na posisyon', 'Telegram bot'],
    hi: ['पूरी अवधि में', 'खुली पोज़िशन', 'Telegram बॉट'],
  };
  const phraseTargets = [
    '[data-figure="report-7"] .fmb-figure-metric > span',
    '[data-figure="rules-4"] > .fmb-figure-note',
    '[data-figure="rules-6"] .fmb-figure-card > strong',
  ];
  (phrases[language] || phrases.ru).forEach((phrase, index) => {
    for (const label of document.querySelectorAll(phraseTargets[index])) {
      for (const node of label.childNodes) {
        if (node.nodeType !== Node.TEXT_NODE) continue;
        const start = node.data.indexOf(phrase);
        if (start < 0) continue;
        const match = node.splitText(start);
        match.splitText(phrase.length);
        const keep = document.createElement('span');
        keep.className = 'protected-name fmb-prose-keep';
        match.replaceWith(keep);
        keep.append(match);
        break;
      }
    }
  });

  // Register figure labels after translation and numeric formatting have finished.
  for (const label of document.querySelectorAll('figure :is(strong,b,span,small):not(:is(p,th,td,figcaption) *)')) {
    if (!label.matches('.fmb-prose-keep')) label.setAttribute('data-prose-block', '');
  }
  // Request the fonts used by the localized figures before applying typography.
  document.querySelector('main').getBoundingClientRect();
  await document.fonts.ready;
  await import('./prose-spacing.js?v=article-ready');
} finally {
  document.documentElement.removeAttribute('data-fmb-article-loading');
}
