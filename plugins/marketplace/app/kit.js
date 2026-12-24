/* ---------- Marketplace on its own: the few helpers it shares with the Storefront, for a website that runs without it ----------
   Core loads this file first when no site plugin is installed. With the Storefront on, it is never fetched. */
window.SHOP_ALONE=true;
document.head.insertAdjacentHTML('beforeend','<style>#arrivalsNav,.store-news{display:none!important}</style>');   // the shop's own sidebar links have nowhere to go here
const $=s=>document.querySelector(s), esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const ACCT={user:null,cfg:null,data:null};
const Shell={has:id=>SHELL_PLUGINS.some(p=>p.id===id),on:id=>Shell.has(id)&&!(ACCT.cfg&&ACCT.cfg.plugins&&ACCT.cfg.plugins[id]===false)};
function toast(m){ let t=$('#toast'); if(!t){ t=document.createElement('div'); t.id='toast'; t.className='toast'; document.body.appendChild(t); } t.textContent=m; t.classList.add('show'); clearTimeout(toast.t); toast.t=setTimeout(()=>t.classList.remove('show'),2800); }
const Backend={ url:()=>String(window.SHOP_API||''), ready:()=>!!window.SHOP_API,
  async ask(u,init){ const c=new AbortController(), t=setTimeout(()=>c.abort(),25000); try{ const r=await fetch(u,{redirect:'follow',...init,signal:c.signal}); if(!r.ok) throw new Error('http'); return await r.json(); }catch(e){ throw new Error(e.message==='http'?'http':e.name==='AbortError'?'timeout':'network'); }finally{ clearTimeout(t); } },
  get(p){ return this.ready()?this.ask(this.url()+'?'+new URLSearchParams({...p,_:Date.now()})):Promise.reject(new Error('noserver')); },
  post(b){ return this.ready()?this.ask(this.url(),{method:'POST',body:JSON.stringify(b)}):Promise.reject(new Error('noserver')); } };
/* ---- Google sign-in, the same saved sign-in the Storefront uses ---- */
const kitTok=()=>ACCT.user&&ACCT.user.exp*1000>Date.now()+60000?ACCT.user.token:'';
function kitSigned(r){ let p; try{ p=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(r.credential.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)))); }catch(_){ return; }
  ACCT.user={token:r.credential,exp:p.exp,sub:p.sub,email:p.email,name:p.name||p.email,given:p.given_name||'',picture:p.picture||''}; try{ localStorage.setItem('ferosa-acct',JSON.stringify(ACCT.user)); }catch(_){}
  if(kitSigned.wait) kitSigned.wait(); document.dispatchEvent(new CustomEvent('ferosa:signin')); }
function loadGis(){ return loadGis.p||(loadGis.p=new Promise((ok,no)=>{ const go=()=>{ if(!(ACCT.cfg&&ACCT.cfg.clientId)) return no(new Error('gsi')); const s=document.createElement('script'); s.src='https://accounts.google.com/gsi/client'; s.onload=()=>{ google.accounts.id.initialize({client_id:ACCT.cfg.clientId,callback:kitSigned,auto_select:true}); ok(); }; s.onerror=()=>no(new Error('gsi')); document.head.appendChild(s); };
  ACCT.cfg?go():document.addEventListener('ferosa:config',go,{once:true}); }).catch(e=>{ loadGis.p=null; throw e; })); }
async function acctPost(action,extra){ if(!kitTok()&&ACCT.user) try{ await loadGis(); await new Promise(r=>{ kitSigned.wait=r; google.accounts.id.prompt(); setTimeout(r,6000); }); }catch(_){}
  if(!kitTok()) throw new Error('signin'); const bot=await kitBot(action); const j=await Backend.post({action,idToken:kitTok(),...extra,...bot}); if(j&&j.error==='signin') throw new Error('signin'); return j; }
async function kitBot(action){ const c=ACCT.cfg||{}, k=(c.captcha&&c.captcha.site)||c.captcha||''; if(typeof k!=='string'||!k||!Shell.on('bot-protection')) return {};
  if(!window.grecaptcha) await new Promise(r=>{ const s=document.createElement('script'); s.src='https://www.google.com/recaptcha/api.js?render='+encodeURIComponent(k); s.onload=s.onerror=r; document.head.appendChild(s); });
  try{ await new Promise(r=>grecaptcha.ready(r)); return {captcha:await grecaptcha.execute(k,{action:action.replace(/\W/g,'_')})}; }catch(_){ return {}; } }
/* ---- the admin side, without the Storefront's admin ---- */
const settings={orderScript:window.SHOP_API||'',adminKey:window.SHOP_KEY||''};
const openOv=s=>$(s).classList.add('open'), closeOv=s=>$(s).classList.remove('open');
const inboxPost=(action,data)=>Backend.post({action,key:settings.adminKey,...data}).then(j=>{ if(j&&j.error==='key') throw new Error('key'); return j; });
const inboxMsg=e=>e.message==='key'?'Your order system did not accept the key.':e.message==='noserver'?'No order system is set up.':'Couldn\'t reach the order system. Try again.';
document.addEventListener('DOMContentLoaded',()=>{ const pre=$('#preload'); if(pre) pre.classList.add('done'); try{ const u=JSON.parse(localStorage.getItem('ferosa-acct')||'null'); if(u&&u.sub) ACCT.user=u; }catch(_){}
  document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('.overlay').classList.remove('open'));
  Backend.get({action:'public'}).then(j=>{ if(j&&j.config){ ACCT.cfg=j.config; document.dispatchEvent(new CustomEvent('ferosa:config')); } }).catch(()=>{}); });
