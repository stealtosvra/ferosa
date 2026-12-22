;(()=>{
 function mount(){
  const host=document.querySelector('#menuOv .content .mgrid')||document.querySelector('#ferosaControlList');
  if(!host||document.getElementById('securityTile'))return;
  const tile=document.createElement('button'),box=document.createElement('dialog');
  tile.type='button';tile.id='securityTile';tile.className='card mtile mfeat';
  tile.innerHTML='<span class="mic">🛡️</span><b>Security &amp; dependencies</b><small>Checking…</small>';
  box.className='card';box.setAttribute('aria-label','Security and dependencies');
  box.style.cssText='width:min(92vw,510px);max-height:85dvh;overflow:auto;margin:auto;padding:20px;border-radius:18px;color:inherit;background:var(--card,Canvas)';
  box.innerHTML='<form method="dialog"><button class="btn small" style="float:right">Close</button></form><h2>Security</h2><div role="status"></div><small></small><p><button type="button" class="btn primary">Check again</button></p><a href="https://github.com/stealtosvra/ferosa/pulls?q=is%3Aopen+author%3Aapp%2Fdependabot" target="_blank" rel="noopener noreferrer">Dependabot updates ↗</a>';
  host.append(tile);document.body.append(box);
  tile.onclick=()=>box.showModal();
  const go=box.querySelector('.primary'),list=box.querySelector('[role=status]'),summary=tile.querySelector('small');
  async function json(url){
   const c=new AbortController(),timer=setTimeout(()=>c.abort(),16000);
   try{
    const r=await fetch(url,{signal:c.signal,referrerPolicy:'no-referrer',credentials:'omit',cache:'no-store'});
    if(!r.ok)throw Error();
    return await r.json();
   }finally{clearTimeout(timer)}
  }
  async function check(){
   if(go.disabled)return;
   go.disabled=true;summary.textContent='Checking…';list.replaceChildren();box.querySelector('small').textContent='';
   let issues=0,unknown=0;
   function row(label){
    const p=document.createElement('p');p.className='card';p.style.cssText='padding:12px;border-radius:12px;margin:10px 0';
    const name=document.createElement('b'),detail=document.createElement('div');
    name.textContent=label;detail.textContent='Checking…';p.append(name,detail);list.append(p);
    return (msg,state)=>{detail.textContent=msg;if(state==='warn')issues++;if(state==='unknown')unknown++};
   }
   const policy=document.querySelector('meta[http-equiv="Content-Security-Policy" i]')?.content||'';
   const protectedPage=isSecureContext&&location.protocol==='https:'&&window.self===window.top;
   row('Secure connection')(protectedPage?'HTTPS · top-level page':'Check connection or framing',protectedPage?'':'warn');
   const csp=["object-src 'none'","base-uri 'none'","script-src 'self'"].every(x=>policy.includes(x))&&!policy.includes("'unsafe-eval'");
   row('Content policy')(csp?'Core restrictions present':'Review page policy',csp?'':'warn');
   const access=row('Server access'),backup=row('Weekly backup schedule');
   const owner=(async()=>{
    try{
     const r=await inboxGet('securityStatus');
     if(!r?.ok||!r.owner||!r.restricted)throw Error();
     access('Owner verified · restricted routes enabled');
     backup(r.backup?'Scheduled':'Schedule missing',r.backup?'':'warn');
    }catch{access('Could not confirm owner access','unknown');backup('Unavailable','unknown')}
   })();
   let deps={'tesseract.js':'5.1.1',leaflet:'1.9.4','qrcode-generator':'1.4.4'};
   try{
    const manifest=await json('/updates/vendor/package.json');
    if(!manifest.dependencies?.libsodium||!manifest.dependencies['libsodium-wrappers'])throw Error();
    Object.assign(deps,manifest.dependencies);
   }catch{row('Store updates dependencies')('Manifest unavailable','unknown')}
   await Promise.all([owner,...Object.entries(deps).map(async([name,v])=>{
    const report=row(name+' '+v);
    if(!/^\d+\.\d+\.\d+$/.test(v)){report('Exact version unavailable','unknown');return}
    const [alerts,latest]=await Promise.allSettled([
     json('https://api.github.com/advisories?ecosystem=npm&affects='+encodeURIComponent(name+'@'+v)),
     json('https://registry.npmjs.org/'+encodeURIComponent(name)+'/latest')
    ]);
    const known=Array.isArray(alerts.value),version=latest.value?.version;
    const messages=[known?(alerts.value.length?'Advisory · '+alerts.value.map(a=>a.ghsa_id).join(', '):'No listed GitHub advisories'):'Advisories unavailable',version?(version===v?'Current':'Latest '+version):'Version unavailable'];
    report(messages.join(' · '),alerts.value?.length||version&&version!==v?'warn':!known||!version?'unknown':'');
   })]);
   summary.textContent=[issues&&issues+' to review',unknown&&unknown+' unavailable'].filter(Boolean).join(' · ')||'No issues flagged';
   box.querySelector('small').textContent='Checked '+new Date().toLocaleString()+' · Direct package versions only';
   go.disabled=false;
  }
  go.onclick=check;check();setInterval(()=>{if(!document.hidden)check()},6*3600000);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();