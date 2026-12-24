/* The Cart button of the admin: one press opens the cart right under the button and above every window, also on a phone. It knows products
   that were put in on the shop page, shows what it cannot find, and closes with ×, Escape or a press outside. */
(()=>{
 if(typeof acDraw!=='function'||typeof acLoad!=='function')return;   // the "Cart in the Admin" part is switched off
 const $id=x=>document.getElementById(x),cur=()=>settings.currency||'',KEY='ferosa-cart';
 const find=c=>items.find(i=>i.id===c.id)||(c.pid&&items.find(i=>i.pid===c.pid));   // the shop and the admin can know the same product by another inner number
 window.acLoad=()=>{let l=[];try{l=JSON.parse(localStorage.getItem(KEY)||'[]')}catch{}cart=Array.isArray(l)?l.filter(c=>c&&(c.id||c.pid)&&+c.qty>0).map(c=>({...c,qty:+c.qty})):[]};
 window.acDraw=()=>{
  const box=$id('acBox');if(!box||box.hidden)return;let total=0;
  const lines=cart.map((c,k)=>{
   const it=find(c),p=it?acPrice(it):0;total+=p*c.qty;
   const name=it?`<b>${esc(it.name)}</b>${c.opt?` <small>${esc(c.opt)}</small>`:''}<small>${esc(typeof shopNo==='function'?shopNo(it):it.pid||'')} · ${cur()}${p.toFixed(2)}</small>`:`<b>${esc(c.pid||c.id)}</b><small>Not in the catalogue any more</small>`;
   return `<div class="ac-line"><span>${name}</span><span class="ac-q"><button class="btn small" type="button" data-acq="${k}" data-d="-1" aria-label="One less">−</button><b>${c.qty}</b><button class="btn small" type="button" data-acq="${k}" data-d="1" aria-label="One more">＋</button></span><b>${cur()}${(p*c.qty).toFixed(2)}</b></div>`;
  }).join('');
  box.innerHTML=`<div class="ac-h"><b>🛒 Cart</b><button class="x" type="button" data-acx aria-label="Close">×</button></div>${lines||'<p class="hint">The cart is empty. Use ＋ Cart on any product.</p>'}`+
   (cart.length?`<div class="ac-tot"><span>Total</span><b>${cur()}${total.toFixed(2)}</b></div><div class="ac-btns"><button class="btn" type="button" data-acclear>Clear</button><a class="btn primary" href="./#opencart" target="_blank" rel="noopener">Check Out on the Shop ↗</a></div>`:'');
 };
 let open=false,since=0;   // open: what the owner sees (a box that fades out is still there for a moment)
 function place(){
  const box=$id('acBox'),b=$id('acBtn');if(!box||!b||!open)return;
  const r=b.getBoundingClientRect(),seen=r.bottom>0&&r.top<innerHeight-160,top=seen?r.bottom+8:12,w=Math.min(420,innerWidth-16);
  for(const [k,v] of Object.entries({top:top+'px',width:w+'px',left:Math.max(8,Math.min(r.right-w,innerWidth-w-8))+'px',right:'auto','max-height':innerHeight-top-12+'px','z-index':'100000'}))box.style.setProperty(k,v,'important');
 }
 const shut=()=>{open=false;const box=$id('acBox');if(box)box.hidden=true;$id('acBtn')?.setAttribute('aria-expanded','false')};
 function press(){
  if(!$id('acBox')&&typeof acInit==='function')acInit();
  const box=$id('acBox');if(!box)return;
  if(open&&!box.hidden){if(performance.now()-since>450)shut();return}   // a double press opens it, it doesn't close it again
  acLoad();acBadge();box.hidden=true;box.hidden=false;open=true;since=performance.now();   // off and on again: that also stops a fade that is still running
  $id('acBtn').setAttribute('aria-expanded','true');acDraw();place();
 }
 addEventListener('click',e=>{if(e.target.closest?.('#acBox [data-acx]'))open=false;const b=e.target.closest?.('#acBtn');if(!b||document.documentElement.classList.contains('arr-on'))return;e.preventDefault();e.stopImmediatePropagation();press()},true);
 addEventListener('pointerdown',e=>{if(open&&!e.target.closest?.('#acBox,#acBtn,[data-addcart]'))shut()},true);
 addEventListener('keydown',e=>{if(e.key==='Escape'&&open){e.stopImmediatePropagation();shut()}},true);
 addEventListener('resize',place);addEventListener('scroll',place,{passive:true});
 setTimeout(()=>{acLoad();if($id('acBtn'))acBadge()},900);
})();
