/* Ferosa public storefront cache. Keep response bodies in Cache Storage and only
   photo timestamps in IndexedDB. Never cache account or order requests. */
const PHOTOS='ferosa-photos-v1',CODE='ferosa-code-v1',OLD='ferosa-photos-meta-v1';
const MAX=400,WEEK=604800000;
let connection,trimJob=Promise.resolve(),writes=0;
const refreshes=new Map();
function database(){
 if(!connection)connection=new Promise((resolve,reject)=>{
  const open=indexedDB.open('ferosa-public-photo-index',1);
  open.onupgradeneeded=()=>open.result.createObjectStore('photos').createIndex('time','time');
  open.onsuccess=()=>{
   const db=open.result;
   db.onversionchange=()=>{db.close();connection=null};
   db.onclose=()=>{connection=null};
   resolve(db);
  };
  open.onerror=()=>reject(open.error);
  open.onblocked=()=>reject(new Error('Photo index unavailable'));
 }).catch(err=>{connection=null;throw err});
 return connection;
}
async function records(mode,fn){
 const db=await database();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('photos',mode);
  const result=fn(tx.objectStore('photos'));
  tx.oncomplete=()=>resolve(result?.result);
  tx.onabort=()=>reject(tx.error);
 });
}
const cached=async(name,req)=>{
 try{return await (await caches.open(name)).match(req)}catch{return undefined}
};
async function trimPhotos(cache){
 try{
  const count=await records('readonly',s=>s.count());
  if(count<=MAX)return;
  const stale=await records('readonly',s=>s.index('time').getAllKeys(null,count-MAX));
  for(const url of stale){
   await cache.delete(url,{ignoreVary:true});
   await records('readwrite',s=>s.delete(url));
  }
 }catch{
  const keys=await cache.keys();
  for(const k of keys.slice(0,Math.max(0,keys.length-MAX)))await cache.delete(k);
 }
}
async function rememberPhoto(req,copy){
 const cache=await caches.open(PHOTOS);
 await cache.put(req,copy);
 try{await records('readwrite',s=>s.put({time:Date.now()},req.url))}catch{}
 if(++writes%12===0||writes===1){
  trimJob=trimJob.catch(()=>{}).then(()=>trimPhotos(cache));
  await trimJob;
 }
}
async function migrate(){
 const cache=await caches.open(PHOTOS);
 const previous=await cached(OLD,new URL('times',self.location.href).href);
 const times=previous?await previous.json().catch(()=>({})):{};
 const list=await cache.keys();
 await records('readwrite',s=>{
  for(const r of list){
   const q=s.get(r.url);
   q.onsuccess=()=>{if(!q.result)s.put({time:Number(times[r.url])||0},r.url)};
  }
 });
 await trimPhotos(cache);
 await caches.delete(OLD);
}
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(Promise.all([self.clients.claim(),migrate().catch(()=>{})])));
function storable(res){
 return res.type==='opaque'||(res.ok&&res.status===200&&!res.redirected&&!/no-store|private/i.test(res.headers.get('cache-control')||''));
}
async function refreshPhoto(req,hit){
 const entry=await records('readonly',s=>s.get(req.url)).catch(()=>null);
 if(entry&&Date.now()-entry.time<WEEK)return;
 if(refreshes.has(req.url))return refreshes.get(req.url);
 const headers=new Headers(req.headers);
 const etag=hit.headers.get('etag'),date=hit.headers.get('last-modified');
 const conditional=new URL(req.url).origin===self.location.origin&&!req.integrity;
 if(conditional&&etag)headers.set('If-None-Match',etag);
 else if(conditional&&date)headers.set('If-Modified-Since',date);
 const job=fetch(req,conditional?{headers,mode:'same-origin',cache:'no-cache'}:{}).then(res=>{
  if(res.status===304||(res.ok&&etag&&etag===res.headers.get('etag'))){
   return records('readwrite',s=>s.put({time:Date.now()},req.url));
  }
  if(storable(res))return rememberPhoto(req,res);
 })
  .finally(()=>refreshes.delete(req.url));
 refreshes.set(req.url,job);
 return job;
}
async function photo(req){
 const hit=await cached(PHOTOS,req);
 if(hit)return {res:hit,done:refreshPhoto(req,hit)};
 const res=await fetch(req);
 return {res,done:storable(res)?rememberPhoto(req,res.clone()):null};
}
async function saveResource(req,copy,prune){
 const c=await caches.open(CODE);
 await c.put(req,copy);
 if(prune){
  const keys=await c.keys(req,{ignoreSearch:true});
  for(const key of keys)if(key.url!==req.url)await c.delete(key);
 }
}
async function resource(req,versioned,page){
 if(versioned&&req.cache!=='reload'&&req.cache!=='no-cache'){
  const hit=await cached(CODE,req);
  if(hit)return {res:hit};
 }
 const saved=versioned?null:await cached(CODE,req);
 const headers=new Headers(req.headers);
 const etag=saved?.headers.get('etag'),date=saved?.headers.get('last-modified');
 if(saved&&req.cache!=='reload'&&!page){
  if(etag)headers.set('If-None-Match',etag);
  else if(date)headers.set('If-Modified-Since',date);
 }
 let res;
 try{
  res=page?await fetch(req,{cache:'no-cache'}):await fetch(req,{cache:'no-cache',headers});
 }catch(err){
  const hit=saved||await cached(CODE,req);
  if(hit)return {res:hit};
  throw err;
 }
 if(saved&&res.status===304)return {res:saved};
 if(!storable(res)){
  if(res.status===404||res.status===410||res.ok)return {res,done:caches.open(CODE).then(c=>c.delete(req))};
  return {res};
 }
 if(saved&&etag&&etag===res.headers.get('etag'))return {res};
 if(!page&&/text\/html/i.test(res.headers.get('content-type')||''))return {res};
 return {res,done:saveResource(req,res.clone(),!page)};
}
// Only share matching, concurrent public asset reads. Do not share navigations.
const pendingAssets=new Map();
function sharedAsset(req,code){
 const id=JSON.stringify([req.url,req.mode,req.credentials,req.cache,req.integrity,[...req.headers]]);
 const active=pendingAssets.get(id);
 if(active)return active.then(({res,done})=>({res:res.clone(),done}));
 const work=resource(req,code,false).finally(()=>pendingAssets.delete(id));
 pendingAssets.set(id,work);
 return work;
}
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET'||req.cache==='no-store'||req.headers.has('range')||req.headers.has('authorization'))return;
 const u=new URL(req.url),same=u.origin===self.location.origin;
 let response;
 if(req.destination==='image'&&((same&&/\/images\/|^\/studio\/t\//.test(u.pathname))||/(^|\.)beadsmith\.com$/i.test(u.hostname))){
  response=photo(req);
 }else if(same){
  // the address changes when the file does (?v=…), and the fonts never change: once on the device, never asked for again
  const code=/\/(plugins|studio)\/.*\.(json|js|css)$/.test(u.pathname)&&u.searchParams.has('v')||/^\/fonts\/.+\.woff2$/.test(u.pathname);
  const data=/\/(catalog-data|legacy-data)\.js$|\/data\/[^/]+\.js$/.test(u.pathname);
  const page=req.mode==='navigate'&&!u.search&&(u.href===self.registration.scope||u.href===new URL('index.html',self.registration.scope).href);
  if(page)response=resource(req,false,true);else if(code||data)response=sharedAsset(req,code);
 }
 if(!response)return;
 event.respondWith(response.then(x=>x.res));
 event.waitUntil(response.then(x=>x.done).catch(()=>{}));
});
