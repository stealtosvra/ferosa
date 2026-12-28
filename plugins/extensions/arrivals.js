(()=>{
 const q=s=>document.querySelector(s), hash='#new-arrivals';
 const endpoint='https://script.google.com/macros/s/AKfycbyDF7xMm04FXFf2plYisnUM0gCXYdYCPl_9q1sBfIQuljAYj95S3bhIWwIpmu0tibU2hQ/exec';
 const tag=async(k,v)=>btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(k+':'+String(v).trim().toLowerCase())))));
 function available(){
   return (typeof items!=='undefined'?items:window.CATALOG_DATA?.items||[]).filter(i=>!i.deleted&&!i.hidden&&!i.removed&&(i.mine||i.receiptPack||i.legacy||typeof isInStore==='function'&&isInStore(i))&&!(i.qty!=null&&i.qty!==''&&Number(i.qty)<=0)&&!(typeof stockStatus==='function'&&stockStatus(i)==='out'));
 }
 function recent(pool,receipts=[]){
   const now=Date.now(),byId=new Map();
   function add(item,at,confirmed=false){
     const key=item.pid||item.id;
     if(key&&(confirmed||at<=now&&at>=now-30*86400000)&&at>(byId.get(key)?.at||0))byId.set(key,{item,at});
   }
   for(const i of pool){
     const created=Number(i.created)||Date.parse(i.created);
     add(i,created);
     if(Array.isArray(i.tags)&&i.tags.some(t=>/^new$/i.test(t))&&!byId.has(i.pid||i.id))
       byId.set(i.pid||i.id,{item:i,at:0});
     if(i.receiptPack)add(i,Number(i.stockStamp));
   }
   for(const {item,at} of receipts)add(item,at,true);
   return [...byId.values()].sort((a,b)=>b.at-a.at).map(r=>r.item);
 }
 // Only packed receipt rows represent confirmed in-store stock.
 function latest(pool,stock){
   const catalog=new Map((typeof items!=='undefined'?items:[]).map(i=>[i.pid,i]));
   const candidates=new Map();
   for(const i of pool)if(i.receiptPack&&i.stockStamp)candidates.set(i.pid,{item:i,at:+i.stockStamp});
   for(const r of stock||[]){
     if(!r.pid)continue;
     candidates.delete(r.pid);
     const i=catalog.get(r.pid);
     if(!r.pack||!r.at||r.removed||r.hidden||r.deleted||i?.hidden||i?.deleted||i?.removed||!(+r.qty>0))continue;
     const item={...i,...r,id:i?.id||r.id,mine:true,receiptPack:r.pack,stockStamp:r.at};
     if(item.id&&item.name)candidates.set(r.pid,{item,at:+r.at});
   }
   const rows=[...candidates.values()].sort((a,b)=>b.at-a.at);
   return rows.filter(r=>rows[0].at-r.at<=30*86400000).map(r=>r.item);
 }
 async function match(pool,rows){
   const index=new Map(),matches=[];
   for(let n=0;n<pool.length;n+=64)await Promise.all(pool.slice(n,n+64).map(i=>Promise.all(Object.entries({id:i.id,pid:i.pid,sku:i.sku,sup:i.supPid||String(i.pid||'').match(/^MY-(.+)/)?.[1],name:i.name}).map(async([k,v])=>{
     if(!v)return;
     const key=await tag(k,v);
     index.set(key,index.has(key)?null:i);
   }))));
   for(const row of rows){
     const item=row.keys.map(k=>index.get(k)).find(Boolean);
     if(item)matches.push({item,at:row.at});
   }
   return matches;
 }
 // Stock records can carry a photo address in a folder that is gone (img/<code>.webp). The code is also the name of our copy on Cloudflare,
 // so the photo is found here at once, also when image-source.js has not run or the page came without its stock.
 const GONE=/^(?:https?:\/\/(?:www\.)?ferosah\.com)?\/?img\/([a-f0-9]{32})\.webp(?:[?#].*)?$/i;
 const copyOf=u=>{const c=GONE.exec(u||'')?.[1]?.toLowerCase();return c?'https://ferosa-pics-'+(c[0]<'8'?1:2)+'.stealtosvra.workers.dev/img/'+c+'.webp':''};
 // a photo that fails: once more after a moment (weak phone connection), then the saved address, then the supplier's, then the drawn bead
 function rescue(img,i,first){
   const next=[async()=>{await new Promise(r=>setTimeout(r,1500));return first},async()=>copyOf(i.img)||i.img,async()=>copyOf(i.img)&&window.ferosaPicOf?ferosaPicOf(i.img,i.sku):''];
   img.addEventListener('error',async()=>{
     while(next.length){
       const to=await next.shift()().catch(()=>'');
       if(to){img.removeAttribute('src');img.src=to;return}
     }
     if(img.parentNode&&typeof beadSVG==='function')img.parentNode.innerHTML=beadSVG(i.color);
   });
 }
 function tile(i,index,photos){
   const node=document.createElement('article');
   node.className='card item';node.dataset.id=i.id;
   node.innerHTML='<div class="thumb"></div><div class="body"><div class="nm" tabindex="0" role="button"></div><div class="meta pid"></div><div class="bottom"><span class="pricewrap"></span></div></div>';
   node.querySelector('.nm').textContent=i.name;
   node.querySelector('.pid').textContent=typeof shopNo==='function'?shopNo(i):i.pid||'';
   if(i.img){
     const key=JSON.stringify([i.pid||i.id,i.img]);
     let img=photos.get(key);
     if(!img||img.complete&&!img.naturalWidth){
       img=new Image(330,330);
       img.dataset.arrivalPhoto=key;
       img.referrerPolicy='no-referrer';
       img.loading=index<24?'eager':'lazy';
       if(index<4)img.fetchPriority='high';
       const thumb=typeof thumbOf==='function'?thumbOf(i.img):i.img;
       const source=copyOf(i.img)||(typeof ferosaPic==='function'?ferosaPic(thumb):thumb);
       rescue(img,i,source);
       img.src=source;
     }
     if(index<24)img.loading='eager';
     img.alt=i.name;
     node.firstChild.style.aspectRatio='1 / 1';
     img.style.cssText='display:block;width:100%;height:100%;object-fit:contain';
     node.firstChild.append(img);
   }
   else if(typeof beadSVG==='function')node.firstChild.innerHTML=beadSVG(i.color);
   if(typeof priceHtml==='function')node.querySelector('.pricewrap').innerHTML=priceHtml(i,true);
   if(typeof addToCart==='function'){
     const b=document.createElement('button');b.className='btn primary small';b.dataset.addcart=i.id;
     b.textContent=typeof stockStatus==='function'&&stockStatus(i)==='out'?'Pre-order':'Add to Cart';node.querySelector('.bottom').append(b);
   }
   return node;
 }
 function mount(){
   const aside=q('#aside'),main=q('main');if(!aside||!main||q('#arrivalsPage'))return;
   const nav=q('#arrivalsNav')||document.createElement('div');nav.className='card side-sec nav-sec';nav.id='arrivalsNav';
   nav.innerHTML='<a class="btn primary arrivalLink" href="#new-arrivals">New Arrivals</a><a class="btn updatesLink" href="/updates/">Store updates</a>';
   function place(){
     const market=q('#mkSide'),store=q('.instore-sec');
     if(market){if(market.nextElementSibling!==nav)market.after(nav)}
     else if(store){if(store.previousElementSibling!==nav)store.before(nav)}
     else if(!nav.isConnected)aside.append(nav);
     
   }
   place();new MutationObserver(place).observe(aside,{childList:true});
   const page=document.createElement('section');page.id='arrivalsPage';page.hidden=true;
   page.innerHTML='<div class="title-row"><h1>New Arrivals</h1><button class="btn small">Back to shop</button></div><p role="status"></p><div class="grid"></div>';
   main.append(page);
   const info=page.querySelector('p'),grid=page.querySelector('.grid');
   let seq=0;
   function leave(){
     seq++;page.hidden=true;main.classList.remove('arrivalsOpen');nav.firstChild.removeAttribute('aria-current');
     if(location.hash===hash)history.replaceState(null,'',location.pathname+location.search);
   }
   async function show(refresh=false){
     const turn=++seq;
     if(document.body.classList.contains('mk-inline')&&typeof mkLeave==='function')mkLeave();
     if(location.hash!==hash)history.pushState(null,'',hash);
     q('#sideClose')?.click();
     main.classList.add('arrivalsOpen');page.hidden=false;nav.firstChild.setAttribute('aria-current','page');
     if(refresh!==true){grid.replaceChildren();info.textContent='Loading arrivals…';window.scrollTo(0,0)}
     try{
       function draw(products,fallback=false){
         if(turn!==seq)return;
         const photos=new Map(Array.from(grid.querySelectorAll('img[data-arrival-photo]'),img=>[img.dataset.arrivalPhoto,img]));
         grid.replaceChildren(...products.map((item,index)=>tile(item,index,photos)));
         info.textContent=fallback?'Latest in-store receipts · '+products.length+' items':products.length+' in-store arrivals · Newest first · In stock';
       }
       const initial=typeof items!=='undefined'&&items?.length?recent(available()):[];
       if(initial.length)draw(initial);
       else {
         const preview=latest([],window.ferosaNow?.stock);
         if(preview.length)draw(preview,true);
       }
       const request=(async()=>typeof Backend!=='undefined'&&Backend.get?await Backend.get({action:'newArrivals'},{timeout:20000}):await fetch(endpoint+'?action=newArrivals',{cache:'no-store'}).then(r=>r.json()))().catch(()=>null);
       if(typeof PARTS!=='undefined'&&PARTS&&typeof myRoot==='function'){
         const root=myRoot();if(root)await loadParts(partsFor(root.id).filter(p=>typeof supplierPartAllowed!=='function'||supplierPartAllowed(p)).map(p=>p.file),false);
       }
       if(window.sharedStockReady)await window.sharedStockReady;
       if(turn!==seq)return;
       const local=recent(available());
       if(local.length)draw(local);
       const data=await request;
       if(turn!==seq)return;
       const pool=available();
       const rows=data?.ok&&Array.isArray(data.items)?data.items:[];
       const products=recent(pool,rows.length?await match(pool,rows):[]);
       if(turn!==seq)return;
       if(products.length)return draw(products);
       const stock=typeof Backend!=='undefined'&&Backend.get?await Backend.get({action:'webStock'},{timeout:15000}):null;
       if(turn!==seq)return;
       const current=available(),ready=recent(current);
       if(ready.length)return draw(ready);
       const live=stock?.ok&&Array.isArray(stock.items);
       const fallback=latest(current,live?stock.items:window.ferosaNow?.stock);
       if(fallback.length)return draw(fallback,true);
       if(live)grid.replaceChildren();
       throw Error();
     }catch{
       if(turn!==seq)return;
       info.textContent=grid.childElementCount?'Showing available items. Could not refresh all arrivals. ':'Could not load arrivals. ';const retry=document.createElement('button');retry.className='btn small';retry.textContent='Try again';retry.onclick=show;info.append(retry);
     }
   }
   let refreshTimer;
   function refreshOpen(){
     clearTimeout(refreshTimer);
     refreshTimer=setTimeout(()=>{if(!page.hidden&&location.hash===hash)show(true)},250);
   }
   addEventListener('stock-updated',refreshOpen);
   addEventListener('ferosa-config-ready',refreshOpen);
   page.querySelector('button').onclick=leave;
   nav.firstChild.onclick=e=>{e.preventDefault();show()};
   document.addEventListener('click',e=>{if(!page.hidden&&!nav.contains(e.target)&&e.target.closest('#aside a,#aside button:not(#sideClose),#aside [data-cat],#brand,[data-mkside]'))leave()},true);
   addEventListener('hashchange',()=>location.hash===hash?show():leave());
   if(location.hash===hash)setTimeout(()=>{if(location.hash===hash&&!seq)show()},0);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
/* a design sent by the designer app: the rest is fetched only then (design-cart.js) */
(()=>{const go=()=>{if(window.ferosaDesign||!/[#&]add=/.test(location.hash))return;const s=document.createElement('script');s.src='plugins/extensions/design-cart.js?v=2';document.head.append(s)};addEventListener('hashchange',go);go()})();
