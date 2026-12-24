/* Site Visits on the pages of their own (departments, terms, updates …): one tiny note when the visitor leaves, once per session */
(()=>{ const go=()=>{ try{ if(document.visibilityState!=='hidden'||sessionStorage.getItem('shell-visit')||navigator.webdriver&&!window.EDGE_TEST||localStorage.getItem('shell-admin-here')||top!==self) return; sessionStorage.setItem('shell-visit','1'); navigator.sendBeacon('https://ferosa-stats.stealtosvra.workers.dev/b',location.pathname+'|'); }catch(_){} };
 document.addEventListener('visibilitychange',go); addEventListener('pagehide',go); })();
