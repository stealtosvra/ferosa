/* Tag tools, worker side: from lines of text to whole tags. A tag is a number line with the other lines around it, laid out the way the owner's
   tags are (T.profile.geo: left, top, right and bottom edge of the tag, counted in line heights from the top left corner of the number). */
const GEO=[-.75,-1.4,8.2,2.85];
T.geo=()=>T.profile.geo||GEO;
const place=(n,a,x,y)=>{const c=Math.cos(a),s=Math.sin(a),ox=n.x-n.w/2*Math.cos(n.a)+n.h/2*Math.sin(n.a),oy=n.y-n.w/2*Math.sin(n.a)-n.h/2*Math.cos(n.a),dx=x-ox,dy=y-oy;return [(dx*c+dy*s)/n.h,(dy*c-dx*s)/n.h]};   // a point, seen from the number line
T.tagBox=(n,a,g=T.geo())=>{const c=Math.cos(a),s=Math.sin(a),ox=n.x-n.w/2*Math.cos(n.a)+n.h/2*Math.sin(n.a),oy=n.y-n.w/2*Math.sin(n.a)-n.h/2*Math.cos(n.a),u=(g[0]+g[2])/2*n.h,v=(g[1]+g[3])/2*n.h;return {x:ox+u*c-v*s,y:oy+u*s+v*c,w:(g[2]-g[0])*n.h,h:(g[3]-g[1])*n.h,a}};
const inside=(b,x,y,m=0)=>{const c=Math.cos(b.a),s=Math.sin(b.a),dx=x-b.x,dy=y-b.y;return Math.abs(dx*c+dy*s)<b.w/2+m&&Math.abs(dy*c-dx*s)<b.h/2+m};
T.inside=inside;
const overlap=(a,b)=>{const w=Math.min(a.x+a.w/2,b.x+b.w/2)-Math.max(a.x-a.w/2,b.x-b.w/2),h=Math.min(a.y+a.h/2,b.y+b.h/2)-Math.max(a.y-a.h/2,b.y-b.h/2);return w>0&&h>0?w*h/Math.min(a.w*a.h,b.w*b.h):0};
T.overlap=overlap;
// pieces of one printed line (a blurred picture tears lines apart) become one line again, top to bottom
const whole=(L,a)=>{const rows=[];for(const o of L){const r=rows.find(r=>Math.abs(r[0].p[1]-o.p[1])<.5);r?r.push(o):rows.push([o])}
 return rows.map(r=>{if(r.length<2)return r[0].l;const c=Math.cos(a),s=Math.sin(a);let u0=1e9,u1=-1e9,v=0,h=0;for(const {l} of r){const u=l.x*c+l.y*s;u0=Math.min(u0,u-l.w/2);u1=Math.max(u1,u+l.w/2);v+=(l.y*c-l.x*s)/r.length;h=Math.max(h,l.h)}const u=(u0+u1)/2;return {x:u*c-v*s,y:u*s+v*c,w:u1-u0,h,a,s:r[0].l.s,...(r[0].l.text!=null?{text:r.sort((x,y)=>x.p[0]-y.p[0]).map(o=>o.l.text).join(' '),conf:Math.min(...r.map(o=>o.l.conf))}:{})}})};
// the lines that belong to the tag of number line n: the name lines below it (top to bottom) and the slant they share
const around=(n,L)=>{const g=T.geo(),near=L.filter(l=>{if(l===n)return false;const [u,v]=place(n,Math.abs(n.a)<.3?n.a:0,l.x,l.y);return u>g[0]-.5&&u<g[2]+.5&&v>g[1]-.6&&v<g[3]+1.6&&l.h<n.h*2.4&&l.h>n.h*.45});
 const long=near.filter(l=>l.w>l.h*3.2).sort((a,b)=>b.w-a.w)[0],a=long?long.a:n.w>n.h*2.2?n.a:0,names=near.map(l=>({l,p:place(n,a,l.x,l.y)})).filter(o=>o.p[1]>.95&&o.p[1]<g[3]+.7).sort((x,y)=>x.p[1]-y.p[1]||x.p[0]-y.p[0]);return {near,names:whole(names,a),a,all:near.map(l=>({l,p:place(n,a,l.x,l.y)})).filter(o=>o.p[1]>-1.7&&o.p[1]<3.4&&o.p[0]<g[2]).map(o=>o.l).concat(n)}};
/* The number exactly as high and long as its ink. The finder draws its lines more generously the smaller the letters are (up to twice as high), but the ink is
   the same at every size: everything that is measured from the number (the edge of the tag, the words around it) uses this one. */
