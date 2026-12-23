(()=>{
 const key='__ferosa_image_source_v1';
 const read=()=>{try{return ACCT.cfg?.texts?.[key]||JSON.parse(localStorage.getItem('ferosa-public')||'{}').texts?.[key]}catch{}};
 let mode=read()==='github'?'github':'original',select,status,saving=false;
 const previous=new WeakMap(),urls=new Map(),failed=new Set(),hashes=new Map();
 const digest=url=>{
   if(!hashes.has(url))hashes.set(url,crypto.subtle.digest('SHA-256',new TextEncoder().encode(url)).then(b=>Array.from(new Uint8Array(b,0,16),x=>x.toString(16).padStart(2,'0')).join('')));
   return hashes.get(url);
 };
 const local=/^(?:https?:\/\/(?:www\.)?ferosah\.com)?\/?img\/([a-f0-9]{32})\.webp(?:[?#].*)?$/i;
 let indexed,count=-1;
 function index(){
   if(typeof items==='undefined'||!items||indexed===items&&count===items.length)return;
   indexed=items;count=items.length;
   for(const item of items){
     const id=local.exec(item.img)?.[1];
     if(id&&item.sku)urls.set(id,'https://www.beadsmith.com/site/Product_Images/'+encodeURIComponent(item.sku)+'_00.default.jpg');
   }
 }
 async function paint(img){
   if(img.closest('#photoDrop'))return;
   const src=img.getAttribute('src'),old=previous.get(img);
   if(old&&src===old.url){
     if(mode==='original')return;
     previous.delete(img);img.src=old.src;return;
   }
   const id=local.exec(src)?.[1];
   if(mode!=='original'||!id||failed.has(id))return;
   index();
   let url=urls.get(id);
   if(!url){
     const pid=img.closest('[data-id]')?.dataset.id;
     const item=pid&&typeof items!=='undefined'&&items.find(i=>i.id===pid);
     if(!item?.sku)return;
     url='https://www.beadsmith.com/site/Product_Images/'+encodeURIComponent(item.sku)+'_00.default.jpg';
   }
   if(await digest(url)!==id||mode!=='original'||!img.isConnected||img.getAttribute('src')!==src)return;
   previous.set(img,{src,url,id});img.referrerPolicy='no-referrer';img.src=url;
 }
 document.addEventListener('error',e=>{
   const img=e.target,old=previous.get(img);
   if(!old||img.getAttribute('src')!==old.url)return;
   e.stopImmediatePropagation();failed.add(old.id);previous.delete(img);img.src=old.src;
 },true);
 function scan(root){
   if(root.nodeType!==1)return;
   if(root.matches('img'))paint(root);
   else root.querySelectorAll('img').forEach(paint);
 }
 function apply(value){
   mode=value==='github'?'github':'original';
   window.ferosaImageSource=mode;
   if(select)select.value=mode;
   count=-1;scan(document.body);
 }
 function mount(){
   const grid=document.querySelector('#menuOv .content .mgrid');
   if(!grid||select?.isConnected)return;
   const label=document.createElement('label');
   label.className='card mtile mfeat';
   label.innerHTML='<span class="mic">📷</span><b>Image source</b><small style="width:100%"><select aria-label="Store image source" style="width:100%;max-width:100%;font:inherit;padding:8px;border-radius:8px"><option value="original">Original links</option><option value="github">GitHub images</option><option disabled>Cloudflare R2 (not connected)</option></select><span role="status" style="display:block"></span></small>';
   select=label.querySelector('select');status=label.querySelector('[role=status]');select.value=mode;
   select.onchange=async()=>{
     const choice=select.value;
     saving=true;select.disabled=true;status.textContent='Saving…';
     try{
       const result=await inboxPost('admin.config',{texts:{[key]:choice}});
       if(!result?.ok)throw Error();
       if(typeof ACCT!=='undefined'&&ACCT.cfg){ACCT.cfg.texts??={};ACCT.cfg.texts[key]=choice}
       apply(choice);status.textContent='Saved for all shoppers';
     }catch{select.value=mode;status.textContent='Save failed. Try again.'}
     finally{saving=false;select.disabled=false}
   };
   const progress=grid.querySelector('#imageProgress');if(progress)progress.after(label);else grid.append(label);
 }
 function start(){
   mount();apply(read());
   new MutationObserver(changes=>{
     for(const change of changes){
       if(change.type==='attributes'){if(change.target.matches('img'))paint(change.target)}
       else for(const node of change.addedNodes)scan(node);
     }
     if(!select?.isConnected&&document.getElementById('menuOv'))mount();
   }).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['src']});
   window.addEventListener('ferosa-config-ready',()=>{if(!saving)apply(read())});
   window.addEventListener('stock-updated',()=>{count=-1;scan(document.body)});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();