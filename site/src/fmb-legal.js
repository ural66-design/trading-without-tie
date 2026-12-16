import {closeDeepest} from './fmb-faq.js?v=visual-262';
import {setBackAction} from './fmb-back-button.js?v=visual-262';
import {loadLegalCopy} from './legal-copy.js?v=visual-26';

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
