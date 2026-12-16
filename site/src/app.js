import {setBackAction} from './fmb-back-button.js?v=visual-262';
import {loadLegalCopy} from './legal-copy.js?v=stable-document';
import {normalise,checkStep,toggleStep,progressSticky} from './state.js?v=20261120fmb';
import {bindFaq, createItemPositioner} from './fmb-item-position.js?v=telegram-back';
const body=document.body, page=body.dataset.page,lang=document.documentElement.lang;
const tcGuide=page==='guide'&&body.classList.contains('tc-guide');
const fmbGuide=page==='guide'&&body.classList.contains('fmb-guide');
const telegramGuide=(fmbGuide||tcGuide)&&new URLSearchParams(location.search).get('view')==='telegram';
if(telegramGuide){
  body.classList.add('telegram-guide');
  if(tcGuide)import('./fmb-timezone.js?v=visual-262');
}
const viewport=document.documentElement;
const stackedViewport=matchMedia('(vertical-viewport-segments > 1)');
function centerPanels(){
  const gutter=stackedViewport.matches
    ? body.offsetWidth-body.clientWidth
    : innerWidth-viewport.getBoundingClientRect().width;
  viewport.style.setProperty('--panel-center-offset',Math.max(0,gutter)/2+'px');
}
const viewportObserver=new ResizeObserver(centerPanels);
viewportObserver.observe(viewport);
viewportObserver.observe(body);
window.addEventListener('resize',centerPanels);
stackedViewport.addEventListener('change',centerPanels);
centerPanels();
const DATA=JSON.parse(document.querySelector('#page-data').textContent);
const originalURL=location.href;
for(const key in DATA.legalURLs)DATA.legalURLs[key]=new URL(DATA.legalURLs[key],originalURL).href;
const total=DATA.stepCount??3;
const KEY=DATA.progressKey??'vladimir1:t-capital:progress:v2', LANG='vladimir1:language';
function readState(raw){
  return normalise(raw,total);
}
const isHistoryReturn=performance.getEntriesByType('navigation')[0]?.type==='back_forward';
let state=readState(null), storageFailed=false, transfer=null;
try { transfer=JSON.parse(sessionStorage.getItem('vladimir1:transfer'));sessionStorage.removeItem('vladimir1:transfer'); } catch {}
const isTransfer=transfer?.target===location.pathname&&Date.now()-transfer.time<30000;
const picker=document.querySelector('.language-picker');
const pickerAnchor=document.createComment('language-picker');
picker.before(pickerAnchor);
const originalLanguageLinks=[...picker.querySelectorAll('a')].map(a=>a.href);
picker.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')picker.open=true;});
picker.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')picker.open=false;});
picker.querySelector('summary').addEventListener('click',e=>{
  if(e.pointerType==='mouse'&&matchMedia('(hover:hover)').matches){e.preventDefault();picker.open=true;}
});
picker.addEventListener('focusout',e=>{if(e.relatedTarget&&!picker.contains(e.relatedTarget))picker.open=false;});
document.addEventListener('pointerdown',e=>{if(!picker.contains(e.target))picker.open=false;});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&picker.open){picker.open=false;picker.querySelector('summary').focus();}});
let modal=null, lastFocus=null,scrollTop=0,modalRequest=0;
let legalGutter=null;
const dialog=document.querySelector('#dialog');
const standaloneCopy=document.querySelector('main.legal-copy');
const guideURL=new URL(location.href);
const legalTabs=[...dialog?.querySelectorAll('[data-legal-tab]')??[]];
const requestedDoc=legalTabs.find(tab=>tab.dataset.legalTab===guideURL.searchParams.get('legal'))?.dataset.legalTab;
if(requestedDoc)guideURL.searchParams.delete('legal');
const baseURL=guideURL.pathname+guideURL.search+guideURL.hash;

