/* The admin says so when something did not work: supplier files, cash payments, order status, order files and the price list.
   On top of the locked storefront and payments parts, so those stay as they are. */
(()=>{
 const ready=()=>typeof inboxReady==='function'&&inboxReady(),why=e=>typeof inboxMsg==='function'?inboxMsg(e):String(e&&e.message||e);
 /* Supplier Catalogues: the reader of the file made by Product Grab was missing, so loading one did nothing. Order lines have their own window */
 if(typeof fgLoad==='function'&&typeof fgRead!=='function')window.fgRead=text=>{let d;try{d=JSON.parse(text)}catch{return []}
  return [].concat(d).filter(x=>x&&x.format==='ferosa-grab'&&Array.isArray(x.items)&&x.kind!=='order').flatMap(x=>x.items.map(i=>({...i,store:i.store||x.store||'PandaHall'})))};
 /* Payments: true when it was recorded. A cash sale that was approved but not recorded stays on the screen until it is read */
 if(typeof payAction==='function'&&typeof PAYS!=='undefined'){
  window.payAction=async(kind,data,btn)=>{if(btn)btn.disabled=true;
   try{const j=await inboxPost(kind,data);if(!j||!j.ok)throw new Error(j&&j.error||'bad');toast('Saved');await payLoad(true);return true}
   catch(e){const amount=e.message==='amount';if(btn)btn.disabled=false;
    if(data&&data.note==='Cash sale approved')alert(`⚠️ ${data.orderNo} is approved, but its payment of ${money(data.amount)} was NOT recorded.\n\n${amount?'It may be paid already, or the amount is more than what is left.':why(e)}\n\nOpen Record a Payment under the order to check it.`);
    else toast('⚠️ '+(amount?'Enter an amount':why(e)));return false}};
  /* the payments list has to be here first, otherwise the sale would be approved without recording the money */
  document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-ocash]');if(!b||PAYS.loaded||!ready())return;
   e.preventDefault();e.stopImmediatePropagation();if(b.disabled)return;b.disabled=true;toast('Loading the payments…');await payLoad(true);b.disabled=false;
   if(!PAYS.loaded)return alert('The payments cannot be reached right now, so this sale was not approved. Try again in a moment.');
   const again=b.isConnected?b:document.querySelector(`[data-ocash="${CSS.escape(b.dataset.ocash)}"]`);if(again)again.click()},true)}
 /* Orders: a new status that did not reach the order system, so the customer does not see it */
 if(typeof orderPush==='function'){const push=orderPush;window.orderPush=async(o,notify)=>{const j=await push(o,notify);
  if((!j||!j.ok)&&!notify&&ready())toast(j&&j.error==='not found'?'Saved here. This order is not in the order system, so the customer cannot see it':'⚠️ Saved here, but the customer cannot see it yet: '+(j&&j.err?why(j.err):'the order system did not accept it'));return j}}
 if(typeof importOrderFiles==='function'&&typeof extractOrders==='function')window.importOrderFiles=async files=>{const all=[],bad=[];
  for(const f of files)try{all.push(...extractOrders(await f.text()))}catch(e){console.warn('[orders]',f.name,e);bad.push(f.name)}
  addOrders(all,'that file');if(bad.length)alert('These files could not be read:\n'+bad.join('\n'))};
 /* Prices: orders are checked against this list, so an old list matters */
 if(typeof pricesSync==='function'&&typeof inboxPost==='function'){const post=inboxPost;window.inboxPost=async(act,...rest)=>{
  if(act!=='admin.prices')return post(act,...rest);
  try{const j=await post(act,...rest);if(!j||!j.ok)throw new Error(j&&j.error||'not accepted');return j}
  catch(e){console.warn('[prices]',e);toast('⚠️ New prices did not reach the order system. It tries again the next time the admin opens');throw e}}}
})();
