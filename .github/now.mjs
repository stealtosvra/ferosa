/* Builds the newest stock and the public shop settings into index.html (between <!--NOW--> and <!--/NOW-->), with a preload for the first two pictures.
   The shop still asks the order system right after it opens; this only makes the first drawing the right one. Only what every visitor may read already is used.
   node .github/now.mjs            asks the order system (.github/workflows/now.yml runs it every hour)
   node .github/now.mjs file.json  takes {public, webStock} from a file */
import fs from 'node:fs'
import crypto from 'node:crypto'
const read=f=>fs.readFileSync(f,'utf8'),data=f=>{const t=read(f);return JSON.parse(t.slice(t.indexOf('= {')+2).replace(/;?\s*$/,''))}
const cat=JSON.parse(/"settings":(\{.*?\})/.exec(read('catalog-data.js'))[1]),api='https://ferosa-shop.stealtosvra.workers.dev/api'   // the order system on Cloudflare
const ask=async a=>{for(let i=0;i<3;i++){try{const r=await fetch(api+'?action='+a,{signal:AbortSignal.timeout(40000)}),j=await r.json();if(j.ok)return j}catch(e){}await new Promise(r=>setTimeout(r,4000))}throw Error('The order system did not answer: '+a)}
const src=process.argv[2]?JSON.parse(read(process.argv[2])):{public:await ask('public'),webStock:await ask('webStock')}
const config=src.public&&src.public.config;if(!config||typeof config!=='object'||!Array.isArray(src.webStock.items))throw Error('Unexpected answer')
if(/"(adminKey|key|token|secret|password)"\s*:/i.test(JSON.stringify(config)))throw Error('Something private is in the public settings: nothing written')
/* the newest 60, and only the fields a card needs: when the live answer says the same, the shop does not have to draw again.
   The number in stock stays even when it is empty: "left out" is not the same as "empty" to the shop, and it would draw everything twice */
const KEEP=['id','pid','sku','name','catId','categoryPath','qty','lowAt','unit','perUnit','bundle','pack','price','img','color','size','brand','type','catalogEdit','removed','at']
const inStore=i=>i.pack>0||((i.categoryPath||[])[0]||{}).name===cat.name
const stock=src.webStock.items.filter(i=>i&&i.pid&&i.at).sort((a,b)=>b.at-a.at).slice(0,60).map(i=>Object.fromEntries(KEEP.filter(k=>i[k]!==undefined&&(i[k]!==''||k==='qty')).map(k=>[k,i[k]])))
/* pictures saved as img/<code>.webp get the supplier's own address back, the way plugins/extensions/image-source.js does it: the code is the start of its SHA-256 */
const SITE='https://www.beadsmith.com/site/Product_Images/',sum=u=>crypto.createHash('sha256').update(u).digest('hex').slice(0,32);let list,lost=0
for(const i of stock){const code=(/^(?:https?:\/\/(?:www\.)?ferosah\.com)?\/?img\/([a-f0-9]{32})\.webp/i.exec(i.img||'')||[])[1];if(!code)continue
 let u=['_00.default.jpg','_00_default.jpg'].map(e=>SITE+encodeURIComponent(i.sku||'')+e).find(u=>sum(u)===code)
 if(!u){list=list||JSON.parse(read('plugins/extensions/picture-codes.json'));u=list[code]&&(/^https?:/.test(list[code])?list[code]:SITE+list[code])}
 if(u)i.img=u;else lost++}
/* a photo kept inside the record itself becomes a small file, so the page stays light */
const DIR='images/now/',keep=new Set();for(const i of stock){const m=/^data:image\/(webp|jpeg|png);base64,([A-Za-z0-9+/=]+)$/.exec(i.img||'');if(!m){if(/^data:/.test(i.img||''))delete i.img;continue}
 const bytes=Buffer.from(m[2],'base64'),name=crypto.createHash('sha256').update(bytes).digest('hex').slice(0,16)+'.'+m[1];fs.mkdirSync(DIR,{recursive:true});fs.writeFileSync(DIR+name,bytes);keep.add(name);i.img=DIR+name}
/* the first two cards, as the shop sorts them: newest first */
// our own copy on Cloudflare when there is one, as plugins/extensions/image-source.js asks for it
const own=((config.texts||{})['__ferosa_image_source_v1']||'cloudflare')!=='original',none=own&&fs.readFileSync('plugins/extensions/picture-missing.bin'),copy=u=>{if(!own)return '';const c=sum(u),has=[0,1,2,3].every(i=>{const v=parseInt(c.slice(i*8,i*8+8),16)%(none.length*8);return none[v>>3]&1<<(v&7)});return has?'':`https://ferosa-pics-${c[0]<'8'?1:2}.stealtosvra.workers.dev/img/${c}.webp`}
/* the first page of cards: our copies are up to 900 pixels wide and a card shows about 300, so these get a small file of their own. The shop learns their names
   from ferosaNow.small (image-source.js uses them for cards only; the product window keeps the large one). Without sharp the ones that are there stay in use */