function readingSections(copy){
  return [copy,...copy.querySelectorAll(':scope > h2, :scope > h3')];
}
function readingEdge(scroller){
  return scroller===document.scrollingElement?0:scroller.querySelector('.legal-dialog-header').getBoundingClientRect().bottom;
}
function readingPosition(copy,scroller){
  const edge=readingEdge(scroller);
  const sections=readingSections(copy).map(section=>section.getBoundingClientRect().top);
  sections.push(copy.getBoundingClientRect().bottom);
  const index=Math.max(0,sections.findLastIndex(top=>top<=edge));
  const span=sections[index+1]-sections[index];
  return {index,ratio:span>0?Math.min(1,Math.max(0,(edge-sections[index])/span)):0,atStart:scroller.scrollTop<2};
}
function restoreReading(copy,scroller,reading){
  if(reading.atStart){scroller.scrollTop=0;return;}
  const sections=readingSections(copy);
  const index=Math.min(reading.index,sections.length-1);
  const start=sections[index].getBoundingClientRect().top;
  const end=sections[index+1]?.getBoundingClientRect().top??copy.getBoundingClientRect().bottom;
  scroller.scrollTop+=start+(end-start)*reading.ratio-readingEdge(scroller);
}
function restoreTransferredReading(copy,scroller){
  if(!isTransfer||!transfer.reading)return;
  const reading=transfer.reading;
  document.fonts.ready.then(()=>{
    // Wait for native navigation and the prose-spacing pass before measuring headings.
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      if(copy.getClientRects().length)restoreReading(copy,scroller,reading);
    }));
  });
}
let standaloneReading;
if(standaloneCopy){
  window.addEventListener('scroll',()=>{
    if(scrollY>2||!picker.open&&!picker.contains(document.activeElement))standaloneReading=readingPosition(standaloneCopy,document.scrollingElement);
  },{passive:true});
}
picker.querySelectorAll('a').forEach(a=>a.addEventListener('click',event=>{
  if(event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
  const inLegalModal=modal?.kind==='legal';
  const copy=inLegalModal?dialog.querySelector('[data-legal-doc]:not([hidden])'):standaloneCopy;
  const target=new URL(a.href);
  try {localStorage.setItem(LANG,a.dataset.lang);}catch{}
  picker.open=false;
  if((inLegalModal||standaloneCopy)&&a.dataset.lang===lang){event.preventDefault();return;}
  const current=copy&&(!inLegalModal||copy.dataset.loaded==='true')?readingPosition(copy,inLegalModal?dialog:document.scrollingElement):null;
  const reading=!inLegalModal&&current?.atStart?standaloneReading??current:current;
  try {sessionStorage.setItem('vladimir1:transfer',JSON.stringify({target:target.pathname,time:Date.now(),state:page==='guide'?state:null,reading}));}catch{}
  if(inLegalModal){
    event.preventDefault();
    location.replace(target.href);
  }
}));
if(!dialog&&history.state?.vladimirModal){
  const clean={...history.state};delete clean.vladimirModal;history.replaceState(clean,'');
}
function displayModal(kind,doc) {
  const documentChanged=modal?.doc!==doc;
  modal={kind,doc};lastFocus=lastFocus||document.activeElement;
  dialog.querySelectorAll('[data-panel]').forEach(p=>p.hidden=p.dataset.panel!==kind);
  dialog.classList.toggle('legal-dialog',kind==='legal');
  if(kind==='legal'){
    dialog.querySelector('.legal-language-slot').append(picker);
    picker.querySelectorAll('a').forEach((a,i)=>{
      const url=new URL(originalLanguageLinks[i]);
      url.searchParams.set('legal',doc);
      a.href=url.href;
    });
    dialog.querySelectorAll('[data-legal-doc]').forEach(el=>el.hidden=el.dataset.legalDoc!==doc);
    dialog.querySelectorAll('[data-legal-tab]').forEach(el=>{el.setAttribute('aria-selected',String(el.dataset.legalTab===doc));el.tabIndex=el.dataset.legalTab===doc?0:-1;});
    dialog.setAttribute('aria-labelledby','legal-dialog-title');
  } else dialog.setAttribute('aria-labelledby',kind+'-title');
  if(kind==='restore')document.querySelector('#restore-stage').textContent=DATA.ui.restoreStep.replace('{n}',Math.min(state.count+1,total));
  if(!dialog.open){
    scrollTop=scrollY;
    const root=document.documentElement;
    // Keep the same viewport width with the legal dialog open. Adding a
    // stable gutter when there was no classic scrollbar narrows the page.
    if(kind==='legal'&&innerWidth-root.clientWidth<1){
      legalGutter=[root.style.getPropertyValue('scrollbar-gutter'),root.style.getPropertyPriority('scrollbar-gutter')];
      root.style.setProperty('scrollbar-gutter','auto');
    }
    root.classList.add('modal-open');dialog.showModal();
  }
  if(kind==='legal'&&documentChanged)dialog.scrollTop=0;
  dialog.querySelector(`[data-panel="${kind}"] button:not([hidden])`)?.focus({preventScroll:true});
}
function showReadyModal(kind,doc,commitNavigation=()=>{}) {
  const request=++modalRequest;
  if(kind!=='legal'){
    commitNavigation();
    displayModal(kind,doc);
    return;
  }
  const copy=dialog.querySelector(`[data-legal-doc="${doc}"]`);
  if(!copy)return Promise.resolve(false);
  const reveal=ready=>{
    if(request!==modalRequest)return false;
    commitNavigation();
    displayModal(kind,doc);
    return ready;
  };
  if(copy.dataset.loaded==='true')return Promise.resolve(reveal(true));
  // Keep the current view until the new document is ready. The fallback link
  // is revealed only after a failed request, never as an intermediate frame.
  return loadLegalCopy(copy,DATA.legalURLs[doc]).then(reveal);
}
function openModal(kind,doc=null,replace=false,replaceOnClose=history.state?.vladimirModal?.replaceOnClose??false){
  let url=baseURL;
  if(kind==='legal'){
    url=new URL(baseURL,location.origin);
    url.searchParams.set('legal',doc);
  }
  const h={...history.state,vladimirModal:{kind,doc,base:baseURL,replaceOnClose}};
  return showReadyModal(kind,doc,()=>{
    (replace?history.replaceState:history.pushState).call(history,h,'',url);
  });
}
function hideModal(){
  ++modalRequest;
  if(!dialog?.open)return;
  dialog.close();modal=null;document.documentElement.classList.remove('modal-open');
  if(legalGutter){
    const [value,priority]=legalGutter;legalGutter=null;
    document.documentElement.style.setProperty('scrollbar-gutter',value,priority);
  }
  pickerAnchor.after(picker);picker.open=false;
  picker.querySelectorAll('a').forEach((a,i)=>a.href=originalLanguageLinks[i]);
  scrollTo(0,scrollTop);lastFocus?.focus({preventScroll:true});lastFocus=null;
}
function closeModal(){
  const current=history.state?.vladimirModal;
  if(current?.replaceOnClose){
    const next={...history.state};
    delete next.vladimirModal;
    history.replaceState(next,'',baseURL);
    hideModal();
  }else if(current)history.back();
  else hideModal();
}
window.addEventListener('popstate',e=>{const m=e.state?.vladimirModal;if(m&&dialog)showReadyModal(m.kind,m.doc);else hideModal();});
if(dialog){
  dialog.addEventListener('cancel',e=>{e.preventDefault();closeModal();});
  dialog.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',closeModal));
  dialog.querySelectorAll('[data-legal-tab]').forEach(b=>{
    b.addEventListener('click',()=>openModal('legal',b.dataset.legalTab,true));
    b.addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();
      const all=[...dialog.querySelectorAll('[data-legal-tab]')],i=all.indexOf(b);
      const next=e.key==='Home'?0:e.key==='End'?2:(i+(e.key==='ArrowRight'?1:2))%3;
      openModal('legal',all[next].dataset.legalTab,true);all[next].focus();
    });
  });
}
const supportCopy = document.querySelector('.support-copy');
if (supportCopy) {
  const address = supportCopy.querySelector('span');
  const status = supportCopy.nextElementSibling;
  let resetCopy;
  supportCopy.addEventListener('click', async () => {
    clearTimeout(resetCopy);
    supportCopy.removeAttribute('data-copy-success');
    status.textContent = '';
    try {
      await navigator.clipboard.writeText(address.textContent);
    } catch {
      const selection = window.getSelection();
      if (!selection) {
        status.textContent = supportCopy.dataset.copyFailed;
        return;
      }
      const range = document.createRange();
      range.selectNodeContents(address);
      selection.removeAllRanges();
      selection.addRange(range);
      try {
        if (!document.execCommand('copy')) throw new Error('Copy unavailable');
        selection.removeAllRanges();
      } catch {
        status.textContent = supportCopy.dataset.copyFailed;
        return;
      }
    }
    supportCopy.setAttribute('data-copy-success', '');
    status.textContent = supportCopy.dataset.copied;
    clearTimeout(resetCopy);
    resetCopy = setTimeout(() => {
      supportCopy.removeAttribute('data-copy-success');
      status.textContent = '';
    }, 2000);
  });
}
document.querySelector('[data-open-legal]')?.addEventListener('click',e=>{e.preventDefault();openModal('legal','legal');});
const faq=document.querySelector('#faq');
let guidePositioner;
if(fmbGuide||tcGuide){
  const progress=document.querySelector('#progress');
  guidePositioner=createItemPositioner(target=>{
    const margin=parseFloat(getComputedStyle(target).scrollMarginTop);
    return margin+(progress.classList.contains('sticky')?progress.offsetHeight+8:0);
  });
}
const closeGuideFaq=faq?bindFaq(faq,guidePositioner,{closeOutside:true}):null;
if(page==='guide'){
  const leaderAck=tcGuide?'vladimir1:t-capital:markets4you:leader-redirect-ack:v1':'vladimir1:markets4you:leader-redirect-ack:v1';
  try{state=readState(JSON.parse(localStorage.getItem(KEY)));}catch{storageFailed=true;}
  if(isTransfer&&transfer.state)state=readState(transfer.state);
  const returning=state.visited, boxes=[...document.querySelectorAll('[data-step-check]')];
  function save(){
    state.visited=true;
    try{localStorage.setItem(KEY,JSON.stringify(state));storageFailed=false;}catch{storageFailed=true;}
    document.querySelector('#storage-status').hidden=!storageFailed;
  }
  const steps=[...document.querySelectorAll('.step')];
  function render(keepStepBodies=false){
    steps.forEach((s,i)=>{
      const locked=i>state.count,open=state.open===i&&!locked;
      s.classList.toggle('locked',locked);s.classList.toggle('complete',i<state.count);
      const button=s.querySelector('[data-step-toggle]');
      button.disabled=locked;button.setAttribute('aria-expanded',String(open));
      if(!keepStepBodies)s.querySelector('.step-content').hidden=!open;
      boxes[i].checked=i<state.count;boxes[i].disabled=locked;
    });
    const p=document.querySelector('#progress');p.classList.toggle('sticky',progressSticky(state,total));
    document.querySelector('#progress-count').textContent=state.count+' / '+total;
    document.querySelector('#progress-fill').style.width=(state.count/total*100)+'%';
    document.querySelector('[role=progressbar]').setAttribute('aria-valuenow',state.count);
    document.querySelector('#completion').hidden=state.count!==total;
  }
  const stepHeads=[...document.querySelectorAll('.step-head')];
  function changeStep(next, destination){
    const animate=next!==state&&guidePositioner;
    if(animate){
      const changes=closeGuideFaq?.()??[];
      for(const i of new Set([state.open,next.open])){
        if(i===null)continue;
        const box=steps[i], content=box.querySelector('.step-content');
        changes.push({box,content,open:i===next.open,show:open=>{content.hidden=!open;}});
      }
      guidePositioner.transition(changes,destination??stepHeads[next.open]);
    }
    state=next;save();render(animate);
  }
  boxes.forEach((b,i)=>b.addEventListener('change',()=>{
    const next=checkStep(state,i,b.checked,total);
    changeStep(next,next.count===total?document.querySelector('#completion'):null);
  }));
  document.querySelectorAll('[data-step-toggle]').forEach((b,i)=>b.addEventListener('click',()=>{
    changeStep(toggleStep(state,i,total));
  }));
  function restart(){
    guidePositioner?.reset();
    if(fmbGuide||tcGuide){
      try{localStorage.removeItem(leaderAck);}catch{}
    }
    changeStep(readState({visited:true,count:0,open:0}));
  }
  document.querySelectorAll('[data-restart]').forEach(b=>b.addEventListener('click',()=>{
    if(!modal){restart();return;}
    dialog.addEventListener('close',restart,{once:true});
    closeModal();
  }));
  document.querySelector('[data-continue]').addEventListener('click',closeModal);
  document.querySelector('[data-already]')?.addEventListener('click',()=>openModal('confirm',null,true));
  document.querySelector('[data-confirm-return]')?.addEventListener('click',()=>openModal('restore',null,true));
  document.querySelector('[data-confirm-done]')?.addEventListener('click',()=>{guidePositioner?.reset();state={visited:true,count:total,open:null};save();render();closeModal();});
  const leader=document.querySelector('[data-leader-link]');
  if(leader){
    leader.addEventListener('click',event=>{
      if(event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
      let acknowledged=false;try{acknowledged=localStorage.getItem(leaderAck)==='1';}catch{}
      if(!acknowledged){event.preventDefault();openModal('leader');}
    });
    document.querySelector('[data-leader-confirm]').addEventListener('click',()=>{
      try{localStorage.setItem(leaderAck,'1');}catch{}
      window.open(leader.href,'_blank','noopener,noreferrer');
      closeModal();
    });
  }
  if (fmbGuide || (tcGuide && telegramGuide)) {
    let closingModal=false;
    dialog?.addEventListener('close',()=>{closingModal=false;});
    setBackAction(()=>{
      if (picker.open) {picker.open=false;return true;}
      if (dialog?.open) {
        if (!closingModal) {
          closingModal=true;
          closeModal();
        }
        return true;
      }
      if (closeGuideFaq?.closeDeepest()) return true;
      if (state.open===null) return false;
      changeStep(toggleStep(state,state.open,total));
      return true;
    });
  }
  save();render();
  if(!requestedDoc&&returning&&state.count<total&&!isTransfer&&!isHistoryReturn)openModal('restore',null,Boolean(history.state?.vladimirModal));
}
if(requestedDoc){
  const loaded=openModal('legal',requestedDoc,true,history.state?.vladimirModal?.replaceOnClose??true);
  loaded.then(ready=>{
    if(ready&&modal?.kind==='legal'&&modal.doc===requestedDoc){
      const copy=dialog.querySelector('[data-legal-doc]:not([hidden])');
      if(copy)restoreTransferredReading(copy,dialog);
    }
  });
}
if(standaloneCopy)restoreTransferredReading(standaloneCopy,document.scrollingElement);
