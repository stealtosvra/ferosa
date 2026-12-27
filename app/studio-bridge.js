/* Between the shop and the Bead Studio (studio/). It belongs to the shop, so a new version of the app never touches it. tools/studio/install.mjs puts it in the app's page.
   Inside the shop's Studio tab the app starts at once. Opened by its own address there is first a short page, and the 3D part loads when the visitor asks for it. */
(()=>{
 const me=document.currentScript,app=me.dataset.app,lists=me.dataset.lists||'',h=document.documentElement,HOME=location.origin,framed=(()=>{try{return parent!==window&&parent.location.origin===HOME}catch{return false}})(),tell=m=>framed&&parent.postMessage(m,HOME);
 if(framed)h.classList.add('in-shop');
 /* light or dark, the way the shop has it now */
 const get=k=>{try{return localStorage.getItem(k)}catch{return null}},mq=matchMedia('(prefers-color-scheme:dark)'),sys=()=>mq.matches?'dark':'light';
 const want=()=>{const p=framed&&parent.document.documentElement.dataset.theme;if(p==='dark'||p==='light')return p;const v=get('shell-theme');if(v==='dark'||v==='light')return v;try{const o=JSON.parse(v);if(o&&o.sys===sys())return o.t}catch{}return sys()};
 /* the shop's own colours: another skin or another main colour in the shop is taken over here. left: the app's name, right: the shop's */
 const TINT={bg:'lk-bg',panel:'lk-panel',ink:'lk-ink',muted:'lk-muted',line:'lk-line',accent:'lk-accent',link:'lk-link',rose:'accent-2',soft:'accent-soft',on:'lk-on'};
 const skin=()=>{if(!framed)return;const s=getComputedStyle(parent.document.documentElement);for(const k in TINT){const v=s.getPropertyValue('--'+TINT[k]).trim();if(v)h.style.setProperty('--'+k,v)}
  h.classList.toggle('new-tint',!/^#(8a3b6b|a8487f)$/i.test(s.getPropertyValue('--lk-accent').trim()||'#8a3b6b'))};
 const paint=()=>{const t=want();skin();if(h.dataset.theme!==t)h.dataset.theme=t};paint();mq.addEventListener('change',paint);addEventListener('storage',paint);if(framed)new MutationObserver(paint).observe(parent.document.documentElement,{attributes:true,attributeFilter:['data-theme']});
 /* today's prices and what is no longer sold: prices.json is written by .github/studio.mjs */
 const now=fetch('prices.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null),ask=window.fetch,mine=fetch('/plugins/bead-studio/settings.json',{cache:'no-cache'}).then(r=>r.ok?r.json():{}).catch(()=>({}));   // mine: what the owner changed in Menu > Bead Studio
 const fresh=(d,n,m)=>{n=n||{price:{},gone:[]};const gone=new Set(n.gone),E=m.items||{},fix=L=>L.filter(i=>!gone.has(i.sku)&&!(E[i.sku]&&E[i.sku].h)).map(i=>{const e=E[i.sku],p=n.price[i.sku];return p||e?{...i,...(p?{price:p}:{}),...(e&&e.n?{name:e.n}:{}),...(e&&e.m&&i.role!=='tool'?{role:'tool',kind:'More pieces'}:{})}:i});return Array.isArray(d)?fix(d):Array.isArray(d&&d.items)?{...d,generated:n.at||d.generated,items:fix(d.items)}:d};
 /* the lists carry the number of their version (lists), so a phone keeps them until they change; the first one is fetched while the app itself is still on its way */
 const list=f=>ask(f+(lists?'?v='+lists:'')),early={};
 window.fetch=async function(u){const f=(/\/(catalog[\w-]*\.json)$/.exec(String(u&&u.url||u&&new URL(u,location.href).href))||[])[1],r=await(f?early[f]||list(f):ask.apply(this,arguments));if(f)delete early[f];if(f&&r.ok){const j=r.json.bind(r);r.json=async()=>fresh(await j(),await now,await mine)}return r};
 /* a finished design goes straight to the shop's cart, without a new tab; the logo leads home */
 const shop=u=>{try{const x=new URL(u,location.href);return /(^|\.)ferosah\.com$/.test(x.host)||x.origin===HOME?x:null}catch{return null}};
 const open=window.open;window.open=function(u){const x=shop(u);if(x&&/^#add=/.test(x.hash)){if(framed){tell({ferosa:'design',hash:x.hash});return null}location.href=HOME+'/'+x.hash;return null}return open.apply(window,arguments)};
 document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href]'),x=a&&shop(a.href);if(!x||!framed||e.ctrlKey||e.metaKey||x.pathname.startsWith('/studio/'))return;e.preventDefault();e.stopPropagation();tell(/^#add=/.test(x.hash)?{ferosa:'design',hash:x.hash}:{ferosa:'home'})},true);
 /* a design to sell as a kit: kept for the marketplace, which asks for the price */
 addEventListener('studio-kit',e=>{if(framed)return tell({ferosa:'kit',kit:e.detail});try{localStorage.setItem('ferosa-kit',JSON.stringify(e.detail))}catch{}location.href=HOME+'/#mk-sell'});
 /* the owner's names for the tabs and other words, and the options the app starts with (window.STUDIO) */
 const own=m=>{window.STUDIO={texts:m.texts||{},options:m.options||{}};for(const [k,v] of Object.entries(m.tabs||{})){const e=document.getElementById('t-'+k);if(e)e.textContent=v}
  const W=Object.entries(m.texts||{}).filter(([a,b])=>a&&b&&a!==b);if(!W.length)return;const t=document.createTreeWalker(document.body,4);for(let n;n=t.nextNode();){if(n.parentNode.nodeName==='SCRIPT'||n.parentNode.nodeName==='STYLE')continue;for(const [a,b] of W){if(n.data.trim()===a){n.data=n.data.replace(a,()=>b);break}if(a.length>11&&n.data.includes(a))n.data=n.data.split(a).join(b)}}for(const e of document.querySelectorAll('[placeholder]'))for(const [a,b] of W)if(e.placeholder===a)e.placeholder=b};
 /* how many people are in the Studio: a number made up for this opening goes to the shop's counter and is forgotten when the Studio closes; nothing is kept on the visitor's device.
    Robots are left out. first: 1 = a visitor, 2 = a device the admin was opened on (people try the Studio on the owner's phone and computer too): Statistics counts both and says how many were on those devices */
 const live=()=>{const at='https://ferosa-stats.stealtosvra.workers.dev/l',id=Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>(b%36).toString(36)).join('')+Date.now().toString(36);if(navigator.webdriver&&!window.EDGE_TEST)return;let first=get('shell-admin-here')?'2':'1',on=false,last=0,here=false;const away=()=>document.visibilityState==='hidden'||framed&&!(window.frameElement&&frameElement.getClientRects().length),bye=()=>{if(here&&navigator.sendBeacon)navigator.sendBeacon(at,id+'||1');here=false;last=0};   // away: another tab, or another part of the shop
  const beat=async()=>{if(away())return bye();if(on)return;on=true;here=true;try{const r=await ask(at,{method:'POST',body:id+'|'+first+'|',credentials:'omit',referrerPolicy:'origin'});if(r.ok){first='';last=Date.now();dispatchEvent(new CustomEvent('studio-live',{detail:(await r.json()).n}))}}catch{}on=false};
  beat();setInterval(beat,45e3);document.addEventListener('visibilitychange',()=>{if(away())bye();else if(Date.now()-last>5e3)beat()});addEventListener('pagehide',bye)};
 /* start */
 const begin=async()=>{h.classList.add('sb-on');early['catalog-3d.json']=list('catalog-3d.json');early['catalog-3d.json'].catch(()=>{});own(await mine);if(me.dataset.engine){const l=document.createElement('link');l.rel='modulepreload';l.href=me.dataset.engine;document.head.append(l)}const s=document.createElement('script');s.type='module';s.src=app;s.onerror=()=>tell({ferosa:'failed'});document.body.append(s);
  const w=document.getElementById('wait');if(!w){live();return tell({ferosa:'ready'})}const see=()=>{if(!w.isConnected||w.classList.contains('off')||!w.querySelector('b')){   // the last one: the app says itself that it could not open
   o.disconnect();tell({ferosa:'ready'});setTimeout(live,1500)}},o=new MutationObserver(see);o.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});see()};
 const ready=()=>{const b=document.getElementById('sb-go');if(framed||!b)begin();else{mine.then(m=>{if(!(m.access&&m.access.signIn===false))b.onclick=toShop;own(m)});b.onclick=begin}};
 /* where customers have to sign in, the Studio opens inside the shop, which knows who they are */
 const toShop=()=>{location.href=HOME+'/#studio'+(/^#design=/.test(location.hash)?'&'+location.hash.slice(1):'')};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready);else ready();
})();