/* in the order of the shop's own first page: what is new to the shop comes first, a product it already had (the old list, the base catalogue) keeps its place further down */
const had=new Set([...[...read('legacy-data.js').matchAll(/\[(\d+),"([^"]+)"/g)].map(m=>m[2]),...data('catalog-data.js').items.map(i=>i.pid)])
const shown=stock.filter(i=>!i.removed&&inStore(i)&&i.name&&+i.price>0&&!had.has(i.pid)),first=shown.slice(0,6).map(i=>i.pid),tiny=[];let sharp=null;try{sharp=(await import(process.env.SHARP||'sharp')).default}catch{}
for(const i of shown.slice(0,48)){const u=/beadsmith\.com\/site\/Product_Images\//.test(i.img||'')&&copy(i.img.split('?')[0]);if(!u)continue;const c=sum(i.img.split('?')[0]),name='s-'+c+'.webp'
 if(!fs.existsSync(DIR+name)){if(!sharp)continue;try{const r=await fetch(u,{signal:AbortSignal.timeout(20000)});if(!r.ok)continue;const b=await sharp(Buffer.from(await r.arrayBuffer())).resize(330,330,{fit:'inside',withoutEnlargement:true}).webp({quality:72,effort:6}).toBuffer();fs.mkdirSync(DIR,{recursive:true});fs.writeFileSync(DIR+name,b)}catch{continue}}
 keep.add(name);tiny.push(c)}
if(fs.existsSync(DIR))for(const f of fs.readdirSync(DIR))if(!keep.has(f))fs.unlinkSync(DIR+f)
const small=u=>/beadsmith\.com\/site\/Product_Images\//.test(u)?(tiny.includes(sum(u))?'/'+DIR+'s-'+sum(u)+'.webp':copy(u)||u+'?resizeid=2&resizeh=300&resizew=300'):/images\/legacy\/[^/]+\.jpe?g$/.test(u)?u.replace(/images\/legacy\/([^/]+)\.jpe?g$/,'images/legacy/t/$1.webp'):u
const legacy=[1,2].map(n=>'images/legacy/t/FL-'+n+'.webp'),pics=[...shown.map(i=>i.img?small(i.img):''),...legacy].slice(0,2).filter(Boolean)
const esc=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;'),json=o=>JSON.stringify(o).replaceAll('<','\\u003c').replace(/[\u2028\u2029]/g,' ')
const block='<!--NOW-->'+pics.map(u=>`<link rel="preload" as="image" href="${esc(u)}" fetchpriority="high">`).join('')+`<script>window.ferosaNow=${json({stock,config,small:tiny,first})};try{localStorage.getItem("ferosa-public")?document.documentElement.classList.add("again"):localStorage.setItem("ferosa-public",JSON.stringify(ferosaNow.config))}catch(e){}</script><!--/NOW-->`
/* class "again": this visitor was here before, everything is on the device, so the cover shows only the beads (products would appear, vanish and come back).
   the same first products as plain HTML in the loading cover: the visitor sees them at once, before the shop's own code has started */
const cards=shown.slice(0,6).filter(i=>i.img).map((i,n)=>`<article><img decoding="sync" src="${esc(small(i.img))}" alt="${esc(i.name)}" width="330" height="330"${n<2?' fetchpriority="high"':''}><p>${esc(i.name.length>24?i.name.slice(0,23)+'…':i.name)}<b>${esc((cat.currency||'TT$')+(+i.price).toFixed(2))}</b></p></article>`).join('')
let page=read('index.html');const was=page;if(!page.includes('<!--NOW1-->'))page=page.replace('<span>the Beads Lady</span></div>','$&<!--NOW1--><!--/NOW1-->')   // the place got lost in an update: put it back
const next=page.replace(/<!--NOW1-->[\s\S]*?<!--\/NOW1-->/,()=>'<!--NOW1-->'+(cards?'<section>'+cards+'</section>':'')+'<!--/NOW1-->').replace(/<!--NOW-->[\s\S]*?<!--\/NOW-->/,()=>block);if(!next.includes(block))throw Error('index.html has no place for it')
if(block.length>60000)throw Error('The start data is too big: '+block.length)
/* for the designer app (app/shop.mjs): what is in stock now and the owner's corrections of names and colours. The same public answers, as a file */
{const LIVE=['pid','sku','name','price','qty','unit','perUnit','bundle','img','color','size','shape','material','brand','type','categoryPath','removed'],full=src.webStock.items.filter(i=>i&&i.pid).map(i=>Object.fromEntries(LIVE.filter(k=>i[k]!==undefined&&i[k]!==''&&!/^data:/.test(i[k])).map(k=>[k,k==='categoryPath'?i[k].map(c=>({name:c.name})):(stock.find(s=>s.pid===i.pid)||i)[k]]))),body=JSON.stringify({stock:full,edits:config.edits||{}});let was='';try{const o=JSON.parse(read('app/live.json'));was=JSON.stringify({stock:o.stock,edits:o.edits})}catch{}
 if(body!==was){fs.mkdirSync('app',{recursive:true});fs.writeFileSync('app/live.json',JSON.stringify({at:new Date().toISOString(),...JSON.parse(body)}))}}
if(next!==was)fs.writeFileSync('index.html',next)
console.log(next===was?'Nothing new':'Written',stock.length+' items in stock,',pics.join(' '),lost?lost+' pictures not found':'')
