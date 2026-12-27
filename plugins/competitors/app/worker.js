/* Competitors, in the background: unpacks a report, fills the C++ engine (engine/engine.cpp) and answers the window's questions, so the page itself never waits */
const V=self.location.search,R='dclsn';let D=null,E=null;
const say=(p,t)=>postMessage({at:p,text:t});
async function load({gz,live}){
 say(60,'Unpacking the report…');const bin=atob(gz),zip=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)zip[i]=bin.charCodeAt(i);
 const size=new DataView(zip.buffer).getUint32(zip.length-4,true)||1,all=new Uint8Array(size),reader=new Blob([zip]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();let n=0,told=0;
 for(;;){const {done,value}=await reader.read();if(done)break;all.set(value,n);n+=value.length;if(n-told>size/8){told=n;say(62+13*n/size,'Unpacking the report…')}}
 say(76,'Reading the products…');D=JSON.parse(new TextDecoder().decode(all));
 const wasm=(await WebAssembly.instantiate(await (await fetch('engine.wasm'+V)).arrayBuffer(),{})).instance.exports;E={wasm,t:{}};
 const by=new Map();for(const m of D.mine)by.set(m[1]+'|'+m[2],m[0]);for(const r of D.them)r[15]=r[6]?by.get(r[6]+'|'+r[7])||'':'';for(const r of D.mine)r[15]=r[0];
 let step=0;for(const [i,k] of ['mine','them'].entries()){say(80+step++*9,`Sorting ${D[k].length.toLocaleString()} products…`);fill(i,k);wasm.names(i)}
 prices(live);
 const count=k=>{const o={d:0,c:0,l:0,s:0,n:0};for(const r of D[k])o[r[11]]++;return o};
 const {them,mine,...about}=D;return {...about,size:{them:them.length,mine:mine.length},count:{them:count('them'),mine:count('mine')},cats:{them:E.t.them.cats,mine:E.t.mine.cats},codes:mine.filter(r=>r[11]!=='n').map(r=>r[0])};
}
function fill(i,k){
 const rows=D[k],n=rows.length,enc=new TextEncoder(),pack=f=>{const off=new Uint32Array(n+1),a=rows.map(f);let s=0;const b=a.map((t,j)=>{const u=enc.encode(t);s+=u.length;off[j+1]=s;return u});return [off,b,s]};
 const text=pack(r=>(r[0]+' '+r[1]+' '+r[6]).toLowerCase()),keys=pack(r=>r[1].normalize('NFD').toLowerCase().replace(/[^a-z0-9. ]/g,'').trim());
 const at=E.wasm.table(i,n,text[2]+1,keys[2]+1)>>>0,m=E.wasm.memory.buffer,p=new Uint32Array(m,at,14),seen=new Map(),f64=j=>new Float64Array(m,p[j],n);
 // the table's places: n, price, p, par, pct, res, cat, off, text, koff, keys, rank, out
 const price=f64(1),mineP=f64(2),par=f64(3),pct=f64(4),res=new Uint8Array(m,p[5],n),cat=new Int32Array(m,p[6],n);
 rows.forEach((r,j)=>{const own=k==='mine',[mp,mq,tp,tq]=own?[r[2],r[3],r[7],r[8]]:[r[7],r[8],r[2],r[3]],c=r[12]||'Other';price[j]=r[2]===''?-1:r[2];mineP[j]=mp||0;par[j]=r[4]==='each'?tp||0:(tp/tq*mq||0);pct[j]=r[10]===''?0:r[10];res[j]=R.indexOf(r[11]);if(!seen.has(c))seen.set(c,[seen.size,0]);const s=seen.get(c);s[1]++;cat[j]=s[0]});
 for(const [o,l,[off,b]] of [[7,8,text],[9,10,keys]]){new Uint32Array(m,p[o],n+1).set(off);const u=new Uint8Array(m,p[l]);b.forEach((x,j)=>u.set(x,off[j]))}
 E.t[k]={i,p:[...p],n,cats:[...seen].map(([name,[id,count]])=>[name,count,id]).sort((a,b)=>a[0]<b[0]?-1:1)};
}
function prices(live){if(!live)return;for(const k of ['mine','them']){const p=new Float64Array(E.wasm.memory.buffer,E.t[k].p[2],E.t[k].n);D[k].forEach((r,j)=>{const v=live[r[15]];p[j]=v>0?v:Number(k==='mine'?r[2]:r[7])||0})}}
function find({tab,only,cat,words,by,show,off}){
 const t=E.t[tab],enc=new TextEncoder(),w=words.toLowerCase().split(/\s+/).filter(Boolean).map(x=>enc.encode(x).slice(0,250));if(!E.w)E.w=E.wasm.take(4096)>>>0;
 const u=new Uint8Array(E.wasm.memory.buffer,E.w,4096);let i=0;for(const x of w){if(i+x.length+2>4000)break;u[i++]=x.length;u.set(x,i);i+=x.length}u[i]=0;
 const n=E.wasm.query(t.i,only?R.indexOf(only):9,cat,['m','a','p','P','g','G'].indexOf(by),E.w),rows=[...new Int32Array(E.wasm.memory.buffer,t.p[12],Math.min(n,show))].map(j=>D[tab][j]);
 let sum=null;if(off>0){const o=(E.o||(E.o=E.wasm.take(24)>>>0));E.wasm.tally(off,o);const [d,c,l,low,won,was]=new Int32Array(E.wasm.memory.buffer,o,6);sum={d,c,l,low,won,was}}
 return {n,rows,sum};
}
onmessage=async({data})=>{try{postMessage({id:data.id,ok:data.do==='load'?await load(data):data.do==='prices'?(prices(data.live),true):find(data)})}catch(e){postMessage({id:data.id,error:String(e&&e.message||e)})}};
