/* The Bead Studio in the shop: the 3D jewellery designer (studio/), opened by the first tab on a phone and by "Studio" beside the cart on a desktop and in the admin. phone-app.js or open.js loads this file at the first press.
   Who may use it stands in plugins/bead-studio/settings.json (Menu > Bead Studio): signed-in customers, or later only those with enough collected orders. The app stays open behind the shop, so a design is still there when the customer comes back.
   It talks to the shop through app/studio-bridge.js: ready, home, and a finished design for the cart. */
(()=>{
 const APP='studio/',CFG='plugins/bead-studio/settings.json';
 if(window.ferosaStudio)return;
 const root=document.documentElement,css=document.createElement('style');css.textContent=`
#studio{position:fixed;inset:0 0 calc(58px + env(safe-area-inset-bottom));z-index:29;background:var(--bg);color:var(--ink);display:flex;flex-direction:column;animation:stIn .28s ease-out}#studio[hidden]{display:none}#studio:focus{outline:0}
#studio iframe{flex:1;width:100%;border:0;display:block}#studio .st-wait{position:absolute;inset:0;display:grid;place-content:center;color:var(--muted);font-size:15px;pointer-events:none}
#studio .st-soon{margin:auto;padding:24px;max-width:340px;text-align:center}#studio .st-soon h2{margin:18px 0 8px;font-size:25px;color:var(--ink)}#studio .st-soon p{margin:0;font-size:16px;line-height:1.55;color:var(--muted)}
#studio .st-soon>span{display:inline-block;margin-top:18px;padding:8px 18px;border-radius:99px;background:var(--accent-soft);border:1px solid var(--line);color:var(--ink);font-weight:600;font-size:14px}
#studio .st-soon>svg{width:150px;height:150px}#studio .st-soon>svg g{transform-origin:75px 75px;animation:stTurn 40s linear infinite}
html.studio-on{overflow:hidden}html.studio-on :is(.et-float,#dpBtn,#arrOwn){display:none!important}
@keyframes stIn{from{opacity:0;transform:translateY(14px)}}@keyframes stTurn{to{transform:rotate(1turn)}}@media(prefers-reduced-motion:reduce){#studio,#studio .st-soon>svg g{animation:none}}
#studio iframe[hidden]{display:none}#studio .st-gsi{display:flex;justify-content:center;margin-top:18px;min-height:44px}#studio .st-bad{position:absolute;inset:0;margin:auto;height:max-content}#studio .st-bad .btn{min-height:44px;margin-top:16px}
/* on a phone the Studio brings its own bar with Home in it, so the shop's bar steps aside */
@media(max-width:640px){html.studio-app #studio{bottom:0;padding-bottom:env(safe-area-inset-bottom);background:var(--panel);z-index:46}html.studio-app #pTabs{display:none!important}}
@media(min-width:641px){#studio{top:var(--st-top,0px);bottom:0}}`;document.head.append(css);
 const box=document.createElement('section');box.id='studio';box.hidden=true;box.tabIndex=-1;box.setAttribute('aria-label','Studio');
 const ring=Array.from({length:14},(_,i)=>{const a=i*Math.PI/7;return `<circle cx="${(75+54*Math.cos(a)).toFixed(1)}" cy="${(75+54*Math.sin(a)).toFixed(1)}" r="${i%7?9.5:13}" fill="var(--accent${i%2?'-2,#c25e8f':''})"/><circle cx="${(72+54*Math.cos(a)).toFixed(1)}" cy="${(72+54*Math.sin(a)).toFixed(1)}" r="2.6" fill="#fff" opacity=".65"/>`}).join('');
 box.innerHTML=APP?'':`<div class="st-soon"><svg viewBox="0 0 150 150" aria-hidden="true"><circle cx="75" cy="75" r="54" fill="none" stroke="var(--line)" stroke-width="2"/><g>${ring}</g></svg><h2>Bead Studio</h2><p>Design your own jewellery in 3D with beads from our shop, then send it straight to your cart.</p><span>Coming Soon</span></div>`;
 document.body.append(box);
 let frame,asked=false,timer,back=0;const wide=()=>innerWidth>640,bar=document.querySelector('.topbar'),rest=()=>[...document.body.children].filter(e=>e.matches('.wrap,main,footer,.footer-note,.catbar')||!wide()&&e.matches('header'));
 /* ---- who may come in ---- */
 let cfg,watch;const staff=window.MODE==='admin'||location.pathname.endsWith('/admin.html'),rules=()=>fetch(CFG,{cache:'no-cache'}).then(r=>r.ok?r.json():{}).catch(()=>({})).then(j=>cfg=j),acct=()=>typeof ACCT!=='undefined'&&typeof acctOn==='function'&&acctOn(),bought=()=>(ACCT.data&&ACCT.data.orders||[]).filter(o=>o.status==='collected').length;
 const stop=()=>{const a=cfg&&cfg.access||{};if(staff||!acct())return '';if(!ACCT.user&&(a.signIn!==false||a.sales&&a.sales.on))return 'sign';return a.sales&&a.sales.on&&!bought1&&bought()<(+a.sales.min||1)?'sales':''};
 const word=t=>cfg&&cfg.texts&&cfg.texts[t]||t,safe=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
 const bare=on=>root.classList.toggle('studio-app',on);
 const door=why=>{bare(false);const a=cfg.access||{},min=a.sales&&+a.sales.min||1,n=why==='sales'?bought():0;let g=box.querySelector('.st-door');if(!g){g=document.createElement('div');g.className='st-soon st-door';box.append(g)}if(frame)frame.hidden=true;box.querySelector('.st-wait')?.remove();
  g.innerHTML=`<svg viewBox="0 0 150 150" aria-hidden="true"><circle cx="75" cy="75" r="54" fill="none" stroke="var(--line)" stroke-width="2"/><g>${ring}</g></svg><h2>${safe(why==='sign'?word('Sign In to Use the Bead Studio'):word('The Studio Opens After a Few Orders'))}</h2><p>${safe(why==='sign'?word('It is free. Your account keeps your orders and designs together.'):word('Collect a few orders from the shop and the Studio is yours to use.'))}</p>${why==='sign'?'<div class="st-gsi"></div>':`<span>${Math.min(n,min)} of ${min} collected</span>`}`;
  if(why==='sign'){const el=g.querySelector('.st-gsi'),own=()=>{el.innerHTML='<button type="button" class="btn primary">Sign In</button>';el.firstChild.onclick=()=>{if(typeof openAcct==='function')openAcct()}};Promise.resolve(typeof loadGis==='function'?loadGis():Promise.reject()).then(()=>google.accounts.id.renderButton(el,{theme:root.dataset.theme==='dark'?'filled_black':'outline',size:'large',shape:'pill',text:'continue_with',width:260})).catch(own)}
  clearInterval(watch);watch=setInterval(()=>{if(box.hidden)return clearInterval(watch);if(stop()!==why){clearInterval(watch);enter()}},700)};
 const enter=async()=>{if(!cfg){if(!frame)box.innerHTML='<div class="st-wait" role="status">Opening the Studio…</div>';await rules()}if(stop()==='sales'&&!ACCT.data&&typeof acctRefresh==='function')await acctRefresh().catch(()=>{});const why=stop();if(why)return door(why);box.querySelector('.st-door')?.remove();if(frame){frame.hidden=false;bare(true)}else start()};
 const start=()=>{bare(true);box.innerHTML='<div class="st-wait" role="status">Opening the Studio…</div>';frame=document.createElement('iframe');frame.title='Bead Studio';frame.allow='fullscreen; clipboard-write';frame.onload=()=>box.querySelector('.st-wait')?.remove();frame.src=APP+((/&(design=[\w-]+)/.exec(location.hash)||[])[1]?'#'+/&(design=[\w-]+)/.exec(location.hash)[1]:'');box.append(frame);clearTimeout(timer);timer=setTimeout(bad,45000)};
 const bad=()=>{if(!frame)return;bare(false);frame.remove();frame=null;box.innerHTML='<div class="st-soon st-bad" role="alert"><h2>The Studio Did Not Open</h2><p>Check your connection and try again. Your last design is kept on this device.</p><button type="button" class="btn primary">Try Again</button></div>';box.querySelector('button').onclick=start};
 const show=on=>{if(on===!box.hidden)return;
  if(on){back=scrollY;if(wide()){scrollTo(0,0);box.style.setProperty('--st-top',Math.max(0,Math.round(bar?bar.getBoundingClientRect().bottom:0))+'px')}enter()}else if(wide())requestAnimationFrame(()=>scrollTo(0,back));
  box.hidden=!on;root.classList.toggle('studio-on',on);if(!on)bare(false);rest().forEach(e=>{e.inert=on});if(on)box.focus({preventScroll:true});dispatchEvent(new CustomEvent('ferosa-studio',{detail:on}))};
 /* the phone's own Back button closes the Studio too */
 /* a design to look at: a kit that the customer bought opens for everyone who is signed in */
 let bought1=false;const view=code=>{if(!/^[\w-]{20,8000}$/.test(code||''))return open();bought1=true;if(frame){frame.remove();frame=null}history.pushState({studio:1},'',location.pathname+location.search+'#studio&design='+code);show(true)};
 const open=()=>{if(!box.hidden)return;if(!/^#studio(&|$)/.test(location.hash))history.pushState({studio:1},'',location.pathname+location.search+'#studio');show(true)};
 const close=()=>{if(box.hidden)return;if(/^#studio(&|$)/.test(location.hash))history.replaceState({},'',location.pathname+location.search);show(false)};
 addEventListener('popstate',()=>show(/^#studio(&|$)/.test(location.hash)));
 /* a finished design: only from the app's own address, and only product numbers; the shop shows the list and asks first */
 addEventListener('message',e=>{const m=e.data;if(!frame||e.origin!==new URL(APP,location.href).origin||e.source!==frame.contentWindow||!m)return;
  if(m.ferosa==='ready')return clearTimeout(timer);if(m.ferosa==='failed')return bad();if(m.ferosa==='home')return close();
  if(m.ferosa==='kit'&&m.kit&&Array.isArray(m.kit.parts)){close();if(staff){if(typeof bstKits==='function')bstKits(m.kit);return}
   if(typeof mkOpen!=='function'||typeof mkOn==='function'&&!mkOn()){if(typeof toast==='function')toast('The marketplace is closed right now.');return}
   try{localStorage.setItem('ferosa-kit',JSON.stringify(m.kit))}catch{}if(typeof MK!=='undefined')MK.draft=null;return mkOpen(true,'sell')}
  if(asked||m.ferosa!=='design'||!/^#add=[\w*,\-%&=.~!'()]{3,6000}$/.test(m.hash||''))return;
  close();location.hash=e.data.hash;if(!window.ferosaDesign){const s=document.createElement('script');s.src='plugins/extensions/design-cart.js?v=2';document.head.append(s);asked=true;s.onload=s.onerror=()=>{asked=false}}});
 window.ferosaStudio={open,close,view,get on(){return !box.hidden}};
})();
