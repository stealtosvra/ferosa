(() => {
const desktop=matchMedia('(min-width:901px)');
let frame, widest=0;
function fit(){
 if(!desktop.matches)return;
 const side=document.getElementById('aside');
 if(!side||!side.offsetWidth)return;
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
 if(widest)document.documentElement.style.setProperty('--shop-category-width',Math.max(240,widest)+'px');
}
function schedule(){cancelAnimationFrame(frame);frame=requestAnimationFrame(fit)}
const watch=new MutationObserver(records=>{
 if(records.some(r=>r.target.parentElement?.closest('#tree,#myTree')||r.target.matches?.('#tree,#myTree')||[...r.addedNodes].some(n=>n.matches?.('#tree,#myTree,#aside')||n.querySelector?.('#tree,#myTree'))))schedule()
});
watch.observe(document.body,{subtree:true,childList:true,characterData:true});
window.addEventListener('resize',schedule);window.addEventListener('pageshow',schedule);
document.fonts.ready.then(schedule);document.fonts.addEventListener('loadingdone',schedule);schedule()
})()
