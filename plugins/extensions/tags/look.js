/* Tag tools, worker side: finds things shaped like a tag, without reading them. With the owner's own detector (a YOLO model in .onnx form, one kind of
   thing: product_tag) if one is loaded, else with OpenCV: light, four-cornered patches of the right shape, sorted by what the trainer learned. */
T.setModel=async buf=>{T.yolo=null;if(!buf)return null;const o=await T.ort(T.wantGpu&&await T.gpuCan()),tryIt=async ep=>{const s=await o.InferenceSession.create(buf.slice(0),{executionProviders:ep,graphOptimizationLevel:'all'}),m=s.inputMetadata&&s.inputMetadata[0]&&s.inputMetadata[0].shape,fixed=m&&typeof m[2]==='number'&&m[2]>31?[m[2],m[3]]:null;let last;
  for(const [h,w] of fixed?[fixed]:[[640,640],[512,512],[416,416],[320,320]])try{const y={s,w,h,on:ep[0]},t=performance.now();await run(y,canvas(w,h));y.ms=Math.round(performance.now()-t);return y}catch(e){last=e}throw last};
 try{T.yolo=T.gpu?await tryIt(['webgpu','wasm']).catch(()=>tryIt(['wasm'])):await tryIt(['wasm'])}catch(e){throw Error('This file is not a detector that works here: '+String(e&&e.message||e).slice(0,160))}return {w:T.yolo.w,h:T.yolo.h,on:T.yolo.on,ms:T.yolo.ms}};
async function run(y,src){const W=y.w,H=y.h,k=Math.min(W/src.width,H/src.height),w=src.width*k,h=src.height*k,ox=(W-w)/2,oy=(H-h)/2,b=y.box||(y.box=canvas(W,H));b.g.fillStyle='#727272';b.g.fillRect(0,0,W,H);b.g.drawImage(src,ox,oy,w,h);
 const d=b.g.getImageData(0,0,W,H).data,n=W*H,x=y.buf||(y.buf=new Float32Array(3*n));for(let i=0,j=0;i<n;i++,j+=4){x[i]=d[j]/255;x[n+i]=d[j+1]/255;x[2*n+i]=d[j+2]/255}
 const o=(await y.s.run({[y.s.inputNames[0]]:new ort.Tensor('float32',x,[1,3,H,W])}))[y.s.outputNames[0]],D=o.dims,v=o.data,out=[];if(D.length!==3)throw Error('unknown answer '+D);
 if(D[2]===6&&D[1]<=1000){for(let i=0;i<D[1];i++){const q=i*6,p=v[q+4];if(p>.25)out.push([(v[q]+v[q+2])/2,(v[q+1]+v[q+3])/2,v[q+2]-v[q],v[q+3]-v[q+1],p])}}   // models that already sorted their boxes out
 else{const wide=D[1]<D[2],N=wide?D[2]:D[1],C=wide?D[1]:D[2],g=(i,c)=>wide?v[c*N+i]:v[i*C+c];if(C<5)throw Error('unknown answer '+D);for(let i=0;i<N;i++){let p=0;for(let c=4;c<C;c++)p=Math.max(p,g(i,c));if(p>.25)out.push([g(i,0),g(i,1),g(i,2),g(i,3),p])}}
 const L=out.map(([x,y,w,h,p])=>({x:(x-ox)/k,y:(y-oy)/k,w:w/k,h:h/k,a:0,p})).sort((a,b)=>b.p-a.p),keep=[];for(const a of L)if(!keep.some(b=>T.overlap(a,b)>.55))keep.push(a);return keep.slice(0,150)}
