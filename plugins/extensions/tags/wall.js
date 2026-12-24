/* Tag tools, worker side: one wall, from sharp frames (or photos) to one picture, every tag's place, rows, columns and empty hooks.
   wallFrame is called for every chosen frame in turn, wallEnd puts it all together. */
let JOB=null;
/* Shelves repeat themselves: the same hooks, bags and tags every few inches, so two frames can seem to fit one place too far. The numbers do not repeat.
   both: tags read in two frames (A inside the wall first), [[x,y in B, x,y in A]…] · settle: keeps a match that agrees with them, else makes one from them */
const both=(A,B)=>{const L=[];for(const a of A.tags)if(a.key&&a.sure>.85)for(const b of B.tags)if(b.key===a.key&&b.sure>.85&&A.tags.filter(o=>o.key===a.key).length===1&&B.tags.filter(o=>o.key===a.key).length===1)L.push([b.x,b.y,a.x,a.y]);return L};
const off=(S,L)=>med(L.map(p=>{const q=T.at(S,p[0],p[1]);return Math.hypot(q[0]-p[2],q[1]-p[3])}));
const settle=(S,L,size)=>{if(!L.length||S&&off(S,L)<size*.03)return S?{S}:null;if(L.length>1){const w=Math.max(...L.map(p=>Math.hypot(p[0]-L[0][0],p[1]-L[0][1])));if(w>size*.18){const M=T.mean(L),z=Math.hypot(M[0],M[1]);if(z>.75&&z<1.33&&off(M,L)<size*.03)return {S:M,pts:L}}}
 const dx=L.map(p=>p[2]-p[0]),dy=L.map(p=>p[3]-p[1]),M=[1,0,med(dx),med(dy)];if(L.length>1&&off(M,L)>size*.05)return S?{S,odd:true}:null;return {S:M,pts:L,shift:true}};
