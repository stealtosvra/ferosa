/* Page Look: gives every page of its own the shared look. In the site folder: node plugins/page-look/build.mjs
   Puts look.css and look.js in the head, turns colour codes in the page's styles into the skin's names, adds "Contact us" to the footer. Safe to run again. */
import fs from 'node:fs'
import path from 'node:path'
const V=JSON.parse(fs.readFileSync('plugins/index.json','utf8')).packages['page-look'].version,A='/plugins/page-look/app/',TAG=`<link rel="stylesheet" href="${A}look.css?v=${V}"><script src="${A}look.js?v=${V}"></script>`
const v=n=>`var(--lk-${n})`,flat={'#faf7f4':'bg','#2b2230':'ink','#665a6b':'muted','#6b6070':'muted','#5d5262':'muted','#9a8f9d':'muted','#ebe4e0':'line','#f6e9f0':'soft'}
export const paint=css=>css.replace(/([^{}]*)\{([^{}]*)\}/g,(m,sel,body)=>{const solid=/background:#8a3b6b/.test(body);return sel+'{'+body.split(';').map(d=>{const [p]=d.split(':'),bg=/^\s*background/.test(p);
 return d.replace(/#(?:[0-9a-f]{6}|[0-9a-f]{3})\b/gi,c=>{c=c.toLowerCase();if(flat[c])return v(flat[c]);if(c==='#fff')return v(bg?(/(^|\}|\n)\s*header$/.test(sel)?'head':'panel'):'on');if(c==='#8a3b6b')return v(bg||solid&&/border/.test(p)?'accent':'link');return c})}).join(';')+'}'})
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(x=>x.isDirectory()?walk(path.join(d,x.name)):x.name.endsWith('.html')?[path.join(d,x.name)]:[])
let n=0;const put=(f,s,was)=>{if(s!==was){fs.writeFileSync(f,s);n++}}
for(const f of ['terms.html','privacy.html','cookies.html','privacy-centre.html','ferosa-harold.html','updates/index.html',...walk('shop'),...walk('item'),...walk('help')]){const was=fs.readFileSync(f,'utf8');let s=was.replace(/<link rel="stylesheet" href="\/plugins\/page-look[^>]*><script src="\/plugins\/page-look[^>]*><\/script>/g,'')
 const at=s.indexOf('<meta name="viewport"');if(at<0||at>s.indexOf('<title>')){console.log('no place in',f);continue}s=s.slice(0,at)+TAG+s.slice(at)
 if(!f.startsWith('updates'))s=s.replace(/<style>([\s\S]*?)<\/style>/,(m,c)=>'<style>'+paint(c)+'</style>').replace(/ style="([^"]*#[0-9a-f]{3}[^"]*)"/gi,(m,c)=>' style="'+paint('x{'+c+'}').slice(2,-1)+'"').replace(/(<footer>(?:(?!#contact)[\s\S])*?)(<a href="mailto:)/,'$1<a href="/#contact" data-f>Contact us</a>$2')
 put(f,s,was)}
for(const f of ['item/item.css'])if(fs.existsSync(f)){const c=fs.readFileSync(f,'utf8');put(f,paint(c),c)}
console.log('page look:',n,'files changed')
