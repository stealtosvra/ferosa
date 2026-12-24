/* Deliveries: the buttons, and handing the page or the text to the driver. */
(()=>{
 const P=Dx.place,say=t=>{const e=$('#dxSay');if(e)e.textContent=t||''},name=()=>'Deliveries '+(($('#dlaDay')||{}).value||new Date(Date.now()+-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10))+'.html';
 const near=async()=>{const S=Dx.stops();if(!S.some(r=>r.lat))return false;try{return await Dx.close(S)}catch(e){say('🏪 '+e.message);return false}};
 const sure=()=>{const n=Dx.stops().filter(r=>Dx.missing(r).length).length;return !n||confirm(`${n} stop${n===1?' still has':'s still have'} something missing. The page says so to the driver. Continue?`)};
 const act={
  open:no=>{const same=Dx.openNo===no;if(DLA.tab==='out'||DLA.tab==='plan'||DLA.tab==='all');Dx.openNo=same?'':no;if(!same&&DLA.tab==='plan'&&DLA.region&&Dx.find(no).region!==DLA.region)DLA.region='';Dx.redraw();if(same)return;const c=document.querySelector(`[data-dxcard="${CSS.escape(no)}"]`);if(c)c.closest('.dla-row').scrollIntoView({block:'nearest',behavior:'smooth'});const r=Dx.find(no);if(r.lat){Dx.fly(r);Dx.close([r]).then(g=>g&&Dx.openNo===no&&!document.activeElement?.closest?.('.dx-card')&&Dx.redraw()).catch(()=>{})}},
  fly:no=>{Dx.fly(Dx.find(no),true);$('#dlaMap')&&$('#dlaMap').scrollIntoView({block:'nearest',behavior:'smooth'})},put:no=>Dx.put(Dx.find(no)),paste:no=>Dx.paste(no),right:no=>{Dx.save(Dx.find(no),{pin:'owner',area:false});Dx.redraw()},
  pick:no=>{DLA.sel.has(no)?DLA.sel.delete(no):DLA.sel.add(no);DLA.route=null;Dx.redraw()},fit:()=>Dx.fit(),me:()=>Dx.me(),full:()=>Dx.full(),up:(_,d)=>Dx.swap(+d.i,+d.i-1),down:(_,d)=>Dx.swap(+d.i,+d.i+1),
  near:async()=>{say('Looking for landmarks…');if(await near())Dx.redraw()},
  copy:async()=>{await near();try{await navigator.clipboard.writeText(Dx.asText());toast('Copied')}catch{toast('Copying was not allowed')}},
  text:async()=>{const t=Dx.asText(),u=P.phone(Dx.run.phone)?P.wa(Dx.run.phone,t):'https://wa.me/?text='+encodeURIComponent(t);if(u.length>7500){try{await navigator.clipboard.writeText(t)}catch{}open(P.phone(Dx.run.phone)?P.wa(Dx.run.phone):'https://web.whatsapp.com/','_blank','noopener');toast('The text is long: it was copied, paste it in the chat');return}open(u,'_blank','noopener')},
  // made first, shared with a second press: phones only open the share menu right after a press
  page:async(_,d,b)=>{if(b.dxFile){const f=b.dxFile;if(navigator.canShare&&navigator.canShare({files:[f]}))try{await navigator.share({files:[f],title:f.name});return}catch(e){if(e.name==='AbortError')return}save(f);return}
   if(!sure())return;b.disabled=true;try{say('Looking for landmarks…');await near();const h=await Dx.page({say});const f=new File([h],name(),{type:'text/html'});b.dxFile=f;b.textContent=navigator.canShare&&navigator.canShare({files:[f]})?'📲 Share It Now':'⬇ Save Driver Page';say('Ready. It holds names, addresses and phone numbers: send it only to the driver.')}finally{b.disabled=false}},
  print:async(_,d,b)=>{if(!sure())return;b.disabled=true;try{say('Looking for landmarks…');await near();const h=await Dx.page({say,live:false});document.getElementById('dxPrint')?.remove();const i=document.createElement('iframe');i.id='dxPrint';i.title='Driver sheet';i.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';i.srcdoc=h;document.body.append(i);await new Promise(r=>{i.onload=r});await Promise.all([...i.contentDocument.images].map(x=>x.decode().catch(()=>{})));say('');i.contentWindow.focus();i.contentWindow.print()}finally{b.disabled=false}}
 };
 const save=f=>{const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)};
 Dx.start=()=>{if(Dx.on)return;Dx.on=true;const ov=$('#dlvOv');
  ov.addEventListener('click',e=>{const b=e.target.closest('[data-dx]');if(!b||!act[b.dataset.dx])return;e.stopPropagation();e.preventDefault();Promise.resolve(act[b.dataset.dx](b.dataset.no,b.dataset,b)).catch(x=>{console.error('[deliveries]',x);say('');toast('⚠️ '+(typeof inboxMsg==='function'&&!/[a-z] /.test(x.message||'')?inboxMsg(x):x.message||x))})},true);
  ov.addEventListener('input',e=>{const t=e.target;if(t.dataset.dxf)Dx.field(t);else if(t.dataset.dxr)Dx.setRun(t)});ov.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset.dxpaste){e.preventDefault();Dx.paste(e.target.dataset.dxpaste)}});
  // a planned route looks for its landmarks by itself
  let last=null;new MutationObserver(()=>{if(DLA.route&&DLA.route!==last){last=DLA.route;near().then(g=>g&&!document.activeElement?.matches?.('#dlvOv input,#dlvOv textarea')&&Dx.redraw())}}).observe($('#dlvBody'),{childList:true});
  const load=dlaLoad;window.dlaLoad=async()=>{await load();if(DLA.d&&$('#dlvBody .dla-wrap,#dlvBody .dla-tbl,#dlvBody .geo-set,#dlvBody .acct-empty')){await Dx.fill().catch(x=>console.error('[deliveries]',x));dlaDraw()}};
  // guesses are guesses: what Find On Map answers is remembered as one
  const post=inboxPost;window.inboxPost=async(a,d)=>{const j=await post(a,d);if(a==='admin.deliveryGeocode'&&j&&j.ok)for(const [no,g] of Object.entries(j.results||{})){const r=DLA.d&&Dx.find(no);if(r&&g.lat)Dx.save(r,{pin:'found',area:!!g.partial,close:null})}return j}};
})();
