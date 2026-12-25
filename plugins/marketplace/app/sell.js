/* ---------- Marketplace: becoming a seller, posting and editing pieces ---------- */
const MK_TYPES=['Jewellery maker','Home décor','Crochet & textiles','Mixed crafts','Other'];
const MK_COLOURS=['Black','White','Red','Pink','Orange','Yellow','Gold','Silver','Green','Blue','Teal','Purple','Brown','Clear','Multicolour'];
const MK_JEWEL=['Necklaces','Bracelets','Earrings','Rings','Anklets','Brooches & pins','Hair accessories','Jewellery sets','Keychains & bag charms'];
const MK_REGIONS=['Port of Spain','San Fernando','Arima','Chaguanas','Point Fortin','Couva–Tabaquite–Talparo','Diego Martin','Mayaro–Rio Claro','Penal–Debe','Princes Town','San Juan–Laventille','Sangre Grande','Siparia','Tunapuna–Piarco','Tobago'];
function mkSellHtml(){ if(!ACCT.user) return mkKitWaits()+`<div class="mk-panel mk-center"><h2>Sell Your Handmade Pieces</h2><p>Local jewellery and décor makers can sell on our marketplace. Buyers pay with store credit and collect at the shop, and you receive store credit when they do.</p><p>Sign in with Google to apply.</p><div id="gsiBtnMk2"></div></div>`;
  if(typeof geoView==='function'&&geoView()) return '<div class="mk-panel mk-center"><h2>Selling Is For Makers In Trinidad &amp; Tobago</h2><p>You can browse the marketplace from anywhere.</p></div>';
  if(!MK.mine) return '<div class="mk-empty">Loading your seller account…</div>'; if(MK.mine.error) return `<div class="mk-empty">⚠️ ${esc(MK.mine.error==='signin'?'Please sign in again.':MK.mine.error)}</div>`;
  const s=MK.mine.seller;
  const wait=mkKitWaits(); if(!s||s.status==='rejected') return wait+mkApplyHtml(s);
  if(s.status==='pending') return wait+`<div class="mk-panel mk-center"><h2>⏳ We're Checking Your Business</h2><p>Thanks, ${esc(ACCT.user.given||ACCT.user.name)}! The shop is looking at your social pages and photos. You'll get an email when you're verified — usually within a few days.</p></div>`;
  if(s.status==='suspended') return `<div class="mk-panel mk-center"><h2>Your Seller Account Is Paused</h2><p>${esc(s.note||'Please contact the shop.')}</p></div>`;
  mkKitTake(); if(MK.draft) return MK.draft.details.kit?mkKitFormHtml():mkListFormHtml();
  const L=MK.mine.listings||[], ST={live:'🟢 On sale',pending:'⏳ Waiting for approval',rejected:'⚠️ Needs changes',hidden:'⛔ Hidden by the shop',sold:'✅ Sold out'};
  return `<div class="mk-panel"><div class="mk-row"><div><h2>${esc(s.business)} <span class="mk-ver">✓ Verified seller</span></h2><small>${L.filter(l=>l.status==='live').length} on sale · ${L.length} pieces</small></div><div class="mk-two"><button type="button" class="btn primary" data-mknew>+ Post a Piece</button>${mkKitCan()?'<button type="button" class="btn" data-mkkit>+ Sell a Bead Kit</button>':''}</div></div>
    ${L.length?`<div class="mk-mine">${L.map(l=>`<div class="mk-ml"><span class="mk-mph">${l.photos[0]?mkImgTag(l.photos[0],200,''):''}</span><div><b>${esc(l.title)}</b><small>${mkMoney(l.price)} · ${l.qty} left · ${l.details.kit?'Bead kit':esc(l.cat)}</small><span class="mk-st ${esc(l.status)}">${ST[l.status]||esc(l.status)}</span>${l.note?`<small class="mk-note">${esc(l.note)}</small>`:''}</div>
      <div class="mk-mb">${l.status!=='hidden'?`<button type="button" class="btn small" data-mkedit="${esc(l.no)}">Edit</button>`:''}<button type="button" class="btn small" data-mkunlist="${esc(l.no)}">Remove</button></div></div>`).join('')}</div>`:'<p class="hint">You haven\'t posted anything yet.</p>'}
    <p class="hint">${MK.mine.cfg.approve?'The shop checks each piece before it goes on sale. ':''}${MK.mine.cfg.fee?'The shop keeps '+MK.mine.cfg.fee+'% of each sale. ':''}You get store credit when the buyer collects.</p></div>`; }