T.tight=(src,l)=>{const H=56,z=1.24,c=T.strip(src,{...l,h:l.h*z},H,420,.1);if(!c||c.width<20)return l;const W=c.width,d=c.g.getImageData(0,0,W,H).data,at=(x,y)=>d[(y*W+x)*4]*.3+d[(y*W+x)*4+1]*.59+d[(y*W+x)*4+2]*.11,e=new Float32Array(H),f=new Float32Array(H);for(let y=0;y<H;y++)for(let x=2;x<W;x++)e[y]+=Math.abs(at(x,y)-at(x-2,y));for(let y=0;y<H;y++)f[y]=(e[Math.max(0,y-1)]+e[y]+e[Math.min(H-1,y+1)])/3;
 let m=H>>1,top=0,low=1e9;for(let y=0;y<H;y++){if(y>H*.28&&y<H*.72&&f[y]>top){top=f[y];m=y}low=Math.min(low,f[y])}const on=low+(top-low)*.4;let a=m,b=m;while(a>0&&f[a-1]>on)a--;while(b<H-1&&f[b+1]>on)b++;
 const v=[];let dark=255,pale=0;for(let x=0;x<W;x++){let s=255;for(let y=a;y<=b;y++)s=Math.min(s,at(x,y));v.push(s);dark=Math.min(dark,s);pale=Math.max(pale,s)}const cut=pale-(pale-dark)*.45;let L=0,R=W-1;while(L<R&&v[L]>cut)L++;while(R>L&&v[R]>cut)R--;
 const k=l.h*z/H,q=(l.w+.1*l.h*z)/W,ink=(b-a+1)*k;if(ink<l.h*.25||ink>l.h*1.1||(R-L)*q<ink*.4)return l;const u=((L+R+1)/2-W/2)*q,w=((a+b+1)/2-H/2)*k,co=Math.cos(l.a),si=Math.sin(l.a);return {...l,x:l.x+u*co-w*si,y:l.y+u*si+w*co,w:(R-L+1)*q+ink*.67,h:ink*1.67}};
