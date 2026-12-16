import './fmb-faq.js?v=visual-262';
import {loadLegalCopy} from './legal-copy.js?v=stable-document';

const params = new URLSearchParams(location.search);
if (params.get('view') === 'telegram' && params.get('project') === 't-capital') {
  document.body.classList.add('t-capital-legal');
  for (const link of document.querySelectorAll('.language-menu a[data-lang]')) {
    const target = new URL(link.href);
    target.searchParams.set('view', 'telegram');
    target.searchParams.set('project', 't-capital');
    link.href = target.href;
  }
}

const documents = document.querySelector('#faq');
const inMiniApp = params.get('view') === 'telegram';
const cards = [...documents.querySelectorAll(':scope > details.faq-topic')];
const title = documents.parentElement.querySelector('h1');
const hubTitle = title.textContent;
const labels = new Map(cards.map(card => [card, card.querySelector('summary > span').textContent.trim()]));
const closeLabels = {
  ru: 'Закрыть правовую информацию', en: 'Close legal information',
  es: 'Cerrar información legal', 'pt-BR': 'Fechar informações legais',
  tr: 'Yasal bilgileri kapat', hi: 'कानूनी जानकारी बंद करें',
  id: 'Tutup informasi hukum', ms: 'Tutup maklumat undang-undang',
  th: 'ปิดข้อมูลทางกฎหมาย', vi: 'Đóng thông tin pháp lý', fil: 'Isara ang legal na impormasyon'
};
let selected = null;
let loading = null;
let request = 0;
let resuming = false;

function renderDocumentLinks(card) {
  if (card.querySelector('.legal-document-links')) return;
  const footer = document.createElement('nav');
  footer.className = 'legal-document-links';
  footer.setAttribute('aria-label', hubTitle);
  for (const other of cards) {
    if (other === card) continue;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'legal-document-link';
    button.textContent = labels.get(other);
    button.addEventListener('click', () => openDocument(other));
    footer.append(button);
  }
  const webApp = globalThis.Telegram?.WebApp;
  if (typeof webApp?.close === 'function' &&
      (webApp.initData || (webApp.platform && webApp.platform !== 'unknown'))) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'button secondary';
    button.textContent = closeLabels[document.documentElement.lang] || closeLabels.en;
    button.addEventListener('click', () => webApp.close());
    footer.append(button);
  }
  card.append(footer);
}

async function openDocument(card) {
  if (loading === card) return;
  const current = ++request;
  loading = card;
  const copy = card.querySelector('.legal-copy');
  if (copy.dataset.loaded !== 'true') await loadLegalCopy(copy, copy.querySelector('a').href);
  if (current !== request) return;
  selected = card;
  loading = null;
  title.textContent = labels.get(card);
  documents.setAttribute('data-document-open', '');
  for (const candidate of cards) {
    candidate.hidden = candidate !== card;
    candidate.open = candidate === card;
  }
  renderDocumentLinks(card);
  title.focus({preventScroll: true});
  window.scrollTo({top: 0, behavior: 'instant'});
}

function showHub() {
  const prior = selected || loading;
  if (!prior) return false;
  ++request;
  selected = loading = null;
  title.textContent = hubTitle;
  documents.removeAttribute('data-document-open');
  for (const card of cards) {
    card.hidden = false;
    card.open = false;
  }
  prior.querySelector('summary').focus({preventScroll: true});
  window.scrollTo({top: 0, behavior: 'instant'});
  return true;
}

if (inMiniApp) {
  document.body.classList.add('legal-miniapp');
  title.tabIndex = -1;
  document.addEventListener('vladimir1:telegram-header-back', event => {
    if (showHub()) event.preventDefault();
  });
}

documents.addEventListener('click', async event => {
  const heading = event.target.closest('summary');
  if (!heading || resuming) return;
  const detail = heading.parentElement;
  const copy = heading.nextElementSibling;
  if (inMiniApp) {
    if (!cards.includes(detail)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    openDocument(detail);
    return;
  }
  const current = ++request;
  if (detail.open || copy.dataset.loaded === 'true') return;
  event.preventDefault();
  event.stopImmediatePropagation();
  await loadLegalCopy(copy, copy.querySelector('a').href);
  if (current !== request) return;
  resuming = true;
  try {
    heading.click();
  } finally {
    resuming = false;
  }
}, {capture: true});
