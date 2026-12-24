/* Tag tools, worker side: a closer look, and lines of letters without a network.
   T.closer: tag shaped places (from the owner's own detector) are laid side by side on one sheet, each as large as if the camera were close, and the text
   finder looks at the sheet once. So a tag that is only a small white patch in the whole picture is still read, for the price of one look. */
T.closer=async(src,Q,o)=>{const F=320,r=Q.map(q=>q.h/q.w).sort((a,b)=>a-b),H=Math.round(F*Math.min(.9,Math.max(.4,r[r.length>>1]*1.12))/8)*8,cols=Q.length>1?2:1,sheet=canvas(F*cols,H*Math.ceil(Q.length/cols)),g=sheet.g,out=[];g.fillStyle='#808080';g.fillRect(0,0,sheet.width,sheet.height);
 const F1=Q.map((q,i)=>{const x=(i%cols+.5)*F,y=(Math.floor(i/cols)+.5)*H,k=Math.min(4,F*.92/q.w,H*.88/q.h),R=Math.hypot(q.w,q.h)*.62+4,X=Math.max(0,q.x-R),Y=Math.max(0,q.y-R),W=Math.min(src.width,q.x+R)-X,h=Math.min(src.height,q.y+R)-Y;if(W<2||h<2)return null;
  g.save();g.beginPath();g.rect(x-F/2+2,y-H/2+2,F-4,H-4);g.clip();g.translate(x,y);g.scale(k,k);g.rotate(-q.a);g.translate(-q.x,-q.y);g.drawImage(src,X,Y,W,h,X,Y,W,h);g.restore();return {q,x,y,k}});
 for(const l of await T.lines(sheet,Math.max(sheet.width,sheet.height),o)){const f=F1.find(f=>f&&Math.abs(l.x-f.x)<F/2&&Math.abs(l.y-f.y)<H/2);if(!f||l.x-l.w/2<f.x-F/2+1||l.x+l.w/2>f.x+F/2-1)continue;const x=(l.x-f.x)/f.k,y=(l.y-f.y)/f.k,c=Math.cos(f.q.a),s=Math.sin(f.q.a);out.push({...l,x:f.q.x+x*c-y*s,y:f.q.y+x*s+y*c,w:l.w/f.k,h:l.h/f.k,a:l.a+f.q.a})}
 return out};
// an upright box around a slanted tag → the slanted tag itself
T.lean=(q,a)=>{const c=Math.cos(a),s=Math.abs(Math.sin(a)),d=c*c-s*s;if(q.a||s<.02||d<.5)return q;const w=(q.w*c-q.h*s)/d,h=(q.h*c-q.w*s)/d;return w>q.w*.5&&h>q.h*.4?{...q,w,h,a}:q};
/* Lines of letters with OpenCV alone, for a device on which the networks do not run: thin dark marks on something lighter (letters), joined to rows, in
   three sizes. Rows of beads or holes are sorted out by how evenly the marks fill the row, and because a tag always has several rows. */
T.ink=(src,side=1280)=>{const k=Math.min(1,side/Math.max(src.width,src.height)),s=T.toCanvas(src,k),m=cv.matFromImageData(s.g.getImageData(0,0,s.width,s.height)),g=new cv.Mat(),b=new cv.Mat(),e=new cv.Mat(),found=[],el=(w,h)=>cv.getStructuringElement(cv.MORPH_RECT,new cv.Size(Math.max(1,Math.round(w))|1,Math.max(1,Math.round(h))|1));cv.cvtColor(m,g,cv.COLOR_RGBA2GRAY);
 for(const lh of [10,17,29]){const a=el(lh*.55,lh*.55),j=el(lh*.85,1),n=el(1,lh*.22);cv.morphologyEx(g,b,cv.MORPH_BLACKHAT,a);cv.adaptiveThreshold(b,e,255,cv.ADAPTIVE_THRESH_MEAN_C,cv.THRESH_BINARY,Math.round(lh*5)|1,-Math.max(9,cv.mean(b)[0]*1.2));const marks=new cv.Mat();e.copyTo(marks);   // clone() of this build shares its data
  cv.morphologyEx(e,e,cv.MORPH_CLOSE,j);cv.morphologyEx(e,e,cv.MORPH_OPEN,n);
  const c=new cv.MatVector(),h=new cv.Mat();cv.findContours(e,c,h,cv.RETR_EXTERNAL,cv.CHAIN_APPROX_SIMPLE);const d=marks.data,W=marks.cols;
  for(let i=0;i<c.size();i++){const q=c.get(i),r=cv.boundingRect(q);if(r.width<lh*1.1||r.height<lh*.5||r.height>lh*2.6||r.width>lh*22){q.delete();continue}const t=cv.minAreaRect(q);q.delete();let w=t.size.width,hh=t.size.height,z=t.angle*Math.PI/180;while(z>Math.PI/4){z-=Math.PI/2;[w,hh]=[hh,w]}while(z<=-Math.PI/4){z+=Math.PI/2;[w,hh]=[hh,w]}
   if(hh<lh*.5||hh>lh*1.5||w<hh*1.25||Math.abs(z)>.5)continue;let on=0,up=0,was=0;const y=Math.round(t.center.y);for(let v=r.y;v<r.y+r.height;v++)for(let x=r.x;x<r.x+r.width;x++)if(d[v*W+x])on++;for(let x=r.x;x<r.x+r.width;x++){const v=Math.round(y+(x-t.center.x)*Math.tan(z)),p=v>=0&&v<marks.rows&&d[v*W+x]?1:0;if(p&&!was)up++;was=p}
   const full=on/(w*hh),beat=up*hh/w;if(full<.18||full>1.05||beat<.3||beat>4)continue;found.push({x:t.center.x/k,y:t.center.y/k,w:(w+hh*.35)/k,h:hh*1.32/k,a:z,s:.6,f:full})}   // beat: how often ink begins along the middle of the row, per height
  [marks,h,a,j,n].forEach(x=>x.delete());c.delete()}
 [m,g,b,e].forEach(x=>x.delete());const L=[];for(const q of found.sort((a,b)=>b.w*b.h-a.w*a.h))if(!L.some(o=>T.overlap(q,o)>.35||T.within(o,q.x,q.y)&&o.h<q.h*1.9))L.push(q);
 // a tag has several rows close together: a row all alone is a pattern on the goods
 return L.filter(q=>L.some(o=>o!==q&&o.h>q.h*.5&&o.h<q.h*2&&Math.abs(o.y-q.y)>q.h*.5&&Math.abs(o.y-q.y)<q.h*3.4&&Math.abs(o.x-q.x)<(o.w+q.w)*.5+q.h*2&&Math.abs(o.a-q.a)<.12))};
T.within=(o,x,y)=>{const c=Math.cos(o.a),s=Math.sin(o.a),dx=x-o.x,dy=y-o.y;return Math.abs(dx*c+dy*s)<o.w/2&&Math.abs(dy*c-dx*s)<o.h/2};