// number and shop name found as one line ("#1720 ferosah"): only the number, from where its last digit ends. null: the line is no such pair ("2 Gold Plated" is a name)
T.trim=(l,r)=>{const m=r.at&&r.t.match(/^[^0-9A-Za-z#]{0,2}#*\s*[0-9OQDIL|!ZSBG]{1,5}(?:\s?-\s?\d{1,3})?(?=\s*[A-Za-z]{3})/);if(!m||!T.ids(m[0]).length||!/#/.test(m[0])&&!T.profile.words.some(w=>r.t.toLowerCase().endsWith(w)))return null;const full=l.w+.25*l.h,k=m[0].trim(),x0=(r.at[0]-r.one*.6)*full,x1=(r.at[k.length-1]+r.one*2.4)*full,w=Math.min(l.w,x1-x0),h=Math.min(l.h,w/(.35+.5*k.length));
 const u=(x0+x1)/2-full/2,v=(l.h-h)/2*.86,c=Math.cos(l.a),s=Math.sin(l.a);const cut=Math.min(r.S||0,Math.round(r.at[k.length-1]/r.one)+2);
 return {...l,x:l.x+u*c-v*s,y:l.y+u*s+v*c,w,h,a:0,part:l,text:undefined,r:{...r,t:k,S:cut,p:r.p&&r.p.subarray(0,cut*r.N)}}};
// two or three rows found as one block → the rows: cut where hardly anything changes from left to right
T.rows=(src,l)=>{const H=72,c=T.strip(src,l,H,560,0);if(!c||c.width<40)return [l];const W=c.width,d=c.g.getImageData(0,0,W,H).data,e=new Float32Array(H),f=new Float32Array(H);for(let y=0;y<H;y++)for(let x=2;x<W;x++)e[y]+=Math.abs(d[(y*W+x)*4+1]-d[(y*W+x-2)*4+1]);for(let y=0;y<H;y++)f[y]=(e[Math.max(0,y-1)]+e[y]+e[Math.min(H-1,y+1)])/3;
 const top=Math.max(...f),low=Math.min(...f),on=low+(top-low)*.38,runs=[];for(let y=0,a=-1;y<=H;y++){const o=y<H&&f[y]>on;if(o&&a<0)a=y;if(!o&&a>=0){if(y-a>H*.1)runs.push([a,y]);a=-1}}if(runs.length<2||runs.length>3)return [l];
 const s=Math.sin(l.a),k=Math.cos(l.a);return runs.map(([a,b])=>{const v=((a+b)/2/H-.5)*l.h;return {...l,x:l.x-v*s,y:l.y+v*k,h:(b-a)/H*l.h*1.5}})};
// are there really words? (rows of holes or beads can look like lines of text from far)
T.wordy=async(src,L)=>{for(const l of L||[]){const r=await T.read(src,l);if(r.c>.6&&/[A-Za-z]{3}/.test(r.t))return true}return false};
/* src: canvas. side: how large the finder looks at it. known(x,y): the tag already known at this place, or null: with .done it is not read again,
   else only its number. names: when to read the words too: 'doubt' (number not sure), 'new' (also the first time), 'all' or 'none'. budget: how many lines may be read.
   places: what the owner's own detector saw (by itself, if one is loaded). quick: a look for the live camera, never sent to a server. A tag with .exact has the edge of its paper. */
T.tags=async(src,{side=960,known,names='doubt',budget=999,places,quick=false,loose=false}={})=>{if(places===undefined)places=T.yolo?await T.boxes(src):null;
 const tags=[],read=new Map(),o1={quick};let L=[],short=[],left=budget;const inner=l=>l.x-l.w/2>l.h*.12&&l.x+l.w/2<src.width-l.h*.12&&l.y-l.h/2>l.h*.12&&l.y+l.h/2<src.height-l.h*.12;
 const see=async(l,o)=>{if(read.has(l))return read.get(l);if(left--<1)return null;const r=await T.read(src,l,o);read.set(l,r);return r};
 // the shop's name stands to the right of the number at about the same height, the other words stand under it: look at the number first
 const second=l=>short.some(o=>{if(o===l||o.h<l.h*.45||o.h>l.h*1.7)return false;const [u,v]=place(l,Math.abs(l.a)<.3?l.a:0,o.x,o.y);return u<-.15&&u>-8.5&&Math.abs(v-.5)<1.5||o.w<l.w*.95&&o.y<l.y-l.h*.25&&l.y-o.y<l.h*2&&Math.abs(o.x-l.x)<l.w*.6});
 const next=(t,l)=>{if(!loose||T.profile.geo||!t.ink)return false;const [u,v]=place(t.ink,t.box.a,l.x,l.y);return u>t.ink.w/t.ink.h+1.5&&v>-.6&&v<1.4};   // loose (photos to learn from): as long as no layout is learned, a second number beside the first may belong to the next tag
 const take=async(l,had)=>{if(tags.some(t=>inside(t.box,l.x,l.y,-l.h*.2)&&!next(t,l)))return;const n0=T.tight(src,l),A=around(n0,L.filter(o=>o!==l&&o!==l.part));if(l.part)l.a=n0.a=A.a;else if(A.names.length===0&&L.some(o=>o!==l&&Math.abs(o.x-l.x)<(o.w+l.w)*.4&&o.y<l.y&&l.y-o.y<l.h*2.2&&o.w<o.h*6))return;   // a last name line, not a number
  const box=T.tagBox(n0,A.a),was=known&&known(box.x,box.y,box);if(was&&was.off)return;if(was&&was.done){tags.push({box,num:l,ink:n0,kept:true,key:was.key,no:was.no,pid:was.pid,sure:was.sure,fit:was.fit});return}
  let r=had||await see(l,{room:.25});if(!r)return;const n=!l.part&&T.trim(l,r);if(n)return take(n,n.r);let ids=T.ids(r.t);if(!ids.length&&r.t.length<8&&/\d/.test(r.t)){const q=await T.read(src,l.part||l,{room:.25,clean:true});if(T.ids(q.t).length){r=q;ids=T.ids(q.t)}}if(!ids.length)return;
  const like=T.profile.prints&&T.profile.prints.length?T.recall(T.print(src,box)):null;let d=await T.decide(r,[],like),said=[];if(A.names.length&&names!=='none'&&!(was&&d&&was.key===d.key&&(names!=='new'||was.fit!=null))&&(names==='all'||names==='new'||!d||d.sure<.97||r.c<.93||!d.pid)){for(const n of A.names.slice(0,3)){const q=await see(n);if(q&&q.t&&q.c>.74)said.push(q.t)}d=await T.decide(r,T.said(said),like)||d}
  if(!d||(!d.pid&&r.c<.72))return;tags.push({box,num:l,ink:n0,text:r.t,said:said.join(' '),lines:A.all,names:A.names.slice(0,3),...d})};
 const pass=async N=>{const m=N.filter(l=>l.w>l.h*1.2).map(l=>l.h).sort((a,b)=>a-b),mid=m[m.length>>1];N=N.flatMap(l=>l.text==null&&l.h>mid*1.6&&l.h<mid*5&&l.w>l.h*1.1&&l.w<l.h*8?T.rows(src,l):[l]);L=L.concat(N);const ok=l=>l.w>l.h*1.05&&l.w<l.h*6.5&&l.h>5&&inner(l);short=L.filter(ok);for(const {l} of N.filter(ok).map(l=>({l,s:second(l)})).sort((a,b)=>a.s-b.s||b.l.h-a.l.h))await take(l);
  for(const l of N)if(l.w>=l.h*6.5&&l.w<l.h*16&&inner(l)&&!tags.some(t=>inside(t.box,l.x,l.y))&&left>0){const r=await see(l,{room:.25}),n=r&&T.trim(l,r);if(n&&/^\W{0,2}#/.test(r.t))await take(n,n.r)}};   // number and shop name found as one line
 // the whole picture. With an own detector a live look can do without it two times out of three: only what the detector saw is looked at, closer
 const some=places&&places.length;if(!(quick&&some&&(T.turn=(T.turn||0)+1)%3))await pass(await T.lines(src,side,o1));
 if(some){let open=[];const mine=q=>tags.find(t=>!t.exact&&(t.num?inside(q,t.num.x,t.num.y):T.overlap(t.box,q)>.5)),sit=(t,q)=>{t.box=T.lean(q,t.num?t.num.a:0);t.exact=true};
  for(const q of places){const t=mine(q);if(t){sit(t,q);continue}if(tags.some(t=>T.overlap(t.box,q)>.4))continue;const was=known&&known(q.x,q.y,q);if(was&&was.off)continue;was&&was.done?tags.push({box:q,num:null,kept:true,exact:true,key:was.key,no:was.no,pid:was.pid,sure:was.sure,fit:was.fit}):open.push(q)}
  open=open.sort((a,b)=>b.p-a.p).slice(0,quick?8:48);for(let i=0;i<open.length;i+=8)await pass(await T.closer(src,open.slice(i,i+8),o1));
  for(const q of open){const t=mine(q);if(t)sit(t,q);else if(q.p>.45&&!tags.some(t=>T.overlap(t.box,q)>.4))tags.push({box:q,num:null,blind:true,exact:true,words:L.filter(l=>inside(q,l.x,l.y)).slice(0,3)})}}
 // tags whose number could not be read: groups of lines that no number claims
 const R=tags.filter(t=>t.ink),mid=f=>{const s=R.map(f).sort((a,b)=>a-b);return s[s.length>>1]},mh=mid(t=>t.ink.h),ma=mid(t=>t.box.a),odd=l=>R.length>0&&(l.h<mh*.5||l.h>mh*2.6||Math.abs(l.a-ma)>.2);   // print on a package: another size or slant than the tags beside it
 if(R.length>2)for(const t of R)if(!t.exact){const n=t.ink,h=Math.max(mh*.9,Math.min(mh*1.12,n.h));if(h!==n.h)t.box=T.tagBox({...n,h,w:n.w-(n.h-h)},t.box.a)}   // tags side by side are the same size: a blurred number must not make its tag larger
 const rest=L.filter(l=>l.h>4&&!odd(l)&&!tags.some(t=>inside(t.box,l.x,l.y,l.h*.4))),blind=[];
 for(const l of rest.filter(l=>l.w>l.h*2.4).sort((a,b)=>b.w-a.w)){if(blind.some(b=>inside(b.box,l.x,l.y,l.h)))continue;const mates=rest.filter(o=>o!==l&&Math.abs(o.h-l.h)<l.h*.8&&Math.abs((o.y-l.y)*Math.cos(l.a)-(o.x-l.x)*Math.sin(l.a))<l.h*3.4&&Math.abs((o.x-l.x)*Math.cos(l.a)+(o.y-l.y)*Math.sin(l.a))<l.h*6);if(!mates.length)continue;
  const all=[l,...mates],g=T.geo(),c=Math.cos(l.a),s=Math.sin(l.a);let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(const o of all){const u=o.x*c+o.y*s,v=o.y*c-o.x*s;u0=Math.min(u0,u-o.w/2);u1=Math.max(u1,u+o.w/2);v0=Math.min(v0,v-o.h/2);v1=Math.max(v1,v+o.h/2)}
  const h=l.h,U=(u0+u1)/2,V=(v0+v1)/2,W=Math.max(u1-u0+h*.8,(g[2]-g[0])*h*.8),H=Math.max(v1-v0+h*.5,(g[3]-g[1])*h*.7),box={x:U*c-V*s,y:U*s+V*c,w:W,h:H,a:l.a};if(W>h*(g[2]-g[0])*1.6||H>h*(g[3]-g[1])*1.7)continue;blind.push({box,num:null,blind:true,words:all.sort((a,b)=>b.w-a.w).slice(0,3)})}
 return {tags:tags.concat(blind),lines:L,readings:read.size}};
