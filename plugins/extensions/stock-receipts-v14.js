(()=>{
 const admin=location.pathname.endsWith('/admin.html')||!!document.querySelector('#shipBody');
 let records=[],busy=false,lastItems,stamp='';
 const q=s=>document.querySelector(s);
 const norm=v=>String(v||'').trim().toLowerCase();
 function multiPack(i){
   const label=String(i.perUnit||i.packSize||'');
   const count=label.match(/\b(\d+)\s*(spool|roll|reel|bobbin|coil|skein|strand|hank|ball|tube|bottle|card|packet)s?\b/i);
   if(!count||/[.\d]$/.test(label.slice(0,count.index))||+count[1]<2||/\bper\s+(?:pack|card|box)\b/i.test(label.slice(count.index+count[0].length)))return null;
   return count;
 }
 function piecePackCount(i){
   return String(i.name||'').match(/\b(\d+)\s*\/\s*(?:tube|bdle|bundle)\b/i)?.[1];
 }
 function details(i){
   if(+piecePackCount(i)>1)return {unit:'piece',perUnit:'1 Piece'};
   const m=multiPack(i);
   if(!m||+m[1]<2)return {unit:i.unit||'piece',perUnit:i.perUnit||''};
   const length=String(i.perUnit||i.packSize).match(/[\d.]+\s*(?:yards?|yds?|met(?:er|re)s?|m|feet|ft)\b/i);
   const each=String(i.perUnit||i.packSize).match(/\(([^()]+?)\s+each\)/i);
   return {unit:m[2].toLowerCase(),perUnit:each?.[1]||length?.[0]||''};
 }
 function pack(i){
   const match=[i.bundle,i.unit,i.perUnit,i.soldIn,i.packSize].join(' ').match(/\b(?:bundles?|packs?|sets?|lots?)\s+of\s+(\d+)/i);
   const box=/^spools?$/i.test(i.unit||'')&&String(i.name||'').match(/\b(\d+)\s*\/\s*(?:BX|BOX)\b/i);
   const count=Number(i.receiptPack>1?i.receiptPack:+i.bundle>1?i.bundle:match?.[1]||multiPack(i)?.[1]||box?.[1]||piecePackCount(i)||1);
   return Number.isSafeInteger(count)&&count>0?count:1;
 }
 // pictures saved as img/<code>.webp (a folder that is gone) get the supplier's own address before anything is drawn
 const pictures=rows=>Promise.all(rows.map(async r=>{if(/img\/[a-f0-9]{32}\.webp/i.test(r.img||'')&&window.ferosaPicOf)r.img=await ferosaPicOf(r.img,r.sku).catch(()=>'')||r.img}));
 const same=(a,b)=>String(a??'')===String(b??'');   // no number of pieces: '' in the order system's answer, left out in the page. The same thing, so no reason to draw the shop again
 const versions=new Map();
 let removedIds=[];
 // the page brings the latest stock along (.github/now.mjs): it is in the list from the first drawing on, and the order system's answer corrects it
 if(window.ferosaNow&&!admin)setTimeout(()=>{if(!ferosaNow.ready){ferosaNow.ready=1;if(typeof finishLoad==='function'&&finishLoad.ran)renderAll()}});
 let early=!admin&&window.ferosaNow&&Array.isArray(ferosaNow.stock)?ferosaNow.stock:null;
 if(early)records=early.map(r=>({...r}));
 if(early&&typeof renderAll==='function'){
   // before every drawing, not only the first: loading the list can bring back something that is sold, and the order system may answer at any moment. Then one drawing is always enough
   const plain=renderAll;
   renderAll=function(){if(typeof items!=='undefined'&&items.length&&typeof myRoot==='function'&&myRoot()){try{if(merge().length||removedIds.length)invalidate();removedIds.length=0;lastItems=items;stamp=items.length}catch(e){console.warn('[stock]',e)}}return plain.apply(this,arguments)};
 }
 function gone(now){   // no longer in stock at all: out of the list again
   if(!early)return;const live=new Set(now.map(r=>r.pid));
   for(const r of early)if(!live.has(r.pid)&&!r.removed){const at=items.findIndex(i=>i.pid===r.pid&&i.stockStamp===r.at);if(at>=0){removedIds.push(items[at].id);items.splice(at,1)}}
   early=null;
 }
 function merge(reset=false){
   if(!records.length||typeof items==='undefined'||typeof myRoot!=='function'||!myRoot())return [];
   const index=new Map(items.map(i=>[i.pid,i])),changed=[];
   for(const r of records){
     let it=index.get(r.pid)||items.find(i=>i.id===r.id);
     if((versions.get(r.pid)||0)>r.at)continue;
     versions.set(r.pid,r.at);
     if(r.removed){
       if(it){items.splice(items.indexOf(it),1);removedIds.push(it.id);index.delete(r.pid)}
       continue;
     }
     if(!reset&&(!r.pack||(+it?.bundle<=1&&it?.receiptPack===r.pack))&&it?.stockStamp===r.at&&+it.price===+r.price&&same(it.qty,r.qty)&&it.name===r.name&&(!admin||!r.catalogEdit||it.privateStamp===r.at))continue;
     if(r.catalogEdit&&!r.pack){
       let parent=null;
       for(const c of r.categoryPath||[]){
         if(!c.id||!c.name)continue;
         if(!cats.some(k=>k.id===c.id))cats.push({id:c.id,name:c.name,parent});
         parent=c.id;
       }
       if(!it){it={id:r.id,pid:r.pid,created:r.at};items.push(it);index.set(r.pid,it)}
       const localId=it.id;
       Object.assign(it,r,{id:localId,stockStamp:r.at,updated:r.at});
       if(admin&&r.privateStamp)it.privateStamp=r.at;
       changed.push(it);continue;
     }
     if(admin&&it&&r.privateStamp)Object.assign(it,r,{id:it.id});
     if(!it){
       it={id:r.id,pid:r.pid,sku:r.sku,name:r.name,tags:[],created:r.at,catId:myRoot().id};
       items.push(it);index.set(it.pid,it);
     }
     if(r.pack>1&&multiPack(it))Object.assign(it,details(it));
     if(!isInStore(it)){it.fromCatId=it.catId;it.catId=myRoot().id}
     for(const field of ['img','name','sku','color','shape','size','hole','finish','type','brand','material','dims','origin','description'])if(typeof r[field]==='string'&&(field!=='img'||r.img))it[field]=r[field];
     if(r.catId&&catById(r.catId)&&descendantIds(myRoot().id).includes(r.catId))it.catId=r.catId;
     Object.assign(it,{price:r.price,qty:r.qty,mine:true,bundle:1,unit:r.unit||it.unit||'piece',perUnit:r.perUnit||it.perUnit||'',lowAt:1,receiptPack:r.pack,stockStamp:r.at,updated:r.at});
     changed.push(it);
   }
   if(changed.length||removedIds.length){
     if(typeof ferosaStop==='function')ferosaStop();
     if(typeof ferosaCatalogRows==='function')ferosaCatalogRows.data=null;
     invalidate();
   }
   return changed;
 }
 async function refresh(force=false){
   if(busy||(!force&&document.hidden))return;
   busy=true;
   try{
     const result=await Backend.get({action:'webStock'},{timeout:30000});
     if(!result?.ok||!Array.isArray(result.items))throw Error('Shared stock unavailable');
     if(admin&&settings.adminKey&&result.items.some(i=>i.catalogEdit)){
       const privateData=await inboxPost('admin.productChanges',{});
       if(privateData?.ok){
         const edits=new Map(privateData.items.map(i=>[i.pid,i]));
         for(const r of result.items){
           const d=edits.get(r.pid);
           if(d&&d.at===r.at)Object.assign(r,d,{privateStamp:r.at});
         }
       }
     }
     await pictures(result.items);
     records=result.items;gone(records);
     const changed=merge(),deleted=removedIds.splice(0);
     if(admin&&deleted.length)await Store.delMany('items',deleted);
     if(admin&&changed.length)await Store.putMany('items',changed);
     if(changed.length||deleted.length){if(!admin){renderAll.first=0;if(finishLoad.ran)try{performance.mark('ferosa-stock '+changed.map(i=>i.pid).concat(deleted).slice(0,5).join(' '))}catch(e){}}renderAll();if(typeof viewing!=='undefined'&&viewing&&q('#viewOv.open')&&changed.some(i=>i.id===viewing.id))openView(viewing.id);window.dispatchEvent(new Event('stock-updated'))}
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
     const source={...g,...l,...i,perUnit:i.perUnit||l.perUnit||g.perUnit||l.packSize||g.packSize||'',bundle:+i.bundle>1?i.bundle:l.bundle||g.bundle||i.bundle};
     const supplierPack=i.supplierPack||(i.pid==='FB-3D2V4C'&&+i.price===90?3:0);
     const size=supplierPack||pack(source),rawPrice=g.shop?Number(g.shop)/((supplierPack||i.receiptPack>1)&&+g.shop===+i.price?1:size):i.price==null||i.price===''?'':Number(i.price)/(supplierPack||i.receiptPack>1?1:size);
     const price=size>1&&+rawPrice>0?roundShopPrice(+rawPrice):rawPrice;
     if(price!==''&&(!Number.isFinite(price)||price<0))throw Error('Check the price for '+i.name);
     return {id:i.id,pid:i.pid,sku:i.sku||'',name:i.name,catId:i.catId||'',pack:size,...details(source),
       base:Math.max(0,Number(i.qty)||0)*(supplierPack||i.receiptPack>1?1:size),price:price===''?'':price.toFixed(2),img:i.img||g.img||''};
   });
 }
 async function receive(card){
   const x=SHIP.list.find(s=>s.id===card.dataset.shid);
   if(!x||SHIP.busy)return;
   const msg=card.querySelector('.shc-msg');
   SHIP.busy=true;
   try{
     {
       const prior=x.status==='received';
       const stock=draft(x);
       if(prior&&SHIP.receipts[x.id]){
         const totals=new Map();
         stock.forEach((d,k)=>totals.set(d.pid,(totals.get(d.pid)||0)+Number(x.lines[k].qty)*d.pack));
         for(const d of stock)d.base=Math.max(0,d.base-totals.get(d.pid));
       }
       const units=stock.reduce((sum,d,k)=>sum+x.lines[k].qty*d.pack,0);
       const examples=stock.filter(d=>d.pack>1).slice(0,5).map(d=>d.name+' · '+d.pack+' per bundle · $'+d.price+' each');
       if(!confirm([prior?'Sync this receipt to In-Store Stock? Already published receipts will not be counted twice.':'Mark received and add '+units+' individual units to In-Store Stock?',...examples].join('\n')))return;
       msg.textContent='Updating webstore…';
       if(window.ferosaLocalPhotos)await window.ferosaLocalPhotos(stock);
       const r=await inboxPost('admin.shipReceive',{id:x.id,receipt:prior?x.receipt:'RC-'+uid(),stock});
       if(!r?.ok)throw Error('Receipt failed. Refresh shipments before retrying.');
       Object.assign(x,r.shipment||{status:'received',receipt:r.receipt});
       if(r.config){ACCT.cfg=r.config;settings.shipment=r.config.shipment;renderShip()}
     }
     while(busy)await new Promise(resolve=>setTimeout(resolve,100));
     await refresh(true);
     if(!stockPublished(x))throw Error('No matching shared stock record');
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
     shipDraw();toast('In-Store Stock confirmed on webstore');
   }catch(e){if(e.message==='Order already received'){msg.textContent=e.message;return}
     msg.textContent=x.status==='received'?'Shared stock not confirmed. Retry Add to In-Store Stock.':'Could not update stock. Refresh shipments before retrying.'}
   finally{SHIP.busy=false}
 }
 function stockPublished(x){
   return x.lines.length>0&&x.lines.every(l=>{
     const i=shipMatch(l);
     return records.some(r=>r.pid===i?.pid||r.id===l.itemId||r.pid===l.pid||(l.sku&&norm(r.sku)===norm(l.sku)));
   });
 }
 function start(){
   if(typeof items==='undefined'||typeof Backend==='undefined')return;
   function applyUnit(item){
     if(item?.pid==='FB-3D2V4C'&&!item.receiptPack&&+item.bundle===3&&+item.price===270){
       Object.assign(item,{supplierPack:3,bundle:1,price:'90.00'});
     }
     if(!item)return;
     const row=records.find(r=>r.pack>1&&!r.removed&&(r.pid===item.pid||r.id===item.id));
     if(row){
       const d=details(item);
       Object.assign(item,{bundle:1,receiptPack:row.pack,price:row.price,qty:row.qty,unit:row.unit||d.unit,perUnit:row.perUnit||d.perUnit});
     }else if(pack(item)>1&&isInStore(item)){
       const count=pack(item);
       if(!(item.receiptPack>1)){
         if(+item.price>0)item.price=roundShopPrice(+item.price/count).toFixed(2);
         if(+item.qty>0)item.qty*=count;
       }
       Object.assign(item,details(item),{bundle:1,receiptPack:count});
     }
   }
   if(typeof priceHtml==='function'){
     const formatPrice=priceHtml;
     priceHtml=function(item,...args){
       applyUnit(item);
       return formatPrice.call(this,item,...args);
     };
     const root=q('#results');
     if(root){
       const template=document.createElement('template');
       let pending=false;
       function syncCards(){
         pending=false;
         const cards=root.querySelectorAll('.item[data-id] .pricewrap');
         if(!cards.length)return;
         const visible=new Map();
         for(const el of cards)visible.set(el.closest('[data-id]').dataset.id,el);
         for(const item of items){
           const el=visible.get(item.id);
           if(!el)continue;
           template.innerHTML=priceHtml(item,true);
           if(el.innerHTML!==template.innerHTML)el.replaceChildren(template.content.cloneNode(true));
           visible.delete(item.id);
           if(!visible.size)break;
         }
       }
       function queueCards(){
         if(!pending){pending=true;requestAnimationFrame(syncCards)}
       }
       new MutationObserver(changes=>{
         if(changes.some(c=>!c.target.closest?.('.pricewrap')&&c.addedNodes.length))queueCards();
       }).observe(root,{childList:true,subtree:true});
       window.addEventListener('stock-updated',queueCards);
       window.addEventListener('ferosa-config-ready',queueCards);
       queueCards();
     }
   }
   if(typeof filtered==='function'){
     const getRows=filtered;
     filtered=function(...args){
       const rows=getRows.apply(this,args);
       const ids=new Set(records.filter(r=>r.pack>1).map(r=>r.pid));
       for(const item of rows)if(item.pid==="FB-3D2V4C"||ids.has(item.pid)||item.mine||item.receiptPack>1||(+item.bundle>1&&item.qty!==''&&item.qty!=null))applyUnit(item);
       return rows;
     };
   }
   if(typeof openView==='function'){
     const show=openView;
     openView=function(id,...args){
       applyUnit(items.find(t=>t.id===id));
       return show.call(this,id,...args);
     };
   }
   const tagStyle=document.createElement('style');
   tagStyle.textContent='.srctag.st-storecatalog,.srctag.st-storecatalogue{display:none!important}';
   document.head.append(tagStyle);
   const rename=()=>{
     for(const tag of document.querySelectorAll('.srctag,.badge,.pill')){
       if(/^store\s*catalog(?:ue)?$/i.test(tag.textContent.trim()))tag.style.setProperty('display','none','important');
     }
     for(const el of document.querySelectorAll('header *,#aside *,#menuOv *,#pageTitle,.crumbs *,#viewBody .kv>div')){
       if(el.childElementCount)continue;
       if(/^store\s+catalog(?:ue)?$/i.test(el.textContent.trim()))el.textContent='Ferosah';
       if(el.closest('#viewBody .kv')&&/^sold in$/i.test(el.textContent.trim())&&q('#viewBody .pidc')&&records.some(r=>r.pack&&r.pid===q('#viewBody .pidc').textContent.trim())){
         el.hidden=true;if(el.nextElementSibling)el.nextElementSibling.hidden=true;
       }
     }
   };
   rename();
   let scheduled=false;
   const word=/store\s*catalog|sold in/i;
   new MutationObserver(L=>{if(!scheduled&&L.some(m=>[...m.addedNodes].some(n=>word.test(n.textContent||'')))){scheduled=true;requestAnimationFrame(()=>{scheduled=false;rename()})}}).observe(document.body,{childList:true,subtree:true});
   if(admin&&typeof SHIP!=='undefined'){
     const put=Store.put,del=Store.del;
     async function publish(i,removed=false){
       const item=removed?{id:i.id,pid:i.pid,removed:true}:{...i,categoryPath:catPath(i.catId).map(({id,name})=>({id,name}))};
       if(!removed&&window.ferosaLocalPhotos)await window.ferosaLocalPhotos([item]);
       const version=i.stockStamp||0;
       const answer=await inboxPost('admin.productSave',{item,version});
       if(!answer?.ok){
         alert(answer?.error==='conflict'?'Another device changed this product. Reopen it after syncing.':'Product could not be saved to the webstore.');
         setTimeout(()=>refresh(true).catch(()=>{}),100);
         throw Error('Webstore save failed');
       }
       const r=answer.item;
       versions.set(r.pid,r.at);
       records=records.filter(old=>old.pid!==r.pid).concat(r);
       if(!removed)Object.assign(i,{img:r.img,stockStamp:r.at,privateStamp:r.at,bundle:r.bundle??i.bundle});
     }
     Store.put=async function(table,i){
       if(table==='items'&&i?.pid&&!SHIP.busy){
         try{await publish(i)}catch(e){toast('Not saved to webstore');throw e}
       }
       return put.call(this,table,i);
     };
     Store.del=async function(table,id){
       const i=table==='items'&&items.find(row=>row.id===id);
       if(i?.pid)await publish(i,true);
       return del.call(this,table,id);
     };
     const archiveKey='__ferosa_cleared_receipts_v1';
     let expanded=false,cutoff=0;
     async function resetStock(){
       if(SHIP.busy||busy){toast('Stock is syncing. Please retry in a moment.');return}
       busy=true;SHIP.busy=true;
       try{
         const result=await Backend.get({action:'webStock'},{timeout:30000});
         if(!result?.ok||!Array.isArray(result.items))throw Error();
         result.items=result.items.filter(i=>i.pack&&!i.removed);if(!result.items.length){
           alert('No shared stock has been published. Open Received and click Add to In-Store Stock for each receipt. Your device data is unchanged.');
           expanded=true;shipDraw();return;
         }
         if(!myRoot()||!items.length)throw Error();
         if(!confirm('Reset '+result.items.length+' shipment products on this device from the live store? Local changes to these products will be replaced. Other products and receipt history stay intact.'))return;
         await pictures(result.items);
         const allRecords=records;records=result.items;
         const changed=merge(true);records=allRecords;
         await Store.putMany('items',changed);
         renderAll();shipDraw();
         alert(changed.length+' shipment products reloaded from the live store.');
       }catch{alert('Could not complete the stock reset. Reopen Admin before retrying.')}
       finally{busy=false;SHIP.busy=false}
     }
     const menu=document.querySelector('#menuOv .content')||q('#ferosaControlList');
     if(menu){
       const reset=document.createElement('button');reset.type='button';reset.className='btn';reset.textContent='Reset device stock from live store';
       reset.onclick=resetStock;menu.prepend(reset);
     }
     const originalDraw=shipDraw;
     shipDraw=function(){
       if(SHIP.draft)return originalDraw();
       const all=SHIP.list;
       cutoff=Math.max(cutoff,Number(ACCT.cfg?.texts?.[archiveKey])||0);
       const archived=x=>x.status==='received'&&Date.parse(x.received)<=cutoff;
       const hidden=all.filter(archived);
       const visible=all.filter(x=>!archived(x));
       SHIP.list=expanded?all:visible;
       try{originalDraw()}finally{SHIP.list=all}
       const panel=q('#shipBody'),top=panel?.querySelector('.sh-top');
       if(!top)return;
       const addControl=(label,action)=>{
         const b=document.createElement('button');b.type='button';b.className='btn small';b.textContent=label;b.onclick=action;top.append(b);return b;
       };
       addControl('Reset device stock from live store',resetStock);
       const done=visible.filter(x=>x.status==='received'&&Date.parse(x.received)>0);
       addControl('Clear all received shipments',async e=>{
         if(SHIP.busy||!done.length||!confirm('Clear '+done.length+' received shipments from the list? Stock and pending shipments stay unchanged. You can still view cleared receipts.'))return;
         e.currentTarget.disabled=true;
         try{
           const value=Math.max(...done.map(x=>Date.parse(x.received)));
           const result=await inboxPost('admin.config',{texts:{[archiveKey]:String(value)}});
           if(!result?.ok)throw Error();
           cutoff=value;expanded=false;if(result.config)ACCT.cfg=result.config;
           shipDraw();toast('Received shipments cleared');
         }catch{toast('Could not clear shipments');shipDraw()}
       }).disabled=!done.length;
       if(hidden.length)addControl(expanded?'Hide cleared':'Show cleared ('+hidden.length+')',()=>{expanded=!expanded;shipDraw()});
       const history=panel.querySelector('.sh-done');
       if(history)history.open=true;
       for(const card of panel.querySelectorAll('[data-shid]')){
         const x=all.find(i=>i.id===card.dataset.shid);
         if(!x?.lines?.length)continue;
         const buttons=card.querySelector('.reqbtns');if(!buttons)continue;
         const b=buttons.querySelector('[data-shreceive]')||document.createElement('button');
         b.type='button';b.className='btn primary small';b.dataset.shreceive='';
         b.textContent='Add to In-Store Stock';buttons.prepend(b);
         if(x.status==='received'){
           const pill=card.querySelector('.pill');
           if(pill)pill.textContent='Received · '+fmtDay(x.received);
         }
       }
     };
     document.addEventListener('click',e=>{
       const b=e.target.closest('[data-shreceive]');if(!b)return;
       e.preventDefault();e.stopImmediatePropagation();receive(b.closest('[data-shid]'));
     },true);
   }
   const load=()=>window.sharedStockReady=refresh().catch(()=>{});
   const apply=()=>{
     if(!records.length||!items.length)return;
     if(lastItems===items&&stamp===items.length&&records.every(r=>{
       if(!(r.pack>1))return true;
       const it=items.find(i=>i.pid===r.pid||i.id===r.id);
       return it&&it.receiptPack===r.pack&&+it.bundle===1&&+it.price===+r.price&&same(it.qty,r.qty);
     }))return;
     lastItems=items;stamp=items.length;
     const changes=merge(),deleted=removedIds.splice(0);
     if(admin&&deleted.length)Store.delMany('items',deleted).catch(()=>{});
     if(changes.length||deleted.length){if(admin)Store.putMany('items',changes).catch(()=>{});else try{performance.mark('ferosa-stock '+changes.map(i=>i.pid).concat(deleted).slice(0,5).join(' '))}catch(e){}renderAll()}
   };
   const results=q('#results');
   if(results)new MutationObserver(apply).observe(results,{childList:true,subtree:true});
   window.addEventListener("focus",load);load();setInterval(load,30000);document.addEventListener('visibilitychange',load);
   window.addEventListener('ferosa-config-ready',()=>records.length?apply():load());
   if(admin&&typeof openEdit==='function'){
     const edit=openEdit;
     openEdit=function(id,...args){
       const result=edit.call(this,id,...args);
       const single=!!items.find(i=>i.id===id)?.receiptPack;
       for(const el of document.querySelectorAll('#editForm [name=bundle]')){
         const row=el.closest('label');if(row)row.hidden=single;
       }
       return result;
     };
   }
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();