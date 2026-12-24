/* The </> button beside every plugin, skin and the Core: copies its code with everything an AI needs to know, so one piece can be worked on alone.
   In 🧩 Core. The part that makes the text loads at the first press.
   Core is also the only list of plugins: Menu → Plugins opens the same window, and a plugin's button in the Menu carries the name and icon it has in Core. */
(()=>{ let kit;
 const need=()=>kit||(kit=(async()=>{ const v=(await (await fetch('plugins/index.json',{cache:'no-cache'})).json()).packages['code-editor'].version;
  const one=n=>new Promise((ok,no)=>{ const s=document.createElement('script');s.src='plugins/code-editor/app/'+n+'.js?v='+v;s.onload=ok;s.onerror=no;document.head.append(s) });
  window.ferosaCode=window.ferosaCode||(async L=>{ for(const n of L)if(!(ferosaCode.got||(ferosaCode.got={}))[n]){ await one(n);ferosaCode.got[n]=1 } });
  await ferosaCode(['packs','prompt']) })().catch(e=>{ kit=null;throw e }));
 async function copy(id,b){ const old=b.textContent;b.disabled=true;b.textContent='…'; let name='';
  const text=need().then(()=>id==='core'?coText.core():coText.plugin(id)).then(r=>{ name=r.name;return r.text });
  try{ // the clipboard is asked at once, inside the press, so phones and Safari allow it too
   if(window.ClipboardItem&&navigator.clipboard&&navigator.clipboard.write)await navigator.clipboard.write([new ClipboardItem({'text/plain':text.then(t=>new Blob([t],{type:'text/plain'}))})]);else await navigator.clipboard.writeText(await text);
   const n=(await text).length;b.textContent='✓';toast('Copied '+name+': '+Math.round(n/1024)+' KB, about '+Math.round(n/3500)+',000 tokens') }
  catch(e){ console.error('[copy]',e);b.textContent='!';toast('⚠️ Could not copy: '+(e.message||e)) }
  setTimeout(()=>{ b.textContent=old;b.disabled=false },1600) }
 const button=(id,name,cls)=>{ const b=document.createElement('button');b.type='button';b.className=cls;b.dataset.code=id;b.textContent='</>';b.title='Copy code and prompt';b.setAttribute('aria-label','Copy code and prompt of '+name);b.onclick=e=>{ e.preventDefault();e.stopPropagation();copy(id,b) };return b };
 /* 🧩 Core */
 function core(root){ if(!root.querySelector('.win'))return;
  if(!root.querySelector('#cpCss')){ const c=document.createElement('style');c.id='cpCss';c.textContent='@media(min-width:641px){.win{width:min(1000px,95vw)}}.pk{gap:8px}.mini{padding-inline:9px}.mini[data-code]{padding-inline:7px;font-family:ui-monospace,Consolas,monospace;font-size:11.5px}@media(max-width:640px){.pk{flex-wrap:wrap}.pk .tx{flex:1 1 90px}}';root.append(c) }
  for(const c of root.querySelectorAll('label.pk')){ const i=c.querySelector('input'),id=i&&i.value;if(!id||id==='none'||c.querySelector('[data-code]'))continue; const act=c.querySelector('button'),b=button(id,c.querySelector('b').textContent,'mini');act?act.before(b):c.append(b) }
  const first=[...root.querySelectorAll('h2')].find(h=>h.nextElementSibling&&h.nextElementSibling.querySelector('input[name=plugin]'));
  if(first&&!root.querySelector('[data-corecard]')){ const d=document.createElement('div');d.className='pk on';d.dataset.corecard='';d.style.cursor='default';d.innerHTML='<input type="checkbox" checked disabled aria-label="Always on"><span class="ic">🧩</span><span class="tx"><b>Core</b></span>';d.append(button('core','Core','mini'));first.nextElementSibling.prepend(d) } }
 /* a plugin the old Plugins window had switched off for customers: Core shows it, and one press brings it back */
 let off={};
 function paused(root){ for(const i of root.querySelectorAll('input[name=plugin]')){ const c=i.closest('label'),has=c.querySelector('[data-paused]');
  if(off[i.value]!==true){ has&&has.remove();continue } if(has)continue;
  const b=document.createElement('button');b.type='button';b.className='mini';b.dataset.paused=b.dataset.off='';b.textContent='Switch On';b.title='Hidden from customers';
  b.onclick=async e=>{ e.preventDefault();e.stopPropagation();b.disabled=true;try{ const j=await inboxPost('admin.plugins',{set:{[i.value]:true}});if(!j||!j.ok)throw Error('no answer');delete off[i.value];b.remove() }catch(err){ b.disabled=false;toast('⚠️ '+inboxMsg(err)) } };
  (c.querySelector('[data-code]')||c.lastChild).before(b) } }
 async function flags(root){ try{ /* asked like a visitor: with the owner's key the answer has no list */ const j=await Backend.get({action:'public'}),st=j&&j.config&&j.config.plugins||{};off={};for(const k in st)if(st[k]===false)off[k]=true;paused(root) }catch(e){} }
 /* the Menu */
 function names(){ if(typeof SHELL_PLUGINS==='undefined')return;
  for(const p of SHELL_PLUGINS){ const t=!p.partOf&&document.querySelector('#menuOv [data-plugin="'+p.id+'"]'),b=t&&t.querySelector('b'),ic=t&&t.querySelector('.mic');if(!b)continue;
   const n=[...b.childNodes].find(x=>x.nodeType===3&&x.nodeValue.trim());if(n&&n.nodeValue.trim()!==p.name)n.nodeValue=p.name+(b.children.length?' ':'');if(ic&&p.icon)ic.textContent=p.icon } }
 const plugins=()=>ShellCore.openInstaller();
 function start(){ let root;const eye=new MutationObserver(()=>{ core(root);paused(root) });
  new MutationObserver(()=>{ const h=document.getElementById('shellCore');if(h&&h.shadowRoot&&h.shadowRoot!==root){ eye.disconnect();root=h.shadowRoot;eye.observe(root,{childList:true});core(root);flags(root) } }).observe(document.body,{childList:true});
  names();window.plOpen=plugins;
  document.addEventListener('click',e=>{ if(e.target.closest&&e.target.closest('#menuOv [data-go="plugins"]')){ e.preventDefault();e.stopImmediatePropagation();plugins() } },true) }
 document.readyState==='loading'?document.addEventListener('DOMContentLoaded',start,{once:true}):start() })();
