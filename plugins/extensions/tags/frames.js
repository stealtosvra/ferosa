/* Tag tools, page side: goes through a video and hands over only the frames worth looking at: the sharpest one each time the camera has moved on a bit.
   The video plays (fast to read) and waits whenever the worker has enough to do; where a browser will not play it, it goes from place to place instead. */
self.TagFrames=async(file,{onFrame,onStep,stopped=()=>false}={})=>{
 const v=document.createElement('video'),url=typeof file==='string'?file:URL.createObjectURL(file),T=TagTrack;v.muted=true;v.playsInline=true;v.preload='auto';v.src=url;
 await new Promise((ok,no)=>{v.onloadeddata=ok;v.onerror=()=>no(Error('This video could not be opened. For an iPhone video: Settings → Camera → Formats → Most Compatible, then film it again.'));setTimeout(()=>no(Error('This video takes too long to open')),60000)});v.onerror=null;
 if(!isFinite(v.duration)){v.currentTime=1e7;await new Promise(r=>{v.ontimeupdate=r;setTimeout(r,3000)});v.ontimeupdate=null;v.currentTime=0;await new Promise(r=>{v.onseeked=r;setTimeout(r,3000)})}   // some recordings do not say how long they are
 const D=v.duration||0,W=v.videoWidth,H=v.videoHeight,wait=ms=>new Promise(r=>setTimeout(r,ms));
 let prev=null,last=[1,0,0,0],way=[1,0,0,0],best=null,edge=null,since=0,top=0,sent=0,lost=false,busy=0,fail=null,playing=false,played=false,gone=0;
 const span=m=>Math.max(Math.abs(m[2]),Math.abs(m[3])*W/H),drop=c=>{if(c)c.image.close()},take=async(q,t,more)=>({image:await createImageBitmap(v),sharp:q,way:way.slice(),t,...more});
 // hands one frame over; everything else is then counted from that frame
 const send=c=>{const B=T.back(c.way),move=sent&&!lost?c.way:null;way=T.join(B,way);for(const o of [best,edge])if(o&&o!==c)o.way=T.join(B,o.way);if(best===c)best=null;if(edge===c)edge=null;lost=false;sent++;busy++;since=c.t;
  onFrame({image:c.image,move,sharp:c.sharp,t:c.t,w:W,h:H}).catch(e=>{fail=fail||e}).then(()=>{busy--;if(!fail&&v.paused&&busy<2&&playing&&!v.ended)v.play().catch(()=>{})});if(busy>2&&playing)v.pause()};
 const look=async t=>{const s=T.small(v,W,H);if(prev){let m=T.move(prev,s,last);if(!m.ok)m=T.move(prev,s,null,14);if(m.ok){last=m.S;way=T.join(way,m.S)}else{last=[1,0,0,0];lost=true}}prev=s;const q=T.sharp(v,W,H);top=Math.max(top*.997,q);
  const far=span(way),z=q*(1-Math.min(.45,far));if(!best||z>best.z){const o=best;best=await take(q,t,{z});drop(o)}
  if(far>.07&&far>(edge?span(edge.way)+.03:0)){const o=edge;edge=await take(q,t);drop(o)}   // the furthest view so far: at the turn of a sweep nothing else shows the edge of the wall
  if(edge&&span(edge.way)-far>.05&&span(edge.way)>.1){const e=edge;if(best&&best.t<e.t&&span(T.join(T.back(best.way),e.way))>.07)send(best);send(e);drop(best);best=null}
  else if((!sent&&t>.4)||((far>.25||t-since>2.4)&&(best.sharp>top*.3||far>.42||lost))){send(best);if(edge&&span(edge.way)<.12){drop(edge);edge=null}}
  gone=Math.max(gone,D?Math.min(1,t/D):1);onStep&&onStep(gone,sent,busy)};
 try{
  if(v.requestVideoFrameCallback&&!document.hidden){v.playbackRate=1;playing=true;let seen=0;
   await new Promise(done=>{let over=false;const end=()=>{if(!over){over=true;clearInterval(watch);done()}},next=()=>v.requestVideoFrameCallback(async(n,m)=>{if(over)return;seen++;try{await look(m.mediaTime)}catch(e){fail=fail||e}if(fail||stopped())return end();next()});
    next();v.onended=end;let idle=0,at=-1;const watch=setInterval(()=>{if(stopped()||fail)return end();if(document.hidden||busy>1){idle=0;return}if(v.currentTime===at){if(++idle>12)end();else if(v.paused&&idle>2)v.play().catch(()=>end())}else{idle=0;at=v.currentTime}},400);v.play().catch(()=>end())});playing=false;v.pause();
   if(seen<3&&!stopped()&&!fail){prev=null;drop(best);drop(edge);best=edge=null;since=0}else if(v.currentTime>=D-.6||stopped()||fail){seen=1e9;played=true}since=Math.max(0,since);if(seen<1e9)await jump(seen<3?0:v.currentTime)}
  else await jump(0);
  if(!fail&&!stopped()&&prev){if(best)send(best);if(edge&&span(edge.way)>.05)send(edge);if(span(way)>.05)send(await take(top,D));
   // the last second once more, step by step: what comes into view there is seen nowhere else, and often the film ends in a swing
   if(played&&D>3){while(busy>1&&!fail)await wait(40);for(let t=D-.06;t>D-1.1&&!fail&&!stopped();t-=.12){await seek(t);await look(t);while(busy>2&&!fail)await wait(40)}if(best)send(best)}}while(busy&&!fail)await wait(60)}
 finally{playing=false;drop(best);drop(edge);v.onended=null;v.pause();v.removeAttribute('src');v.load();if(typeof file!=='string')URL.revokeObjectURL(url)}
 function seek(t){return new Promise(r=>{let ok=false;const go=()=>{if(!ok){ok=true;r()}};v.onseeked=()=>{if(v.requestVideoFrameCallback&&!document.hidden){v.requestVideoFrameCallback(go);setTimeout(go,120)}else go()};setTimeout(go,5000);v.currentTime=t})}
 async function jump(from){
  for(let t=from;t<=D;t+=Math.max(.12,D/1500)){if(stopped()||fail)return;await seek(Math.min(t,Math.max(0,D-.04)));await look(t);while(busy>2&&!fail)await wait(40)}}
 if(fail)throw fail;return {frames:sent,seconds:D,w:W,h:H}};
