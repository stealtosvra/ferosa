/* The shop's small style files, joined into one, so a visit asks for 1 file in place of 4.
   The scripts stay separate on purpose: joined, they ran as one long piece and the page answered later (tested Dec 24 2026: 362 -> 636 ms of blocking).
   What goes in, and in which order, stands in plugins/extensions/pack.json. Edit the files themselves, never pack.css: this runs on GitHub after every change (sitemap.yml) or by hand: node .github/pack.mjs
   The admin keeps loading the separate files. */
import fs from 'node:fs'
import crypto from 'node:crypto'
const D='plugins/extensions/',read=f=>fs.readFileSync(f,'utf8'),L=JSON.parse(read(D+'pack.json'))
const css=L.css.map(f=>'/* '+f+' */\n'+read(D+f).replace(/\/\*[\s\S]*?\*\//g,'').replace(/\n\s*/g,'\n').trim()).join('\n')+'\n'
const put=(f,s)=>{if(!fs.existsSync(D+f)||read(D+f)!==s)fs.writeFileSync(D+f,s);return D+f+'?v='+crypto.createHash('sha256').update(s).digest('hex').slice(0,8)},C=put('pack.css',css)
let s=read('index.html');const was=s,name=f=>'plugins/extensions/'+f.replace(/[.-]/g,'\\$&')+'(?:\\?v=\\w+)?'
// the first of them becomes the joined file, the others go
const swap=(list,to,one)=>{let n=0;for(const f of ['pack.css',...list])s=s.replace(new RegExp(one(name(f)),'g'),m=>n++?'':m.replace(new RegExp(name(f)),to));if(!n)throw Error('no place for '+to)}
swap(L.css,C,n=>'<link rel="preload" as="style" href="'+n+'">');
swap(L.css,C,n=>'\\\\u003clink rel=\\\\"stylesheet\\\\" href=\\\\"'+n+'\\\\">');
if(s!==was)fs.writeFileSync('index.html',s)
console.log(s!==was?'joined':'nothing changed',C,Math.round(css.length/1024)+' KB')
