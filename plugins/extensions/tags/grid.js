/* Tags on a wall → rows and columns, with the empty hooks between them. Used by the worker after a video and by the page after a correction.
   tags: [{x,y,w,h,…}] (middle and size, any unit) → adds r and c to each, returns {rows, cols, empty:[{r,c,x,y,w,h}]}. */
self.tagGrid=tags=>{const mid=l=>{const s=l.slice().sort((a,b)=>a-b);return s.length?s[s.length>>1]:0};if(!tags.length)return {rows:0,cols:0,empty:[]};
 const W=mid(tags.map(t=>t.w))||1,H=mid(tags.map(t=>t.h))||1,by=tags.slice().sort((a,b)=>a.x-b.x),end=r=>r[r.length-1];
 // how far a tag may hang off its row: a good part of the way to the next row, but never so far that two close rows melt together
 const below=tags.map(t=>Math.min(...tags.filter(o=>Math.abs(o.x-t.x)<W*.7&&o.y>t.y+H*.9).map(o=>o.y-t.y))).filter(isFinite),off=Math.max(H*1.05,Math.min(H*1.8,below.length?mid(below)*.3:1e9));
 // the height at which a row runs on at x, from its nearest tags
 const line=(r,x)=>{if(r.length<2)return r[0].y;const l=r.slice().sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x)).slice(0,5),m=l.reduce((s,t)=>s+t.x,0)/l.length,k=l.reduce((s,t)=>s+t.y,0)/l.length;let u=0,v=0;for(const t of l){u+=(t.x-m)*(t.y-k);v+=(t.x-m)**2}const s=v>W*W*4?Math.max(-.12,Math.min(.12,u/v)):0;return k+s*(x-m)};
 // the usual distance between two neighbours
 const usual=g=>{if(!g.length)return 0;const s=g.slice().sort((a,b)=>a-b),q=s[Math.floor(s.length*.4)],near=s.filter(v=>v<q*1.45&&v>q*.6);return near.reduce((a,b)=>a+b,0)/near.length};
 // rows: from left to right every tag goes to the row that runs on at its height, so a wall filmed a little slanted still gives straight rows
 let rows=[];for(const t of by){let best=null,d=1e9;for(const r of rows){const e=Math.abs(line(r,t.x)-t.y);if(e<d){d=e;best=r}}if(best&&d<off)best.push(t);else rows.push([t])}
 const shared=(a,b)=>(Math.max(a[0].x,b[0].x)+Math.min(end(a).x,end(b).x))/2;
 for(let go=true;go;){go=false;for(let i=0;i<rows.length&&!go;i++)for(let j=i+1;j<rows.length&&!go;j++){const a=rows[i],b=rows[j],x=shared(a,b);if(Math.abs(line(a,x)-line(b,x))<off*.76&&!a.some(p=>b.some(q=>Math.abs(p.x-q.x)<W*.6&&Math.abs(p.y-q.y)>H*.5))){rows[i]=a.concat(b).sort((p,q)=>p.x-q.x);rows.splice(j,1);go=true}}}   // two halves of one row
 rows.sort((a,b)=>{const x=shared(a,b);return line(a,x)-line(b,x)});
 const gaps=rows.map(r=>r.slice(1).map((t,i)=>t.x-r[i].x).filter(g=>g>W*.5)),wall=usual(gaps.flat())||W*2.4,own=gaps.map(g=>g.length>3?usual(g):wall);
 // columns: count along every row (a wide gap counts as many as fit in it), then slide the rows so that what hangs under each other gets the same number
 rows.forEach((r,i)=>{let c=0;r.forEach((t,j)=>{if(j){const d=t.x-r[j-1].x;c+=d>own[i]*1.6?Math.max(2,Math.round(d/own[i])):1}t.r=i;t.c=c})});
 const order=rows.map((r,i)=>i).sort((a,b)=>rows[b].length-rows[a].length),done=[order[0]],left=new Set(order.slice(1));
 while(left.size){let i=-1,d=1e9;for(const a of left)for(const b of done)if(Math.abs(a-b)<d){d=Math.abs(a-b);i=a}const ref=done.slice().sort((a,b)=>Math.abs(a-i)-Math.abs(b-i)).slice(0,2).flatMap(k=>rows[k]),off=rows[i].map(t=>{const q=ref.slice().sort((a,b)=>Math.abs(a.x-t.x)-Math.abs(b.x-t.x))[0];return q.c+(t.x-q.x)/wall-t.c}),same=Math.abs(own[i]/wall-1)<.15,l=done.map(k=>rows[k][0]).sort((a,b)=>a.x-b.x)[0],k=same?Math.round(mid(off)):l.c+Math.round((rows[i][0].x-l.x)/own[i]);for(const t of rows[i])t.c+=k;left.delete(i);done.push(i)}   // a shelf with other bags counts from its own left end
 const first=Math.min(...tags.map(t=>t.c)),last=Math.max(...tags.map(t=>t.c))-first,empty=[];for(const t of tags)t.c-=first;
 const X0=Math.min(...tags.map(t=>t.x)),X1=Math.max(...tags.map(t=>t.x));
 rows.forEach((r,i)=>{const put=(c,x,y)=>x>X0-own[i]*.6&&x<X1+own[i]*.6&&empty.push({r:i,c,x,y,w:W,h:H}),a=r[0],b=end(r),p=own[i];
  if(r.length>1){for(let k=a.c-1;k>=0;k--)put(k,a.x-(a.c-k)*p,line(r,a.x-(a.c-k)*p));for(let k=b.c+1;k<=last;k++)put(k,b.x+(k-b.c)*p,line(r,b.x+(k-b.c)*p))}   // free hooks before the first and after the last tag of a shorter row
  r.forEach((t,j)=>{if(!j)return;const q=r[j-1],n=t.c-q.c;for(let k=1;k<n;k++)put(q.c+k,q.x+(t.x-q.x)*k/n,q.y+(t.y-q.y)*k/n)})});
 return {rows:rows.length,cols:last+1,empty}};
