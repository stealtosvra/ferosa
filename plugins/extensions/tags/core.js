/* Tag tools, page side: the shared part. Starts the worker when it is needed and stops it when it is not, keeps what was learned (on this device and,
   small, with the store map), and holds a few pieces the windows share. */
(()=>{
 const V=Tags.v,wait=new Map();let w=null,n=0,sleep=0,starting=null;
 // --- storage of its own on this device: learned tags, photos, the owner's detector, big wall pictures
 const db=()=>new Promise((ok,no)=>{const r=indexedDB.open('ferosa-tags',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});let DB=null;
 const kv=async(mode,f)=>{DB=DB||db();let d;try{d=await DB}catch(e){DB=null;throw e}return new Promise((ok,no)=>{const t=d.transaction('kv',mode),r=f(t.objectStore('kv'));t.oncomplete=()=>ok(r&&r.result);t.onerror=t.onabort=()=>no(t.error)})};
 Tags.get=k=>kv('readonly',s=>s.get(k)).catch(()=>undefined);
 Tags.set=(k,v)=>kv('readwrite',s=>s.put(v,k)).then(()=>true,()=>false);
 Tags.drop=k=>kv('readwrite',s=>s.delete(k)).catch(()=>{});
 // --- the shop's own products, by the number on the tag
 Tags.shop=()=>{const L=items.filter(i=>i&&(i.pid||i.sku)&&isInStore(i));return L.length?L:items.filter(i=>/^FL-/i.test(i.pid||''))};
 Tags.price=it=>+(typeof effPrice==='function'?effPrice(it):it&&it.price)||0;
 let byPid=null,count=0;Tags.item=(pid,no)=>{if(!byPid||count!==items.length){byPid=new Map();count=items.length;for(const i of items){if(i.pid&&!byPid.has(i.pid))byPid.set(i.pid,i);const s=shopNo(i);if(s&&!byPid.has(s))byPid.set(s,i)}}return byPid.get(pid)||byPid.get(no)||null};
 // products by number or by words of the name, best first
 Tags.search=(q,n=8)=>{q=String(q||'').trim();if(!q)return [];const L=Tags.shop(),m=q.match(/^#?(?:FL-?)?0*(\d+)(-\d+)?$/i);if(m){const k=m[1]+(m[2]||''),id=i=>String(i.pid||'').replace(/^FL-0*/i,'');return L.map(i=>[i,id(i)]).filter(([,d])=>d.startsWith(k)).sort((a,b)=>a[1].length-b[1].length||a[1].localeCompare(b[1],'en',{numeric:true})).slice(0,n).map(([i])=>i)}
  const w=q.toLowerCase().split(/\s+/);return L.map(i=>{const t=((i.pid||'')+' '+(i.sku||'')+' '+(i.name||'')).toLowerCase();return [i,w.every(x=>t.includes(x))?t.indexOf(w[0])+t.length*.01:-1]}).filter(x=>x[1]>=0).sort((a,b)=>a[1]-b[1]).slice(0,n).map(([i])=>i)};
 // --- worker
 function begin(){if(typeof OffscreenCanvas==='undefined'||typeof createImageBitmap!=='function')throw Error('This browser is too old for the tag tools. Please update it (iPhone and iPad: iOS 16.4 or newer).');w=new Worker('plugins/extensions/tags/worker.js?v='+V);w.onmessage=async e=>{const m=e.data;if(m.read){const r=await Tags.tesseract(m.read).catch(x=>({t:'',c:0,error:String(x&&x.message||x)}));return w&&w.postMessage({answer:m.read.id,r})}
   if(m.say){const x=wait.get(m.say);x&&x.on&&x.on(m);return}const x=wait.get(m.id);if(!x)return;wait.delete(m.id);m.ok?x.ok(m.r):x.no(Error(m.error));rest()};
  w.onerror=e=>{const t=e.message||'The tag tools could not start';Tags.stop(t)}}
 const send=(what,a,move,on)=>new Promise((ok,no)=>{const id=++n;wait.set(id,{ok,no,on});w.postMessage({id,do:what,...a},move||[])});
 const rest=()=>{clearTimeout(sleep);sleep=setTimeout(()=>{if(!wait.size&&!document.querySelector('.tg-live:not([hidden]),#wallOv.open,#lpOv.open'))Tags.stop();else rest()},180000)};   // three quiet minutes: free the memory
 Tags.stop=why=>{if(w)w.terminate();w=null;starting=null;Tags.ready=false;for(const x of wait.values())x.no(Error(why||'stopped'));wait.clear()};
 Tags.start=()=>starting||(starting=(async()=>{begin();const p=await Tags.learned(),model=await Tags.get('detector'),server=await Tags.get('server');
  await send('start',{shop:Tags.shop().map(i=>({pid:i.pid,sku:i.sku||'',name:i.name||''})),profile:p,gpu:!!model,server:server&&server.on?server:null});if(model)await send('model',{model:model.buf}).catch(e=>{toast('Your own detector did not load, the built-in one is used: '+e.message)});return true})().catch(e=>{Tags.stop();throw e}));
 Tags.ask=async(what,a={},move,on)=>{await Tags.start();return send(what,a,move,on)};
 // --- what was learned: the newer of this device's copy and the one saved with the training photos
 Tags.learned=async()=>{const all=typeof LP!=='undefined'&&LP||{},wiped=+all.wiped||0,shared=all.tags&&!(all.tags.at<wiped)?all.tags:null;let own=await Tags.get('profile');if(own&&own.at<wiped){await Tags.drop('profile');own=null}
  return own&&(!shared||own.at>=shared.at)?own:shared||own||null};
 Tags.keep=async p=>{await Tags.set('profile',p);if(w)await send('profile',{profile:p})};
 // --- when the built-in reader cannot run on a device: Tesseract reads one straight strip (letters, digits and the dash only)
 let tess=null;Tags.tesseract=async m=>{tess=tess||(async()=>{if(!window.Tesseract)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';s.crossOrigin='anonymous';s.referrerPolicy='no-referrer';s.onload=ok;s.onerror=()=>no(Error('The reader could not be fetched'));document.head.append(s)});
   return Tesseract.createWorker('eng',1,{workerPath:'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js',langPath:'https://tessdata.projectnaptha.com/4.0.0_best',cachePath:'tess-best'})})();let t;try{t=await tess}catch(e){tess=null;throw e}
  const c=document.createElement('canvas');c.width=m.image.width;c.height=m.image.height;c.getContext('2d').drawImage(m.image,0,0);await t.setParameters({tessedit_pageseg_mode:m.sparse?'11':'7',user_defined_dpi:'300',tessedit_char_whitelist:(m.words?'abcdefghijklmnopqrstuvwxyz./ ':'#')+'0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-'});const r=await t.recognize(c);return {t:String(r.data.text||'').trim(),c:(r.data.confidence||0)/100}};
 /* Reset Training: everything that was learned, on this device and in the saved copy. Walls, products and prices are not touched.
    LP.wiped tells the owner's other devices to forget what they learned before this moment. Returns false when it was not done. */
 Tags.reset=async()=>{
  const ask='Reset training?\n\nAll training photos, everything learned from them and your own detector are deleted for good, on this device and in your saved copy.\n\nYour walls and products stay.';
  if(!confirm(ask))return false;
  toast('Resetting training…');Tags.stop('Training was reset');Tags.forget&&Tags.forget();
  if(typeof LPC!=='undefined'){clearTimeout(LPC.pt);Object.values(LPC.bt).forEach(clearTimeout);LPC.loading=null}
  if(typeof LPU!=='undefined'){LPU.photos=[];LPU.boxes=[];LPU.i=0;LPU.ed=null}
  const now=Date.now();LP={samples:[],at:now,wiped:now};let left=0,away=true;
  try{await Store.setMeta('labelprofile',LP)}catch{left++}
  try{for(const k of await kv('readonly',s=>s.getAllKeys()))if(/^(photo:|photos$|profile$|detector$)/.test(k))await kv('readwrite',s=>s.delete(k))}catch{left++}
  try{for(const n of await caches.keys())if(/^ferosa-tags/.test(n))await caches.delete(n)}catch{}   // the reading models: fetched again, fresh, next time
  try{const had=!indexedDB.databases||(await indexedDB.databases()).some(d=>d.name==='keyval-store');if(had)await new Promise(ok=>{const r=indexedDB.open('keyval-store');r.onerror=ok;r.onsuccess=()=>{const d=r.result;if(!d.objectStoreNames.contains('keyval')){d.close();return ok()}const t=d.transaction('keyval','readwrite'),s=t.objectStore('keyval'),q=s.getAllKeys();q.onsuccess=()=>{for(const k of q.result)if(/tess|traineddata/i.test(String(k)))s.delete(k)};t.oncomplete=t.onerror=()=>{d.close();ok()}}})}catch{}
  tess=null;try{for(const k of Object.keys(localStorage))if(/^(ferosa-tags|tess|labelprofile)/i.test(k))localStorage.removeItem(k)}catch{}
  try{const j=await inboxPost('admin.lptrain.list',{});if(!j||!j.ok)throw 0;for(const p of j.photos||[]){const d=await inboxPost('admin.lptrain.del',{id:p.id});if(!d||!d.ok)away=false}const s=await inboxPost('admin.lptrain.profile',{lp:LP});if(!s||!s.ok)away=false}catch{away=false}
  toast(!away?'Reset on this device. The saved copy could not be cleared: press Reset Training again when you are online':left?'Reset, but this browser kept some files: close the other tabs of the admin and press it again':'Training reset. You start fresh');return true};
 // photos and videos dropped on a window; the box itself can also be pressed. One listener for each window that is drawn
 Tags.dropOn=(win,box,then)=>{let deep=0;const on=v=>win.classList.toggle('tg-over',v),has=e=>[...(e.dataTransfer&&e.dataTransfer.types||[])].includes('Files');
  win.addEventListener('dragenter',e=>{if(has(e)){e.preventDefault();deep++;on(true)}});win.addEventListener('dragover',e=>{if(has(e))e.preventDefault()});win.addEventListener('dragleave',e=>{if(has(e)&&--deep<=0){deep=0;on(false)}});
  win.addEventListener('drop',e=>{if(!has(e))return;e.preventDefault();deep=0;on(false);const f=[...e.dataTransfer.files];if(f.length)then(f)});
  const press=async()=>{const f=await smPick('image/*,video/*',true);if(f.length)then([...f])};if(box){box.onclick=press;box.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();press()}}}};
 // --- small shared pieces
 Tags.bar=(el,p,text)=>{if(!el)return;if(p==null){el.hidden=true;el.innerHTML='';return}el.hidden=false;if(!el.firstElementChild)el.innerHTML='<div class="tg-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i></i></div><small></small>';const v=Math.round(p*100);el.firstElementChild.setAttribute('aria-valuenow',v);el.querySelector('i').style.width=v+'%';el.lastElementChild.textContent=text};
 const LOAD={engine:'Getting the reader (first time only)',reader:'Getting the reader (first time only)','picture tools':'Getting the picture tools (first time only)'};
 Tags.loading=(el,m,share=1)=>{if(m.load)Tags.bar(el,m.p*share,`${LOAD[m.load]||'Loading'}: ${Math.round(m.p*100)}%`)};
 Tags.save=(blob,name)=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)};
 Tags.dataUrl=blob=>new Promise((ok,no)=>{const f=new FileReader();f.onload=()=>ok(f.result);f.onerror=no;f.readAsDataURL(blob)});
 Tags.pct=v=>Math.round(Math.max(0,Math.min(.99,v))*100)+'%';
 Tags.busy=()=>wait.size;
})();