// light four-cornered patches: OpenCV looks for edges and for spots brighter than what is around them
T.shapes=(src,side=800)=>{const k=Math.min(1,side/Math.max(src.width,src.height)),s=T.toCanvas(src,k),m=cv.matFromImageData(s.g.getImageData(0,0,s.width,s.height)),g=new cv.Mat(),e=new cv.Mat(),b=new cv.Mat(),ks=cv.getStructuringElement(cv.MORPH_RECT,new cv.Size(3,3)),A=s.width*s.height,want=T.profile.aspect||2.1,found=[];
 cv.cvtColor(m,g,cv.COLOR_RGBA2GRAY);cv.GaussianBlur(g,b,new cv.Size(3,3),0);const v=cv.mean(b)[0];
 for(const way of [0,1,2]){if(way===2){cv.adaptiveThreshold(b,e,255,cv.ADAPTIVE_THRESH_MEAN_C,cv.THRESH_BINARY,Math.max(15,Math.round(s.width/18)|1),-3);cv.morphologyEx(e,e,cv.MORPH_OPEN,ks)}else{cv.Canny(b,e,way?v*.15:v*.4,way?v*.45:v*.95);cv.dilate(e,e,ks)}
  const c=new cv.MatVector(),h=new cv.Mat();cv.findContours(e,c,h,cv.RETR_LIST,cv.CHAIN_APPROX_SIMPLE);
  for(let i=0;i<c.size();i++){const q=c.get(i),r=cv.boundingRect(q);if(r.width<18||r.height<9||r.width*r.height>A*.3||r.width*r.height<A*.0004){q.delete();continue}const ar=cv.contourArea(q),t=cv.minAreaRect(q);q.delete();let w=t.size.width,hh=t.size.height,a=t.angle*Math.PI/180;while(a>Math.PI/4){a-=Math.PI/2;[w,hh]=[hh,w]}while(a<=-Math.PI/4){a+=Math.PI/2;[w,hh]=[hh,w]}
   const f=ar/(w*hh||1),z=w/(hh||1);if(f<.74||z<want*.62||z>want*1.55||Math.abs(a)>.5)continue;found.push({x:t.center.x/k,y:t.center.y/k,w:w/k,h:hh/k,a,p:Math.min(1,f)*(1-Math.min(.5,Math.abs(Math.log(z/want))))})}
  c.delete();h.delete()}
 [m,g,e,b,ks].forEach(x=>x.delete());const L=[];for(const q of found.sort((a,b)=>b.p-a.p))if(!L.some(o=>T.overlap(q,o)>.6))L.push(q);
 return T.profile.like?L.map(q=>({...q,p:T.like(T.print(src,q))})).filter(q=>q.p>.5).sort((a,b)=>b.p-a.p):L.slice(0,60)};
T.boxes=async src=>T.yolo?run(T.yolo,src):(await T.cv(),T.shapes(src));
// lays the edges of a guessed box on the real edges of the paper: along a straight edge light and dark change the same way all the way, along words they do
// not. lines: the words that must stay inside
T.snap=(src,q,lines=[])=>{const W=260,k=W/(q.w*1.5),H=Math.round(q.h*1.8*k);if(!(H>20&&H<700))return q;let best=null;
 for(const da of [0,-.025,.025,-.05,.05]){const a=q.a+da,c0=Math.cos(a),s0=Math.sin(a),c=T.strip(src,{x:q.x,y:q.y,w:q.w*1.5,h:q.h*1.8,a},H,W);if(!c||c.width!==W)return q;const d=c.g.getImageData(0,0,W,H).data,g=new Float32Array(W*H);for(let i=0;i<g.length;i++)g[i]=d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11;
  const w=q.w*k,h=q.h*k,x0=(W-w)/2,y0=(H-h)/2;let L=x0+w*.3,R=x0+w*.6,U=y0+h*.4,D=y0+h*.6;for(const l of lines){const dx=l.x-q.x,dy=l.y-q.y,u=(dx*c0+dy*s0)*k+W/2,v=(dy*c0-dx*s0)*k+H/2,e=l.h*k*.06;L=Math.min(L,u-l.w*k/2+e);R=Math.max(R,u+l.w*k/2-e);U=Math.min(U,v-l.h*k/2-e);D=Math.max(D,v+l.h*k/2+e)}
  // going out from the words, the first clear edge is the edge of the paper (further out come the bag and its neighbours)
  const side=(at,from,to,x,out)=>{const a0=Math.max(2,Math.round(from)),a1=Math.min((x?W:H)-4,Math.round(to)),E=[];for(let p=a0;p<=a1;p++){let s=0,n=0;if(x)for(let y=Math.round(U);y<D;y++){const i=y*W+p;s+=g[i+1]+g[i+2]-g[i-1]-g[i-2];n++}else for(let x=Math.round(L);x<R;x++){const i=p*W+x;s+=g[i+W]+g[i+2*W]-g[i-W]-g[i-2*W];n++}E.push(Math.abs(s/(n||1)/2))}
   const top=Math.max(0,...E),need=Math.max(2,top*.42),n=E.length;for(let q=0;q<n;q++){const p=out>0?q:n-1-q;if(E[p]>=need&&E[p]>=(E[p-1]||0)&&E[p]>=(E[p+1]||0))return [a0+p,E[p]]}return [Math.min(to,Math.max(from,at)),0]};
  const l=side(x0,x0-w*.18,L,1,-1),r=side(x0+w,R,x0+w*1.18,1,1),t=side(y0,y0-h*.3,U,0,-1),b=side(y0+h,D,y0+h*1.3,0,1),v=l[1]+r[1]+t[1]*1.4+b[1]*1.4;
  if(!best||v>best.v*1.04){const cx=((l[0]+r[0])/2-W/2)/k,cy=((t[0]+b[0])/2-H/2)/k;best={v,x:q.x+cx*c0-cy*s0,y:q.y+cx*s0+cy*c0,w:(r[0]-l[0])/k,h:(b[0]-t[0])/k,a,sides:[l,r,t,b].filter(e=>e[1]).length}}}
 return best&&best.sides>1?{...q,...best}:q};
