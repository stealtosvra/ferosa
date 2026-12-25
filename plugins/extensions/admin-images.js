/* Puts product pictures that were saved as img/<code>.webp (a folder on GitHub that is gone) back to the supplier's own address in this
   browser's copy of the products, and brings that copy up to date with the in-store list. Runs by itself in the admin; once every picture is right there is nothing left for it to do. */
(()=>{
 const old=u=>typeof u==='string'&&/(?:^|^\/|ferosah\.com\/)img\/[a-f0-9]{32}\.webp/i.test(u);
 async function right(row){   // the corrected picture addresses, or null when nothing changes
   const img=old(row.img)?await ferosaPicOf(row.img,row.sku)||row.img:row.img,alt=old(row.imgAlt)?await ferosaPicOf(row.imgAlt,row.sku)||'':row.imgAlt;
   return img===row.img&&alt===row.imgAlt?null:{img,imgAlt:alt===img?'':alt};
 }
 let busy=false,left=-1;
 async function fix(){
   if(busy||typeof items==='undefined'||!items?.length||typeof Store==='undefined'||!window.ferosaPicOf)return;
   const rows=items.filter(i=>old(i.img)||old(i.imgAlt));if(!rows.length||rows.length===left)return;
   busy=true;
   try{
     for(let n=0;n<rows.length;n+=300){
       const done=[];
       for(const i of rows.slice(n,n+300)){const to=await right(i);if(to)done.push([i,to])}
       if(done.length){await Store.putMany('items',done.map(([i,to])=>({...i,...to})));for(const [i,to] of done)Object.assign(i,to)}
       await new Promise(r=>setTimeout(r));
     }
     left=items.filter(i=>old(i.img)||old(i.imgAlt)).length;   // the ones that can't be found aren't tried again and again
   }finally{busy=false}
 }
 /* In-store products: this browser's copy takes over a photo that was missing and a name that was corrected (legacy-data.js > names holds the old ones). */
 let seen=null;
 async function fromShop(){
   const L=window.LEGACY_DATA;if(!L?.items||seen===L||typeof items==='undefined'||typeof Store==='undefined')return;
   const by=new Map(L.items.map(i=>[i[1],i])),mine=items.filter(i=>by.has(i.id)),done=[];if(!mine.length)return;seen=L;
   for(const i of mine){const n=by.get(i.id),to={};
     if(L.names?.[i.id]&&L.names[i.id]===i.name&&i.name!==n[2])to.name=n[2];
     if(n[4]&&!i.img)to.img=(L.photos||'images/legacy/')+n[4];
     if(to.name||to.img)done.push([i,to])}
   if(!done.length)return;
   await Store.putMany('items',done.map(([i,to])=>({...i,...to})));for(const [i,to] of done)Object.assign(i,to);
   if(typeof invalidate==='function')invalidate();if(typeof renderAll==='function')renderAll();
 }
 window.ferosaLocalPhotos=async rows=>{for(const r of rows){const to=await right(r).catch(()=>null);if(to)r.img=to.img}};   // new stock never gets such an address
 function mount(){
   const box=document.querySelector('#results');let timer;const soon=()=>{clearTimeout(timer);timer=setTimeout(()=>fix().then(fromShop).catch(()=>{}),800)};
   if(box)new MutationObserver(soon).observe(box,{childList:true});
   window.addEventListener('stock-updated',soon);soon();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
