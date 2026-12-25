/* The Admin Menu: every tile in the section it belongs to. Plugins put their tiles under Customers, whatever they are for; this moves them.
   A section is found by a tile that is always in it, so its title can be reworded. A tile nobody listed here goes to "More Tools". */
(()=>{
 const PLAN=[['stats',['stats','salesOpen','calendar','ferosaNews']],
  ['customers',['customers','preorders','requests','messages','community','roles','credit','geo','gsi']],
  ['sales',['payments','deliveries','shipment','sales','market','ads','inbox']],
  ['mystock',['counter','mystock','myorders','myhist','ordgrab','tagScan','labels','storemap','finder']],
  ['publish',['publish','sync','fhedit','seo','diagnosis','helper','arrange','palette','plugins','code']],
  ['settings',['settings','privacy','security','bots','backups','mail','documents']]];
 const key=t=>t.dataset.go||t.id,root=()=>document.querySelector('#menuOv .content'),find=(r,k)=>[...r.querySelectorAll('.mtile')].find(t=>key(t)===k);
 function more(r){let g=document.getElementById('menuMore');if(!g){const h=document.createElement('h3');h.className='msec';h.textContent='More Tools';g=document.createElement('div');g.className='mgrid';g.id='menuMore';const last=[...r.querySelectorAll('.mgrid')].pop();last.after(h,g)}return g}
 function sort(){
  const r=root();if(!r)return;
  // "Pre-orders" and "Orders" opened the same window: one tile stays, with the number of new ones on it
  const pre=find(r,'preorders'),twin=find(r,'orders');
  if(pre&&twin&&!twin.hidden){const n=twin.querySelector('#menuOrdersBadge');if(n)pre.append(n);twin.hidden=true;twin.style.display='none'}
  const mixed=find(r,'customers')?.closest('.mgrid');if(!mixed)return;
  const home=new Map();
  for(const [anchor,list] of PLAN){const g=find(r,anchor)?.closest('.mgrid');if(!g)continue;let after=null;
   for(const k of list){const t=find(r,k);if(!t)continue;home.set(t,g);
    if(t.closest('.mgrid')!==g||(after&&!(after.compareDocumentPosition(t)&4)))after?after.after(t):g.prepend(t);after=t}}
  for(const t of [...mixed.querySelectorAll('.mtile')])if(!home.has(t)&&t.closest('.mgrid')===mixed)more(r).append(t);
 }
 let wait=0;const later=()=>{if(!wait)wait=setTimeout(()=>{wait=0;sort()},0)};
 function start(){const r=root();if(!r)return;sort();new MutationObserver(l=>{if(l.some(m=>[...m.addedNodes].some(n=>n.nodeType===1&&(n.matches('.mtile,.mgrid')||n.querySelector?.('.mtile')))))later()}).observe(r,{childList:true,subtree:true})}
 document.readyState==='loading'?document.addEventListener('DOMContentLoaded',start,{once:true}):start();
})();
