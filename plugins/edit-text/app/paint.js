/* ---------- Edit Text: puts edited words on the page, also where the shop's own wording editor does not go ----------
   An edit is kept as "original → new" with the shop's other wording (order system → texts). Plain words use the words themselves as the name, as before.
   The rest gets a name that starts with @:
     @n:# pieces          words with numbers in them: the numbers stay live, only the words around them change ({1} {2} … in the new text)
     @z:#cusDetail|Total  words inside a list, card or table: only in that part of the site
     @a:placeholder|…     words that are not text on the page: placeholders, tips, picture descriptions, button values, list choices
     @h:1a2b3c|…          long texts (over 250 letters), by fingerprint
   Everything drawn later, by any plugin, passes through here too. */
const ET=window.ET||(window.ET={own:{},all:false});
ET.key=s=>String(s==null?'':s).replace(/\s+/g,' ').trim();
ET.NUM=/\d(?:[\d.,]*\d)?/g;
ET.map=()=>typeof TXT!=='undefined'?TXT.map:ET.own;
ET.SKIP='script,style,noscript,textarea,.et-in,.et-bar,.et-box,.t-edit,.ce-on,[contenteditable=true],.co-ed,.co-tree';
ET.ATTRS=['placeholder','title','aria-label','alt','label','data-tip'];
ET.orig=new WeakMap(); ET.aorig=new WeakMap(); ET.roots=new Set();
ET.hash=s=>{ let h=2166136261; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); } return (h>>>0).toString(36); };
ET.shape=s=>s.replace(ET.NUM,'#');
ET.zone=el=>{ let e=el; while(e&&!(e.id&&!/^(et|t)-/.test(e.id))) e=e.parentElement||(e.getRootNode&&e.getRootNode().host)||null; return e?'#'+e.id.replace(/\d+/g,'0'):'page'; };
ET.locked=el=>{ if(!el) return false; if(el.getRootNode()!==document||el.closest('svg')) return true; return typeof TXT_DATA!=='undefined'&&!!el.closest(TXT_DATA+',select,option,code,.cico'); };   // places the shop's own painter leaves out
ET.long=s=>s.length>250?'@h:'+ET.hash(s)+'|'+s.slice(0,30):'';
/* the name an edit of these words is kept under */
ET.name=(text,el,attr)=>{ const s=ET.shape(text); if(attr) return ET.long('@a:'+attr+'|'+s)||'@a:'+attr+'|'+s;
  if(ET.locked(el)){ const z='@z:'+ET.zone(el)+'|'+s; return ET.long(z)||z; }
  return ET.long(s)||(s!==text?'@n:'+s:text); };
ET.fill=(tpl,text)=>{ const n=text.match(ET.NUM)||[]; return tpl.replace(/\{(\d+)\}/g,(m,k)=>n[k-1]!==undefined?n[k-1]:''); };
ET.pack=(now,text)=>{ const n=(text.match(ET.NUM)||[]).slice(); return now.replace(ET.NUM,m=>{ const k=n.indexOf(m); if(k<0) return m; n[k]=null; return '{'+(k+1)+'}'; }); };
ET.find=(text,el,attr)=>{ const M=ET.map(), k=ET.name(text,el,attr); if(Object.hasOwn(M,k)) return ET.fill(M[k],text); return ET.all&&Object.hasOwn(M,text)?M[text]:undefined; };
ET.has=()=>{ const M=ET.map(); return ET.all?Object.keys(M).length>0:Object.keys(M).some(k=>k[0]==='@'); };
ET.node=n=>{ const p=n.parentElement||(n.parentNode&&n.parentNode.host); if(!p||(p.closest&&p.closest(ET.SKIP))) return; const now=ET.key(n.nodeValue); if(!now) { if(!(ET.orig.get(n)||{}).now&&ET.orig.has(n)) return; }
  let o=ET.orig.get(n); if(o&&o.now!==now) o=null;   // the page wrote something new here
  const text=o?o.text:(typeof TXT!=='undefined'&&TXT.orig.get(n))||now; if(!text) return;
  const v=ET.find(text,p); if(v===undefined){ if(o){ ET.orig.delete(n); if(now!==text) n.nodeValue=n.nodeValue.replace(/\S[\s\S]*\S|\S/,()=>text)||text; } return; }
  if(now===v&&o) return; const lead=(n.nodeValue.match(/^\s*/)||[''])[0], tail=now?(n.nodeValue.match(/\s*$/)||[''])[0]:''; ET.orig.set(n,{text,now:ET.key(v)}); const next=v===''?'':lead+v+tail; if(n.nodeValue!==next) n.nodeValue=next; };
ET.attrs=el=>{ const list=el.matches('input[type=button],input[type=submit],input[type=reset]')?ET.ATTRS.concat('value'):ET.ATTRS; for(const a of list){ if(!el.hasAttribute(a)) continue; const now=ET.key(el.getAttribute(a)); if(!now) continue;
    const all=ET.aorig.get(el)||{}; let o=all[a]; if(o&&o.now!==now) o=null; const text=o?o.text:now, v=ET.find(text,el,a);
    if(v===undefined){ if(o){ delete all[a]; el.setAttribute(a,text); } continue; } if(o) continue; all[a]={text,now:ET.key(v)}; ET.aorig.set(el,all); el.setAttribute(a,v); } };
ET.paint=root=>{ if(!root||!ET.has()&&!ET.painted) return; ET.painted=true; if(root.nodeType===3) return ET.node(root); if(root.nodeType===1){ if(root.closest(ET.SKIP)) return; ET.attrs(root); if(root.shadowRoot) ET.watch(root.shadowRoot); }
  const w=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT,{acceptNode:n=>n.nodeType===1&&n.matches(ET.SKIP)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT}); let n; const texts=[];
  while((n=w.nextNode())){ if(n.nodeType===3) texts.push(n); else { ET.attrs(n); if(n.shadowRoot) ET.watch(n.shadowRoot); } } texts.forEach(ET.node); };
ET.watch=root=>{ if(ET.roots.has(root)) return; ET.roots.add(root); const q=new Set(); let t=0;
  new MutationObserver(l=>{ if(ET.busy) return; l.forEach(m=>m.type==='childList'?m.addedNodes.forEach(x=>q.add(x)):m.type==='attributes'?q.add(m.target):q.add(m.target));
    if(!t) t=requestAnimationFrame(()=>{ t=0; const L=[...q]; q.clear(); L.forEach(x=>{ if(x.isConnected) ET.paint(x); }); }); }).observe(root,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ET.ATTRS.concat('value')});
  ET.paint(root); };
ET.redo=()=>ET.roots.forEach(r=>ET.paint(r.body||r));
if(!ET.started){ ET.started=true; ET.watch(document.body); document.addEventListener('ferosa:config',()=>setTimeout(ET.redo,80)); }
