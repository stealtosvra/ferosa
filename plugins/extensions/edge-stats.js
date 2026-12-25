/* Statistics reads visits from the Cloudflare counters instead of the slow order system. The first time, the old visit numbers move over, once.
   If the counters do not answer, the order system's numbers show, as before. The admin key itself never leaves: only a fingerprint made for this one use. */
(()=>{ const EDGE='https://ferosa-stats.stealtosvra.workers.dev',hex=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(b=>b.toString(16).padStart(2,'0')).join('');
 const post=async(p,b)=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),4000);try{const r=await fetch(EDGE+p,{method:'POST',body:b,signal:c.signal,credentials:'omit',referrerPolicy:'origin'});if(!r.ok)throw Error('counters '+r.status);return await r.json()}finally{clearTimeout(t)}};
 function start(){ if(typeof inboxGet!=='function')return;const old=inboxGet;
  window.inboxGet=async function(action){ if(action!=='admin.visits')return old.apply(this,arguments);
   try{const key=await hex('ferosa-stats|'+settings.adminKey);let j=await post('/s',key);
    if(!j.taken){const v=await old('admin.visits');if(v&&v.ok&&v.visits&&v.visits.total>0){await post('/i',JSON.stringify({key,visits:{...v.visits,pages:v.visits.pages||{}},pviews:{days:(v.pviews||{}).days||{}}}));j=await post('/s',key)}}
    window.ferosaStudioUse=j.studio||null;return j}catch(_){return old.apply(this,arguments)} };
  if(typeof viewFetch==='function'){const o=viewFetch;window.viewFetch=async(kind,k)=>kind==='get'?fetch(EDGE+'/c?k='+encodeURIComponent(k)).then(r=>{if(!r.ok)throw 0;return r.text()}).then(Number).catch(()=>o(kind,k)):null} }
 document.readyState==='loading'?document.addEventListener('DOMContentLoaded',start,{once:true}):start(); })();
