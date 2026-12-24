/* ---------- Site Diagnosis: the repairs ---------- rules (plugins/site-diagnosis/rules.json) → a page's new text. Never writes the same thing twice, so it can run on every publish.
   rules: {base, auto:{canonical,https,schema,article,itemlist}, pages:{"shop/x.html":{title,description,canonical}}, links:[{from,to}], redirects:[{from,to}], org:{…}|null, off:["path"]} */
const sdRepair=(()=>{
 const E=sdEngine,R={AUTO:{canonical:true,https:true,schema:true,article:true,itemlist:true},MARK:'<!--site-diagnosis redirect-->'};
 const headEnd=(h,add)=>/<\/head>/i.test(h)?h.replace(/<\/head>/i,m=>add+m):h.replace(/<body\b/i,m=>add+m);
 const setMeta=(h,key,val,make)=>{const [k,n]=key,re=new RegExp('<meta\\b(?=[^>]*\\b'+k+'\\s*=\\s*["\']'+n.replace(/[:.]/g,'\\$&')+'["\'])[^>]*>','i'),tag='<meta '+k+'="'+n+'" content="'+E.esc(val)+'">';return re.test(h)?h.replace(re,()=>tag):make?headEnd(h,tag):h};
 R.title=(h,t)=>{h=/<title[^>]*>[\s\S]*?<\/title>/i.test(h)?h.replace(/<title[^>]*>[\s\S]*?<\/title>/i,()=>'<title>'+E.esc(t)+'</title>'):headEnd(h,'<title>'+E.esc(t)+'</title>');return setMeta(setMeta(h,['property','og:title'],t),['name','twitter:title'],t)};
 R.description=(h,t)=>setMeta(setMeta(setMeta(h,['name','description'],t,true),['property','og:description'],t),['name','twitter:description'],t);
 const CAN=/<link\b(?=[^>]*\brel\s*=\s*["']?canonical\b)[^>]*>/gi;
 R.canonical=(h,u)=>{let n=0;const tag='<link rel="canonical" href="'+E.esc(u)+'">';h=h.replace(CAN,()=>n++?'':tag);return n?h:headEnd(h,tag)};
 // JSON that a small slip broke: commas too many, comments, curly quotes around names
 R.json=t=>{const s=t.replace(/^\s*<!--|-->\s*$/g,'').replace(/^\s*\/\*[\s\S]*?\*\/|^\s*\/\/<!\[CDATA\[|\/\/\]\]>\s*$/g,'').replace(/,\s*(?=[}\]])/g,'').replace(/[“”](?=\s*[:,}\]])|(?<=[{,:[]\s*)[“”]/g,'"').replace(/[\u0000-\u001f]+/g,' ').replace(/;\s*$/,'');try{const d=JSON.parse(s);return d&&typeof d==='object'?d:null}catch{return null}};
 const each=(h,f)=>h.replace(E.LDS,(all,body)=>{let d;try{d=JSON.parse(body)}catch{d=undefined}const r=f(d,body);return r===undefined?all:r===null?'':all.slice(0,all.indexOf('>')+1)+JSON.stringify(r).replace(/</g,'\\u003c')+'</'+'script>'});
 R.orgNode=(o,base)=>{const x={'@type':'Organization','@id':o['@id']||base+'#organization',name:o.name,url:o.url||base};if(o.logo)x.logo={'@type':'ImageObject',url:o.logo};if(o.image)x.image=o.image;const s=(o.sameAs||[]).filter(Boolean);if(s.length)x.sameAs=s;
  const c=o.contact||{},p={'@type':'ContactPoint',contactType:c.type||'customer service'};if(c.phone)p.telephone=c.phone;if(c.email)p.email=c.email;if(c.url)p.url=c.url;if(c.area)p.areaServed=c.area;if(c.language)p.availableLanguage=c.language;if(c.phone||c.email||c.url)x.contactPoint=p;return x};
 R.org=(h,o,base)=>{const N=R.orgNode(o,base);let seen=false;h=each(h,d=>{if(!d)return;let hit=false;const swap=v=>{if(Array.isArray(v))return v.map(swap);if(v&&typeof v==='object'){if(E.types(v).includes('Organization')&&v.name){hit=true;const c=v['@context'];return {...(c?{'@context':c}:{}),...N}}return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,swap(x)]))}return v},n=swap(d);if(hit){seen=true;return JSON.stringify(n)===JSON.stringify(d)?undefined:n}});return {html:h,seen}};
 R.article=(h,p,rules)=>{const t=p.times.map(x=>E.iso(x.at||x.text)).filter(Boolean),pub=/article:published_time["'][^>]*content=["']([^"']+)/i.exec(h),mod=/article:modified_time["'][^>]*content=["']([^"']+)/i.exec(h),from=E.iso(pub&&pub[1]||'')||t[0];if(!from)return '';
  const org=rules.org?R.orgNode(rules.org,rules.base):{'@id':rules.base+'#organization'},img=/property=["']og:image["'][^>]*content=["']([^"']+)/i.exec(h);
  return E.ld({'@context':'https://schema.org','@type':'BlogPosting','@id':p.url+'#article',mainEntityOfPage:{'@type':'WebPage','@id':p.url},headline:(p.h1||p.title).slice(0,110),description:p.desc||undefined,url:p.url,image:img?[E.text(img[1])]:undefined,datePublished:from,dateModified:E.iso(mod&&mod[1]||'')||t[1]||from,author:org,publisher:org})};
 R.itemlist=(h,p)=>{const main=E.quiet((/<main\b[\s\S]*?<\/main>/i.exec(h)||[h])[0]),seen=new Set(),L=[];const take=re=>{for(const m of main.matchAll(re)){const a=E.attrs('<a'+m[1]+'>');if(!a.href||/^(#|mailto:|tel:)/.test(a.href))continue;let u;try{u=new URL(a.href,p.url).href}catch{continue}const name=E.text((/<(b|strong|h\d)\b[^>]*>([\s\S]*?)<\/\1>/i.exec(m[2])||[,,m[2]])[2]);if(name&&!seen.has(u)&&u!==p.url){seen.add(u);L.push({name,u})}}};
  take(/<a\b((?=[^>]*\bclass\s*=\s*["'][^"']*\b(?:card|product|item)\b)[^>]*)>([\s\S]*?)<\/a>/gi);if(L.length<2){L.length=0;seen.clear();take(/<li\b[^>]*>\s*<a\b([^>]*)>([\s\S]*?)<\/a>/gi)}if(L.length<2)return '';
  return E.ld({'@context':'https://schema.org','@type':'ItemList','@id':p.url+'#items',name:p.h1||p.title,url:p.url,numberOfItems:L.length,itemListElement:L.map((x,i)=>({'@type':'ListItem',position:i+1,name:x.name,url:x.u}))})};
 // the visible date of an article gets its machine-readable form
 R.times=h=>h.replace(/<time(?![^>]*\bdatetime\b)([^>]*)>([\s\S]*?)<\/time>/gi,(all,a,t)=>{const d=E.iso(E.text(t));return d?'<time datetime="'+d+'"'+a+'>'+t+'</time>':all});
 R.links=(h,url,list)=>{const to=new Map(list.map(l=>[E.clean(l.from,url),l.to]));return !to.size?h:h.replace(/(<a\b(?:[^>"']|"[^"]*"|'[^']*')*?\bhref\s*=\s*)(["'])([^"']*)\2/gi,(all,a,q,v)=>{let u;try{u=new URL(E.text(v),url)}catch{return all}const t=to.get(E.clean(u.href));return t?a+q+E.esc(t)+E.esc(u.hash)+q:all})};
 R.redirect=(to,base)=>{const u=new URL(to,base).href,e=E.esc(u);return '<!DOCTYPE html>'+R.MARK+'<html lang="en"><head><meta charset="UTF-8"><title>Page Moved</title><link rel="canonical" href="'+e+'"><meta http-equiv="refresh" content="0; url='+e+'"></head><body><p>This page moved to <a href="'+e+'">'+e+'</a>.</p></body></html>\n'};
 // one page, all rules
 R.page=(path,html,rules)=>{
  if(html.includes(R.MARK)||(rules.off||[]).includes(path))return html;const base=rules.base,auto={...R.AUTO,...rules.auto},own=(rules.pages||{})[path]||{},url=new URL(path.replace(/(^|\/)index\.html$/,'$1').split('/').map(encodeURIComponent).join('/'),base).href;
  let h=html;const p=E.read(h,url),hidden=/noindex/i.test(p.robots);
  if(own.title)h=R.title(h,own.title);if(own.description)h=R.description(h,own.description);
  if(own.canonical)h=R.canonical(h,own.canonical);else if(auto.canonical&&!hidden&&(!p.canonical.length||p.canonical.length>1&&new Set(p.canonical).size===1||E.tracked(p.canonical[0])))h=R.canonical(h,p.canonical[0]?E.clean(p.canonical[0],url):url);
  h=R.links(h,url,rules.links||[]);
  if(auto.https&&/^https:/.test(base)){const host=new URL(base).host.replace(/\./g,'\\.');h=h.replace(new RegExp('((?:href|src|content)\\s*=\\s*["\'])http://(?=(?:www\\.)?'+host+'(?:[/"\'?#]|$))','gi'),'$1https://')}
  if(auto.schema)h=each(h,(d,body)=>d===undefined?R.json(body):undefined);
  if(rules.org&&rules.org.name){const o=R.org(h,rules.org,base);h=o.html;if(!o.seen&&path==='index.html')h=headEnd(h,E.ld({'@context':'https://schema.org',...R.orgNode(rules.org,base)}))}
  const q=E.read(h,url),kind=E.kind(q);
  if(kind==='article'&&auto.article){h=R.times(h);if(!E.has(q.ld,/(Article|BlogPosting)$/))h=headEnd(h,R.article(h,E.read(h,url),rules))}
  if(kind==='category'&&auto.itemlist&&!E.has(q.ld,/^ItemList$/))h=headEnd(h,R.itemlist(h,q));
  return h};
 return R})();
