'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');

const menu = /(<nav\b[^>]*(?:class="language-menu"|aria-label="Language")[^>]*>)([\s\S]*?)(<\/nav>)/gi;
const option = /(?:<p>)?<a\b[^>]*\slang="([A-Za-z0-9-]+)"(?=\s|>)[^>]*>[\s\S]*?<\/a>(?:<\/p>)?/gi;
const summary = /(<details\b[^>]*\bclass="language-picker"[^>]*><summary\b[^>]*>)([\s\S]*?)(<\/summary>)/i;
const globe = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></svg>';
const redirect = /const urls=(\{[^}]+\});let saved;[\s\S]*?const selected=[^;]+;/;
const code = l => l==='es-419'?'es':l;
const codes = s => [...s.matchAll(option)].map(m => code(m[1]));
const route = p => '/'+p.slice(5).replace(/(^|\/)index\.html$/,'$1');
const activeOf = c => c.locales.filter(l => !c.hidden.includes(l));
const configCheck = c => {
  assert.equal(new Set(c.locales).size,c.locales.length,'Duplicate locale');
  assert.equal(new Set(c.hidden).size,c.hidden.length,'Duplicate hidden locale');
  assert(c.hidden.every(l=>c.locales.includes(l)),'Unknown hidden locale');
  assert(activeOf(c).includes(c.fallback),'Fallback must be selectable');
};
function redirectCode(urls,c) {
  const hidden = c.hidden.flatMap(l=>l==='fil'?['fil','tl']:[l]);
  const pattern = hidden.length ? '/^('+hidden.join('|')+')(?:-|$)/i.test(v||\'\')' : 'false';
  const tagalog = c.hidden.includes('fil') ? '' : "if(v==='tl'||v.startsWith('tl-'))return 'fil';";
  return 'const urls='+JSON.stringify(urls)+";let saved;try{saved=localStorage.getItem('vladimir1:language')}catch{}const normal=v=>{v=v.toLowerCase();if(v.startsWith('pt'))return 'pt-BR';"+tagalog+
    "return v.split('-')[0]};const supported=Object.keys(urls);const browserLanguages=navigator.languages?.length?navigator.languages:[navigator.language];const inactive=v=>"+pattern+
    ";const selected=supported.includes(saved)?saved:inactive(saved)||inactive(browserLanguages[0])?"+JSON.stringify(c.fallback).replace(/"/g,"'")+":browserLanguages.filter(v=>!inactive(v)).map(normal).find(x=>supported.includes(x))||"+JSON.stringify(c.fallback).replace(/"/g,"'")+";";
}
function rewrite(html,p,c,readReference) {
  const active = activeOf(c);
  let reference;
  const old = () => reference ??= readReference(p);
  const oldMenus = () => [...old().matchAll(menu)].map(m=>m[2]);
  let idx=0;
  let next=html.replace(menu,(full,open,body,close)=>{
    const i=idx++;
    const current=codes(body);
    if(!current.length)return full;
    const target=c.locales.filter(l=>active.includes(l));
    let out=body.replace(option,(m,l)=>c.hidden.includes(code(l))?'':m);
    const missing=target.filter(l=>!current.includes(l));
    if(missing.length){
      const backup=oldMenus()[i];
      assert(backup,p+' has no matching reference menu; supply the missing alternate links first');
      const original=new Map([...backup.matchAll(option)].map(m=>[code(m[1]),m[0]]));
      for(const l of missing){
        const snippet=original.get(l);
        assert(snippet,p+': no reference option for '+l);
        // Keep the established order without changing markup on retained options.
        const position=c.locales.indexOf(l);
        const following=[...out.matchAll(option)].find(m=>c.locales.indexOf(code(m[1]))>position);
        const last=[...out.matchAll(option)].at(-1);
        assert(last,p+': no retained language option');
        const offset=following?.index ?? last.index+last[0].length;
        out=out.slice(0,offset)+snippet+out.slice(offset);
      }
    }
    return open+out+close;
  });
  const locale=p.split('/')[1];
  if(c.locales.includes(locale)){
    next=next.replace(summary,(full,open,content,close)=>{
      if(c.hidden.includes(locale))return open+globe+close;
      if(content!==globe)return full;
      const original=old().match(summary);
      assert(original,p+' has no archived language badge');
      return open+original[2]+close;
    });
  }
  next=next.replace(redirect,(m,json)=>{
    const current=JSON.parse(json);
    const missing=active.filter(l=>!Object.hasOwn(current,l));
    let extra={};
    if(missing.length){
      const original=old().match(redirect);
      assert(original,p+' has no archived automatic locale routes');
      extra=JSON.parse(original[1]);
    }
    const urls=Object.fromEntries(active.map(l=>{
      const href=current[l]??extra[l];
      assert(href,p+': no automatic route for '+l);
      return [l,href];
    }));
    return redirectCode(urls,c);
  });
  return next;
}
function verify(files,read,c) {
  configCheck(c);
  const active=activeOf(c), htmlFiles=files.filter(p=>p.endsWith('.html')).sort();
  const fileSet=new Set(files);
  const localeRoutes = htmlFiles.filter(p=>p.startsWith('site/en/')).map(p=>p.slice('site/en/'.length));
  for (const l of c.locales) {
    assert(fileSet.has('site/locales/'+l+'.json'),'Missing locale dictionary '+l);
    for(const s of localeRoutes)assert(fileSet.has('site/'+l+'/'+s),'Missing translated route '+l+'/'+s);
  }
  let menus=0, redirects=0, archivedBadges=0;
  for(const p of htmlFiles){
    const t=read(p);
    for(const [,,body] of t.matchAll(menu)){
      const listed=codes(body);
      if(!listed.length)continue;
      assert.deepEqual([...listed].sort(),[...active].sort(),p+' selector');
      menus++;
    }
    for(const m of t.matchAll(option))assert(!c.hidden.includes(code(m[1])),p+' offers hidden language '+m[1]);
    const l=p.split('/')[1];
    const badge=t.match(summary);
    if(c.hidden.includes(l)&&badge){assert.equal(badge[2],globe,p+' archived language badge');archivedBadges++;}
    if(active.includes(l)&&badge)assert.notEqual(badge[2],globe,p+' missing active language badge');
    if(!t.includes('navigator.languages')||!t.includes('const urls='))continue;
    const script=[...t.matchAll(/<script>([\s\S]*?)<\/script>/gi)].map(m=>m[1]).find(s=>s.includes('navigator.languages')&&s.includes('const urls='));
    assert(script,p+' selects locale outside expected script');
    const config=script.match(redirect);
    assert(config,p+' malformed language fallback');
    const urls=JSON.parse(config[1]);
    assert.deepEqual(Object.keys(urls),active,p+' auto-selection locales');
    const href='https://www.vladimir1.com'+route(p)+'?view=telegram&project=t-capital&legal=privacy';
    const exercise=(saved,langs,expected)=>{
      let result;
      vm.runInNewContext(script,{URL,navigator:{languages:langs,language:langs[0]},localStorage:{getItem:()=>saved},location:{href,replace:v=>{result=v;}}},{timeout:200});
      const destination=new URL(result),target=new URL(urls[expected],href);
      assert.equal(destination.pathname,target.pathname,p+' automatic selection '+saved+' / '+langs);
      assert.equal(destination.searchParams.get('view'),'telegram',p+' Telegram view');
      assert.equal(destination.searchParams.get('project'),'t-capital',p+' Telegram project');
      assert.equal(destination.searchParams.get('legal'),'privacy',p+' legal state');
    };
    for(const key of active)exercise(key,['xx'],key);
    for(const key of c.hidden){
      exercise(key,['es-ES'],c.fallback);
      exercise(null,[key+'-XX','es-ES'],c.fallback);
    }
    exercise(null,['tl-PH','es-ES'],c.hidden.includes('fil')?c.fallback:'fil');
    exercise(null,['zz-ZZ'],c.fallback);
    exercise(null,['pt-PT'],'pt-BR');
    redirects++;
  }
  assert(menus>=c.locales.length,'No language panels checked');
  assert.equal(redirects,8,'Unexpected number of automatic language entry points');
  return {locales:c.locales.length, active:active.length, menus, redirects, archivedBadges, translatedRoutes:localeRoutes.length*c.locales.length};
}
if(require.main===module){
  const root=path.resolve(__dirname,'..');
  const c=JSON.parse(fs.readFileSync(path.join(__dirname,'site-languages.json'),'utf8'));
  const all=folder=>fs.readdirSync(folder,{withFileTypes:true}).flatMap(e=>e.isDirectory()?all(path.join(folder,e.name)):[path.join(folder,e.name)]);
  const files=all(path.join(root,'site')).map(p=>path.relative(root,p).split(path.sep).join('/'));
  const read=p=>fs.readFileSync(path.join(root,p),'utf8');
  const action=process.argv[2]??'--check';
  if(action==='--apply'){
    configCheck(c);
    // Only read archived menu snippets when something must be restored.
    const ref=p=>{
      try{return execFileSync('git',['show',c.reference+':'+p],{cwd:root,encoding:'utf8',stdio:['ignore','pipe','ignore']});}
      catch{throw Error('Missing archival menu for '+p+'. Fetch full history or provide the alternate links before retrying.');}
    };
    const changes=new Map();
    for(const p of files.filter(p=>p.endsWith('.html'))){
      const before=read(p), after=rewrite(before,p,c,ref);
      if(before!==after)changes.set(p,after);
    }
    const result=verify(files,p=>changes.get(p)??read(p),c);
    // Validate the full candidate before writing any file.
    for(const [p,html] of changes)fs.writeFileSync(path.join(root,p),html,'utf8');
    console.log(JSON.stringify({changed:changes.size,...result}));
  }else if(action==='--check'){
    console.log(JSON.stringify(verify(files,read,c)));
  }else throw Error('Use --check or --apply');
}
module.exports={rewrite,verify};
