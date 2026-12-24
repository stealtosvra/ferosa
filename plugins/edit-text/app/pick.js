/* ---------- Edit Text: what was pressed, and who owns those words ---------- */
/* the text under the pointer, also inside windows that keep to themselves (shadow roots) */
ET.at=(x,y,t)=>{ const box=r=>[...r].some(b=>x>=b.left-2&&x<=b.right+2&&y>=b.top-2&&y<=b.bottom+2), rg=document.createRange(); let best=null;
  const w=document.createTreeWalker(t,NodeFilter.SHOW_TEXT); let n; while((n=w.nextNode())){ if(!ET.key(n.nodeValue)||n.parentElement&&n.parentElement.closest('script,style')) continue; rg.selectNodeContents(n); if(box(rg.getClientRects())){ best=n; break; } }
  if(best) return best; const own=[...t.childNodes].find(c=>c.nodeType===3&&ET.key(c.nodeValue)); if(own) return own;
  if(!t.matches('button,a,[role=button],label,summary,.row,h1,h2,h3,h4,small,b,span,p,th,td,li,text')) return null;
  const w2=document.createTreeWalker(t,NodeFilter.SHOW_TEXT); while((n=w2.nextNode())) if(/\p{L}/u.test(n.nodeValue)) return n; return null; };
ET.textOf=n=>{ const o=ET.orig.get(n); if(o) return o.text; return (typeof TXT!=='undefined'&&TXT.orig.get(n))||ET.key(n.nodeValue); };
/* words that belong to a record: an edit here would only change how it looks, never the order or customer itself, so the owner is sent to the right place */
ET.records=()=>{ if(ET.rec&&Date.now()-ET.rec.at<4000) return ET.rec; const S=new Map(), add=(v,w)=>{ const k=ET.key(v).toLowerCase(); if(k.length>1) S.set(k,w); };
  try{ if(typeof orders!=='undefined') orders.forEach(o=>{ add(o.no,'order'); const c=o.customer||{}; [c.name,c.phone,c.email,c.address,o.notes].forEach(v=>add(v,'order')); }); }catch(_){}
  try{ if(typeof CUS!=='undefined'){ (CUS.list||[]).forEach(c=>[c.name,c.email,c.phone].forEach(v=>add(v,'customer'))); (CUS.reqs||[]).forEach(r=>{ [r.name,r.email].forEach(v=>add(v,'request')); (r.items||[]).forEach(i=>add(i.item,'request')); }); (CUS.msgs||[]).forEach(m=>[m.name,m.email,m.message,m.text].forEach(v=>add(v,'message'))); } }catch(_){}
  try{ (MK.pub&&MK.pub.listings||[]).forEach(l=>{ add(l.title,'maker'); add(l.details&&l.details.desc,'maker'); add(l.seller&&l.seller.business,'maker'); add(l.seller&&l.seller.about,'maker'); }); }catch(_){}
  return (ET.rec={at:Date.now(),S}); };
ET.WHY={order:'That comes from an order. Change it in Orders.',customer:'That comes from a customer\'s account.',request:'That comes from a customer\'s request.',message:'That is a customer\'s own message.',maker:'The maker wrote that. Use Menu → Marketplace → Listings.',live:'That number is live. Change it where it comes from.'};
ET.product=text=>{ try{ const k=ET.key(text).toLowerCase(); return items.find(i=>ET.key(i.name).toLowerCase()===k)||null; }catch(_){ return null; } };
/* {node} to edit in place · {box:[…]} words that cannot be typed into where they stand · {product} · {category} · {why} */
ET.pick=(t,x,y)=>{ if(!t||!t.closest) return null; const admin=typeof IS_ADMIN!=='undefined'&&IS_ADMIN;
  const cat=t.closest('[data-edit]'); if(cat&&typeof ceStart==='function'&&(typeof ceOwner!=='function'||ceOwner())) return {category:cat};
  const n=ET.at(x,y,t), text=n?ET.textOf(n):'', p=n&&(n.parentElement||n.parentNode.host);
  const card=t.closest('.card.item[data-id]'), win=t.closest('#viewBody')&&typeof viewing!=='undefined'&&viewing;
  if(card||win||n&&text.length>3&&ET.product(text)){ const own=n&&!t.closest('button,a.btn,label,th,.kv b,dt')?null:n; if(!own){ const it=card?card.dataset.id:win?win.id:(ET.product(text)||{}).id; if(it) return {product:it,admin}; } }
  if(n){ const r=ET.records().S.get(text.toLowerCase()); if(r) return {why:ET.WHY[r]}; if(/\d/.test(text)&&!/\p{L}/u.test(text.replace(/(TT|US)?\$/g,'').replace(/(\d)\s?(k|m|bn|pcs?|mm|cm|%)(?!\p{L})/giu,'$1').replace(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\b|\b[ap]\.?m\b/gi,''))) return {why:ET.WHY.live}; }
  const field=t.closest('input,textarea,select,option'), svg=n&&p.closest('svg'), L=[];
  const add=(el,a,label)=>{ const v=el.getAttribute(a); if(v&&/\p{L}/u.test(v)){ const o=(ET.aorig.get(el)||{})[a]; L.push({el,attr:a,label,text:o?o.text:ET.key(v),now:ET.key(v)}); } };
  if(field){ add(field,'placeholder','Words in the empty box'); if(field.matches('[type=button],[type=submit],[type=reset]')) add(field,'value','Button'); const sel=field.closest('select'); if(sel) [...sel.options].slice(0,40).forEach((o,i)=>{ const c=o.firstChild; if(c&&/\p{L}/u.test(c.nodeValue)) L.push({node:c,label:'Choice '+(i+1),text:ET.textOf(c),now:ET.key(c.nodeValue)}); }); }
  else if(n&&!svg) return {node:n,text,extra:t.closest('[title],[aria-label]')};
  else if(svg) L.push({node:n,label:'Text',text,now:ET.key(n.nodeValue)});
  const e=field||t.closest('[title],[aria-label],[alt],[data-tip]'); if(e){ add(e,'title','Tip (shown when you point at it)'); add(e,'aria-label','Name read out by screen readers'); add(e,'alt','Picture description'); }
  return L.length?{box:L}:null; };
