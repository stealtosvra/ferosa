/* Tag tools, worker side: finds the lines of text in a picture and reads them, on this device. Two small PaddleOCR networks (Apache-2.0,
   models/LICENSE.txt) run with ONNX Runtime. A line is {x,y,w,h,a,s}: middle, size and angle in the picture, and how sure it is that it is text. */
const canvas=(w,h)=>{const c=new OffscreenCanvas(Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));c.g=c.getContext('2d',{willReadFrequently:true});c.g.imageSmoothingQuality='high';return c};
T.canvas=canvas;
T.toCanvas=(src,k=1)=>{const c=canvas(src.width*k,src.height*k);c.g.drawImage(src,0,0,c.width,c.height);return c};
T.reader=()=>once('reader',async()=>{const o=await T.ort(T.wantGpu&&await T.gpuCan()),step=bar(['find.onnx','read.onnx','read.txt'],'reader'),[f,r,t]=await Promise.all(['find.onnx','read.onnx','read.txt'].map(n=>T.file(n,step)));
 const opt={executionProviders:['wasm'],graphOptimizationLevel:'all'},find=await o.InferenceSession.create(f,opt),read=await o.InferenceSession.create(r,opt);
 const chars=new TextDecoder().decode(t).split('\n');chars[chars.length-1]=' ';return {find,read,chars}});
// picture → network input: blue, green, red planes
function planes(c,W,H,mean,dev,out){const d=c.g.getImageData(0,0,W,H).data,n=W*H,t=[0,1,2].map(k=>{const m=new Float32Array(256);for(let v=0;v<256;v++)m[v]=(v/255-mean[k])/dev[k];return m});for(let i=0,j=0;i<n;i++,j+=4){out[i]=t[0][d[j+2]];out[n+i]=t[1][d[j+1]];out[2*n+i]=t[2][d[j]]}return out}
// smallest slanted rectangle around a blob, from the outermost points of its rows
function slanted(pts){pts.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const half=l=>{const h=[];for(const p of l){while(h.length>1&&(h[h.length-1][0]-h[h.length-2][0])*(p[1]-h[h.length-2][1])-(h[h.length-1][1]-h[h.length-2][1])*(p[0]-h[h.length-2][0])<=0)h.pop();h.push(p)}h.pop();return h};
 const hull=[...half(pts),...half(pts.slice().reverse())];let best=null;
 for(let i=0;i<hull.length;i++){const p=hull[i],q=hull[(i+1)%hull.length],l=Math.hypot(q[0]-p[0],q[1]-p[1]);if(l<1e-6)continue;const c=(q[0]-p[0])/l,s=(q[1]-p[1])/l;let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;
  for(const [x,y] of hull){const u=x*c+y*s,v=y*c-x*s;if(u<u0)u0=u;if(u>u1)u1=u;if(v<v0)v0=v;if(v>v1)v1=v}
  const area=(u1-u0+1)*(v1-v0+1);if(!best||area<best.area){const U=(u0+u1)/2,V=(v0+v1)/2;best={area,x:U*c-V*s,y:U*s+V*c,w:u1-u0+1,h:v1-v0+1,a:Math.atan2(s,c)}}}
 if(!best)return null;while(best.a>Math.PI/4){best.a-=Math.PI/2;[best.w,best.h]=[best.h,best.w]}while(best.a<=-Math.PI/4){best.a+=Math.PI/2;[best.w,best.h]=[best.h,best.w]}return best}
