/* Tag tools, worker side: learns what the owner's tags look like from a few photos with a box and the number for each tag. It learns where the number
   stands on the tag, the colours and the shape, which words are on every tag (the shop's name), how a number is written, and how a tag looks. */
const pack=f=>{const o=new Int8Array(f.length);let m=1e-9;for(const v of f)m=Math.max(m,Math.abs(v));for(let i=0;i<f.length;i++)o[i]=Math.round(f[i]/m*127);let s='';for(const v of new Uint8Array(o.buffer))s+=String.fromCharCode(v);return [+m.toPrecision(6),btoa(s)]};
const unpack=([m,s])=>{const b=atob(s),o=new Float32Array(b.length);for(let i=0;i<o.length;i++)o[i]=((b.charCodeAt(i)<<24)>>24)/127*m;return o};
T.useProfile=p=>{Object.assign(T.profile,{prefix:'#',letters:false,words:[],geo:null,aspect:0,like:null,prints:[]},p||{});if(p&&p.like)T.profile.like={w:unpack(p.like.w),b:p.like.b};if(p&&p.prints)T.profile.prints=p.prints.map(k=>({key:k.key,p:unpack(k.p)}));SHOP.near.clear();return true};
const keyOf=label=>{const s=String(label||'').trim().toUpperCase().replace(/\s+/g,''),m=s.match(/^[^0-9A-Z]*(?:FL-?)?0*(\d{1,5}(?:-\d{1,3})?)$/);return m?m[1]:s.replace(/^[^0-9A-Z]+/,'')};
T.keyOf=keyOf;
// the usual light and dark colour inside a box: the paper and the ink
function colours(src,q){const c=T.strip(src,q,48,120);if(!c)return null;const d=c.g.getImageData(0,0,c.width,c.height).data,l=[];for(let i=0;i<d.length;i+=4)l.push([d[i]*.3+d[i+1]*.59+d[i+2]*.11,d[i],d[i+1],d[i+2]]);l.sort((a,b)=>a[0]-b[0]);const at=f=>l[Math.min(l.length-1,l.length*f|0)].slice(1);return {paper:at(.7),ink:at(.03)}}
const corner=n=>[n.x-n.w/2*Math.cos(n.a)+n.h/2*Math.sin(n.a),n.y-n.w/2*Math.sin(n.a)-n.h/2*Math.cos(n.a)];
T.learn=async(m,step)=>{await T.reader();await T.cv();T.useProfile(null);const got=[],bad=[],N=m.photos.length;let done=0;
 for(const ph of m.photos){const c=T.toCanvas(ph.image);ph.image.close&&ph.image.close();const L=await T.lines(c,Math.min(1600,Math.max(960,Math.max(c.width,c.height)))),shapes=T.shapes(c),mine=[];
  for(const x of ph.boxes){const b={x:(x.b[0]+x.b[2])/2*c.width,y:(x.b[1]+x.b[3])/2*c.height,w:(x.b[2]-x.b[0])*c.width,h:(x.b[3]-x.b[1])*c.height,a:0},key=keyOf(x.label),here=L.filter(l=>T.inside(b,l.x,l.y,l.h*.5));let num=null,seen='';
   for(const l of here.filter(l=>l.w<l.h*7).sort((p,q)=>(p.y-q.y)+(p.x-q.x)*.3)){const r=await T.read(c,l,{room:.25});if(!seen)seen=r.t;if(T.ids(r.t).some(([k])=>k===key)||keyOf(r.t)===key){num=l;seen=r.t;break}}
   const raw=num;if(num)num=T.tight(c,num);const whole=!num||b.w*b.h>num.w*num.h*3.2;let box=b,geo=null;
   if(num){const A=around(num,L.filter(l=>l!==raw));
    if(!whole){const s=shapes.filter(s=>T.inside(s,num.x,num.y,-num.h*.3)&&s.w*s.h>num.w*num.h*3.5&&s.w*s.h<num.w*num.h*45&&s.w>num.w*1.5).sort((p,q)=>q.p-p.p)[0];box=T.snap(c,s||T.tagBox(num,A.a,GEO),A.all)}else box={...b,a:A.a}
    {const [x0,y0]=corner(num),co=Math.cos(box.a),si=Math.sin(box.a),dx=box.x-x0,dy=box.y-y0,u=(dx*co+dy*si)/num.h,v=(dy*co-dx*si)/num.h;geo=[u-box.w/2/num.h,v-box.h/2/num.h,u+box.w/2/num.h,v+box.h/2/num.h]}}
   const words=[];for(const l of L.filter(l=>l!==raw&&T.inside(box,l.x,l.y,l.h*.3)).slice(0,6)){const r=await T.read(c,l);if(r.c>.6)words.push(r.t)}
   const o={key,label:x.label,box,whole,W:c.width,H:c.height,num,geo,read:seen,words,ok:!!num,...(colours(c,box)||{})};o.print=T.print(c,box);mine.push(o);got.push(o)}
  // for "is it a tag?": the tags a little moved, turned and resized, against other places of the same photo
  const good=mine.map(o=>o.box),r=()=>Math.random()*2-1;for(const q of good)for(let i=0;i<24;i++)bad.push([1,T.print(c,{x:q.x+r()*q.w*.05,y:q.y+r()*q.h*.07,w:q.w*(1+r()*.09),h:q.h*(1+r()*.09),a:q.a+r()*.06})]);
  const near=shapes.concat(L.filter(l=>l.w>l.h*3)).filter(s=>!good.some(g=>T.overlap(s,g)>.45)).slice(0,30);for(const s of near)bad.push([0,T.print(c,s)]);const g=good[0]||{w:c.width*.3,h:c.height*.1};
  for(let i=0;i<70;i++){const q={x:Math.random()*c.width,y:Math.random()*c.height,w:g.w*(.6+Math.random()),h:g.h*(.6+Math.random()),a:r()*.2};if(!good.some(o=>T.overlap(q,o)>.4))bad.push([0,T.print(c,q)])}
  step(++done/(N+1))}
 const mid=l=>{const s=l.slice().sort((a,b)=>a-b);return s.length?s[s.length>>1]:null},P={prefix:'',letters:false,words:[],geo:null,n:got.length,at:Date.now()},sure=got.filter(o=>o.geo),big=got.filter(o=>o.ok);
 if(got.length){const hash=got.filter(o=>/#/.test(o.label)||/^\W{0,1}#/.test(o.read)||/^[^0-9A-Za-z]\d/.test(o.read)).length;P.prefix=hash*2>=got.length?'#':'';P.letters=got.some(o=>/^[A-Z]{1,4}-?\d/.test(o.key));}
 if(sure.length){P.geo=[0,1,2,3].map(i=>+mid(sure.map(o=>o.geo[i])).toFixed(2));P.aspect=+mid(sure.map(o=>o.box.w/o.box.h)).toFixed(2);for(const k of ['paper','ink'])P[k]=[0,1,2].map(i=>mid(sure.filter(o=>o[k]).map(o=>o[k][i])))}
 const count=new Map();for(const o of got)for(const w of new Set(words(o.words.join(' '))))count.set(w,(count.get(w)||0)+1);for(const [w,n] of count)if(!NOISE.has(w)&&!/\d/.test(w)&&w.length>3&&got.length>1&&n>=Math.max(2,got.length*.6)&&(!SHOP.words.has(w)||SHOP.words.get(w).length<3))P.words.push(w);
 if(sure.length){const like=teach(bad);P.like={w:pack(like.w),b:+like.b.toFixed(4)};P.right=like.right;P.prints=sure.map(o=>({key:o.key,p:pack(o.print)}))}
 T.useProfile(P);step(1);return {profile:P,samples:got.map(o=>({key:o.key,label:o.label,read:o.read,ok:o.ok,box:o.box,grown:!o.whole&&o.ok,W:o.W,H:o.H,words:o.words,known:!!T.known(o.key),no:T.known(o.key)?T.noOf(T.known(o.key)):T.no(o.key)}))}};
// a straight dividing line between tags and everything else (logistic regression)
function teach(S){const n=S[0][1].length,w=new Float32Array(n),pos=S.filter(s=>s[0]).length||1,neg=S.length-pos||1;let b=0,right=0;for(let e=0;e<140;e++){const lr=.9/(1+e*.02);for(let i=S.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[S[i],S[j]]=[S[j],S[i]]}
  for(const [y,x] of S){let s=b;for(let i=0;i<n;i++)s+=w[i]*x[i];const g=(y-1/(1+Math.exp(-s)))*(y?S.length/pos/2:S.length/neg/2)*lr*.12;for(let i=0;i<n;i++)w[i]+=g*x[i]-w[i]*lr*2e-5;b+=g}}
 for(const [y,x] of S){let s=b;for(let i=0;i<n;i++)s+=w[i]*x[i];if((s>0)===!!y)right++}return {w,b,right:right/S.length}}
