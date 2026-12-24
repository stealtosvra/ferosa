(()=>{function mount(){
const f=document.querySelector('#searchForm'),q=f?.querySelector('#q');if(!q)return false;const had=f.querySelector('#legacyNumber');if(had?.dataset.on)return true;
const n=had||document.createElement('input');n.dataset.on=1;n.id='legacyNumber';n.type='search';n.autocomplete='off';n.placeholder='Legacy item #';n.setAttribute('aria-label','Search legacy store product number');n.title='Enter a number such as 12 or FL-0012';if(!had)q.after(n);
let timer,active=false;
function reset(){clearTimeout(timer);n.value='';active=false;n.setCustomValidity('')}
q.addEventListener('input',reset);
function number(){const v=n.value.trim().replace(/^#\s*/,'').match(/^(?:fl[- ]?)?(\d+)(-\d+)?$/i);return v?'FL-'+v[1].padStart(4,'0')+(v[2]||''):''}
n.addEventListener('input',e=>{e.stopPropagation();clearTimeout(timer);q.value='';active=true;n.setCustomValidity(n.value.trim()&&!number()?'Enter a product number such as 12 or FL-0012.':'');if(!n.value.trim()||number())timer=setTimeout(()=>f.requestSubmit(),220)});
f.addEventListener('submit',()=>{clearTimeout(timer);if(!active)return;const code=number();q.value=code;queueMicrotask(()=>{if(q.value===code)q.value=''});if(!code)active=false},true);
document.addEventListener('click',e=>{if(active&&e.target.closest('[data-cat],[data-mode],[data-af="q"],[data-af="all"],[data-mkside]'))reset()},true);
f.addEventListener('reset',reset);return true}
if(!mount()){const observer=new MutationObserver(()=>{if(mount())observer.disconnect()});observer.observe(document.body,{childList:true,subtree:true})}
})()
