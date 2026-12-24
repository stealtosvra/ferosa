/* Pop-ups, on the shop and in the admin: every one fades out, a pop-up opened from another one lies on top of it, and closing it goes
   back to the one before. Escape closes only the top one. Works for every window by itself, also ones that plugins add later. */
(()=>{
 const SEL='.overlay,dialog,#mkModal',now=()=>performance.now();
 const isOpen=e=>e.isConnected&&(e.tagName==='DIALOG'?e.open:e.classList.contains('overlay')?e.classList.contains('open'):!e.hidden);
 let trail=[],last=null,hand=null,wait=0,mark='',known=new WeakMap();   // trail: the pop-ups on the way here, first to last
 const css=document.createElement('style');
 css.textContent=`dialog{opacity:0;transform:scale(.96) translateY(8px);transition:opacity .24s ease,transform .24s ease,overlay .24s allow-discrete,display .24s allow-discrete}dialog[open]{opacity:1;transform:none}
dialog::backdrop{opacity:0;transition:opacity .24s ease,overlay .24s allow-discrete,display .24s allow-discrete}dialog[open]::backdrop{opacity:1}
@starting-style{dialog[open]{opacity:0;transform:scale(.96) translateY(8px)}dialog[open]::backdrop{opacity:0}}
@media (prefers-reduced-motion:reduce){.overlay{transition:opacity .2s ease,visibility 0s linear .2s!important}.overlay.open{transition:opacity .2s ease,visibility 0s!important}dialog,dialog[open]{transform:none}}`;
 document.head.append(css);
 // what the page behind the pop-ups shows: if a button changed it (go to a category, a search), nobody wants the old pop-up back on top
 const page=()=>{try{return [location.pathname,state.cat,state.q,state.event,typeof shopMode!=='undefined'?shopMode:'',[...state.tags].join()].join('|')}catch{return location.pathname}};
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
   const under=trail.filter(x=>x!==e&&isOpen(x)&&x.tagName!=='DIALOG');e.style.zIndex='';
   if(!under.length||e.tagName==='DIALOG')return;
   const z=x=>+getComputedStyle(x).zIndex||0,top=Math.max(...under.map(z));
   if(z(e)<=top)e.style.zIndex=top+1;
 }
 function opened(e){
   clearTimeout(wait);if(hand&&hand.el===e)hand=null;   // an older press on its close button no longer counts
   const at=trail.indexOf(e),linked=trail.some(x=>x!==e&&isOpen(x))||(last&&!last.hand&&now()-last.at<1500);
   if(at>=0)trail.length=at+1;else{if(!linked)trail=[];trail.push(e)}
   if(e.tagName!=='DIALOG')for(const d of trail)if(d!==e&&d.tagName==='DIALOG'&&d.open){known.set(d,false);d.close()}   // a dialog always lies on top, so it steps aside
   lift(e);
 }
 function closed(e){
   const mine=!!hand&&hand.el===e&&now()-hand.at<1200;last={at:now(),hand:mine};
   if(trail[trail.length-1]!==e)return;   // one further down: it stays on the way back
   clearTimeout(wait);const was=mark||page();
   wait=setTimeout(()=>{if(trail[trail.length-1]!==e||isOpen(e))return;if(!mine&&page()!==was)trail=[];else back()},mine?0:380);   // closed by a button of its own: first see whether that opens another one
 }
 function check(e){const o=isOpen(e);if(o===!!known.get(e))return;known.set(e,o);o?opened(e):closed(e)}
 const eye=new MutationObserver(l=>new Set(l.map(m=>m.target)).forEach(check));
 function attach(e){if(known.has(e))return;known.set(e,false);eye.observe(e,{attributes:true,attributeFilter:['class','open','hidden']});check(e)}
 const top=()=>{for(let i=trail.length-1;i>=0;i--)if(isOpen(trail[i]))return trail[i]};
 addEventListener('pointerdown',e=>{
   const t=e.target instanceof Element?e.target:null,w=t&&t.closest(SEL);mark=page();
   hand=w&&(t===w||t.closest('[data-close],[data-exit],.x'))?{el:w,at:now()}:null;
 },true);
 addEventListener('click',e=>{const t=e.target instanceof Element?e.target:null,w=t&&t.closest(SEL);if(!mark)mark=page();if(w&&t.closest('[data-close],[data-exit],.x'))hand={el:w,at:now()}},true);
 addEventListener('keydown',e=>{
   if(e.key==='Enter'||e.key===' ')mark=page();
   if(e.key!=='Escape')return;
   const w=top();if(!w)return;
   hand={el:w,at:now()};
   if(w.tagName==='DIALOG'||trail.filter(isOpen).length<2||e.target.closest?.('.t-edit,.ce-edit'))return;   // only one open: it closes as always
   e.preventDefault();e.stopImmediatePropagation();
   const x=w.querySelector('[data-close]:not([hidden])');if(x)x.click();else w.classList.remove('open');
 },true);
 function start(){
   document.querySelectorAll(SEL).forEach(attach);
   new MutationObserver(l=>l.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType===1){if(n.matches(SEL))attach(n);else if(n.firstElementChild)n.querySelectorAll(SEL).forEach(attach)}}))).observe(document.body,{childList:true});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
