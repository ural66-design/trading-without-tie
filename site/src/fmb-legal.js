import './fmb-faq.js?v=8';
import {loadLegalCopy} from './legal-copy.js';

const documents = document.querySelector('#faq');
let request = 0;
let resuming = false;

documents.addEventListener('click', async event => {
  const heading = event.target.closest('summary');
  if (!heading || resuming) return;
  const current = ++request;
  const detail = heading.parentElement;
  const copy = heading.nextElementSibling;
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
