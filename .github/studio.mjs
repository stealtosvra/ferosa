/* Keeps the Bead Studio's prices the same as the shop's. The app carries its own list of products with their 3D shapes; this compares it with the shop's catalogue and writes only the differences:
   studio/prices.json {at, price:{number:price}, gone:[numbers no longer sold]}. app/studio-bridge.js puts them in when the app opens. Runs every hour in now.yml; without studio/ it does nothing.
   By hand, in the site folder: node .github/studio.mjs */
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
const D='studio/',OUT=D+'prices.json'
if(!fs.existsSync(D+'index.html')){console.log('no Studio yet');process.exit()}
globalThis.fetch=async u=>{const f=decodeURIComponent(new URL(u).pathname);return fs.existsSync(f)?new Response(fs.readFileSync(f)):new Response('',{status:404})}   // the shop's own module, reading the files here
const {openShop}=await import(pathToFileURL(process.cwd()+'/app/shop.mjs').href),shop=await openShop({all:true}),now=new Map()
for(const L of [await shop.inStore(),...await Promise.all(shop.departments.map(d=>shop.department(d.id)))])for(const p of L)now.set(p.no,p)
const mine=fs.readdirSync(D).filter(f=>/^catalog.*\.json$/.test(f)).flatMap(f=>{const d=JSON.parse(fs.readFileSync(D+f,'utf8'));return Array.isArray(d)?d:d.items||[]})
if(!mine.length||now.size<1000)throw Error('A list is empty: nothing written')
const price={},gone=[];for(const i of mine){const p=now.get(i.sku);if(!p)gone.push(i.sku);else if(p.price!==i.price)price[i.sku]=p.price}
if(gone.length>mine.length/4)throw Error(`${gone.length} of ${mine.length} products are not in the shop: the lists do not fit, nothing written`)
// what a design kit may hold, with the shop's price and name: the order system reads it (studio/kit-prices.json)
const KIT=D+'kit-prices.json',store=JSON.parse(fs.readFileSync(D+'catalog-3d.json','utf8')).items,kit={};for(const i of store){const p=now.get(i.sku);if(p&&p.price>0&&i.stockStatus!=='out_of_stock')kit[i.sku]=[p.price,i.name||i.title]}
const kt=JSON.stringify({items:kit});if(!fs.existsSync(KIT)||fs.readFileSync(KIT,'utf8')!==kt)fs.writeFileSync(KIT,kt)
const text=JSON.stringify({price,gone:[...new Set(gone)].sort()}),was=fs.existsSync(OUT)?JSON.parse(fs.readFileSync(OUT,'utf8')):null,same=was&&JSON.stringify({price:was.price,gone:was.gone})===text,at=shop.updated
if(!same||was.at!==at)fs.writeFileSync(OUT,JSON.stringify({at,...JSON.parse(text)}))
console.log(`studio: ${mine.length} products, ${Object.keys(price).length} new prices, ${gone.length} no longer sold`+(same?', no change':''))
