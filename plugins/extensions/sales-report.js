/* Sales Report (Menu): approved cash, and the orders behind it with the items inside each one. Costs, profit and margins are not shown anywhere. */
;(()=>{
 const TZ=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Port_of_Spain',year:'numeric',month:'2-digit',day:'2-digit'});
 const day=v=>{const d=new Date(v||NaN);if(!Number.isFinite(+d))return '';const f=Object.fromEntries(TZ.formatToParts(d).map(x=>[x.type,x.value]));return f.year+'-'+f.month+'-'+f.day};
 const cents=v=>v!=null&&String(v).trim()!==''&&Number.isFinite(+v)&&+v>=0?Math.round(+v*100):0;
 const nice=d=>new Date(d+'T12:00:00Z').toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
 let paid=[],note='',busy=false,tab='orders',csv=[],ov;
 // what an order brought in and when, in cents: never more than its total, with refunds taken off. "part" is how much of the order that was
 function moves(o,payments){
  const total=cents(o.total)||o.items.reduce((n,l)=>n+cents(l.price)*(+l.qty||0),0)||1,out=[];let have=0,back=0;
  for(const p of payments.slice().sort((a,b)=>Date.parse(a.date)-Date.parse(b.date))){
   if(p.cents<0)back-=p.cents;
   const next=Math.min(total,Math.max(0,have+p.cents));if(next!==have)out.push({date:day(p.date)||day(o.created),cash:next-have,part:(next-have)/total});have=next;
  }
  const rest=Math.max(0,total-back)-have;
  if(o.status==='collected'&&rest>0)out.push({date:day(o.collectedAt)||day(o.statusDate)||day(o.created),cash:0,part:rest/total});   // collected without an approved cash payment
  return out;
 }
 function work(from,to){
  const all=new Map(orders.map(o=>[o.no,o])),rows=[],products=new Map(),months=new Map();let cash=0,left=0;
  for(const p of paid){const own=all.get(p.no);all.set(p.no,{...own,...p,cashIn:p.payments,items:p.items?.length?p.items:own?.items,refunded:p.refunded||own?.refunded,paymentStatus:p.paymentStatus||own?.paymentStatus})}
  for(const o of all.values()){
   if(['cancelled','canceled','refunded'].includes(o.status)||o.refunded===true||o.paymentStatus==='refunded'||(o.status!=='collected'&&!o.cashIn?.length))continue;
   if(!o.no||!o.items?.length||(o.currency&&settings.currency&&o.currency!==settings.currency)){left++;continue}
   const ms=moves(o,o.cashIn||[]).filter(m=>m.date&&(!from||m.date>=from)&&(!to||m.date<=to));if(!ms.length)continue;
   const got=ms.reduce((n,m)=>n+m.cash,0),part=ms.reduce((n,m)=>n+m.part,0),value=o.items.reduce((n,l)=>n+cents(l.price)*(+l.qty||0),0)||1;
   cash+=got;rows.push({o,cash:got,date:ms[ms.length-1].date});
   for(const m of ms){const k=m.date.slice(0,7),r=months.get(k)||{name:new Date(k+'-15T12:00:00Z').toLocaleDateString(undefined,{month:'long',year:'numeric',timeZone:'UTC'}),sort:k,units:0,cash:0};r.units+=ferosaItemCount(o)*m.part;r.cash+=m.cash;months.set(k,r)}
   for(const l of o.items){const k=l.pid||l.sku||l.name,r=products.get(k)||{name:[l.pid||l.sku,l.name].filter(Boolean).join(' · ')||'Item',units:0,cash:0};r.units+=(+l.qty||0)*part;r.cash+=got*cents(l.price)*(+l.qty||0)/value;products.set(k,r)}
  }
  rows.sort((a,b)=>b.date.localeCompare(a.date)||String(b.o.no).localeCompare(String(a.o.no)));
  return {cash,left,rows,products:[...products.values()].sort((a,b)=>b.cash-a.cash||b.units-a.units),months:[...months.values()].sort((a,b)=>b.sort.localeCompare(a.sort))};
 }
 const cashOf=c=>money(c/100),units=n=>(+n.toFixed(2)).toLocaleString();
 function draw(){
  const q=s=>ov.querySelector(s),from=q('[data-from]').value,to=q('[data-to]').value,wrong=from&&to&&from>to,r=wrong?{cash:0,left:0,rows:[],products:[],months:[]}:work(from,to);
  q('[data-cash]').textContent=cashOf(r.cash);
  q('[data-info]').textContent=wrong?'Choose an end date on or after the start date.':[note,r.rows.length+' order'+(r.rows.length===1?'':'s'),r.left&&r.left+' left out: no items, or another currency'].filter(Boolean).join(' · ');
  ov.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('on',b.dataset.tab===tab));q('[data-all]').hidden=tab!=='orders'||!r.rows.length;q('[data-all]').textContent='Open All Orders';
  const list=q('[data-list]'),none='<div class="acct-empty">'+(busy?'Loading approved cash…':'Nothing in this period.')+'</div>';
  if(tab==='orders'){
   list.innerHTML=r.rows.map(({o,cash,date})=>`<details class="srOrder"><summary><span class="srWho"><b>${esc(o.no)}</b><small>${esc([nice(date),o.customer?.name].filter(Boolean).join(' · '))}</small></span><span class="srWhat">${esc(ferosaItemNames(o))}</span><b class="srCash">${cash?cashOf(cash):'—'}</b></summary>${ferosaItems(o)}</details>`).join('')||none;
   csv=[['Order','Date','Customer','Item No.','Item','Qty','Price','Approved Cash']];
   for(const {o,cash,date} of r.rows)o.items.forEach((l,k)=>csv.push([o.no,date,o.customer?.name||'',l.pid||l.sku||'',l.name||'',+l.qty||0,(cents(l.price)/100).toFixed(2),k?'':(cash/100).toFixed(2)]));
  }else{
   const rows=r[tab];list.innerHTML=rows.length?`<table class="srTable"><thead><tr><th>${tab==='products'?'Product':'Month'}</th><th>Units</th><th>Approved Cash</th></tr></thead><tbody>${rows.map(x=>`<tr><td>${esc(x.name)}</td><td>${units(x.units)}</td><td>${x.cash?cashOf(x.cash):'—'}</td></tr>`).join('')}</tbody></table>`:none;
   csv=[[tab==='products'?'Product':'Month','Units','Approved Cash'],...rows.map(x=>[x.name,+x.units.toFixed(2),(x.cash/100).toFixed(2)])];
  }
  q('[data-export]').disabled=busy||csv.length<2;
 }
 async function load(){
  if(busy)return;busy=true;note='';draw();
  try{const r=await inboxPost('admin.profitCash',{});if(!r?.ok||!Array.isArray(r.rows))throw Error();paid=r.rows}
  catch{note='⚠️ Approved cash could not be loaded. Press Refresh to try again'}
  busy=false;draw();
 }
 function period(v){
  const q=s=>ov.querySelector(s),d=day(Date.now()),m=d.slice(0,7),last=day(Date.parse(m+'-01T12:00:00Z')-864e5);if(v==='custom')return;
  [q('[data-from]').value,q('[data-to]').value]={all:['',''],today:[d,d],month:[m+'-01',''],last:[last.slice(0,7)+'-01',last],year:[d.slice(0,4)+'-01-01','']}[v];draw();
 }
 function save(){
  const safe=v=>{v=String(v);return '"'+(/^\s*[=+@-]/.test(v)?"'":'')+v.replaceAll('"','""')+'"'},a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['\ufeff',csv.map(r=>r.map(safe).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));a.download='Ferosa-sales-'+tab+'-'+day(Date.now())+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
 }
 function show(){
  if(!ov){
   ov=document.createElement('div');ov.className='overlay';ov.id='salesOv';
   ov.innerHTML=`<style>#salesOv .modal{--modal-w:860px}#salesOv .srTools{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:14px}#salesOv .srTools :is(select,input){padding:7px 9px;border:1px solid var(--line);border-radius:8px;background:var(--panel);color:inherit;font:inherit}
 #salesOv .srTools label{display:flex;align-items:center;gap:6px;font-size:13px}#salesOv .srTotal{display:flex;align-items:center;gap:12px;border:1px solid var(--line);border-radius:14px;padding:12px 16px;margin-bottom:14px;background:var(--accent-soft)}
 #salesOv .srTotal small{display:block;color:var(--muted);font-size:12.5px}#salesOv .srTotal b{font-size:24px;line-height:1.2}#salesOv .srTotal .secIc{font-size:26px;margin:0}
 html body #salesOv .modal .content .srOrder:not(#x){border:1px solid var(--line);border-radius:12px;background:var(--panel);margin:0 0 8px;padding:0 12px}
 #salesOv .srOrder summary{display:grid;grid-template-columns:14px minmax(120px,190px) minmax(0,1fr) auto;gap:12px;align-items:center;padding:11px 0;cursor:pointer;list-style:none}#salesOv .srOrder summary::-webkit-details-marker{display:none}
 #salesOv .srOrder summary::before{content:"";width:7px;height:7px;border:solid var(--accent);border-width:0 2px 2px 0;transform:rotate(-45deg);transition:transform .18s}#salesOv .srOrder[open] summary::before{transform:rotate(45deg)}
 #salesOv .srWho small{display:block;color:var(--muted);font-size:12px}#salesOv .srWhat{color:var(--muted);font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#salesOv .srOrder[open] .srWhat{visibility:hidden}#salesOv .srCash{white-space:nowrap}
 #salesOv .srTable{width:100%;border-collapse:collapse;font-size:14px}#salesOv .srTable :is(th,td){padding:9px 8px;border-bottom:1px solid var(--line);text-align:right;white-space:nowrap}#salesOv .srTable :is(th,td):first-child{text-align:left;white-space:normal}
 @media(max-width:600px){#salesOv .srOrder summary{grid-template-columns:14px minmax(0,1fr) auto}#salesOv .srWhat{grid-column:2/4;grid-row:2}#salesOv .srOrder[open] .srWhat{display:none}}</style>
 <div class="modal"><header><h2>💵 Sales Report</h2><button class="x" type="button" data-close aria-label="Close">×</button></header><div class="content">
 <div class="srTools"><select aria-label="Period" data-period><option value="all">All Time</option><option value="today">Today</option><option value="month">This Month</option><option value="last">Last Month</option><option value="year">This Year</option><option value="custom">Custom Dates</option></select><label>From <input type="date" data-from></label><label>To <input type="date" data-to></label><button class="btn small" type="button" data-refresh>↻ Refresh</button><button class="btn small" type="button" data-export>⬇ Export CSV</button></div>
 <div class="srTotal"><span class="secIc" aria-hidden="true">💵</span><div><small>Approved Cash</small><b data-cash></b></div></div>
 <div class="ortabs"><button type="button" data-tab="orders">🧾 Orders</button><button type="button" data-tab="products">💎 Products</button><button type="button" data-tab="months">📅 Months</button></div>
 <p class="srTools" style="margin:12px 0"><span class="hint" data-info></span><button class="btn small" type="button" data-all style="margin-left:auto"></button></p><div data-list></div></div></div>`;
   document.body.append(ov);const q=s=>ov.querySelector(s),shut=()=>closeOv('#salesOv');
   ov.addEventListener('mousedown',e=>{if(e.target===ov)shut()});q('[data-close]').onclick=shut;q('[data-refresh]').onclick=load;q('[data-export]').onclick=save;
   q('[data-period]').onchange=e=>period(e.target.value);q('[data-from]').onchange=q('[data-to]').onchange=()=>{q('[data-period]').value='custom';draw()};
   ov.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;draw()});
   q('[data-all]').onclick=e=>{const l=[...ov.querySelectorAll('.srOrder')],on=l.some(d=>!d.open);l.forEach(d=>d.open=on);e.target.textContent=on?'Close All Orders':'Open All Orders'};
  }
  load();requestAnimationFrame(()=>openOv('#salesOv'));   // a frame later, so it fades in like the others
 }
 function install(){
  const next=document.querySelector('#menuOv [data-go="stats"]');if(!next||document.getElementById('salesOpen'))return;
  const b=document.createElement('button');b.type='button';b.className='card mtile';b.id='salesOpen';b.innerHTML='<span class="mic">💵</span><b>Sales Report</b><small>Approved cash, and the orders with their items</small>';
  b.onclick=()=>{closeOv('#menuOv');show()};next.after(b);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
})();
