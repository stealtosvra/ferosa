/* Tag tools, worker side: from what was read on a tag to the product. The number and the name on the tag are weighed together against the
   shop's own list, so one badly printed digit is put right by the name, and a number is never guessed when nothing supports it. */
const SHOP={items:[],key:new Map(),words:new Map(),near:new Map()};
T.profile={prefix:'#',letters:false,words:[],geo:null};   // what the owner's own tags look like: learned in the trainer (learn.js)
const LOOK={O:'0',Q:'0',D:'0',I:'1',L:'1','|':'1','!':'1',Z:'2',S:'5',B:'8',G:'6'},digits=s=>s.replace(/[OQDIL|!ZSBG]/g,c=>LOOK[c]);
const words=s=>String(s||'').toLowerCase().replace(/[×*]/g,'x').replace(/(\d)\s+(?=(mm|cm|gm|g|m|ft|yds?)\b)/g,'$1').split(/[^a-z0-9.\/]+/).map(w=>w.replace(/^[.\/]+|[.\/]+$/g,'')).filter(w=>w.length>1||/\d/.test(w));
const NOISE=new Set(['bead','beads','of','and','the','with','for','pcs','pc','set','pack']);
T.shop=list=>{SHOP.items=list;SHOP.key.clear();SHOP.words.clear();SHOP.near.clear();const put=(k,i)=>{if(k&&!SHOP.key.has(k))SHOP.key.set(k,i)};
 list.forEach((it,i)=>{const pid=String(it.pid||'').toUpperCase(),m=pid.match(/^FL-0*(\d+)(-\d+)?$/);if(m)put(m[1]+(m[2]||''),i);put(pid,i)});
 list.forEach((it,i)=>{const pid=String(it.pid||'').toUpperCase(),m=pid.match(/^[A-Z]{1,3}-(.+)$/);if(m)put(m[1],i);put(String(it.sku||'').toUpperCase().replace(/\s/g,''),i);
  it.w=[...new Set(words(it.name))];for(const w of it.w){let l=SHOP.words.get(w);if(!l)SHOP.words.set(w,l=[]);l.push(i)}});
 const N=list.length||1;SHOP.rare=w=>{const l=SHOP.words.get(w);return NOISE.has(w)?.15:Math.log(1+N/(l?l.length:1))*(/^\d+$/.test(w)?.35:1)}};
