// Run AFTER prerender-fmb-articles.mjs; compile invariant protections only.
// PLAYWRIGHT_MODULE and CHROMIUM may point at a local Playwright and browser.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const { readFile,writeFile }=require('node:fs/promises');
const {join}=require('node:path');
const root=join(__dirname,'..','site');
const languages=['ru','en','es','pt-BR','tr','hi','id','ms','th','vi','fil'];
(async()=>{
 const s=await readFile(join(root,'src','prose-spacing.js'),'utf8');
 const end=s.indexOf('const context=document.createElement');
 if(end<0) throw Error('Cannot locate typography split point');
 const preparation=s.slice(0,end).replace(/^export /gm,'');
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM || undefined,args:['--no-sandbox']});
 try{
  const page=await browser.newPage();
  for(const lang of languages)for(const route of ['', 'strategy','rules','report']){
   const file=join(root,lang,'fast-money-bot','articles',route,'index.html');
   const original=await readFile(file,'utf8');
   const result=await page.evaluate(({original,preparation})=>{
    const doc=new DOMParser().parseFromString(original,'text/html');
    if(!doc.querySelector('main'))throw Error('Missing main');
    // Bind preparation to an inert DOM. No page scripts, stylesheet requests
    // or post-first-paint text operations are involved.
    return new Function('document','location',preparation+`
     for(const block of blocks)prepare(block);
     return document.querySelector('main').outerHTML;`)(doc,{pathname:''});
   },{original,preparation});
   const output=original.replace(/<main\b[\s\S]*?<\/main>/u,()=>result);
   if(output!==original)await writeFile(file,output);
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
