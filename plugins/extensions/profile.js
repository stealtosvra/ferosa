(()=>{
 function install(){
  const get=id=>document.getElementById(id),name=get('profName'),email=get('profEmail'),button=get('profSave');
  if(!name||!email||!button)return;
  for(const [field,type,size] of [[name,'name',120],[email,'email',254]]){
   field.disabled=false;field.readOnly=false;field.autocomplete=type;field.maxLength=size;field.required=false;
  }
  email.type='email';
  for(const pre of ['ship','bill']){
   const old=get(pre+'Region');if(!old)continue;
   const input=document.createElement('input');
   input.id=old.id;input.type='text';input.className=old.className;input.maxLength=120;
   input.placeholder='Type your area';input.autocomplete=(pre==='ship'?'shipping':'billing')+' address-level1';
   input.value=ACCT.data?.customer?.[pre==='ship'?'shipping':'billing']?.region??old.value;
   input.oninput=()=>{ACCT.addrTouched=true};old.replaceWith(input);
  }
  document.querySelectorAll('#acctOv .addrbox [data-req]').forEach(el=>{el.removeAttribute('data-req');el.required=false});
  const original=profFillCore;
  profFillCore=function(){
   if(!ACCT.user||profDirty())return;
   original();
   const contact=ACCT.data?.customer?.contact;
   name.value=contact?.name??ACCT.user.name??'';
   email.value=contact?.email??ACCT.user.email??'';
   profBaseline(true);
  };
  async function save(){
   if(PROF.state==='saving'||!ACCT.user)return;
   const user=ACCT.user,fields=coreFields(),snapshot=new Map(fields.map(el=>[el,fval(el)]));
   const parts=PROFILE_PARTS.filter(p=>p.scope?.()&&profFields(p.scope()).some(changed));
   const payload={phone:get('profPhone').value.trim(),contact:{}};
   if(changed(name))payload.contact.name=name.value.trim();
   if(changed(email))payload.contact.email=email.value.trim();
   if(fields.some(el=>changed(el)&&/^(ship|bill)/.test(el.id))){
    payload.shipping=addrGet('ship');payload.billSame=get('billSame').checked;
    payload.billing=payload.billSame?null:addrGet('bill');
   }
   if(fields.some(el=>changed(el)&&el.closest('#socialFields'))){
    const social={};
    for(const el of document.querySelectorAll('#socialFields [data-social]')){
     const k=el.dataset.social,r=socialParse(k,el.value);
     if(!r.ok){profState('error',r.err);el.focus();return}
     if(r.val)social[k]=r.val;
    }
    social.public=Array.from(document.querySelectorAll('#socialFields [data-socialpub]:checked'),el=>el.dataset.socialpub).filter(k=>social[k]);
    payload.social=social;
   }
   profState('saving');
   try{
    if(fields.some(changed)){
     const j=await acctPost('profile',payload);
     if(user!==ACCT.user)return;
     if(!j?.ok||!j.customer)throw Error('Could not save your profile.');
     user.phone=j.customer.phone;
     try{localStorage.setItem('ferosa-acct',JSON.stringify(user))}catch{}
     if(ACCT.data)ACCT.data.customer=j.customer;
     for(const [el,v] of snapshot)el.dataset.base=v;
     acctFill();
    }
    for(const p of parts){
     const error=p.validate?.();if(error)throw Error(error);
     await p.save();profBaseline(p.scope());
    }
    profState(profDirty()?'dirty':'saved');
   }catch(e){profState('error',profErrText(e))}
  }
  saveProfile=save;button.onclick=save;
  // the account's picture is the Google one; an own photo can only be uploaded while Image Source is Cloudflare, which then keeps it
  const pic=document.createElement('div');pic.id='profPic';pic.style.cssText='display:flex;align-items:center;gap:14px;margin-bottom:14px';name.closest('.profbox').prepend(pic);
  const say=t=>pic.querySelector('.hint').textContent=t;
  const shrink=f=>new Promise((ok,no)=>{
   const i=new Image();i.onerror=()=>no(Error('That file is not a picture.'));
   i.onload=()=>{const n=Math.min(i.naturalWidth,i.naturalHeight),c=document.createElement('canvas'),g=c.getContext('2d');c.width=c.height=256;g.fillStyle='#fff';g.fillRect(0,0,256,256);g.drawImage(i,(i.naturalWidth-n)/2,(i.naturalHeight-n)/2,n,n,0,0,256,256);URL.revokeObjectURL(i.src);ok(c.toDataURL('image/jpeg',.86))};
   i.src=URL.createObjectURL(f);
  });
  async function photo(make){
   say('Saving…');
   try{
    const j=await acctPost('profile',{phone:ACCT.user.phone||'',photo:await make()});
    if(!j?.ok||!j.customer)throw Error(j?.error==='photo-off'?'Uploads are off right now.':'Could not save the picture. Please try again.');
    if(ACCT.data)ACCT.data.customer=j.customer;ACCT.user.picture=j.customer.picture;
    try{localStorage.setItem('ferosa-acct',JSON.stringify(ACCT.user))}catch{}
    renderAcctBtn();renderAcct();
   }catch(e){say(e.message==='signin'?'Please sign in again.':e.message)}
  }
  const draw=()=>{
   const u=ACCT.user;if(!u){pic.innerHTML='';return}
   const saved=ACCT.data?.customer?.picture||'',own=/^\/files\//.test(saved),room=!!window.ferosaCloud&&window.ferosaImageSource==='cloudflare';
   if(own&&u.picture!==saved){u.picture=saved;renderAcctBtn();const a=get('acctAv');if(a)a.innerHTML=avatar(u,'aav')}
   pic.innerHTML=`<span class="acct-av" style="width:64px;height:64px;font-size:26px">${avatar(u,'aav')}</span><div><small class="hint">${own?'Your own photo.':'Your picture comes from your Google account.'}</small><div style="display:flex;gap:8px;margin-top:6px">${room?'<label class="btn small">Upload Photo<input type="file" accept="image/*" hidden></label>':''}${own?'<button type="button" class="btn small">Use Google Picture</button>':''}</div></div>`;
   const i=pic.querySelector('.aav'),f=pic.querySelector('input'),b=pic.querySelector('button');if(i)i.style.cssText='width:64px;height:64px';
   if(f)f.onchange=()=>f.files[0]&&photo(()=>shrink(f.files[0]));if(b)b.onclick=()=>photo(()=>'');
  };
  (window.ACCT_RENDER=window.ACCT_RENDER||[]).push(draw);   // every time the account window is drawn
  for(const el of [name,email,get('shipRegion'),get('billRegion')])if(el)el.dataset.base=fval(el);
  profFillCore();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
})();
/* My pre-orders stay small: one line with number, day, status and total. A press opens one, and it stays open while the list is drawn again */
(()=>{
 const start=()=>{const box=document.getElementById('acctOrders');if(!box||box.dataset.small)return;box.dataset.small=1;const open=new Set();
  const st=document.createElement('style');st.textContent=`#acctOrders .acard{padding:0!important;margin:0!important;overflow:hidden}#acctOrders .acard-items b,#acctOrders .acard-items span:last-child{white-space:nowrap}#acctOrders .acard-h{width:100%;box-sizing:border-box;align-items:center;min-height:52px;padding:9px 12px;cursor:pointer;-webkit-tap-highlight-color:transparent}#acctOrders .acard-h>div:first-child{flex:1;min-width:0}#acctOrders .acard-h .po-sum{white-space:nowrap;font-size:14px}#acctOrders .acard-h::after{content:"";width:8px;height:8px;margin:0 3px 4px 2px;flex:none;border:solid var(--muted);border-width:0 2px 2px 0;transform:rotate(45deg);transition:transform .15s}#acctOrders .acard-h[aria-expanded=true]::after{transform:rotate(225deg) translate(-3px,-3px)}#acctOrders .acard-h:focus-visible{outline:2px solid var(--accent-2,#c25e8f);outline-offset:-3px;border-radius:12px}#acctOrders .acard>:not(.acard-h){margin-inline:12px}#acctOrders .acard>:last-child:not(.acard-h){margin-bottom:12px}#acctOrders .acard-h[aria-expanded=false]~*{display:none!important}@media(max-width:700px){#acctOrders .acard-h{display:grid!important;grid-template-columns:minmax(0,1fr) auto auto;gap:3px 10px!important}#acctOrders .acard-h>div:first-child{grid-row:1/3;white-space:nowrap}#acctOrders .acard-h>*{grid-column:2;grid-row:2;justify-self:end}#acctOrders .acard-h>div:first-child{grid-column:1;justify-self:start}#acctOrders .acard-h .po-sum{grid-row:1}#acctOrders .acard-h::after{grid-column:3;grid-row:1/3;align-self:center}}@media(prefers-reduced-motion:reduce){#acctOrders .acard-h::after{transition:none}}`;document.head.append(st);
  const draw=()=>{for(const c of box.querySelectorAll('.acard')){const h=c.querySelector('.acard-h');if(!h||h.hasAttribute('aria-expanded'))continue;const no=(h.querySelector('b')||{}).textContent||'',sum=c.querySelector('.acard-t b'),s=document.createElement('b');
    s.className='po-sum';s.textContent=(c.querySelector('.areply')?'💬 ':'')+(sum?sum.textContent:'');h.append(s);h.setAttribute('role','button');h.tabIndex=0;h.setAttribute('aria-expanded',String(open.has(no)));h.dataset.no=no}};
  const flip=h=>{const on=h.getAttribute('aria-expanded')!=='true';h.setAttribute('aria-expanded',String(on));on?open.add(h.dataset.no):open.delete(h.dataset.no)};
  box.addEventListener('click',e=>{const h=e.target.closest('.acard-h[aria-expanded]');if(h)flip(h)});box.addEventListener('keydown',e=>{const h=e.target;if((e.key==='Enter'||e.key===' ')&&h.matches('.acard-h')){e.preventDefault();flip(h)}});
  /* on a phone the Pre-Orders section itself starts closed when the Account button opens the window (a shop notice still opens it) */
  let shut=false;const fold=()=>{const f=box.closest('[data-apane]').previousElementSibling;if(shut&&ACCT.user&&f&&f.matches('.accountFold')){shut=false;if(ACCT.tab==='orders')f.setAttribute('aria-expanded','false')}};
  document.addEventListener('click',e=>{if(e.target.closest('#acctBtn')){shut=true;setTimeout(fold)}},true);(window.ACCT_RENDER=window.ACCT_RENDER||[]).push(()=>setTimeout(fold));
  new MutationObserver(draw).observe(box,{childList:true});draw()};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
/* An account the shop gave a name of its own shows that name instead of the Google one (the customer terminal, for example). This device keeps it,
   so the Google name does not come back with the next sign-in.
   An order is never sent without the account it belongs to: when the Google sign-in ran out (after about an hour), the cart asks for it and then sends the order */
(()=>{
 const KEY='ferosa-shown',read=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch{return {}}};
 function put(){const u=ACCT.user,n=u&&read()[u.sub];if(n&&u.name!==n){u.name=u.given=n;try{localStorage.setItem('ferosa-acct',JSON.stringify(u))}catch{}}}
 function ask(){
  document.getElementById('signAgain')?.remove();
  const w=document.createElement('div');w.id='signAgain';w.className='overlay';w.style.zIndex=1000000;
  w.innerHTML='<div class="modal" style="max-width:390px"><header><h2>🔑 Sign In to Send</h2><button class="x" type="button" data-close aria-label="Close">×</button></header><div class="content" style="text-align:center;padding:22px 14px"><p style="margin:0 0 16px">Your Google sign-in ran out, so this order was <b>not sent yet</b>. Your cart is safe. Sign in and it sends by itself.</p><div data-gsi style="display:flex;justify-content:center;min-height:44px"></div></div></div>';
  document.body.append(w);
  const end=()=>{document.removeEventListener('ferosa:signin',go);w.classList.remove('open');setTimeout(()=>w.remove(),400)},go=()=>{end();if(acctToken())sendViaInbox()};
  document.addEventListener('ferosa:signin',go);w.addEventListener('click',e=>{if(e.target===w||e.target.closest('[data-close]'))end()});
  requestAnimationFrame(()=>w.classList.add('open'));
  loadGis().then(()=>google.accounts.id.renderButton(w.querySelector('[data-gsi]'),{theme:document.documentElement.dataset.theme==='dark'?'filled_black':'outline',size:'large',shape:'pill',text:'continue_with',width:260})).catch(()=>{w.querySelector('[data-gsi]').textContent='Google sign-in could not load. Check your connection and try again.'});
 }
 const start=()=>{if(typeof acctRefresh!=='function')return;
  const load=acctRefresh,btn=renderAcctBtn,fill=acctFill,draw=renderAcct;
  renderAcctBtn=function(){put();return btn.apply(this,arguments)};acctFill=function(){put();return fill.apply(this,arguments)};renderAcct=function(){put();return draw.apply(this,arguments)};
  acctRefresh=async function(){const r=await load.apply(this,arguments),u=ACCT.user,n=ACCT.data?.customer?.name;
   if(u&&n&&n!==u.name){try{localStorage.setItem(KEY,JSON.stringify({...read(),[u.sub]:n}))}catch{}u.name=u.given=n;renderAcctBtn();acctFill();if(document.getElementById('acctOv')?.classList.contains('open'))renderAcct()}
   return r};
  if(typeof sendViaInbox==='function'){const send=sendViaInbox;let busy=false;
   sendViaInbox=async function(){
    if(busy)return;
    if(ACCT.user&&!acctToken()&&navigator.onLine){busy=true;const b=[document.getElementById('sendInbox'),document.getElementById('sendCash')].filter(Boolean);b.forEach(x=>{x.disabled=true});
     try{await acctFresh()}catch{}finally{busy=false;b.forEach(x=>{x.disabled=false})}
     if(!acctToken()){ask();return}}
    return send.apply(this,arguments)}}
  if(ACCT.user){put();renderAcctBtn()}};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
