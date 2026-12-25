/* ---------- Calendar: scans and diagnostics for the Website tab ---------- what ran in this admin (kept by open.js), what the plugins still remember, and what ran on GitHub */
const calChecks=(()=>{
 const SCANS='https://raw.githubusercontent.com/stealtosvra/ferosa/scans/',kv=k=>typeof sdStore!=='undefined'?sdStore.get(k):Promise.resolve();
 const plain={speed:(u,v)=>['mobile','desktop'].filter(h=>v[h]&&v[h].scores).map(h=>[v[h].at,`⚡ Speed test, ${h==='mobile'?'phone':'desktop'}: ${Object.entries(v[h].scores).filter(([,n])=>n!=null).map(([n,x])=>`${n} ${x}`).join(', ')} (${calKit.path(u)})`]),
  scan:s=>[s.at,`🩺 ${s.full?'Full':'Quick'} website scan: ${s.pages.length.toLocaleString()} pages, ${s.issues.length} problem${s.issues.length===1?'':'s'}${s.score!=null&&typeof s.score!=='object'?', score '+s.score:''}`],
  health:h=>{const bad=(h.page&&h.server?sdHealth.list(h):[]).concat(h.domain||[]).filter(x=>!x.ok&&!x.minor&&!x.skip).map(x=>x.n);return [h.at,`🧪 Page and domain check: ${bad.length?bad.length+' to review: '+bad.join(', '):'nothing to review'} (${calKit.path(h.url)})`]}};
 const here=async()=>{const out=calKit.runs().map(r=>[r.at,r.t]);
  try{const [speed,scan,health]=await Promise.all(['speed','scan','health'].map(kv));if(speed)for(const [u,v] of Object.entries(speed))out.push(...plain.speed(u,v));if(scan&&scan.pages)out.push(plain.scan(scan));if(health)out.push(plain.health(health))}catch(e){console.warn('[calendar]',e)}
  return [...new Map(out.map(x=>[x.join('|'),x])).values()]};
 const git=async(web,REPO,a,b,plus)=>{const out=[],when=`${plus(a,-1)}..${plus(b,1)}`,W={'links.yml':'🔗 Outside links checked','android.yml':'📱 Android app built'};
  await Promise.all([...Object.entries(W).map(async([f,t])=>{const j=await web(`${REPO}/actions/workflows/${f}/runs?status=success&per_page=100&created=${when}`,{});for(const r of j.workflow_runs||[])out.push([r.created_at,t])}),
   web(`${REPO}/pulls?state=all&sort=created&direction=desc&per_page=100`).then(l=>l.forEach(p=>{const bot=/^dependabot/.test(p.user&&p.user.login);out.push([p.created_at,`${bot?'🛡️ Security and code update offered':'🔀 Change offered'}: ${p.title}`]);if(p.merged_at)out.push([p.merged_at,`✅ Update accepted: ${p.title}`])})),
   ...[...new Set([plus(a,-1),plus(a,20),b].map(d=>d.slice(0,7)))].map(async m=>{const j=await web(SCANS+m+'.json',{});for(const r of j.runs||[])out.push([r.at,r.t])})]);return out};
 return {plain,here,git}})();
