/* Tag tools: the worker. All heavy work (finding, reading, stitching, learning) happens here, away from the page, so nothing freezes. */
const V=new URL(self.location.href).search;
importScripts(...['libs','read','match','other','find','look','closer','stitch','grid','wall','learn'].map(f=>f+'.js'+V));
const DO={
 start:async m=>{T.shop(m.shop||[]);T.useProfile(m.profile);T.wantGpu=!!m.gpu;T.server=m.server||null;return true},
 profile:async m=>T.useProfile(m.profile),
 reader:async()=>{await T.reader().catch(e=>{if(/Could not get/.test(e.message))throw e});return true},
 tags:async m=>{const c=T.toCanvas(m.image);m.image.close&&m.image.close();const K=m.known||[],at=(x,y)=>K.find(k=>T.inside(k,x,y,k.h*.12));
  // a tag that is certain is only followed: its number line must give the same box again. Another line on it says nothing, except that the tag is still there
  const same=(k,b)=>Math.abs(Math.log(b.w/k.w))<.3&&Math.abs(Math.log(b.h/k.h))<.36&&Math.hypot((b.x-k.x)/k.w,(b.y-k.y)/k.h)<.3,known=(x,y,b)=>{const k=at(x,y);return k&&k.done&&!same(k,b)?{off:true}:k};
  const r=await T.tags(c,{side:m.side,names:m.names,budget:m.budget,quick:!!m.quick,loose:m.snap===true,known:K.length?known:null});for(const k of K)if(k.done&&!r.tags.some(t=>t.kept&&t.key===k.key)&&r.lines.some(l=>T.inside(k,l.x,l.y)))r.tags.push({...k,box:{x:k.x,y:k.y,w:k.w,h:k.h,a:k.a},num:null,kept:true,exact:true});
  if(m.snap===true&&!T.profile.geo&&r.tags.some(t=>t.num)){await T.cv();const S=T.shapes(c,1200);for(const t of r.tags){const n=t.num,s=n&&S.filter(s=>T.inside(s,n.x,n.y,-n.h*.2)&&s.w*s.h>n.w*n.h*2.6&&s.w*s.h<n.w*n.h*30&&s.w>n.w*1.15&&!r.tags.some(o=>o!==t&&o.num&&T.inside(s,o.num.x,o.num.y))).sort((a,b)=>b.p-a.p)[0];if(s)t.box=t.paper=s}}   // the layout is not learned yet: the edge of the paper itself
  if(m.snap)for(const t of r.tags)if(!t.kept&&!t.blind&&!t.exact&&!t.paper&&!(m.snap==='new'&&K.some(k=>k.fixed&&T.inside(k,t.box.x,t.box.y)))){const q=T.snap(c,t.box,t.lines),z=q.w/t.box.w,y=q.h/t.box.h;if(z<.7||z>1.4||y<.65||y>1.5)continue;if(m.snap==='new')t.paper=q;else t.box=q}return {tags:r.tags,lines:m.lines?r.lines:undefined,readings:r.readings,w:c.width,h:c.height}},
 boxes:async m=>{const c=T.toCanvas(m.image);m.image.close&&m.image.close();return {boxes:await T.boxes(c),w:c.width,h:c.height}},
 model:async m=>T.setModel(m.model),
 learn:m=>T.learn(m,p=>T.say({stage:'learn',p})),
 wallBegin:m=>T.wallBegin(m),wallFrame:m=>T.wallFrame(m),wallDrop:async()=>T.wallDrop(),
 wallEnd:m=>T.wallEnd(m,(stage,p)=>T.say({stage,p})),
};
onmessage=async e=>{const m=e.data;if(m.answer)return T.answer(m);T.say=x=>postMessage({say:m.id,...x});try{const r=await DO[m.do](m),move=r&&r.move||[];if(r&&r.move)delete r.move;postMessage({id:m.id,ok:true,r},move)}catch(err){postMessage({id:m.id,ok:false,error:String(err&&err.message||err).slice(0,300)})}};
