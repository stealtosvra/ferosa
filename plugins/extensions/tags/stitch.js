/* Tag tools, worker side: puts the frames of a wall video together into one picture. OpenCV finds the same points in two frames (ORB), the best
   fitting move + turn + zoom between them is worked out, and then all frames are placed at once so that small errors do not add up.
   A placement S is [a,b,x,y]: a point (px,py) of the frame lands at (a·px − b·py + x, b·px + a·py + y). */
const at=(S,x,y)=>[S[0]*x-S[1]*y+S[2],S[1]*x+S[0]*y+S[3]];
const join=(A,B)=>[A[0]*B[0]-A[1]*B[1],A[1]*B[0]+A[0]*B[1],...at(A,B[2],B[3])];   // first B, then A
const back=S=>{const d=S[0]*S[0]+S[1]*S[1],a=S[0]/d,b=-S[1]/d;return [a,b,-(a*S[2]-b*S[3]),-(b*S[2]+a*S[3])]};
T.at=at;T.join=join;T.back=back;
T.points=(c,w=640,n=900)=>{const k=Math.min(1,w/Math.max(c.width,c.height)),s=T.toCanvas(c,k),m=cv.matFromImageData(s.g.getImageData(0,0,s.width,s.height)),g=new cv.Mat(),none=new cv.Mat(),kp=new cv.KeyPointVector(),d=new cv.Mat(),orb=new cv.ORB(n);
 cv.cvtColor(m,g,cv.COLOR_RGBA2GRAY);orb.detectAndCompute(g,none,kp,d);const N=kp.size(),p=new Float32Array(N*2);for(let i=0;i<N;i++){const q=kp.get(i).pt;p[2*i]=q.x/k;p[2*i+1]=q.y/k}
 const out={p,d:new Uint8Array(d.data),n:d.rows};[m,g,none,kp,d,orb].forEach(x=>x.delete());return out};
// the placement of frame B inside frame A from the points they share. guess: where it should be, room: how far off that may be (pixels)
T.pair=(A,B,guess,room,min=22)=>{if(A.n<30||B.n<30)return null;const a=cv.matFromArray(A.n,32,cv.CV_8U,A.d),b=cv.matFromArray(B.n,32,cv.CV_8U,B.d),bf=new cv.BFMatcher(cv.NORM_HAMMING,false),mm=new cv.DMatchVectorVector(),L=[];
 bf.knnMatch(b,a,mm,2);for(let i=0;i<mm.size();i++){const m=mm.get(i);if(m.size()>1){const x=m.get(0),y=m.get(1);if(x.distance<y.distance*.82){const p=[B.p[2*x.queryIdx],B.p[2*x.queryIdx+1],A.p[2*x.trainIdx],A.p[2*x.trainIdx+1]];if(guess){const g=at(guess,p[0],p[1]);if(Math.hypot(g[0]-p[2],g[1]-p[3])>room)continue}L.push(p)}}m.delete()}
 [a,b,bf,mm].forEach(x=>x.delete());return fit(L,4,min)};
const pick=n=>Math.random()*n|0;
function fit(L,near,min){   // the move most points agree on (RANSAC), then the best average over those points
 if(L.length<min)return null;let best=[];for(let t=0;t<260;t++){const p=L[pick(L.length)],q=L[pick(L.length)],dx=q[0]-p[0],dy=q[1]-p[1],D=dx*dx+dy*dy;if(D<900)continue;const ex=q[2]-p[2],ey=q[3]-p[3],a=(ex*dx+ey*dy)/D,b=(ey*dx-ex*dy)/D,z=Math.hypot(a,b);if(z<.7||z>1.4||Math.abs(b)>.45)continue;
  const S=[a,b,p[2]-a*p[0]+b*p[1],p[3]-b*p[0]-a*p[1]],ok=L.filter(m=>{const g=at(S,m[0],m[1]);return Math.abs(g[0]-m[2])<near&&Math.abs(g[1]-m[3])<near});if(ok.length>best.length)best=ok}
 if(best.length<min)return null;let S;for(let k=0;k<3;k++){S=mean(best);const ok=L.filter(m=>{const g=at(S,m[0],m[1]);return Math.hypot(g[0]-m[2],g[1]-m[3])<near*1.5});if(ok.length<min)break;best=ok}return {S:mean(best),n:best.length,of:L.length,pts:best}}
