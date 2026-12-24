/* Only in a skin preview (/?skin-preview=…, opened from Core in the admin): a bar that says so, and nothing goes to the shop: no pre-order, no message,
   no visit is counted. The skin customers see does not change. */
(()=>{
 const name=document.currentScript.dataset.skin,LOOK=/^(visit|pview)$/;
 const no=()=>Promise.resolve(new Response(JSON.stringify({ok:false,error:'This is only a preview. Nothing was sent.'}),{headers:{'Content-Type':'application/json'}}));
 const get=window.fetch.bind(window),url=a=>{try{return new URL(a&&a.url||a,location.href)}catch{return null}};
 window.fetch=(a,o)=>{const u=url(a),m=String(o&&o.method||a&&a.method||'GET').toUpperCase();return u&&(m!=='GET'||LOOK.test(u.searchParams.get('action')||''))?no():get(a,o)};
 navigator.sendBeacon=()=>true;
 window.ferosaPreview=1;window.gtag=()=>{};   // no visit in Google's counts either (index.html looks at this mark)
 function bar(){
  if(document.getElementById('skinPreview'))return;const b=document.createElement('div');b.id='skinPreview';
  b.style.cssText='position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:2147483000;display:flex;align-items:center;gap:12px;max-width:calc(100vw - 20px);box-sizing:border-box;padding:9px 10px 9px 16px;border-radius:999px;background:#2b2230;color:#fff;font:600 14px/1.3 system-ui,-apple-system,"Segoe UI",Arial,sans-serif;box-shadow:0 8px 28px #0005';
  const t=document.createElement('span');t.textContent=name?'👁️ Preview: '+name+' · Not Live':'👁️ That skin is not in the system';
  const x=document.createElement('button');x.type='button';x.textContent='Close Preview';x.style.cssText='all:unset;cursor:pointer;white-space:nowrap;padding:7px 14px;border-radius:999px;background:#fff;color:#2b2230;font-weight:700';
  x.onclick=()=>{window.close();setTimeout(()=>location.replace('admin.html'),200)};b.append(t,x);document.body.append(b);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bar,{once:true});else bar();
})();
