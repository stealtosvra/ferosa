/* Pop-ups, on the shop and in the admin: every one fades out, a pop-up opened from another one lies on top of it, and closing it goes
   back to the one before. Escape closes only the top one. Works for every window by itself, also ones that plugins add later.
   In the admin, closing any window goes to the Admin Menu (owner's rule, 24 Dec 2026). "←" in the title goes back to the window before it. */
(()=>{
 const SEL='.overlay,dialog,#mkModal',now=()=>performance.now();
 const isOpen=e=>e.isConnected&&(e.tagName==='DIALOG'?e.open:e.classList.contains('overlay')?e.classList.contains('open'):!e.hidden);
 let trail=[],last=null,hand=null,wait=0,mark='',known=new WeakMap(),own=new WeakMap();   // own: the layer a window asked for itself (the verification lies over the cart); trail: the pop-ups on the way here, first to last
 const css=document.createElement('style');
 css.textContent=`dialog{opacity:0;transform:scale(.96) translateY(8px);transition:opacity .24s ease,transform .24s ease,overlay .24s allow-discrete,display .24s allow-discrete}dialog[open]{opacity:1;transform:none}
dialog::backdrop{opacity:0;transition:opacity .24s ease,overlay .24s allow-discrete,display .24s allow-discrete}dialog[open]::backdrop{opacity:1}
@starting-style{dialog[open]{opacity:0;transform:scale(.96) translateY(8px)}dialog[open]::backdrop{opacity:0}}
@media (prefers-reduced-motion:reduce){.overlay{transition:opacity .2s ease,visibility 0s linear .2s!important}.overlay.open{transition:opacity .2s ease,visibility 0s!important}dialog,dialog[open]{transform:none}}`;
 document.head.append(css);
 // what the page behind the pop-ups shows: if a button changed it (go to a category, a search), nobody wants the old pop-up back on top
 const page=()=>{try{return [location.pathname,!!(window.ferosaStudio&&ferosaStudio.on),state.cat,state.q,state.event,typeof shopMode!=='undefined'?shopMode:'',[...state.tags].join()].join('|')}catch{return location.pathname}};
 function show(e){   // open a pop-up again; ones that show a product are drawn afresh, it may have been edited meanwhile
   if(e.id==='viewOv'&&typeof viewing!=='undefined'&&viewing&&typeof openView==='function'){
     const it=items.find(i=>i.id===viewing.id);if(!it)return back();
     openView(it.id);
   }
   if(isOpen(e))return;   // openView did it
   if(e.tagName==='DIALOG')e.showModal();else if(e.classList.contains('overlay'))e.classList.add('open');else e.hidden=false;
 }
 function back(){trail.pop();const e=trail[trail.length-1];if(e&&e.isConnected&&!isOpen(e))show(e)}
 function lift(e){   // the newest on top, whatever its place in the page
   const under=trail.filter(x=>x!==e&&isOpen(x)&&x.tagName!=='DIALOG');e.style.zIndex=own.get(e)||'';
   if(!under.length||e.tagName==='DIALOG')return;
   const z=x=>+getComputedStyle(x).zIndex||0,top=Math.max(...under.map(z));
   if(z(e)<=top)e.style.zIndex=top+1;
 }
 function opened(e){
   clearTimeout(wait);if(hand&&hand.el===e)hand=null;   // an older press on its close button no longer counts
   const at=trail.indexOf(e),linked=trail.some(x=>x!==e&&isOpen(x))||(last&&!last.hand&&now()-last.at<1500);
   if(at>=0)trail.length=at+1;else{if(!linked)trail=[];trail.push(e)}
   if(e.tagName!=='DIALOG')for(const d of trail)if(d!==e&&d.tagName==='DIALOG'&&d.open){known.set(d,false);d.close()}   // a dialog always lies on top, so it steps aside
   lift(e);hold(e);backButton(e);
 }
 // for the keyboard and screen readers: a pop-up says what it is, takes the focus, and Tab stays inside it
 const FOCUS='a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"]),summary,iframe';
 let from=null;   // where the focus was before the first pop-up
 function free(){if(from&&from.isConnected&&!top()&&(document.activeElement===document.body||document.activeElement?.closest(SEL)))from.focus({preventScroll:true});from=null}
 function hold(e){
   if(e.tagName==='DIALOG')return;const at=document.activeElement;if(at&&at!==document.body&&!at.closest(SEL))from=at;const box=e.querySelector('.modal')||e;
   if(!box.hasAttribute('role')){box.setAttribute('role','dialog');box.setAttribute('aria-modal','true')}
   if(!box.hasAttribute('aria-label')&&!box.hasAttribute('aria-labelledby')){const h=box.querySelector('h1,h2,h3');if(h){if(!h.id)h.id=(e.id||'win')+'Title';box.setAttribute('aria-labelledby',h.id)}else box.setAttribute('aria-label','Window')}
   if(!box.hasAttribute('tabindex'))box.tabIndex=-1;
   setTimeout(()=>{if(isOpen(e)&&top()===e&&!e.contains(document.activeElement))box.focus({preventScroll:true})},60);
 }
 addEventListener('keydown',e=>{
   if((e.key==='Enter'||e.key===' ')&&e.target.matches?.('.row[data-cat]>.name')){   // a department in the side list
     const id=e.target.parentNode.dataset.cat;e.preventDefault();e.target.click();
     setTimeout(()=>{if(document.activeElement===document.body)document.querySelector('.row[data-cat="'+CSS.escape(id)+'"]>.name')?.focus({preventScroll:true})},60);return;
   }
   if(e.key!=='Tab'||document.getElementById('shellCore'))return;const w=top();if(!w||w.tagName==='DIALOG')return;
   const over=document.activeElement?.closest?.('dialog[open],#shellCore,[aria-modal=true]');if(over&&!w.contains(over)&&!over.contains(w))return;   // something else lies on top
   const all=[...w.querySelectorAll(FOCUS)].filter(x=>x.getClientRects().length&&getComputedStyle(x).visibility!=='hidden');if(!all.length)return;
   const at=document.activeElement,first=all[0],end=all[all.length-1];
   if(!w.contains(at)||(e.shiftKey?at===first||at===w||at.getAttribute('role')==='dialog':at===end)){e.preventDefault();(e.shiftKey?end:first).focus()}
 },true);
 // --- the admin: every window closes to the Admin Menu
 const menu=()=>document.getElementById('menuOv'),dirty=new WeakSet();
 for(const k of ['input','change'])addEventListener(k,ev=>{const w=ev.isTrusted&&ev.target.closest?.(SEL);if(w&&!ev.target.matches('[type=search],[type=file]'))dirty.add(w)},true);
 function home(e,mine,moved){
  const under=top();
  if(under){if(!mine||dirty.has(under)||under===menu()){back();return}   // closed by its own button, or something typed below it is not saved yet: stay there
   for(const w of trail)if(w!==menu()&&isOpen(w)){known.set(w,false);w.tagName==='DIALOG'?w.close():w.classList.contains('overlay')?w.classList.remove('open'):w.hidden=true}}
  trail=[];if(!moved&&!document.getElementById('shellCore')&&!document.documentElement.classList.contains('arr-on'))menu().classList.add('open');
 }
 function backButton(e){
  const h=e.querySelector('.modal>header,header'),was=trail[trail.indexOf(e)-1];let b=h?.querySelector('.popBack');
  if(!menu()||e===menu()||!h||!was||was===menu()){b?.remove();return}
  const t=(was.querySelector('h1,h2,h3')?.textContent||'Back').replace(/^[^\p{L}\p{N}]+/u,'').trim().slice(0,28);
  if(!b){b=document.createElement('button');b.type='button';b.className='btn small popBack';b.onclick=()=>{const i=trail.indexOf(e),to=trail[i-1];hand=null;known.set(e,false);e.tagName==='DIALOG'?e.close():e.classList.contains('overlay')?e.classList.remove('open'):e.hidden=true;trail.length=Math.max(0,i);if(to)show(to)};h.prepend(b)}
  b.textContent='← '+t;
 }
 function closed(e){
   setTimeout(()=>{if(!top())free()},420);
   const mine=!!hand&&hand.el===e&&now()-hand.at<1200;last={at:now(),hand:mine};
   dirty.delete(e);
  if(trail[trail.length-1]!==e)return;   // one further down: it stays on the way back
   clearTimeout(wait);const was=mark||page();
   wait=setTimeout(()=>{if(trail[trail.length-1]!==e||isOpen(e))return;const moved=!mine&&page()!==was;if(menu()&&e!==menu())return home(e,mine,moved);if(moved||menu())trail=[];else back()},mine?0:380);   // closed by a button of its own: first see whether that opens another one
 }
 function check(e){const o=isOpen(e);if(o===!!known.get(e))return;known.set(e,o);o?opened(e):closed(e)}
 const eye=new MutationObserver(l=>new Set(l.map(m=>m.target)).forEach(check));
 function attach(e){if(known.has(e))return;known.set(e,false);own.set(e,e.style.zIndex);eye.observe(e,{attributes:true,attributeFilter:['class','open','hidden']});check(e)}
 const top=()=>{for(let i=trail.length-1;i>=0;i--)if(isOpen(trail[i]))return trail[i]};
 addEventListener('pointerdown',e=>{
   const t=e.target instanceof Element?e.target:null,w=t&&t.closest(SEL);mark=page();
   hand=w&&(t===w||t.closest('[data-close],[data-exit],.x'))?{el:w,at:now()}:null;
 },true);
 addEventListener('click',e=>{const t=e.target instanceof Element?e.target:null,w=t&&t.closest(SEL);if(!mark)mark=page();if(w&&t.closest('[data-close],[data-exit],.x'))hand={el:w,at:now()}},true);
 addEventListener('keydown',e=>{
   if(e.key==='Enter'||e.key===' ')mark=page();
   if(e.key!=='Escape')return;
   const core=document.getElementById('shellCore')?.shadowRoot;   // Core lies on top of everything
   if(core){const x=[...core.querySelectorAll('.confirm:not([hidden]) button,.x')].find(b=>b.matches('.x')||/cancel/i.test(b.textContent));if(!core.activeElement?.closest('form')){e.preventDefault();e.stopImmediatePropagation();if(x)x.click()}return}
   const w=top();if(!w)return;
   hand={el:w,at:now()};
   if(w.tagName==='DIALOG'||trail.filter(isOpen).length<2||e.target.closest?.('.t-edit,.ce-edit'))return;   // only one open: it closes as always
   e.preventDefault();e.stopImmediatePropagation();
   const x=w.querySelector('[data-close]:not([hidden])');if(x)x.click();else w.classList.remove('open');
 },true);
 function start(){
   document.querySelectorAll(SEL).forEach(attach);
  if(menu()){   // Core is not a window like the others: it is taken out of the page when it closes
   const c=document.createElement('style');c.textContent='.popBack{margin-right:10px;flex:none}.popBack+h2{margin-right:auto}@media(max-width:520px){.popBack{max-width:38vw;overflow:hidden;text-overflow:ellipsis}}';document.head.append(c);
   new MutationObserver(l=>{if(l.some(m=>[...m.removedNodes].some(n=>n.id==='shellCore'))&&!top())setTimeout(()=>{if(!top()&&!document.getElementById('shellCore'))menu().classList.add('open')},60)}).observe(document.body,{childList:true});
  }
   new MutationObserver(l=>l.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType===1){if(n.matches(SEL))attach(n);else if(n.firstElementChild)n.querySelectorAll(SEL).forEach(attach)}}))).observe(document.body,{childList:true});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
