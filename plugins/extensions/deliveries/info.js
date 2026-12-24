/* Deliveries: what is known about each stop, and what is still missing.
   Kept on this device (IndexedDB "ferosa-deliveries"). When the order system knows the field "info", it is kept there too, so the phone and the PC show the same. */
(()=>{
 const P=Dx.place;let db=null;
 const open=()=>db||(db=new Promise((ok,no)=>{const r=indexedDB.open('ferosa-deliveries',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>{db=null;no(r.error)}})),tx=async(mode,f)=>{const d=await open();return new Promise((ok,no)=>{const t=d.transaction('kv',mode),q=f(t.objectStore('kv'));t.oncomplete=()=>ok(q&&q.result);t.onerror=()=>no(t.error)})};
 Dx.get=k=>tx('readonly',s=>s.get(k)).catch(()=>undefined);Dx.set=(k,v)=>tx('readwrite',s=>s.put(v,k)).catch(()=>{});
 Dx.all={};Dx.TIMES={'':'Any time',morning:'Morning (8 am to 12)',afternoon:'Afternoon (12 to 4 pm)',evening:'Evening (4 to 7 pm)'};Dx.HOURS={morning:[8,12],afternoon:[12,16],evening:[16,19]};
 const time=t=>/morning/i.test(t)?'morning':/afternoon/i.test(t)?'afternoon':/evening/i.test(t)?'evening':'';
 // "street, landmark, town, region — PIN 10.6,-61.3 | Near: … | Also call: … | Time: … | notes" (written by the checkout) → its pieces
 Dx.split=r=>{if(r.dx&&r.dx.from===r.address)return r.dx;const i=r.address.indexOf(' — '),street=(i<0?r.address:r.address.slice(0,i)).split(', ').filter((x,k,a)=>x!==a[k-1]).join(', '),o={from:r.address,street,near:'',phone2:'',time:'',notes:'',pin:null},rest=[];
  for(const s of (i<0?'':r.address.slice(i+3)).split(' | ')){const m=/^(PIN|Near|Also call|Time):?\s+(.*)$/.exec(s.trim());if(!m)s.trim()&&rest.push(s.trim());else if(m[1]==='PIN')o.pin=P.read(m[2]);else if(m[1]==='Near')o.near=m[2];else if(m[1]==='Time')o.time=time(m[2]);else o.phone2=m[2]}o.notes=rest.join(' | ');return r.dx=o};
 Dx.info=r=>Dx.all[r.no]||(Dx.all[r.no]={});
 // typed by the shop first, else what the customer wrote
 Dx.of=r=>{const i=Dx.info(r),c=Dx.split(r);return {street:c.street,near:i.near||c.near,house:i.house||'',who:i.who||'',phone2:i.phone2||c.phone2,time:i.time!=null?i.time:c.time,gate:i.gate||'',parcels:+i.parcels||0,change:i.change||'',driver:i.driver||'',notes:c.notes,pin:!r.lat?'none':i.pin||'found',area:!!i.area}};
 let timer={};Dx.save=(r,o)=>{Object.assign(Dx.info(r),o,{at:Date.now()});Dx.set('info',Dx.all);if('info'in r){clearTimeout(timer[r.no]);timer[r.no]=setTimeout(()=>inboxPost('admin.deliveryInfo',{no:r.no,info:Dx.all[r.no]}).catch(()=>{}),900)}};
 Dx.move=async(r,lat,lng,pin)=>{if(!P.inside(lat,lng)){toast('⚠️ That spot is outside Trinidad & Tobago');return false}const j=await inboxPost('admin.deliveryPin',{no:r.no,lat,lng});if(!j||!j.ok){toast('⚠️ The pin was not saved');return false}r.lat=lat;r.lng=lng;Dx.save(r,{pin,area:false,close:null});DLA.route=null;return true};
 // money: what the driver has to bring back
 Dx.due=r=>{const p=r.pay;if(!r.total&&!p)return null;const n=p&&p.balance!=null?+p.balance:+r.total||0;return Math.round(n*100)/100};
 Dx.money=n=>(settings.currency||'TT$')+(+n||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
 Dx.collect=r=>{const n=Dx.due(r);return n==null?'Ask the shop':n>0?'Collect '+Dx.money(n):'Paid: collect nothing'};
 Dx.items=r=>{const o=typeof orders!=='undefined'&&orders.find(x=>x.no===r.no);return o&&o.items?o.items.map(l=>({n:l.name||l.pid||'Item',no:l.pid||l.sku||'',q:+l.qty||1,opt:l.opt||''})):[]};
 // what a driver would have to ask about
 Dx.missing=r=>{const o=Dx.of(r),L=[];if(o.pin==='none')L.push(['pin','No pin on the map']);else if(o.pin==='found')L.push(['pin',o.area?'The pin only shows the area':'The pin is a guess: check it']);if(!P.phone(r.phone))L.push(['phone','No phone number']);if(!o.near&&!o.house)L.push(['near','No landmark or description of the house']);if(!/\d/.test(o.street.split(',')[0]))L.push(['street','No house or light pole number']);if(Dx.due(r)==null)L.push(['money','Amount to collect is not known']);return L};
 Dx.ask=r=>{const M=Dx.missing(r).map(m=>m[0]),shop=settings.name||'the shop',q=[];if(M.includes('pin'))q.push('Your location: in this chat press 📎 (or +), then Location, then "Send your current location" while you are at home');if(M.includes('near'))q.push('The nearest landmark, and the colour of your house or gate');if(M.includes('street'))q.push('Your house, lot or light pole number');q.push('Who will receive the package, and another number we can call');q.push('The best time: morning, afternoon or evening');return `Hi ${r.name.split(' ')[0]}, this is ${shop} about the delivery of your order ${r.no}.\n\nTo find you without trouble, please send us:\n${q.map((x,i)=>`${i+1}. ${x}`).join('\n')}\n\nThank you!`};
 /* after the list is loaded: notes of this device and the order system together (the newest wins), the customer's own pin, or the pin of an earlier delivery */
 Dx.fill=async()=>{Dx.all={...(await Dx.get('info')||{}),...Dx.all};const rows=DLA.d.rows,same=r=>(r.sub||r.email||P.phone(r.phone)||r.name)+'|'+Dx.split(r).street.toLowerCase().replace(/[^a-z0-9]+/g,' ');
  for(const r of rows)if(r.info&&(!Dx.all[r.no]||(+r.info.at||0)>(+Dx.all[r.no].at||0)))Dx.all[r.no]=r.info;
  const good=new Map();for(const r of rows)if(r.lat&&(r.status==='delivered'||/customer|owner/.test(Dx.info(r).pin||''))&&!good.has(same(r)))good.set(same(r),r);let own=0,before=0;
  for(const r of rows.filter(x=>dlaActive(x))){const c=Dx.split(r),i=Dx.info(r);if(c.pin&&!i.pin){if(await Dx.move(r,c.pin[0],c.pin[1],'customer').catch(()=>false))own++;continue}
   const g=good.get(same(r));if(g&&g!==r){const old=Dx.info(g);if(!i.pin&&!r.lat&&await Dx.move(r,g.lat,g.lng,/customer|owner|before/.test(old.pin||'')?'before':'found').catch(()=>false))before++;const add={};for(const k of ['near','house','gate','phone2','who'])if(!i[k]&&old[k])add[k]=old[k];if(Object.keys(add).length)Dx.save(r,add)}}
  Dx.failed=r=>rows.filter(x=>x!==r&&same(x)===same(r)&&x.status==='failed').map(x=>x.reason).filter(Boolean)[0]||'';Dx.times=r=>rows.filter(x=>x!==r&&same(x)===same(r)&&x.status==='delivered').length;
  if(own)toast(`📍 ${own} pin${own===1?'':'s'} set by the customer`);else if(before)toast(`📍 ${before} pin${before===1?'':'s'} taken from an earlier delivery`)};
})();
