;(()=>{
function installProfit(){
 const tile=document.querySelector('#menuOv [data-go="stats"]');
 if(!tile||document.getElementById('profitOpen'))return;
 const button=document.createElement('button');
 button.type='button';button.className='card mtile';button.id='profitOpen';
 button.innerHTML='<span class="mic">📈</span><b>Profit report</b><small>Collected sales, costs and margins</small>';
 tile.after(button);
 const box=document.createElement('dialog');box.id='ferProfit';
 box.innerHTML=`<style>
 #ferProfit{color:var(--ink);background:var(--panel);border:1px solid var(--line);border-radius:var(--radius,16px);padding:0;width:min(950px,95vw);max-width:95vw;max-height:90dvh;box-shadow:var(--shadow);font:inherit}
 #ferProfit::backdrop{background:#22112277}
 #ferProfit .prhead,#ferProfit .prtools{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:14px 18px;border-bottom:1px solid var(--line)}
 #ferProfit h2{margin:0 auto 0 0;font-size:19px}
 #ferProfit input,#ferProfit select{color:inherit;background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:7px;font:inherit;max-width:100%}
 #ferProfit .prbody{padding:16px}#ferProfit .prmetrics{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(145px,1fr))}
 #ferProfit .prmetrics div{background:var(--accent-soft);border-radius:12px;padding:12px;overflow-wrap:anywhere}
 #ferProfit .prmetrics strong{display:block;font-size:18px;margin-top:5px}
 #ferProfit p{font-size:13px;line-height:1.5;color:var(--muted)}
 #ferProfit .prtable{overflow:auto;max-height:42vh}#ferProfit table{width:100%;border-collapse:collapse;font-size:13px}
 #ferProfit th,#ferProfit td{padding:9px;text-align:right;white-space:nowrap;border-bottom:1px solid var(--line)}
 #ferProfit th{position:sticky;top:0;background:var(--panel)}
 #ferProfit tr>:first-child{text-align:left;white-space:normal;min-width:165px}
 #ferProfit .loss{color:var(--bad,#ad3030)}#ferProfit .prtools label{font-size:13px}
 </style>
 <div class="prhead"><h2>Profit report</h2><button class="btn" data-export>Export CSV</button><button class="x" aria-label="Close report" data-exit>×</button></div>
 <div class="prtools"><select aria-label="Period" data-period><option value="all">All time</option><option value="today">Today</option><option value="month">This month</option><option value="last">Last month</option><option value="year">This year</option><option value="custom">Custom dates</option></select>
 <label>From <input type="date" data-from></label><label>To <input type="date" data-to></label><button class="btn" data-refresh>Refresh</button></div>
 <div class="prbody"><div class="prmetrics"></div><p data-info></p><select aria-label="Group by" data-group><option value="product">Products by profit</option><option value="month">Monthly breakdown</option><option value="order">Orders</option><option value="missing">Missing costs</option></select>
 <div class="prtable"><table><thead></thead><tbody></tbody></table></div><p data-note></p></div>`;
 document.body.append(box);
 const q=s=>box.querySelector(s),from=q('[data-from]'),to=q('[data-to]'),period=q('[data-period]'),group=q('[data-group]'),download=q('[data-export]');
 const fmt=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Port_of_Spain',year:'numeric',month:'2-digit',day:'2-digit'});
 function day(v){
  if(!v)return '';
  const d=new Date(v);if(!Number.isFinite(+d))return '';
  const f=Object.fromEntries(fmt.formatToParts(d).map(x=>[x.type,x.value]));
  return f.year+'-'+f.month+'-'+f.day;
 }
 const cents=v=>v!=null&&String(v).trim()!==''&&Number.isFinite(+v)&&+v>=0?Math.round(+v*100):null;
 const key=v=>String(v??'').trim().toLowerCase();
 const blank=()=>({sales:0,covered:0,cost:0,units:0,missing:0});
 const margin=r=>r.covered?((r.covered-r.cost)*100/r.covered).toFixed(1)+'%':'—';
 let csv=[];
 let cashRows=[],cashByNo=new Map(),notice='',loading=false;
 async function refreshCash(){
  if(loading)return;
  loading=true;notice='Loading approved cash… ';draw();
  try{
   const result=await inboxPost('admin.profitCash',{});
   if(!result?.ok||!Array.isArray(result.rows))throw Error();
   cashRows=result.rows;
   cashByNo=new Map(cashRows.map(o=>[o.no,o.payments]));
   notice='';
  }catch{notice='Cash sync failed. Figures may be incomplete. '}
  finally{loading=false;draw()}
 }
 function draw(){
  const cash=n=>(settings.currency||'TT$')+(n/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
  const totals=blank(),groups=new Map(),pids=new Map(),skus=new Map(),seen=new Set();
  let skipped=0,count=0,fallback=0,invalid=0;
  const invalidRange=from.value&&to.value&&from.value>to.value;
  function index(map,k,it){if(k)map.set(k,map.has(k)?null:it)}
  for(const it of items){index(pids,key(it.pid),it);index(skus,key(it.sku),it)}
  let cashTotal=0;
  const all=new Map(orders.map(o=>[o.no,o]));
  for(const remote of cashRows){
   const local=all.get(remote.no);
   all.set(remote.no,{...local,...remote,items:remote.items?.length?remote.items:local?.items,refunded:remote.refunded||local?.refunded,paymentStatus:remote.paymentStatus||local?.paymentStatus});
  }
  for(const o of all.values()){
   if(['cancelled','canceled','refunded'].includes(o.status)||o.refunded===true||o.paymentStatus==='refunded')continue;
   const payments=(cashByNo.get(o.no)||[]).slice().sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));
   if(o.status!=='collected'&&!payments.length)continue;
   if(!o.no||!Array.isArray(o.items)||!o.items.length||(o.currency&&settings.currency&&o.currency!==settings.currency)){skipped++;continue}
   const total=cents(o.total)||o.items.reduce((n,l)=>n+cents(l.price)*Number(l.qty),0)||1;
   let paid=0,refunds=0;
   const events=[];
   for(const payment of payments){
    if(payment.cents<0)refunds-=payment.cents;
    const next=Math.min(total,Math.max(0,paid+payment.cents));
    if(next!==paid)events.push({actual:day(payment.date),start:paid,end:next,cash:next-paid});
    paid=next;
   }
   const final=Math.max(0,total-refunds);
   if(o.status==='collected'&&final>paid)events.push({actual:day(o.collectedAt)||day(o.statusDate),start:paid,end:final,cash:0});
   for(const event of events){
    const date=event.actual||day(o.created);
    if(!date){skipped++;continue}
    if(invalidRange||from.value&&date<from.value||to.value&&date>to.value)continue;
    if(!seen.has(o.no)){seen.add(o.no);count++}
    if(!event.actual)fallback++;
    cashTotal+=event.cash;
    const share=n=>Math.round(n*event.end/total)-Math.round(n*event.start/total);
   for(const line of o.items){
    const qty=Number(line.qty),price=cents(line.price);
    if(!Number.isSafeInteger(qty)||qty<1||price===null){invalid++;continue}
    const pid=key(line.pid),sku=key(line.sku);
    const it=pids.has(pid)?pids.get(pid):skus.get(sku);
    const cost=cents(it?.cost),known=cost!==null&&cost>0;
    const name=[line.pid||line.sku,line.name||it?.name].filter(Boolean).join(' · ')||'Unidentified product';
    const mode=group.value,summary=mode==='month'?date.slice(0,7):mode==='order'?date+' · '+o.no:name;
    const id=mode==='month'||mode==='order'?summary:it?.id||JSON.stringify([pid,sku,name]);
    const targets=[totals];
    if(mode!=='missing'||!known){
     if(!groups.has(id))groups.set(id,{...blank(),name:summary});
     targets.push(groups.get(id));
    }
    for(const r of targets){
     const units=share(qty*10000)/10000;
     r.units+=units;r.sales+=share(price*qty);
     if(known){r.covered+=share(price*qty);r.cost+=share(cost*qty)}else r.missing+=units;
    }
   }
  }
  }
  for(const r of [totals,...groups.values()]){
   r.units=+r.units.toFixed(4);r.missing=+r.missing.toFixed(4);
  }
  const metrics=q('.prmetrics');metrics.replaceChildren();
  const profit=r=>r.missing===r.units?null:r.covered-r.cost;
  for(const [title,value] of [['Approved cash',cash(cashTotal)],['Merchandise sales',cash(totals.sales)],['Known costs',cash(totals.cost)],['Est. gross profit',profit(totals)==null?'—':cash(profit(totals))],['Margin on costed sales',margin(totals)],['Sales missing costs',cash(totals.sales-totals.covered)]]){
   const card=document.createElement('div'),b=document.createElement('strong');b.textContent=value;card.append(title,b);metrics.append(card)
  }
  q('[data-info]').textContent=invalidRange?'Choose an end date on or after the start date.':notice+count+' orders · '+totals.units+' units · '+totals.missing+' units without cost. '+fallback+' orders used the creation date. '+skipped+' orders excluded for missing dates, duplicate or incomplete records or other currencies. '+invalid+' invalid lines skipped.';
  const head=['Group','Units','Sales','Costed sales','Known cost','Est. profit','Margin','Units without cost'];
  const rows=[...groups.values()].sort((a,b)=>['month','order'].includes(group.value)?b.name.localeCompare(a.name):(profit(b)??-Infinity)-(profit(a)??-Infinity)||b.sales-a.sales);
  csv=[head];download.disabled=loading||!rows.length;
  function row(vals,tag){
   const tr=document.createElement('tr');
   for(const val of vals){const cell=document.createElement(tag);cell.textContent=val;tr.append(cell)}
   return tr;
  }
  q('thead').replaceChildren(row(head,'th'));const body=q('tbody');body.replaceChildren();
  for(const r of rows){
   const pr=profit(r),tr=row([r.name,r.units,cash(r.sales),cash(r.covered),pr===null?'—':cash(r.cost),pr===null?'—':cash(pr),margin(r),r.missing],'td');
   if(pr<0)tr.cells[5].className='loss';
   body.append(tr);
   csv.push([/^[\s]*[=+@-]/.test(r.name)?"'"+r.name:r.name,r.units,r.sales/100,r.covered/100,pr===null?'':r.cost/100,pr===null?'':pr/100,margin(r),r.missing])
  }
  if(!rows.length)body.append(row([group.value==='missing'?'No missing costs in this period.':'No matching sales.'],'td'));
  q('[data-note]').textContent='Approved cash counts on confirmation. Partial payments allocate sales, units and costs proportionally. Collection counts only the remaining balance. Dates use Trinidad time. Sales use recorded item prices. Estimates use current catalogue costs. Zero, missing and ambiguous costs are excluded from profit and margin. Shipping, fees, overhead, unlinked refunds and order-level adjustments are outside this report. Refresh after syncing orders.';
 }
 period.onchange=()=>{
  const d=day(Date.now()),m=d.slice(0,7),y=d.slice(0,4);
  if(period.value==='custom')return;
  from.value=to.value='';
  if(period.value==='today')from.value=to.value=d;
  if(period.value==='year')from.value=y+'-01-01';
  if(period.value==='month')from.value=m+'-01';
  if(period.value==='last'){to.value=day(Date.parse(m+'-01T12:00:00Z')-86400000);from.value=to.value.slice(0,7)+'-01'}
  draw();
 };
 from.onchange=to.onchange=()=>{period.value='custom';draw()};
 group.onchange=draw;q('[data-refresh]').onclick=refreshCash;
 q('[data-exit]').onclick=()=>box.close();
 download.onclick=()=>{
  const text=csv.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff',text],{type:'text/csv;charset=utf-8'}));a.download='Ferosa-profit-'+group.value+'-'+(from.value||'start')+'-'+(to.value||'latest')+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
 };
 button.onclick=()=>{refreshCash();box.showModal()};
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',installProfit,{once:true});else installProfit();
})();
