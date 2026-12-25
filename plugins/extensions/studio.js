/* The Studio: the 3D jewellery designer, opened by the first tab on a phone (phone-app.js loads this file at the first press).
   WHEN THE APP IS READY: put its address in APP, such as 'https://design.ferosah.com/'. Nothing else has to change. Empty = the "Coming Soon" page.
   The app stays open behind the shop, so a design is still there when the customer comes back. It hands a design to the cart with sendToShop() of app/shop.mjs. */
(()=>{
 const APP='';
 if(window.ferosaStudio)return;
 const root=document.documentElement,css=document.createElement('style');css.textContent=`
#studio{position:fixed;inset:0 0 calc(58px + env(safe-area-inset-bottom));z-index:29;background:var(--bg);color:var(--ink);display:flex;flex-direction:column;animation:stIn .28s ease-out}#studio[hidden]{display:none}
#studio iframe{flex:1;width:100%;border:0;display:block}#studio .st-wait{position:absolute;inset:0;display:grid;place-content:center;color:var(--muted);font-size:15px;pointer-events:none}
#studio .st-soon{margin:auto;padding:24px;max-width:340px;text-align:center}#studio .st-soon h2{margin:18px 0 8px;font-size:25px;color:var(--ink)}#studio .st-soon p{margin:0;font-size:16px;line-height:1.55;color:var(--muted)}
#studio .st-soon span{display:inline-block;margin-top:18px;padding:8px 18px;border-radius:99px;background:var(--accent-soft);border:1px solid var(--line);color:var(--ink);font-weight:600;font-size:14px}
#studio svg{width:150px;height:150px}#studio svg g{transform-origin:75px 75px;animation:stTurn 40s linear infinite}
html.studio-on{overflow:hidden}html.studio-on .et-float{display:none!important}
@keyframes stIn{from{opacity:0;transform:translateY(14px)}}@keyframes stTurn{to{transform:rotate(1turn)}}@media(prefers-reduced-motion:reduce){#studio,#studio svg g{animation:none}}
@media(min-width:641px){#studio{bottom:0}}`;document.head.append(css);
 const box=document.createElement('section');box.id='studio';box.hidden=true;box.tabIndex=-1;box.setAttribute('aria-label','Studio');
 const ring=Array.from({length:14},(_,i)=>{const a=i*Math.PI/7;return `<circle cx="${(75+54*Math.cos(a)).toFixed(1)}" cy="${(75+54*Math.sin(a)).toFixed(1)}" r="${i%7?9.5:13}" fill="var(--accent${i%2?'-2,#c25e8f':''})"/><circle cx="${(72+54*Math.cos(a)).toFixed(1)}" cy="${(72+54*Math.sin(a)).toFixed(1)}" r="2.6" fill="#fff" opacity=".65"/>`}).join('');
 box.innerHTML=APP?'<div class="st-wait" role="status">Opening the Studio…</div>':`<div class="st-soon"><svg viewBox="0 0 150 150" aria-hidden="true"><circle cx="75" cy="75" r="54" fill="none" stroke="var(--line)" stroke-width="2"/><g>${ring}</g></svg><h2>Bead Studio</h2><p>Design your own jewellery in 3D with beads from our shop, then send it straight to your cart.</p><span>Coming Soon</span></div>`;
 document.body.append(box);
 let frame,asked=false;const rest=()=>[...document.body.children].filter(e=>e.matches('header,.wrap,main,footer,.catbar'));
 const show=on=>{if(on===!box.hidden)return;
  if(on&&APP&&!frame){frame=document.createElement('iframe');frame.title='Bead Studio';frame.allow='fullscreen; clipboard-write';frame.onload=()=>box.querySelector('.st-wait')?.remove();frame.src=APP;box.append(frame)}
  box.hidden=!on;root.classList.toggle('studio-on',on);rest().forEach(e=>{e.inert=on});if(on)box.focus({preventScroll:true});dispatchEvent(new CustomEvent('ferosa-studio',{detail:on}))};
 /* the phone's own Back button closes the Studio too */
 const open=()=>{if(!box.hidden)return;if(location.hash!=='#studio')history.pushState({studio:1},'',location.pathname+location.search+'#studio');show(true)};
 const close=()=>{if(box.hidden)return;if(location.hash==='#studio')history.replaceState({},'',location.pathname+location.search);show(false)};
 addEventListener('popstate',()=>show(location.hash==='#studio'));
 /* a finished design: only from the app's own address, and only product numbers; the shop shows the list and asks first */
 addEventListener('message',e=>{if(!APP||asked||e.origin!==new URL(APP).origin||e.source!==frame?.contentWindow||e.data?.ferosa!=='design'||!/^#add=[\w*,\-%&=.~!'()]{3,6000}$/.test(e.data.hash||''))return;
  close();location.hash=e.data.hash;if(!window.ferosaDesign){const s=document.createElement('script');s.src='plugins/extensions/design-cart.js?v=2';document.head.append(s);asked=true;s.onload=s.onerror=()=>{asked=false}}});
 window.ferosaStudio={open,close,get on(){return !box.hidden}};
})();
