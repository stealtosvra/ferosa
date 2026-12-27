/* The Admin Menu: every tile in the section it belongs to. Plugins put their tiles under Customers, whatever they are for; this moves them.
   A section is found by a tile that is always in it, so its title can be reworded. A tile nobody listed here goes to "More Tools". */
(()=>{
 const PLAN=[['stats',['stats','salesOpen','views','competitors','calendar','ferosaNews']],
  ['customers',['customers','preorders','requests','messages','community','roles','credit','geo','gsi']],
  ['sales',['payments','deliveries','shipment','sales','market','kits','ads','inbox']],
  ['mystock',['counter','mystock','myorders','myhist','ordgrab','tagScan','labels','storemap','finder']],
  ['publish',['publish','sync','fhedit','seo','diagnosis','helper','arrange','palette','plugins','code','beadstudio','studioset']],
  ['settings',['settings','privacy','security','bots','backups','mail','documents']]];
 const key=t=>t.dataset.go||t.id,root=()=>document.querySelector('#menuOv .content'),find=(r,k)=>[...r.querySelectorAll('.mtile')].find(t=>key(t)===k);
 function more(r){let g=document.getElementById('menuMore');if(!g){const h=document.createElement('h3');h.className='msec';h.textContent='More Tools';g=document.createElement('div');g.className='mgrid';g.id='menuMore';const last=[...r.querySelectorAll('.mgrid')].pop();last.after(h,g)}return g}
 function sort(){
  const r=root();if(!r)return;
  // "Pre-orders" and "Orders" opened the same window: one tile stays, with the number of new ones on it
  const pre=find(r,'preorders'),twin=find(r,'orders');
  if(pre&&twin&&!twin.hidden){const n=twin.querySelector('#menuOrdersBadge');if(n)pre.append(n);twin.hidden=true;twin.style.display='none'}
  const mixed=find(r,'customers')?.closest('.mgrid');if(!mixed)return;
  const home=new Map();
  for(const [anchor,list] of PLAN){const g=find(r,anchor)?.closest('.mgrid');if(!g)continue;let after=null;
   for(const k of list){const t=find(r,k);if(!t)continue;home.set(t,g);
    if(t.closest('.mgrid')!==g||(after&&!(after.compareDocumentPosition(t)&4)))after?after.after(t):g.prepend(t);after=t}}
  for(const t of [...mixed.querySelectorAll('.mtile')])if(!home.has(t)&&t.closest('.mgrid')===mixed)more(r).append(t);
 }
 let wait=0;const later=()=>{if(!wait)wait=setTimeout(()=>{wait=0;sort();const f=document.getElementById('menuFind'),r=root();if(f&&r.firstElementChild!==f)r.prepend(f)},0)};
 function start(){const r=root();if(!r)return;sort();search(r);new MutationObserver(l=>{if(l.some(m=>[...m.addedNodes].some(n=>n.nodeType===1&&(n.matches('.mtile,.mgrid,.btn')||n.querySelector?.('.mtile')))))later()}).observe(r,{childList:true,subtree:true})}
 /* Search in the menu: while typing, only the tiles that fit stay. It looks at a tile's name and description, at the name of its section, and at a few other words people use for it. */
 const ALSO={diagnosis:'seo google errors audit speed scan repair fix',seo:'google search meta',calendar:'dates scans updates github security',plugins:'features switch on off install',palette:'colours colors theme skin look',arrange:'layout order move design',fhedit:'home page front banner hero',privacy:'cookies policy terms gdpr',security:'login password admin access',backups:'restore copy save',geo:'country block access',gsi:'google login account register',payments:'paypal wipay card cash money',credit:'store credit balance money',labels:'barcode print qr sticker',counter:'cash register till sell pos',storemap:'shelf location',inbox:'google sheet orders server',shipment:'arrivals incoming delivery',views:'product views most popular opened counter seen total',competitors:'compare prices rival shops cheaper dearer report',helper:'ai automatic nightly robot',code:'editor html javascript speed lock',beadstudio:'3d designer jewellery jewelry',kits:'marketplace studio sell pack bead design',studioset:'3d designer jewellery jewelry sign in access texts',customers:'people accounts emails',preorders:'orders sales bills invoices',sync:'github publish upload update'};
 const plain=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 function search(r){if(document.getElementById('menuFind'))return;const css=document.createElement('style');css.textContent='#menuFind{position:sticky;top:0;z-index:3;margin:0 0 14px;padding:2px 0 10px;background:var(--bg-panel,var(--panel))}#menuFind input{width:100%;box-sizing:border-box;min-height:46px;padding:0 16px;border-radius:12px;font-size:16px}#menuFind p{margin:14px 4px 0;color:var(--muted)}#menuOv .content .mfnd.mfnd{display:none!important}';document.head.append(css);
  const d=document.createElement('div');d.id='menuFind';d.innerHTML='<input type="search" placeholder="Search the menu" aria-label="Search the menu" autocomplete="off" enterkeyhint="go"><p role="status" hidden>Nothing found. Try another word.</p>';r.prepend(d);const box=d.firstChild,none=d.lastChild,ov=document.getElementById('menuOv');
  const off=(e,x)=>e.classList.toggle('mfnd',x),go=()=>{const w=plain(box.value).split(/\s+/).filter(Boolean),on=!!w.length;let hits=0;ov.classList.toggle('mfs',on);for(const e of r.querySelectorAll('.mfnd'))off(e,false);for(const g of r.querySelectorAll('.mgrid.menuFolded'))g.style.setProperty('display','none','important');   // a closed section is open only while it holds a hit
  
   if(on)for(const e of r.children)if(e!==d&&!e.matches('.msec,.mgrid')&&!e.querySelector('.mgrid')){const ok=e.matches('button,a')&&w.every(x=>plain(e.textContent).includes(x));off(e,!ok);if(ok)hits++}
   if(on)for(const g of r.querySelectorAll('.mgrid')){const L=[];let sec='';for(let e=g.previousElementSibling;e&&!e.matches('.mgrid')&&e!==d;e=e.previousElementSibling){if(e.matches('button,a'))continue;L.push(e);if(e.matches('.msec')){sec=plain(e.textContent);break}}let n=0;
    for(const t of g.querySelectorAll('.mtile')){const s=plain(t.textContent+' '+(ALSO[key(t)]||'')+' ')+sec;if(!w.every(x=>s.includes(x)))off(t,true);else if(!t.hidden&&t.style.display!=='none')n++}
    hits+=n;off(g,!n);if(n&&g.classList.contains('menuFolded'))g.style.setProperty('display','grid','important');for(const e of L)off(e,!n||!e.matches('.msec'))}else hits=1;
   none.hidden=!!hits};
  box.addEventListener('input',go);box.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();[...r.querySelectorAll('.mtile')].find(t=>t.offsetParent)?.click()}if(e.key==='Escape'&&box.value){e.stopPropagation();e.preventDefault();box.value='';go()}});
  /* every time the menu opens it is whole again */
  let was=ov.classList.contains('open')||ov.offsetParent!==null;new MutationObserver(()=>{const on=getComputedStyle(ov).display!=='none';if(on&&!was){box.value='';go();if(matchMedia('(hover:hover)').matches)setTimeout(()=>box.focus({preventScroll:true}),60)}was=on}).observe(ov,{attributes:true,attributeFilter:['class','style','hidden']})}
 document.readyState==='loading'?document.addEventListener('DOMContentLoaded',start,{once:true}):start();
})();