function blobs(p,W,H,on,sure){const seen=new Uint8Array(W*H),stack=new Int32Array(W*H),lo=new Int32Array(H),hi=new Int32Array(H),out=[];
 for(let i=0;i<W*H;i++){if(seen[i]||p[i]<=on)continue;let n=0,sp=0,sum=0,y0=H,y1=-1;stack[sp++]=i;seen[i]=1;
  while(sp){const j=stack[--sp],y=j/W|0,x=j-y*W;n++;sum+=p[j];while(y1<y0||y<y0||y>y1){if(y1<y0){y0=y1=y;lo[y]=hi[y]=x}else if(y<y0){y0--;lo[y0]=1e9;hi[y0]=-1}else{y1++;lo[y1]=1e9;hi[y1]=-1}}
   if(x<lo[y])lo[y]=x;if(x>hi[y])hi[y]=x;
   if(x>0&&!seen[j-1]&&p[j-1]>on){seen[j-1]=1;stack[sp++]=j-1}if(x<W-1&&!seen[j+1]&&p[j+1]>on){seen[j+1]=1;stack[sp++]=j+1}if(y>0&&!seen[j-W]&&p[j-W]>on){seen[j-W]=1;stack[sp++]=j-W}if(y<H-1&&!seen[j+W]&&p[j+W]>on){seen[j+W]=1;stack[sp++]=j+W}}
  if(n<10||sum/n<sure)continue;const pts=[];for(let y=y0;y<=y1;y++)if(hi[y]>=0){pts.push([lo[y],y]);if(hi[y]>lo[y])pts.push([hi[y],y])}
  const r=slanted(pts);if(!r||Math.min(r.w,r.h)<2.2)continue;const d=r.w*r.h*1.6/(r.w+r.h);out.push({...r,w:r.w+d,h:r.h+d,s:sum/n})}   // the network draws the core of a line: grow it to the whole letters
 return out}
let findBox=null;
T.lines=async(src,side,{on=.3,sure=.5}={})=>{const {find}=await T.reader(),k=Math.min(2.5,side/Math.max(src.width,src.height)),W=Math.max(32,Math.round(src.width*k/32)*32),H=Math.max(32,Math.round(src.height*k/32)*32);
 if(!findBox||findBox.width!==W||findBox.height!==H){findBox=canvas(W,H);findBox.buf=new Float32Array(3*W*H)}findBox.g.drawImage(src,0,0,W,H);
 const res=await find.run({[find.inputNames[0]]:new ort.Tensor('float32',planes(findBox,W,H,[.485,.456,.406],[.229,.224,.225],findBox.buf),[1,3,H,W])}),p=res[find.outputNames[0]].data;
 const fx=src.width/W,fy=src.height/H;return blobs(p,W,H,on,sure).map(r=>({x:(r.x+.5)*fx,y:(r.y+.5)*fy,w:r.w*fx,h:r.h*fy,a:r.a,s:r.s}))};
// a line cut out of the picture and laid straight, h pixels high
T.strip=(src,q,h=48,maxW=640,room=0)=>{const qw=q.w+room*q.h,w=Math.min(maxW,Math.max(16,Math.round(qw/q.h*h))),c=canvas(w,h),g=c.g,r=Math.hypot(qw,q.h)/2+2,x=Math.max(0,q.x-r),y=Math.max(0,q.y-r),X=Math.min(src.width,q.x+r),Y=Math.min(src.height,q.y+r);
 if(X-x<2||Y-y<2)return null;g.translate(w/2,h/2);g.scale(w/qw,h/q.h);g.rotate(-q.a);g.translate(-q.x,-q.y);g.drawImage(src,x,y,X-x,Y-y,x,y,X-x,Y-y);g.setTransform(1,0,0,1,0,0);return c};
// reads one straight strip → {t: text, c: how sure (0..1), at: where each letter begins (share of the strip), p: what the network thought at every step, for T.likely}
T.readStrip=async c=>{const {read,chars}=await T.reader(),H=48,W=Math.max(48,Math.ceil((c.width+6)/16)*16),b=canvas(W,H);b.g.fillStyle='#808080';b.g.fillRect(0,0,W,H);b.g.drawImage(c,0,0,c.width*H/c.height,H);
 const o=(await read.run({[read.inputNames[0]]:new ort.Tensor('float32',planes(b,W,H,[.5,.5,.5],[.5,.5,.5],new Float32Array(3*W*H)),[1,3,H,W])}))[read.outputNames[0]],N=o.dims[2],S=o.dims[1],p=o.data;let t='',c1=0,n=0,last=0;const at=[],one=W/S/(c.width*H/c.height);
 for(let s=0;s<S;s++){let m=0,v=-1;for(let k=0;k<N;k++){const q=p[s*N+k];if(q>v){v=q;m=k}}if(m&&m!==last){t+=chars[m]||'';if(t.trim())at.push(s*one);c1+=v;n++}last=m}return {t:t.trim(),at,one,c:n?c1/n:0,p,S,N}};
