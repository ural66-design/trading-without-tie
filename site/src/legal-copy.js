const pendingLegalCopies=new WeakMap();
export function loadLegalCopy(copy,url){
  if(copy.dataset.loaded==='true')return Promise.resolve(true);
  if(pendingLegalCopies.has(copy))return pendingLegalCopies.get(copy);
  copy.setAttribute('aria-busy','true');
  const pending=fetch(url).then(response=>{
    if(!response.ok)throw Error(`Legal document request failed: ${response.status}`);
    return response.text();
  }).then(html=>{
    const source=new DOMParser().parseFromString(html,'text/html').querySelector('main.legal-copy');
    source?.querySelector(':scope > :is(.internal-nav, a.back)')?.remove();
    if(!source?.firstElementChild?.matches('h1')||!source.querySelector('h2'))throw Error('Missing legal document');
    source.firstElementChild.remove();
    for(const link of source.querySelectorAll('a[href]')){
      link.href=new URL(link.getAttribute('href'),url).href;
    }
    copy.replaceChildren(...source.childNodes);
    copy.dataset.loaded='true';
    document.dispatchEvent(new CustomEvent('vladimir1:legal-copy-loaded',{detail:copy}));
    return true;
  }).catch(()=>false).finally(()=>{
    pendingLegalCopies.delete(copy);
    copy.removeAttribute('aria-busy');
  });
  pendingLegalCopies.set(copy,pending);
  return pending;
}
