/* Site Diagnosis on GitHub: what a browser cannot see. Where do links to other websites really end, and does http go to https?
   Writes plugins/site-diagnosis/links.json, which the scan in the admin reads. Runs every week (links.yml). By hand:  node .github/links.mjs */
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {setTimeout as sleep} from 'node:timers/promises'
const HOST='ferosah.com',OUT='plugins/site-diagnosis/links.json',DIR='plugins/site-diagnosis/app/'
const {sdEngine}=new Function(fs.readFileSync(DIR+'engine.js','utf8')+';return {sdEngine}')()
const files=execFileSync('git',['ls-files','-z','--','*.html'],{encoding:'utf8',maxBuffer:1e8}).split('\0').filter(f=>f&&!/(^|\/)(admin|manage|terminal|ferosa-catalog)[^/]*\.html$|^(android|plugins)\//.test(f))
const links=new Map()
for(const f of files){const url='https://'+HOST+'/'+f.replace(/(^|\/)index\.html$/,'$1');for(const l of sdEngine.read(fs.readFileSync(f,'utf8'),url).out){const x=links.get(l.to)||{url:l.to,count:0,pages:[]};x.count++;if(x.pages.length<5&&!x.pages.includes(url))x.pages.push(url);links.set(l.to,x)}}
const ask=async(url,how)=>{for(const method of how||['HEAD','GET'])try{const r=await fetch(url,{method,redirect:'manual',headers:{'User-Agent':'Mozilla/5.0 (compatible; FerosahLinkCheck/1.0; +https://ferosah.com/)'},signal:AbortSignal.timeout(20000)});await r.body?.cancel();if(method==='HEAD'&&[400,403,404,405,501].includes(r.status))continue;return {status:r.status,to:r.headers.get('location')}}catch{}return {status:0}}
// follows a redirect to its end; the first answer is the one that is reported
const follow=async url=>{let at=url,hops=0,first=0,r;const seen=new Set();for(;;){r=await ask(at);if(!first)first=r.status;if(![301,302,303,307,308].includes(r.status)||!r.to||hops>=8)break;const next=new URL(r.to,at).href;if(seen.has(next))break;seen.add(next);at=next;hops++}
 return {status:first,final:at,hops,end:r.status}}
const out=[],list=[...links.values()].sort((a,b)=>b.count-a.count).slice(0,1500),byHost={};for(const l of list)(byHost[new URL(l.url).host]||=[]).push(l)
// one request at a time for each website, so nobody is bothered
await Promise.all(Object.values(byHost).map(async L=>{for(const l of L){const r=await follow(l.url);const blocked=[401,403,429,999].includes(r.end)||r.end===0;   // many websites refuse robots: that says nothing about the link
  const sign=/\/(login|signin|consent|checkpoint)\b/i.test(new URL(r.final).pathname);out.push({...l,status:r.hops&&!sign?r.status:r.end,final:r.final,hops:blocked||sign?0:r.hops,...(blocked||sign?{status:200,unsure:true}:{})});await sleep(400)}}))
const h=await ask('http://'+HOST+'/',['GET']),https={url:'http://'+HOST+'/',status:h.status,ok:[301,308].includes(h.status)&&/^https:/.test(h.to||'')}
out.sort((a,b)=>a.url<b.url?-1:1);const now=JSON.stringify({https,links:out}),was=fs.existsSync(OUT)?JSON.parse(fs.readFileSync(OUT,'utf8')):null
if(!list.length&&!h.status)throw Error('Nothing could be reached')
fs.writeFileSync(OUT,JSON.stringify({at:new Date().toISOString(),https,links:out},null,1)+'\n')
console.log(`${out.length} outside links, ${out.filter(l=>l.hops).length} redirect, http answers ${h.status}`+(was&&JSON.stringify({https:was.https,links:was.links})===now?' (same as last time)':''))
