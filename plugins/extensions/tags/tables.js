/* Tag tools, page side: the Store Mapper's own tables, filled from what was found on the wall. A wall found by video keeps for every product its row and
   column (r, c), its box on the wall picture, and the empty hooks; walls made by hand or by an older version still work as before.
   wall.items[no] = {u: share across, wy: metres up, r, c, box:[x,y,w,h,a], conf, src} · wall.empty, wall.unread, wall.also (a product on a second hook) */
(()=>{
 const old={cells:wallCells,table:wvTable,load:wvLoad,locs:wallLocs},placed=w=>w.grid&&Object.values(w.items||{}).every(i=>i.r>=0&&i.c>=0);
 const all=w=>Object.entries(w.items||{}).map(([no,i])=>({...i,no})).concat((w.also||[]).map(i=>({...i})));
 Tags.onWall=all;
 window.wallCells=w=>{if(!placed(w))return old.cells(w);const L=all(w),E=(w.empty||[]).map(e=>({...e,empty:true})),U=(w.unread||[]).map(e=>({...e,unread:true})),cells=L.concat(U,E).map(p=>({...p,no:p.no||''}));return {R:Math.max(0,...cells.map(p=>p.r+1)),C:Math.max(0,...cells.map(p=>p.c+1)),cells}};
 window.wallGridEl=(w,hi,cell)=>{const {R,C,cells}=wallCells(w),el=document.createElement('div');el.className='wm-grid';el.style.setProperty('--wm-c',C);el.style.setProperty('--wm-cell',(cell||26)+'px');
  if(!cells.length){el.innerHTML='<p class="hint">No products placed on this wall yet: upload its video.</p>';return el}
  el.innerHTML=cells.map(p=>{const at=`style="grid-row:${p.r+1};grid-column:${p.c+1}"`;if(p.empty)return `<i class="wm-empty" ${at} title="[EMPTY] · row ${p.r+1}, column ${p.c+1}"></i>`;if(p.unread)return `<i class="wm-unread" ${at} title="Not read · row ${p.r+1}, column ${p.c+1}">?</i>`;
   const it=wmItem(p.no);return `<button type="button" class="wm-it${p.no===hi?' on':''}${it?'':' gone'}" data-no="${esc(p.no)}" ${at} aria-label="${esc(p.no+(it?' '+it.name:'')+`, row ${p.r+1}, column ${p.c+1}`)}"><span>${esc(p.no.replace(/^FL-0*/,''))}</span></button>`}).join('')+`<i class="wm-fill" style="grid-row:${R};grid-column:${C}"></i>`;wmWire(el,w);return el};
 // the Excel table: [EMPTY] for a free hook, ? for a tag that was not read
 window.wvTable=w=>{if(!placed(w))return old.table(w);const {R,C,cells}=wallCells(w),g=Array.from({length:Math.max(1,R)},()=>Array(Math.max(1,C)).fill(''));for(const p of cells){const v=p.empty?'[EMPTY]':p.unread?'?':p.no;g[p.r][p.c]=g[p.r][p.c]?g[p.r][p.c]+' '+v:v}return g};
 window.wvDownload=w=>{const g=wvTable(w),q=v=>'"'+String(v).replace(/"/g,'""')+'"',L=[[w.name,...g[0].map((_,i)=>'Column '+(i+1))],...g.map((r,i)=>['Row '+(i+1),...r])];Tags.save(new Blob(['\ufeff'+L.map(r=>r.map(q).join(',')).join('\n')],{type:'text/csv'}),w.name.replace(/[^\w\- ]+/g,'')+'.csv')};
 window.wvLoad=async(w,file)=>{const rows=wvParse(await file.text()).slice(1).map(r=>r.slice(1));if(!rows.length)return toast('That table is empty');const R=rows.length,C=Math.max(...rows.map(r=>r.length)),was=w.items||{},put={},also=[],empty=[];let n=0;
  rows.forEach((row,r)=>row.forEach((cell,c)=>{const u=+((c+.5)/C).toFixed(3),wy=+((1-(r+.5)/R)*w.height).toFixed(2),v=String(cell).trim();if(/^\[?\s*empty\s*\]?$/i.test(v))return empty.push({r,c,u,wy});
   for(const t of v.match(/F[A-Z]-[A-Z0-9]+(?:-\d+)?|#?\d{1,5}(?:-\d{1,3})?/gi)||[]){const m=t.replace(/^#/,'').toUpperCase().match(/^(?:FL-)?0*(\d+)(-\d+)?$/),no=m?passNo(+m[1])+(m[2]||''):t.toUpperCase(),i={u,wy,r,c,src:'table',...(was[no]&&was[no].box?{box:was[no].box,conf:was[no].conf}:{})};n++;put[no]?also.push({...i,no}):put[no]=i}}));
  Object.assign(w,{items:put,also,empty,unread:[],rows:R,cols:C,grid:true});await wallSaveAll(w,`${n} items loaded from the table. It is now the reference for ${w.name}`);wallEdit(WL.map.walls.indexOf(w))};
 // the sheet "Product locations" keeps 12 letters of a wall's name: names that begin alike get a number, so walls never mix
 const bay=w=>{const s=x=>String(x.name||'').slice(0,12),i=WL.map.walls.indexOf(w),n=WL.map.walls.slice(0,Math.max(0,i)).filter(x=>s(x)===s(w)).length;return n?s(w).slice(0,10)+'~'+(n+1):s(w)};
 window.wallLocs=w=>{const L=old.locs(w),b=bay(w);for(const [no,l] of Object.entries(L)){const i=w.items[no];l.bay=b;if(placed(w))l.level=String(Math.min(99,i.r+1))}return L};
 window.wallSaveAll=async(w,msg)=>{const map=WL.map,names=new Set();for(const x of map.walls){names.add(bay(x));names.add(x.name);names.add(String(x.name||'').slice(0,12))}
  const L={};for(const [k,v] of Object.entries(map.locs||{}))if(!names.has(v.bay)||(map.marks||[]).some(m=>m.kind==='bay'&&m.label===v.bay))L[k]=v;for(const x of map.walls)Object.assign(L,wallLocs(x));map.locs=L;   // places come from the walls themselves, so nothing old is left behind
  map.marks=map.marks||[];map.v=2;try{await Store.setMeta('storemap',map)}catch{}
  try{await saved(await inboxPost('admin.storemap.save',{map}));await saved(await inboxPost('admin.storemap.locs',{locs:map.locs}));if(msg)toast(msg);return true}catch(e){toast('Saved on this device only: '+(typeof inboxMsg==='function'&&e.message!=='x'?inboxMsg(e):e.message));return false}};
 const saved=async j=>{if(!j||j.ok===false)throw Error(j&&j.error==='toobig'?'the wall pictures are too big':j&&j.error||'no answer')};
 // rows, columns and empty hooks again, after a correction. Boxes are shares of the picture, so they need its shape
 Tags.relay=w=>{const p=(w.shots||[]).find(s=>s.pano)||{w:w.width||3,h:w.height||2},W=p.w||3,H=p.h||2,L=[];const take=(o,k)=>{if(o.box)L.push({o,k,x:o.box[0]*W,y:o.box[1]*H,w:o.box[2]*W,h:o.box[3]*H})};Object.values(w.items||{}).forEach(i=>take(i));(w.also||[]).forEach(i=>take(i));(w.unread||[]).forEach(i=>take(i));if(!L.length){w.empty=[];w.rows=w.cols=0;return w}
  const g=tagGrid(L);for(const t of L){t.o.r=t.r;t.o.c=t.c}w.rows=g.rows;w.cols=g.cols;const no=w.skip||[];w.empty=g.empty.map(e=>{const x=e.x/W,y=e.y/H;return {r:e.r,c:e.c,u:+x.toFixed(3),wy:+((1-y)*w.height).toFixed(2),box:[x,y,e.w/W,e.h/H].map(v=>+v.toFixed(4))}}).filter(e=>!no.some(s=>Math.abs(s[0]-e.box[0])<e.box[2]*.5&&Math.abs(s[1]-e.box[1])<e.box[3]*.8));w.grid=true;return w};
})();
