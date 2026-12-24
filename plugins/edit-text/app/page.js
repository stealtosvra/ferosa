/* ---------- Edit Text on the pages of their own (departments, terms, privacy, updates, Ferosa Harold): the same saved wording, and the same editor when the owner opens them from the admin ----------
   The wording comes from the copy the shop left in this browser; it is asked for again at most once a day, when the page has nothing else to do. */
(()=>{ const API=window.CFG_URL||'https://script.google.com/macros/s/AKfycbyDF7xMm04FXFf2plYisnUM0gCXYdYCPl_9q1sBfIQuljAYj95S3bhIWwIpmu0tibU2hQ/exec', at='/plugins/edit-text/app/', v='?v=1.0.1', got={};
 const read=k=>{ try{ return JSON.parse(localStorage.getItem(k)||'null'); }catch(_){ return null; } }, idle=f=>'requestIdleCallback' in window?requestIdleCallback(f,{timeout:4000}):setTimeout(f,1500);
 const ET=window.ET={own:(read('ferosa-public')||{}).texts||{},all:true,base:'/'};
 const load=f=>got[f]||(got[f]=new Promise((ok,no)=>{ const s=document.createElement('script'); s.src=at+f+'.js'+v; s.async=false; s.onload=ok; s.onerror=no; document.head.appendChild(s); }));
 const words=()=>Object.keys(ET.own).some(k=>!/^__/.test(k));
 async function fresh(){ if(Date.now()-(+localStorage.getItem('et-asked')||0)<864e5) return; const j=await (await fetch(API+'?action=public')).json(); if(!j||!j.config) return; localStorage.setItem('et-asked',Date.now()); localStorage.setItem('ferosa-public',JSON.stringify(j.config)); ET.own=j.config.texts||{}; if(words()){ await load('paint'); ET.redo(); } }
 async function owner(){ let up=null; try{ up=parent!==self&&parent.MODE==='admin'&&typeof parent.txtSet==='function'?parent:null; }catch(_){} if(!up) return;   // opened inside the admin (Edit Text → Pages): the admin saves, this page never holds a key
  ET.own=Object.assign({},up.txtMerged()); ET.save=ch=>{ for(const n in ch) ch[n]===null?delete ET.own[n]:ET.own[n]=ch[n]; return up.txtSet(ch); };
  await load('paint'); await load('pick'); await load('edit'); await load('links'); ET.redo(); window.editText(true); }
 if(words()) load('paint'); owner().catch(()=>{}); idle(()=>{ fresh().catch(()=>{}); }); })();
