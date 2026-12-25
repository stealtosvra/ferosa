/* The repair man of the website. GitHub runs it after every update and after every scan (workflows/repair.yml), and it puts right what a machine can put right safely:
   1. an update that took away one of the parts that give 100 in PageSpeed (Speed Lock) is taken back; it stays in the history, so nothing is lost
      (an update that was published with the lock switched off on purpose says so in its message and stays)
   2. every page is built again: product pages, titles, search data, web addresses, privacy, help and sitemap (the same steps as sitemap.yml)
   3. pictures get their size and a description, and pictures that are far too heavy are made lighter in place
   4. a start page that no longer fits the order system (the shop had to draw its products twice, or the cover showed other products first) is built again
   What needs a person is written down for the Calendar. It never touches prices, stock, texts or settings, and never repairs its own repair.
   node .github/repair.mjs [folder with the scan's notes]   → repair.json in RUNNER_TEMP (or here with DRY=1, which commits nothing) */
import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
const NOTES=process.argv[2]||'',DRY=!!process.env.DRY,OUT=path.join(process.env.RUNNER_TEMP||'.','repair.json'),did=[],need=[]
const git=(...a)=>execFileSync('git',a,{encoding:'utf8',maxBuffer:5e8,stdio:['ignore','pipe','pipe']}).trim(),read=f=>fs.readFileSync(f,'utf8'),lock=()=>new Function(read('plugins/code-editor/app/speedlock.js')+';return coLock')()
const as=['-c','user.name=Ferosah Repairs','-c','user.email=github-actions[bot]@users.noreply.github.com']
const own=/^(Repair:|Revert )/,late=git('log','-3','--format=%s').split('\n');
/* ---- 1. Speed Lock ---- */
{const L=lock(),lost=()=>Object.keys(L.PARTS).flatMap(f=>{const t=fs.existsSync(f)?read(f):'';return L.PARTS[f].filter(([,ok])=>!ok(t)).map(([n,ok])=>({f,n,ok}))}),bad=lost()
 if(bad.length){const names=[...new Set(bad.map(x=>x.n))].join(', ');let fixed=false
  if(!late.every(s=>own.test(s))&&!DRY)try{
   // the newest update of that file that still had the part: everything after it that touched the file is suspect, the one that lost the part is the first of those
   const b=bad[0],list=git('log','-40','--format=%H','--',b.f).split('\n');let at=-1;for(let i=1;i<list.length;i++){let t='';try{t=git('show',list[i]+':'+b.f)}catch{}if(b.ok(t)){at=i-1;break}}
   if(at>=0){const c=list[at],title=git('log','-1','--format=%s',c);if(!own.test(title)&&!/Speed Lock off/i.test(git('log','-1','--format=%B',c))){git(...as,'revert','--no-commit',...(git('rev-list','--parents','-n','1',c).split(' ').length>2?['-m','1']:[]),c)
    if(lost().length){git('reset','--hard','-q')}else{git(...as,'commit','-qm',`Repair: took back "${title.slice(0,90)}", it had removed: ${names}`,'-m',`The update itself is ${c}. To bring it back, change it so that the part stays, then publish it again.`);did.push(`took back the update "${title.slice(0,70)}" because the site lost: ${names}`);fixed=true}}}
  }catch(e){try{git('reset','--hard','-q')}catch{}console.log('not taken back:',String(e.message).slice(0,200))}
  if(!fixed)need.push('Speed Lock lost: '+names)}
 for(const [f,max] of Object.entries(L.MAX)){const n=fs.existsSync(f)?fs.statSync(f).size:0;if(n>max)need.push(`${f.split('/').pop()} is ${Math.round(n/1000)} KB, the most is ${Math.round(max/1000)} KB`)}}
/* ---- 2. the pages ---- */
const step=(f,...a)=>{if(!fs.existsSync(f))return;try{execFileSync('node',[f,...a],{stdio:['ignore','ignore','pipe']})}catch(e){need.push(path.basename(f)+' stopped: '+String(e.stderr||e.message).trim().split('\n').find(l=>/Error/.test(l))?.slice(0,120))}}
for(const f of ['.github/pack.mjs','.github/items.mjs','plugins/data-protection/build.mjs','plugins/page-look/build.mjs','plugins/help-info/build.mjs','.github/rules.mjs'])step(f)
/* ---- 3. pictures ---- */
const {default:sharp}=await import(process.env.SHARP||'sharp').catch(()=>({})),files=git('ls-files','-z','--','*.html').split('\0').filter(f=>f&&fs.existsSync(f)&&!/(^|\/)(admin|manage|terminal|ferosa-catalog|index)[^/]*\.html$|^(android|plugins|private|studio|app)\//.test(f)),sizes=new Map()
const size=async f=>{if(!sizes.has(f))sizes.set(f,sharp&&fs.existsSync(f)?await sharp(f).metadata().then(m=>m.width?[m.width,m.height]:null,()=>null):null);return sizes.get(f)}
const words=s=>decodeURIComponent(path.basename(s).replace(/\.\w+$/,'')).replace(/[-_]+/g,' ').trim();let pics=0
for(const f of files){const was=read(f);let s=was;const h1=((/<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(was)||[])[1]||'').replace(/<[^>]+>/g,'').trim()
 for(const [tag] of was.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi,'').matchAll(/<img\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi)){let t=tag;const src=(/\ssrc="([^"]+)"/.exec(tag)||[])[1]||''
  if(!/\salt\s*=/.test(t))t=t.replace(/<img/i,()=>`<img alt="${(/^\d+$|^fl \d/i.test(words(src))||!words(src)?h1:words(src)).replace(/"/g,'&quot;')}"`)
  if(!/\swidth\s*=/.test(t)&&!/\sheight\s*=/.test(t)&&src&&!/^(https?:|data:|\/\/)/.test(src)){const g=await size(src.startsWith('/')?src.slice(1).split('?')[0]:path.join(path.dirname(f),src.split('?')[0]));if(g)t=t.replace(/<img/i,()=>`<img width="${g[0]}" height="${g[1]}"`)}
  if(t!==tag){s=s.split(tag).join(t);pics++}}
 if(s!==was)fs.writeFileSync(f,s)}
