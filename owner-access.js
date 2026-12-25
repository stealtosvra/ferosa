(()=>{/* The order system lives on Cloudflare: calls meant for the old Google address go there, and so do its photos. On Cloudflare itself cloud.js does this */
if(window.ferosaCloud||window.ferosaOrders)return;const old='https://script.google.com/macros/s/AKfycbyDF7xMm04FXFf2plYisnUM0gCXYdYCPl_9q1sBfIQuljAYj95S3bhIWwIpmu0tibU2hQ/exec',HOME='https://ferosa-shop.stealtosvra.workers.dev',go=window.fetch;window.ferosaOrders=HOME;
window.fetch=function(a,b){return typeof a==='string'&&a.startsWith(old)?go.call(window,HOME+'/api'+a.slice(old.length),Object.assign({},b,{credentials:'omit'})):go.call(window,a,b)};
const D=/^https:\/\/(?:drive\.google\.com\/(?:thumbnail\?id=|file\/d\/)|lh3\.googleusercontent\.com\/d\/)([\w-]+)/,fix=e=>{const k=e.tagName==='IMG'?'src':e.tagName==='A'?'href':'',m=k&&D.exec(e.getAttribute(k)||'');if(m)e.setAttribute(k,HOME+'/files/'+m[1])},Q='img[src*="google"],a[href*="google"]';
new MutationObserver(l=>{for(const m of l)if(m.type==='attributes')fix(m.target);else for(const n of m.addedNodes)if(n.nodeType===1){fix(n);if(n.firstElementChild)n.querySelectorAll(Q).forEach(fix)}}).observe(document,{childList:true,subtree:true,attributes:true,attributeFilter:['src','href']})})();
/* Owner sign-in for the admin page and the Updates page; the shop page uses it too when the owner is signed in on this device.
   With Security → Stay Signed In on, one Google sign-in lasts until Sign Out: the order system gives this browser a signing key
   it can use but never read back, and checks a fresh signature on every request. Without it, the Google sign-in lasts 50 minutes. */
