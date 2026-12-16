import {closeDeepest} from './fmb-faq.js?v=visual-262';
import {setBackAction} from './fmb-back-button.js?v=visual-262';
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
let request = 0;
let resuming = false;
let waiting = false;

setBackAction(() => {
  const cancelled = waiting;
  if (cancelled) {
    ++request;
    waiting = false;
  }
  return closeDeepest() || cancelled;
});

documents.addEventListener('click', async event => {
  const heading = event.target.closest('summary');
  if (!heading || resuming) return;
  const current = ++request;
  waiting = false;
  const detail = heading.parentElement;
  const copy = heading.nextElementSibling;
  if (detail.open || copy.dataset.loaded === 'true') return;
  event.preventDefault();
  event.stopImmediatePropagation();
  waiting = true;
  await loadLegalCopy(copy, copy.querySelector('a').href);
  if (current !== request) return;
  waiting = false;
  resuming = true;
  try {
    heading.click();
  } finally {
    resuming = false;
  }
}, {capture: true});
