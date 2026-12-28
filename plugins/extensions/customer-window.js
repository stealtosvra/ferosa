/* Customers (Menu → Customers) stays the list it always was. Pressing a customer opens that customer's details in a window of their own:
   the list with a second list and the details squeezed beside it is gone. "← Customers" goes back to the list. */
(()=>{
 if(typeof cusDetail!=='function'||typeof CUS==='undefined'||typeof CL==='undefined')return;
 const $id=x=>document.getElementById(x);
 function build(){
  const old=$id('cusDetail'),from=$id('cusOv');if(!old||!from||$id('cusOneOv'))return;
  CL.view='list';from.querySelector('.cus-views')?.remove();   // one view, so nothing to switch
  const w=document.createElement('div');w.className='overlay';w.id='cusOneOv';
  w.innerHTML='<div class="modal xl"><header><h2>👤 Customer Details</h2><button class="x" type="button" data-close aria-label="Close">×</button></header><div class="content"></div></div>';
  w.querySelector('.content').append(old);from.after(w);
  const css=document.createElement('style');css.textContent='html body #cusOneOv .content .cd-h>div:not(#x){border:0;background:none;padding:0;margin:0}#cusOneOv .cus-detail{border:0;padding:0;max-height:none;overflow:visible}#cusTable [data-clkey]{cursor:pointer}#cusTable [data-clkey]:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}';document.head.append(css);
  w.addEventListener('click',press);
  new MutationObserver(()=>from.querySelectorAll('[data-clkey]:not([tabindex])').forEach(r=>{r.tabIndex=0})).observe($id('cusTable'),{childList:true});
 }
 const chosen=()=>CUS.list.find(c=>custKey(c)===CUS.sel);
 function open(key){CUS.sel=key;const c=chosen();if(!c)return;build();cusDetail(c);openOv('#cusOneOv');$id('cusOneOv').querySelector('.modal').scrollTop=0}
 // the first listener on the page, so the old "change the view" never runs
 addEventListener('click',e=>{const r=e.target.closest?.('#cusTable [data-clkey]');if(!r||document.documentElement.classList.contains('arr-on'))return;e.stopImmediatePropagation();open(r.dataset.clkey)},true);
 addEventListener('keydown',e=>{const r=e.key==='Enter'&&e.target.closest?.('#cusTable [data-clkey]');if(r&&e.target===r){e.preventDefault();open(r.dataset.clkey)}},true);
 async function press(e){
  if(e.target.closest('[data-close]')||e.target.id==='cusOneOv'){closeOv('#cusOneOv');return}
  const o=e.target.closest('[data-cusorder]'),q=e.target.closest('[data-cusreq]'),cc=e.target.closest('[data-cdcredit]');
  if(o){closeOv('#cusOneOv');closeOv('#cusOv');O.q=o.dataset.cusorder;O.status='all';openOrders();$id('oSearch').value=O.q;renderOrders();return}
  if(q){closeOv('#cusOneOv');closeOv('#cusOv');reqOpen(q.dataset.cusreq);return}
  if(!cc)return;
  const t=$id('cdCrType').value,a=Math.abs(+$id('cdCrAmt').value||0),say=s=>{const m=$id('cdCrMsg');if(m)m.textContent=s};
  if(!a)return say('Enter an amount.');
  if(cc.disabled)return;cc.disabled=true;say('Saving…');
  try{
   const j=await inboxPost('admin.credit',{sub:cc.dataset.cdcredit,amount:t==='counter'?-a:a,type:t,note:$id('cdCrNote').value.trim()||(t==='counter'?'Used in store':'Added by the shop')});
   if(j&&j.ok){const c=CUS.list.find(x=>x.sub===cc.dataset.cdcredit);if(c)c.credit=j.balance;toast(`Saved. Balance now ${money(j.balance)}`);cusDraw();if(c&&custKey(c)===CUS.sel)cusDetail(c)}
   else say(j&&j.error==='balance'?"⚠️ They don't have that much credit.":'⚠️ Not saved.');
  }catch(err){say('⚠️ '+inboxMsg(err))}finally{cc.disabled=false}
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',build,{once:true});else build();
})();
/* The orders kept on this device follow the name the order system gives an account: an account the shop renamed changes on its older orders too */
(()=>{
 if(typeof addOrders!=='function')return;const add=addOrders;
 addOrders=function(list,from,inbox){
  if(inbox&&Array.isArray(list))for(const n of list){
   const o=orders.find(x=>x.no===n.no);if(!o)continue;
   if(n.customer.name&&o.customer.name!==n.customer.name)o.customer.name=n.customer.name;
   if(n.account&&o.account&&o.account.sub===n.account.sub)o.account.name=n.account.name;
  }
  return add.apply(this,arguments);
 };
})();
