/* Store Mapper: from a video (or photos) of a wall to the filled tables. The bar shows every step; the picture above it shows what is being read. */
Tags.fill=async(kind,given)=>{const S=Tags.map,w=S.w,i=S.i,$q=s=>document.querySelector('#wallOv '+s);if(!w||S.job)return;const files=given||await smPick(kind==='video'?'video/*':'image/*',kind!=='video');if(!files.length||S.w!==w)return;
 const job=S.job={stop:false},bar=()=>$q('#tgBar'),found=new Set(),say=(p,t)=>S.w===w&&Tags.bar(bar(),p,t),btn=$q('[data-tg=video]');btn.textContent='■ Stop Here';document.querySelectorAll('#wallOv .tg-acts .btn').forEach(b=>{if(b!==btn)b.classList.add('off')});$q('#tgCard').hidden=true;
 const stage=$q('#wlEd');stage.innerHTML='<canvas class="tg-now"></canvas>';S.view=null;const view=stage.firstElementChild,g=view.getContext('2d');let lock=null;try{lock=await navigator.wakeLock.request('screen')}catch{}
 const leave=e=>{e.preventDefault();e.returnValue=''};addEventListener('beforeunload',leave);
 const show=(img,tags)=>{if(!view.isConnected)return;if(img){const k=Math.min(1,900/img.width);view.width=img.width*k;view.height=img.height*k;g.drawImage(img,0,0,view.width,view.height);view.back=g.getImageData(0,0,view.width,view.height)}
  if(tags&&view.back){g.putImageData(view.back,0,0);const W=view.width;for(const t of tags){g.save();g.translate(t.x*W,t.y*view.height);g.rotate(t.a||0);g.lineWidth=2.5;g.strokeStyle=t.no?'#e07ab0':'#ffb627';g.setLineDash(t.no?[]:[5,4]);g.strokeRect(-t.w*W/2,-t.h*view.height/2,t.w*W,t.h*view.height);if(t.no){g.setLineDash([]);g.font='600 13px Inter,system-ui,sans-serif';const s=t.no.replace(/^FL-0*/,'#'),n=g.measureText(s).width+8;g.fillStyle='#8a3b6b';g.fillRect(-t.w*W/2,-t.h*view.height/2-18,n,17);g.fillStyle='#fff';g.fillText(s,-t.w*W/2+4,-t.h*view.height/2-5)}g.restore()}}};
 try{
  say(.005,'Getting ready');await Tags.ask('wallBegin',{photos:kind!=='video',maxPx:matchMedia('(pointer:coarse)').matches?14e6:32e6},[],m=>S.w===w&&Tags.loading(bar(),m,.06));let small=0,n=0;
  const one=async f=>{const prev=document.createElement('canvas'),k=Math.min(1,900/f.image.width);prev.width=f.image.width*k;prev.height=f.image.height*k;prev.getContext('2d').drawImage(f.image,0,0,prev.width,prev.height);const r=await Tags.ask('wallFrame',{image:f.image,move:f.move,sharp:f.sharp,t:f.t},[f.image]);n++;small=r.lh;for(const t of r.tags)if(t.no&&t.sure>.9)found.add(t.no);if(S.w===w&&!job.cancel)show(prev,r.tags)};
  const told=p=>say(.06+p*.69,`Reading the wall: ${Math.round(p*100)}% · ${found.size} product${found.size===1?'':'s'} found`);
  if(kind==='video')await TagFrames(files[0],{onFrame:one,onStep:told,stopped:()=>job.stop});
  else for(const [k,f] of files.entries()){if(job.stop)break;told(k/files.length);const image=await createImageBitmap(f,{imageOrientation:'from-image'}).catch(()=>null);if(!image){toast('One photo could not be opened');continue}await one({image,move:null,sharp:TagTrack.sharp(image,image.width,image.height),t:k})}
  if(job.cancel)throw 0;if(!n)throw Error('Nothing could be read from this file');
  const part={fit:[.75,.05,'Putting the frames together'],check:[.8,.09,'Checking every number against its name'],again:[.89,.07,'Looking twice at the empty hooks'],paint:[.96,.04,'Making the wall picture']};btn.disabled=true;
  const r=await Tags.ask('wallEnd',{keep:1800},[],m=>{const s=part[m.stage];s&&say(s[0]+s[1]*m.p,s[2])});await Tags.filled(w,r,kind);S.job=null;if(S.w===w)wallEdit(i);
  const k=Object.keys(w.items).length;await wallSaveAll(w,`${k} product${k===1?'':'s'} placed on ${w.name}`);
  const tip=small&&small<11?'The numbers are very small in this video. Film a little closer, or in 4K, to be sure of every one.':r.loose?`The camera jumped in ${r.loose} place${r.loose===1?'':'s'}: slower sweeps give a better picture.`:'';if(tip&&S.w===w&&$q('#tgSum'))$q('#tgSum').insertAdjacentHTML('afterend',`<p class="tg-tip">${esc(tip)}</p>`);
 }catch(e){S.job=null;if(e)toast(e.message||'The wall could not be read');if(S.w===w&&box())wallEdit(i)}
 finally{S.job=null;removeEventListener('beforeunload',leave);Tags.ask('wallDrop').catch(()=>{});try{lock&&lock.release()}catch{}}
 function box(){return document.querySelector('#wallOv #wlEd')}};
// what was found, into the Store Mapper's tables
Tags.filled=async(w,r,kind)=>{const keep=['items','also','empty','unread','shots','rows','cols','grid','skip'],had=Object.keys(w.items||{}).length;Tags.map.before=had?{id:w.id,wall:JSON.stringify(Object.fromEntries(keep.map(k=>[k,w[k]])))}:null;
 const f=(v,n=4)=>+v.toFixed(n),put=t=>({u:f(t.x,3),wy:f((1-t.y)*w.height,2),r:t.r,c:t.c,box:[f(t.x),f(t.y),f(t.w),f(t.h),f(t.a||0,3)],src:kind});if(w.auto){w.height=2;w.width=+Math.max(.3,2*r.w/(r.h||r.w)).toFixed(2)}Object.assign(w,{items:{},also:[],empty:[],unread:[],skip:r.dark.map(e=>[f(e.x),f(e.y)]),rows:r.rows,cols:r.cols,grid:true});
 for(const t of r.tags.slice().sort((a,b)=>b.sure-a.sure)){const o=put(t);if(!t.key){w.unread.push(t.maybe?{...o,maybe:t.maybe}:o);continue}o.conf=f(t.sure,2);if(w.items[t.no])w.also.push({...o,no:t.no});else w.items[t.no]=o}
 w.empty=r.empty.map(e=>({r:e.r,c:e.c,u:f(e.x,3),wy:f((1-e.y)*w.height,2),box:[f(e.x),f(e.y),f(e.w),f(e.h)]}));
 const at=Date.now();w.shots=[{pano:true,img:await Tags.dataUrl(r.small),sec:[0,1],w:r.w,h:r.h,at}];await Tags.set('pano:'+w.id,{at,blob:r.blob});return w};
