/* Deliveries: places. Reads a location out of whatever was pasted, makes the links a driver needs, and Plus Codes (Google's short addresses, worked out here). */
(()=>{
 const A='23456789CFGHJMPQRVWX',P=Dx.place={};
 P.inside=(a,o)=>a>9.9&&a<11.4&&o>-61.95&&o<-60.45;   // Trinidad and Tobago, the same box as the order system
 const f=n=>(+n).toFixed(6);P.text=(a,o)=>f(a)+', '+f(o);
 // Plus Code: ten letters are a square of about 14 metres
 P.plus=(a,o)=>{let y=Math.floor((a+90)*8000+1e-6),x=Math.floor((o+180)*8000+1e-6),s='';for(let i=0;i<5;i++){s=A[y%20]+A[x%20]+s;y=Math.floor(y/20);x=Math.floor(x/20)}return s.slice(0,8)+'+'+s.slice(8)};
 P.unplus=(code,near)=>{code=code.replace(/(\+..).$/,'$1');let c=code.toUpperCase().replace('+','');if(c.length<8){if(!near)return null;c=P.plus(near[0],near[1]).replace('+','').slice(0,10-c.length)+c}if(c.length!==10||[...c].some(k=>!A.includes(k)))return null;let y=0,x=0;for(let i=0;i<10;i+=2){y=y*20+A.indexOf(c[i]);x=x*20+A.indexOf(c[i+1])}
  let a=(y+.5)/8000-90,o=(x+.5)/8000-180;const step={6:1,8:.05}[code.toUpperCase().replace('+','').length]||0;   // a short code means the nearest square with that ending
  if(step&&near){if(a-near[0]>step/2)a-=step;else if(near[0]-a>step/2)a+=step;if(o-near[1]>step/2)o-=step;else if(near[1]-o>step/2)o+=step}return [a,o]};
 // a Google Maps or WhatsApp link, coordinates, degrees and minutes, or a Plus Code → [lat,lng]
 P.read=(t,near)=>{t=String(t||'').trim();try{t=decodeURIComponent(t)}catch{}let m;const ok=(a,o)=>{a=+a;o=+o;if(o>0&&o<62&&o>60)o=-o;return P.inside(a,o)?[a,o]:null};
  for(const re of [/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/,/[?&](?:q|query|destination|ll|daddr|center|viewpoint)=(?:loc:)?\s*(-?\d+\.\d+)[,+\s]+(-?\d+\.\d+)/,/@(-?\d+\.\d+),(-?\d+\.\d+)/,/(-?\d{1,2}\.\d{3,})\s*°?\s*[NS]?[,;\s]+\s*(-?\d{2}\.\d{3,})/])if((m=re.exec(t))){const r=ok(m[1],m[2]);if(r)return r}
  if((m=/(\d{1,2})°\s*(\d{1,2})['′]\s*([\d.]+)["″]?\s*N[,\s]+(\d{1,2})°\s*(\d{1,2})['′]\s*([\d.]+)["″]?\s*W/i.exec(t)))return ok(+m[1]+m[2]/60+m[3]/3600,-(+m[4]+m[5]/60+m[6]/3600));
  if((m=/(?:^|[\s/=])([23456789CFGHJMPQRVWX]{4,8}\+[23456789CFGHJMPQRVWX]{2,3})(?=$|[\s,&?])/i.exec(t))){const r=P.unplus(m[1],near);return r&&ok(r[0],r[1])}return null};
 P.short=t=>/(maps\.app\.goo\.gl|goo\.gl\/maps|g\.co\/)/i.test(t);
 const enc=(a,o)=>encodeURIComponent(f(a)+','+f(o));
 P.links=r=>({go:'https://www.google.com/maps/dir/?api=1&travelmode=driving&dir_action=navigate&destination='+enc(r.lat,r.lng),waze:`https://waze.com/ul?ll=${enc(r.lat,r.lng)}&navigate=yes`,see:'https://www.google.com/maps/search/?api=1&query='+enc(r.lat,r.lng),street:'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+enc(r.lat,r.lng),sky:`https://www.google.com/maps/@?api=1&map_action=map&zoom=19&basemap=satellite&center=${enc(r.lat,r.lng)}`});
 P.metres=(a,b)=>{const t=Math.PI/180,y=Math.sin((b[0]-a[0])*t/2)**2,x=Math.sin((b[1]-a[1])*t/2)**2;return 2*6371e3*Math.asin(Math.sqrt(y+Math.cos(a[0]*t)*Math.cos(b[0]*t)*x))};
 P.way=(from,to)=>{const d=Math.atan2((to[1]-from[1])*Math.cos(from[0]*Math.PI/180),to[0]-from[0])*180/Math.PI;return ['north','north-east','east','south-east','south','south-west','west','north-west'][Math.round(((d+360)%360)/45)%8]};
 // Trinidad and Tobago numbers: 7 digits, 868 + 7, or 1 868 + 7
 P.phone=v=>{let d=String(v||'').replace(/\D/g,'');if(d.length===7)d='868'+d;if(d.length===10)d='1'+d;return d.length>=11&&d.length<=15?d:''};
 P.nice=v=>{const d=P.phone(v);return /^1868\d{7}$/.test(d)?`868-${d.slice(4,7)}-${d.slice(7)}`:String(v||'')};
 P.wa=(phone,text)=>'https://wa.me/'+P.phone(phone)+(text?'?text='+encodeURIComponent(text):'');
})();
