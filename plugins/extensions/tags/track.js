/* Tag tools, page side: how the camera moved between two pictures, and how sharp a picture is. Small grey copies, a few milliseconds each. A movement is
   [a,b,x,y]: a point (px,py) of the new picture was at (a·px − b·py + x, b·px + a·py + y) in the old one; x and y are shares of the width. */
self.TagTrack=(()=>{
 const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;c.g=c.getContext('2d',{willReadFrequently:true});return c};let box=null;
 const half=(s,w,h)=>{const W=w>>1,H=h>>1,o=new Float32Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=2*y*w+2*x;o[y*W+x]=(s[i]+s[i+1]+s[i+w]+s[i+w+1])/4}return {g:o,w:W,h:H}};
 // a small grey copy in three sizes, with the average brightness taken out
 function small(src,sw,sh,w=160){const h=Math.max(24,Math.round(sh*w/sw));if(!box||box.width!==w||box.height!==h)box=cv(w,h);box.g.drawImage(src,0,0,w,h);const d=box.g.getImageData(0,0,w,h).data,g=new Float32Array(w*h);let m=0;for(let i=0,j=0;i<g.length;i++,j+=4)m+=g[i]=d[j]*.3+d[j+1]*.59+d[j+2]*.11;m=m/g.length||1;for(let i=0;i<g.length;i++)g[i]*=100/m;
  const p=[{g,w,h}];while(p.length<4&&p[p.length-1].w>=40&&p[p.length-1].h>=24)p.push(half(p[p.length-1].g,p[p.length-1].w,p[p.length-1].h));return {p,w,h}}
 // the move, turn and zoom that lays picture B on picture A (Lucas-Kanade, coarse to fine; things that moved by themselves count little)
 function move(A,B,guess,turns=9){let W=guess?back(guess):[1,0,0,0],err=99,part=0;   // W: from A to B, shares of the width
  for(let l=A.p.length-1;l>=0;l--){const a=A.p[l],b=B.p[l],w=a.w,h=a.h,cx=w/2,cy=h/2;
   for(let t=0;t<turns;t++){const H=new Float64Array(10),r=new Float64Array(4);let n=0,e1=0;const sig=t<2?18:9;
    for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const u=W[0]*x-W[1]*y+W[2]*w,v=W[1]*x+W[0]*y+W[3]*w;if(u<0||v<0||u>=w-1.01||v>=h-1.01)continue;const i=y*w+x,gx=(a.g[i+1]-a.g[i-1])/2,gy=(a.g[i+w]-a.g[i-w])/2,X=u|0,Y=v|0,f=u-X,q=v-Y,j=Y*w+X,z=(b.g[j]*(1-f)+b.g[j+1]*f)*(1-q)+(b.g[j+w]*(1-f)+b.g[j+w+1]*f)*q,e=z-a.g[i];n++;e1+=Math.abs(e);if(gx*gx+gy*gy<1)continue;
     const k=1/(1+(e/sig)**2),X0=x-cx,Y0=y-cy,s0=(gx*X0+gy*Y0)*.02,s1=(gy*X0-gx*Y0)*.02,k0=k*s0,k1=k*s1,k2=k*gx,k3=k*gy;H[0]+=k0*s0;H[1]+=k0*s1;H[2]+=k0*gx;H[3]+=k0*gy;H[4]+=k1*s1;H[5]+=k1*gx;H[6]+=k1*gy;H[7]+=k2*gx;H[8]+=k2*gy;H[9]+=k3*gy;r[0]+=k0*e;r[1]+=k1*e;r[2]+=k2*e;r[3]+=k3*e}
    part=n/((w-2)*(h-2));if(part<.25)return {ok:false,S:back(W)};err=e1/n;const d=solve4(H,r);if(!d)return {ok:false,S:back(W)};const da=d[0]*.02,db=d[1]*.02,D=[1+da,db,(d[2]-da*cx+db*cy)/w,(d[3]-db*cx-da*cy)/w];W=join(W,back(D));if(Math.abs(d[2])+Math.abs(d[3])<.02&&Math.abs(da)+Math.abs(db)<2e-4)break}}
  const z=Math.hypot(W[0],W[1]);return {ok:err<13&&z>.75&&z<1.33,S:back(W),err,part}}
 function solve4(h,r){const M=[[h[0],h[1],h[2],h[3],r[0]],[h[1],h[4],h[5],h[6],r[1]],[h[2],h[5],h[7],h[8],r[2]],[h[3],h[6],h[8],h[9],r[3]]];for(let i=0;i<4;i++)M[i][i]+=1e-3+M[i][i]*1e-6;
  for(let i=0;i<4;i++){let p=i;for(let j=i+1;j<4;j++)if(Math.abs(M[j][i])>Math.abs(M[p][i]))p=j;if(Math.abs(M[p][i])<1e-9)return null;[M[i],M[p]]=[M[p],M[i]];for(let j=i+1;j<4;j++){const f=M[j][i]/M[i][i];for(let k=i;k<5;k++)M[j][k]-=f*M[i][k]}}const x=[0,0,0,0];for(let i=3;i>=0;i--){let s=M[i][4];for(let k=i+1;k<4;k++)s-=M[i][k]*x[k];x[i]=s/M[i][i]}return x}
 const at=(S,x,y)=>[S[0]*x-S[1]*y+S[2],S[1]*x+S[0]*y+S[3]],join=(A,B)=>[A[0]*B[0]-A[1]*B[1],A[1]*B[0]+A[0]*B[1],...at(A,B[2],B[3])],back=S=>{const d=S[0]*S[0]+S[1]*S[1],a=S[0]/d,b=-S[1]/d;return [a,b,-(a*S[2]-b*S[3]),-(b*S[2]+a*S[3])]};
 // sharpness: how strongly neighbouring dots differ (Laplacian variance), compared with the contrast of the picture
 let big=null;function sharp(src,sw,sh,w=720){w=Math.min(w,sw);const h=Math.round(sh*w/sw);if(!big||big.width!==w||big.height!==h)big=cv(w,h);big.g.drawImage(src,0,0,w,h);const d=big.g.getImageData(0,0,w,h).data,g=new Uint8ClampedArray(w*h);for(let i=0,j=0;i<g.length;i++,j+=4)g[i]=d[j+1];
  let s=0,q=0,m=0,v=0,n=0;for(let y=1;y<h-1;y+=2)for(let x=1;x<w-1;x++){const i=y*w+x,l=4*g[i]-g[i-1]-g[i+1]-g[i-w]-g[i+w];s+=l;q+=l*l;m+=g[i];v+=g[i]*g[i];n++}s/=n;m/=n;return (q/n-s*s)/(v/n-m*m+60)}
 return {small,move,sharp,at,join,back};
})();
