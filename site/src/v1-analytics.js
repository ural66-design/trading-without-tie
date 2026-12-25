/* V1 Analytics: anonymous aggregate events; temporary per-tab page counters only, no visitor IDs. */
(() => {
  'use strict';
  const self = document.currentScript;
  const endpoint = self?.dataset.endpoint || 'https://stats.vladimir1.com/collect';
  const hosts = new Set(['www.vladimir1.com','vladimir1.com']);
  const languages = new Map(['ru','en','es','pt-BR','tr','id','ms','th','vi','hi','fil'].map(x=>[x.toLowerCase(),x]));
  const sections = new Set(['','fast-money-bot','fast-money-bot/instruction','fast-money-bot/faq','fast-money-bot/articles','fast-money-bot/articles/strategy','fast-money-bot/articles/report','fast-money-bot/articles/rules','fast-money-bot/legal','t-capital','t-capital/instruction','t-capital/faq','legal','privacy','risks']);
  const optKey='v1:analytics:excluded';
  const isOff=()=>{try{return localStorage.getItem(optKey)==='1'||navigator.globalPrivacyControl===true||navigator.doNotTrack==='1'||window.doNotTrack==='1'}catch{return true}};
  if(window.top!==window||isOff()||!hosts.has(location.hostname))return;
  function route(u){
    if(!hosts.has(u.hostname))return null;
    const clean=u.pathname.replace(/\/+$/,'').replace(/\/index\.html$/,'');
    const parts=clean.replace(/^\//,'').split('/'),lang=languages.get(parts.shift()?.toLowerCase());
    const sec=parts.join('/');
    if(!lang||!sections.has(sec))return null;
    return {path:'/'+lang+'/'+(sec?sec+'/':''),sec};
  }
  function context(r,u,fallback){
    if(!r)return '';
    if(r.sec.startsWith('fast-money-bot'))return 'FMB';
    if(r.sec.startsWith('t-capital'))return 'T-Capital';
    if(['legal','privacy','risks'].includes(r.sec)){
      const p=u.searchParams.get('project');
      if(p==='t-capital')return 'T-Capital';
      if(p==='fast-money-bot'||p==='fmb')return 'FMB';
      if(fallback?.sec?.startsWith('fast-money-bot'))return 'FMB';
      if(fallback?.sec?.startsWith('t-capital'))return 'T-Capital';
    }
    return 'Vladimir1';
  }
  const u=new URL(location.href),current=route(u);
  if(!current)return;
  let ref=null,prev=null;
  try{if(document.referrer){ref=new URL(document.referrer);prev=route(ref)}}catch{}
  const project=context(current,u,prev);
  const channel=u.searchParams.get('view')==='telegram'?'telegram':'web';
  const recognized=(h)=>{h=h.toLowerCase();const is=(s)=>h===s||h.endsWith('.'+s);
    if(is('t.me')||is('telegram.org')||is('telegram.me'))return 'telegram';
    if(is('youtube.com')||is('youtu.be'))return 'youtube';
    if(is('instagram.com'))return 'instagram';
    if(is('threads.net')||is('threads.com'))return 'threads';
    if(is('google.com')||/^([a-z0-9-]+\.)*google\.[a-z.]+$/.test(h)||is('yandex.ru')||is('yandex.com')||is('bing.com')||is('duckduckgo.com'))return 'search';
    return 'other';};
  const redirectKey='v1:analytics:redirect-source:v2';
  let forwarded='';
  try{const item=JSON.parse(sessionStorage.getItem(redirectKey)||'null');sessionStorage.removeItem(redirectKey);
    if(item&&ref&&hosts.has(ref.hostname)&&item.to===u.pathname&&Date.now()-item.at>=0&&Date.now()-item.at<60000&&['direct','internal','telegram','youtube','instagram','threads','search','other'].includes(item.source))forwarded=item.source;
  }catch{}
  const source=forwarded||(prev?'internal':ref?recognized(ref.hostname):channel==='telegram'?'telegram':'direct');
  const device=(()=>{const ua=navigator.userAgent||'';if(/iPad|Tablet|Android(?!.*Mobile)/i.test(ua)||(/Macintosh/i.test(ua)&&navigator.maxTouchPoints>1))return 'tablet';if(/Mobi|iPhone|Android/i.test(ua))return 'mobile';return ua?'desktop':'unknown'})();
  let currentSource=source,viewDay="",viewActive=false;const base={path:current.path,context:project,channel,device};
  function transmit(extra){
    if(isOff()||!viewActive)return;
    try{fetch(endpoint,{method:'POST',mode:'cors',credentials:'omit',cache:'no-store',keepalive:true,referrerPolicy:'no-referrer',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({...base,source:currentSource,rev:2,day:viewDay,...extra})}).catch(()=>{})}catch{}
  }

  // Per-tab state contains only this page's aggregate counters, not an identifier.
  const resumeKey='v1:analytics:view-counters:v2';
  const dateHere=()=>{const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Yekaterinburg',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());const v=Object.fromEntries(parts.map(x=>[x.type,x.value]));return v.year+'-'+v.month+'-'+v.day};
  const navType=()=>{try{return performance.getEntriesByType('navigation')[0]?.type||'navigate'}catch{return 'navigate'}};
  const monotonic=()=>performance.now();
  let active=0,lastTick=0,lastInteraction=0,visible=false,timer=null,started=false;
  let maxHeight=0,maxBottom=0,eligible=false,sampleSent=false,lastSentDepth=0;
  let suppressReload=false;
  function persisted(){try{return JSON.parse(sessionStorage.getItem(resumeKey)||'null')}catch{return null}}
  function remember(){if(!viewActive||isOff())return;try{sessionStorage.setItem(resumeKey,JSON.stringify({path:current.path,project,channel,day:viewDay,source:currentSource,maxHeight,maxBottom,eligible,sampleSent,lastSentDepth,active:Math.max(0,Math.min(active,34999))}))}catch{}}
  function markActive(){lastInteraction=monotonic()}
  function sampleDepth(){
    if(!viewActive||!visible||document.readyState==='loading')return;
    const doc=document.documentElement,h=Math.max(doc.scrollHeight,document.body?.scrollHeight||0),v=window.innerHeight;
    if(!h||!v||h<=v+2)return;
    eligible=true;maxHeight=Math.max(maxHeight,h);
    maxBottom=Math.max(maxBottom,Math.min(h,Math.max(0,window.scrollY)+v));
  }
  function depthNow(){return eligible&&maxHeight?Math.max(0,Math.min(100,Math.round(maxBottom/maxHeight*100))):0}
  function tick(){
    const now=monotonic();
    if(visible&&lastTick)active+=Math.min(5000,Math.max(0,Math.min(now,lastInteraction+180000)-lastTick));
    lastTick=now;
  }
  function flush(){
    if(!viewActive)return;
    tick();sampleDepth();
    const secs=Math.min(35,Math.floor(active/1000)),nowDepth=depthNow(),depth=nowDepth-lastSentDepth,count=eligible&&!sampleSent?1:0;
    if(secs||depth||count){active-=secs*1000;lastSentDepth=nowDepth;sampleSent=sampleSent||!!count;transmit({kind:'engagement',seconds:secs,depth_delta:depth,depth_count:count})}
    remember();
  }
  function begin(restored=false){
    if(isOff()||document.visibilityState!=='visible'||document.prerendering||(suppressReload&&!restored))return;
    if(restored)suppressReload=false;
    const reloading=!restored&&navType()==='reload',saved=reloading?persisted():null;
    currentSource=restored?'internal':source;viewDay=dateHere();
    maxHeight=0;maxBottom=0;eligible=false;sampleSent=false;lastSentDepth=0;active=0;
    lastTick=monotonic();lastInteraction=lastTick;visible=true;
    if(reloading){
      if(!saved||saved.path!==current.path||saved.project!==project||saved.channel!==channel||!/^\d{4}-\d{2}-\d{2}$/.test(saved.day)||!['internal','direct','telegram','youtube','instagram','threads','search','other'].includes(saved.source)){suppressReload=true;return}
      viewDay=saved.day;currentSource=saved.source;maxHeight=Math.max(0,Number(saved.maxHeight)||0);maxBottom=Math.max(0,Math.min(maxHeight,Number(saved.maxBottom)||0));eligible=!!saved.eligible;sampleSent=!!saved.sampleSent;lastSentDepth=Math.max(0,Math.min(100,Number(saved.lastSentDepth)||0));active=Math.max(0,Math.min(34999,Number(saved.active)||0));viewActive=true;
    }else{
      viewActive=true;
      const previous=prev&&!restored&&currentSource==='internal'?{previous:prev.path,previous_context:context(prev,ref,null)}:{};
      transmit({kind:'view',entry:currentSource==='internal'?0:1,...previous});
    }
    remember();
    requestAnimationFrame(()=>{if(visible){sampleDepth();if(eligible&&!sampleSent)flush()}});
  }
  let scrollQueued=false;
  function onScroll(){markActive();if(!viewActive||!visible)return;if(!scrollQueued){scrollQueued=true;requestAnimationFrame(()=>{scrollQueued=false;sampleDepth()})}}
  const idx=(nodes,node)=>Array.prototype.indexOf.call(nodes,node)+1;
  function clicked(e){
    if(!viewActive||!visible||!e.isTrusted||e.defaultPrevented)return;
    const el=e.target instanceof Element?e.target.closest('a,button,summary'):null;
    if(!el)return;
    let action='';
    if(el.matches('summary')){
      const detail=el.parentElement;
      if(detail?.tagName==='DETAILS'&&!detail.open){
        if(detail.matches('.faq-topic')){
          const i=idx(document.querySelectorAll('.faq-topic'),detail);if(i>0&&i<=199)action='faq_topic_'+i;
        }else if(detail.closest('.faq-questions')){
          const i=idx(document.querySelectorAll('.faq-questions details'),detail);if(i>0&&i<=199)action='faq_question_'+i;
        }else if(current.sec.endsWith('/instruction')&&detail.closest('#faq')){
          const i=idx(document.querySelectorAll('#faq details'),detail);if(i>0&&i<=199)action='instruction_faq_'+i;
        }
      }
    }else if(el.matches('[data-step-toggle]')){
      const i=idx(document.querySelectorAll('[data-step-toggle]'),el);if(i>0&&i<100)action='step_open_'+i;
    }else if(el.matches('[data-legal-tab]')){
      action=({legal:'legal',privacy:'legal_privacy',risks:'legal_risks'})[el.dataset.legalTab]||'';
    }else if(el.matches('[data-restart]'))action='restart';
    else if(el.matches('[data-continue]'))action='continue';
    else if(el.matches('[data-confirm-done]'))action='complete';
    else if(el.matches('.support-copy'))action='copy_email';
    else if(el.matches('[data-lang]'))action='language';
    else if(el.matches('[data-open-legal]'))action='legal';
    else if(el.tagName==='A'){
      try{
        const dest=new URL(el.href,location.href);
        if(dest.protocol==='mailto:')action='email';
        else if(dest.protocol==='https:'||dest.protocol==='http:'){
          const r=route(dest),h=dest.hostname.toLowerCase(),is=s=>h===s||h.endsWith('.'+s);
          if(r){if(r.sec.endsWith('/instruction'))action='connect';else if(r.sec.includes('/articles/'))action='article';else if(!r.sec)action='home';else if(['legal','privacy','risks'].includes(r.sec))action='legal';else action='internal'}
          else if(is('t.me')||is('telegram.org'))action='telegram';
          else if(is('youtube.com')||is('youtu.be'))action='youtube';
          else if(is('instagram.com'))action='instagram';
          else if(is('threads.net')||is('threads.com'))action='threads';
          else if(['markets4you.com','forex4you.com','roboforex.com','roboforex.org','fibogroup.com','fiboforex.org','cxm.com','cxmdirect.com'].some(is))action='broker';
          else action='other';
        }
      }catch{}
    }
    if(action)transmit({kind:'action',action});
  }
  function changed(e){const input=e.target;if(viewActive&&visible&&e.isTrusted&&input instanceof Element&&input.matches('input[data-step-check]')&&input.checked){const i=idx(document.querySelectorAll('input[data-step-check]'),input);if(i>0&&i<100)transmit({kind:'action',action:'step_check_'+i})}}

  function start(){
    if(started||isOff())return;if(document.prerendering){document.addEventListener('prerenderingchange',start,{once:true});return}started=true;
    if(document.visibilityState==='visible')begin();
    window.addEventListener('scroll',onScroll,{passive:true});
    for(const ev of ['pointerdown','touchstart','keydown'])window.addEventListener(ev,markActive,{passive:true});
    document.addEventListener('click',clicked,{capture:true,passive:true});
    document.addEventListener('change',changed,{capture:true,passive:true});
    document.addEventListener('DOMContentLoaded',()=>{if(visible){sampleDepth();if(eligible&&!sampleSent)flush()}},{once:true});
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){flush();visible=false}else if(document.visibilityState==='visible'){if(!viewActive)begin();else{visible=true;lastTick=monotonic();markActive();sampleDepth()}}});
    window.addEventListener('pagehide',()=>{flush();visible=false});
    window.addEventListener('pageshow',e=>{if(e.persisted&&!isOff())begin(true)});
    timer=setInterval(()=>{if(isOff()){clearInterval(timer);return}if(!viewActive||!visible)return;tick();sampleDepth();if(active>=15000||Math.abs(depthNow()-lastSentDepth)>=5||(eligible&&!sampleSent))flush();else remember()},5000);
  }
  start();
})();