/* The print of a tag: how it looks in few numbers (light and dark in 24×12 fields, and which way the edges run in 8×4 fields). Two prints of the same
   tag are nearly equal, so a tag that was learned is known again at once, without reading. */
const PW=96,PH=48;T.print=(src,q)=>{const c=T.strip(src,q,PH,PW);const s=c&&c.width===PW?c:c?(()=>{const o=canvas(PW,PH);o.g.drawImage(c,0,0,PW,PH);return o})():canvas(PW,PH),d=s.g.getImageData(0,0,PW,PH).data,g=new Float32Array(PW*PH);for(let i=0;i<g.length;i++)g[i]=d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11;
 const out=new Float32Array(288+256);for(let y=0;y<PH;y++)for(let x=0;x<PW;x++)out[(y>>2)*24+(x>>2)]+=g[y*PW+x]/16;let m=0;for(let i=0;i<288;i++)m+=out[i]/288;let z=0;for(let i=0;i<288;i++){out[i]-=m;z+=out[i]*out[i]}z=Math.sqrt(z)||1;for(let i=0;i<288;i++)out[i]/=z;
 let t=0;for(let y=1;y<PH-1;y++)for(let x=1;x<PW-1;x++){const i=y*PW+x,a=g[i+1]-g[i-1],b=g[i+PW]-g[i-PW],n=Math.hypot(a,b);if(n<4)continue;const w=(Math.atan2(b,a)+Math.PI)/Math.PI*8%8|0,j=288+((y/12|0)*8+(x/12|0))*8+w;out[j]+=n}for(let i=288;i<544;i++)t+=out[i]*out[i];t=Math.sqrt(t)||1;for(let i=288;i<544;i++)out[i]/=t;return out};
T.same=(a,b)=>{let s=0;for(let i=0;i<a.length;i++)s+=a[i]*b[i];return s/2};   // 1 = equal
T.like=p=>{const L=T.profile.like;let s=L.b;for(let i=0;i<p.length;i++)s+=p[i]*L.w[i];return 1/(1+Math.exp(-s))};   // is it one of the owner's tags? (learned)
T.recall=p=>{let a=null,b=0;for(const k of T.profile.prints||[]){const s=T.same(p,k.p);if(!a||s>a.s){if(a&&a.key!==k.key)b=Math.max(b,a.s);a={key:k.key,s}}else if(k.key!==a.key)b=Math.max(b,s)}return a&&a.s>.93&&a.s-b>.04?a:null};
