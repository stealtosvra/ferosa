/* ---------- Code Editor: a changed file is not enough. Browsers keep files by version, and the shop starts from one bundle ----------
   This does by itself what tools/speed/bundle.py does on a computer: fingerprints, version numbers, the start bundle, the catalogue's date. */
const coRenew={ START:'plugins/start-beadstore.json' };
coRenew.sha=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(b=>b.toString(16).padStart(2,'0')).join('');
coRenew.J=o=>JSON.stringify(o);
/* files: Map path → text|null. Returns the same map with everything that depends on them added. */
coRenew.run=async(files,say)=>{ const read=async p=>files.has(p)?files.get(p):coRenew.known(p)?coGit.read(p):null, put=(p,t)=>files.set(p,t), has=p=>coRenew.known(p)||files.has(p), touched=[...files.keys()];
  coRenew.pages=coRenew.pages||null; let admin=await read('admin.html'), home=await read('index.html'); const both=f=>{ admin=f(admin); home=f(home); }, a0=admin, h0=home;
  // 1. a plugin's own small files (plugins/<id>/app/…): their version is the plugin's version
  const IXP='plugins/index.json'; let ixText=await read(IXP), ix=JSON.parse(ixText); const P=ix.packages, bump=new Set(touched.filter(p=>/^plugins\/[\w-]+\/app\//.test(p)&&files.get(p)!==null).map(p=>p.split('/')[1]).filter(id=>P[id]&&!touched.includes('plugins/'+id+'/package.json')));
  for(const id of bump){ const old=P[id].version||'1.0.0', v=old.split('.').map(Number); v[2]=(v[2]||0)+1; const now=v.join('.'), from='?v='+old, to='?v='+now, mark='plugins/'+id+'/app/'; say('Version '+now+' of '+P[id].name+'…');
    const own=[...new Set([...coGit.tree.map(x=>x.path),...files.keys()])].filter(p=>p.startsWith('plugins/'+id+'/')&&/\.(js|css|json)$/.test(p)&&!/\/(vendor\/|package\.json$)/.test(p)); const away=coGit.tree.map(x=>x.path).filter(p=>/^(shop\/|updates\/)?[\w-]+\.html$/.test(p)&&!/^(admin|index)\.html$/.test(p));
    for(const p of own.concat(away)){ let t=await read(p); if(t==null) continue; if(/\.html$/.test(p)&&!t.includes(mark)) continue; if(coPack.is(p)&&t.startsWith('{"enc"')){ const o=await coPack.open(t), s=coRenew.J(o.data); if(s.includes(from)) put(p,await coPack.shut(JSON.parse(s.split(from).join(to)),true)); continue; }
      const n=/\.html$/.test(p)?t.split('"').map(x=>x.includes(mark)?x.replace(from,to):x).join('"'):t.split(from).join(to); if(n!==t) put(p,n); }
    const pj='plugins/'+id+'/package.json', m=JSON.parse(await read(pj)); m.version=now; put(pj,JSON.stringify(m,null,2)); P[id].version=now; const key='"id":'+coRenew.J(id)+',"name":'; both(s=>{ const i=s.lastIndexOf(key), q='"version":"'+old+'"', j=s.indexOf(q,i); return i<0||j<0||j-i>600?s:s.slice(0,j)+'"version":"'+now+'"'+s.slice(j+q.length); }); }
  // 2. package fingerprints
  const packs=[...new Set([...files.keys()].filter(p=>coPack.is(p)||/^plugins\/[\w-]+\/package\.json$/.test(p)).map(p=>p.split('/')[1]))].filter(id=>P[id]); let st=null, stNew=false;
  for(const id of packs){ say('Renewing '+(P[id].name||id)+'…'); let all=''; for(const n of [...P[id].files].sort()) all+=n+'\0'+await read('plugins/'+id+'/'+n); const old=P[id].hash, now=(await coRenew.sha(all)).slice(0,12);
    if(now!==old){ P[id].hash=now; both(s=>s.split('"'+old+'"').join('"'+now+'"')); } if(has('plugins/'+id+'.zip')) put('plugins/'+id+'.zip',null);   // the spare copy would be out of date
    // 3. the start bundle holds a copy of the shop parts
    for(const n of P[id].files){ const p='plugins/'+id+'/'+n; if(!files.has(p)) continue; const name=n.startsWith('feature-')?n.slice(8).replace('.','/'):id+'/'+n; st=st||JSON.parse(await read(coRenew.START)); if(!(name in st)) continue;
      const fresh=JSON.parse(await read(p)), was=st[name], full=JSON.parse(coRenew.J(was)); let late=null;
      if(st.later){ late=JSON.parse(await read(st.later.split('?')[0])); if(full.css) delete full.css.cut; for(const [k,ins] of Object.entries((late.css||{})[name]||{})){ let out='', i=0; for(let x=0;x<ins.length;x+=2){ out+=full.css[k].slice(i,ins[x])+ins[x+1]; i=ins[x]; } full.css[k]=out+full.css[k].slice(i); } }
      const css=fresh.css&&was.css?Object.fromEntries(Object.keys(full.css).map(k=>[k,fresh.css[k]])):fresh.css; if(css&&coRenew.J(css)===coRenew.J(full.css)) st[name]={...fresh,css:was.css}; else { st[name]={...fresh,css};   // changed styles go in whole, at once
        if(late&&late.css[name]){ delete late.css[name]; late.n=(late.n||0)+1; const f='plugins/start-later-'+(await coRenew.sha(coRenew.J(late.css))).slice(0,12)+'.json'; put(f,coRenew.J(late)); st.later=f+'?v=1'; } } stNew=true; } }
  if(packs.length||bump.size) put(IXP,JSON.stringify(ix,null,1));
  if(stNew){ const t=coRenew.J(st); put(coRenew.START,t); const v=(await coRenew.sha(t)).slice(0,12); both(s=>s.replace(/(plugins\/start-beadstore\.json\?v=)[0-9a-f]+/g,'$1'+v)); }
  // 4. small files the two pages load by themselves
  for(const p of touched){ if(/^plugins\/extensions\/tags\//.test(p)&&p!=='plugins/extensions/tags/tags.js'||p==='plugins/extensions/tags/tags.js'){ const T='plugins/extensions/tags/tags.js', t=await read(T); if(!coRenew.tags){ coRenew.tags=true; put(T,t.replace(/(Tags=self\.Tags=\{v:')(\d+)/,(m,a,n)=>a+(+n+1))); both(s=>s.replace(/(extensions\/tags\/tags\.js\?v=)(\d+)/g,(m,a,n)=>a+(+n+1))); } }
    else if(/^plugins\/extensions\/[\w.-]+$/.test(p)||p==='owner-access.js') both(s=>s.replace(new RegExp('('+p.replace(/[.\\/]/g,'\\$&')+'\\?v=)(\\d+)','g'),(m,a,n)=>a+(+n+1))); } coRenew.tags=false;
  // 5. visitors keep the catalogue until its date changes
  if(touched.some(p=>/^data\//.test(p))&&!touched.includes('catalog-data.js')){ const c=await read('catalog-data.js'); put('catalog-data.js',c.replace(/"published":"[^"]*"/,'"published":"'+new Date().toISOString()+'"')); }
  if(admin!==a0) put('admin.html',admin); if(home!==h0) put('index.html',home); return files; };
coRenew.known=p=>!!coGit.at(p);