const med=l=>{const s=l.slice().sort((a,b)=>a-b);return s.length?s[s.length>>1]:0};
T.wallBegin=async m=>{await Promise.all([T.reader(),T.cv()]);JOB={frames:[],links:[],side:m.side||0,photos:!!m.photos,maxPx:m.maxPx||16e6,sure:[],heights:[]};return true};
T.wallFrame=async m=>{const c=T.toCanvas(m.image),J=JOB;m.image.close&&m.image.close();const f={w:c.width,h:c.height,sharp:m.sharp||1,t:m.t||0},i=J.frames.length,size=Math.max(c.width,c.height);f.pts=T.points(c);
 const prev=J.frames[i-1];let S=[1,0,0,0],how='first';if(prev){const g=m.move?[m.move[0],m.move[1],m.move[2]*c.width,m.move[3]*c.width]:null,room=size*(g?.12:9);
  let q=T.pair(prev.pts,f.pts,g,room)||(g&&T.pair(prev.pts,f.pts,null,0,45));   // first near the place the movement gave, else anywhere if very many points agree
  if(q){J.links.push({i:i-1,j:i,S:q.S,pts:q.pts,w:Math.min(3,q.n/40)});S=T.join(prev.S,q.S);how='match'}else if(g){J.links.push({i:i-1,j:i,pts:[[0,0],[c.width,0],[0,c.height],[c.width,c.height]].map(([x,y])=>[x,y,...T.at(g,x,y)]),S:g,w:.25});S=T.join(prev.S,g);how='move'}
  else{S=[1,0,prev.S[2]+prev.w*1.05,prev.S[3]];how='beside'}}
 f.S=S;f.how=how;J.frames.push(f);
 // a tag that was read well before: only its number is looked at again, and after three good readings not even that. But three of them are read in every
 // frame all the same: if the frame was laid one hook too far, every tag would quietly get the number of its neighbour
 const near=J.sure.map(s=>{const [x,y]=T.at(T.back(S),s.x,s.y);return {...s,x,y,s}}).filter(k=>k.x>-k.w&&k.y>-k.h&&k.x<c.width+k.w&&k.y<c.height+k.h);
 const at=(x,y)=>near.find(k=>Math.abs(k.x-x)<k.w*.34&&Math.abs(k.y-y)<k.h*.5),sure=near.filter(k=>k.done&&k.x>k.w&&k.y>k.h&&k.x<c.width-k.w&&k.y<c.height-k.h).sort((a,b)=>a.x-b.x),test=new Set([sure[0],sure[sure.length>>1],sure[sure.length-1]]);
 let known=(x,y)=>{const k=at(x,y);return k&&k.done&&(test.has(k)||Math.abs(k.x-x)>k.w*.22||Math.abs(k.y-y)>k.h*.4)?{...k,done:false}:k};
 const side=J.side||Math.max(960,Math.min(1920,size));let r=await T.tags(c,{side,names:'none',known});f.tags=[];
 const seen=r.tags.filter(t=>!t.kept&&t.key&&t.sure>.8).map(t=>[t.key,at(t.box.x,t.box.y)]).filter(([,k])=>k&&test.has(k)),other=seen.filter(([key,k])=>key!==k.key).length;
 if(other&&other*2>=seen.length){near.length=0;known=()=>null;r=await T.tags(c,{side,names:'none'})}else if(!seen.length)for(const t of r.tags)if(t.kept)t.sure=.5;   // nothing could be checked: these numbers count little and place nothing
 for(const t of r.tags){const b=t.box,n=t.num,edge=n&&(n.x-n.w/2<n.h*.5||n.x+n.w/2>c.width-n.h*.5||n.y-n.h<0||n.y+n.h>c.height);if(b.x<0||b.y<0||b.x>c.width||b.y>c.height)continue;
  f.tags.push({x:b.x,y:b.y,w:b.w,h:b.h,a:b.a,key:edge||t.blind?null:t.key,no:t.no,pid:t.pid,sure:edge||t.blind?0:t.sure,fit:t.fit,hash:/#/.test(t.text||''),num:n&&!edge?n:null,names:t.names,words:t.words,lh:n?n.h:0});if(n&&!edge)J.heights.push(n.h);
  if(!edge&&!t.blind&&t.key&&t.pid&&!t.kept){const k=known(b.x,b.y),[x,y]=T.at(S,b.x,b.y);if(k&&k.key===t.key){k.s.x=x;k.s.y=y;k.s.n++;k.s.done=k.s.n>=3}else if(!k&&t.sure>.95){const o=J.sure.find(s=>s.key===t.key),q={x,y,w:b.w,h:b.h,key:t.key,no:t.no,pid:t.pid,sure:.95,fit:t.fit,n:1,done:false,f:i};if(o)Object.assign(o,q);else J.sure.push(q)}else if(k){k.s.n--;k.s.done=false;if(k.s.n<1)J.sure.splice(J.sure.indexOf(k.s),1)}}
  else if(t.kept){const k=known(b.x,b.y),[x,y]=T.at(S,b.x,b.y);if(k){k.s.x=x;k.s.y=y}}}
 if(!J.side&&J.heights.length>=6){const h=med(J.heights);J.lh=h;J.side=Math.max(736,Math.min(Math.max(1920,Math.min(size,2560)),Math.round(size*Math.min(1,13/h)/32)*32))}   // big labels need less looking: faster
 if(prev){const L=both(prev,f),l=J.links[J.links.length-1],mine=l&&l.j===i?l:null,q=settle(mine&&mine.S,L,size);
  if(q&&q.pts){f.S=T.join(prev.S,q.S);f.how='tags';const n={i:i-1,j:i,S:q.shift?null:q.S,pts:q.pts,w:Math.min(2.5,.7*L.length)};mine?Object.assign(mine,n):J.links.push(n);
   const D=T.join(f.S,T.back(S));for(const k of J.sure)if(k.f===i){const [x,y]=T.at(D,k.x,k.y);k.x=x;k.y=y}}}   // what this frame added moves with it
 f.blob=await c.convertToBlob({type:'image/jpeg',quality:.86});return {n:i+1,how:f.how,tags:f.tags.map(t=>({x:t.x/c.width,y:t.y/c.height,w:t.w/c.width,h:t.h/c.height,a:t.a,no:t.key?t.no:null,sure:t.sure})),lh:J.heights.length?med(J.heights):0}};
/* Links between frames that lie next to each other but were filmed at different times (the next sweep, the way back): from the same points, and
   from tags with the same number, which can be trusted over any distance */
async function loops(step){const J=JOB,F=J.frames,n=F.length;if(n<4)return;let P=F.map(f=>f.S);const size=Math.max(F[0].w,F[0].h);
 for(let pass=0;pass<2;pass++){
  if(pass)P=T.place(P,J.links,size);const mid=F.map((f,i)=>T.at(P[i],f.w/2,f.h/2)),tried=J.tried||(J.tried=new Set());
  J.links=J.links.filter(l=>!l.tag);for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const got=[];for(const a of F[i].tags)if(a.key&&a.sure>.9)for(const b of F[j].tags)if(b.key===a.key&&b.sure>.9){const p=T.at(P[i],a.x,a.y),q=T.at(P[j],b.x,b.y);if(Math.hypot(p[0]-q[0],p[1]-q[1])<size*(pass?.3:.9))got.push([b.x,b.y,a.x,a.y])}if(got.length)J.links.push({i,j,pts:got,w:Math.min(2,.5*got.length),tag:true})}
  P=T.place(P,J.links,size);const M=F.map((f,i)=>T.at(P[i],f.w/2,f.h/2)),todo=[];
  for(let i=0;i<n;i++){const near=[];for(let j=i+2;j<n;j++){const dx=Math.abs(M[i][0]-M[j][0])/F[i].w,dy=Math.abs(M[i][1]-M[j][1])/F[i].h;if(dx<.72&&dy<.72&&!tried.has(i+'-'+j))near.push([dx*dx+dy*dy,j])}near.sort((a,b)=>a[0]-b[0]).slice(0,3).forEach(([,j])=>todo.push([i,j]))}
  for(let t=0;t<todo.length;t++){const [i,j]=todo[t];tried.add(i+'-'+j);step((pass+(t+1)/todo.length)/2);const q=T.pair(F[i].pts,F[j].pts,T.join(T.back(P[i]),P[j]),size*(pass?.12:.25));if(q){const L=both(F[i],F[j]);if(!L.length||off(q.S,L)<size*.03)J.links.push({i,j,S:q.S,pts:q.pts,w:Math.min(2,q.n/50)})}}
  P=T.place(P,J.links,size)}
 F.forEach((f,i)=>f.S=P[i])}
/* Numbers do not lie: a frame whose tags all lie to one side of where the other frames have the same tags is moved there. */
function straighten(){const F=JOB.frames,all=new Map(),W=med(F.flatMap(f=>f.tags.filter(t=>t.key).map(t=>t.w*Math.hypot(f.S[0],f.S[1]))))||1;let moved=0;
 F.forEach((f,i)=>{const n=new Map();for(const t of f.tags)if(t.key&&t.sure>.9)n.set(t.key,(n.get(t.key)||0)+1);for(const t of f.tags)if(t.key&&t.sure>.9&&n.get(t.key)===1){if(!all.has(t.key))all.set(t.key,[]);all.get(t.key).push({i,t})}});
 for(let round=0;round<4;round++){let any=false;F.forEach((f,i)=>{const L=[];for(const l of all.values()){const me=l.find(o=>o.i===i),P=l.filter(o=>o.i!==i).map(o=>T.at(F[o.i].S,o.t.x,o.t.y));if(me&&P.length)L.push([me.t.x,me.t.y,med(P.map(p=>p[0])),med(P.map(p=>p[1]))])}
   if(L.length<2)return;const e=off(f.S,L);if(e<W*.07)return;const wide=Math.max(...L.map(p=>Math.hypot(p[0]-L[0][0],p[1]-L[0][1]))),d=L.map(p=>{const q=T.at(f.S,p[0],p[1]);return [p[2]-q[0],p[3]-q[1]]});let S=[f.S[0],f.S[1],f.S[2]+med(d.map(v=>v[0])),f.S[3]+med(d.map(v=>v[1]))];
   if(L.length>3&&wide>Math.max(f.w,f.h)*.35){const M=T.mean(L),z=Math.hypot(M[0],M[1])/Math.hypot(f.S[0],f.S[1]);if(z>.94&&z<1.06&&off(M,L)<off(S,L)*.8)S=M}
   if(off(S,L)<e*.75){f.S=S;any=true;moved++}});if(!any)break}
 return moved}
// all sightings of a tag become one: the number most (and surest) readings agree on, the place in the middle of them
function merge(){const S=[];JOB.frames.forEach((f,i)=>f.tags.forEach(t=>{const [x,y]=T.at(f.S,t.x,t.y),z=Math.hypot(f.S[0],f.S[1]);S.push({...t,x,y,w:t.w*z,h:t.h*z,a:t.a+Math.atan2(f.S[1],f.S[0]),f:i,q:f.sharp})}));
 const W=med(S.filter(s=>s.key).map(s=>s.w))||med(S.map(s=>s.w))||1,H=med(S.filter(s=>s.key).map(s=>s.h))||med(S.map(s=>s.h))||1,L=[];S.sort((a,b)=>b.sure-a.sure||b.w-a.w);
 for(const s of S){const g=L.map(g=>({g,d:Math.hypot((g.x-s.x)/W,(g.y-s.y)/H/1.3)})).sort((a,b)=>a.d-b.d)[0];if(g&&g.d<(g.g.votes.has(s.key)?.75:.5)){const l=g.g;l.all.push(s);if(s.key)l.votes.set(s.key,(l.votes.get(s.key)||0)+vote(s))}else L.push({x:s.x,y:s.y,all:[s],votes:new Map(s.key?[[s.key,vote(s)]]:[])})}
 return L.map(l=>{const rank=[...l.votes].sort((a,b)=>b[1]-a[1]),key=rank.length?rank[0][0]:null,mine=key?l.all.filter(s=>s.key===key):l.all,best=mine.slice().sort((a,b)=>b.sure*b.q-a.sure*a.q)[0],sum=rank.reduce((n,r)=>n+r[1],0);
  const x=med(mine.map(s=>s.x)),y=med(mine.map(s=>s.y)),conf=key?Math.min(.999,rank[0][1]/sum*trust(mine)):0;
  return {x,y,w:med(mine.map(s=>s.w)),h:med(mine.map(s=>s.h)),a:med(mine.map(s=>s.a)),key,no:best.no,pid:best.pid,sure:conf,seen:l.all.length,reads:mine.length,all:l.all,votes:l.votes,sum,lh:med(mine.map(s=>s.lh*Math.hypot(...JOB.frames[s.f].S.slice(0,2))))}})
  .filter(t=>t.key?(t.reads>1||t.sure>.9||JOB.frames.length<3):t.seen>1)}
/* Every number is held against the name on the same tag once, in the frame that shows it best. The name can put a misread digit right. */
async function check(tags,step){const by=new Map();for(const t of tags){const L=t.all.filter(s=>s.num&&s.names&&s.names.length).sort((a,b)=>b.q*(b.key===t.key?1:.6)-a.q*(a.key===t.key?1:.6));t.look=t.key?L.slice(0,t.sure>.97&&t.reads>2?1:2):t.all.filter(s=>s.words).sort((a,b)=>b.q-a.q).slice(0,2);for(const s of t.look){if(!by.has(s.f))by.set(s.f,[]);by.get(s.f).push([t,s])}}
 let n=0;for(const [f,L] of by){const bmp=await createImageBitmap(JOB.frames[f].blob),c=T.toCanvas(bmp);bmp.close();for(const [t,s] of L){if(!s.num){if(!t.wordy)t.wordy=await T.wordy(c,s.words);continue}const r=await T.read(c,s.num,{room:.25}),said=[];for(const l of s.names){const q=await T.read(c,l);if(q.t&&q.c>.74)said.push(q.t)}const d=await T.decide(r,T.said(said));if(!d)continue;t.said=said.join(' ');if(d.fit!=null&&(t.fit==null||d.key===t.key))t.fit=d.fit;const v=vote(d)*(d.fit==null?1:d.fit>.55?3:1);t.votes.set(d.key,(t.votes.get(d.key)||0)+v);t.sum+=v;t.all.push({key:d.key,sure:d.sure,f,q:JOB.frames[f].sharp,x:t.x,y:t.y,w:t.w,h:t.h,a:t.a,lh:t.lh})}
  step(++n/by.size)}
 for(const t of tags){const rank=[...t.votes].sort((a,b)=>b[1]-a[1]);if(!rank.length)continue;const [key,v]=rank[0],it=T.known(key);t.key=key;t.pid=it?it.pid:null;t.no=it?T.noOf(it):T.no(key);if(it&&t.said)t.fit=T.nameFit(T.said([t.said]),it);t.sure=Math.min(.999,v/t.sum*trust(t.all.filter(s=>s.key===key)));if(t.fit!=null&&t.fit<.15&&t.said&&T.said([t.said]).length>2)t.sure*=.7}
 return tags}
const trust=L=>{const m=Math.max(0,...L.map(s=>s.sure));return m+(1-m)*.6*(1-.5**(L.filter(s=>s.sure>.3).length-1))};   // the best single reading, lifted a little by every further one that says the same
const vote=s=>s.sure<.5?s.sure*.1:.15+Math.min(4,-Math.log(1.0001-s.sure));
/* No hook is called empty before a second look: the place is cut out of the frames that show it best and searched at twice the size. The places
   just before and after every row are looked at too. */
async function again(tags,step){const F=JOB.frames,size=()=>[med(tags.map(t=>t.w)),med(tags.map(t=>t.h))],lh=med(tags.filter(t=>t.lh).map(t=>t.lh))||20,seen=new Set();let left=3;
 while(left--){const g=tagGrid(tags),[w,h]=size(),rows=Array.from({length:g.rows},(_,r)=>tags.filter(t=>t.r===r).sort((a,b)=>a.x-b.x)),gaps=rows.flatMap(r=>r.slice(1).map((t,i)=>t.x-r[i].x)).filter(d=>d>w*.6).sort((a,b)=>a-b),p=gaps[Math.floor(gaps.length*.4)]||w*2.6,spots=g.empty.map(e=>({x:e.x,y:e.y,none:0}));
  for(const r of rows)if(r.length>1){const a=r[0],b=r[r.length-1];spots.push({x:a.x-p,y:a.y,none:0},{x:b.x+p,y:b.y,none:0})}
  const by=new Map();for(const s of spots){const id=Math.round(s.x/w*2)+':'+Math.round(s.y/h);if(seen.has(id))continue;seen.add(id);
   F.map((f,i)=>{const [x,y]=T.at(T.back(f.S),s.x,s.y),e=Math.min(x/f.w,1-x/f.w,y/f.h,1-y/f.h);return {i,x,y,v:e<.02?0:f.sharp*(.6+Math.min(.4,e*3)),z:Math.hypot(f.S[0],f.S[1])}}).filter(o=>o.v>0).sort((a,b)=>b.v-a.v).slice(0,3).forEach((o,k)=>{if(!by.has(o.i))by.set(o.i,[]);by.get(o.i).push({s,o,k})})}
  if(!by.size)break;let n=0,more=false;for(const [i,L] of [...by].sort((a,b)=>b[1].length-a[1].length)){step(++n/by.size);const todo=L.filter(q=>!q.s.done);if(!todo.length)continue;const f=F[i],bmp=await createImageBitmap(f.blob);
   for(const {s,o} of todo){const W=p*1.15/o.z,H=h*4.6/o.z,c=canvas(W,H);c.g.fillStyle='#808080';c.g.fillRect(0,0,W,H);c.g.drawImage(bmp,W/2-o.x,H/2-o.y);const r=await T.tags(c,{side:Math.max(W,H)*Math.max(1,Math.min(2.4,28*o.z/lh)),names:'all',places:null});if(!r.lines.length&&++s.none>1)s.done=true;
    for(const t of r.tags){const [x,y]=T.at(f.S,t.box.x-W/2+o.x,t.box.y-H/2+o.y),near=tags.find(q=>Math.abs(q.x-x)<w*.6&&Math.abs(q.y-y)<h);if(near||Math.abs(y-s.y)>h*.95||Math.abs(x-s.x)>p*.55)continue;if(t.blind?!await T.wordy(c,t.words):!(t.fit>.45||/#/.test(t.text)&&t.sure>.8))continue;const one={x,y,w:t.box.w*o.z,h:t.box.h*o.z,a:t.box.a,f:i,q:f.sharp,sure:t.blind?0:t.sure,key:t.blind?null:t.key,fit:t.fit,said:t.said,lh:t.num?t.num.h*o.z:0};
     let g=s.got;if(!g)g=s.got={...one,all:[one],votes:new Map(),sum:0,seen:0,reads:0,no:t.no,pid:t.pid,from:i,again:true};else g.all.push(one);g.seen++;if(!t.blind){g.reads++;const v=vote(t)*(t.fit>.55?3:1);g.votes.set(t.key,(g.votes.get(t.key)||0)+v);g.sum+=v;if(t.sure>=g.sure||!g.key)Object.assign(g,one,{no:t.no,pid:t.pid});if(t.sure>.97&&t.pid)s.done=true}}}
   bmp.close()}
  for(const L of by.values())for(const {s} of L)if(s.got&&!s.in){s.in=true;const g=s.got;if(g.key){const [key,v]=[...g.votes].sort((a,b)=>b[1]-a[1])[0],it=T.known(key);Object.assign(g,{key,pid:it?it.pid:null,no:it?T.noOf(it):T.no(key),sure:Math.min(.999,v/g.sum*trust(g.all.filter(s=>s.key===key)))})}
   if(g.w>w*1.5||g.w<w*.62||(!g.key&&g.seen<2))continue;if(tags.some(q=>Math.abs(q.x-g.x)<w*.6&&Math.abs(q.y-g.y)<h))continue;g.hash=true;tags.push(g);more=true}
  if(!more)break}
 return tags}
T.wallEnd=async(m,step)=>{const J=JOB,F=J.frames;if(!F.length)return {tags:[],rows:0,cols:0,empty:[]};await loops(p=>step('fit',p));J.moved=straighten();let tags=merge();
 tags=await check(tags,p=>step('check',p));
 // what is no tag of this wall: words on the goods, a number far bigger or smaller than the others, a lone doubtful one off every row
 const solid=tags.filter(t=>t.key&&t.sure>.9&&(t.fit>.5||t.reads>1&&t.key.length>2&&t.hash)),w=med(solid.map(t=>t.w)),h=med(solid.map(t=>t.h)),lh=med(solid.map(t=>t.lh));
 if(solid.length>3)tags=tags.filter(t=>{if(t.w>w*1.7||t.w<w*.55||(t.lh&&(t.lh>lh*1.6||t.lh<lh*.6)))return false;if(solid.includes(t))return true;if(t.key?t.key.length<3&&!(t.fit>.4):!t.wordy)return false;const row=solid.filter(o=>o!==t&&Math.abs(o.x-t.x)<w*11).sort((a,b)=>Math.abs(a.x-t.x)-Math.abs(b.x-t.x)).filter(o=>Math.abs(o.y-t.y)<h*1.1);return row.length>0&&Math.abs(row[0].y-t.y)<h*.8&&(t.seen>1||t.hash)});
 if(solid.length>3)tags=await again(tags,p=>step('again',p));
 {const g=tagGrid(tags),R=Array.from({length:g.rows},(_,r)=>tags.filter(t=>t.r===r).sort((a,b)=>a.x-b.x)).flatMap(r=>r.slice(1).map((t,i)=>t.x-r[i].x)).filter(d=>d>med(tags.map(t=>t.w))*.6).sort((a,b)=>a-b),p=R[Math.floor(R.length*.5)]||0;   // the usual distance from hook to hook
  tags.sort((a,b)=>(b.reads||0)-(a.reads||0)||b.sure-a.sure);tags=tags.filter((t,i)=>!t.key||!tags.slice(0,i).some(o=>o.key===t.key&&Math.abs(o.x-t.x)<p*.8&&Math.abs(o.y-t.y)<Math.max(t.h*1.5,p*.35)))}
 for(const t of tags)if(t.key&&t.sure<.45){t.maybe=t.no;t.key=null;t.no=null;t.pid=null}
 // the same place twice (two numbers on top of each other): the surer one stays
 tags.sort((a,b)=>b.sure-a.sure);tags=tags.filter((t,i)=>!tags.slice(0,i).some(o=>Math.abs(o.x-t.x)<t.w*.55&&Math.abs(o.y-t.y)<t.h*.8));
 const pic=await T.paint(F,J.maxPx,m.maxSide,p=>step('paint',p),tags),X=v=>(v-pic.ox)*pic.k/pic.w,Y=v=>(v-pic.oy)*pic.k/pic.h,g=tagGrid(tags);
 const filmed=e=>F.some(f=>{const [x,y]=T.at(T.back(f.S),e.x,e.y);return x>f.w*.02&&y>f.h*.02&&x<f.w*.98&&y<f.h*.98}),dark=g.empty.filter(e=>!filmed(e));g.empty=g.empty.filter(e=>!dark.includes(e));
 const put=t=>({...t,x:X(t.x),y:Y(t.y),w:t.w*pic.k/pic.w,h:t.h*pic.k/pic.h}),blob=await pic.canvas.convertToBlob({type:'image/jpeg',quality:.84}),s=Math.min(1,(m.keep||1800)/Math.max(pic.w,pic.h)),small=await T.toCanvas(pic.canvas,s).convertToBlob({type:'image/jpeg',quality:.7});
 const r={tags:tags.map(t=>{const o=put(t);for(const k of ['all','votes','look','sum'])delete o[k];return o}),empty:g.empty.map(put),dark:dark.map(put),rows:g.rows,cols:g.cols,blob,small,w:pic.w,h:pic.h,frames:F.length,loose:F.filter(f=>f.how==='beside').length,lh:med(J.heights)};J.done=F.map(f=>({S:f.S,t:f.t,how:f.how}));return r};
T.wallDrop=()=>{JOB=null;return true};
T.job=()=>JOB;