function mean(L){let n=L.length,mx=0,my=0,nx=0,ny=0;for(const m of L){mx+=m[0];my+=m[1];nx+=m[2];ny+=m[3]}mx/=n;my/=n;nx/=n;ny/=n;let c=0,s=0,d=0;for(const m of L){const x=m[0]-mx,y=m[1]-my,u=m[2]-nx,v=m[3]-ny;c+=x*u+y*v;s+=x*v-y*u;d+=x*x+y*y}const a=c/d,b=s/d;return [a,b,nx-a*mx+b*my,ny-b*mx-a*my]}
T.fit=fit;T.mean=mean;
/* All frames at once. n frames, first guesses P, links [{i,j,S (frame j inside frame i),pts:[[x in j,y in j,x in i,y in i]…],w}]. First every frame's zoom and turn,
   then every frame's place, each time the best average over all links. Links that do not fit with the rest (the same tag on two hooks, a wrong
   match) lose their weight step by step. */
T.place=(P,links,size)=>{const n=P.length;let cur=P.map(p=>p.slice());for(const l of links)l.k=1;
 for(let round=0;round<6;round++){
  const H=low(n),z=new Float64Array(n),t=new Float64Array(n);let sum=0;for(const l of links)if(l.S){const w=l.k*l.w,a=Math.log(Math.hypot(l.S[0],l.S[1])),b=Math.atan2(l.S[1],l.S[0]);sum+=w;H[l.i][l.i]+=w;H[l.j][l.j]+=w;H[Math.max(l.i,l.j)][Math.min(l.i,l.j)]-=w;z[l.j]+=w*a;z[l.i]-=w*a;t[l.j]+=w*b;t[l.i]-=w*b}
  const calm=.004*(sum/n||1);for(let i=0;i<n;i++)H[i][i]+=calm;const f=chol(H),u=f(z),v=f(t);   // the camera stays about as far away and level
  for(let i=0;i<n;i++){const e=Math.exp(u[i]);cur[i][0]=e*Math.cos(v[i]);cur[i][1]=e*Math.sin(v[i])}
  const G=low(n),X=new Float64Array(n),Y=new Float64Array(n);for(const l of links){const w=l.k*l.w,A=cur[l.i],B=cur[l.j];let dx=0,dy=0;for(const [x,y,a,b] of l.pts){dx+=A[0]*a-A[1]*b-B[0]*x+B[1]*y;dy+=A[1]*a+A[0]*b-B[1]*x-B[0]*y}dx/=l.pts.length;dy/=l.pts.length;
   G[l.i][l.i]+=w;G[l.j][l.j]+=w;G[Math.max(l.i,l.j)][Math.min(l.i,l.j)]-=w;X[l.j]+=w*dx;X[l.i]-=w*dx;Y[l.j]+=w*dy;Y[l.i]-=w*dy}
  for(let i=0;i<n;i++){const w=i?1e-7:1;G[i][i]+=w;X[i]+=w*(i?P[i][2]:0);Y[i]+=w*(i?P[i][3]:0)}const g=chol(G),x=g(X),y=g(Y);for(let i=0;i<n;i++){cur[i][2]=x[i];cur[i][3]=y[i]}
  for(const l of links){const e=l.pts.map(([x,y,a,b])=>{const p=at(cur[l.i],a,b),q=at(cur[l.j],x,y);return Math.hypot(p[0]-q[0],p[1]-q[1])}).sort((a,b)=>a-b);l.e=e[e.length>>1];const c=size*(round<2?.06:.025);l.k=1/(1+(l.e/c)**2)**2}}
 return cur};
const low=n=>Array.from({length:n},(_,i)=>new Float64Array(i+1));
function chol(H){const n=H.length;for(let i=0;i<n;i++){const Hi=H[i];let from=0;while(from<i&&Hi[from]===0)from++;for(let j=from;j<i;j++){const Hj=H[j];let s=Hi[j];for(let k=from;k<j;k++)s-=Hi[k]*Hj[k];Hi[j]=s/Hj[j]}let s=Hi[i];for(let k=from;k<i;k++)s-=Hi[k]*Hi[k];Hi[i]=Math.sqrt(Math.max(s,1e-12))}   // Cholesky: worked out once, used for two answers
 return r=>{const x=Float64Array.from(r);for(let i=0;i<n;i++){let s=x[i];for(let k=0;k<i;k++)s-=H[i][k]*x[k];x[i]=s/H[i][i]}for(let i=n-1;i>=0;i--){let s=x[i];for(let k=i+1;k<n;k++)s-=H[k][i]*x[k];x[i]=s/H[i][i]}return x}}
/* The picture: every spot comes from the frame that saw it best (sharp, and near its middle); the seams are soft.
   frames: [{S,w,h,sharp,blob}] → {blob,w,h,k,ox,oy}: a point (x,y) of the layout is at ((x−ox)·k, (y−oy)·k) in the picture. */
