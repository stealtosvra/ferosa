/* Ferosah for apps: the real products, prices and pictures of ferosah.com, and the way back to its cart. No key, nothing private.
   import {openShop, cartLink} from 'https://ferosah.com/app/shop.mjs'
   The files are the ones the shop itself uses, so there is no second list to keep up to date. Guide: ferosah-app-guide.md */
const HOME=new URL('../',import.meta.url).href,NO=/^[A-Z]{2,4}-[A-Z0-9]{1,16}(-\d+)?$/i
const text=async(f,fresh)=>{const r=await fetch(HOME+f,{credentials:'omit',cache:fresh?'no-cache':'default'});if(!r.ok)throw Error(`${f}: ${r.status}`);return r.text()}
const data=t=>{t=t.replace(/^\s*(?:\/\*[\s\S]*?\*\/\s*)*/,'');const m=/^(?:window\.\w+|\(window[^\n]*?\)\["[^"]*"\])\s*=\s*/.exec(t);if(!m)throw Error('The catalogue has another form');return JSON.parse(t.slice(m[0].length).trim().replace(/;$/,''))}
const num=v=>{const n=parseFloat(v);return Number.isFinite(n)?n:null}
/* millimetres: the shop's own field first, else what the name says ("15x21mm", "8mm") */
const N='((?:\\d+(?:\\.\\d+)?|\\.\\d+))',MM=new RegExp(`(?<![\\d.])${N}(?:\\s*[-~]\\s*[\\d.]+)?\\s*(?:mm)?\\s*(?:x\\s*${N}\\s*(?:mm)?\\s*)?(?:x\\s*${N}\\s*)?mm`,'i')
const SEED={'15/0':1.5,'13/0':1.7,'12/0':1.9,'11/0':2.1,'10/0':2.3,'8/0':3,'6/0':4,'5/0':4.5},GAUGE={10:2.59,12:2.05,14:1.63,15:1.45,16:1.29,17:1.15,18:1.02,19:.91,20:.81,21:.72,22:.64,23:.57,24:.51,25:.45,26:.4,27:.36,28:.32,30:.25,32:.2,34:.16}
const sizeOf=i=>{const n=`${i.dims||''} ${i.name}`,m=MM.exec(n),own=num(i.size),a=m?[m[1],m[2],m[3]].filter(Boolean).map(Number):[];if(own)return {mm:own,all:a.includes(own)?a:[own]};if(a.length)return {mm:Math.max(...a.slice(0,2)),all:a}
 const k=(/\b(\d{1,2}\/0)\b/.exec(n)||[])[1],g=(/\b(\d{2})\s?(?:-\s?)?(?:ga\b|gauge)/i.exec(n)||/wire/i.test(n)&&/\b(\d{2})\s?g\b/i.exec(n)||[])[1],z=SEED[k]||GAUGE[g]||null;return {mm:z,all:z?[z]:[]}}   // standard sizes of seed beads and wire
/* how many pieces one pack holds; null when it is sold by weight, length or it is not said */
const piecesOf=i=>{const p=/^\s*(\d[\d,]*)\s*(?:pcs?|pieces?|beads?|ea(?:ch)?)\b/i.exec(i.perUnit||'');if(p)return +p[1].replace(/,/g,'')*(+i.bundle||1);if(/^FL-/.test(i.pid)){const n=/^(\d{1,4})\s+(?=\D)(?!(?:ft|feet|m|yds?|yards?|met(?:re|er)s?|gms?|g|grams?|strands?|mm|ins?|inch(?:es)?|rolls?|skeins?|spools?|sheets?)\b)/i.exec(i.name);return n?+n[1]:null}return null}
/* the colour family: the shop's own field first, else the first colour the name says ("Silver Plated", "Lt Blue"). '' when it says none */
const COLOURS=[['Multicolour',/multi|mixed|assorted|rainbow/i],['Rose Gold',/rose gold/i],['Gold',/\bgold(?:en)?\b|\bg\/p\b/i],['Silver',/\bsilver\b|platinum|\bs\/p\b|stainless|rhodium|tibetan style/i],['Copper',/copper/i],['Bronze',/bronze|antique brass/i],['Brass',/\bbrass\b/i],['Gunmetal',/gun ?metal|hematite/i],['Black',/black|\bjet\b/i],['White',/white|ivory|cream/i],['Clear',/\bclear\b|transparent|crystal clear/i],['Turquoise',/turquoise|aqua|teal/i],['Blue',/blue|navy|sapphire|lapis/i],['Green',/green|olive|emerald|jade|peridot/i],['Purple',/purple|violet|lilac|lavender|amethyst/i],['Pink',/pink|fuchsia|magenta|rose quartz/i],['Red',/\bred\b(?! copper)|ruby|garnet|burgundy/i],['Orange',/orange|coral|peach/i],['Yellow',/yellow|amber|citrine/i],['Brown',/brown|coffee|\btan\b|wood|tiger eye/i],['Gray',/gr[ae]y/i]]
const colourOf=i=>i.color||COLOURS.map(([c,re])=>[c,i.name.search(re)]).filter(x=>x[1]>=0).sort((a,b)=>a[1]-b[1]).map(x=>x[0])[0]||''
const SHAPES=[['bicone',/bicone/i],['rondelle',/rondelle|roundel/i],['cube',/\bcubes?\b/i],['tile',/\btilas?\b/i],['triangle',/triangle/i],['square',/\bsquare\b/i],['teardrop',/tear ?drop|\bdrops?\b|magatama/i],['oval',/\boval\b|\brice\b/i],['tube',/\btubes?\b|bugle/i],['coin',/\bcoin\b|lentil|\bflat round\b/i],['heart',/\bheart/i],['flower',/flower/i],['star',/\bstars?\b/i],['leaf',/\bleaf\b|leaves/i],['cylinder',/delica|cylinder/i],['round',/\bround\b|\bseed\b|rocaille|pearls?\b/i]]
const shapeOf=i=>{if(i.shape)return i.shape.toLowerCase();const n=`${i.name} ${i.type||''}`.replace(/[\d.]+\s*-?\s*(?:gm?s?|grams?)[\s.\/-]*(?:tubes?|tb)\b|\btubes?\s*$|\/\s*tubes?\b/gi,' ');return (SHAPES.find(([,re])=>re.test(n))||[''])[0]}   // "22gm tube" is how it is sold
/* Which products a piece of beaded jewellery is made of, and what each one is. By department first; the names only correct what sits in the wrong one.
   '' = not for a design: tools, needles, glue, books, kits, storage, displays, yarn, craft and sample cards */
const DEP=[[/^Tools|^Books|^Storage|^Looms/i,''],[/^Bezels & Cab/i,'cabochon'],[/^Beads > Bezels & Cab|^Findings > (?!Clasps)/i,'finding'],[/^Findings > Clasps/i,'clasp'],[/Charms & Stampings/i,'charm'],[/^String(?:ing)? & Chain > Chain/i,'chain'],[/^String(?:ing)? & Chain/i,'cord'],[/^Wire/i,'wire'],[/^Beads|Beads(?: >|$)/i,'bead']]
const NEVER=/\bkits?\b|\byarn\b|knitting|sm(?:a?m)?pl(?:e)? card|\bsample|superduo board|bookmark|book mark|\bsheets?\b|leather fabric|imitation leather, garment|ultra ?suede|micro.?fiber|mask mates|tool set|nylon spring clamps|spi?r?ral maker|gizmo|looper|tassel maker|\bpliers?\b|\bneedles? (?:large|lge|eye|beading)|shower part/i
const TYPE_NO=/^(?:Bead Kits|Finding Kits|Chain Kit|Miyuki Card|Ultrasuede|Ultra Mirco|Create Reck|Add a Bead Book|Shower Parts|Warehouse|Fish Leather|Split Suede)/i
const UNDRILLED=/rivoli|chaton|flat ?back|hot ?fix|\bcabochons?\b|\bcabs?\b/i,ALSO=/sequins?\b(?!.*\bpins?\b)|paillette|^\d+ (?:twist|handmade) .*foil glass|bead mix\b/i
const kindOf=(i,dep)=>{const n=i.name;if(NEVER.test(n)||TYPE_NO.test(i.type||''))return '';dep=dep.replace(/^Ferosa the Beads Lady(?: > )?/i,'');let k=(DEP.find(([re])=>re.test(dep))||[])[1]
 if(k===undefined){if(ALSO.test(n))return 'bead';if(dep)return '';k=/tarnish|\bwire\b|\d ?ga\b/i.test(n)?'wire':/clasp/i.test(n)?'clasp':/thread|cord\b/i.test(n)?'cord':/\bbeads?\b/i.test(n)?'bead':''}
 if(k==='bead'&&UNDRILLED.test(n+' '+(i.type||''))&&!/2 ?h(?:o?l|ole)|matubo/i.test(n+' '+(i.type||'')))return 'cabochon';return k}
const MAKES=/^(?:Beads|Findings|Stringing & Chain|Wire|Kits)/i
const sha=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(b=>b.toString(16).padStart(2,'0')).join('').slice(0,32)

/* {all:true} gives every product of the shop. Left out, there is only what a beaded piece can be made of */
export async function openShop({all:every=false}={}){
 const [cat,live]=await Promise.all([text('catalog-data.js').then(data),text('app/live.json',true).then(JSON.parse).catch(()=>({stock:[],edits:{}}))])
 const cats=new Map(cat.categories.map(c=>[c.id,{...c}])),edits=Object.entries(live.edits||{}).map(([k,e])=>[/^([ic]):(.+):(\w+)$/.exec(k),e]).filter(([m,e])=>m&&e),fix=new Map()
 for(const [m,e] of edits){if(m[1]==='c'){const c=cats.get(m[2]);if(c&&String(c[m[3]]??'')===String(e.was??''))c[m[3]]=e.v}else(fix.get(m[2])||fix.set(m[2],[]).get(m[2])).push([m[3],e])}
 const pathOf=id=>{const L=[];for(let c=cats.get(id),n=0;c&&n++<8;c=cats.get(c.parent))L.unshift(c.name);return L}
 const stock=new Map(live.stock.map(s=>[s.pid,s])),gone=new Set((cat.discontinued||[]).map(s=>String(s).toLowerCase())),all=new Map(),got=new Map()
 const make=(i,inStore,file,dep)=>{for(const [k,e] of fix.get(i.pid)||[])if(String(i[k]??'')===String(e.was??''))i={...i,[k]:e.v}
  const z=sizeOf(i),s=stock.get(i.pid),department=dep||pathOf(i.catId).join(' > '),price=num(i.price)
  const kind=kindOf(i,department);if(!kind&&!every)return null
  if(!price||gone.has(String(i.sku||'').toLowerCase())||s&&s.removed)return null
  return Object.freeze({no:i.pid,name:i.name,kind:kind||'other',department,price,currency:'TTD',soldBy:i.unit||'',pack:i.perUnit||'',pieces:piecesOf(i),sizeMm:z.mm,sizes:z.all,colour:colourOf(i),shape:shapeOf(i),material:i.material||'',brand:i.brand||'',description:i.description||'',inStore:!!(inStore||s),
   url:HOME+'?p='+encodeURIComponent(i.pid),photo:i.photo||(i.img===0?'':i.img)||(i.sku&&/beadsmith/i.test(i.supplier||'')?`https://www.beadsmith.com/site/Product_Images/${encodeURIComponent(i.sku)}_00.default.jpg`:''),file})}
 const keep=(L)=>L.filter(Boolean).map(p=>{const was=all.get(p.no);if(was)return was;all.set(p.no,p);return p})
 const part=n=>got.get(n)||got.set(n,text(cat.parts[n].file).then(t=>{const d=data(t),rows=Array.isArray(d)?d:d.i,def=d.d||{};return keep(rows.map(i=>make({...def,...i},false,n)))}).catch(e=>{got.delete(n);throw e})).get(n)
 let store;const inStore=()=>store||(store=text('legacy-data.js').then(t=>{const L=data(t);return keep(L.items.map(([,pid,name,price,photo,path])=>make({pid,name,price,photo:photo?HOME+(L.photos||'images/legacy/')+photo:''},true,-1,path))).concat(keep(live.stock.filter(s=>!s.removed).map(s=>make({...s,photo:s.img&&!/^https?:/.test(s.img)?HOME+s.img:s.img},true,-1,(s.categoryPath||[]).map(c=>c.name).join(' > ')))))}).catch(e=>{store=null;throw e}))
 return {
  updated:live.at||cat.published,
  /* [{id,name,count}] – what is on order from suppliers, by department (count is before kits, samples and the like are left out). In-store products come from inStore() */
  departments:cat.parts.map((p,id)=>({id,name:pathOf(p.root).join(' > '),count:p.count})).filter(d=>every||MAKES.test(d.name)),
  inStore,                                    // products in the store in Trinidad
  department:id=>part(id),                    // products of one department, asked for once
  /* one product by its number; products in the store are looked at first */
  async product(no){no=String(no).toUpperCase().replace(/^FL-0+(?=\d)/,'FL-');if(all.has(no))return all.get(no);await inStore();for(let n=0;n<cat.parts.length&&!all.has(no);n++)if(every||MAKES.test(pathOf(cat.parts[n].root).join(' > ')))await part(n);return all.get(no)||null},
  /* words, kind, colour, shape, size: filter(list, {words:'gold', kind:'bead', minMm:4, maxMm:8}) */
  filter:(list,{words='',kind,colour,shape,minMm,maxMm,maxPrice}={})=>{const w=words.toLowerCase().split(/\s+/).filter(Boolean);return list.filter(p=>(!kind||p.kind===kind)&&(!colour||p.colour.toLowerCase()===colour.toLowerCase())&&(!shape||p.shape.toLowerCase()===shape.toLowerCase())&&(minMm==null||p.sizeMm>=minMm)&&(maxMm==null||p.sizeMm!=null&&p.sizeMm<=maxMm)&&(maxPrice==null||p.price<=maxPrice)&&(!w.length||w.every(x=>`${p.name} ${p.no} ${p.colour} ${p.shape} ${p.material} ${p.brand} ${p.department}`.toLowerCase().includes(x))))}
 }}
/* a picture that may be used in 3D and on a canvas (img.crossOrigin='anonymous'); '' when there is none */
export async function picture(p){if(!p.photo)return '';if(p.photo.startsWith(HOME))return p.photo;if(!/beadsmith\.com\/site\/Product_Images\//.test(p.photo))return '';const c=await sha(p.photo.split('?')[0]);return `https://ferosa-pics-${c[0]<'8'?1:2}.stealtosvra.workers.dev/img/${c}.webp`}
/* packs to buy for a number of beads; null when the shop does not say how many are in a pack */
export const packsFor=(p,beads)=>p.pieces?Math.max(1,Math.ceil(beads/p.pieces)):null
export const total=lines=>Math.round(lines.reduce((a,l)=>a+l.product.price*l.qty,0)*100)/100
/* the link that hands a design to the shop: [{product, qty}] with qty in packs. The customer sees the list there and says yes; the shop uses its own prices */
export function cartLink(lines,name=''){const m=new Map();for(const {product:p,qty} of lines){const q=Math.floor(qty);if(!p||!NO.test(p.no)||!(q>0))throw Error('Give a product of the shop and a quantity');m.set(p.no,{p,q:Math.min(999,(m.get(p.no)?.q||0)+q)})}if(!m.size||m.size>100)throw Error('A design needs 1 to 100 different products');const f=[...new Set([...m.values()].map(x=>x.p.file).filter(n=>n>=0))]
 return HOME+'#add='+[...m].map(([no,x])=>no+'*'+x.q).join(',')+(f.length?'&in='+f.join('.'):'')+(name?'&design='+encodeURIComponent(String(name).slice(0,60)):'')}
/* hands a design over from the app: inside the shop's Studio tab the shop takes it without loading again; anywhere else its page opens */
export function sendToShop(lines,name=''){const u=cartLink(lines,name);if(window.parent!==window)window.parent.postMessage({ferosa:'design',hash:u.slice(u.indexOf('#'))},new URL(HOME).origin);else location.href=u}
