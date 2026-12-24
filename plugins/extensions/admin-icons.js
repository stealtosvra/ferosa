/* The admin's headings and numbers carry an icon like the rest, and in-store products say "Ferosah" where they used to say "(not set)". */
(()=>{
 const STATS={'products':'💎','stock in store':'🏬','new':'✨','closeouts':'🏷️','suppliers':'🏭'};
 const mark=ic=>{const s=document.createElement('span');s.className='secIc';s.setAttribute('aria-hidden','true');s.textContent=ic;return s};
 const words=e=>e.textContent.replace(/^[^\p{L}\p{N}(]+/u,'').trim();
 const first=e=>[...e.childNodes].find(n=>n.nodeType===3&&n.nodeValue.trim());
 // ☰ and 👁 are thin signs, not pictures: the same kind of icon as their neighbours instead
 function sign(e,was,now){const n=e&&first(e);if(n&&n.nodeValue.trimStart().startsWith(was)&&!n.nodeValue.includes(now))n.nodeValue=n.nodeValue.replace(was,now)}
 function icons(){
  sign(document.getElementById('menuBtn'),'☰','🛠️');sign(document.querySelector('#menuOv header h2'),'☰','🛠️');
  document.querySelectorAll('#ferosaControlList>*').forEach(e=>{const n=first(e);if(n&&/^\s*👁(?!️)/u.test(n.nodeValue))n.nodeValue=n.nodeValue.replace('👁','👁️')});
  for(const k of document.querySelectorAll('.stat>.k')){const ic=STATS[words(k).toLowerCase()];if(ic&&!k.querySelector('.secIc'))k.prepend(mark(ic))}
  const reset=[...document.querySelectorAll('#menuOv .content>.btn')].find(b=>/^reset device stock/i.test(b.textContent));if(reset&&!reset.querySelector('.secIc'))reset.prepend(mark('🔄'));
 }
 // in-store products have no supplier of their own: they are Ferosah's
 const NONE='(not set)',ours=i=>i&&!i.supplier&&typeof isInStore==='function'&&isInStore(i);
 if(typeof srcHtml==='function'){const was=srcHtml;window.srcHtml=i=>ours(i)&&!i.srcUrl?'Ferosah':was(i)}
 function names(){
  if(typeof items==='undefined')return;
  const left=[...document.querySelectorAll(`[data-source="${NONE}"],[data-rm=sources][data-v="${NONE}"]`)].filter(e=>e.textContent.includes(NONE));
  if(!left.length||items.some(i=>!i.supplier&&!ours(i)))return;   // when some other product really has no supplier, the words stay as they are
  for(const e of left){
   const w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode())if(n.nodeValue.includes(NONE))n.nodeValue=n.nodeValue.replace(NONE,'Ferosah');
   if(e.title)e.title=e.title.replace(NONE,'Ferosah');e.querySelector('.srctag')?.classList.add('st-ferosah');
  }
 }
 let wait=0;const later=()=>{if(!wait)wait=requestAnimationFrame(()=>{wait=0;names()})};
 function start(){
  icons();names();const main=document.querySelector('main'),side=document.getElementById('aside');
  for(const box of [main,side])if(box)new MutationObserver(later).observe(box,{childList:true,subtree:true});
  const menu=document.querySelector('#menuOv .content');if(menu)new MutationObserver(icons).observe(menu,{childList:true});   // buttons that other parts add later
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