const apart=(a,b,max)=>{if(Math.abs(a.length-b.length)>max)return 9;let p=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const q=[i];let m=i;for(let j=1;j<=b.length;j++){q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));if(q[j]<m)m=q[j]}if(m>max)return 9;p=q}return p[b.length]};
const alike=w=>{let l=SHOP.near.get(w);if(l)return l;l=[];const max=w.length>7?2:w.length>3?1:0;if(SHOP.words.has(w))l.push([w,1]);if(max)for(const k of SHOP.words.keys())if(k!==w&&k[0]&&/\d/.test(k)===/\d/.test(w)){const d=apart(w,k,max);if(d<=max)l.push([k,1-d*.22])}SHOP.near.set(w,l);return l};
// how well the words on a tag fit a product's name, 0..1 (rare words count more)
T.nameFit=(said,it)=>{if(!said.length||!it||!it.w.length)return 0;let got=0,all=0,left=0;const used=new Set();for(const w of said){const r=SHOP.rare(w);all+=r;const hit=alike(w).filter(([k])=>it.w.includes(k)).sort((a,b)=>b[1]-a[1])[0];if(hit){got+=r*hit[1];used.add(hit[0])}}for(const w of it.w)if(!used.has(w))left+=SHOP.rare(w);return all?got/(all*.75+(got+left)*.25):0};
T.byName=(said,n=25)=>{const s=new Map();for(const w of said){if(NOISE.has(w))continue;const r=SHOP.rare(w);for(const [k,f] of alike(w)){const l=SHOP.words.get(k);if(l.length<600)for(const i of l)s.set(i,(s.get(i)||0)+r*f)}}return [...s].sort((a,b)=>b[1]-a[1]).slice(0,n).map(([i])=>i)};
T.said=lines=>words(lines.join(' ')).filter(w=>!T.profile.words.includes(w));
const bare=k=>[0,.01,.03,.2,.5][Math.min(4,k.split('-')[0].length)];   // on tags with a #, digits without one are more likely something else (a size, a count)
// what a line of text can mean as a product number: [[key, how likely]]; empty when it is no number
T.ids=t=>{const P=T.profile,s=String(t).toUpperCase().replace(/\s+/g,'').replace(/[–—_~]/g,'-').replace(/[.,:;'"`°]+$/,''),out=[],add=(k,p)=>{k=k.replace(/^0+(?=\d)/,'');if(k&&k!=='0'&&!out.some(o=>o[0]===k))out.push([k,p])};let m;
 if((m=String(t).toUpperCase().replace(/[–—_~]/g,'-').match(/^[^0-9A-Z#]{0,2}#+[\s.]*([0-9][0-9OQDIL|!ZSBG]{0,4}|[OQDIL|!ZSBG][0-9][0-9OQDIL|!ZSBG]{0,3})(?:\s?-\s?([0-9OQIL|!ZSBG]{1,3}))?(?![0-9A-Z])/)))add(digits(m[1])+(m[2]?'-'+digits(m[2]):''),1);
 if((m=s.match(/^F[LI1]-?([0-9]{1,5}(?:-[0-9]{1,3})?)$/)))add(m[1],1);
 if((m=s.match(/^(?:NO\.?|N[°º])?([0-9]{1,5}(?:-[0-9]{1,3})?)$/)))add(m[1],P.prefix?bare(m[1]):1);
 if(P.prefix&&(m=s.match(/^[^0-9]?([0-9]{1,5}(?:-[0-9]{1,3})?)$/))&&!/^[0-9]/.test(s))add(m[1],Math.min(.8,bare(m[1])*2));
 if(P.prefix&&(m=s.match(/^[0-9]([0-9]{1,5}(?:-[0-9]{1,3})?)$/)))add(m[1],.3);   // the # taken for a digit
 if(P.letters&&(m=s.match(/^#?([A-Z]{1,4})-?([0-9][0-9A-Z]{0,7})$/)))add(m[1]+'-'+m[2],1);
 return out};
T.no=key=>{const m=String(key).match(/^(\d+)(-\d+)?$/);return m?'FL-'+m[1].padStart(4,'0')+(m[2]||''):String(key)};
T.known=key=>{const i=SHOP.key.get(String(key));return i==null?null:SHOP.items[i]};
/* The decision. num: what T.readStrip gave for the number line, said: the other words on the tag. Every product that could be meant gets a
   score (how well its number fits the picture + how well its name fits the words), against "something else"; sure = its share of the whole. */
T.decide=async(num,said=[],like=null)=>{const P=T.profile,c=new Map(),pre=P.prefix||'',add=(key,p,why)=>{if(!c.has(key))c.set(key,{key,p,why})};for(const [k,p] of T.ids(num?num.t:''))add(k,Math.log(p),'read');
 if(said.length&&num)for(const i of T.byName(said)){const pid=String(SHOP.items[i].pid||'').toUpperCase(),m=pid.match(/^FL-0*(\d+)(-\d+)?$/);add(m?m[1]+(m[2]||''):pid,-.7,'name')}
 if(like&&num)add(like.key,-.7,'look');   // it looks like a tag that was learned: that weighs in when the number is in doubt, but never decides alone
 if(!c.size)return null;const L=[];for(const x of c.values()){const it=T.known(x.key),s=!num?-6:num.p?await seenAs(num,x.key,pre):plainFit(num,x),f=it&&said.length?T.nameFit(said,it):null;
  L.push({key:x.key,no:it?T.noOf(it):T.no(x.key),pid:it?it.pid:null,fit:f,v:Math.max(-40,s)+(x.why==='read'?0:x.p)+(f==null?0:Math.max(-1.6,7*(f-.42)))-(it?0:2.6)+(like&&like.key===x.key?1.4:0)})}
 L.sort((a,b)=>b.v-a.v);const b=L[0],sum=L.reduce((n,x)=>n+Math.exp(x.v-b.v),0)+Math.exp(-4.2-b.v);return {...b,sure:1/sum,next:L[1]&&L[1].no,bare:!!pre&&!!num&&!/#/.test(num.t)}};
// how well the picture fits this number; without its # a short number is most likely something else
const seenAs=async(num,key,pre)=>{const n=key.length+pre.length,a=await T.likely(num,pre+key)*n;return pre?Math.max(a,(await T.likely(num,key)-.25)*n+Math.log(bare(key)||.6)):a};
// the same without the network's own doubts (other readers only give the text): how sure the reader was, and how many digits differ
const plainFit=(num,x)=>{const t=digits(num.t.toUpperCase().replace(/[^0-9OQDIL|!ZSBG-]/g,''));if(x.why==='read')return x.p+Math.log(Math.max(.05,num.c))*2.5;
 return -2.3*Math.min(apart(x.key,t,4),T.profile.prefix&&!/#/.test(num.t)&&t.length>1?apart(x.key,t.slice(1),4)+.2:9)-.7};   // a # is easily taken for a digit
T.noOf=it=>{const m=String(it.pid||'').match(/^FL-0*(\d+)(-\d+)?$/i);return m?T.no(m[1]+(m[2]||'')):String(it.pid||it.sku||'')};
