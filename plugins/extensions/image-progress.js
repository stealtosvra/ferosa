(()=>{
 function mount(){
  if(document.getElementById('imageProgress'))return;
  const tile=document.createElement('a');
  tile.className='card mtile mfeat';tile.id='imageProgress';
  tile.href='https://github.com/stealtosvra/ferosa/actions/workflows/local-images.yml';
  tile.target='_blank';tile.rel='noopener noreferrer';
  tile.innerHTML='<span class="mic">🖼️</span><b>Image optimization</b><progress aria-label="Images saved locally" style="display:block;width:100%;height:12px;accent-color:var(--accent)"></progress><small role="status">Waiting for first batch</small><small></small>';
  tile.style.cssText='display:grid;width:100%;box-sizing:border-box;min-width:0;margin:0 0 12px;text-decoration:none';
  const shortcut=document.createElement('button');
  shortcut.type='button';shortcut.className='btn';shortcut.textContent='🖼️ Image optimization';
  shortcut.style.cssText='width:100%;white-space:normal';
  const dialog=document.createElement('dialog');
  dialog.className='card';dialog.style.cssText='width:min(90vw,420px);margin:auto;padding:18px;color:inherit';
  dialog.innerHTML='<form method="dialog"><button class="btn small">Close</button></form>';
  document.body.append(dialog);
  shortcut.onclick=()=>{dialog.querySelector('a')?.remove();const copy=tile.cloneNode(true);copy.removeAttribute('id');dialog.prepend(copy);dialog.showModal();refresh()};
  function place(){
   const menu=document.querySelector('#menuOv .content')||document.querySelector('#menuOv .mgrid')?.parentElement;
   const list=document.querySelector('#ferosaControlList');
   if(menu&&tile.parentElement!==menu)menu.prepend(tile);
   if(list&&shortcut.parentElement!==list)list.prepend(shortcut);
  }
  place();
  new MutationObserver(place).observe(document.body,{childList:true,subtree:true});
  const bar=tile.querySelector('progress'),label=tile.querySelector('[role=status]'),detail=tile.lastElementChild;
  const api='https://api.github.com/repos/stealtosvra/ferosa/';
  async function get(url,raw=false){
   const r=await fetch(url,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',headers:raw?{Accept:'application/vnd.github.raw+json'}:{}});
   if(!r.ok)throw Error();
   return r.json();
  }
  let busy=false;
  async function refresh(){
   if(busy||document.hidden)return;
   busy=true;
   try{
    const [status,run]=await Promise.allSettled([
      get(api+'contents/img/image-progress.json?ref=main',true).catch(()=>get('/img/image-progress.json')),
      get(api+'actions/workflows/local-images.yml/runs?per_page=1').then(x=>x.workflow_runs[0])
    ]);
    const job=run.value,report=status.value;
    let state=job?.status==='in_progress'?'Processing batch':job?.status==='queued'?'Queued':job?.conclusion==='failure'?'Batch failed':job?.conclusion==='cancelled'?'Batch cancelled':'';
    if(report){
     const total=report.done+report.remaining;
     bar.max=total||1;bar.value=report.done;
     label.textContent=total?report.done.toLocaleString()+' / '+total.toLocaleString()+' local · '+Math.floor(100*report.done/total)+'%':'No external images';
     if(!state)state=!report.remaining?'Complete':report.limited?'Storage limit reached':report.attempted&&!report.saved?'No new images saved':'Next batch scheduled';
     detail.textContent=state+' · '+new Date(report.updated).toLocaleString();
    }else{
     label.textContent=state||(!job?'Status unavailable':'Waiting for first report');
     detail.textContent='View background jobs ↗';
     if(!state)bar.value=0;
    }
   }finally{busy=false;if(dialog.open){const copy=tile.cloneNode(true);copy.removeAttribute('id');dialog.querySelector('a')?.replaceWith(copy)}}
  }
  refresh();setInterval(refresh,180000);
  document.addEventListener('visibilitychange',refresh);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();