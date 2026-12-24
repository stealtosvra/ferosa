/* Help & Information: search on the first page, "Open All", and a link to one question opens it. Everything can be read without this file */
(()=>{const $=s=>document.querySelector(s),D=[...document.querySelectorAll('details')],find=$('#find'),all=$('#all');
 const go=()=>{let d;try{d=location.hash&&document.getElementById(decodeURIComponent(location.hash.slice(1)))}catch{}if(d&&d.tagName==='DETAILS'){d.open=true;d.scrollIntoView({block:'center'})}};go();addEventListener('hashchange',go);
 if(all)all.onclick=()=>{const o=D.some(d=>!d.open);D.forEach(d=>d.open=o);all.textContent=o?'Close All':'Open All'};
 addEventListener('beforeprint',()=>D.forEach(d=>d.open=true));
 if(find)find.oninput=()=>{const w=find.value.toLowerCase().split(/\s+/).filter(Boolean);let any=false;document.querySelectorAll('.card').forEach(c=>{const top=c.querySelector('h2').textContent+' '+c.querySelector('p').textContent;let n=0;c.querySelectorAll('li').forEach(l=>{const t=(l.textContent+' '+l.dataset.t+' '+top).toLowerCase(),ok=w.every(x=>t.includes(x)||x.length>4&&t.includes(x.replace(/s$/,'')));l.hidden=!ok;n+=ok});c.hidden=!n;any=any||!!n});$('#none').hidden=any}})();
