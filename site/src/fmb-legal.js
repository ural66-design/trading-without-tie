import './fmb-faq.js?v=visual-262';
import {loadLegalCopy} from './legal-copy.js?v=visual-26';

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
let selected = null;
let loading = null;

function showHub() {
  const prior = selected || loading;
  if (!prior) return false;
  ++request;
  selected = loading = null;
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
  document.addEventListener('vladimir1:telegram-header-back', event => {
    if (showHub()) event.preventDefault();
  });
}

let request = 0;
let resuming = false;
documents.addEventListener('click', async event => {
  const heading = event.target.closest('summary');
  if (!heading || resuming) return;
  const current = ++request;
  const detail = heading.parentElement;
  const copy = heading.nextElementSibling;
  if (inMiniApp) {
    if (!cards.includes(detail)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (selected === detail) { showHub(); return; }
    loading = detail;
    if (copy.dataset.loaded !== 'true') await loadLegalCopy(copy, copy.querySelector('a').href);
    if (current !== request) return;
    selected = detail;
    loading = null;
    documents.setAttribute('data-document-open', '');
    for (const card of cards) {
      card.hidden = card !== detail;
      card.open = card === detail;
    }
    window.scrollTo({top: 0, behavior: 'instant'});
    return;
  }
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
