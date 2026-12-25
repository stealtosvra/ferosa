/* Where product pictures come from (Menu → Image Source): our own copies on Cloudflare, or the supplier's own site.
   The copies lie on two free Workers, ferosa-pics-1 and -2 (branch "pictures"; the first letter of the name says which). A product without a copy, or a copy
   that does not come, shows the supplier's picture. picture-missing.bin says which have none, so nobody asks for them (tools/pictures/missing.py makes it).
   GitHub isn't a choice: its rules don't allow a shop to load pictures from its pages. Records saved while pictures were kept there
   (img/<code>.webp) are turned back into the supplier's address. The code is a fingerprint of that address, so it can be checked. */
(()=>{
 const key='__ferosa_image_source_v1',cloud=!!window.ferosaCloud,SITE='https://www.beadsmith.com/site/Product_Images/';
 const FROM=/^https:\/\/(?:www\.)?beadsmith\.com\/site\/Product_Images\/([^\/?#]+\.(?:jpe?g|png|gif|webp))(\?[\w=&]*)?$/i;
 const OWN=/^\/img\/([^\/?#]+\.(?:jpe?g|png|gif|webp))(\?[\w=&]*)?$/i,CODE=/^(?:https?:\/\/(?:www\.)?ferosah\.com)?\/?img\/([a-f0-9]{32})\.webp(?:[?#].*)?$/i;
 const read=()=>{try{return ((typeof ACCT!=='undefined'&&ACCT.cfg)||window.ferosaFirst?.calls?.public?.config||JSON.parse(localStorage.getItem('ferosa-public')||'{}')).texts?.[key]}catch{}};
 let saved,mode,select,status,saving=false,list;
 const bad=new Set(),sums=new Map(),name=u=>window.Shell?.has?.('cloudflare')===false||window.ferosaFirst?.pics===false?'original':u;
 const set=v=>{saved=v==='original'?'original':'cloudflare';mode=saved==='original'?saved:cloud?name(saved):'copies';window.ferosaImageSource=mode};
 set(read());
 // the fingerprint of an address, at once (the browser's own way answers later, and a card is drawn now)
 const K=[],H0=[];for(let n=2;K.length<64;n++){let p=true;for(let d=2;d*d<=n;d++)if(n%d===0){p=false;break}if(p){const f=x=>(x-Math.floor(x))*4294967296|0;if(H0.length<8)H0.push(f(Math.sqrt(n)));K.push(f(Math.cbrt(n)))}}
 const codes=new Map(),code=u=>{let c=codes.get(u);if(c)return c;const b=new TextEncoder().encode(u),n=(b.length+72>>6)*16,w=new Int32Array(n),h=H0.slice(),W=new Int32Array(64);for(let i=0;i<b.length;i++)w[i>>2]|=b[i]<<24-i%4*8;w[b.length>>2]|=128<<24-b.length%4*8;w[n-1]=b.length*8;
  const R=(x,k)=>x>>>k|x<<32-k;for(let o=0;o<n;o+=16){let [A,B,C,D,E,F,G,J]=h;for(let i=0;i<64;i++){if(i<16)W[i]=w[o+i];else{const x=W[i-15],y=W[i-2];W[i]=W[i-16]+(R(x,7)^R(x,18)^x>>>3)+W[i-7]+(R(y,17)^R(y,19)^y>>>10)|0}const t=J+(R(E,6)^R(E,11)^R(E,25))+(E&F^~E&G)+K[i]+W[i]|0,q=(R(A,2)^R(A,13)^R(A,22))+(A&B^A&C^B&C)|0;J=G;G=F;F=E;E=D+t|0;D=C;C=B;B=A;A=t+q|0}[A,B,C,D,E,F,G,J].forEach((v,i)=>{h[i]=h[i]+v|0})}
  c=h.slice(0,4).map(v=>(v>>>0).toString(16).padStart(8,'0')).join('');codes.set(u,c);return c};
 const badSmall=new Set(),TINY=/^\/images\/now\/s-([a-f0-9]{32})\.webp$/,back=new Map(),COPY=/^https:\/\/ferosa-pics-[12]\.stealtosvra\.workers\.dev\/img\/([a-f0-9]{32})\.webp$/;let none=null,lost=0;
 if(mode==='copies')fetch('/plugins/extensions/picture-missing.bin?v=1').then(r=>r.ok?r.arrayBuffer():null).then(b=>{none=b&&new Uint8Array(b)}).catch(()=>{});
 const without=c=>{if(!none)return false;for(let i=0;i<4;i++){const v=parseInt(c.slice(i*8,i*8+8),16)%(none.length*8);if(!(none[v>>3]&1<<(v&7)))return false}return true};
 const copy=u=>{if(!FROM.test(u))return u;const c=code(u.split('?')[0].replace('https://beadsmith','https://www.beadsmith'));if(bad.has(c)||without(c))return u;back.set(c,u);if(u.includes('?')&&(window.ferosaNow?.small||[]).includes(c)&&!badSmall.has(c))return '/images/now/s-'+c+'.webp';return `https://ferosa-pics-${c[0]<'8'?1:2}.stealtosvra.workers.dev/img/${c}.webp`};
 window.ferosaPic=u=>{if(mode==='copies')return copy(u);const m=mode==='cloudflare'&&FROM.exec(u);return m&&!bad.has(m[1])?'/img/'+m[1]+(m[2]||''):u};   // the shop asks this as it draws a card
 const sum=u=>{
   if(!sums.has(u))sums.set(u,crypto.subtle.digest('SHA-256',new TextEncoder().encode(u)).then(b=>Array.from(new Uint8Array(b,0,16),x=>x.toString(16).padStart(2,'0')).join('')));
   return sums.get(u);
 };
 window.ferosaPicOf=async(src,sku)=>{   // img/<code>.webp → the supplier's address, or '' when it can't be found
   const code=CODE.exec(src||'')?.[1];if(!code)return '';
   if(sku)for(const end of ['_00.default.jpg','_00_default.jpg']){const u=SITE+encodeURIComponent(sku)+end;if(await sum(u)===code)return u}
   list=list||fetch('/plugins/extensions/picture-codes.json').then(r=>r.ok?r.json():{}).catch(()=>({}));
   const found=(await list)[code];return found?(/^https?:/.test(found)?found:SITE+found):'';
 };
 async function recode(img,src){
   if(img.dataset.code===src)return;
   img.dataset.code=src;
   const id=img.closest('[data-id]')?.dataset.id,it=typeof items!=='undefined'&&items&&items.find(i=>i.id===id||i.img===src),to=await ferosaPicOf(src,it&&it.sku);
   if(!img.isConnected||img.getAttribute('src')!==src)return;
   if(to){img.referrerPolicy='no-referrer';img.src=ferosaPic(to)}else if(typeof imgFail==='function')imgFail(img,'');
 }
 function paint(img){
   if(img.closest('#photoDrop'))return;
   const src=img.getAttribute('src')||'',own=!CODE.test(src)&&OWN.exec(src),mine=COPY.exec(src);
   if(TINY.test(src))return;
   if(mine){if(mode!=='copies'&&back.has(mine[1]))img.src=back.get(mine[1])}   // the switch went back
   else if(own){if(mode!=='cloudflare')img.src=SITE+own[1]+(own[2]||'')}   // the switch went back
   else if(CODE.test(src)){if(!cloud)recode(img,src)}   // on Cloudflare the server knows these codes
   else{const to=ferosaPic(src);if(to!==src)img.src=to}
 }
 document.addEventListener('error',e=>{
   const img=e.target;if(!img||img.tagName!=='IMG'||img.closest('#photoDrop'))return;
   const src=img.getAttribute('src')||'',mine=COPY.exec(src);
   const tiny=TINY.exec(src);if(tiny&&back.has(tiny[1])){e.stopImmediatePropagation();badSmall.add(tiny[1]);img.src=copy(back.get(tiny[1]));return}   // the small one is gone: the large copy
   if(mine&&back.has(mine[1])){e.stopImmediatePropagation();bad.add(mine[1]);if(++lost>12)mode='original';img.referrerPolicy='no-referrer';img.src=back.get(mine[1]);return}   // no copy: the supplier's. After 12 the copies are left alone for this visit
   if(CODE.test(src)){e.stopImmediatePropagation();recode(img,src);return}
   const own=OWN.exec(src);if(own){e.stopImmediatePropagation();bad.add(own[1]);img.src=SITE+own[1]+(own[2]||'')}   // Cloudflare couldn't get it: ask the supplier
 },true);
 function scan(root){if(root.nodeType!==1)return;if(root.matches('img'))paint(root);else root.querySelectorAll('img').forEach(paint)}
 function apply(v){set(v);if(select){select.value=saved;note()}scan(document.body)}
 function note(){status.textContent=mode==='copies'||saved===mode?'':'Original links for now: the copies on Cloudflare do not answer'}
 function mount(){
   const grid=document.querySelector('#menuOv .content .mgrid');if(!grid||select?.isConnected)return;
   const label=document.createElement('label');label.className='card mtile mfeat';label.id='ferosaImageSource';
   label.innerHTML='<span class="mic">📷</span><b>Image Source</b><small style="width:100%"><select aria-label="Store image source" style="width:100%;max-width:100%;font:inherit;padding:8px;border-radius:8px"><option value="cloudflare">Our Copies on Cloudflare</option><option value="original">Original Links</option></select><span role="status" style="display:block"></span></small>';
   select=label.querySelector('select');status=label.querySelector('[role=status]');select.value=saved;note();
   select.onchange=async()=>{
     const choice=select.value;saving=true;select.disabled=true;status.textContent='Saving…';
     try{
       const result=await inboxPost('admin.config',{texts:{[key]:choice}});if(!result?.ok)throw Error();
       if(typeof ACCT!=='undefined'&&ACCT.cfg){ACCT.cfg.texts??={};ACCT.cfg.texts[key]=choice}
       apply(choice);status.textContent='Saved for all shoppers';
     }catch{select.value=saved;status.textContent='Save failed. Try again.'}
     finally{saving=false;select.disabled=false}
   };
   grid.append(label);
 }
 function start(){
   mount();apply(read());
   new MutationObserver(changes=>{
     for(const c of changes)if(c.type==='attributes'){if(c.target.matches('img'))paint(c.target)}else c.addedNodes.forEach(scan);
     if(!select?.isConnected&&document.getElementById('menuOv'))mount();
   }).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['src']});
   window.addEventListener('ferosa-config-ready',()=>{if(!saving)apply(read())});
   window.addEventListener('stock-updated',()=>scan(document.body));
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
