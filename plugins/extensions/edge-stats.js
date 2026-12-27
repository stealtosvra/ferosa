/* Statistics reads visits from the Cloudflare counters instead of the slow order system. The first time, the old visit numbers move over, once.
   If the counters do not answer, the order system's numbers show, as before. The admin key itself never leaves: only a fingerprint made for this one use. */
(()=>{ const EDGE='https://ferosa-stats.stealtosvra.workers.dev',hex=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(b=>b.toString(16).padStart(2,'0')).join('');
 const post=async(p,b)=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),4000);try{const r=await fetch(EDGE+p,{method:'POST',body:b,signal:c.signal,credentials:'omit',referrerPolicy:'origin'});if(!r.ok)throw Error('counters '+r.status);return await r.json()}finally{clearTimeout(t)}};
 function start(){ if(typeof inboxGet!=='function')return;const old=inboxGet;window.ferosaOldVisits=()=>old('admin.visits');
  window.inboxGet=async function(action){ if(action!=='admin.visits')return old.apply(this,arguments);
   try{const key=await hex('ferosa-stats|'+settings.adminKey);let j=await post('/s',key);
    if(!j.taken){const v=await old('admin.visits');if(v&&v.ok&&v.visits&&v.visits.total>0){await post('/i',JSON.stringify({key,visits:{...v.visits,pages:v.visits.pages||{}},pviews:{days:(v.pviews||{}).days||{}}}));j=await post('/s',key)}}
    window.ferosaStudioUse=j.studio||null;window.ferosaViewDays=(j.pviews||{}).days||null;return j}catch(_){return old.apply(this,arguments)} };
  // all product views ever, in one answer: what is counted here plus what the older counter still holds for products not opened since
  window.ferosaViewTotal=async()=>{const j=await post('/v',await hex('ferosa-stats|'+settings.adminKey)),n=j.rows.split('\n').filter(Boolean).map(l=>+l.slice(l.lastIndexOf(' ')+1)||0),o=j.old||{};return {total:n.reduce((a,b)=>a+b,0)+Math.max(0,(o.total||0)-(o.got||0)),products:n.filter(Boolean).length}};
  if(typeof viewFetch==='function'){const o=viewFetch;// many products asked at once (the total in Statistics): all counts come in one answer, kept for a minute, instead of one request for each product
   let since=0,asked=0,all=null;const many=()=>{const t=Date.now();if(t-since>3000){since=t;asked=0}return ++asked>10},whole=()=>{if(!all||Date.now()-all.at>60000){const p=hex('ferosa-stats|'+settings.adminKey).then(k=>post('/v',k)).then(j=>new Map(j.rows.split('\n').map(l=>{const i=l.lastIndexOf(' ');return [l.slice(0,i),+l.slice(i+1)]})));all={at:Date.now(),p};p.catch(()=>{all=null})}return all.p};
   window.viewFetch=async(kind,k)=>kind==='get'?settings.adminKey&&many()?whole().then(m=>m.get(k)||0).catch(()=>o(kind,k)):fetch(EDGE+'/c?k='+encodeURIComponent(k)).then(r=>{if(!r.ok)throw 0;return r.text()}).then(Number).catch(()=>o(kind,k)):null} }
 document.readyState==='loading'?document.addEventListener('DOMContentLoaded',start,{once:true}):start(); })();
