/* A design from the designer app: ferosah.com/#add=FB-22F5YB*2,FL-12*1&in=3&design=Name (made by cartLink in app/shop.mjs).
   Shows the products with the shop's own prices. Nothing goes into the cart before the customer presses the button. Loaded by arrivals.js, only for such a link. */
(()=>{
 if(window.ferosaDesign)return window.ferosaDesign();
 const wait=t=>new Promise(r=>setTimeout(r,t)),same=v=>String(v||'').toUpperCase().replace(/^FL-0+(?=\d)/,'FL-'),find=no=>items.find(i=>same(i.pid||i.id)===same(no));   // FL-0012 is FL-12
 const css=()=>{if(document.getElementById('dcCss'))return;const s=document.createElement('style');s.id='dcCss';s.textContent=`
#dcOv .dc-box{border:1px solid var(--line);border-radius:14px;overflow:hidden;background:var(--panel)}#dcOv .dc-row{display:flex;gap:12px;align-items:center;padding:10px 12px}#dcOv .dc-row:nth-child(even){background:var(--accent-soft)}
#dcOv .dc-row img{width:52px;height:52px;object-fit:cover;border-radius:10px;background:#fff;flex:none}#dcOv .dc-row div{flex:1;min-width:0}#dcOv .dc-row b{display:block;font-size:14.5px;overflow-wrap:anywhere}#dcOv .dc-row small{color:var(--muted);font-size:13px}#dcOv .dc-row>strong{white-space:nowrap}
#dcOv .dc-sum{display:flex;justify-content:space-between;padding:14px 4px 0;font-size:17px}#dcOv .dc-gone{color:var(--muted);font-size:13.5px;padding:10px 4px 0}#dcOv footer .btn{min-height:44px}`;document.head.append(s)};
 const read=()=>{const h=new URLSearchParams(location.hash.slice(1).replace(/\+/g,'%2B')),m=new Map();for(const x of (h.get('add')||'').split(',').slice(0,100)){const r=/^([A-Z]{2,4}-[A-Z0-9]{1,16}(?:-\d+)?)\*(\d{1,3})$/i.exec(x.trim());if(r&&+r[2])m.set(r[1].toUpperCase(),Math.min(999,(m.get(r[1].toUpperCase())||0)+ +r[2]))}
  return {want:m,files:(h.get('in')||'').split('.').filter(n=>/^\d{1,2}$/.test(n)).map(Number),name:(h.get('design')||'').slice(0,60)}};
 const run=window.ferosaDesign=async()=>{const d=read();if(!d.want.size)return;history.replaceState(null,'',location.pathname+location.search);   // a reload does not ask again
  for(let n=0;n<80&&!(typeof items!=='undefined'&&items.length&&typeof cart!=='undefined'&&typeof openOv==='function');n++)await wait(250);if(typeof items==='undefined'||!items.length)return;
  if(typeof geoView==='function'&&geoView()){geoNotice();return}
  css();let ov=document.getElementById('dcOv');if(!ov){ov=document.createElement('div');ov.id='dcOv';ov.className='overlay';document.body.append(ov);ov.addEventListener('click',e=>{if(e.target===ov||e.target.closest('[data-close]'))closeOv('#dcOv')})}
  const head=`<header><h2>💎 ${esc(d.name||'Your Design')}</h2><button class="x" type="button" data-close aria-label="Close">×</button></header>`;
  ov.innerHTML=`<div class="modal">${head}<div class="content"><p role="status">Getting your beads…</p></div></div>`;openOv('#dcOv');
  const missing=()=>[...d.want.keys()].some(no=>!find(no));if(typeof PARTS!=='undefined'&&PARTS){const f=d.files.map(n=>PARTS.parts[n]&&PARTS.parts[n].file).filter(Boolean);if(missing()&&f.length)await loadParts(f);if(missing())await loadParts(PARTS.parts.map(p=>p.file))}
  for(let n=0;n<40&&missing();n++)await wait(250);   // the store's own products can arrive a little later than the rest
  const L=[...d.want].map(([no,qty])=>({no,qty,it:find(no)})),ok=L.filter(x=>x.it&&effPrice(x.it)>0),gone=L.filter(x=>!ok.includes(x)),sum=ok.reduce((a,x)=>a+effPrice(x.it)*x.qty,0);
  ov.innerHTML=`<div class="modal" role="dialog" aria-modal="true" aria-label="Your design">${head}<div class="content">${ok.length?`<div class="dc-box">${ok.map(({it,qty})=>`<div class="dc-row">${it.img?`<img src="${esc(thumbOf(it.img))}" alt="" loading="lazy" onerror="this.remove()">`:''}<div><b>${esc(it.name)}</b><small>${esc(shopNo(it))} · ${qty} × ${money(effPrice(it))} / ${esc(unitLabel(it))}</small></div><strong>${money(effPrice(it)*qty)}</strong></div>`).join('')}</div><div class="dc-sum"><span>Total</span><b>${money(sum)}</b></div>`:'<p>None of these products are in the shop any more.</p>'}${gone.length&&ok.length?`<p class="dc-gone">Not in the shop any more: ${gone.map(x=>esc(x.no)).join(', ')}</p>`:''}</div>
   <footer><button class="btn" type="button" data-close>Not Now</button>${ok.length?'<button class="btn primary" type="button" id="dcAdd">Add All to Cart</button>':''}</footer></div>`;
  const b=ov.querySelector('#dcAdd');if(b){b.focus();b.onclick=()=>{b.disabled=true;for(const {it,qty} of ok){const ex=cart.find(c=>c.id===it.id&&!c.opt);if(ex)ex.qty=Math.min(999,ex.qty+qty);else cart.push({id:it.id,pid:it.pid,qty})}saveCart();closeOv('#dcOv');openCart()}}};
 addEventListener('hashchange',()=>{if(/[#&]add=/.test(location.hash))run()});run();
})();