/* ---- design kits: made in the Bead Studio, packed by the shop ---- */
const MK_KIT='ferosa-kit', mkKitCan=()=>!!window.ferosaOpenDesign, mkKitForget=()=>{ try{ localStorage.removeItem(MK_KIT); }catch(_){} };
const mkKitGet=()=>{ try{ const k=JSON.parse(localStorage.getItem(MK_KIT)||'null'); return k&&Array.isArray(k.parts)&&k.parts.length&&k.code&&/^data:image\/jpeg;base64,/.test(k.picture||'')?k:null; }catch(_){ return null; } };
function mkKitTake(){ if(MK.draft) return; const k=mkKitGet(); if(k) MK.draft={title:String(k.name||'').slice(0,80),cat:k.cat,price:'',qty:5,keep:[],adds:[k.picture],details:{kit:{base:k.base,parts:k.parts,cost:k.cost,code:k.code}}}; }
function mkKitWaits(){ const k=mkKitGet(); return k?`<div class="mk-panel mk-kitwait"><img src="${k.picture}" alt=""><div><b>${esc(k.name||'Your design')}</b><small>Your design is kept here. You can sell it as a kit when the shop has verified you as a seller.</small></div><button type="button" class="btn small" data-mkkitdrop>Remove</button></div>`:''; }
function mkKitStudio(){ const b=document.querySelector('#studioTop,#pTabs [data-tab=studio]'); toast('Make your design, open My Designs and press Sell as a Kit.'); if(b) b.click(); }
function mkKitEarn(k,price){ const c=k.cost||0, fee=MK.mine.cfg.fee||0, left=price-c; return `The beads for one kit cost <b>${mkMoney(c)}</b>. ${!price?'Set your price above that; the rest is yours.':left<0?'Your price is lower than that.':`You earn <b>${mkMoney(left*(1-fee/100))}</b> for each kit${fee?' after the shop\'s '+fee+'%':''}.`}`; }
function mkKitFormHtml(){ const D=MK.draft, d=D.details, k=d.kit, cfg=MK.mine.cfg, ph=[...(D.keep||[]).map(id=>({id})),...(D.adds||[]).map(data=>({data}))];
  return `<div class="mk-panel"><div class="mk-row"><h2>${D.no?'Edit Your Kit':'Sell Your Design as a Kit'}</h2></div><p class="hint">The shop packs the beads and hands the kit over, so you do not buy or bring anything.</p>
  <form id="mkListF" class="mk-form" novalidate>
    <fieldset><legend>Photos * <small>1 to 5. The first is the cover.</small></legend><div class="mk-files">${ph.map((p,i)=>`<span class="mk-file">${p.id?mkImgTag(p.id,200,''):`<img src="${p.data}" alt="">`}${i===0?'<em>Cover</em>':''}<button type="button" data-mkrmph="${i}" aria-label="Remove">×</button></span>`).join('')}${ph.length<5?'<label class="mk-add">＋<input type="file" accept="image/*" id="mkPhotoIn" hidden multiple></label>':''}</div></fieldset>
    <label>Name of the kit *<input name="title" maxlength="80" required value="${esc(D.title||'')}"></label>
    <div class="mk-g3"><label>Category *<select name="cat">${cfg.cats.map(c=>`<option ${D.cat===c?'selected':''}>${esc(c)}</option>`).join('')}</select></label>
      <label>Price for one kit (TT$) *<input name="price" type="number" min="${k.cost||1}" max="${cfg.maxPrice}" step="0.01" inputmode="decimal" value="${D.price||''}"></label>
      <label>How many kits *<input name="qty" type="number" min="1" max="99" step="1" value="${D.qty||1}"></label></div>
    <p class="mk-earnline" id="mkKitEarn" role="status">${mkKitEarn(k,+D.price)}</p>
    ${mkKitBox(k)}
    <label>Description<textarea name="desc" maxlength="1500" rows="4">${esc(d.desc||'')}</textarea></label>
    <label class="chk"><input type="checkbox" name="handmade" ${d.handmade?'checked':''}> This is my own design *</label>
    <div class="mk-act"><button type="submit" class="btn primary">${cfg.approve?'Send For Approval':'Put It On Sale'}</button><button type="button" class="btn" data-mkcancel>Cancel</button><span class="hint" id="mkListMsg" role="status"></span></div></form></div>`; }
