/* ---------- Calendar: sections that join by themselves ---------- every list with dates that the order system answered with, or that this shop keeps on this device.
   Nobody has to tell the calendar about them. A list that already has a section of its own (sources.js) is left out. */
const calAuto=(()=>{
 const NAME={'meta.stockLog':['📦','Supplier Orders','myOrdOv'],'meta.documents':['📄','Documents','docsOv'],'meta.catEdits':['🗂️','Category Changes','catOv'],'meta.storemap':['🗺️','Store Map','']},SKIP=/^(orders|events|settings|categories|appVer|seeded|dupIgnore|deletedOrders|orderDeletesPending|pvBase|pvBasePart|labelprofile)$/;
 const title=k=>k.replace(/^(admin|meta)\./,'').replace(/[._-]+/g,' ').replace(/([a-z])([A-Z])/g,'$1 $2').replace(/\b[a-z]/g,c=>c.toUpperCase()),word=o=>{for(const k of ['name','title','subject','item','label','business','customer','note','text','no','id']){const v=o[k];if(typeof v==='string'&&v.trim())return v.trim().slice(0,120);if(v&&typeof v==='object'&&typeof v.name==='string'&&v.name)return v.name.slice(0,120)}return ''};
 const line=(x,name)=>o=>({at:o[x.f],t:word(o)||name,s:[o.no&&word(o)!==o.no?o.no:'',o.store,o.status,typeof o.n==='number'?o.n.toLocaleString():''].filter(v=>typeof v==='string'&&v).join(' · ')});
 const make=(id,x,got)=>{const [icon,name,ov]=NAME[id]||['🗓️',title(id),''];return {id:'auto-'+id,auto:true,name,icon,ov,load:async()=>got().filter(o=>o&&o[x.f]).map(line(x,name))}};
 let local=[],at=0,job=null;
 const look=async()=>{const out=[];
  if(typeof items!=='undefined'){const open=o=>()=>openView(o.id),row=(f,w)=>items.filter(o=>o[f]&&!isNaN(new Date(o[f]))).map(o=>({at:o[f],t:o.name||o.pid,s:[w,o.pid,o.supplier].filter(Boolean).join(' · '),open:open(o)}));
   out.push({id:'products',name:'Products Added',icon:'💎',load:async()=>row('created','Added')},{id:'changed',name:'Products Changed',icon:'✏️',load:async()=>row('updated','Changed')})}
  if(typeof Store!=='undefined')for(const m of await Store.all('meta').catch(()=>[])){if(SKIP.test(m.key))continue;for(const x of calKit.find(m.value))out.push(make('meta.'+m.key+x.path,x,()=>x.rows))}
  return out};
 return {ready:again=>{if(job&&!again&&Date.now()-at<3e5)return job;at=Date.now();return job=look().then(l=>{local=l}).catch(e=>console.warn('[calendar]',e))},
  all:()=>[...local,...Object.entries(calKit.seen).flatMap(([a,r])=>r.lists.map(x=>make(a+x.path,x,()=>x.rows)))]}})();
