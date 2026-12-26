/* Puts the shop's own prices into the website's files. When the owner changes the pricing rule, the admin sends the new price list to the order system
   (orders are checked against it); this takes it from there, so the website, the department pages and the Bead Studio (studio.mjs, right after this) show the same.
   Only products from suppliers (data/*.js, catalog-data.js, shop/*.html); what is in the store has its own live prices. Runs in now.yml.
   node .github/prices.mjs            asks the order system
   node .github/prices.mjs file.json  takes its answer from a file */
import fs from 'node:fs'
const api='https://ferosa-shop.stealtosvra.workers.dev/api?action=prices',read=f=>fs.readFileSync(f,'utf8')
const ask=async()=>{for(let i=0;i<3;i++){try{const r=await fetch(api,{signal:AbortSignal.timeout(60000)}),j=await r.json();if(j.ok&&typeof j.list==='string')return j}catch{}await new Promise(r=>setTimeout(r,4000))}throw Error('The order system did not answer')}
const src=process.argv[2]?JSON.parse(read(process.argv[2])):await ask(),now=new Map()
for(const r of src.list.split('|')){const [k,v]=r.split(':'),n=Number(v);if(k&&v&&Number.isFinite(n)&&n>0)now.set(k,n)}
if(!now.size){console.log('prices: no list yet');process.exit()}
const parse=f=>{const t=read(f),at=/^\s*(?:\/\*[\s\S]*?\*\/\s*)?(?:window\.CATALOG_DATA|\(window[^\n]*?\)\["[^"]*"\])\s*=\s*/.exec(t);if(!at)throw Error('Another form: '+f);const tail=/;?\s*$/.exec(t)[0];return {f,head:at[0],tail,o:JSON.parse(t.slice(at[0].length,t.length-tail.length))}}
const cat=parse('catalog-data.js'),parts=fs.readdirSync('data').filter(f=>f.endsWith('.js')).map(f=>parse('data/'+f)),rows=p=>p===cat?p.o.items:Array.isArray(p.o)?p.o:p.o.i||[]
let all=0,known=0,n=0;const odd=[],changed=new Set()
for(const p of [cat,...parts])for(const i of rows(p)){all++;const to=now.get(i.pid);if(to===undefined)continue;known++;const was=Number(i.price);if(!(was>0)||was===to)continue
 if(to<was/5||to>was*5){odd.push(`${i.pid} ${was} -> ${to}`);continue}   // more likely a slip than a price
 i.price=to.toFixed(2);changed.add(p);n++}
if(known<all*.8)throw Error(`Only ${known} of ${all} products are in the price list: nothing written`)
const r=src.rule,S=cat.o.settings,rule=r&&r.bands&&{priceMode:r.mode,multiplier:r.mult,...(r.bands.length?{priceBands:r.bands}:{})};if(rule&&Object.keys(rule).some(k=>JSON.stringify(S[k])!==JSON.stringify(rule[k]))){Object.assign(S,rule);changed.add(cat)}
if(n){cat.o.published=new Date().toISOString();changed.add(cat)}   // visitors who were here before fetch the lists again
for(const p of changed)fs.writeFileSync(p.f,p.head+JSON.stringify(p.o)+p.tail)
/* the plain department pages: every card is a link with the product number, and its price */
let pages=0;for(const f of fs.readdirSync('shop').filter(f=>f.endsWith('.html'))){const t=read('shop/'+f),s=t.replace(/(<a class="card" href="[^"]*[?&#]p=([A-Z]{2,4}-[\w-]+)"[^>]*>(?:(?!<\/a>)[\s\S])*?<span class="p">TT\$)([\d.,]+)(<\/span>)/g,(m,a,no,v,z)=>{const to=now.get(no),was=Number(v.replace(/,/g,''));return to===undefined||!/^FB-/.test(no)||to===was||to<was/5||to>was*5?m:a+to.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g,',')+z});if(s!==t){fs.writeFileSync('shop/'+f,s);pages++}}
console.log(`prices: ${known} of ${all} products looked up, ${n} new prices, ${pages} department pages`+(odd.length?`; left as they are, please look: ${odd.slice(0,20).join(', ')}`:''))
