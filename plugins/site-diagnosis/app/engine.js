/* ---------- Site Diagnosis: reading and repairing a page as text ----------
   The same code runs in the admin and in GitHub's workflow (.github/rules.mjs), so it uses nothing of a browser and nothing of Node. */
const sdEngine=(()=>{
 const E={};
 const NAMED={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:'\u00a0',hellip:'…',ndash:'–',mdash:'—',rsquo:'’',lsquo:'‘',rdquo:'”',ldquo:'“',copy:'©',reg:'®',trade:'™',eacute:'é',times:'×',middot:'·',bull:'•',rarr:'→',larr:'←',rsaquo:'›',lsaquo:'‹'};
 E.text=s=>String(s==null?'':s).replace(/<[^>]*>/g,' ').replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi,(m,k)=>{if(k[0]!=='#')return NAMED[k.toLowerCase()]||m;const n=/^#x/i.test(k)?parseInt(k.slice(2),16):+k.slice(1);return n>0&&n<0x110000?String.fromCodePoint(n):m}).replace(/\s+/g,' ').trim();
 E.esc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
 E.attrs=tag=>{const o={};for(const m of tag.replace(/^<\/?[\w-]+/,'').matchAll(/([^\s=>"'/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g))o[m[1].toLowerCase()]=E.text(m[2]??m[3]??m[4]??'');return o};
 const TAGS=n=>new RegExp('<'+n+'\\b(?:[^>"\']|"[^"]*"|\'[^\']*\')*>','gi'),LDS=/<script\b[^>]*type\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi;
 E.LDS=LDS;
 E.quiet=h=>h.replace(/<!--[\s\S]*?-->/g,'').replace(/<(script|style|template)\b[\s\S]*?<\/\1>/gi,'');
 const TRACK=/^(utm_\w+|fbclid|gclid|gbraid|wbraid|msclkid|mc_[ce]id|igshid|yclid|_ga|srsltid|ttclid|ref)$/i;
 E.clean=(u,base)=>{try{const x=new URL(u,base);x.hash='';for(const k of [...x.searchParams.keys()])if(TRACK.test(k))x.searchParams.delete(k);if(x.pathname.endsWith('/index.html'))x.pathname=x.pathname.slice(0,-10);return x.href}catch{return ''}};
 E.tracked=u=>{try{return [...new URL(u).searchParams.keys()].some(k=>TRACK.test(k))}catch{return false}};
 /* everything the checks need to know about one page */
 E.read=(html,url)=>{
  const head=html.slice(0,Math.max(html.search(/<\/head>/i),0)||html.length),bare=E.quiet(html),metas=[...E.quiet(head).matchAll(TAGS('meta'))].map(m=>E.attrs(m[0])),links=[...E.quiet(head).matchAll(TAGS('link'))].map(m=>E.attrs(m[0]));
  const meta=n=>(metas.find(m=>(m.name||m.property||'').toLowerCase()===n)||{}).content||'',host=new URL(url).host;
  const ld=[...html.matchAll(LDS)].map(m=>{try{return {data:JSON.parse(m[1])}}catch(e){return {error:String(e.message||e).slice(0,140),raw:m[1].slice(0,400)}}});
  const out={url,title:E.text((/<title[^>]*>([\s\S]*?)<\/title>/i.exec(head)||[])[1]),desc:meta('description'),canonical:links.filter(l=>/\bcanonical\b/i.test(l.rel||'')).map(l=>l.href||''),robots:meta('robots'),type:meta('og:type'),h1:E.text((/<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(bare)||[])[1]),refresh:'',ld,links:[],out:[],insecure:[],times:[...bare.matchAll(/<time\b([^>]*)>([\s\S]*?)<\/time>/gi)].map(m=>({at:E.attrs('<time'+m[1]+'>').datetime||'',text:E.text(m[2])})),article:/<article\b/i.test(bare),cards:0,size:html.length};
  const rf=metas.find(m=>(m['http-equiv']||'').toLowerCase()==='refresh');if(rf){const t=/url\s*=\s*['"]?([^'"]+)/i.exec(rf.content||'');if(t)try{out.refresh=new URL(t[1].trim(),url).href}catch{}}
  for(const m of bare.matchAll(/<a\b((?:[^>"']|"[^"]*"|'[^']*')*)>([\s\S]*?)<\/a>/gi)){
   const a=E.attrs('<a'+m[1]+'>');if(!a.href||/^(#|mailto:|tel:|javascript:|data:|sms:|whatsapp:)/i.test(a.href))continue;let u;try{u=new URL(a.href,url)}catch{continue}if(!/^https?:$/.test(u.protocol))continue;
   const no=/\b(nofollow|sponsored|ugc)\b/i.test(a.rel||''),own=u.host===host||u.host==='www.'+host||'www.'+u.host===host;if(/\bcard\b/.test(a.class||''))out.cards++;
   if(own&&u.protocol==='http:')out.insecure.push(a.href);if(own&&u.protocol!==new URL(url).protocol)u.protocol=new URL(url).protocol;if(own)out.links.push({to:E.clean(u.href),raw:a.href,no,hash:!!u.hash});else out.out.push({to:u.href.split('#')[0],raw:a.href,no})}
  for(const c of out.canonical)if(/^http:/i.test(c))out.insecure.push(c);
  return out};
 E.path=url=>{const p=decodeURI(new URL(url).pathname).replace(/^\//,'');return !p||p.endsWith('/')?p+'index.html':/\.\w+$/.test(p)?p:p+'.html'};
 E.nodes=(d,f)=>{if(Array.isArray(d))d.forEach(x=>E.nodes(x,f));else if(d&&typeof d==='object'){f(d);for(const v of Object.values(d))if(v&&typeof v==='object')E.nodes(v,f)}};
 E.types=d=>[].concat(d&&d['@type']||[]);
 E.has=(ld,re)=>{let ok=false;for(const b of ld)if(b.data)E.nodes(b.data,n=>{if(E.types(n).some(t=>re.test(t)))ok=true});return ok};
 /* what kind of page this is */
 E.kind=p=>{let path='/';try{path=new URL(p.url).pathname}catch{}if(path==='/'||path==='/index.html')return 'home';if(p.refresh)return 'redirect';if(E.has(p.ld,/^Product$/)||p.type==='product')return 'product';if(E.has(p.ld,/^(\w*Article|\w*BlogPosting)$/)||p.type==='article'||/^\/(updates|blog|news|posts?)\/[^/]+$/.test(path)&&!/index\.html$/.test(path))return 'article';if(E.has(p.ld,/^(CollectionPage|ItemList)$/)||p.cards>2&&!E.has(p.ld,/^Person$/)||/^\/(shop|category|categories|collections?|product-category)\//.test(path))return 'category';return 'page'};
 E.ld=o=>'<script type="application/ld+json">'+JSON.stringify(o).replace(/</g,'\\u003c')+'</'+'script>';
 E.iso=s=>{const d=new Date(/^\d{4}-\d\d-\d\d$/.test(s)?s+'T12:00:00Z':s);return s&&!isNaN(d)?d.toISOString():''};
 return E})();