T.paint=async(frames,maxPx=16e6,maxSide=8000,step,tags=[])=>{let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;const corners=f=>[[0,0],[f.w,0],[f.w,f.h],[0,f.h]].map(([x,y])=>at(f.S,x,y));for(const f of frames)for(const [x,y] of corners(f)){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}
 const W=x1-x0,Hh=y1-y0,k=Math.min(1,maxSide/Math.max(W,Hh),Math.sqrt(maxPx/(W*Hh))),out=canvas(W*k,Hh*k),cell=Math.max(16,Math.round(Math.max(out.width,out.height)/160)),cw=Math.ceil(out.width/cell),ch=Math.ceil(out.height/cell),own=new Int16Array(cw*ch).fill(-1),val=new Float32Array(cw*ch);
 const top=frames.map(f=>f.sharp).sort((a,b)=>b-a)[frames.length>>3]||1;
 frames.forEach((f,i)=>{const B=back(f.S),q=.35+.65*Math.min(1,f.sharp/top);for(let j=0;j<ch;j++)for(let m=0;m<cw;m++){const [x,y]=at(B,(m+.5)*cell/k+x0,(j+.5)*cell/k+y0);if(x<2||y<2||x>f.w-2||y>f.h-2)continue;const e=Math.min(x/f.w,1-x/f.w,y/f.h,1-y/f.h)*2,s=q*(.12+e);if(s>val[j*cw+m]){val[j*cw+m]=s;own[j*cw+m]=i}}});
 for(let t=0;t<2;t++){const o=own.slice();for(let j=1;j<ch-1;j++)for(let m=1;m<cw-1;m++){const i=j*cw+m,c=new Map();for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const v=o[i+a*cw+b];if(v>=0)c.set(v,(c.get(v)||0)+1)}const [v,z]=[...c].sort((a,b)=>b[1]-a[1])[0]||[-1,0];if(z>5&&o[i]>=0)own[i]=v}}   // no lonely patches
 for(const t of tags){let best=-1,v=0;const r=[[-.6,-.6],[.6,-.6],[.6,.6],[-.6,.6]].map(([a,b])=>[t.x+a*t.w,t.y+b*t.h]);frames.forEach((f,i)=>{const B=back(f.S);let e=1;for(const [x,y] of r){const [a,b]=at(B,x,y);e=Math.min(e,a/f.w,1-a/f.w,b/f.h,1-b/f.h)}if(e<.004)return;const s=f.sharp/top*(.6+Math.min(.4,e*2));if(s>v){v=s;best=i}});if(best<0)continue;
  const X=v=>Math.floor((v-x0)*k/cell),Y=v=>Math.floor((v-y0)*k/cell);for(let j=Math.max(0,Y(t.y-t.h*.6));j<=Math.min(ch-1,Y(t.y+t.h*.6));j++)for(let m=Math.max(0,X(t.x-t.w*.6));m<=Math.min(cw-1,X(t.x+t.w*.6));m++)if(own[j*cw+m]>=0)own[j*cw+m]=best}   // a tag is always taken whole from one frame
 out.g.fillStyle='#1b1518';out.g.fillRect(0,0,out.width,out.height);let done=0;
 for(let i=0;i<frames.length;i++){let a=cw,b=ch,c=-1,d=-1;for(let j=0;j<ch;j++)for(let m=0;m<cw;m++)if(own[j*cw+m]===i){a=Math.min(a,m);b=Math.min(b,j);c=Math.max(c,m);d=Math.max(d,j)}step&&step(++done/frames.length);if(c<0)continue;a=Math.max(0,a-2);b=Math.max(0,b-2);c=Math.min(cw-1,c+2);d=Math.min(ch-1,d+2);
  const mw=c-a+1,mh=d-b+1,mask=canvas(mw,mh),I=mask.g.createImageData(mw,mh);for(let j=0;j<mh;j++)for(let m=0;m<mw;m++){let on=0;for(let u=-1;u<2&&!on;u++)for(let v=-1;v<2&&!on;v++){const J=j+b+u,M=m+a+v;if(J>=0&&M>=0&&J<ch&&M<cw&&own[J*cw+M]===i)on=1}I.data[(j*mw+m)*4+3]=on*255}mask.g.putImageData(I,0,0);
  const f=frames[i],pic=await createImageBitmap(f.blob),t=canvas(mw*cell,mh*cell),r=pic.width/f.w;t.g.setTransform(f.S[0]*k/r,f.S[1]*k/r,-f.S[1]*k/r,f.S[0]*k/r,(f.S[2]-x0)*k-a*cell,(f.S[3]-y0)*k-b*cell);t.g.drawImage(pic,0,0);pic.close();t.g.setTransform(1,0,0,1,0,0);t.g.globalCompositeOperation='destination-in';t.g.drawImage(mask,0,0,mw*cell,mh*cell);out.g.drawImage(t,a*cell,b*cell)}
 return {canvas:out,w:out.width,h:out.height,k,ox:x0,oy:y0}};
