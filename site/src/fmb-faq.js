import {setBackAction} from './fmb-back-button.js?v=1';
import {bindFaq, createItemPositioner} from './fmb-item-position.js?v=telegram-back';

const positioner = createItemPositioner(
  () => parseFloat(getComputedStyle(document.body).paddingTop));
export const closeDeepest = bindFaq(document.querySelector('#faq'), positioner).closeDeepest;
setBackAction(closeDeepest);
