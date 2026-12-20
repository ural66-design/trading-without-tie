const atomic = '.protected-name,.keep-words,.long-word';
const controls = 'script,style,input,select,textarea,[contenteditable],p[role=status],.home p[data-home-intro],[aria-hidden=true],.step-toggle .step-number';
const nameSeparator = '[\\s\\u00a0]*';
const names = /Fast[\s\u00a0]+Money[\s\u00a0]+Bot|MetaTrader[\s\u00a0]*4|Classic[\s\u00a0]+Pro|Markets4you|Vladimir1\.com|T[-‑]Capital|Myfxbook|Telegram(?:[-‑](?:бот|канал)[а-яё]*)?|YouTube|Google\s*\/\s*Facebook|Google|Facebook|Share4you|e-mail|\b(?:ID|IP)[-‑][\p{L}\p{M}]+|(?:стоп[-‑]лосс[\p{L}\p{M}]*|stop[-‑]loss(?:[-‑]nya)?|proof[-‑]of[-‑]address)/giu;
const number = '\\d+(?:[.,]\\d+)?';
const units = '(?:минут[а-яё]*|час[а-яё]*|секунд[а-яё]*|км|кг|мин\\.|minutes?|hours?|seconds?|km|kg|minutos?|horas?|segundos?|menit|minit|jam|dakika|saat|phút|giờ|นาที|ชั่วโมง|मिनट|घंट[ेा]|USD|EUR|USDT)';
const values = '[$€£]'+nameSeparator+number+'|'+number+nameSeparator+'%|\\d+\\s*[:–—−-]\\s*\\d+|'+number+nameSeparator+units+'(?![\\p{L}\\p{M}])';
// Export the same matchers used by the formatter for corpus and regression checks.
export const protectionRegistry = {
  brands: /Fast\s+Money\s+Bot|T[-‑]Capital|MetaTrader\s*4|Markets4you|Classic\s+Pro|Myfxbook|Vladimir1\.com|YouTube|Google\s*\/\s*Facebook|Google|Facebook|Share4you|Bot\s+Telegram|Telegram(?:\s+ID|[-‑](?:бот(?:а|е|у)?|канал(?:а|е|у)?))?/iu,
  terms: /стоп[-‑]лосс(?:ов|а|ом|е|ы)?|stop[-‑]loss(?:es|[-‑]nya)?|स्टॉप[-‑]लॉस|proof[-‑]of[-‑]address|e-mail|ID[-‑]карт[ауые]|IP[-‑]адрес(?:а|ов|е|ом)?/iu,
  values: new RegExp('[$€£]'+nameSeparator+number+'|'+number+nameSeparator+'(?:[%$€£]|руб\\.|'+units+')|'+number+'\\s*[:–—−-]\\s*'+number, 'iu')
};
// Article tables and charts also display standalone and locale-grouped numbers.
const grouped = '(?:\\d{1,3}(?:[ .,  ]\\d{2,3})*[ .,  ]\\d{3}(?:[.,]\\d+)?|'+number+')';
const sign = '[+−-]?[≈~]?';
const signed = sign+grouped;
const articleUnits = '(?:'+units+'|ч|мин|сек|h|min|sec|seg|s|oras|detik|giây|sekund[ae]?|सेकंड|वินาที|(?:sa|dk|sn|ชม)\\.)';
const articleValues = sign+'(?:[%$€£]'+nameSeparator+')?'+grouped+
  '(?:\\s*[:–—−-]\\s*'+signed+'|'+nameSeparator+'(?:[%$€£]|руб\\.|'+articleUnits+'))?';
const homeAtoms = new RegExp(names.source+'|'+values,'giu');
const wordEdge = '[\\p{L}\\p{M}\\p{N}_]';
const guideAtoms = new RegExp('(?<!'+wordEdge+')('+Object.values(protectionRegistry).map(r=>r.source).join('|')+')(?!'+wordEdge+')','giu');
const articleAtoms = new RegExp('(?<!'+wordEdge+')('+protectionRegistry.brands.source+'|'+
  protectionRegistry.terms.source+'|'+articleValues+')(?!'+wordEdge+')','giu');
const quotedText = /«[^»]+»|“[^”]+”|„[^“]+“|"[^"\n]+"/gu;
const compoundWord = /[\p{L}\p{M}\p{N}]+(?:[-‐‑][\p{L}\p{M}\p{N}]+)+/gu;

const language = document.documentElement.lang;
const segmenter = new Intl.Segmenter(language,{granularity:'word'});
const sentenceSegmenter = new Intl.Segmenter(language,{granularity:'sentence'});
const prose = 'main:not(.placeholder), dialog .legal-copy, dialog [data-panel=leader]';
const articleMenuLabel = '.fmb-article-links > a > span:first-child';
const textBlocks = 'p,li,blockquote,figcaption,dd,td,h1,h2,h3,h4,h5,h6,summary,.button,.step-toggle,'+
  '.fmb-articles :is(th,[data-prose-block]),'+articleMenuLabel;
const blocks = [...new Set([...document.querySelectorAll(prose)].flatMap(e=>[...e.querySelectorAll(textBlocks)]))].filter(e=>!e.closest(controls));
const technicalLinks = 'a[href^="mailto:"],a[href^="tel:"]';
const noHyphens = 'h1,h2,h3,h4,h5,h6,strong,b,button,.button';
const scrollTabStops = new WeakSet();
const prepared = new WeakSet();

