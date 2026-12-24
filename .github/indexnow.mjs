/* Tells Bing, Yandex, Seznam, Naver and the others that use IndexNow which pages changed. (Google does not use it; it reads sitemap.xml.)
   node .github/indexnow.mjs <commit before>   the pages changed since that commit
   node .github/indexnow.mjs all               every address in sitemap.xml (once, after the first publish)
   DRY=1 shows what would be sent. The key below is public on purpose: the file with the same name proves the site is ours. */
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {setTimeout as sleep} from 'node:timers/promises'
const HOST='ferosah.com',BASE='https://'+HOST+'/',KEY='af5167f4c5932989edcbbd9ffa8dd23e',from=process.argv[2]||'',dry=!!process.env.DRY
const git=(...a)=>execFileSync('git',a,{encoding:'utf8',maxBuffer:1e8}),address=f=>BASE+f.replace(/(^|\/)index\.html$/,'$1').split('/').map(encodeURIComponent).join('/')
const listed=new Set([...fs.readFileSync('sitemap.xml','utf8').matchAll(/<loc>([^<]*)<\/loc>/g)].map(m=>m[1]))
let urls=[],probe=''
if(from==='all')urls=[...listed]
else{
 if(!/^[0-9a-f]{40}$/.test(from)||/^0+$/.test(from)){console.log('No earlier commit to compare with');process.exit(0)}
 for(const l of git('diff','--name-status','--no-renames',from,'HEAD','--','*.html').split('\n').filter(Boolean)){
  const [how,file]=l.split('\t'),url=address(file)
  if(how==='D'?/^(item|shop|updates)\//.test(file):listed.has(url)){urls.push(url);if(how!=='D')probe=file}   // a page that is gone is reported too
 }
}
if(!urls.length){console.log('No public page changed');process.exit(0)}
console.log(urls.length+' pages, for example '+urls[0]);if(dry)process.exit(0)
const live=async(u,want)=>{const r=await fetch(u+'?t='+Date.now(),{signal:AbortSignal.timeout(15000)}).catch(()=>null);return !!r?.ok&&(await r.text()).trim()===want.trim()}
for(let i=0;;i++){   // wait until GitHub Pages shows the new version
 if(await live(BASE+KEY+'.txt',KEY)&&(!probe||await live(address(probe),fs.readFileSync(probe,'utf8'))))break
 if(i===40)throw Error('The new pages are not online yet. Run this workflow again later.')
 await sleep(15000)
}
for(let i=0;i<urls.length;i+=10000){
 const r=await fetch('https://api.indexnow.org/indexnow',{method:'POST',headers:{'Content-Type':'application/json; charset=utf-8'},body:JSON.stringify({host:HOST,key:KEY,keyLocation:BASE+KEY+'.txt',urlList:urls.slice(i,i+10000)}),signal:AbortSignal.timeout(30000)})
 console.log('IndexNow answered '+r.status);if(![200,202].includes(r.status))throw Error('IndexNow refused: '+r.status+' '+(await r.text()).slice(0,300))
}
