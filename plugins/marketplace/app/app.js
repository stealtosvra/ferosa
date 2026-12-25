/* ---------- Marketplace: what the buttons and forms do ---------- */
function mkStart(){ if(mkStart.done) return; mkStart.done=1; const MKZ='#mkModal,#mkInline', top=()=>{ const h=$('#pageTitle')||$('#mkInline'); if(h) h.scrollIntoView({block:'nearest'}); };
    document.addEventListener('click',async e=>{ const t=e.target; if(!t.closest||!t.closest(MKZ)) return;
      const tb=t.closest('[data-mktab]'); if(tb){ MK.draft=null; const k=tb.dataset.mktab; k==='browse'?mkShow(MK.cat):mkOpen(true,k); return; }
      if(t.closest('[data-mkreload]')){ mkLoad(true); return; }
      if(t.closest('[data-mkclear]')){ MK.q=MK.cat=MK.mat=MK.flag=''; mkRender(); return; }
      const fl=t.closest('[data-mkflag],[data-mkmat]'); if(fl){ const k='mkflag' in fl.dataset?'flag':'mat', v=fl.dataset[k==='flag'?'mkflag':'mkmat']; MK[k]=MK[k]===v?'':v; mkRender(); return; }
      const it=t.closest('[data-mkitem]'); if(it){ mkOpenItem(it.dataset.mkitem); return; }
      if(t.closest('[data-mkclose]')||t.id==='mkModal'){ mkCloseItem(); return; }
      const im=t.closest('[data-mkimg]'); if(im){ MK.img=+im.dataset.mkimg; const l=MK.pub.listings.find(x=>x.no===MK.sel); $('#mkModal .mk-big').innerHTML=mkImgTag(l.photos[MK.img],1200,l.title); document.querySelectorAll('#mkModal [data-mkimg]').forEach(b=>b.classList.toggle('on',b===im)); return; }
      if(t.closest('[data-mkcredit]')){ e.preventDefault(); mkCloseItem(); if(typeof openAcct==='function') openAcct('credit'); return; }
      if(t.closest('[data-mkreport]')) return mkReportForm(); if(t.id==='mkRepSend') return mkReportSend(t); if(t.id==='mkBuyBtn') return mkBuyNow(t);
      const rf=t.closest('[data-mkrmfile]'); if(rf){ const [k,i]=rf.dataset.mkrmfile.split(':'); const keep=mkAppRead(); MK.app.files[k].splice(+i,1); MK.mine.seller={...(MK.mine.seller||{}),...keep,status:MK.mine.seller?MK.mine.seller.status:''}; if(!MK.mine.seller.status) MK.mine.seller=null, MK.app.form=keep; mkRender(); mkAppRefill(keep); return; }
      if(t.closest('[data-mknew]')){ MK.draft={qty:1,keep:[],adds:[],details:{}}; mkRender(); top(); return; }
      const ed=t.closest('[data-mkedit]'); if(ed){ const l=MK.mine.listings.find(x=>x.no===ed.dataset.mkedit); MK.draft={no:l.no,title:l.title,cat:l.cat,price:l.price,qty:l.qty,details:{...l.details},keep:[...l.photos],adds:[]}; mkRender(); top(); return; }
      const ds=t.closest('[data-mkdesign]'); if(ds){ if(window.ferosaOpenDesign) ferosaOpenDesign(ds.dataset.mkdesign); else location.href='studio/'; return; }
      const kc=t.closest('[data-mkkitcart]'); if(kc){ const l=MK.pub.listings.find(x=>x.no===kc.dataset.mkkitcart); mkCloseItem(); if(l&&l.details.kit) location.hash='add='+l.details.kit.parts.map(p=>p[0]+'*'+p[1]).join(',')+'&design='+encodeURIComponent(l.title.slice(0,60)); return; }
      if(t.closest('[data-mkkit]')){ mkKitStudio(); return; }
      if(t.closest('[data-mkkitdrop]')){ mkKitForget(); MK.draft=null; mkRender(); return; }
      if(t.closest('[data-mkcancel]')){ if(MK.draft&&MK.draft.details.kit) mkKitForget(); MK.draft=null; mkRender(); return; }
      const rp=t.closest('[data-mkrmph]'); if(rp){ mkDraftRead(); const i=+rp.dataset.mkrmph, nk=MK.draft.keep.length; if(i<nk) MK.draft.keep.splice(i,1); else MK.draft.adds.splice(i-nk,1); mkRender(); return; }
      const un=t.closest('[data-mkunlist]'); if(un){ if(!un.dataset.sure){ un.dataset.sure='1'; un.textContent='Sure?'; return; } un.disabled=true; try{ const j=await acctPost('market.unlist',{no:un.dataset.mkunlist}); if(j&&j.ok){ toast('Removed'); mkLoadMine(); mkLoad(true); } else { toast(mkErr(j)); un.disabled=false; } }catch(err){ toast(mkErr({error:err.message})); un.disabled=false; } return; }
      if(t.closest('[data-mkpayform]')){ MK.payForm={m:(MK.mine.seller.payout||{}).method||'bank'}; mkRender(); return; }
      if(t.closest('[data-mkpaycancel]')){ MK.payForm=null; mkRender(); return; }
      if(t.closest('[data-mkwall]')){ MK.payAmt=String(MK.mine.earnings.balance); mkRender(); return; }
      if(t.id==='mkWGo'){ const m=MK.payMethod||((MK.mine.seller.payout||{}).method)||'credit', a=+MK.payAmt||0, msg=$('#mkWMsg');
        if(!(a>0)){ msg.textContent='⚠️ '+MK_ERR.amount; return; } if(!t.dataset.sure){ t.dataset.sure='1'; t.textContent='Confirm withdrawal'; return; }
        t.disabled=true; try{ const j=await acctPost('market.payout',{method:m,amount:a}); if(j&&j.ok){ MK.payAmt=''; toast(m==='credit'?'Moved to your store credit':'Withdrawal requested — the shop will pay it soon'); mkLoadMine(); }
          else { msg.textContent='⚠️ '+mkErr(j)+(j&&j.error==='min'?' ('+mkMoney(j.min)+')':j&&j.error==='cashmax'?' You can take '+mkMoney(j.left)+' more in cash this month.':''); t.disabled=false; delete t.dataset.sure; t.textContent='Withdraw'; } }
        catch(err){ msg.textContent='⚠️ '+mkErr({error:err.message}); t.disabled=false; delete t.dataset.sure; t.textContent='Withdraw'; } return; }
      const sa=t.closest('[data-mksale]'); if(sa){ const [no,step]=sa.dataset.mksale.split(':'); let note='';
        if(step==='problem'){ note=prompt('What\'s the problem? The shop will help sort it out.')||''; if(!note.trim()) return; }
        else if(!sa.dataset.sure){ sa.dataset.sure='1'; sa.textContent={cancel:'Sure? Cancel',received:'Confirm — I have it',dropped:'Confirm'}[step]||'Sure?'; return; }
        sa.disabled=true; try{ const j=await acctPost('market.sale',{no,step,note}); if(j&&j.ok){ toast({cancel:'Cancelled — credit returned to the buyer',received:'Thanks! The maker has been paid.',dropped:'Thanks — we\'ve let the buyer know',problem:'Sent to the shop'}[step]); mkLoadMine(); if(step==='cancel') mkLoad(true); } else { toast(mkErr(j)); sa.disabled=false; } }catch(err){ toast(mkErr({error:err.message})); sa.disabled=false; } return; } });
    document.addEventListener('input',e=>{ if(!e.target.closest(MKZ)) return; if(e.target.name==='price'&&$('#mkKitEarn')){ $('#mkKitEarn').innerHTML=mkKitEarn(MK.draft.details.kit,+e.target.value); return; } if(e.target.id==='mkWAmt'){ MK.payAmt=e.target.value; const c=MK.mine.cfg, m=MK.payMethod||((MK.mine.seller.payout||{}).method)||'credit', a=+MK.payAmt||0, fee=Math.round(a*(m==='cash'?c.cashFee:m==='credit'?0:c.bankFee))/100; $('#mkWNet').innerHTML=a>0?`You get <b>${mkMoney(a-fee)}</b>${fee?' ('+mkMoney(fee)+' fee)':''}`:''; return; }
      if(e.target.id==='mkQ'){ MK.q=e.target.value; clearTimeout(MK.qt); MK.qt=setTimeout(()=>{ const pos=e.target.selectionStart; mkRender(); const q=$('#mkQ'); if(q){ q.focus(); q.setSelectionRange(pos,pos); } },250); } });
    document.addEventListener('change',async e=>{ const t=e.target; if(!t.closest(MKZ)) return;
      if(t.name==='pm'&&t.closest('#mkPayF')){ MK.payForm={m:t.value}; mkRender(); return; }
      if(t.name==='wm'){ MK.payMethod=t.value; mkRender(); return; }
      if(t.id==='mkSort'){ MK.sort=t.value; mkRender(); return; }
      if(t.name==='cat'&&t.closest('#mkListF')){ mkDraftRead(); mkRender(); return; }
      if(t.dataset.mkfile){ const k=t.dataset.mkfile, keep=mkAppRead(); const max=k==='registration'?1:3;
        try{ for(const f of [...t.files].slice(0,max-MK.app.files[k].length)) MK.app.files[k].push(await mkPhoto(f,1600)); }catch(err){ toast(MK_ERR[err.message]||'That file can\'t be used.'); }
        mkRender(); mkAppRefill(keep); return; }
      if(t.id==='mkPhotoIn'){ mkDraftRead(); try{ for(const f of [...t.files]){ if(MK.draft.keep.length+MK.draft.adds.length>=5) break; MK.draft.adds.push((await mkPhoto(f,1600)).data); } }catch(err){ toast(MK_ERR[err.message]||'That file can\'t be used.'); } mkRender(); return; } });
    document.addEventListener('submit',async e=>{ if(!e.target.closest(MKZ)) return; e.preventDefault(); if(MK.busy) return; const f=e.target;
      if(f.id==='mkApply'){ const msg=$('#mkAppMsg'), d=mkAppRead(), A=MK.app.files;
        if(!d.business||!d.town||!d.region||!d.phone){ msg.textContent='⚠️ '+MK_ERR.fields; return; }
        if(!d.social.length){ msg.textContent='⚠️ '+MK_ERR.social; return; }
        if(!A.registration.length&&!(A.location.length&&A.products.length)){ msg.textContent='⚠️ '+MK_ERR.evidence; return; }
        if(!f.elements.agree.checked){ msg.textContent='⚠️ Please tick the box to agree.'; return; }
        MK.busy=true; msg.textContent='Sending… (uploading your photos)';
        try{ const j=await acctPost('market.apply',{seller:{...d,evidence:[...A.location.map(x=>({kind:'location',data:x.data})),...A.products.map(x=>({kind:'products',data:x.data})),...A.registration.map(x=>({kind:'registration',data:x.data}))]}});
          if(j&&j.ok){ MK.app=null; toast('Application sent!'); await mkLoadMine(); } else msg.textContent='⚠️ '+mkErr(j); }
        catch(err){ msg.textContent='⚠️ '+mkErr({error:err.message}); } finally{ MK.busy=false; } return; }
      if(f.id==='mkPayF'){ const v=n=>(f.elements[n]?f.elements[n].value:'').trim(), m=MK.payForm.m==='wallet'?'wallet':'bank', msg=$('#mkPayMsg');
        const d=m==='bank'?{method:m,bank:v('bank'),branch:v('branch'),name:v('name'),number:v('number'),type:v('type')}:{method:m,wallet:v('wallet'),id:v('id'),name:v('name')};
        if(m==='bank'?(!d.bank||!d.name||!d.number):(!d.wallet||!d.id||!d.name)){ msg.textContent='⚠️ '+MK_ERR.payfields; return; }
        MK.busy=true; msg.textContent='Saving…'; try{ const j=await acctPost('market.payoutSet',{payout:d}); if(j&&j.ok){ MK.payForm=null; MK.payMethod=m; toast('Payout account saved'); await mkLoadMine(); } else msg.textContent='⚠️ '+mkErr(j); }
        catch(err){ msg.textContent='⚠️ '+mkErr({error:err.message}); } finally{ MK.busy=false; } return; }
      if(f.id==='mkListF'){ mkDraftRead(); const D=MK.draft, msg=$('#mkListMsg'), maxP=MK.mine.cfg.maxPrice;
        if(!D.keep.length&&!D.adds.length){ msg.textContent='⚠️ '+MK_ERR.photos; return; }
        if(!D.title||!D.cat||!(+D.price>=1)||!(+D.qty>=1)){ msg.textContent='⚠️ '+MK_ERR.fields; return; }
        if(+D.price>maxP){ msg.textContent='⚠️ The most you can ask is '+mkMoney(maxP)+'.'; return; }
        const kit=D.details.kit; if(kit&&+D.price<(kit.cost||0)){ msg.textContent='⚠️ '+MK_ERR.kitprice+' They cost '+mkMoney(kit.cost)+' for one kit.'; return; }
        if(!D.details.handmade){ msg.textContent=kit?'⚠️ Please confirm that this is your own design.':'⚠️ Please confirm you made it and the photos are yours.'; return; }
        MK.busy=true; msg.textContent='Saving… (uploading photos)';
        try{ const j=await acctPost('market.list',{listing:{no:D.no||'',title:D.title,cat:D.cat,price:+D.price,qty:+D.qty,details:D.details,keep:D.keep,photos:D.adds}});
          if(j&&j.ok){ MK.draft=null; if(kit) mkKitForget(); toast(j.status==='live'?kit?'Your kit is on sale!':'Your piece is on sale!':'Sent — the shop will check it soon'); await mkLoadMine(); mkLoad(true); window.scrollTo({top:0,behavior:'smooth'}); } else msg.textContent='⚠️ '+mkErr(j)+(j&&j.error==='max'?' ('+j.max+')':j&&j.error==='kitprice'?' They cost '+mkMoney(j.cost)+' for one kit.':''); }
        catch(err){ msg.textContent='⚠️ '+mkErr({error:err.message}); } finally{ MK.busy=false; } } });
    document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&MK.sel){ mkCloseItem(); e.stopPropagation(); } },true);
    document.addEventListener('ferosa:signin',()=>{ MK.mine=null; mkSide(); if(MK.inline){ mkLoadMine(); mkRender(); if(MK.sel) mkOpenItem(MK.sel,false); } });
}
