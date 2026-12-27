/* Statistics: Sales & Activity, Customers, Catalogue and Stock & Requests fold like the sections of the Admin Menu, and every chart has an
   icon. The old background job that asked every product's view counter one by one is gone; the total now comes in one answer from the counters.
   admin.html#statistics opens this window by itself once you are signed in. */
(()=>{
 for(const f of ['pvAllTotal','pvAllBase','pvAllFill'])if(typeof window[f]==='function')window[f]=async()=>null;
 const SECTIONS={'sales & activity':['📈','Sales & Activity'],'customers':['👥','Customers'],'catalogue':['💎','Catalogue'],'stock & requests':['📦','Stock & Requests']};
 const CHARTS=[[/^pre-orders per month/,'📅'],[/^pre-order value/,'💵'],[/^pre-orders collected/,'✅'],[/^daily activity/,'🗓️'],[/^when customers order/,'🕒'],[/^growth/,'🌱'],[/^pre-order sizes/,'📏'],[/^how pre-orders/,'🤝'],
  [/^customer journey/,'🧭'],[/^customers: orders/,'🛍️'],[/^top customers/,'🏆'],[/^new customers/,'👋'],[/^best-selling/,'🔥'],
  [/^catalogue map/,'🗺️'],[/^departments by/,'🏭'],[/^prices by/,'💲'],[/^closeouts/,'✨'],[/^price ranges/,'🏷️'],[/^colours/,'🎨'],[/^products by/,'🔷'],
  [/^in-store stock/,'🏬'],[/^stock health/,'🩺'],[/^running low/,'⚠️'],[/^requests/,'📝'],[/^most requested/,'💬']];
 const GONE=/^(total product views|cost vs price)/;   // views, and the one chart about costs and margins
 const ARROW='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6"/></svg>';
 const key=e=>(e?.textContent||'').replace(/\s+/g,' ').trim().toLowerCase();
 const open=new Set();   // the sections you opened stay open while the window redraws itself
 function tidy(body){
  body.querySelector('.vz-pvtop')?.remove();
  for(const c of body.querySelectorAll('.vz-kpi,.vz-card'))if(GONE.test(key(c.querySelector('small,h4'))))c.remove();
  const visits=body.querySelector('.vz-visits'),numbers=visits?.nextElementSibling;   // the visits card joins the other numbers
  if(numbers?.matches('.vz-kpis')){numbers.prepend(...visits.children);visits.remove();
   const u=window.ferosaStudioUse;if(u&&typeof kpi2==='function'){const last=[...Array(30)].map((_,k)=>{const d=new Date(Date.now()-(29-k)*864e5).toLocaleDateString('en-CA',{timeZone:'America/Port_of_Spain'});return (+(u.days||{})[d]||0)+(+(u.ownDays||{})[d]||0)}),t=document.createElement('template'),own=+u.own||0,since=[...Object.keys(u.days||{}),...Object.keys(u.ownDays||{})].sort()[0];   // the Bead Studio: how often it was opened, and who is in it now
    t.innerHTML=kpi2('Times the Bead Studio was used',fmtN((+u.total||0)+own),`${fmtN(last[29])} today · ${fmtN(last.reduce((a,b)=>a+b,0))} in the last 30 days · ${fmtN(u.live)} in it now${own?` · ${fmtN(own)} on your own devices`:''}${since?` · since ${new Date(since+'T12:00').toLocaleDateString()}`:''}`,'📿',sparkline(last,'var(--series-2)'));numbers.firstElementChild.after(...t.content.childNodes)}}
  views(body.querySelector('.vz-kpis'));
  for(const h of body.querySelectorAll('.vz-card h4')){const t=key(h),ic=CHARTS.find(([re])=>re.test(t));if(ic)h.insertAdjacentHTML('afterbegin','<span class="secIc" aria-hidden="true">'+ic[1]+'</span>')}
  body.querySelectorAll('h3.vz-sec').forEach((h,n)=>{
   const grid=h.nextElementSibling,id=key(h),[ic,name]=SECTIONS[id]||['📁',h.textContent];
   if(!grid?.matches('.vz-grid'))return;
   if(!grid.children.length){h.remove();grid.remove();return}
   grid.id='statFold'+n;h.classList.add('msec');
   h.innerHTML='<button type="button" class="sectionToggle" aria-controls="'+grid.id+'"><span><span class="secIc" aria-hidden="true">'+ic+'</span></span>'+ARROW+'</button>';
   const b=h.firstElementChild;b.firstElementChild.append(name);
   const fold=closed=>{h.classList.toggle('folded',closed);grid.classList.toggle('menuFolded',closed);b.setAttribute('aria-expanded',String(!closed));closed?open.delete(id):open.add(id)};
   b.onclick=()=>fold(b.getAttribute('aria-expanded')==='true');fold(!open.has(id));
  });
 }
 // Total Product Views: first with dots, then with the number. A press opens the list of the most viewed products
 function views(numbers){
  if(!numbers||typeof kpi2!=='function'||typeof ferosaViewTotal!=='function')return;let now=[];
  const put=(n,text)=>{const D=window.ferosaViewDays||{},last=[...Array(30)].map((_,k)=>+D[new Date(Date.now()-(29-k)*864e5).toLocaleDateString('en-CA',{timeZone:'America/Port_of_Spain'})]||0),t=document.createElement('template');
   t.innerHTML=kpi2('Total Product Views',n,text(last),'👁️',sparkline(last,'var(--series-1)'));const fresh=[...t.content.children];if(now.length)now[0].before(...fresh);else numbers.prepend(...fresh);now.forEach(e=>e.remove());now=fresh;
   if(typeof pvwOpen==='function'&&fresh[0]){const c=fresh[0];c.style.cursor='pointer';c.tabIndex=0;c.setAttribute('role','button');c.title='Open Product Views';c.onclick=()=>pvwOpen();c.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pvwOpen()}}}};
  put('…',()=>'Counting…');ferosaViewTotal().then(v=>put(fmtN(v.total),l=>`${fmtN(l[29])} today · ${fmtN(l.reduce((a,b)=>a+b,0))} in the last 30 days · ${fmtN(v.products)} products viewed`)).catch(()=>put('–',()=>'The counters did not answer. Open Statistics again to retry.'));
 }
 function link(){if(location.hash!=='#statistics')return;let tries=0;const t=setInterval(()=>{const tile=document.querySelector('#menuOv .mtile[data-go="stats"]');if(++tries>600||location.hash!=='#statistics')return clearInterval(t);if(!tile||typeof settings==='undefined'||!settings.adminKey||typeof items==='undefined'||!items.length||document.getElementById('ferosaReauth'))return;clearInterval(t);tile.click()},500)}
 addEventListener('hashchange',link);
 function start(){link();
  const body=document.getElementById('statsBody'),win=document.getElementById('statsOv');if(!body||!win)return;
  new MutationObserver(l=>{if(l.some(m=>m.addedNodes.length)&&body.querySelector('h3.vz-sec:not(.msec),.vz-visits'))tidy(body)}).observe(body,{childList:true});
  let was=false;   // like the Admin Menu: everything folded each time the window opens
  new MutationObserver(()=>{const now=win.classList.contains('open');if(now&&!was)body.querySelectorAll('.sectionToggle[aria-expanded=true]').forEach(b=>b.click());was=now}).observe(win,{attributes:true,attributeFilter:['class']});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
