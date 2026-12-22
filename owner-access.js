window.ferosaOwner=async function(start){
 if(top!==self)return
 const endpoint='https://script.google.com/macros/s/AKfycbyDF7xMm04FXFf2plYisnUM0gCXYdYCPl_9q1sBfIQuljAYj95S3bhIWwIpmu0tibU2hQ/exec',raw=window.fetch.bind(window)
 const box=document.createElement('dialog')
 box.style.cssText='padding:26px;background:#fcfaf8;color:#33242e;border:1px solid #e7dfe2;border-radius:15px;font:16px system-ui;max-width:92vw'
 box.innerHTML='<strong>Ferosah · Admin</strong><p role="status">Loading secure sign-in…</p><div></div>'
 document.body.append(box);box.oncancel=e=>e.preventDefault();box.showModal()
 const msg=box.querySelector('p')
 let proof='',until=0,resume=null,started=false
 const post=(body)=>raw(endpoint,{method:'POST',body:JSON.stringify(body),cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'}).then(r=>r.json())
 async function login(response){
  msg.textContent='Checking account…'
  try{
   if(!(await post({action:'adminLogin',ownerProof:response.credential})).ok){msg.textContent='Use the authorized owner account.';return}
   proof=response.credential;until=Date.now()+50*60000
  }catch{msg.textContent='Sign-in unavailable. Please retry.';return}
  box.close();box.remove()
  if(resume){const done=resume;resume=null;done()}if(!started){started=true;
    if(location.pathname.endsWith('/admin.html'))try{
      if(!localStorage.getItem('ferosa-encrypted-catalogue-v1'))localStorage.removeItem('ferosa-drive-backup')
    }catch{}
    start()}
 }
 try{
  const cfg=await raw(endpoint+'?action=ownerClient',{cache:'no-store',credentials:'omit'}).then(r=>r.json())
  if(!cfg.clientId)throw Error()
  await new Promise((ok,fail)=>{const tag=document.createElement('script');tag.src='https://accounts.google.com/gsi/client';tag.onload=ok;tag.onerror=fail;document.head.append(tag)})
  google.accounts.id.initialize({client_id:cfg.clientId,callback:login,auto_select:false})
  google.accounts.id.renderButton(box.querySelector('div'),{theme:'outline',size:'large'})
  msg.textContent='Sign in with your owner account.'
 }catch{msg.textContent='Owner sign-in unavailable. Refresh to retry.';return}
 window.fetch=async function(input,init={}){
  if(input instanceof Request)return raw(input,init)
  const u=new URL(input,location.href)
  if(u.origin!=='https://script.google.com')return raw(input,init)
  let b
  if(u.searchParams.has('key')){
   const key=u.searchParams.get('key');u.searchParams.delete('key')
   const params=Object.fromEntries(u.searchParams)
   for(const k of [...u.searchParams.keys()])if(k!=='store')u.searchParams.delete(k)
   b={action:'admin.read',key,params}
  }else if(typeof init.body==='string'){try{b=JSON.parse(init.body)}catch{}}
  if(!b||(!b.key&&!String(b.action||'').startsWith('admin.')))return raw(input,init)
  if(u.origin+u.pathname!==endpoint)throw Error('Unknown order service')
  if(!proof||Date.now()>=until){
    if(!document.querySelector('#ferosaReauth')){const note=document.createElement('div');note.id='ferosaReauth';document.body.append(note);window.ferosaOwner(()=>note.remove())}
    throw Error('Sign in again')
  }
  const reply=await raw(u.href,{...init,method:'POST',body:JSON.stringify({...b,ownerProof:proof}),credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'})
  if(b.action==='admin.backupSave'&&reply.ok)try{const data=await reply.clone().json();if(data.ok&&data.name?.endsWith('.fsb'))localStorage.setItem('ferosa-encrypted-catalogue-v1','1')}catch{}
  return reply
 }
}