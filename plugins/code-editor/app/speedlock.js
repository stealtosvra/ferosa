/* ---------- Speed Lock ---------- the parts that give the website its 100 in Google PageSpeed (reached on 24 December 2026). An update that takes one away or makes it
   heavy is stopped before it is published (publish.js here, publish.js of Site Diagnosis), and GitHub looks after each update (.github/speed-lock.mjs reads this same file). */
const coLock={ KEY:'speed-lock',
 on:()=>{try{return localStorage.getItem(coLock.KEY)!=='off'}catch{return true}},
 set:v=>{try{v?localStorage.removeItem(coLock.KEY):localStorage.setItem(coLock.KEY,'off')}catch{}},
 // the most bytes a file may have: today's size and some room to grow
 MAX:{'index.html':125000,'plugins/start-beadstore.json':690000,'plugins/extensions/pack.css':20000,'plugins/extensions/image-source.js':12000,'plugins/extensions/stock-receipts-v14.js':30000},
 PARTS:{'index.html':[
  ['First products in the page',t=>/<!--NOW1-->[\s\S]*?<!--\/NOW1-->/.test(t)],
  ['Loading cover',t=>/<div id="st0"/.test(t)&&/#st0:has\(section\)/.test(t)],
  ['First pictures drawn before the shop starts',t=>/querySelector\("#st0 img"\)/.test(t)&&/\.decode\(\)/.test(t)],
  ['First pictures asked for early',t=>/<!--NOW-->[\s\S]*?<!--\/NOW-->/.test(t)],
  ['The cover shows the shop\'s own first products',t=>/window\.ferosaNow=\{[\s\S]*?"first":\[/.test(t)],
  ['The first products stay until the shop is ready',t=>/#preload #st0~\.pl-in/.test(t)],
  ['Shop, styles and font asked for early',t=>['plugins/start-beadstore.json','plugins/extensions/pack.css','/fonts/inter.woff2'].every(f=>new RegExp('<link rel="preload"[^>]*'+f.replace(/[./]/g,'\\$&')).test(t))],
  ['No code from other websites at the start',t=>!/<script\b[^>]*\bsrc=["']https?:/i.test(t)],
  ['Title, description and language',t=>/<html[^>]*\blang=/.test(t)&&/<title>[^<]{10,}/.test(t)&&/<meta name="description" content="[^"]{50,}/.test(t)&&/name="viewport"/.test(t)]],
  'plugins/start-beadstore.json':[
  ['First cards first, the rest in small steps',t=>/patch\.turn/.test(t)],
  ['Prices without the browser\'s slow number format',t=>/money=e=>settings\.currency\+\(Number\(e\)\|\|0\)\.toFixed/.test(t)],
  ['Your own wording is put on the page once',t=>/TXT\.key===q/.test(t)],
  ['The shop notes how often it draws',t=>/ferosa-draw/.test(t)&&/ferosa-cover-differs/.test(t)]],
  'plugins/extensions/stock-receipts-v14.js':[['Stock that stayed the same draws nothing',t=>/same\(it\.qty,r\.qty\)/.test(t)]],
  'plugins/extensions/image-source.js':[['Small pictures on the cards',t=>/ferosaNow/.test(t)&&/small/.test(t)]]},
 // '' when all is well, else what would be lost
 check:(path,text)=>{const name=path.replace(/^\//,'');if(text===null)return coLock.MAX[name]?name+' would be deleted':'';const L=(coLock.PARTS[name]||[]).filter(([,f])=>!f(text)).map(([n])=>n),max=coLock.MAX[name],size=max?new TextEncoder().encode(text).length:0;if(size>max)L.push(`${name} would be ${Math.round(size/1000)} KB, the most is ${Math.round(max/1000)} KB`);return L.join('; ')},
 stop:(path,text)=>{const w=coLock.on()&&coLock.check(path,text);if(w)throw new Error('🔒 Speed Lock stopped this. It would lose: '+w+'. Nothing was published. To publish anyway, turn the lock off in Site Diagnosis › Speed.')} };
