/* Help & Information: puts the same links at the bottom of every page of its own, the list of topics beside the help and policy pages, and terms, privacy and contact on the first help page.
   Last step of .github/workflows/sitemap.yml. By hand, in the site folder: node plugins/help-info/build.mjs   Safe to run again. */
import fs from 'node:fs'
import path from 'node:path'
const D='plugins/help-info/',V=JSON.parse(fs.readFileSync(D+'package.json','utf8')).version,G=JSON.parse(fs.readFileSync(D+'pages.json','utf8')),NAME='Ferosa the Beads Lady',BASE='https://ferosah.com/'
const e=t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'),url=f=>f[0]==='#'?'/'+f:'/'+f
const css=n=>`<link rel="stylesheet" href="/${D}app/${n}.css?v=${V}">`,[first,...rest]=NAME.split(' ')
const FOOT=`<footer><div class="in"><div class="hf"><div class="hf-a"><p class="hf-n"><b>${first}</b> <em>${rest.join(' ')}</em><small>Beads &amp; jewellery supplies · Trinidad &amp; Tobago</small></p><nav class="hf-l" aria-label="Shop"><a href="/shop/">All Departments</a><a href="/shop/in-store/">In Store</a><a href="/studio/">Bead Studio</a><a href="/updates/">Store Updates</a><a href="/ferosa-harold.html">Ferosa Harold Designs</a></nav><p class="hf-b"><a href="/help/">Help &amp; Information</a><a href="/#contact">Contact Us</a></p></div><div class="hf-z"><span>© ${NAME}</span><nav aria-label="Terms and privacy"><a href="/terms.html">Terms</a><a href="/privacy.html">Privacy</a><a href="/privacy-centre.html">Privacy Centre</a><a href="/cookies.html#cookie-settings">Cookies</a></nav></div></div></div></footer>`
const nav=f=>`<nav class="hn" aria-label="Help topics">${G.map(g=>`<p>${e(g.group)}</p><div>${g.pages.map(([,i,t,,u])=>`<a href="${url(u)}"${u===f?' aria-current="page"':''}>${i} ${e(t)}</a>`).join('')}</div>`).join('')}</nav>`
const card=(g,icon)=>`<section class="card" data-hi><h2>${icon} ${e(g.group)}</h2><p>${g.pages.length>1?'What you agree to, what we keep about you, and your choices.':'We answer as soon as we can.'}</p><ul>${g.pages.map(([,,t,d,u])=>`<li data-t="${e(d.toLowerCase())}"><a href="${url(u)}">${e(t)}</a></li>`).join('')}</ul></section>`
const HELP=new Set(G.flatMap(g=>g.pages.map(p=>p[4])).filter(f=>f[0]!=='#')),walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(x=>x.isDirectory()?walk(path.posix.join(d,x.name)):x.name.endsWith('.html')?[path.posix.join(d,x.name)]:[])
let n=0
for(const f of [...fs.readdirSync('.').filter(x=>x.endsWith('.html')&&!/^(index|admin|terminal)/.test(x)),...walk('shop'),...walk('item'),...walk('help'),...walk('updates')]){const was=fs.readFileSync(f,'utf8');if(!was.includes('<footer>'))continue
 let s=was.replace(/<link rel="stylesheet" href="\/plugins\/help-info\/[^>]*>/g,'').replace(/<nav class="hn"[\s\S]*?<\/nav>/,'').replace(/<section class="card" data-hi>[\s\S]*?<\/section>/g,'').replace(/<footer>[\s\S]*?<\/footer>/,()=>FOOT)
 const at=s.indexOf('<title>'),help=HELP.has(f);if(at<0){console.log('no title in',f);continue}s=s.slice(0,at).trimEnd()+css('foot')+(help?css('pages'):'')+'\n'+s.slice(at)
 if(help){s=s.replace(/<main class="in"[^>]*>/,m=>m+nav(f))
  if(!f.startsWith('help/')){s=s.replace(/(<p class="crumb"><a [^>]*>Shop<\/a> › )(?!<a href="\/help\/")/,'$1<a href="/help/">Help &amp; Information</a> › ')
   s=s.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/,(m,j)=>{const o=JSON.parse(j);if(o['@type']!=='BreadcrumbList'||o.itemListElement.length!==2)return m;const [a,b]=o.itemListElement;o.itemListElement=[a,{'@type':'ListItem',position:2,name:'Help & Information',item:BASE+'help/'},{...b,position:3}];return `<script type="application/ld+json">${JSON.stringify(o)}</script>`})}}
 if(f==='help/index.html')s=s.replace(/<div class="cards">([\s\S]*)<\/div><\/main>/,(m,c)=>`<div class="cards">${c}${card(G[1],'✉️')}${card(G[2],'📄')}</div></main>`)
 if(s!==was){fs.writeFileSync(f,s);n++}}
console.log('help & information:',n,'files changed')
