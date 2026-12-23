(()=>{
 const admin=location.pathname.endsWith('/admin.html')||!!document.querySelector('#shipBody');
 let records=[],busy=false,lastItems,stamp='';
 const q=s=>document.querySelector(s);
 const norm=v=>String(v||'').trim().toLowerCase();
 function pack(i){
   const match=[i.unit,i.perUnit].join(' ').match(/\bbundles?\s+of\s+(\d+)/i);
   const count=Number(i.receiptPack||(+i.bundle>1?i.bundle:match?.[1]||1));
   return Number.isSafeInteger(count)&&count>0?count:1;
 }
 function merge(){
   if(!records.length||typeof items==='undefined'||typeof myRoot!=='function'||!myRoot())return [];
   const index=new Map(items.map(i=>[i.pid,i])),changed=[];
   for(const r of records){
     let it=index.get(r.pid)||items.find(i=>i.id===r.id);
     if(it?.stockStamp>=r.at&&+it.price===+r.price&&+it.bundle===1)continue;
     if(!it){
       it={id:r.id,pid:r.pid,sku:r.sku,name:r.name,tags:[],created:r.at,catId:myRoot().id};
       items.push(it);index.set(it.pid,it);
     }
     if(!isInStore(it)){it.fromCatId=it.catId;it.catId=myRoot().id}
     for(const field of ['img','name','sku','color','shape','size','hole','finish','type','brand','material','dims','origin','description'])if(typeof r[field]==='string'&&(field!=='img'||r.img))it[field]=r[field];
     if(r.catId&&catById(r.catId)&&descendantIds(myRoot().id).includes(r.catId))it.catId=r.catId;
     Object.assign(it,{price:r.price,qty:r.qty,mine:true,bundle:1,unit:r.unit||it.unit||'piece',perUnit:r.perUnit||it.perUnit||'',lowAt:1,receiptPack:r.pack,stockStamp:r.at,updated:r.at});
     changed.push(it);
   }
   if(changed.length)invalidate();
   return changed;
 }
 async function refresh(force=false){
   if(busy||(!force&&document.hidden))return;
   busy=true;
   try{
     const result=await Backend.get({action:'webStock'},{timeout:30000});
     if(!result?.ok||!Array.isArray(result.items))throw Error('Shared stock unavailable');
     records=result.items;
     const changed=merge();
     if(admin&&changed.length)await Store.putMany('items',changed);
     if(changed.length){renderAll();window.dispatchEvent(new Event('stock-updated'))}
   }finally{busy=false}
 }
 function draft(x){
   const created=new Map(),taken=new Set(items.map(i=>i.pid));
   return x.lines.map((l,n)=>{
     const g=l.g||{},key=norm(l.pid||l.sku||g.sup||l.name)||String(n);
     let i=shipMatch(l)||created.get(key);
     if(!i&&g.sup)i=items.find(t=>t.supPid&&norm(t.supPid)===norm(g.sup));
     if(!i){
       const pid=l.pid&&!taken.has(l.pid)?l.pid:genPid(taken);taken.add(pid);
       i={id:'p-'+pid,pid,sku:l.sku||'',name:l.name||l.sku||pid,img:g.img||'',price:'',qty:0};
       created.set(key,i);
     }
     if(x.status!=='received'&&g.orderNo&&typeof moKey==='function'&&(i.orders||[]).includes(moKey({store:g.store,orderNo:g.orderNo})))throw Error('Order already received');
     const size=pack(i),price=g.shop?Number(g.shop)/size:i.price==null||i.price===''?'':Number(i.price)/(i.receiptPack?1:size);
     if(price!==''&&(!Number.isFinite(price)||price<0))throw Error('Check the price for '+i.name);
     return {id:i.id,pid:i.pid,sku:i.sku||'',name:i.name,catId:i.catId||'',pack:size,unit:i.unit||"piece",
       base:Math.max(0,Number(i.qty)||0)*(i.receiptPack?1:size),price:price===''?'':price.toFixed(2),img:i.img||g.img||''};
   });
 }
 async function receive(card){
   const x=SHIP.list.find(s=>s.id===card.dataset.shid);
   if(!x||SHIP.busy)return;
   const msg=card.querySelector('.shc-msg');
   SHIP.busy=true;
   try{
     if(x.status!=='received'){
       const stock=draft(x);
       const units=stock.reduce((sum,d,k)=>sum+x.lines[k].qty*d.pack,0);
       if(!confirm('Receive shipment and add '+units+' individual units to the webstore?'))return;
       msg.textContent='Updating webstore…';
       if(window.ferosaLocalPhotos)await window.ferosaLocalPhotos(stock);
       const r=await inboxPost('admin.shipReceive',{id:x.id,receipt:'RC-'+uid(),stock});
       if(!r?.ok)throw Error('Receipt failed. Refresh shipments before retrying.');
       Object.assign(x,r.shipment||{status:'received',receipt:r.receipt});
       if(r.config){ACCT.cfg=r.config;settings.shipment=r.config.shipment;renderShip()}
     }
     while(busy)await new Promise(resolve=>setTimeout(resolve,100));
     await refresh(true);
     if(!SHIP.receipts[x.id]){
       const groups=new Map();
       for(const l of x.lines){
         const i=shipMatch(l),g=l.g;if(!i||!g)continue;
         const key=typeof moKey==='function'?moKey({store:g.store,orderNo:g.orderNo}):g.store+'#'+g.orderNo;
         if(!groups.has(key))groups.set(key,{store:g.store,orderNo:g.orderNo,orderDate:g.orderDate,shipment:x.id,logged:new Date().toISOString(),lines:[]});
         groups.get(key).lines.push({id:i.id,name:i.name,sku:i.sku,qty:l.qty*pack(i),cost:(+g.cost||0)/pack(i)});
         if(g.cost)i.buyUsd=+g.cost/pack(i);
         if(g.sup)i.supPid=g.sup;
         if(g.url&&!i.srcUrl)i.srcUrl=g.url;
         if(g.orderNo)i.orders=[...new Set([...(i.orders||[]),key])];
         await Store.put('items',i);
       }
       if(groups.size){
         const prior=await Store.getMeta('stockLog',[]);
         if(!prior.some(o=>o.shipment===x.id))await Store.setMeta('stockLog',prior.concat([...groups.values()]));
       }
     }
     const rec={shipment:x.id,receipt:x.receipt,at:Date.now(),lines:x.lines.length,units:x.lines.reduce((sum,l)=>sum+l.qty*pack(shipMatch(l)||{}),0)};
     await Store.setMeta(receiptKey(x.id),rec);SHIP.receipts[x.id]=rec;
     shipDraw();toast('Webstore stock refreshed');
   }catch(e){if(e.message==='Order already received'){msg.textContent=e.message;return}
     msg.textContent=x.status==='received'?'Receipt saved. Refresh webstore stock.':'Could not update stock. Refresh shipments before retrying.'}
   finally{SHIP.busy=false}
 }
 function start(){
   if(typeof items==='undefined'||typeof Backend==='undefined')return;
   const rename=()=>{
     for(const el of document.querySelectorAll('header *,#aside *,#menuOv *,#pageTitle,.crumbs *,#viewBody .kv>div')){
       if(el.childElementCount)continue;
       if(/^store\s+catalog(?:ue)?$/i.test(el.textContent.trim()))el.textContent='Ferosah';
       if(el.closest('#viewBody .kv')&&/^sold in$/i.test(el.textContent.trim())&&q('#viewBody .pidc')&&records.some(r=>r.pid===q('#viewBody .pidc').textContent.trim())){
         el.hidden=true;if(el.nextElementSibling)el.nextElementSibling.hidden=true;
       }
     }
   };
   rename();
   let scheduled=false;
   new MutationObserver(()=>{if(!scheduled){scheduled=true;requestAnimationFrame(()=>{scheduled=false;rename()})}}).observe(document.body,{childList:true,subtree:true});
   if(admin&&typeof SHIP!=='undefined'){
     const put=Store.put;
     Store.put=async function(table,i){
       if(table==='items'&&i?.stockStamp&&typeof editing!=='undefined'&&editing?.id===i.id&&editing!==i){
         const item={};
         for(const k of ['pid','stockStamp','name','sku','color','shape','size','hole','finish','type','brand','material','dims','unit','perUnit','origin','description','catId','price','qty','img'])item[k]=i[k];
         if(String(item.img||'').startsWith('data:'))throw Error('Upload a web image first');
         const result=await inboxPost('admin.stockEdit',{item});
         if(!result?.ok){refresh(true).catch(()=>{});throw Error('Webstore save failed')}
         i.stockStamp=result.item.at;i.bundle=1;
         records=records.filter(r=>r.pid!==i.pid).concat(result.item);
       }
       return put.call(this,table,i);
     };
     async function migrate(){
       if(!items.length||!myRoot()||!settings.adminKey){setTimeout(attempt,2500);return}
       const pending=await inboxPost('admin.stockPending',{});
       if(!pending?.ok||!pending.shipments.length)return;
       await shipReceiptsLoad();
       const applied=new Set();
       for(const x of pending.shipments){
         const stock=draft(x);
         for(const row of stock){
           if(applied.has(row.pid))continue;
           const received=pending.shipments.filter(y=>SHIP.receipts[y.id]).flatMap(y=>y.lines).filter(l=>shipMatch(l)?.pid===row.pid).reduce((sum,l)=>sum+Number(l.qty),0);
           row.base=Math.max(0,row.base-received*row.pack);
           applied.add(row.pid);
         }
         if(window.ferosaLocalPhotos)await window.ferosaLocalPhotos(stock);
         const answer=await inboxPost('admin.shipReceive',{id:x.id,receipt:x.receipt,stock});
         if(!answer?.ok)throw Error('Receipt sync failed');
       }
       while(busy)await new Promise(resolve=>setTimeout(resolve,100));
       await refresh(true);
       toast('Received stock and unit prices synced');
     }
     const attempt=()=>migrate().catch(()=>toast('Could not sync recent shipments. Reopen Admin to retry.'));
     setTimeout(attempt,1800);
     document.addEventListener('click',e=>{
       const b=e.target.closest('[data-shreceive]');if(!b)return;
       e.preventDefault();e.stopImmediatePropagation();receive(b.closest('[data-shid]'));
     },true);
     const panel=q('#shipBody');
     if(panel)new MutationObserver(()=>{
       for(const b of panel.querySelectorAll('.received [data-shreceive]')){
         if(b.textContent!=='Refresh webstore stock')b.textContent='Refresh webstore stock';
       }
       for(const el of panel.querySelectorAll('.received .pill'))if(el.textContent.includes('not yet in stock on this device'))el.textContent=el.textContent.replace('not yet in stock on this device','received');
     }).observe(panel,{childList:true,subtree:true});
   }
   const load=()=>window.sharedStockReady=refresh().catch(()=>{});
   const apply=()=>{
     if(!records.length||!items.length)return;
     if(lastItems===items&&stamp===items.length)return;
     lastItems=items;stamp=items.length;
     const changes=merge();
     if(changes.length){if(admin)Store.putMany('items',changes).catch(()=>{});renderAll()}
   };
   const results=q('#results');
   if(results)new MutationObserver(apply).observe(results,{childList:true,subtree:true});
   load();setInterval(load,45000);document.addEventListener('visibilitychange',load);
   window.addEventListener('ferosa-config-ready',()=>records.length?apply():load());
   if(admin&&typeof openEdit==='function'){
     const edit=openEdit;
     openEdit=function(id,...args){
       const result=edit.call(this,id,...args);
       const single=!!items.find(i=>i.id===id)?.stockStamp;
       for(const el of document.querySelectorAll('#editForm [name=bundle]')){
         const row=el.closest('label');if(row)row.hidden=single;
       }
       return result;
     };
   }
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();