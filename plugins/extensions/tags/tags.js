/* Tag tools: the small part that is always there. It puts the Tag Scanner in the menu and in the Counter, and fetches everything else (Store Mapper, trainer,
   scanner, and with them the reading and picture libraries) only when one of those windows opens. The shop itself never loads any of it. */
(()=>{
 if(typeof wallOpen!=='function'||typeof lpOpen!=='function')return;   // the Store Map plugin is switched off
 const Tags=self.Tags={v:'2'},base='plugins/extensions/tags/',had={},PARTS={map:['core','grid','tables','view','mapper'],tables:['core','grid','tables'],fill:['track','frames','fill'],card:['card'],train:['core','train'],live:['core','track','paint','live']};
 const file=f=>had[f]||(had[f]=new Promise((ok,no)=>{const s=document.createElement('script');s.src=base+f+'.js?v='+Tags.v;s.onload=ok;s.onerror=()=>{had[f]=null;s.remove();no(Error('This tool could not be fetched. Check the internet connection and try again.'))};document.head.append(s)}));
 const look=()=>had.css||(had.css=new Promise(ok=>{const l=document.createElement('link');l.rel='stylesheet';l.href=base+'tags.css?v='+Tags.v;l.onload=l.onerror=()=>ok();document.head.append(l)}));
 Tags.load=async part=>{await look();for(const f of PARTS[part]||[part])await file(f)};
 const first=(name,part,then)=>{const old=window[name];if(typeof old!=='function')return;window[name]=async(...a)=>{try{await Tags.load(part)}catch(e){toast(e.message);return}return then?then(...a):old(...a)}};
 first('wallOpen','map');first('wallMapOpen','tables');first('pfOpen','tables');first('lpOpen','train',(...a)=>Tags.train(...a));
 Tags.live=o=>Tags.load('live').then(()=>Tags.scan(o||{})).catch(e=>toast(e.message));
 // the Counter: a scan button beside the number box, and the amount beside the QR code
 if(typeof ctrOpen==='function'){
  const open=ctrOpen,qr=ctrQr;window.ctrOpen=async(...a)=>{const r=await open(...a),n=document.querySelector('#ctrOv .ctr-left>.ctr-num');if(n&&!document.getElementById('ctrScan')){await look();n.insertAdjacentHTML('afterend','<button class="btn" type="button" id="ctrScan">📷 Scan Tags</button>');document.getElementById('ctrScan').onclick=()=>Tags.live({counter:true})}return r};
  window.ctrQr=(...a)=>{const r=qr(...a),p=document.querySelector('#ctrQr .ctr-qrbox p');if(p&&!p.querySelector('.tg-due')){const n=CTR.lines.reduce((s,l)=>s+l.qty,0),t=document.getElementById('ctrTot');p.insertAdjacentHTML('afterbegin',`<strong class="tg-due">${esc(t?t.textContent:'')}<small>${n} item${n===1?'':'s'}</small></strong>`)}return r}}
 const tile=()=>{const next=document.querySelector('#menuOv [data-go="counter"]')||document.querySelector('#menuOv [data-go="storemap"]');if(!next||document.getElementById('tagScan'))return;const b=document.createElement('button');b.type='button';b.className='card mtile';b.id='tagScan';b.innerHTML='<span class="mic">📷</span><b>Tag Scanner</b><small>Point the camera at tags: find an item or add it to the Counter</small>';b.onclick=()=>{closeOv('#menuOv');Tags.live()};next.after(b)};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',tile,{once:true});else tile();
})();
