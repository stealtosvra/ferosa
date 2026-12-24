/* Tag tools, worker side: the two other ways to read. PaddleOCR on the owner's own computer or server, if an address is set (see tools/tag-server), and
   Tesseract for a device on which the built-in reader cannot run. The rest of the tools does not notice the difference. */
T.server=null;T.plain=false;
const waiting=new Map();let asks=0,down=0;
const page=(image,o)=>new Promise(r=>{const id=++asks;waiting.set(id,r);postMessage({read:{id,image,...o}},[image]);setTimeout(()=>T.answer({answer:id,r:{t:'',c:0}}),45000)});
T.answer=m=>{const f=waiting.get(m.answer);waiting.delete(m.answer);f&&f(m.r)};
// four corners → middle, size and angle
const quad=p=>{const [a,b,c,d]=p,w=(Math.hypot(b[0]-a[0],b[1]-a[1])+Math.hypot(c[0]-d[0],c[1]-d[1]))/2,h=(Math.hypot(d[0]-a[0],d[1]-a[1])+Math.hypot(c[0]-b[0],c[1]-b[1]))/2;return {x:(a[0]+b[0]+c[0]+d[0])/4,y:(a[1]+b[1]+c[1]+d[1])/4,w,h,a:Math.atan2(b[1]-a[1]+c[1]-d[1],b[0]-a[0]+c[0]-d[0])}};
async function far(src){const S=T.server,stop=new AbortController(),t=setTimeout(()=>stop.abort(),30000);try{const r=await fetch(S.url.replace(/\/+$/,'')+'/ocr',{method:'POST',body:await src.convertToBlob({type:'image/jpeg',quality:.92}),headers:{'Content-Type':'image/jpeg',...(S.key?{'X-Key':S.key}:{})},signal:stop.signal,credentials:'omit',referrerPolicy:'no-referrer'});if(!r.ok)throw Error('The PaddleOCR server answered '+r.status);const j=await r.json();down=0;return j.lines.map(l=>({...quad(l.box),s:l.conf,text:String(l.text||''),conf:+l.conf||0}))}finally{clearTimeout(t)}}
const lines=T.lines,read=T.read;
T.lines=async(src,side,o)=>{if(T.server&&!(o&&o.quick)&&down<3)try{return await far(src)}catch(e){down++;T.say({note:'server',text:String(e&&e.message||e)})}
 if(!T.plain)try{return await lines(src,side,o)}catch(e){if(!await noNetwork())throw e;T.plain=true;T.say({note:'plain'})}await T.cv();return T.ink(src,side)};
// the built-in reader did not start: is it this device (then Tesseract), or only the connection (then say so)?
async function noNetwork(){try{await T.reader();return false}catch(e){return !/Could not get/.test(String(e&&e.message))}}
T.read=async(src,q,o={})=>{if(q.text!=null)return {t:q.text,c:q.conf};if(!T.plain)return read(src,q,o);const c=T.strip(src,q,48,520,.3);if(!c)return {t:'',c:0};
 const e=T.clean(c),m=cv.matFromImageData(e.g.getImageData(0,0,e.width,e.height)),g=new cv.Mat();cv.cvtColor(m,g,cv.COLOR_RGBA2GRAY);cv.adaptiveThreshold(g,g,255,cv.ADAPTIVE_THRESH_GAUSSIAN_C,cv.THRESH_BINARY,45,14);   // grey, contrast, straight, twice the size, then black on white
 const k=canvas(e.width+40,e.height+32),I=new ImageData(e.width,e.height);for(let i=0,j=0;i<g.data.length;i++,j+=4){I.data[j]=I.data[j+1]=I.data[j+2]=g.data[i];I.data[j+3]=255}m.delete();g.delete();k.g.fillStyle='#fff';k.g.fillRect(0,0,k.width,k.height);const b=canvas(e.width,e.height);b.g.putImageData(I,0,0);k.g.drawImage(b,20,16);
 const r=await page(k.transferToImageBitmap(),{words:q.w>q.h*4.2});return /^#\d{1,5}(-\d{1,3})?$/.test(r.t)?{...r,c:.72+.28*r.c}:r};   // a # and only digits: that is no accident, whatever Tesseract says about it
