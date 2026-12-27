/* Product Views, in the background: keeps the products in the C++ engine (engine/views.cpp) and answers the window's questions */
let E=null,M=null,P=null,N=0,W=0,O=0,list=[];const enc=new TextEncoder();
const DO={
 add:({rows})=>{list=list.concat(rows)},
 ready:async()=>{E=(await WebAssembly.instantiate(await (await fetch('views.wasm'+self.location.search)).arrayBuffer(),{})).instance.exports;N=list.length;
  const pack=j=>{const o=new Uint32Array(N+1),b=list.map(r=>enc.encode(r[j]));let s=0;b.forEach((u,i)=>{s+=u.length;o[i+1]=s});return [o,b,s]},t=pack(0),k=pack(1);W=E.take(4096)>>>0;O=E.take(16)>>>0;const at=E.products(N,t[2],k[2])>>>0,m=E.memory.buffer;P=[...new Uint32Array(m,at,6)];
  for(const [o,d,[off,b]] of [[0,1,t],[2,3,k]]){new Uint32Array(m,P[o],N+1).set(off);const u=new Uint8Array(m,P[d]);b.forEach((x,i)=>u.set(x,off[i]))}
  E.ready();M=E.mark();list=[];return N},
 count:({rows})=>{const t=performance.now(),b=enc.encode(rows);E.back(M);const at=E.take(b.length+1)>>>0;new Uint8Array(E.memory.buffer,at,b.length).set(b);E.count(at,b.length,O);const [total,viewed,gone,lines]=new Int32Array(E.memory.buffer,O,4);return {total,viewed,gone,lines,ms:performance.now()-t}},
 find:({which,by,words,show})=>{const u=new Uint8Array(E.memory.buffer,W,4096);let i=0;for(const x of words.toLowerCase().split(/\s+/).filter(Boolean).map(x=>enc.encode(x).slice(0,250))){if(i+x.length+2>4000)break;u[i++]=x.length;u.set(x,i);i+=x.length}u[i]=0;
  const n=E.query(which,by,W),v=new Int32Array(E.memory.buffer,P[4],N);return {n,rows:[...new Int32Array(E.memory.buffer,P[5],Math.min(n,show))].map(i=>[i,v[i]])}}};
onmessage=async({data})=>{try{postMessage({id:data.id,ok:await DO[data.do](data)})}catch(e){postMessage({id:data.id,error:String(e&&e.message||e)})}};
