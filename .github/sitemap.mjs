import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
const base='https://ferosah.com/'
let xml=fs.readFileSync('sitemap.xml','utf8')
xml=xml.replace(/ *<url><loc>https:\/\/ferosah\.com\/plugins\/[^<]*<\/loc><\/url>\n?/g,'')   // parts of pages are not pages
const had=fs.readFileSync('sitemap.xml','utf8')!==xml
const seen=new Set(Array.from(xml.matchAll(/<loc>(.*?)<\/loc>/g),m=>m[1]))
const add=[]
for(const path of execFileSync('git',['ls-files','-z','--','*.html','*.htm'],{encoding:'utf8'}).split('\0')){
 if(!path||/(^|\/)(?:[._]|plugins\/|admin(?:[./-]|$)|private\/|updates\/manage\.html$|404\.html$)/i.test(path))continue
 const html=fs.readFileSync(path,'utf8')
 if(/<meta[^>]*noindex/i.test(html))continue
 const url=base+path.replace(/(^|\/)index\.html?$/i,'$1').split('/').map(encodeURIComponent).join('/')
 const canonical=html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)/i)?.[1]
 if(canonical&&new URL(canonical,url).href!==url)continue
 if(!seen.has(url)){seen.add(url);add.push('  <url><loc>'+url+'</loc></url>')}
}
if(add.length||had)fs.writeFileSync('sitemap.xml',xml.replace('</urlset>',add.join('\n')+'\n</urlset>'))
