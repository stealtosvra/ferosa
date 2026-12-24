/* Tag tools, worker side: outside libraries and the reading models. Nothing here is fetched before a tag tool is opened. Every file has a
   fixed version and is checked against its fingerprint, so a changed file is never run; after the first time it comes from this device. */
const T=self.T={say(){},ready:{},lang:{}};
const CDN=['https://cdn.jsdelivr.net/npm/','https://unpkg.com/'],HERE=new URL('./',self.location.href).href,KEEP='ferosa-tags-1';
const FILES={   // [address (own files start with ./), size, SHA-256]
 'ort.js':['onnxruntime-web@1.31.1/dist/ort.wasm.min.js',53796,'b8a78c408c40da65fdc8ba0846f7b2948e92a4c6d6b23cc8e4165e428ad95443'],
 'ort.mjs':['onnxruntime-web@1.31.1/dist/ort-wasm-simd-threaded.mjs',24738,'30ed0b5cd1182ede931fea448afb567d4dc705ec957af09f108a2be5f770dac3'],
 'ort.wasm':['onnxruntime-web@1.31.1/dist/ort-wasm-simd-threaded.wasm',14848852,'4b884c203b0fa48d057be3332c65513ff85aa3c5bddd6946acc0fab7ecda001d'],
 'ortgpu.js':['onnxruntime-web@1.31.1/dist/ort.webgpu.min.js',70811,'03f4423bd12fdbf5eb4ffcf6c1a3c471c760e10c2a1533f1ca64f5a7619c7731'],
 'ortgpu.mjs':['onnxruntime-web@1.31.1/dist/ort-wasm-simd-threaded.asyncify.mjs',53457,'59cf781530e1a16df2a291d78798e3ec1152467edaec402d6f9599d85047c302'],
 'ortgpu.wasm':['onnxruntime-web@1.31.1/dist/ort-wasm-simd-threaded.asyncify.wasm',28747738,'ca319e9539cd0f1e291cf56074760121eaf39650f5dbf84b6e52c07f4b2944ec'],
 'opencv.js':['@techstark/opencv-js@4.12.0-release.1/dist/opencv.js',10872779,'bd0c3e6448043de04f6a64a12cb7b759f78c3ab8f7c35c9f2e0f71c88bb17103'],
 'find.onnx':['./models/find.onnx',1780590,'193bab7a04fca699a6c82e6abb5b81bdb28177f0abd4062552b04908dafb19f8'],
 'read.onnx':['./models/read.onnx',7855803,'1081b104a3c44d103511f150763d997a846994431c5775a800c802254c1124bf'],
 'read.txt':['./models/read.txt',1417,'c60d46e9e01d500ed6388fe8681051eac9cf6692e0d57238315be171927a0a1b']};
const hex=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('');
const good=async(buf,sha)=>hex(await crypto.subtle.digest('SHA-256',buf))===sha;
T.file=async(name,step)=>{
 const [path,size,sha]=FILES[name],own=path.startsWith('./'),urls=own?[HERE+path.slice(2)+'?v='+sha.slice(0,8)]:CDN.map(c=>c+path);let box=null;
 try{box=await caches.open(KEEP);const hit=await box.match(urls[0]);if(hit){const b=await hit.arrayBuffer();if(b.byteLength===size&&(size<3e6?await good(b,sha):true)){step&&step(size);return b}await box.delete(urls[0])}}catch{box=null}
 let last;for(const u of urls)try{
  const r=await fetch(u,own?{}:{referrerPolicy:'no-referrer',credentials:'omit'});if(!r.ok)throw Error(name+' ('+r.status+')');
  const rd=r.body.getReader(),out=new Uint8Array(size);let n=0;for(;;){const {done,value}=await rd.read();if(done)break;if(n+value.length>size)throw Error(name+' has a wrong size');out.set(value,n);n+=value.length;step&&step(value.length)}
  if(n!==size||!await good(out.buffer,sha))throw Error(name+' is not the expected file');
  if(box)try{await box.put(urls[0],new Response(out.slice().buffer,{headers:{'Content-Type':'application/octet-stream'}}))}catch{}
  return out.buffer}catch(e){last=e;step&&step(0,true)}
 throw Error('Could not get '+name+'. Check the internet connection and try again. '+(last&&last.message||''))};
const link=(buf,type)=>URL.createObjectURL(new Blob([buf],{type}));
const bar=(names,what)=>{const all=names.reduce((n,k)=>n+FILES[k][1],0);let have=0,seen=0;return n=>{have+=n;const p=Math.min(1,have/all);if(p-seen>.01||p===1){seen=p;T.say({load:what,p})}}};
const once=(k,f)=>T.ready[k]||(T.ready[k]=f().catch(e=>{T.ready[k]=null;throw e}));   // one try at a time; a failed one can be tried again
// ONNX Runtime: with the graphics chip when a detector of the owner's own is used and the browser can do it, else plain WebAssembly
T.ort=gpu=>once('ort',async()=>{const k=gpu?'ortgpu':'ort',names=[k+'.js',k+'.mjs',k+'.wasm'],step=bar(names,'engine'),[js,mjs,wasm]=await Promise.all(names.map(n=>T.file(n,step)));
 importScripts(link(js,'text/javascript'));ort.env.wasm.numThreads=1;ort.env.wasm.wasmPaths={mjs:link(mjs,'text/javascript')};ort.env.wasm.wasmBinary=wasm;ort.env.logLevel='error';T.gpu=!!gpu;return ort});
T.gpuCan=async()=>{try{const a=self.navigator.gpu&&await self.navigator.gpu.requestAdapter();return !!a&&!(a.info&&a.info.isFallbackAdapter)&&!a.isFallbackAdapter}catch{return false}};
T.cv=()=>once('cv',async()=>{const b=await T.file('opencv.js',bar(['opencv.js'],'picture tools'));importScripts(link(b,'text/javascript'));let c=self.cv;if(c&&typeof c.then==='function'&&!c.Mat)c=await new Promise(r=>c.then(x=>{if(x)delete x.then;r({x})})).then(o=>o.x);
 if(!c.Mat)await new Promise(r=>{c.onRuntimeInitialized=r});return self.cv=c});
