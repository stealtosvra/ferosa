(() => {
const desktop=matchMedia('(min-width:901px)');
let frame, widest=0, seen='';
const KEY='ferosa-side-w',root=document.documentElement,mark=t=>{let h=t.length;for(let i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))|0;return h};
let known='';
try{const [w,m]=(localStorage.getItem(KEY)||'').split('|');if(+w>=240&&+w<=600){widest=+w;known=m||'';root.style.setProperty('--shop-category-width',w+'px')}}catch{}
function fit(){
 if(!desktop.matches)return;
 const side=document.getElementById('aside');
 if(!side||!side.offsetWidth)return;
 const now=[...side.querySelectorAll('#tree .name,#myTree .name')].map(n=>n.textContent).join('|');
 if(!now||now===seen)return;
 seen=now;const same=String(mark(now));if(widest&&same===known)return;   // same categories as last time: the remembered width is right
 known=same;const before=widest||328;widest=0;
 for(const tree of side.querySelectorAll('#tree,#myTree')){
  if(!tree.offsetWidth||!tree.querySelector('.row[data-cat]:not([data-cat=""])'))continue;
  const sample=tree.cloneNode(true);
  sample.removeAttribute('id');sample.inert=true;
  sample.style.cssText='position:fixed!important;left:-10000px!important;top:0!important;visibility:hidden!important;pointer-events:none!important;width:700px!important;max-width:none!important;overflow:visible!important';
  for(const el of sample.querySelectorAll('ul,li')){el.classList.add('open');el.style.cssText='display:block!important;max-height:none!important;height:auto!important;overflow:visible!important'}
  const rows=sample.querySelectorAll('.row[data-cat]:not([data-cat=""])');
  for(const row of rows){
   row.style.cssText='display:flex!important;width:max-content!important;max-width:none!important;min-width:0!important;transition:none!important';
   const name=row.querySelector('.name');
   if(name)name.style.cssText='flex:none!important;width:max-content!important;max-width:none!important;white-space:nowrap!important;font-weight:700!important;overflow:visible!important';
  }
  tree.after(sample);
  const left=sample.getBoundingClientRect().left, gutter=side.offsetWidth-tree.offsetWidth;
  for(const row of rows)widest=Math.max(widest,Math.ceil(row.getBoundingClientRect().right-left+gutter+10));
  sample.remove();
 }
 if(!widest)return;
 widest=Math.max(240,widest);
 if(Math.abs(widest-before)<=12)widest=before;   // too small a difference to move the page for
 else root.style.setProperty('--shop-category-width',widest+'px');
 try{localStorage.setItem(KEY,widest+'|'+known)}catch{}
}
function schedule(){clearTimeout(frame);frame=setTimeout(()=>later(()=>requestAnimationFrame(()=>setTimeout(fit))),250)}
const later=f=>window.ferosaLater?ferosaLater(f):(window.requestIdleCallback||setTimeout)(f,{timeout:1500});   // the usual width is already right, so measuring can wait
const watch=new MutationObserver(schedule);
function attach(left){   // only the two category lists matter, not the whole page
 const lists=['tree','myTree'].map(id=>document.getElementById(id)).filter(Boolean);
 if(!lists.length)return left&&setTimeout(attach,500,left-1);
 lists.forEach(t=>watch.observe(t,{subtree:true,childList:true,characterData:true}));
}
attach(20);
window.addEventListener('resize',schedule);window.addEventListener('pageshow',schedule);
schedule()
})()
