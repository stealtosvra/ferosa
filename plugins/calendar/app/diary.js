/* ---------- Calendar: the website's own diary ---------- a summary of each day, kept on this device (IndexedDB) and downloadable as one file.
   A day = {d, lines:[{k, t, at, n}]}. k: update, auto, down, watch, error, job, check, log, count. No customer names, phones or e-mails go in. */
const calDiary=(()=>{
 const REPO='https://api.github.com/repos/stealtosvra/ferosa',WATCH='https://raw.githubusercontent.com/stealtosvra/ferosa/watch/';let db;
 const open=()=>db||(db=new Promise((ok,no)=>{const r=indexedDB.open('ferosa-calendar',1);r.onupgradeneeded=()=>r.result.createObjectStore('days',{keyPath:'d'});r.onsuccess=()=>ok(r.result);r.onerror=()=>{db=null;no(r.error)}}));
 const tx=async(mode,f)=>{const s=(await open()).transaction('days',mode),q=f(s.objectStore('days'));return new Promise((ok,no)=>{s.oncomplete=()=>ok(q&&q.result);s.onerror=s.onabort=()=>no(s.error)})};
 const all=()=>tx('readonly',s=>s.getAll()),put=l=>tx('readwrite',s=>{l.forEach(x=>s.put(x))}),wipe=()=>tx('readwrite',s=>s.clear());
 const plus=(d,n)=>{const x=new Date(d+'T12:00');x.setDate(x.getDate()+n);return calWin.key(x)},start=()=>{try{return localStorage.getItem('cal-from')||''}catch{return ''}};
 const web=async(u,none)=>{const r=await fetch(u,{signal:AbortSignal.timeout(25000)});if(r.status===404&&none!==undefined)return none;if(!r.ok)throw Error(r.status===403||r.status===429?'GitHub asks to wait an hour':'answer '+r.status);return r.json()};
 const clean=t=>String(t||'').replace(/[\w.+-]+@[\w.-]+\.\w+/g,'…').replace(/\+?\d[\d\s()-]{8,}\d/g,'…').slice(0,300);
 /* each part gives [day, line] for the days from … to. One that fails is named in "miss", and those days are not kept as finished */
 const PARTS={
  'Website updates':async(a,b)=>{const out=[],q=`since=${new Date(a+'T00:00').toISOString()}&until=${new Date(b+'T23:59:59').toISOString()}`;
   for(let p=1;p<=10;p++){const l=await web(`${REPO}/commits?per_page=100&page=${p}&${q}`);for(const c of l){const w=c.commit,auto=/Updates$|\[bot\]$/.test(w.author.name);out.push([calDay(w.committer.date),{k:auto?'auto':'update',t:clean(w.message.split('\n')[0]),at:w.committer.date}])}if(l.length<100)return out}throw Error('too many updates for one look')},
  'Jobs':async(a,b)=>{const j=await web(`${REPO}/actions/runs?status=failure&per_page=100&created=${plus(a,-1)}..${plus(b,1)}`);return (j.workflow_runs||[]).map(r=>[calDay(r.created_at),{k:'job',t:'Did not finish: '+clean(r.name),at:r.created_at}])},
  'Scans':async(a,b)=>{const L=await calChecks.here();let miss;try{L.push(...await calChecks.git(web,REPO,a,b,plus))}catch(e){miss=['Scans on GitHub'+(/wait/.test(e.message)?' ('+e.message+')':'')]}const out=L.map(([at,t])=>[calDay(at),{k:'check',t:clean(t),at}]);if(miss)out.miss=miss;return out},
  'Downtime':async(a,b)=>{const out=[],months=[...new Set([a.slice(0,7),b.slice(0,7),plus(a,20).slice(0,7)])].filter(m=>m<=b.slice(0,7)),NAME={site:'The website',orders:'The order system'};
   for(const m of months){const j=await web(WATCH+m+'.json',null);if(!j)continue;for(const x of j.down||[]){let d=calDay(x.from);const last=calDay(x.to||new Date().toISOString()),min=x.to?Math.max(1,Math.round((Date.parse(x.to)-Date.parse(x.from))/6e4)):0;for(let i=0;d<=last&&i<62;i++,d=plus(d,1))out.push([d,{k:'down',t:`${NAME[x.what]||x.what} did not answer${x.to?`, about ${min>119?Math.round(min/60)+' hours':min+' minutes'}`:' and is still down'} (${clean(x.why)})`,at:x.from}])}
    // the checks are counted for the days of Trinidad, as the watcher writes them
    for(const [d,c] of Object.entries(j.days||{}))out.push([d,{k:'watch',t:`${c.ok} of ${c.n} checks answered`,n:c.n}])}return out},
  'Activity log':async()=>{if(typeof Shell!=='undefined'&&!Shell.on('security-log'))return [];const j=await inboxPost('admin.securityLog',{});if(!j||!j.ok)throw Error('no answer');const W={'sign-in':'Owner signed in','sign-out':'Signed out',refused:'Refused',change:'Changed',held:'Held',limit:'Limited'},m=new Map();
   for(const r of j.rows||[]){if(r.action==='prices')continue;const d=calDay(r.at),t=(W[r.event]||r.event)+(/^sign/.test(r.event)?'':' '+r.action),k=d+t,x=m.get(k);x?x[1].n++:m.set(k,[d,{k:'log',t:clean(t),at:r.at,n:1}])}return [...m.values()]},
  'Errors':async()=>{let l=[];try{l=JSON.parse(localStorage.getItem('cal-errors')||'[]')}catch{}return l.map(e=>[e.d,{k:'error',t:clean(e.t),n:e.n,at:new Date(e.at).toISOString()}])},
  'Sections':async()=>{const S=calSrc.all().filter(s=>s.id!=='ads'&&!s.auto),R=await Promise.allSettled(S.map(s=>calSrc.load(s))),out=[];S.forEach((s,i)=>{if(R[i].status==='rejected')return;const m=new Map();for(const e of R[i].value)m.set(e.day,(m.get(e.day)||0)+(s.id==='visits'?e.sum:1));for(const [d,n] of m)out.push([d,{k:'count',t:s.icon+' '+s.name,n}])});const bad=S.filter((_,i)=>R[i].status==='rejected');if(bad.length)out.miss=bad.map(s=>s.name);return out}
 };
 const collect=async(a,b)=>{const names=Object.keys(PARTS),R=await Promise.allSettled(names.map(n=>PARTS[n](a,b))),days={},miss=[];names.forEach((n,i)=>{if(R[i].status==='rejected'){miss.push(n+(/wait/.test(R[i].reason&&R[i].reason.message)?' ('+R[i].reason.message+')':''));return}if(R[i].value.miss)miss.push(...R[i].value.miss);for(const [d,x] of R[i].value)if(d>=a&&d<=b)(days[d]=days[d]||[]).push(x)});return {days,miss}};
 /* the days from … to: finished days come from the diary, the rest is asked. Days before a Clear stay empty until "Collect Again" */
 const range=async(a,b,again)=>{const today=calWin.key(new Date()),kept=new Map((await all()).map(x=>[x.d,x])),from=[a,start()].sort()[1],to=b<today?b:today,need=[];for(let d=from;d<=to;d=plus(d,1))if(d===today||again||!kept.has(d)||kept.get(d).v!==2)need.push(d);
  let miss=[];if(need.length){const g=await collect(need[0],need[need.length-1]);miss=g.miss;const save=[];for(const d of need){const x={d,lines:(g.days[d]||[]).sort((p,q)=>String(p.at||'')<String(q.at||'')?-1:1)};
    // a part that did not answer never empties a day that was already kept
    if(miss.length&&kept.has(d))continue;kept.set(d,x);if(d<today&&!miss.length)save.push({...x,v:2,saved:Date.now()})}if(save.length)await put(save)}
  return {days:Object.fromEntries([...kept].filter(([d])=>d>=a&&d<=b)),miss}};
 return {all,put,wipe,range,plus,start,auto:async()=>{const t=calWin.key(new Date()),r=await range(plus(t,-7),plus(t,-1));if(!r.miss.length)localStorage.setItem('cal-saved',t)},
  file:l=>JSON.stringify({ferosaCalendar:1,made:new Date().toISOString(),days:l}),
  read:t=>{const j=JSON.parse(t);if(j.ferosaCalendar!==1||!Array.isArray(j.days))throw Error('This is not a calendar file');return j.days.filter(x=>x&&/^\d{4}-\d\d-\d\d$/.test(x.d)&&Array.isArray(x.lines)).map(x=>({d:x.d,saved:+x.saved||0,lines:x.lines.filter(l=>l&&typeof l==='object').slice(0,2000).map(l=>({k:String(l.k).slice(0,10),t:String(l.t||'').slice(0,300),at:isNaN(Date.parse(l.at))?'':l.at,n:+l.n||0}))}))}}})();
