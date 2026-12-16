import {bindFaq, createItemPositioner} from './fmb-item-position.js?v=telegram-back';

const positioner = createItemPositioner(
  () => parseFloat(getComputedStyle(document.body).paddingTop));
export const closeDeepest = bindFaq(document.querySelector('#faq'), positioner).closeDeepest;
