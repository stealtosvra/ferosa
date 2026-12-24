;(()=>{
const ship=document.getElementById('shipStrip')||document.createElement('section');
if(!ship.isConnected){ship.id='shipStrip';ship.hidden=true;ship.className='shipstrip';document.querySelector('main')?.prepend(ship)}
if(!ship||window.ferosaSocialOn)return;window.ferosaSocialOn=1;
const nets=[
 ['WhatsApp','chat.whatsapp.com','#138a51','<path fill="none" stroke="currentColor" stroke-width="1.9" d="M3 21l1.4-5a9 9 0 1 1 3.5 3.6Z"/><path d="M8 6.8q-2 1.4-.5 4.3 2.6 4.7 7.2 5.6 2.5 0 2.6-2.5l-3-1.5-1.3 1.4q-2.5-1-3.5-3.5l1.1-1.1-1.2-2.8Z"/>'],
 ['Instagram','instagram.com','#bb336a','<g stroke="currentColor" stroke-width="2.2" fill="none"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/></g><circle cx="17.5" cy="6.5" r="1.3"/>'],
 ['Facebook','facebook.com fb.me','#1769df','<path d="M14 23V13h3.5l.6-4H14V7c0-1.8.7-2.3 2.6-2.3H18V1.2L15 1q-5 0-5 5v3H7v4h3v10Z"/>'],
 ['TikTok','tiktok.com','#16161a','<path d="M13 2h3q.6 4.6 5 5v3q-3 0-5-1.6v7a6.4 6.4 0 1 1-7-6.2v3.4a3 3 0 1 0 3.6 3Z"/>'],
 ['YouTube','youtube.com youtu.be','#d82425','<path fill-rule="evenodd" d="M2 6Q3 4 12 4t10 2q2 6 0 12-1 2-10 2T2 18Q0 12 2 6ZM10 8v8l6-4Z"/>'],
 ['X','x.com twitter.com','#202024','<path fill-rule="evenodd" d="M2 2h6l5.4 7.3L20 2h2l-7.7 8.6L23 22h-6l-6.1-8L4 22H1.6l8.3-9.4Zm3 1.6 13 16.8h2L7 3.6Z"/>']
];
function urlFor(net,value){
 try{const u=new URL(value.trim());
 if(u.protocol!=='https:'||u.username||u.password||u.port||u.pathname==='/'||u.href.length>1000)return '';
 if(net[0]==='WhatsApp')return u.hostname==='chat.whatsapp.com'&&/^\/[\w-]+\/?$/.test(u.pathname)?u.href:'';
 return net[1].split(' ').some(h=>u.hostname===h||u.hostname.endsWith('.'+h))?u.href:'';
 }catch{return ''}
}
const style=document.createElement('style');
style.textContent=`
#shipStrip:not([hidden]){display:flex;flex-direction:column;justify-content:center;text-align:center;min-width:0}
#shipStrip .ss-head,#shipStrip .ss-list,#shipStrip .ss-item{justify-content:center;align-items:center}
#shipStrip .ss-head>div{flex:0 1 auto}
#shipStrip .ss-list{overflow:hidden;width:100%}
#shipStrip .ss-item{min-width:0;width:100%;box-sizing:border-box}
#shipStrip .ss-item[hidden]{display:none!important}
#shipStrip .si{align-items:center;max-width:calc(100% - 56px)}
#shipStrip .si small{white-space:normal;overflow-wrap:anywhere;max-width:100%}
#shipStrip .fsShNav{display:flex;align-items:center;justify-content:center;gap:8px;font-size:12px;color:var(--muted)}
#shipStrip .fsShNav button{background:transparent;color:var(--accent);font-size:24px;border:0;cursor:pointer;min-width:40px;min-height:40px}
#shipStrip .fsShNav button:last-child{font-size:13px}

.fsRow{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin-bottom:14px}
.fsRow>.shipstrip{min-width:0;margin:0}
.fsRow>#shipStrip[hidden]+#fsSocial{grid-column:1/-1}
.mk-inline .fsRow{display:none}
#fsSocial{display:flex;align-items:center;position:relative;overflow:hidden;padding:8px;container-type:inline-size}
#fsSocial a{flex:1;display:flex;align-items:center;justify-content:center;gap:12px;color:inherit;text-decoration:none;min-width:0;padding:4px}
#fsSocial a:hover strong{text-decoration:underline}
#fsSocial strong,#fsSocial small{display:block}
#fsSocial small{color:var(--muted);margin-top:4px;font-size:12px}
#fsSocial svg{width:42px;height:42px;border-radius:13px;padding:6px;color:white;flex:none;box-sizing:border-box}
#fsSocial button{border:0;background:transparent;color:var(--accent);font-size:24px;cursor:pointer;padding:3px;width:32px;min-height:44px}
#fsSocial button[hidden]{display:none}
#fsSocial .fsPause{position:absolute;right:3px;bottom:0;font-size:12px;min-height:26px}
@media(max-width:800px){.fsRow{grid-template-columns:minmax(0,1fr);gap:10px;width:100%;min-width:0}#fsSocial{width:100%;box-sizing:border-box;min-height:84px}#fsSocial a{overflow-wrap:anywhere}}
@container(max-width:340px){#fsSocial a{flex-wrap:wrap;gap:7px;text-align:center}#fsSocial svg{width:32px;height:32px}}
`;
style.textContent+=`
#fsSocial .fsAdPic{width:42px;height:42px;border-radius:12px;object-fit:cover;flex:none;background:var(--accent-soft);display:grid;place-items:center;font-size:24px}
#fsSocial .fsAd span{min-width:0}#fsSocial .fsAd :is(strong,small){overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#fsSocial .fsAd em{font-style:normal;font-weight:600;color:var(--accent)}
#adStrip{display:none!important}
`;
style.textContent+=`@media(max-width:800px){
html body header .topbar:not(.ferosaAdminBar):has(#themeBtn) #brand{justify-content:center!important}
html body header .topbar .top-actions:has(#themeBtn){position:static!important;transform:none!important}
html body header .topbar .top-actions #themeBtn.themebtn{position:fixed!important;inset:max(12px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) auto auto!important;z-index:50!important;box-shadow:0 3px 12px #0002;display:inline-flex!important;align-items:center!important;justify-content:center!important;flex:none!important;width:44px!important;min-width:44px!important;height:44px!important;padding:0!important;margin:0!important;border-radius:50%!important;gap:0!important;font-size:0!important}
html body header .topbar .top-actions #themeBtn .tl{display:none!important}
html body header .topbar .top-actions #themeBtn .ti{display:inline!important;font-size:20px!important;line-height:1!important}
html body main .fsRow{width:100%;max-width:100%;grid-template-columns:minmax(0,1fr)!important}
html body:not(.mk-inline) main .fsRow>#fsSocial{display:flex!important;min-width:0;box-sizing:border-box;min-height:86px;overflow:visible!important;container-type:normal}
#fsSocial a{flex-wrap:nowrap!important;text-align:center;gap:7px}
#fsSocial a span{min-width:0;overflow-wrap:anywhere}
#fsSocial svg{width:34px;height:34px}
}
`;
style.textContent+=`@media(max-width:800px){
html body header .topbar>.top-actions:has(>#cartBtn){display:flex!important;align-items:stretch!important;flex:1 1 100%!important;width:100%!important;gap:6px!important;box-sizing:border-box}
html body header .topbar>.top-actions>:is(#sideMenuBtn,#scanBtn,#acctBtn,#shellSignIn,#shellSignOut):not([hidden]){
 display:inline-flex!important;flex:1 1 0%!important;width:0!important;min-width:0!important;max-width:none!important;box-sizing:border-box!important;align-items:center!important;justify-content:center!important;gap:5px!important;margin:0!important;min-height:44px!important;height:auto!important;padding:8px 4px!important;font-size:14px!important;white-space:nowrap!important}
html body header .topbar .top-actions #sideMenuBtn{order:1!important}
html body header .topbar .top-actions #scanBtn{order:2!important}
html body header .topbar .top-actions #acctBtn{order:3!important}
html body header .topbar .top-actions #acctBtn .abl{display:block!important;position:static!important;clip-path:none!important;width:auto!important;height:auto!important;font-size:14px!important;min-width:0;max-width:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
html body header .topbar #acctBtn:not(.signed) .abl{flex-shrink:0}
html body #acctOv #acctOut{width:100%;min-height:44px;font-size:14px!important}
}
@media(max-width:355px){
html body header .topbar>.top-actions>:is(#sideMenuBtn,#scanBtn,#acctBtn):not([hidden]),html body header .topbar .top-actions #acctBtn .abl{font-size:13px!important;gap:3px!important}
html body header .topbar .top-actions #acctBtn .abg{display:none!important}
}
`;
document.head.append(style);
const row=ship.closest('.fsRow')||document.createElement('div'),card=document.getElementById('fsSocial')||document.createElement('section');   // the shop page keeps their place from the start
row.className='fsRow';card.id='fsSocial';card.className='shipstrip';card.setAttribute('aria-label','Ferosa social media and business ads');
card.innerHTML='<button aria-label="Previous">‹</button><a target="_blank" rel="noopener noreferrer"></a><button aria-label="Next">›</button><button class="fsPause" aria-label="Pause slideshow">Ⅱ</button>';
const [prev,link,next,pause]=card.children;prev.hidden=next.hidden=pause.hidden=true;
let late=false;setTimeout(()=>{late=true;draw()},12000);   // no answer from the order system: give the place back
let entries=[],key='',pos=0,timer,visible=false,paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
function schedule(){
 clearTimeout(timer);
 if(visible&&!document.hidden&&!paused&&entries.length>1)timer=setTimeout(()=>move(1),15000);
}
function move(step){
 if(!entries.length)return;
 pos=(pos+step+entries.length)%entries.length;
 if(entries[pos].ad){ad(entries[pos].ad);slide(step);return schedule()}
 link.className='';link.title='';link.rel='noopener noreferrer';delete link.dataset.ad;
 const {net:[name,,color,icon],href}=entries[pos];
 link.href=href;
 link.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" style="background:'+color+'">'+icon+'</svg><span><strong>'+(name==='WhatsApp'?'Join our WhatsApp group':name)+'</strong><small>'+(name==='WhatsApp'?'Tap to join':'Visit Ferosa on '+name)+' ↗</small></span>';
 slide(step);
 schedule();
}
function slide(step){if(step&&!matchMedia('(prefers-reduced-motion: reduce)').matches)link.animate?.([{transform:'translateX('+(step*25)+'%)',opacity:0},{transform:'none',opacity:1}],{duration:300,easing:'ease-out'})}
/* Business Ads (Menu → Business Ads) take turns with the social pages in this box. The order system only sends the ones that are switched on and inside
   their dates. A view counts when the ad is really shown, once per visit; a click is counted by the Business Ads plugin (data-ad). */
const ads=()=>typeof Shell!=='undefined'&&Shell.on('business-ads')&&typeof ACCT!=='undefined'&&Array.isArray(ACCT.cfg?.ads)?ACCT.cfg.ads.filter(a=>a&&(a.title||a.business)):[];
function ad(a){
 const make=(t,s)=>Object.assign(document.createElement(t),{textContent:s||''}),text=make('span'),web=u=>/^https?:\/\//.test(u||'');
 link.className='fsAd';link.rel='noopener sponsored';link.dataset.ad=a.id;
 if(web(a.link))link.href=a.link;else link.removeAttribute('href');
 const none=()=>Object.assign(make('span','📣'),{className:'fsAdPic'});let pic=none();
 if(web(a.image)){pic=Object.assign(document.createElement('img'),{className:'fsAdPic',alt:'',referrerPolicy:'no-referrer',src:a.image});pic.onerror=()=>pic.replaceWith(none())}
 const line=make('small');line.append(make('em','Sponsored'),[' ',a.title&&a.business,a.text].filter(Boolean).join(' · ').replace(/^ {2}·/,' ·').replace(/^ $/,''));
 text.append(make('strong',a.title||a.business),line);link.title=[a.title,a.text,a.business].filter(Boolean).join(' · ');
 link.replaceChildren(pic,text);seen(a);
}
function seen(a){
 if(!visible||document.hidden||window.MODE!=='public'||document.getElementById('setOv'))return;
 try{const k='fad_'+a.id;if(sessionStorage.getItem(k))return;sessionStorage.setItem(k,'1');fetch('https://abacus.jasoncameron.dev/hit/ferosa-beads-lady/ad-'+encodeURIComponent(a.id)+'-v').catch(()=>{})}catch{}
}
// an ad that is switched on while the shop is open comes in by itself
let asked=Date.now();
async function newer(){
 if(document.hidden||document.getElementById('setOv')||Date.now()-asked<120000||typeof Backend==='undefined'||typeof ACCT==='undefined'||!ACCT.cfg)return;
 asked=Date.now();try{const j=await Backend.get({action:'public'});if(j?.ok&&j.config){ACCT.cfg.ads=j.config.ads||[];draw()}}catch{}
}
setInterval(newer,300000);document.addEventListener('visibilitychange',newer);
window.renderAds=()=>draw();
let listSeen,shipTimer,shipPos=0,shipPaused=matchMedia('(prefers-reduced-motion: reduce)').matches,shipVisible=true,advance;
function scheduleShip(){
 clearTimeout(shipTimer);
 if(advance&&shipVisible&&!shipPaused&&!document.hidden)shipTimer=setTimeout(()=>advance(1),15000);
}
if('IntersectionObserver'in window)new IntersectionObserver(([e])=>{shipVisible=e.isIntersecting;scheduleShip()}).observe(ship);
document.addEventListener('visibilitychange',scheduleShip);
function setupShip(){
 const list=ship.querySelector('.ss-list');
 if(list===listSeen)return;
 listSeen=list;advance=null;clearTimeout(shipTimer);
 if(!list)return;
 const slides=Array.from(list.querySelectorAll('.ss-item'));
 if(slides.length<2){shipPos=0;return}
 const controls=document.createElement('div');
 controls.className='fsShNav';
 controls.innerHTML='<button type="button" aria-label="Previous shipment">‹</button><span></span><button type="button" aria-label="Next shipment">›</button><button type="button"></button>';
 const [back,count,forward,play]=controls.children;
 list.after(controls);
 function label(){
  play.textContent=shipPaused?'▶':'Ⅱ';
  play.setAttribute('aria-label',shipPaused?'Play shipment slideshow':'Pause shipment slideshow');
 }
 advance=step=>{
  if(!list.isConnected)return;
  shipPos=(shipPos+step+slides.length)%slides.length;
  slides.forEach((el,i)=>el.hidden=i!==shipPos);
  count.textContent=(shipPos+1)+' / '+slides.length;
  if(step&&!matchMedia('(prefers-reduced-motion: reduce)').matches)slides[shipPos].animate?.([{transform:'translateX('+(step*18)+'%)',opacity:0},{transform:'translateX(0)',opacity:1}],{duration:300,easing:'ease-out'});
  scheduleShip();
 };
 back.onclick=()=>advance(-1);forward.onclick=()=>advance(1);
 play.onclick=()=>{shipPaused=!shipPaused;label();scheduleShip()};
 list.onfocusin=()=>clearTimeout(shipTimer);
 list.onfocusout=scheduleShip;
 label();advance(0);
}
new MutationObserver(setupShip).observe(ship,{childList:true});
setupShip();
const linkKey=name=>'__ferosa_social_v1_'+name;
function sharedLinks(){
 let map=typeof ACCT!=='undefined'&&ACCT?.cfg?.texts;
 if(!map)try{map=JSON.parse(localStorage.getItem('ferosa-public')||'null')?.texts}catch{}
 if(!map||!nets.some(([name])=>Object.prototype.hasOwnProperty.call(map,linkKey(name))))return null;
 return Object.fromEntries(nets.map(([name])=>[name,map[linkKey(name)]||'']));
}

function draw(){
 const local=typeof settings!=='undefined'&&settings?.socialLinks,live=sharedLinks();
 const published=window.CATALOG_DATA?.settings?.socialLinks;
 const data=(document.getElementById('setOv')?local||live:live||published||local)||{},L=ads(),stamp=JSON.stringify([data,L]);
 if(stamp===key&&(!entries.length||(card.isConnected&&row.contains(ship))))return;
 key=stamp;pos=0;
 entries=nets.flatMap(net=>{
 const href=urlFor(net,data[net[0]]);
 if(!href)return [];
 return [{net,href}];
 });
 L.forEach((a,i)=>entries.splice(Math.min(entries.length,i*2+1),0,{ad:a}));   // one social page, one ad, and so on
 if(!entries.length&&!late&&!document.getElementById('setOv')&&!(typeof ACCT!=='undefined'&&(ACCT.cfgFresh||ACCT.cfgSettled))){key='';return}   // the links are not known yet
 card.removeAttribute('aria-busy');
 if(!entries.length){clearTimeout(timer);if(row.isConnected)row.replaceWith(ship);return}
 if(!row.contains(ship)&&ship.isConnected){ship.before(row);row.append(ship)}
 if(!row.contains(card))row.append(card);
 for(const b of [prev,next,pause])b.hidden=entries.length<2;
 move(0);
}
function toggle(){pause.textContent=paused?'▶':'Ⅱ';pause.setAttribute('aria-label',paused?'Play slideshow':'Pause slideshow');schedule()}
prev.onclick=()=>move(-1);next.onclick=()=>move(1);pause.onclick=()=>{paused=!paused;toggle()};toggle();
document.addEventListener('visibilitychange',schedule);
if('IntersectionObserver'in window)new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible&&entries[pos]?.ad)seen(entries[pos].ad);schedule()}).observe(card);else visible=true;
document.addEventListener("visibilitychange",()=>{if(!document.hidden)draw()});
for(const event of ['load','pageshow','ferosa-config-ready','ferosa:config'])window.addEventListener(event,draw);
window.addEventListener('pageshow',draw);
new MutationObserver(draw).observe(ship,{childList:true,attributes:true,attributeFilter:['hidden']});
if(document.getElementById('setOv')){
 const ov=document.getElementById('setOv'),save=document.getElementById('setSave'),wa=document.getElementById('setWa');
 if(ov&&save&&wa){
 const box=document.createElement('div');
 box.innerHTML='<b>Social links</b><p class="hint">Leave blank to hide a page. Save publishes these links to all devices. Use Publish social links to update only this section.</p>';
 const fields=nets.map(net=>{
 const label=document.createElement('label'),input=document.createElement('input');
 label.className='f';label.textContent=net[0]==='WhatsApp'?'WhatsApp group invite':net[0];
 input.type='url';input.placeholder='https://'+net[1].split(' ')[0]+'/…';input.maxLength=1000;
 input.oninput=()=>input.setCustomValidity('');
 label.append(input);box.append(label);return input;
 });
 const publish=document.createElement('button'),status=document.createElement('small');
 publish.type='button';publish.className='btn primary';publish.textContent='Publish social links';
 status.setAttribute('role','status');box.append(publish,status);
 function showStatus(){
  const remote=sharedLinks()||window.CATALOG_DATA?.settings?.socialLinks||{};
  const count=nets.filter(net=>urlFor(net,remote[net[0]])).length;
  const different=fields.some((f,i)=>urlFor(nets[i],f.value)!==urlFor(nets[i],remote[nets[i][0]]));
  status.textContent=different?'Changes are local. Publish social links to show them on phones.':count?count+' published social link'+(count===1?'':'s')+'.':'No links published. The slider is hidden on customer devices.';
 }
 box.addEventListener('input',showStatus);
 new MutationObserver(()=>{if(ov.classList.contains('open'))queueMicrotask(showStatus)}).observe(ov,{attributes:true,attributeFilter:['class']});
 let edited=false;
 box.addEventListener('input',()=>{edited=true});
 publish.onclick=async(confirmed)=>{
  const data={},texts={};
  for(const [i,f] of fields.entries()){
   const net=nets[i],href=urlFor(net,f.value);
   if(!href&&f.value.trim()){f.setCustomValidity('Enter an HTTPS link from '+net[1].split(' ')[0]);f.reportValidity();return}
   if(href)data[net[0]]=href;
   texts[linkKey(net[0])]=href||'';
  }
  if(confirmed!==true&&!Object.keys(data).length&&!confirm('Hide all social links on the shop?'))return;
  publish.disabled=true;status.textContent='Publishing…';
  try{
   const answer=await inboxPost('admin.config',{texts});
   if(!answer?.ok||!answer.config?.texts||!Object.keys(texts).every(k=>(answer.config.texts[k]||'')===texts[k]))throw Error('sync');
   ACCT.cfg=answer.config;settings.socialLinks=data;
   try{localStorage.setItem('ferosa-public',JSON.stringify(answer.config))}catch{}
   draw();
   edited=false;indicate();status.textContent='Published. Refresh the shop on your phone.';
   if(typeof toast==='function')toast(status.textContent);
   try{await Store.setMeta('settings',settings)}catch{status.textContent='Published, but this browser could not save a local copy.'}
  }catch(err){status.textContent=err.message==='setup'?'Connect the order inbox first.':'Could not confirm publishing. Check the order inbox connection and try again.';if(typeof toast==='function')toast(status.textContent)}
  finally{publish.disabled=false}
 };
 box.id='ferosaSocialFields';
 box.style.cssText='display:grid;gap:10px;scroll-margin-top:12px';
 const section=ov.querySelector('.content')||wa.parentElement.parentElement;
 section.prepend(box);
 let focusGroup=false;
 function focusInvite(){
  requestAnimationFrame(()=>{
   if(!ov.classList.contains('open'))return;
   box.scrollIntoView({block:'start'});
   fields[0].focus({preventScroll:true});
  });
 }
 const tile=document.querySelector('#menuOv [data-go="settings"]');
 if(tile){
  const direct=document.createElement('button');
  direct.type='button';direct.className=tile.className;direct.dataset.go='settings';
  direct.id='ferosaSocialMenu';
  direct.innerHTML='<span class="mic" aria-hidden="true">🔗</span><b>Social links</b><small>WhatsApp group and social pages</small>';
  direct.addEventListener('click',()=>{focusGroup=true});
  tile.after(direct);
 }
 const shortcut=document.createElement('button');
 shortcut.type='button';shortcut.className='btn small';shortcut.textContent='Social links';
 shortcut.style.cssText='margin:0 0 10px;display:inline-flex;align-self:start';
 shortcut.onclick=()=>{
  focusGroup=true;
  if(tile)tile.click();
  else document.querySelector('#moreMenu [data-act="settings"]')?.click();
 };
 if(ship.isConnected)ship.before(shortcut);
 else document.getElementById('menuBtn')?.after(shortcut);
 function indicate(){
  const saved=settings?.socialLinks;
  shortcut.textContent=(!sharedLinks()&&saved&&nets.some(n=>urlFor(n,saved[n[0]])))?'Social links · Publish to phones':'Social links';
 }
 new MutationObserver(indicate).observe(ship,{childList:true});
 window.addEventListener('pageshow',indicate);
 publish.addEventListener('click',()=>setTimeout(indicate,0));
 new MutationObserver(()=>{
  if(ov.classList.contains('open')&&focusGroup){focusGroup=false;focusInvite()}
 }).observe(ov,{attributes:true,attributeFilter:['class']});
 new MutationObserver(()=>{if(ov.classList.contains('open')){edited=false;fields.forEach((f,i)=>{f.setCustomValidity('');f.value=(settings.socialLinks||sharedLinks())?.[nets[i][0]]||''})}}).observe(ov,{attributes:true,attributeFilter:['class']});
 save.addEventListener('click',e=>{
 const data={};
 for(const [i,f] of fields.entries()){
 if(!f.value.trim())continue;
 const net=nets[i],href=urlFor(net,f.value);
 if(!href){e.stopImmediatePropagation();e.preventDefault();f.setCustomValidity('Enter an HTTPS link from '+net[1].split(' ')[0]);f.reportValidity();return}
 data[net[0]]=href;
 }
 const original=save.onclick;
 if(!original)return;
 save.onclick=async function(event){
 save.onclick=original;
 const prior=settings.socialLinks;
 const remote=sharedLinks();
 const sync=edited||(!remote&&Object.keys(data).length>0);
 if(sync&&!Object.keys(data).length&&!confirm('Hide all social links on the shop?'))return;
 settings.socialLinks=data;
 try{
  const result=await original.call(this,event);
  if(sync&&!publish.disabled&&!ov.classList.contains('open'))await publish.onclick(true);
  return result;
 }
 finally{if(ov.classList.contains('open'))settings.socialLinks=prior;draw()}
 };
 },true);
 }
}
if(document.getElementById('setOv'))new MutationObserver(()=>{const p=document.querySelector('#adsBody>p.hint');if(p&&!p.dataset.now){p.dataset.now=1;p.textContent='Ads that are switched on take turns with your social pages in the Socials box on the shop. Arrange payment with the business yourself, then add their ad here. The private fields are never shown on the shop.'}}).observe(document.body,{childList:true,subtree:true});
draw();
})();
