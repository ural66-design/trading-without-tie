// Regenerate the existing article buttons, avoiding layout changes after SDK load.
import {readFile, writeFile} from 'node:fs/promises';
import {staticArticleNavigation} from '../site/src/fmb-article-navigation.js';
const langs=['ru','en','es','pt-BR','tr','hi','id','ms','th','vi','fil'];
const paths=['','strategy/','rules/','report/'];
const newMode=`<!-- fmb-article-mode --><script>
if(new URLSearchParams(location.search).get('view')==='telegram'){
  document.documentElement.dataset.fmbArticleView='telegram';
  document.body.classList.add('telegram-view');
  document.addEventListener('click',event=>{
    const a=event.target.closest?.('[data-article-nav]');
    if(!a)return;
    const url=new URL(a.href);
    url.searchParams.set('view','telegram');
    a.href=url.href;
  },true);
}
</script><!-- /fmb-article-mode -->`;
for(const lang of langs) for(const path of paths){
  const file=new URL('../site/'+lang+'/fast-money-bot/articles/'+path+'index.html',import.meta.url);
  const old=await readFile(file,'utf8');
  let next=old.replace(/<!-- fmb-article-mode -->[\s\S]*?<!-- \/fmb-article-mode -->/g,'')
              .replace(/<!-- fmb-article-footer -->[\s\S]*?<!-- \/fmb-article-footer -->/g,'');
  next=next.replace(/<body\b[^>]+>/,tag=>tag+newMode);
  if(path)next=next.replace('</article>','<!-- fmb-article-footer -->'+staticArticleNavigation(path.slice(0,-1),lang)+'<!-- /fmb-article-footer --></article>');
  next=next.replace(/fmb-timezone\.js\?v=[^"]+/g,'fmb-timezone.js?v=article-nav-static-1')
           .replace(/fmb-articles-stable\.css\?v=[^"]+/g,'fmb-articles-stable.css?v=article-nav-static-1');
  if(next!==old)await writeFile(file,next);
}
