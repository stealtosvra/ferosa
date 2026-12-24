/* The site's watcher: asks the shop and the order system if they answer, and writes it down for the Calendar's Website tab.
   Writes only counts and times into <folder>/<month>.json: {days:{day:{n,ok}}, down:[{what,from,to,why}]}. node .github/watch.mjs <folder> */
import fs from 'node:fs'
const dir=process.argv[2]||'.',api=process.env.ORDERS_URL||JSON.parse(/"settings":(\{.*?\})/.exec(fs.readFileSync('catalog-data.js','utf8'))[1]).orderScript,wait=+(process.env.WAIT||20000)
const CHECK={site:async()=>{const r=await fetch(process.env.SITE_URL||'https://ferosah.com/',{signal:AbortSignal.timeout(30000),cache:'no-store'});if(!r.ok)throw Error('answer '+r.status);if(!/Ferosa/.test(await r.text()))throw Error('wrong page')},
 orders:async()=>{const r=await fetch(api+'?action=public',{signal:AbortSignal.timeout(40000)});if(!r.ok)throw Error('answer '+r.status);let j;try{j=await r.json()}catch{throw Error('unreadable answer')}if(!j.ok)throw Error('answered with an error')}}
// three tries before anything counts as down
const ask=async f=>{let why='';for(let i=0;i<3;i++){try{await f();return ''}catch(e){why=/abort|timeout/i.test(e.name+e.message)?'no answer in time':/^(answer|wrong|unreadable)/.test(e.message)?e.message:'could not connect'}if(i<2)await new Promise(r=>setTimeout(r,wait))}return why}
const now=new Date(),day=now.toLocaleDateString('en-CA',{timeZone:'America/Port_of_Spain'}),file=m=>`${dir}/${m}.json`,read=m=>{try{return JSON.parse(fs.readFileSync(file(m),'utf8'))}catch{return {days:{},down:[]}}}
const M=day.slice(0,7),P=new Date(Date.UTC(+M.slice(0,4),+M.slice(5)-2,15)).toISOString().slice(0,7),cur=read(M),prev=read(P),bad={}
for(const [k,f] of Object.entries(CHECK))bad[k]=await ask(f)
const d=cur.days[day]=cur.days[day]||{n:0,ok:0};d.n++;if(!Object.values(bad).some(Boolean))d.ok++
let old=false
for(const k in CHECK){const open=[...prev.down,...cur.down].find(x=>x.what===k&&!x.to);if(bad[k]&&!open)cur.down.push({what:k,from:now.toISOString(),to:'',why:bad[k]});if(!bad[k]&&open){open.to=now.toISOString();old=old||prev.down.includes(open)}}
fs.writeFileSync(file(M),JSON.stringify(cur));if(old)fs.writeFileSync(file(P),JSON.stringify(prev))
console.log(day,Object.entries(bad).map(([k,v])=>k+': '+(v||'answers')).join(', '))