function mkApplyHtml(s){ const A=MK.app||(MK.app={files:{location:[],products:[],registration:[]}}); const f=(s||{});
  const up=(kind,label,hint,max,pdf)=>`<div class="mk-up"><b>${label}</b><small>${hint}</small><div class="mk-files">${A.files[kind].map((x,i)=>`<span class="mk-file">${x.pdf?'📄 PDF':`<img src="${x.data}" alt="">`}<button type="button" data-mkrmfile="${kind}:${i}" aria-label="Remove">×</button></span>`).join('')}${A.files[kind].length<max?`<label class="mk-add">＋<input type="file" accept="image/*${pdf?',application/pdf':''}" data-mkfile="${kind}" hidden ${max>1?'multiple':''}></label>`:''}</div></div>`;
  return `<div class="mk-panel"><h2>Apply to Sell</h2>${s&&s.status==='rejected'?`<div class="mk-warn">Your last application wasn't approved${s.note?': '+esc(s.note):'.'} Please update it and try again.</div>`:''}
  <p class="hint">To keep buyers safe, every seller is checked by the shop. Your phone number and documents are only seen by the shop.</p>
  <form id="mkApply" class="mk-form" novalidate>
    <div class="mk-g2"><label>Business name *<input name="business" maxlength="80" required value="${esc(f.business||'')}"></label>
      <label>What you make *<select name="type">${MK_TYPES.map(t=>`<option ${f.type===t?'selected':''}>${t}</option>`).join('')}</select></label></div>
    <label>About your business<textarea name="about" maxlength="600" rows="3">${esc(f.about||'')}</textarea></label>
    <div class="mk-g3"><label>Town *<input name="town" maxlength="60" required value="${esc(f.town||'')}"></label>
      <label>Region *<select name="region"><option value="">Choose…</option>${MK_REGIONS.map(r=>`<option ${f.region===r?'selected':''}>${r}</option>`).join('')}</select></label>
      <label>Phone / WhatsApp * <small>only the shop sees it</small><input name="phone" inputmode="tel" maxlength="25" value="${esc(f.phone||'')}"></label></div>
    <fieldset><legend>Your business pages * <small>at least one</small></legend>${[0,1,2].map(i=>`<input name="social" aria-label="Business page link" type="url" maxlength="200" value="${esc((f.social||[])[i]||'')}">`).join('')}
      <small class="hint">Facebook, Instagram, TikTok, Etsy, Pinterest, YouTube, X, Threads, Linktree or WhatsApp links.</small></fieldset>
    <fieldset><legend>Proof of your business *</legend><p class="hint">Add <b>photos of your workspace or shop and of your products</b>, <b>or</b> your <b>business registration document</b>.</p>
      ${up('location','📍 Your workspace or shop','up to 3 photos',3)}${up('products','💎 Your products','up to 3 photos',3)}${up('registration','📄 Business registration (optional if you add photos)','photo or PDF',1,true)}
      <label>Registration number (if registered)<input name="regNo" maxlength="40" value="${esc(f.regNo||'')}"></label></fieldset>
    ${MK.mine.cfg.rules?`<details class="mk-rules"><summary>Marketplace Rules</summary><div>${esc(MK.mine.cfg.rules).replace(/\n/g,'<br>')}</div></details>`:''}
    <label class="chk"><input type="checkbox" name="agree"> I make what I sell myself (or with my team), and I agree to the <a href="terms.html" target="_blank" rel="noopener">terms</a> and marketplace rules.</label>
    <div class="mk-act"><button type="submit" class="btn primary">Send Application</button><span class="hint" id="mkAppMsg"></span></div></form></div>`; }
function mkListFormHtml(){ const D=MK.draft, d=D.details||{}, cfg=MK.mine.cfg, jewel=!D.cat||MK_JEWEL.includes(D.cat);
  const ph=[...(D.keep||[]).map(id=>({id})),...(D.adds||[]).map(data=>({data}))];
  return `<div class="mk-panel"><div class="mk-row"><h2>${D.no?'Edit Your Piece':'Post A Piece'}</h2></div>
  <form id="mkListF" class="mk-form" novalidate>
    <fieldset><legend>Photos * <small>1 to 5 — the first is the cover. Use your own photos.</small></legend><div class="mk-files">${ph.map((p,i)=>`<span class="mk-file">${p.id?mkImgTag(p.id,200,''):`<img src="${p.data}" alt="">`}${i===0?'<em>Cover</em>':''}<button type="button" data-mkrmph="${i}" aria-label="Remove">×</button></span>`).join('')}${ph.length<5?'<label class="mk-add">＋<input type="file" accept="image/*" id="mkPhotoIn" hidden multiple></label>':''}</div></fieldset>
    <label>Title *<input name="title" maxlength="80" required value="${esc(D.title||'')}"></label>
    <div class="mk-g3"><label>Category *<select name="cat"><option value="">Choose…</option>${cfg.cats.map(c=>`<option ${D.cat===c?'selected':''}>${esc(c)}</option>`).join('')}</select></label>
      <label>Price (TT$ store credit) *<input name="price" type="number" min="1" max="${cfg.maxPrice}" step="0.01" inputmode="decimal" value="${D.price||''}"></label>
      <label>How many *<input name="qty" type="number" min="1" max="99" step="1" value="${D.qty||1}"></label></div>
    <fieldset><legend>Material Tags</legend><div class="mk-pick">${(cfg.materials||[]).map(m=>`<label><input type="checkbox" name="materials" value="${esc(m)}" ${(d.materials||[]).includes(m)?'checked':''}><span>${esc(m)}</span></label>`).join('')}</div></fieldset>
    ${(cfg.conditions||[]).length?`<fieldset><legend>Condition</legend><div class="mk-pick">${cfg.conditions.map(c=>`<label><input type="radio" name="condition" value="${esc(c)}" ${(d.condition||cfg.conditions[0])===c?'checked':''}><span>${esc(c)}</span></label>`).join('')}</div></fieldset>`:''}
    <div class="mk-checks"><label class="chk"><input type="checkbox" name="custom" ${d.custom?'checked':''}> Custom made on request</label>
      <label class="chk"><input type="checkbox" name="madeToOrder" ${d.madeToOrder?'checked':''}> Made to order <input name="days" type="number" min="0" max="60" value="${d.days||''}" placeholder="days" aria-label="Days to make" class="mk-days"></label>
      ${jewel?`<label class="chk"><input type="checkbox" name="nickelFree" ${d.nickelFree?'checked':''}> Nickel-free</label>`:''}</div>
    <details class="mk-more" ${MK.more||d.desc||d.size||d.care||(d.colours||[]).length?'open':''}><summary>More Details (Optional)</summary>
      <label>Description<textarea name="desc" maxlength="1500" rows="4">${esc(d.desc||'')}</textarea></label>
      <fieldset><legend>Colours</legend><div class="mk-pick">${MK_COLOURS.map(c=>`<label><input type="checkbox" name="colours" value="${c}" ${(d.colours||[]).includes(c)?'checked':''}><span>${c}</span></label>`).join('')}</div></fieldset>
      <div class="mk-g3"><label>${jewel?'Length / size':'Size'}<input name="size" maxlength="80" value="${esc(d.size||'')}"></label>
        ${jewel?`<label>Closure<select name="closure"><option value="">—</option>${(cfg.closures||[]).map(c=>`<option ${d.closure===c?'selected':''}>${esc(c)}</option>`).join('')}</select></label>`:''}
        <label>Weight<input name="weight" maxlength="30" value="${esc(d.weight||'')}"></label></div>
      <label>Care instructions<input name="care" maxlength="200" value="${esc(d.care||'')}"></label></details>
    <label class="chk"><input type="checkbox" name="handmade" ${d.handmade?'checked':''}> I made this myself and the photos are my own *</label>
    <div class="mk-act"><button type="submit" class="btn primary">${cfg.approve?'Send For Approval':'Put It On Sale'}</button><button type="button" class="btn" data-mkcancel>Cancel</button><span class="hint" id="mkListMsg" role="status"></span></div></form></div>`; }
function mkDraftRead(){ const f=$('#mkListF'); if(!f||!MK.draft) return; const kit=MK.draft.details.kit; const m=f.querySelector('.mk-more'); MK.more=!!(m&&m.open); const v=n=>(f.elements[n]?f.elements[n].value:'').trim(), all=n=>[...f.querySelectorAll(`[name="${n}"]:checked`)].map(x=>x.value), on=n=>!!(f.elements[n]&&f.elements[n].checked);
  Object.assign(MK.draft,{title:v('title'),cat:v('cat'),price:v('price'),qty:v('qty'),details:{desc:v('desc'),materials:all('materials'),colours:all('colours'),size:v('size'),closure:v('closure'),weight:v('weight'),care:v('care'),condition:v('condition'),madeToOrder:on('madeToOrder'),days:v('days'),custom:on('custom'),nickelFree:on('nickelFree'),handmade:on('handmade'),...(kit?{kit}:{})}}); }
function mkPhoto(file,max){ return new Promise((res,rej)=>{ if(file.type==='application/pdf'){ if(file.size>4.5e6) return rej(new Error('filesize')); const r=new FileReader(); r.onload=()=>res({data:r.result,pdf:true}); r.onerror=()=>rej(new Error('filetype')); r.readAsDataURL(file); return; }
  if(!/^image\//.test(file.type)) return rej(new Error('filetype')); const url=URL.createObjectURL(file), im=new Image();
  im.onload=()=>{ const k=Math.min(1,(max||1600)/Math.max(im.width,im.height)), c=document.createElement('canvas'); c.width=Math.round(im.width*k); c.height=Math.round(im.height*k); c.getContext('2d').drawImage(im,0,0,c.width,c.height); URL.revokeObjectURL(url); res({data:c.toDataURL('image/jpeg',.85)}); };
  im.onerror=()=>{ URL.revokeObjectURL(url); rej(new Error('filetype')); }; im.src=url; }); }
function mkAppRead(){ const f=$('#mkApply'); if(!f) return null; const v=n=>(f.elements[n]?f.elements[n].value:'').trim();
  return {business:v('business'),type:v('type'),about:v('about'),town:v('town'),region:v('region'),phone:v('phone'),regNo:v('regNo'),social:[...f.querySelectorAll('[name=social]')].map(x=>x.value.trim()).filter(Boolean)}; }
function mkAppRefill(d){ const f=$('#mkApply'); if(!f||!d) return; ['business','type','about','town','region','phone','regNo'].forEach(n=>{ if(f.elements[n]&&d[n]!=null) f.elements[n].value=d[n]; }); const s=f.querySelectorAll('[name=social]'); (d.social||[]).forEach((u,i)=>{ if(s[i]) s[i].value=u; }); }
