(()=>{
 const available=new Set(), known=new Map(), encoder=new TextEncoder();
 const external=u=>typeof u==='string'&&/^https?:\/\//i.test(u)&&!u.startsWith(location.origin+'/');
 async function key(url){
   if(!known.has(url)){
     const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(url)));
     known.set(url,Array.from(bytes.slice(0,16),n=>n.toString(16).padStart(2,'0')).join(''));
   }
   return known.get(url);
 }
 const local=id=>'/img/'+id+'.webp';
 function resolve(url){
   const id=known.get(url);
   return id&&available.has(id)?local(id):url;
 }
 async function preview(){
   const box=document.querySelector('#photoDrop'),img=box?.querySelector('img');
   if(!img||typeof editPhoto==='undefined'||!editPhoto)return;
   const original=editPhoto;
   let path=original;
   if(external(original)){
     const id=await key(original);
     path=local(id);
     const probe=new Image();
     probe.src=path;
     try{await probe.decode()}catch{return}
     if(!img.isConnected||editPhoto!==original)return;
     available.add(id);
     if(typeof editing!=='undefined'&&editing?.img===original)editing.img=path;
     editPhoto=path;img.src=path;
   }
   if(!/^\/?img\/[a-f0-9]{32}\.webp$/.test(path))return;
   const link=document.createElement('a');
   link.id='localPhotoLink';link.href=path;link.target='_blank';link.rel='noopener';
   link.style.cssText='display:block;overflow-wrap:anywhere;font-size:12px;margin:6px 0';
   link.textContent=link.href;
   box.after(link);
 }
 let last=0,running=false;
 async function sync(){
   if(running||document.hidden||typeof items==='undefined'||!items.length)return;
   running=true;
   try{
     if(Date.now()-last>120000){
     const r=await fetch('/img/available.json',{cache:'no-store'});
     if(!r.ok)return;
     const ids=await r.json();
     if(!Array.isArray(ids))return;
     for(const id of ids)if(/^[a-f0-9]{32}$/.test(id))available.add(id);
     last=Date.now();}
     const rows=items.slice();
     for(let n=0;n<rows.length;n+=100){
       const batch=rows.slice(n,n+100);
       await Promise.all(batch.map(i=>external(i.img)?key(i.img):null));
       for(const i of batch)if(external(i.img))i.img=resolve(i.img);
     }
     for(const img of document.querySelectorAll('#results img,#viewOv img')){
       const src=img.getAttribute('src')||'';
       const path=resolve(src.split('?')[0]);
       if(path?.startsWith('/img/'))img.src=path;
     }
   }catch{}finally{running=false}
 }
 function mount(){
   const box=document.querySelector('#photoDrop');
   if(box)new MutationObserver(()=>{document.getElementById('localPhotoLink')?.remove();preview()}).observe(box,{childList:true});
   const results=document.querySelector('#results');
   let timer;
   if(results)new MutationObserver(()=>{clearTimeout(timer);timer=setTimeout(sync,800)}).observe(results,{childList:true});
   sync();setInterval(sync,180000);
   document.addEventListener('visibilitychange',sync);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();