(()=>{
 const q=s=>document.querySelector(s), hash='#new-arrivals';
 const endpoint='https://script.google.com/macros/s/AKfycbyDF7xMm04FXFf2plYisnUM0gCXYdYCPl_9q1sBfIQuljAYj95S3bhIWwIpmu0tibU2hQ/exec';
 const tag=async(k,v)=>btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(k+':'+String(v).trim().toLowerCase())))));
 async function match(rows){
   const pool=(typeof items!=='undefined'?items:window.CATALOG_DATA?.items||[]).filter(i=>!i.deleted&&!i.hidden&&(i.mine||i.legacy||typeof isInStore==='function'&&isInStore(i)));
   const index=new Map(), seen=new Set(), matches=[];
   for(let n=0;n<pool.length;n+=64)await Promise.all(pool.slice(n,n+64).map(i=>Promise.all(Object.entries({id:i.id,pid:i.pid,sku:i.sku,sup:i.supPid||String(i.pid||'').match(/^MY-(.+)/)?.[1],name:i.name}).map(async([k,v])=>{
     if(!v)return;
     const key=await tag(k,v);
     index.set(key,index.has(key)?null:i);
   }))));
   for(const row of rows){
     const item=row.keys.map(k=>index.get(k)).find(Boolean);
     if(item&&!seen.has(item.id)){seen.add(item.id);matches.push(item)}
   }
   return matches;
 }
 function tile(i){
   const node=document.createElement('article');
   node.className='card item';node.dataset.id=i.id;
   node.innerHTML='<div class="thumb"></div><div class="body"><div class="nm" tabindex="0" role="button"></div><div class="meta pid"></div><div class="bottom"><span class="pricewrap"></span></div></div>';
   node.querySelector('.nm').textContent=i.name;
   node.querySelector('.pid').textContent=typeof shopNo==='function'?shopNo(i):i.pid||'';
   if(i.img){const img=new Image();img.loading='lazy';img.alt=i.name;img.referrerPolicy='no-referrer';img.src=typeof thumbOf==='function'?thumbOf(i.img):i.img;node.firstChild.append(img)}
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
   const nav=document.createElement('div');nav.className='card side-sec nav-sec';nav.id='arrivalsNav';
   nav.innerHTML='<a class="btn arrivalLink" href="#new-arrivals"><svg aria-hidden="true" width="38" height="42" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 52"><path d="M3 20L21 38M45 20L27 38M16 20L23 38M32 20L25 38" fill="none" stroke="#fff8e5" stroke-width="1.6"/><path fill="#ff8164" d="M2 22a22 20 0 0 1 44 0Q39 16 32 22Q24 16 16 22Q9 16 2 22"/><path fill="#fff4cf" d="M16 22Q16 7 24 2Q32 7 32 22Q24 16 16 22"/><path fill="#ffbf48" d="M14 35H34V50H14Z"/><path fill="#e68932" d="M14 35L18 31H30L34 35Z"/><path fill="#fff1ba" d="M22 31H26V41L24 39L22 41Z"/><path stroke="#ac5722" d="M14 35H34"/></svg><span>New Arrivals</span></a>';
   const updates=aside.querySelector('.store-news')||document.createElement('a');
   updates.className='btn primary store-news';
   updates.href='/updates/';
   updates.textContent='Store updates →';
   nav.append(updates);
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
   async function show(){
     const turn=++seq;
     if(document.body.classList.contains('mk-inline')&&typeof mkLeave==='function')mkLeave();
     if(location.hash!==hash)history.pushState(null,'',hash);
     q('#sideClose')?.click();
     main.classList.add('arrivalsOpen');page.hidden=false;nav.firstChild.setAttribute('aria-current','page');
     grid.replaceChildren();info.textContent='Loading arrivals…';window.scrollTo(0,0);
     try{
       const data=typeof Backend!=='undefined'&&Backend.get?await Backend.get({action:'newArrivals'},{timeout:20000}):await fetch(endpoint+'?action=newArrivals',{cache:'no-store'}).then(r=>r.json());
       if(!data.ok||!Array.isArray(data.items))throw Error();
       if(typeof PARTS!=='undefined'&&PARTS&&typeof myRoot==='function'){
         const root=myRoot();if(root)await loadParts(partsFor(root.id).filter(p=>typeof supplierPartAllowed!=='function'||supplierPartAllowed(p)).map(p=>p.file),false);
       }
       const products=await match(data.items);if(turn!==seq)return;
       info.textContent=products.length?'Received in the last 30 days · Newest first':'No new arrivals in the last 30 days.';
       grid.replaceChildren(...products.map(tile));
     }catch{
       if(turn!==seq)return;
       info.textContent='Could not load arrivals. ';const retry=document.createElement('button');retry.className='btn small';retry.textContent='Try again';retry.onclick=show;info.append(retry);
     }
   }
   page.querySelector('button').onclick=leave;
   nav.firstChild.onclick=e=>{e.preventDefault();show()};
   document.addEventListener('click',e=>{if(!page.hidden&&!nav.contains(e.target)&&e.target.closest('#aside a,#aside button:not(#sideClose),#aside [data-cat],#brand,[data-mkside]'))leave()},true);
   addEventListener('hashchange',()=>location.hash===hash?show():leave());
   if(location.hash===hash)show();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
