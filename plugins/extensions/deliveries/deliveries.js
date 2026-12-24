/* Deliveries, the part that is always in the admin: everything else is fetched when Menu → Deliveries opens for the first time.
   The files here replace a few functions of the locked Deliveries package by name (rows, route, map). They hold no secrets. */
(()=>{
 if(typeof dlvOpen!=='function'||typeof DLA==='undefined')return;   // the plugin is switched off
 const Dx=self.Dx={v:'1'},base='plugins/extensions/deliveries/';let ready=null;
 const file=f=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=base+f+'.js?v='+Dx.v;s.onload=ok;s.onerror=()=>{s.remove();no(Error('This tool could not be fetched. Check the internet connection and try again.'))};document.head.append(s)});
 const get=()=>ready||(ready=(async()=>{const l=document.createElement('link');l.rel='stylesheet';l.href=base+'deliveries.css?v='+Dx.v;document.head.append(l);for(const f of ['place','info','near','map','rows','route','sheet','send'])await file(f);Dx.start()})().catch(e=>{ready=null;throw e}));
 const old=dlvOpen;window.dlvOpen=async(...a)=>{try{await get()}catch(e){toast(e.message)}return old(...a)};
})();
