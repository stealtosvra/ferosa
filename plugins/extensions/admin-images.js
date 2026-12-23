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
 const local=id=>'https://ferosah.com/img/'+id+'.webp';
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
     if(typeof editing!=='undefined'&&editing?.img===original){editing.img=path;await Store.put("items",editing);}
     editPhoto=path;img.src=path;
   }
   if(!/^(?:https:\/\/ferosah\.com)?\/?img\/[a-f0-9]{32}\.webp$/.test(path))return;
   const link=document.createElement('a');
   link.id='localPhotoLink';link.href=path;link.target='_blank';link.rel='noopener';
   link.style.cssText='display:block;overflow-wrap:anywhere;font-size:12px;margin:6px 0';
   link.textContent=link.href;
   box.after(link);
 }
 let last=0,running;
 const absolute=v=>typeof v==='string'&&/^\/?img\/[a-f0-9]{32}\.webp$/.test(v)?new URL(v,'https://ferosah.com/').href:v;
 const canonical=v=>typeof v==='string'?v.replace(/^https?:\/\/(?:www\.)?beadsmith\.com\/site\/Product_Images\/([^?#]+)(?:[?#].*)?$/i,'https://www.beadsmith.com/site/Product_Images/$1'):v;
 function mapped(v){
   const exact=resolve(v);
   if(exact!==v)return exact;
   const clean=canonical(v),path=resolve(clean);
   return path!==clean?path:absolute(v);
 }
 async function update(){
   if(typeof items==='undefined'||!items.length)return;
   if(Date.now()-last>120000){
     const r=await fetch('/img/available.json',{cache:'no-store'});
     if(!r.ok)throw Error('Index unavailable');
     const ids=await r.json();
     for(const id of ids)if(/^[a-f0-9]{32}$/.test(id))available.add(id);
     last=Date.now();
   }
   const rows=items.slice();
   for(let n=0;n<rows.length;n+=300){
     const batch=rows.slice(n,n+300);
     const urls=batch.flatMap(i=>[i.img,i.imgAlt]).filter(external);
     await Promise.all([...new Set([...urls,...urls.map(canonical)])].filter(u=>!known.has(u)).map(key));
     const edited=[];
     for(const i of batch){
       const img=mapped(i.img),alt=mapped(i.imgAlt);
       if(img===i.img&&alt===i.imgAlt)continue;
       edited.push({...i,img,imgAlt:alt});
     }
     if(edited.length){
       await Store.putMany('items',edited);
       for(const row of edited){
         const item=batch.find(i=>i.id===row.id);
         item.img=row.img;item.imgAlt=row.imgAlt;
       }
     }
   }
   if(window.ferosaImageSource==='github')for(const img of document.querySelectorAll('#results img,#viewOv img')){
     const src=img.getAttribute('src')||'',path=mapped(src);
     if(path!==src&&path.startsWith('https://ferosah.com/img/'))img.src=path;
   }
 }
 function sync(){
   if(!running)running=update().finally(()=>{running=null});
   return running;
 }
 function background(){if(!document.hidden)sync().catch(()=>{last=0})}
 window.ferosaLocalPhotos=async rows=>{
   try{
     if(!available.size){
       const r=await fetch('/img/available.json',{cache:'no-store'});
       if(!r.ok)return;
       for(const id of await r.json())available.add(id);
     }
     await Promise.all(rows.map(async row=>{
       if(!external(row.img))return;
       await key(row.img);await key(canonical(row.img));row.img=mapped(row.img);
     }));
   }catch{}
 };
 function mount(){
   if(typeof Store!=='undefined'){
     for(const method of ['put','putMany']){
       const original=Store[method];
       Store[method]=function(table,data){
         if(table==='items'&&available.size){
           for(const item of method==='put'?[data]:data){
             if(item.img)item.img=mapped(item.img);
             if(item.imgAlt)item.imgAlt=mapped(item.imgAlt);
           }
         }
         return original.call(this,table,data);
       };
     }
   }
   if(typeof itemToCsvRow==='function'){
     const row=itemToCsvRow;
     itemToCsvRow=function(i,cols){
       const img=mapped(i.img),alt=mapped(i.imgAlt);
       return row({...i,img,imgAlt:img?.startsWith('https://ferosah.com/img/')&&external(alt)?img:alt},cols);
     };
   }
   if(typeof exportCsv==='function'){
     const download=exportCsv;
     exportCsv=async function(...args){
       try{await sync()}catch{toast('Image index unavailable. Exporting saved URLs.')}
       return download.apply(this,args);
     };
   }
   const box=document.querySelector('#photoDrop');
   if(box)new MutationObserver(()=>{document.getElementById('localPhotoLink')?.remove();preview()}).observe(box,{childList:true});
   const results=document.querySelector('#results');
   let timer;
   if(results)new MutationObserver(()=>{clearTimeout(timer);timer=setTimeout(background,800)}).observe(results,{childList:true});
   background();setInterval(background,180000);
   document.addEventListener('visibilitychange',background);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();