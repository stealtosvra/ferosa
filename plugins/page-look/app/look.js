/* Page Look on a page of its own: the visitor's light or dark, the shop's colours, and the button to switch. Runs before the page is drawn, so nothing flashes */
(()=>{const h=document.documentElement,mq=matchMedia('(prefers-color-scheme: dark)'),sys=()=>mq.matches?'dark':'light',get=k=>{try{return localStorage.getItem(k)}catch{return null}};
 const want=()=>{const v=get('shell-theme');if(v==='dark'||v==='light')return v;try{const o=JSON.parse(v);if(o&&o.sys===sys())return o.t}catch{}return sys()};
 const names=['bg','panel','ink','muted','line','accent','head'],ok=v=>/^(#[0-9a-f]{3,8}|rgba?\([\d., %/]+\))$/i.test(v);
 const draw=()=>{const t=want();h.dataset.theme=t;let L={};try{L=(JSON.parse(get('shop-look'))||{})[t]||{}}catch{}
  for(const n of names){const v=!print&&L[n];v&&ok(v)?h.style.setProperty('--lk-'+n,v):h.style.removeProperty('--lk-'+n)}
  if(btn){const d=t==='dark';btn.textContent=d?'☀️ Light':'🌙 Dark';btn.setAttribute('aria-label',d?'Switch to light mode':'Switch to dark mode')}};
 let btn=null,print=false;draw();
 addEventListener('beforeprint',()=>{print=true;draw()});addEventListener('afterprint',()=>{print=false;draw()});
 mq.addEventListener('change',draw);addEventListener('storage',draw);addEventListener('pageshow',draw);
 document.addEventListener('DOMContentLoaded',()=>{const row=document.querySelector('header .in');if(!row)return;btn=document.createElement('button');btn.type='button';btn.className='lk-btn';
  btn.onclick=()=>{const t=want()==='dark'?'light':'dark';try{t===sys()?localStorage.removeItem('shell-theme'):localStorage.setItem('shell-theme',JSON.stringify({t,sys:sys()}))}catch{}draw()};
  row.querySelector('.brand')?.after(btn);draw()})})();
