/* ---------- Edit Text: the ✏️ on links ---------- a link opens on the first press, so it can't be double-clicked. Pointing at one (or reaching it with Tab) shows ✏️ beside it, as buttons have */
(()=>{ if(ET.linkPen) return; const p=ET.linkPen=document.createElement('button'); p.type='button'; p.className='et-pen'; p.textContent='✏️'; p.title='Edit this link\'s words'; p.setAttribute('aria-label',p.title); p.hidden=true; document.body.appendChild(p); let at=null, t=0;
 const NO='.et-bar,.et-box,.et-page,.et-in,.t-tip,.t-btnbox,.card.item,[data-edit],[data-noedit],#shellCore,.leaflet-container';
 const text=a=>{ const w=document.createTreeWalker(a,NodeFilter.SHOW_TEXT); let n; while((n=w.nextNode())) if(/\p{L}/u.test(n.nodeValue)) return n; return null; };
 const ok=a=>a&&a.isConnected&&!a.closest(NO)&&!(typeof TXT!=='undefined'&&a.matches('.btn,[role=button]'))&&!document.querySelector('.et-in')&&!document.documentElement.classList.contains('arr-on')&&text(a);
 // on the last line of the link, just after its words, inside the window
 const put=()=>{ const r=[...at.getClientRects()].pop(); if(!r||!r.width||r.bottom<0||r.top>innerHeight) return hide(); p.style.left=Math.min(innerWidth-26,r.right-4)+'px'; p.style.top=Math.max(2,r.top-14)+'px'; p.hidden=false; };
 const hide=()=>{ p.hidden=true; at=null; }, soon=()=>{ clearTimeout(t); t=setTimeout(hide,450); }, show=a=>{ clearTimeout(t); at=a; put(); };
 document.addEventListener('mouseover',e=>{ const a=e.target instanceof Element&&e.target.closest('a[href]'); if(a&&a!==at&&ok(a)) show(a); else if(a&&a===at) clearTimeout(t); });
 document.addEventListener('mouseout',e=>{ if(at&&e.target instanceof Element&&at.contains(e.target)&&!(e.relatedTarget&&(at.contains(e.relatedTarget)||e.relatedTarget===p))) soon(); });
 document.addEventListener('focusin',e=>{ const a=e.target instanceof Element&&e.target.closest('a[href]'); if(a&&a.matches(':focus-visible')&&ok(a)) show(a); });
 p.onmouseenter=()=>clearTimeout(t); p.onmouseleave=soon; p.onmousedown=e=>e.preventDefault();
 p.onclick=e=>{ e.preventDefault(); e.stopPropagation(); const a=at, n=a&&text(a); if(!n) return; hide(); const g=document.createRange(); g.selectNodeContents(n); const r=g.getClientRects()[0]||a.getBoundingClientRect(); ET.act(a,r.left+r.width/2,r.top+r.height/2); };
 addEventListener('scroll',()=>{ if(at) at.isConnected?put():hide(); },{passive:true,capture:true}); })();