function nodesOf(block) {
  const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
  const nodes = [];
  for (let node=walker.nextNode(); node; node=walker.nextNode()) {
    const parent=node.parentElement;
    if (parent.closest(textBlocks)===block && !parent.closest(controls)) nodes.push(node);
  }
  return nodes;
}

function textMap(nodes) {
  let text='';
  const segments=[];
  for (const node of nodes) {
    const from=text.length, offsets=[];
    for(let i=0;i<node.length;i++){
      if(node.data[i]==='\u00ad'||node.data[i]==='\u2060')continue;
      offsets.push(i);
      text+=node.data[i];
    }
    if(offsets.length)segments.push({node,from,to:text.length,offsets});
  }
  const point=i=>{
    const s=segments.find(entry=>entry.from<=i&&i<entry.to);
    return s&&{node:s.node,offset:s.offsets[i-s.from]};
  };
  return {text,segments,point};
}

const graphemes = new Intl.Segmenter(language);

function sentencePairs(text,home,control) {
  const starts=new Set([...sentenceSegmenter.segment(text)].slice(1).map(x=>x.index));
  if(!home)starts.add(0);
  // Quoted endings are not segmented uniformly in all engines.
  for(const m of text.matchAll(/(?:\.[»”"’')\]]*\s+|[!?।॥。！？][»”"’')\]]*\s*)(?=[¿¡«“„"‘'(\[]*[\p{Lu}\p{Script=Thai}\p{Script=Devanagari}])/gu)){
    starts.add(m.index+m[0].length);
  }
  if(!home)for(const m of text.matchAll(/…[»”"'’)\]]*\s+(?=[¿¡«“„"'(\[]*[\p{Lu}\p{Script=Thai}\p{Script=Devanagari}])/gu))starts.add(m.index+m[0].length);
  const abbrev=/(?:^|[^\p{L}])(?:т\.\s*[едкпнч]|г|ул|им|рис|стр|см|др|пр|мин|макс|руб|mr|mrs|ms|dr|prof|jr|sr|no|fig|vs|etc|e\.g|i\.e|p\. ej|p\. ex|srta|ud|dra|örn|bkz|vb|mis|dll|dsb|v\.v)\.$/iu;
  const words=[...segmenter.segment(text)].filter(x=>x.isWordLike),pairs=new Map();
  for(const start of starts){
    const previous=text.slice(0,start).trimEnd().replace(/[»”"’')\]]+$/u,'');
    if(start&&(!/[.!?…。।॥！？]$/u.test(previous)||abbrev.test(previous)||/(?:^|\s)\p{Lu}\.$/u.test(previous)))continue;
    const i=words.findIndex(w=>w.index>=start);
    if(i<0||i+1>=words.length)continue;
    const [first,next]=words.slice(i,i+2),size=(first.segment.normalize('NFC').match(/\p{L}/gu)||[]).length;
    if(!size||size>4||!/^\p{L}[\p{L}\p{M}]*$/u.test(first.segment)||!/\p{L}/u.test(next.segment))continue;
    if(!/^[\s¿¡«“„"‘'(\[]*$/u.test(text.slice(start,first.index)))continue;
    const separator=text.slice(first.index+first.segment.length,next.index);
    if(!/^\s*$/u.test(separator))continue;
    // Spaced text needs protection only through the existing separator.
    // In unspaced scripts include the next grapheme to cover the boundary.
    if(!separator&&!home&&!control)continue;
    const boundary=next.index+(separator?0:graphemes.segment(next.segment).containing(0).segment.length);
    pairs.set(first.index,{from:first.index,boundary,to:next.index+next.segment.length});
  }
  return [...pairs.values()];
}

function edgeThroughInline(block,node,offset,start) {
  while(node.parentNode!==block && node.parentElement?.matches('span,b,strong,em,i,small,a') &&
    (start?offset===0&&!node.previousSibling:offset===(node.nodeType===3?node.length:node.childNodes.length)&&!node.nextSibling)){
    node=node.parentNode;
    offset=start?0:node.childNodes.length;
  }
  return {node,offset};
}

function protect(block,map,from,to) {
  const first=map.point(from),last=map.point(to-1);
  if(!first||!last||first.node.parentElement.closest(technicalLinks)||last.node.parentElement.closest(technicalLinks))return;
  // Keep the explicit internal breakpoints of responsive article phrases and dates.
  if(first.node.parentElement.closest('.fmb-prose-keep')||last.node.parentElement.closest('.fmb-prose-keep'))return;
  if(first.node.parentElement.closest(atomic)?.contains(last.node))return;
  const a=edgeThroughInline(block,first.node,first.offset,true);
  const b=edgeThroughInline(block,last.node,last.offset+1,false);
  const range=document.createRange();
  range.setStart(a.node,a.offset);
  range.setEnd(b.node,b.offset);
  if(a.node.nodeType===1&&a.node!==range.commonAncestorContainer)range.setStartBefore(a.node);
  if(b.node.nodeType===1&&b.node!==range.commonAncestorContainer)range.setEndAfter(b.node);
  // Static currency units are indivisible. A live match may cover only part of one.
  if(!block.closest('.home')&&[...block.querySelectorAll('[data-money-keep]')].some(atom=>range.intersectsNode(atom)))return;
  const common=range.commonAncestorContainer;
  // Preserve link elements and handlers when a match straddles only part of a link.
  if([...block.querySelectorAll('a')].some(link=>!link.contains(common)&&
    (link.contains(range.startContainer)||link.contains(range.endContainer)))){
    for(const wbr of block.querySelectorAll('wbr'))if(range.intersectsNode(wbr))wbr.remove();
    for(const part of [...map.segments].reverse()){
      const start=Math.max(from,part.from),end=Math.min(to,part.to);
      if(start>=end)continue;
      for(let i=end-1;i>=start;i--){
        const offset=part.offsets[i-part.from];
        if(i<to-1&&(i===part.to-1||/[\s\-‐/]/u.test(part.node.data[offset])))part.node.insertData(offset+1,'\u2060');
      }
    }
    return;
  }
  const contents=range.extractContents();
  for(const wbr of contents.querySelectorAll('wbr'))wbr.remove();
  for(const nested of contents.querySelectorAll('.protected-name'))nested.classList.remove('protected-name');
  const walk=document.createTreeWalker(contents,NodeFilter.SHOW_TEXT);
  for(let n=walk.nextNode();n;n=walk.nextNode())if(n.data.includes('\u00ad'))n.data=n.data.replaceAll('\u00ad','');
  const span=document.createElement('span');
  span.className='protected-name';
  span.append(contents);
  if(!block.closest('.home')&&span.textContent.toLowerCase()==='vladimir1.com')span.classList.add('protected-domain');
  range.insertNode(span);
}

function prepare(block) {
  if(prepared.has(block))return;
  prepared.add(block);
  const clean=textMap(nodesOf(block));
  const home=block.closest('.home');
  // Normal project prose follows the language's line-breaking rules.
  // Keep the approved separate homepage and control/figure policies intact.
  const ordinaryProse=!home&&block.matches('p,li,blockquote,dd')&&
    !block.closest('figure,table,nav,form,button,summary,.button,.step-toggle,.support-card');
  const quotes=ordinaryProse?[]:[...clean.text.matchAll(quotedText)].map(m=>[m.index,m.index+m[0].length]);
  const matcher=block.closest('.fmb-articles')?articleAtoms:home?homeAtoms:guideAtoms;
  const hits=[...clean.text.matchAll(matcher)].map(m=>[m.index,m.index+m[0].length]);
  for (const [from,to] of quotes) {
    for (const word of segmenter.segment(clean.text.slice(from,to))) {
      if (word.isWordLike) hits.push([from+word.index, from+word.index+word.segment.length]);
    }
  }
  const sentences=home&&block.matches('p,li,blockquote,figcaption,dd,td,summary,h1,h2,h3,h4,h5,h6,'+articleMenuLabel)
    ?sentencePairs(clean.text,home,block.matches('summary,button,.button,'+articleMenuLabel)):[];
  // The approved home layout already forbids hyphenation within all words.
  if(home)hits.push(...sentences.map(({from,to})=>[from,to]));
  for(const m of clean.text.matchAll(compoundWord)){
    const end=m.index+m[0].length;
    if(home||(!ordinaryProse&&clean.point(m.index)?.node.parentElement.closest(noHyphens))||quotes.some(([a,b])=>a<=m.index&&m.index<b)||
       (home&&hits.some(([a,b])=>a<end&&m.index<b)))hits.push([m.index,end]);
  }
  for(const e of home?block.querySelectorAll(atomic):[]){
    const segments=clean.segments.filter(x=>e.contains(x.node));
    if(!segments.length)continue;
    const from=segments[0].from,to=segments.at(-1).to;
    if(hits.some(([a,b])=>a<to&&from<b))hits.push([from,to]);
  }
  const merged=[];
  for(const [a,b] of hits.sort((x,y)=>x[0]-y[0]||y[1]-x[1])){
    const last=merged.at(-1);
    if(last&&a<last[1]){if(home)last[1]=Math.max(last[1],b);}
    else merged.push([a,b]);
  }
  for(const [a,b] of merged.reverse())protect(block,clean,a,b);

}

const context=document.createElement('canvas').getContext('2d');
const lineReserve=.25;
const spaceReserve=1/16;

function textPieces(block, spaceWidths) {
  return nodesOf(block).flatMap(node=>{
    const fontSpace=node.parentElement.closest('.guide-inline-scroll')?0:normalSpace(node.parentElement, spaceWidths);
    const parts=[];
    for(const match of node.data.matchAll(/ +|[^ ]+/g)){
      const start=match.index,end=start+match[0].length;
      parts.push({node,start,end,space:match[0][0]===' ',normal:fontSpace});
    }
    return parts;
  });
}

function normalSpace(element, spaceWidths) {
  const font=getComputedStyle(element).font;
  if(!spaceWidths.has(font)){
    context.font=font;
    spaceWidths.set(font,context.measureText(' ').width);
  }
  return spaceWidths.get(font);
}

function lineLayout(pieces,start=0) {
  const range=document.createRange(),lines=[];
  for(let index=start;index<pieces.length;index++){
    const piece=pieces[index];
    range.setStart(piece.node,piece.start);
    range.setEnd(piece.node,piece.end);
    const fragments=[...range.getClientRects()].filter(rect=>rect.width>.02&&rect.height);
    for(const rect of fragments){
      const middle=(rect.top+rect.bottom)/2;
      let line=lines.at(-1);
      if(!line||Math.abs(line.middle-middle)>=Math.min(line.height,rect.height)*.5){
        line={middle,height:rect.height,left:Infinity,right:-Infinity,firstWord:-1,word:-1,fragment:0,gaps:[]};
        lines.push(line);
      }
      if(piece.space){
        line.gaps.push({piece,rect});
      }else if(piece.node.data.trim()){
        line.left=Math.min(line.left,rect.left);
        line.right=Math.max(line.right,rect.right);
        if(line.firstWord<0)line.firstWord=index;
        line.word=index;
        line.fragment=rect.width;
        line.split=fragments.length>1;
      }
    }
  }
  return lines.filter(line=>line.word>=0);
}

function planSpacing(block,pieces,retry=false,start=0) {
  const css=getComputedStyle(block);
  const box=block.getBoundingClientRect();
  const edge=box.right-parseFloat(css.borderRightWidth)-parseFloat(css.paddingRight);
  const width=edge-box.left-parseFloat(css.borderLeftWidth)-parseFloat(css.paddingLeft);
  const lines=lineLayout(pieces,start),changes=new Map();
  for(const line of lines.slice(0,-1)){
    const slack=edge-line.right-(retry?3:lineReserve);
    if(slack<=0)continue;
    const gaps=line.gaps.filter(({rect})=>rect.left>line.left&&rect.right<line.right);
    const room=gaps.map(({piece,rect})=>Math.max(0,piece.normal*1.5-rect.width-(retry ? .1875 : spaceReserve)));
    const total=room.reduce((sum,value)=>sum+value,0);
    if(!total)continue;
    const share=Math.min(1,slack/total);
    for(const [index,{piece}] of gaps.entries()){
      const pixels=Math.floor(64*room[index]*share)/64;
      if(pixels>0)changes.set(piece,pixels+'px');
    }
  }
  return {block,pieces,lines,changes,edge,width};
}

function sameEnding(a,b) {
  return a.word===b.word&&a.split===b.split&&(!a.split||Math.abs(a.fragment-b.fragment)<1.5);
}

function lastFragment(piece,line) {
  const value=piece.node.data.slice(piece.start,piece.end);
  const units=[...graphemes.segment(value)];
  const range=document.createRange();
  let from=0,to=units.length;
  while(from<to){
    const i=(from+to)>>1;
    const offset=piece.start+units[i].index;
    range.setStart(piece.node,offset);
    range.setEnd(piece.node,offset+units[i].segment.length);
    const box=range.getBoundingClientRect();
    if(box.top+box.height/2<line.middle-line.height*.5)from=i+1;
    else to=i;
  }
  return value.slice(units[from]?.index??value.length);
}

function ending({lines,pieces}) {
  if(lines.length<2)return {single:false,short:false};
  const last=lines.at(-1);
  if(last.gaps.some(({rect})=>rect.left>last.left&&rect.right<last.right))return {single:false,short:false};
  const first=pieces[last.firstWord];
  const previousWord=lines.at(-2).word;
  const splitPiece=previousWord===last.firstWord;
  const continuation=splitPiece;
  const piecesOnLast=pieces.slice(last.firstWord,last.word+1);
  const text=piecesOnLast.map((piece,i)=>i===0&&splitPiece?lastFragment(piece,last):piece.node.data.slice(piece.start,piece.end)).join('');
  let words=0,letters=0;
  for(const part of segmenter.segment(text)){
    if(!part.isWordLike)continue;
    if(++words>1)return {single:false,short:false};
    letters=(part.segment.normalize('NFC').match(/\p{L}/gu)||[]).length;
  }
  return {single:words===1,short:words===1&&continuation&&letters<4&&language!=='vi'&&
    /^[\p{Script=Latin}\p{Script=Cyrillic}\p{M}\p{P}]+$/u.test(text)&&
    !first.node.parentElement.closest(atomic+','+noHyphens+','+technicalLinks)};
}

function remainingGap(plan,line) {
  const extra=line.gaps.reduce((total,{piece})=>total+(parseFloat(plan.changes.get(piece))||0),0);
  return Math.max(0,plan.edge-line.right-extra);
}

function layoutScore(plan) {
  const gaps=plan.lines.slice(0,-1).map(line=>remainingGap(plan,line));
  let score=0;
  const limit=.15*plan.width;
  for(const gap of gaps)score+=gap+2*Math.max(0,gap-limit);
  return {score,worst:Math.max(0,...gaps),gaps};
}

const tailGaps=new WeakMap();

function resetTail(block) {
  const gap=tailGaps.get(block);
  if(!gap)return;
  gap.inserted[0].replaceWith(gap.original);
  for(const node of gap.inserted.slice(1))node.remove();
  tailGaps.delete(block);
}

function holdPiece({block,pieces},index,start,end) {
  const target=pieces[index],node=target.node;
  const span=document.createElement('span');
  span.style.whiteSpace='nowrap';
  span.textContent=node.data.slice(start,end);
  const inserted=[document.createTextNode(node.data.slice(0,start)),span,document.createTextNode(node.data.slice(end))];
  node.replaceWith(...inserted);
  tailGaps.set(block,{original:node,inserted});
  return pieces.map(piece=>{
    if(piece.node!==node)return piece;
    if(piece===target)return {...piece,node:span.firstChild,start:0,end:end-start};
    if(piece.end<=start)return {...piece,node:inserted[0]};
    return {...piece,node:inserted[2],start:piece.start-end,end:piece.end-end};
  });
}

function betterEnding(plan,next,row,original) {
  if(!next.lines.length||next.lines.length>plan.lines.length||
    next.lines.some(line=>line.right>next.edge+.5))return false;
  if(!plan.lines.slice(0,row).every((line,i)=>next.lines[i]&&sameEnding(line,next.lines[i])))return false;
  const after=ending(next);
  if(after.short&&!original.short)return false;
  const beforeScore=layoutScore(plan),afterScore=layoutScore(next);
  const limit=Math.max(.15*plan.width,beforeScore.worst+.03*plan.width);
  const repairedShort=original.short&&!after.short;
  const lastBefore=plan.lines.at(-1),lastAfter=next.lines.at(-1);
  const repairedTiny=lastBefore.right-lastBefore.left<.12*plan.width&&lastAfter.right-lastAfter.left>=.12*next.width;
  if(afterScore.worst>limit)return false;
  if(repairedShort&&afterScore.gaps.some((gap,i)=>gap>beforeScore.gaps[i]+.02*plan.width))return false;
  const cost=afterScore.score-beforeScore.score-(plan.lines.length-next.lines.length)*.1*plan.width;
  if(cost<-.5)return true;
  return (repairedShort||repairedTiny)&&cost<=.17*plan.width;
}

function trialBoundaries(plan,original,quality) {
  const rows=plan.lines;
  if(rows.length<2)return [];
  const last=rows.length-1;
  const worst=quality.gaps.indexOf(quality.worst)+1;
  // Restrict the search to two plausible local changes.
  const indices=original.single?[last,Math.max(1,last-1)]:[worst];
  const boundaries=[...new Set(indices)].flatMap(i=>{
    const first=rows[i].firstWord;
    if(rows[i-1].word===first&&!original.short)return [];
    const index=first-1;
    const gap=plan.pieces[index];
    if(!gap?.space||gap.node.parentElement.closest(atomic))return [];
    return [{index,start:gap.start,end:gap.end,row:Math.max(0,i-2)}];
  });
  return boundaries;
}

function improveEndings(plans) {
  let pending=[];
  for(const [index,plan] of plans.entries()){
    // Contact links may wrap internally as an emergency fallback. Do not force them
    // onto the previous line using a temporary join elsewhere in the paragraph.
    if(plan.lines.length<2||plan.block.querySelector(technicalLinks+',.typography-address,.address'))continue;
    const original=ending(plan),quality=layoutScore(plan);
    const lastLine=plan.lines.at(-1);
    if(!original.short&&(!original.single||lastLine.right-lastLine.left>=.12*plan.width))continue;
    const boundaries=trialBoundaries(plan,original,quality);
    if(boundaries.length)pending.push({index,plan,original,boundaries});
  }
  for(let attempt=0;attempt<2&&pending.length;attempt++){
    const trials=pending.flatMap(entry=>{
      const boundary=entry.boundaries[attempt];
      if(!boundary)return [];
      const pieces=holdPiece(entry.plan,boundary.index,boundary.start,boundary.end);
      return [{...entry,boundary,pieces}];
    });
    pending=[];
    for(const {index,plan,original,boundaries,boundary,pieces} of trials){
      let row=boundary.row;
      // Validate a short suffix window first. Earlier rows are retained in the full check.
      while(row>0&&plan.lines[row-1].word===plan.lines[row].firstWord)row--;
      if(row){
        const tail=planSpacing(plan.block,pieces,false,plan.lines[row].firstWord);
        if(!betterEnding({...plan,lines:plan.lines.slice(row)},tail,0,original)){
          pending.push({index,plan,original,boundaries});
          continue;
        }
      }
      const next=planSpacing(plan.block,pieces);
      if(betterEnding(plan,next,row,original))plans[index]=next;
      else pending.push({index,plan,original,boundaries});
    }
    for(const {plan:{block}} of pending)resetTail(block);
  }
  return plans;
}

// Trial only the existing breakpoints adjacent to an extremely short final
// line. No dictionary breakpoint is removed from the source.
const tailEdits=new WeakMap();
function restoreLocalTail(block){
  for(const [node,offset,char] of tailEdits.get(block)||[])if(node.isConnected)node.replaceData(offset,1,char);
  tailEdits.delete(block);
}
function localTail(plan,spaceWidths){
  if(plan.lines.length<2||plan.block.querySelector(technicalLinks+',.typography-address,.address'))return plan;
  const last=plan.lines.at(-1),prev=plan.lines.at(-2);
  if(last.right-last.left>=.12*plan.width&&!ending(plan).short)return plan;
  const before=layoutScore(plan),range=document.createRange(),candidates=[];
  const from=Math.max(0,prev.firstWord),to=Math.min(plan.pieces.length-1,last.firstWord);
  for(let i=to;i>=from&&candidates.length<7;i--){
    const piece=plan.pieces[i],node=piece.node;
    if(node.parentElement.closest(atomic+','+technicalLinks))continue;
    for(let j=piece.end-1;j>=piece.start&&candidates.length<7;j--){
      const char=node.data[j];
      if(char!==' '&&char!=='\u00ad')continue;
      range.setStart(node,j);range.setEnd(node,j+1);
      const rect=[...range.getClientRects()].filter(r=>r.height).at(-1);
      const atBoundary=piece.space&&i>prev.word&&i<last.firstWord;
      if(!atBoundary&&(!rect||Math.abs(rect.y+rect.height/2-prev.middle)>prev.height*.5))continue;
      candidates.push([node,j,char,char===' '?'\u00a0':'\u2060']);
    }
  }
  let best=null;
  for(const mark of candidates){
    const [node,offset,char,replacement]=mark;
    node.replaceData(offset,1,replacement);
    const next=planSpacing(plan.block,textPieces(plan.block,spaceWidths)),after=layoutScore(next),end=next.lines.at(-1);
    const gain=end?(end.right-end.left)/next.width:0;
    const cost=(after.score-before.score)/plan.width;
    const earlier=plan.lines.slice(0,-2);
    const sameEarlier=earlier.every((line,i)=>{const n=next.lines[i];return n&&Math.abs(line.right-n.right)<1&&Math.abs(line.left-n.left)<1;});
    if(next.lines.length<=plan.lines.length&&sameEarlier&&next.lines.every(l=>l.right<=next.edge+.5)&&
       !ending(next).short&&gain>=.12&&after.worst<=Math.max(.20*plan.width,before.worst+.10*plan.width)&&cost<=.24){
      const rank=cost-Math.min(gain,.25)*.35;
      if(!best||rank<best.rank)best={mark,rank};
    }
    node.replaceData(offset,1,char);
  }
  if(!best)return plan;
  const [node,offset,char,replacement]=best.mark;
  node.replaceData(offset,1,replacement);
  tailEdits.set(plan.block,[[node,offset,char]]);
  return planSpacing(plan.block,textPieces(plan.block,spaceWidths));
}

function preservesLines(plan) {
  const after=lineLayout(plan.pieces);
  return plan.lines.length===after.length&&after.every((line,i)=>
    sameEnding(line,plan.lines[i])&&
    line.gaps.every(({piece,rect})=>!piece.normal||rect.width<=1.5*piece.normal+.001));
}

function fitAtoms(blocksToFit) {
  const atoms = [];
  for (const {block} of blocksToFit) {
    const style = getComputedStyle(block);
    const width = block.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight);
    if (width <= 0) continue;
    for (const span of block.querySelectorAll(atomic)) {
      if (span.closest('a[href^="mailto:"]') || span.matches('.typography-address,.address') || span.parentElement.closest(textBlocks)!==block) continue;
      atoms.push({span,width});
    }
  }
  for (const {span} of atoms) {
    if (span.classList.contains('guide-inline-scroll')) span.classList.remove('guide-inline-scroll');
  }
  const oversizedAtoms = atoms.map(({span,width}) => Math.max(span.getBoundingClientRect().width,span.scrollWidth) > width + .5);
  atoms.forEach(({span},index) => {
    const oversized = oversizedAtoms[index];
    span.classList.toggle('guide-inline-scroll', oversized);
    if (oversized && !span.hasAttribute('tabindex')) { span.tabIndex=0; scrollTabStops.add(span); }
    else if (!oversized && scrollTabStops.has(span)) { span.removeAttribute('tabindex'); scrollTabStops.delete(span); }
  });
}


// Keep the original Text nodes so each resize starts with native line breaking.
const formatted=new WeakMap();
const applied=new WeakMap(),deferred=new Set();
function hideSpacing(block) {
  if(!block.classList.contains('prose-line-spaced'))return;
  block.classList.remove('prose-line-spaced');
  if(!block.classList.length)block.removeAttribute('class');
}

function restoreSpacing(block) {
  hideSpacing(block);
  for(const {original,inserted} of applied.get(block)??[]){
    inserted[0].replaceWith(original);
    for(const node of inserted.slice(1))node.remove();
  }
  applied.delete(block);
}

function applySpacing({block,pieces,changes}) {
  const records=[];
  applied.set(block,records);
  for(let i=0;i<pieces.length;){
    const original=pieces[i].node;
    let j=i+1;
    while(j<pieces.length&&pieces[j].node===original)j++;
    const group=pieces.slice(i,j);
    i=j;
    if(!group.some(piece=>changes.has(piece)))continue;
    const fragment=document.createDocumentFragment();
    const inserted=[];
    for(let k=0;k<group.length;){
      const first=group[k],extra=changes.get(first);
      let next=k+1;
      if(!extra)while(next<group.length&&!changes.has(group[next]))next++;
      const offset=first.start;
      const text=document.createTextNode(original.data.slice(offset,group[next-1].end));
      let inline=text;
      if(extra){
        inline=document.createElement('span');
        inline.className='prose-space';
        inline.style.setProperty('--prose-gap',extra);
        inline.append(text);
      }
      fragment.append(inline);
      inserted.push(inline);
      for(const piece of group.slice(k,next)){
        piece.node=text;
        piece.start-=offset;
        piece.end-=offset;
      }
      k=next;
    }
    original.replaceWith(fragment);
    records.push({original,inserted});
  }
  block.classList.add('prose-line-spaced');
}

const boundedPrePaintAvailable = document.createElement('script').blocking?.supports?.('render') === true;

// A real dictionary supplies every optional breakpoint. Prefer at most two
// consecutive visible hyphens; keep a third if suppressing it would create
// a large hole. Trials happen only as part of the existing pre-paint pass.
const suppressedHyphens=new WeakMap();
function restoreHyphens(block){
  for(const [node,offset] of suppressedHyphens.get(block)||[]){
    if(node.isConnected&&node.data[offset]==='\u2060')node.replaceData(offset,1,'\u00ad');
  }
  suppressedHyphens.delete(block);
}
function limitHyphenRuns(block,spaceWidths){
  if(!block.textContent.includes('\u00ad'))return;
  const kept=[],range=document.createRange(),limit=3;
  function state(){
    const pieces=textPieces(block,spaceWidths),lines=lineLayout(pieces);
    const marks=new Map();
    for(const piece of pieces){
      if(piece.space||!piece.node.data.slice(piece.start,piece.end).includes('\u00ad'))continue;
      for(let i=piece.start;i<piece.end;i++)if(piece.node.data[i]==='\u00ad'){
        range.setStart(piece.node,i);range.setEnd(piece.node,i+1);
        const rect=[...range.getClientRects()].find(q=>q.width>.1&&q.height);
        if(!rect)continue;
        let j=lines.findIndex(line=>Math.abs(line.middle-(rect.y+rect.height/2))<Math.min(line.height,rect.height)*.5);
        if(j>=0)marks.set(j,{piece,offset:i});
      }
    }
    let run=0,worst=0,total=0,candidate=null;
    for(let i=0;i<lines.length-1;i++){
      if(marks.has(i)){run++;worst=Math.max(worst,run);if(run>2){total++;if(!candidate)candidate={i,...marks.get(i)}}}else run=0;
    }
    return {lines,marks,worst,total,candidate};
  }
  const width=block.getBoundingClientRect().width;
  function quality(st){const plan=planSpacing(block,textPieces(block,spaceWidths));const value=layoutScore(plan);return {worst:value.worst,score:value.score,tail:ending(plan),length:plan.lines.length};}
  for(let pass=0;pass<limit;pass++){
    const before=state();if(!before.candidate)break;
    const original=quality(before),idx=before.candidate.i;
    const candidates=[idx,idx-1,idx-2].map(i=>before.marks.get(i)).filter(Boolean);
    let best=null;
    for(const {piece,offset} of candidates){
      const node=piece.node;
      for(const mode of ['point','word']){
        const changes=[];
        for(let j=piece.start;j<piece.end;j++)if(node.data[j]==='\u00ad'&&(mode==='word'||j===offset)){node.replaceData(j,1,'\u2060');changes.push([node,j]);}
        if(!changes.length)continue;
        const next=state(),q=quality(next),bad=q.worst>Math.max(width*.27,original.worst+width*.12)||q.length>original.length+1||q.tail.short&&!original.tail.short;
        const cost=(q.score-original.score)/width+(q.length-original.length)*.2+(q.tail.single&&!original.tail.single ? .15 : 0)+next.total*.45;
        if(!bad&&next.total<before.total&&(!best||cost<best.cost))best={changes,cost};
        for(const [n,j] of changes)n.replaceData(j,1,'\u00ad');
      }
    }
    if(!best)break;
    for(const [n,j] of best.changes)n.replaceData(j,1,'\u2060');kept.push(...best.changes);
  }
  if(kept.length)suppressedHyphens.set(block,kept);
}

function refreshSpacing(candidates) {
  // V1 typography A: native justification and language hyphenation only.
  // Preserve the established homepage rules and technical atom fitting.
  if (!document.body.classList.contains("home")) {
    const visible=[...candidates].filter(block=>block.getClientRects().length && !(block.matches("summary")?block.parentElement.parentElement:block).closest("details:not([open])"));
    for (const block of visible) if (!block.closest(".legal-copy,.fmb-articles") && !prepared.has(block)) prepare(block);
    fitAtoms(visible.filter(block=>!block.closest(".legal-copy,.fmb-articles")).map(block=>({block})));
    return;
  }

  const pending=[],selection=document.getSelection();
  const selected=selection&&!selection.isCollapsed&&selection.rangeCount?selection.getRangeAt(0):null;
  const visible=[...candidates].filter(block=>{
    const scope=block.matches('summary')?block.parentElement.parentElement:block;
    return !scope?.closest('details:not([open])')&&block.getClientRects().length;
  });
  for(const block of visible){
    if(!block.closest('.legal-copy,.fmb-articles')&&!prepared.has(block)&&!selected?.intersectsNode(block))prepare(block);
  }
  for(const block of visible){
    const css=getComputedStyle(block);
    const text=block.closest('.home')?block.textContent:block.textContent.replace(/[\u00ad\u2060]/g,'');
    context.font=css.font;
    const {width,actualBoundingBoxAscent,actualBoundingBoxDescent}=context.measureText(text);
    const key=JSON.stringify([block.getBoundingClientRect().width,devicePixelRatio,css.font,
      width,actualBoundingBoxAscent,actualBoundingBoxDescent,text]);
    if(formatted.get(block)===key)continue;
    if(selected?.intersectsNode(block)){
      hideSpacing(block);
      deferred.add(block);
      continue;
    }
    deferred.delete(block);
    const eligible=boundedPrePaintAvailable&&block.matches('p,li,blockquote,dd')&&!block.closest('.home,nav,form,button,code,pre,figure,table,.support-card,.guide-footer,.progress,.actions,[role=status]')&&!block.matches(':lang(th)')&&
      !block.querySelector('p,li,blockquote,figcaption,dd,td')&&/^(start|left)$/.test(css.textAlign);
    pending.push({block,key,eligible});
  }
  for(const {block} of pending){
    if(applied.has(block))restoreSpacing(block);
    resetTail(block);
    restoreLocalTail(block);
    restoreHyphens(block);
  }
  fitAtoms(pending.filter(({block})=>!block.closest('.legal-copy,.fmb-articles')));
  const spaceWidths=new Map();
  const layouts=pending.filter(({eligible})=>eligible).map(({block})=>{limitHyphenRuns(block,spaceWidths);return planSpacing(block,textPieces(block, spaceWidths));});
  const plans=improveEndings(layouts.map(plan=>localTail(plan,spaceWidths))).filter(plan=>plan.changes.size);
  for(const plan of plans)applySpacing(plan);
  const rejected=plans.filter(plan=>!preservesLines(plan));
  for(const {block} of rejected)restoreSpacing(block);
  // When engine rounding changes a break, retry with more room at the edge.
  const retried=rejected.map(({block})=>planSpacing(block,textPieces(block, spaceWidths),true)).filter(plan=>plan.changes.size);
  for(const plan of retried)applySpacing(plan);
  const unsafe=retried.filter(plan=>!preservesLines(plan));
  for(const {block} of unsafe)restoreSpacing(block);
  for(const {block,key} of pending)formatted.set(block,key);
}
// Roll back reversible layout trials if a measurement fails mid-pass.
function safelyRefresh(candidates) {
  try {
    refreshSpacing(candidates);
  } catch (error) {
    for(const block of candidates){
      if(applied.has(block))restoreSpacing(block);
      resetTail(block);
      restoreLocalTail(block);
      restoreHyphens(block);
      formatted.delete(block);
    }
    console.error(error);
  }
}
const initialized=Symbol.for('vladimir1.prose-spacing');
if(!document[initialized]){
  document[initialized]=true;
  const registered=new Set(blocks),widths=new WeakMap();
  safelyRefresh(blocks);

  document.addEventListener('selectionchange',()=>{
    if(deferred.size&&document.getSelection()?.isCollapsed)safelyRefresh(deferred);
  });
  const observer=new ResizeObserver(entries=>{
    const changed=[];
    for(const {target,borderBoxSize,contentRect} of entries){
      const width=borderBoxSize?.[0]?.inlineSize??contentRect.width;
      if(width&&width!==widths.get(target))changed.push(target);
      widths.set(target,width);
    }
    if(changed.length)safelyRefresh(changed);
  });
  const projectLayout=document.body.matches('.fmb,.trading,.fmb-guide,.tc-guide');
  for(const block of blocks){
    if(projectLayout){
      const width=block.getBoundingClientRect().width;
      if(width)widths.set(block,width);
    }
    observer.observe(block,{box:'border-box'});
  }

  // Disclosures become measurable in the mutation microtask before the next paint.
  const visibility=new MutationObserver(records=>{
    const shown=new Set();
    for(const {target} of records){
      if(!target.matches||target.hidden||target.matches('details:not([open]),dialog:not([open])'))continue;
      if(target.closest('.legal-copy,[data-legal-doc]')||target.matches('dialog, #faq details')){
        const late=[...target.querySelectorAll('p,li,blockquote,dd')].filter(e=>e.closest('.legal-copy,[data-legal-doc]'));
        for(const e of late){ if(!registered.has(e)){registered.add(e);observer.observe(e,{box:'border-box'});} shown.add(e);}
      }
      if(registered.has(target))shown.add(target);
      for(const block of target.querySelectorAll(textBlocks)){
        if(registered.has(block))shown.add(block);
      }
    }
    if(shown.size)safelyRefresh(shown);
  });
  for(const el of document.querySelectorAll('dialog,dialog [data-panel],dialog .legal-copy,#faq details,.step-content,#completion')){
    visibility.observe(el,{attributes:true,attributeFilter:['open','hidden'],childList:el.matches('.legal-copy,[data-legal-doc]')});
  }

  const familyName=name=>name.trim().replace(/^['"]|['"]$/g,'').toLowerCase();
  if(!projectLayout)document.fonts.addEventListener('loadingdone',event=>{
    const families=new Set(event.fontfaces.map(face=>familyName(face.family)));
    if(!families.size)return;
    const affected=blocks.filter(block=>block.getClientRects().length&&
      getComputedStyle(block).fontFamily.split(',').some(name=>families.has(familyName(name))));
    if(affected.length)safelyRefresh(affected);
  });
  let pixelRatio=devicePixelRatio;
  window.addEventListener('resize',()=>{
    if(pixelRatio===devicePixelRatio)return;
    pixelRatio=devicePixelRatio;
    safelyRefresh(blocks);
  });
}
