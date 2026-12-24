/* Site Diagnosis on GitHub: puts the rules (plugins/site-diagnosis/rules.json, published from Menu → Site Diagnosis) and the repairs on every page.
   Runs after the product pages are made (sitemap.yml), so new pages get them too. A page that is right already is not touched. By hand:  node .github/rules.mjs
   The start page is left alone: its head is also inside the shop's packages, and Site Diagnosis changes it from the admin. */
import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
const DIR='plugins/site-diagnosis/',FILE=DIR+'rules.json'
if(!fs.existsSync(DIR+'app/engine.js')){console.log('Site Diagnosis is not installed');process.exit(0)}
const code=['engine','repair'].map(f=>fs.readFileSync(DIR+'app/'+f+'.js','utf8')).join('\n')
const {sdEngine,sdRepair}=new Function(code+';return {sdEngine,sdRepair}')()
const rules={base:'https://ferosah.com/',auto:{},pages:{},links:[],redirects:[],org:null,off:[],...(fs.existsSync(FILE)?JSON.parse(fs.readFileSync(FILE,'utf8')):{})}
const files=execFileSync('git',['ls-files','-z','--cached','--others','--exclude-standard','--','*.html'],{encoding:'utf8',maxBuffer:1e8}).split('\0').filter(f=>f&&fs.existsSync(f)&&!/(^|\/)(admin|manage|terminal|ferosa-catalog)[^/]*\.html$|^(android|plugins|private)\//.test(f)&&f!=='index.html')
let changed=0,moved=0
for(const f of files){
 const was=fs.readFileSync(f,'utf8')
 if(was.includes(sdRepair.MARK))continue
 const now=sdRepair.page(f,was,rules)
 if(now!==was){fs.writeFileSync(f,now);changed++;console.log('repaired '+f)}
}
// redirects: a small page that sends visitors on (GitHub Pages cannot answer 301), and _redirects, which gives a real 301 once the site is on Cloudflare
const want=new Map(),lines=[]
for(const r of rules.redirects){
 if(!/^\/[\w\-./%~]+$/.test(r.from)||r.from.includes('..')||/^\/(admin|plugins|data|item|\.github)(\/|\.|$)/.test(r.from)){console.log('skipped '+r.from);continue}
 const f=sdEngine.path(new URL(r.from,rules.base).href)
 if(fs.existsSync(f)&&!fs.readFileSync(f,'utf8').includes(sdRepair.MARK)){console.log('skipped, there is a real page at '+r.from);continue}
 lines.push(r.from+' '+r.to+' 301');want.set(f,sdRepair.redirect(r.to,rules.base))
}
for(const f of files)if(!want.has(f)&&fs.readFileSync(f,'utf8').includes(sdRepair.MARK)){fs.unlinkSync(f);moved++}
for(const [f,t] of want)if(!fs.existsSync(f)||fs.readFileSync(f,'utf8')!==t){fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,t);moved++}
const NOTE='# Site Diagnosis',old=fs.existsSync('_redirects')?fs.readFileSync('_redirects','utf8'):'',rest=old.split(NOTE)[0].trimEnd(),text=[rest,...(lines.length?[NOTE,...lines]:[])].filter(Boolean).join('\n')
if(text!==old.trimEnd()){if(text)fs.writeFileSync('_redirects',text+'\n');else fs.unlinkSync('_redirects')}
console.log(`${files.length} pages looked at, ${changed} repaired, ${moved} redirects changed`)