(()=>{
 const endpoint='https://script.google.com/macros/s/AKfycbyDF7xMm04FXFf2plYisnUM0gCXYdYCPl_9q1sBfIQuljAYj95S3bhIWwIpmu0tibU2hQ/exec'
 const raw=window.fetch.bind(window),te=new TextEncoder(),TAB='shell-admin-key',FLAG='ferosa-owner'
 let ses=null,keep='',google='',until=0,wrapped=false
 const post=body=>raw(endpoint,{method:'POST',body:JSON.stringify(body),cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'}).then(r=>r.json())
 const store=(mode,fn)=>new Promise((ok,no)=>{
  const o=indexedDB.open(FLAG,1)
  o.onupgradeneeded=()=>o.result.createObjectStore('s');o.onerror=()=>no(o.error)
  o.onsuccess=()=>{const db=o.result,t=db.transaction('s',mode),r=fn(t.objectStore('s'));t.oncomplete=()=>{db.close();ok(r&&r.result)};t.onerror=t.onabort=()=>{db.close();no(t.error)}}
 })
 const save=()=>store('readwrite',s=>s.put(ses,'me')).then(()=>localStorage.setItem(FLAG,'1'))
 const locker=async()=>crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',te.encode(keep)),'AES-GCM',false,['encrypt','decrypt'])
 const isAdmin=()=>/\/admin(\.html)?$/.test(location.pathname)
 function device(){
  const a=navigator.userAgent
  return (/Edg\//.test(a)?'Edge':/OPR\//.test(a)?'Opera':/Firefox\//.test(a)?'Firefox':/Chrome\//.test(a)?'Chrome':/Safari\//.test(a)?'Safari':'Browser')+' on '+
   (/Android/.test(a)?'Android':/iPhone|iPad/.test(a)?'iPhone or iPad':/Windows/.test(a)?'Windows':/Mac/.test(a)?'Mac':/Linux/.test(a)?'Linux':'a computer')
 }
 const S=window.ferosaSession={
  id:()=>ses&&ses.id,who:()=>ses&&ses.who,
  async load(){if(!ses)try{ses=await store('readonly',s=>s.get('me'))||null}catch{ses=null}return ses&&ses.who},
  async proof(){
   if(!ses)return ''
   const text=ses.id+'.'+(Date.now()+(ses.skew||0)),sign=await crypto.subtle.sign('HMAC',ses.key,te.encode(text))
   return 'fs1.'+text+'.'+btoa(String.fromCharCode(...new Uint8Array(sign))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
  },
  async keep(key){   // keeps the admin unlocked on this device; useless once the order system ends the sign-in
   if(!ses||!keep||!key)return
   const iv=crypto.getRandomValues(new Uint8Array(12))
   try{ses.lock={iv,ct:await crypto.subtle.encrypt({name:'AES-GCM',iv},await locker(),te.encode(key))};await save()}catch{}
  },
  async drop(){ses=null;keep='';try{sessionStorage.removeItem(TAB);sessionStorage.removeItem('shell-ak');localStorage.removeItem(FLAG);await store('readwrite',s=>s.delete('me'))}catch{}},
  async end(){const p=await S.proof();await S.drop();if(p)await post({action:'adminLogin',ownerProof:p,end:true}).catch(()=>{})}
 }
 async function resume(){   // signs in with this device's saved sign-in; false when there is none or it was ended
  if(!await S.load())return false
  for(let i=0;i<2;i++){
   const r=await post({action:'adminLogin',ownerProof:await S.proof()}),skew=r.now?r.now-Date.now():0,moved=Math.abs(skew-(ses.skew||0))>60000
   if(moved)ses.skew=skew
   if(r.ok){
    keep=r.keep||'';window.ferosaSec=r.sec
    if(moved)await save().catch(()=>{})
    if(isAdmin()&&ses.lock&&keep)try{sessionStorage.setItem(TAB,new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:ses.lock.iv},await locker(),ses.lock.ct)))}catch{}
    return true
   }
   if(r.error)throw Error(r.error)   // busy or a problem on its side: keep the saved sign-in
   if(!moved)break
  }
  await S.drop();return false
 }
 window.ferosaOwner=async function(start){
  if(top!==self)return
  const box=document.createElement('dialog')
  box.style.cssText='padding:26px;background:#fcfaf8;color:#33242e;border:1px solid #e7dfe2;border-radius:15px;font:16px system-ui;max-width:92vw'
  box.innerHTML='<strong>Ferosah · Admin</strong><p role="status">Signing you in…</p><div></div>'
  document.body.append(box);box.oncancel=e=>e.preventDefault();box.showModal()
  const msg=box.querySelector('p')
  let started=false
  function done(){
   box.close();box.remove()
   if(started)return
   started=true
   if(isAdmin())try{if(!localStorage.getItem('ferosa-encrypted-catalogue-v1'))localStorage.removeItem('ferosa-drive-backup')}catch{}
   start()
  }
  async function login(response){
   msg.textContent='Checking account…'
   let r
   try{r=await post({action:'adminLogin',ownerProof:response.credential,device:device()})}catch{msg.textContent='Sign-in unavailable. Please retry.';return}
   if(!r.ok){msg.textContent='Use the authorized owner account.';return}
   google=response.credential;until=Date.now()+50*60000;keep=r.keep||'';window.ferosaSec=r.sec
   if(r.session)try{
    ses={id:r.session.id,who:r.session.who,skew:r.now-Date.now(),key:await crypto.subtle.importKey('raw',te.encode(r.session.k),{name:'HMAC',hash:'SHA-256'},false,['sign'])}
    await save()
   }catch{ses=null}
   done()
  }
  wrap()
  try{if(await resume()){done();return}}catch{msg.textContent='The order system did not answer. Refresh to retry.';return}
  msg.textContent='Loading secure sign-in…'
  try{
   const cfg=await raw(endpoint+'?action=ownerClient',{cache:'no-store',credentials:'omit'}).then(r=>r.json())
   if(!cfg.clientId)throw Error()
   if(!window.google?.accounts?.id)await new Promise((ok,fail)=>{const tag=document.createElement('script');tag.src='https://accounts.google.com/gsi/client';tag.onload=ok;tag.onerror=fail;document.head.append(tag)})
   google_().initialize({client_id:cfg.clientId,callback:login,auto_select:false})
   google_().renderButton(box.querySelector('div'),{theme:'outline',size:'large'})
   msg.textContent='Sign in with your owner account.'
  }catch{msg.textContent='Owner sign-in unavailable. Refresh to retry.'}
 }
 const google_=()=>window.google.accounts.id
 function again(){
  if(document.querySelector('#ferosaReauth'))return
  const note=document.createElement('div');note.id='ferosaReauth';document.body.append(note);window.ferosaOwner(()=>note.remove())
 }
 function wrap(){   // every admin request carries the owner's proof, and never puts the key in an address
  if(wrapped)return
  wrapped=true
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
   const saved=await S.proof(),proof=saved||(Date.now()<until?google:'')
   if(!proof){again();throw Error('Sign in again')}
   const reply=await raw(u.href,{...init,method:'POST',body:JSON.stringify({...b,ownerProof:proof}),credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'})
   if(saved&&reply.ok){const text=await reply.clone().text();if(text.length<200&&text.includes('"error":"key"')&&S.id()){until=0;await S.drop();again()}}   // signed out from another device
   if(b.action==='admin.backupSave'&&reply.ok)try{const data=await reply.clone().json();if(data.ok&&data.name?.endsWith('.fsb'))localStorage.setItem('ferosa-encrypted-catalogue-v1','1')}catch{}
   return reply
  }
 }
})()
