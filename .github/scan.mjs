/* The site's own security and speed scan. Its results are what the Calendar shows under Website > Security, Speed & Diagnostics.
   Writes only words and scores into <folder>/<month>.json: {runs:[{at,t}]}. Lighthouse reports are read from the folder in REPORTS.
   node .github/scan.mjs <folder> */
import fs from 'node:fs'
import tls from 'node:tls'
const dir=process.argv[2]||'.',SITE=process.env.SITE_URL||'https://ferosah.com/',host=new URL(SITE).hostname,rep=process.env.REPORTS||'',runs=[],now=()=>new Date().toISOString(),add=t=>{runs.push({at:now(),t:t.slice(0,280)});console.log(t)}
const get=(u,o)=>fetch(u,{signal:AbortSignal.timeout(30000),cache:'no-store',...o}),json=async u=>{const r=await get(u,{headers:process.env.GH_TOKEN&&/^https:\/\/api\.github\.com\//.test(u)?{authorization:'Bearer '+process.env.GH_TOKEN}:{}});if(!r.ok)throw Error('answer '+r.status);return r.json()}
/* each check gives '' when all is well, or what to look at. One that throws counts as "could not be checked" */
const page=get(SITE).then(async r=>{if(!r.ok)throw Error('answer '+r.status);return r.text()});page.catch(()=>{})
const policy=async()=>(/http-equiv="Content-Security-Policy" content="([^"]*)"/i.exec(await page)||[])[1]||''
const CHECK={
 'Secure address':async()=>{const r=await get('http://'+host+'/',{redirect:'manual'});return r.status>=300&&r.status<400&&/^https:/.test(r.headers.get('location')||'')?'':'http does not move on to https'},
 'Certificate':()=>new Promise((ok,no)=>{const s=tls.connect({host,port:443,servername:host,timeout:20000},()=>{const d=Math.floor((Date.parse(s.getPeerCertificate().valid_to)-Date.now())/864e5);s.destroy();ok(d<14?`ends in ${d} days`:'')});s.on('error',no);s.on('timeout',()=>{s.destroy();no(Error('timeout'))})}),
 'Page policy':async()=>{const p=await policy();return !p?'missing':/object-src 'none'/.test(p)&&/base-uri/.test(p)&&!/'unsafe-eval'/.test(p)?'':'weaker than it was'},
 'Insecure files':async()=>{const n=((await page).match(/<(?:script|img|iframe|link)\b[^>]*\b(?:src|href)="http:\/\//gi)||[]).length;return n?n+' asked over http':''},
 'Private files':async()=>{const open=[];for(const f of ['costs.js','private/costs.js','.env','.git/config','inbox.gs','inbox-template.txt','PROJECT-MEMORY.md','CLAUDE.md'])if((await get(SITE+f)).status===200)open.push(f);return open.length?'open to everyone: '+open.join(', '):''},
 'Outside code':async()=>{const deps={};for(const m of (await policy()).matchAll(/\/npm\/([\w.-]+)@(\d+\.\d+\.\d+)|\/ajax\/libs\/([\w.-]+)\/(\d+\.\d+\.\d+)/g))deps[m[1]||m[3]]=m[2]||m[4];Object.assign(deps,JSON.parse(fs.readFileSync('updates/vendor/package.json','utf8')).dependencies||{});const bad=[];for(const [n,v] of Object.entries(deps))if((await json('https://api.github.com/advisories?ecosystem=npm&affects='+encodeURIComponent(n+'@'+v))).length)bad.push(n+' '+v);return bad.length?'known problems in '+bad.join(', '):''}
}
const bad=[],un=[];let ok=0
for(const [n,f] of Object.entries(CHECK))try{const w=await f();w?bad.push(n+': '+w):ok++}catch{un.push(n)}
add(`🔐 Security scan: ${ok} of ${Object.keys(CHECK).length} checks passed${bad.length?'. To review: '+bad.join('; '):''}${un.length?'. Could not check: '+un.join(', '):''}`)
if(rep)for(const [f,n] of [['mobile','phone'],['desktop','desktop']])try{const j=JSON.parse(fs.readFileSync(`${rep}/${f}.json`,'utf8')),A=j.audits||{},s=Object.values(j.categories).filter(c=>c.score!=null).map(c=>`${c.title} ${Math.round(c.score*100)}`);if(!s.length||j.runtimeError)throw Error();add(`⚡ Speed scan, ${n}: ${s.join(', ')}${A['largest-contentful-paint']?.displayValue?'. Main picture or text after '+A['largest-contentful-paint'].displayValue.replace(/\s/g,' '):''}${(l=>l.length?'. To improve: '+l.join(', '):'')((j.categories.performance?.auditRefs||[]).filter(r=>r.group!=='metrics'&&A[r.id]&&A[r.id].score!==null&&A[r.id].score<.9&&!/manual|notApplicable|informative/.test(A[r.id].scoreDisplayMode)).map(r=>A[r.id].title).slice(0,6))}`)}catch{add(`⚡ Speed scan, ${n}: did not finish`)}
try{const a=JSON.parse(fs.readFileSync(dir+'/audit.json','utf8'));if(Date.now()-Date.parse(a.at)<36e5)add(`🕵️ Site audit: ${a.pages.toLocaleString('en')} pages, health ${a.health}, AI search ${a.ai}, ${a.E} errors, ${a.W} warnings, ${a.N} notices`)}catch{}
const m=new Date().toLocaleDateString('en-CA',{timeZone:'America/Port_of_Spain'}).slice(0,7),file=`${dir}/${m}.json`;let old={runs:[]};try{old=JSON.parse(fs.readFileSync(file,'utf8'))}catch{}
fs.writeFileSync(file,JSON.stringify({runs:[...old.runs,...runs].slice(-1500)}))
