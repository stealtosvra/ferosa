/* The items inside an order, to open under it: used by the Sales Report, a customer's orders and the deliveries.
   (The Pre-Orders window already lists every item.) */
(()=>{
 let index=new Map(),size=-1;
 function find(l){
  if(size!==items.length){index=new Map();size=items.length;for(const i of items){if(i.pid)index.set('p'+i.pid,i);if(i.sku&&!index.has('s'+i.sku))index.set('s'+i.sku,i)}}
  return index.get('p'+l.pid)||index.get('s'+l.sku);
 }
 const pic=i=>i?.img?`<img src="${esc(typeof thumbOf==='function'?thumbOf(i.img):i.img)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.style.visibility='hidden'">`:'<i class="oiNo"></i>';
 window.ferosaItemCount=o=>(o.items||[]).reduce((n,l)=>n+(+l.qty||0),0);
 window.ferosaItemNames=o=>(o.items||[]).map(l=>`${+l.qty||1} × ${l.name||l.pid||'Item'}`).join(', ');
 window.ferosaItems=o=>`<ul class="oiList">${(o.items||[]).map(l=>`<li>${pic(find(l))}<span><b>${esc(l.name||l.pid||'Item')}</b><small>${esc([l.pid,l.sku].filter(Boolean).join(' · '))}</small></span><span class="oiQty">${+l.qty||1} × ${money(l.price)}</span><b class="oiSum">${money((+l.price||0)*(+l.qty||1))}</b></li>`).join('')}</ul>`;
 const box=o=>{const n=ferosaItemCount(o),d=document.createElement('details');d.className='oiBox';d.innerHTML=`<summary>${n} item${n===1?'':'s'}</summary>${ferosaItems(o)}`;return d};
 const order=no=>orders.find(o=>o.no===no);
 function customers(){document.querySelectorAll('#cusDetail [data-cusorder]').forEach(r=>{const o=order(r.dataset.cusorder);if(o&&!r.nextElementSibling?.matches('.oiBox'))r.after(box(o))})}
 function deliveries(){document.querySelectorAll('#dlvBody .dla-info:not(:has(.oiBox))').forEach(r=>{const o=order((r.querySelector('small')||{}).textContent);if(o)r.append(box(o))})}
 const css=document.createElement('style');
 css.textContent=`.oiList{list-style:none;margin:0;padding:0;display:grid;gap:0}
 .oiList li{display:grid;grid-template-columns:40px minmax(0,1fr) auto minmax(72px,auto);align-items:center;gap:4px 12px;padding:7px 0;border-top:1px solid var(--line);font-size:13.5px;line-height:1.35}
 .oiList li:first-child{border-top:0}.oiList :is(img,.oiNo){width:40px;height:40px;object-fit:cover;border-radius:8px;background:var(--accent-soft);display:block}
 .oiList span>b{display:block;font-weight:600;overflow-wrap:normal}.oiList small{color:var(--muted);font-size:12px}.oiList :is(.oiQty,.oiSum){text-align:right;white-space:nowrap}.oiQty{color:var(--muted)}
 .oiBox{margin:-2px 0 8px;padding:0 12px}.oiBox summary{cursor:pointer;color:var(--accent);font-weight:600;font-size:13px;padding:6px 0;white-space:nowrap}
 html body .overlay .modal .content .oiBox:not(#x){border:0;background:none;padding:0 12px;margin:-2px 0 8px}
 @media(max-width:520px){.oiList li{grid-template-columns:36px minmax(0,1fr) auto}.oiList :is(img,.oiNo){width:36px;height:36px;grid-row:1/3}.oiList li>.oiQty{grid-column:2;text-align:left}.oiList li>.oiSum{grid-column:3;grid-row:1/3}}`;
 document.head.append(css);
 function start(){
  for(const [id,f] of [['cusDetail',customers],['dlvBody',deliveries]]){const e=document.getElementById(id);if(e)new MutationObserver(f).observe(e,{childList:true})}
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
