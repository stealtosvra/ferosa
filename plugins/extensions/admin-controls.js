;(()=>{
 function mount(){
  const top=document.querySelector('header .top-actions'),side=document.getElementById('aside');
  if(!top||!side||document.getElementById('ferosaControls'))return;
  const css=document.createElement('style');
  css.textContent=`
  .thumb .srctag.st-ferosah{background:#f8e6ef;color:#78284f;border-color:#e0aec6;pointer-events:none}html[data-theme=dark] .thumb .srctag.st-ferosah{background:#402338;color:#ffd6ea;border-color:#86546f}
  #brand>.admin-flag{position:relative!important;inset:auto!important;flex:none;margin-inline-start:14px;order:99}
  .topbar.ferosaAdminBar>.top-actions{margin-inline-start:auto!important;justify-content:flex-end!important;align-items:center}
  @media(max-width:900px){.ferosaAdminBar .top-actions>.ferosaCartEnd{order:9999!important;flex:none!important;margin-inline-start:auto!important}}
  @media(max-width:650px){.ferosaAdminBar>#brand{justify-content:flex-start!important;flex-wrap:wrap;row-gap:6px}.ferosaAdminBar>.top-actions{width:100%;flex-wrap:wrap!important}.ferosaAdminBar #brand>.admin-flag{margin-inline-start:9px}}
  #menuOv .menuFolded{display:none!important}
  #ferosaControls{min-width:0}
  #ferosaControls h3{margin-bottom:9px}
  #ferosaControlList{display:grid;grid-template-columns:minmax(0,1fr);gap:6px}
  #ferosaControlList>:is(button,a):not([hidden]){display:flex;align-items:center;justify-content:flex-start;gap:7px;width:100%;min-height:40px;height:auto;box-sizing:border-box;padding:9px 12px;text-align:left;white-space:normal;text-decoration:none;font:inherit;font-size:14px}
  #ferosaControlList [hidden]{display:none!important}
  #ferosaControlList .cbadge{margin-left:auto}
  @media(max-width:900px){#ferosaControls{display:block}#ferosaControlList>:is(button,a){min-height:44px}}
  `;
  document.head.append(css);
  const panel=document.createElement('section');
  panel.id='ferosaControls';panel.className='card side-sec nav-sec';
  panel.innerHTML='<h3>Controls</h3><div id="ferosaControlList"></div>';
  const head=side.querySelector(':scope > .sidehead');
  if(head)head.after(panel);else side.prepend(panel);
  const list=panel.lastElementChild;const grid=document.querySelector('#menuOv .mgrid');
const news=document.createElement('button');news.type='button';news.className='card mtile';news.innerHTML='<span class="mic">📰</span><b>Updates &amp; socials</b><small>Write or edit store updates and connect accounts</small>';
news.onclick=()=>window.open('/updates/manage.html','_blank','noopener,noreferrer,width=840,height=850');(grid||list).append(news);
  // Security lives in its own plugin: without it, what depends on it asks to be activated
  if(typeof Shell!=='undefined'){
   if(!Shell.has('security')){const s=document.createElement('button');s.type='button';s.className='card mtile';s.innerHTML='<span class="mic">🛡️</span><b>Security</b><small>Not active. Turn it on in 🧩 Core</small>';s.onclick=()=>ShellCore.openInstaller();(grid||list).append(s)}
   document.addEventListener('click',e=>{if(e.target.closest?.('[data-go=geo]')&&!Shell.has('security')){e.preventDefault();e.stopImmediatePropagation();toast('This needs Security. Turn it on in 🧩 Core.')}},true);
  }
   const keep='#themeBtn,.themebtn,#shellSignOut,#shellSignIn,#acctBtn,#cartBtn,.ac-btn,#adminCartBtn,#sideMenuBtn,#legacyActions,.admin-flag,#themeAura';
  function arrange(){
   const brand=document.getElementById('brand'),badge=top.querySelector('.admin-flag');
   top.closest('.topbar')?.classList.add('ferosaAdminBar');
   if(brand&&badge)brand.append(badge);
   for(const el of top.children){
    if(el.matches('#cartBtn,.ac-btn,#adminCartBtn')||el.querySelector('#cartBtn,.ac-btn,#adminCartBtn')||/^cart\b/i.test(el.textContent.replace(/^[^a-z]+/i,'').trim()))el.classList.add('ferosaCartEnd');
   }
   const sign=document.getElementById('shellSignOut');
   const core=document.getElementById('coreBtn');
   const shell=core?.parentElement;
   if(sign&&!top.contains(sign))top.append(sign);for(const el of top.children){if(el.querySelector('#shellSignIn,#shellSignOut,#acctBtn'))el.classList.add('ferosaAuth');}
   for(const node of Array.from(top.children)){
    if(node.matches(keep)||node.querySelector(keep))continue;
    if(!node.matches('button,a,[role="button"],.btn')&&!node.querySelector('button,a'))continue;
    if(/^(sign in|sign out|log in|log out|cart)\b/i.test(node.textContent.replace(/^[^a-z]+/i,'').trim()))continue;
    list.append(node);
   }
   if(core&&!list.contains(core))list.append(core);
   if(shell&&shell!==top&&!shell.children.length&&shell.style.position==='fixed')shell.remove();
   const theme=document.querySelector('#themeBtn,.themebtn'),cart=document.querySelector('#acBtn,#adminCartBtn,#cartBtn,.ac-btn'),auth=sign||document.getElementById('shellSignIn')||document.getElementById('acctBtn');
   if(theme&&cart&&auth){
     const group=[theme,cart,auth];
     if(group.some((n,i)=>top.children[top.children.length-3+i]!==n))top.append(...group);
     group.forEach((n,i)=>{
       for(const [k,v] of Object.entries({order:String(9997+i),position:'relative',inset:'auto',transform:'none','margin-inline':'0',flex:'0 0 auto'}))n.style.setProperty(k,v,'important');
     });
   }
  }
  const results=document.getElementById('results');
  function markStock(){
   if(typeof items==='undefined'||!items.length||typeof isInStore!=='function')return;
   const cards=results.querySelectorAll('.grid .card.item[data-id]');
   if(!cards.length)return;
   const cache=typeof memo==='function'?memo():{};
   if(cache.ferosaData!==items||cache.ferosaSize!==items.length){
    cache.ferosaData=items;cache.ferosaSize=items.length;
    cache.ferosaIds=new Map(items.map(it=>[String(it.id),it]));
   }
   for(const card of cards){
    const it=cache.ferosaIds.get(card.dataset.id),thumb=card.querySelector('.thumb');
    if(!it||!thumb||(!it.legacy&&!isInStore(it))||thumb.querySelector('.st-ferosah'))continue;
    const existing=thumb.querySelector('.srctag');
    if(existing&&/^ferosah?$/i.test(existing.textContent.trim())){existing.textContent='Ferosah';existing.classList.add('st-ferosah');continue}
    const tag=document.createElement('span');tag.className='srctag st-ferosah';tag.textContent='Ferosah';
    if(existing)tag.style.bottom='34px';
    thumb.append(tag);
   }
  }
  if(results){new MutationObserver(markStock).observe(results,{childList:true});markStock()}
  arrange();
  new MutationObserver(arrange).observe(top,{childList:true});
  const late=new MutationObserver(()=>{if(document.querySelector('#acBtn,#adminCartBtn,.ac-btn')){late.disconnect();arrange()}});
  late.observe(document.body,{childList:true,subtree:true});
  list.addEventListener('click',e=>{
   if(side.classList.contains('show')&&e.target.closest('button,a'))document.getElementById('sideClose')?.click();
  },true);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();

;(()=>{
 let seq=0,visible=false;
 function sync(){
  const menu=document.getElementById('menuOv'),root=menu?.querySelector('.content');
  const open=!!menu?.getClientRects().length,reset=open&&!visible;
  visible=open;
  if(!root)return;
  // Keep every section and its controls, with one level of folding.
  for(const inner of root.querySelectorAll('.mgrid .mgrid')){
   const parent=inner.parentElement.closest('.mgrid');
   if(!parent)continue;
   let heading=inner.previousElementSibling;
   const note=heading?.matches('.msec-note')?heading:null;
   if(note)heading=note.previousElementSibling;
   if(heading?.matches('.msec')){
    parent.after(heading,...(note?[note]:[]),inner);
   }else inner.replaceWith(...inner.childNodes);
  }
  for(const grid of root.querySelectorAll('.mgrid')){
   let h=grid.previousElementSibling;
   const note=h?.matches('.msec-note')?h:null;
   if(note)h=note.previousElementSibling;
   if(!h?.matches('.msec'))h=null;
   for(const tile of grid.querySelectorAll('.mtile'))tile.classList.add('mfeat');
   if(!h){
    h=document.createElement('h3');h.className='msec';h.textContent='Overview & updates';(note||grid).before(h);
   }
   let b=h.querySelector('.sectionToggle');
   if(!b){
    b=document.createElement('button');b.type='button';b.className='sectionToggle';
    const label=document.createElement('span');label.append(...h.childNodes);
    b.append(label);b.insertAdjacentHTML('beforeend','<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6"/></svg>');h.append(b);
   }
   if(!reset&&grid.id&&b.getAttribute('aria-controls')===grid.id)continue;
   b.setAttribute('aria-controls',grid.id||(grid.id='menuFold'+(++seq)));
   function fold(closed){
    h.classList.toggle('folded',closed);b.setAttribute('aria-expanded',String(!closed));
    for(const el of [note,grid])if(el){
     el.classList.toggle('menuFolded',closed);
     if(closed)el.style.setProperty('display','none','important');else el.style.removeProperty('display');
    }
   }
   b.onclick=()=>fold(b.getAttribute('aria-expanded')==='true');fold(true);
  }
 }
 new MutationObserver(records=>{
  if(records.some(r=>r.target.id==='menuOv'||r.type==='childList'&&(r.target.closest?.('#menuOv')||[...r.addedNodes].some(n=>n.id==='menuOv'||n.querySelector?.('#menuOv')))))sync();
 }).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['style','class','hidden','aria-hidden']});
 sync();
})();