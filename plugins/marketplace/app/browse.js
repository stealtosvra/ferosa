/* ---------- Marketplace: the pieces, shown where the shop shows its products ---------- */
const MK_FLAGS=[['kit','📿 Bead Kits'],['custom','✂️ Custom Made'],['ready','🟢 Ready Now'],['nickel','🌿 Nickel-Free']];
const mkIs={kit:l=>!!l.details.kit,custom:l=>l.details.madeToOrder||l.details.custom,ready:l=>!l.details.madeToOrder,nickel:l=>l.details.nickelFree};
const mkEmptyHtml=(text,btn)=>`<div class="mk-empty">${text}${btn||''}</div>`;
function mkList(){ const L=(MK.pub&&MK.pub.listings)||[], q=MK.q.trim().toLowerCase();
  const r=L.filter(l=>(!MK.cat||l.cat===MK.cat)&&(!MK.mat||(l.details.materials||[]).includes(MK.mat))&&(!MK.flag||mkIs[MK.flag](l))
    &&(!q||[l.title,l.cat,l.seller&&l.seller.business,(l.details.materials||[]).join(' '),(l.details.colours||[]).join(' '),l.details.condition,l.details.desc].join(' ').toLowerCase().includes(q)));
  return MK.sort==='low'?r.sort((a,b)=>a.price-b.price):MK.sort==='high'?r.sort((a,b)=>b.price-a.price):r; }
function mkCard(l){ const d=l.details, tags=(d.materials||[]).slice(0,2), flag=d.kit?'Bead Kit':d.madeToOrder?'Made To Order':d.custom?'Custom Made':d.condition&&d.condition!=='New'?d.condition:'';
  return `<button type="button" class="mk-card" data-mkitem="${esc(l.no)}"><span class="mk-ph">${l.photos[0]?mkImgTag(l.photos[0],500,l.title):'<span class="mk-noimg">💎</span>'}${flag?`<span class="mk-tag">${esc(flag)}</span>`:''}</span>
  <span class="mk-ct"><b>${esc(l.title)}</b><small>${esc(l.cat)}</small>${tags.length?`<span class="mk-mats">${tags.map(t=>`<i>${esc(t)}</i>`).join('')}</span>`:''}<span class="mk-price">${mkMoney(l.price)} <small>credit</small></span><span class="mk-by">${l.seller&&l.seller.shop?'By the shop: ':'✓ '}${esc(l.seller?l.seller.business:'')}${l.seller&&l.seller.town?' · '+esc(l.seller.town):''}</span></span></button>`; }
function mkFilters(all){   // only what the pieces on sale really have
  const mats={}; all.forEach(l=>(l.details.materials||[]).forEach(m=>{ mats[m]=(mats[m]||0)+1; })); const top=Object.keys(mats).sort((a,b)=>mats[b]-mats[a]).slice(0,10);
  const chip=(k,v,name,on)=>`<button type="button" class="chip ${on?'on':''}" aria-pressed="${on}" data-mk${k}="${esc(v)}">${esc(name)}</button>`;
  const L=MK_FLAGS.filter(([k])=>all.some(mkIs[k])&&!all.every(mkIs[k])).map(([k,n])=>chip('flag',k,n,MK.flag===k)).concat(top.length>1?top.map(m=>chip('mat',m,m,MK.mat===m)):[]);
  return L.length?`<div class="mk-chips">${L.join('')}</div>`:''; }
function mkBrowseHtml(){ if(!MK.pub) return mkEmptyHtml('Loading the marketplace…');
  if(MK.pub.error) return mkEmptyHtml('⚠️ Couldn\'t load the marketplace. Check your connection and try again. ','<button type="button" class="btn small" data-mkreload>Retry</button>');
  if(MK.pub.on===false) return mkEmptyHtml('The marketplace is closed right now. Please check back soon.');
  const all=MK.pub.listings||[], list=mkList(), both=MK.pub.cfg&&MK.pub.cfg.handover==='both';
  return `<p class="mk-how"><span>Handmade by verified local makers</span><span>Pay with store credit, held by the shop</span><span>${both?'Collect at the shop or from the maker':'Collect at the shop'}</span></p>
  <div class="mk-tools"><input type="search" id="mkQ" aria-label="Search handmade pieces" placeholder="Search handmade pieces…" value="${esc(MK.q)}"><select id="mkSort" aria-label="Sort"><option value="new">Newest</option><option value="low" ${MK.sort==='low'?'selected':''}>Price: low to high</option><option value="high" ${MK.sort==='high'?'selected':''}>Price: high to low</option></select></div>${mkFilters(all)}
  ${list.length?`<div class="mk-grid">${list.map(mkCard).join('')}</div>`:mkEmptyHtml(all.length?'Nothing matches that. ':'No pieces here yet.',all.length?'<button type="button" class="btn small" data-mkclear>Show All</button>':'')}`; }
/* the title row, the tabs and one of the three views, all inside the shop's own product area */
function mkPaint(){ const R=$('#results'); if(!R) return; const t=MK.tab, n=t==='browse'?mkList().length:0, q=$('#mkQ'), pos=q&&document.activeElement===q?q.selectionStart:null;
  document.body.classList.add('mk-inline'); const tab=(k,name)=>`<button type="button" role="tab" aria-selected="${t===k}" data-mktab="${k}">${name}</button>`;
  const cr=$('#crumbs'), pt=$('#pageTitle'), ps=$('#pageSub');
  if(cr) cr.innerHTML=(window.SHOP_ALONE?'':'<span data-cat="">Home</span> › ')+'<span data-mkside="">Marketplace</span>'+(t==='browse'?MK.cat?' › '+esc(MK.cat):'':t==='sell'?' › Sell':' › My Orders');
  if(pt) pt.textContent='🛍️ '+(t==='browse'?MK.cat||'Marketplace':t==='sell'?'Sell Your Work':'My Orders & Earnings'); if(ps) ps.textContent=t==='browse'&&MK.pub&&!MK.pub.error?n+' piece'+(n===1?'':'s'):'';
  document.querySelectorAll('#tree .row.active,#myTree .row.active,#cmLeft .on').forEach(r=>r.classList.remove('active','on'));
  R.innerHTML=`<div id="mkInline"><div class="mk-tabs" role="tablist" aria-label="Marketplace">${tab('browse','Browse')}${tab('sell','Sell')}${ACCT.user?tab('mine','My Orders'):''}</div>${t==='browse'?mkBrowseHtml():t==='mine'?mkOrdersHtml():mkSellHtml()}</div>`; mkSide();
  if(!ACCT.user&&t!=='browse') mkGsi('#gsiBtnMk2'); else if(t!=='browse'&&!MK.mine) mkLoadMine();
  if(pos!=null&&$('#mkQ')){ $('#mkQ').focus(); $('#mkQ').setSelectionRange(pos,pos); } }
