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