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
  for(const el of [name,email,get('shipRegion'),get('billRegion')])if(el)el.dataset.base=fval(el);
  profFillCore();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
})();