if(pics)did.push(`gave ${pics} pictures their size or description`)
if(sharp)for(const f of git('ls-files','-z','--','images/*.jpg','images/*.jpeg','images/*.png','images/*.webp','images/now/*').split('\0').filter(f=>f&&fs.existsSync(f)&&fs.statSync(f).size>350000&&!/^images\/legacy\//.test(f))){
 const k=fs.statSync(f).size,x=sharp(f).rotate().resize({width:1600,height:1600,fit:'inside',withoutEnlargement:true}),e=path.extname(f).toLowerCase(),b=await (e==='.png'?x.png({palette:true,quality:85}):e==='.webp'?x.webp({quality:78}):x.jpeg({quality:78,mozjpeg:true})).toBuffer().catch(()=>null);if(b&&b.length<k*.7){fs.writeFileSync(f,b);did.push(`made ${path.basename(f)} lighter: ${Math.round(k/1000)} KB to ${Math.round(b.length/1000)} KB`)}}
step('.github/sitemap.mjs')
/* ---- write it down ---- */
const changed=git('status','--porcelain','--untracked-files=all','--','*.html','sitemap.xml','_redirects','images','plugins/extensions/pack.css').split('\n').filter(Boolean)
const pages=changed.filter(l=>/\.html$/.test(l)).length;if(pages&&!pics)did.push(`renewed ${pages} page${pages>1?'s':''}`)
if(changed.length&&!DRY){git('add','-A','--','*.html','sitemap.xml','images','plugins/extensions/pack.css',...(fs.existsSync('_redirects')?['_redirects']:[]));if(git('diff','--cached','--name-only'))git(...as,'commit','-qm','Repair: '+(did.at(-1)||'pages renewed'))}
/* what the scan found and a machine should not decide */
const before=(()=>{try{return JSON.parse(read(path.join(NOTES||path.join(process.env.RUNNER_TEMP||'.','notes'),'repair.json')))}catch{return {}}})()   // what was noted last time
let start=false,again=false,retry=before.retry||'',renew=before.renew||'';if(NOTES)try{const A=new Function(read('plugins/site-diagnosis/app/engine.js')+'\n'+read('plugins/site-diagnosis/app/audit.js')+';return sdAudit')(),a=JSON.parse(read(NOTES+'/audit.json')),l=JSON.parse(read(NOTES+'/lock.json'))
 if(Date.now()-Date.parse(a.at)<864e5)for(const [k,v] of Object.entries(a.found||{})){const c=A.CHECKS[k];if(c&&c[1]==='E')need.push(`${c[2]}: ${v.n} (${v.urls[0]||''}). ${c[3]||''}`)}
 // the parts the scan found missing on the live website. An old start page is something a machine can put right: at most once in three hours, after that a person hears about it
 const gone=(l.parts||[]).filter(p=>p.ok===false).map(p=>p.n);if(l.fix==='start'&&Date.now()-Date.parse(l.at)<72e5&&!(Date.now()-Date.parse(renew)<108e5)){renew=new Date().toISOString();start=true;did.push('built the start page again with the newest stock ('+gone.join('; ')+')')}else for(const n of gone)need.push(n)
 // GitHub's machines differ in speed: a low result is measured once more before anybody is told
 if(l.score&&l.low&&l.low.length){const sha=git('rev-parse','HEAD');again=!did.length&&before.retry!==sha;if(again)retry=sha;else need.push('Speed test: '+l.low.join(', '))
  if(again)did.push('asked for the speed test once more: '+l.low.join(', '))}
}catch(e){console.log('no notes:',e.message)}
fs.writeFileSync(OUT,JSON.stringify({at:new Date().toISOString(),did,need,again,retry,start,renew,line:`🔧 Repairs: ${did.length?did.join('; '):'nothing to repair'}${need.length?'. Needs you: '+need.join('; '):''}`.slice(0,280)},null,1));console.log(read(OUT))