T.read=async(src,q,o={})=>{const c=T.strip(src,q,48,o.maxW||640,o.room||0);return c?T.readStrip(o.clean?T.clean(c):c):{t:'',c:0}};
// how well a given text fits what was seen (log, per letter): adds up every way the network could have spelled it
T.likely=async(r,text)=>{if(!r||!r.p)return -99;const {chars}=await T.reader(),ix=[...text].map(ch=>chars.indexOf(ch));if(ix.some(i=>i<1))return -99;const L=ix.length*2+1,lab=i=>i%2?ix[i>>1]:0,P=(s,i)=>Math.max(1e-7,r.p[s*r.N+lab(i)]);let a=new Float64Array(L),z=0;a[0]=P(0,0);if(L>1)a[1]=P(0,1);
 for(let s=1;s<r.S;s++){const b=new Float64Array(L);let m=0;for(let i=0;i<L;i++){let v=a[i]+(i?a[i-1]:0);if(i>1&&i%2&&ix[i>>1]!==ix[(i>>1)-1])v+=a[i-2];b[i]=v*P(s,i);if(b[i]>m)m=b[i]}if(!(m>0))return -99;for(let i=0;i<L;i++)b[i]/=m;z+=Math.log(m);a=b}
 return (z+Math.log(Math.max(1e-300,a[L-1]+(L>1?a[L-2]:0))))/ix.length};
// for hard strips: grey, more contrast tile by tile (CLAHE), twice as large and a little sharper
T.clean=c=>{const w=c.width,h=c.height,d=c.g.getImageData(0,0,w,h),g=new Uint8Array(w*h);for(let i=0;i<g.length;i++)g[i]=d.data[i*4]*.299+d.data[i*4+1]*.587+d.data[i*4+2]*.114;const e=clahe(g,w,h,Math.max(1,Math.round(w/h)),1,3);
 for(let i=0;i<e.length;i++)d.data[i*4]=d.data[i*4+1]=d.data[i*4+2]=e[i];const o=canvas(w,h);o.g.putImageData(d,0,0);return T.toCanvas(o,2)};
function clahe(g,w,h,nx,ny,limit){const tw=w/nx,th=h/ny,maps=[];
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const x0=i*tw|0,x1=(i+1)*tw|0,y0=j*th|0,y1=(j+1)*th|0,H=new Float32Array(256);for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)H[g[y*w+x]]++;
  const n=(x1-x0)*(y1-y0)||1,cap=limit*n/256;let more=0;for(let v=0;v<256;v++)if(H[v]>cap){more+=H[v]-cap;H[v]=cap}const m=new Uint8Array(256);let s=0;for(let v=0;v<256;v++){s+=H[v]+more/256;m[v]=Math.min(255,s/n*255)}maps.push(m)}
 const o=new Uint8Array(w*h);for(let y=0;y<h;y++){const fy=Math.min(ny-1,Math.max(0,y/th-.5)),j=fy|0,b=fy-j,J=Math.min(ny-1,j+1);for(let x=0;x<w;x++){const fx=Math.min(nx-1,Math.max(0,x/tw-.5)),i=fx|0,a=fx-i,I=Math.min(nx-1,i+1),v=g[y*w+x];o[y*w+x]=(maps[j*nx+i][v]*(1-a)+maps[j*nx+I][v]*a)*(1-b)+(maps[J*nx+i][v]*(1-a)+maps[J*nx+I][v]*a)*b}}return o}
T.clahe=clahe;
