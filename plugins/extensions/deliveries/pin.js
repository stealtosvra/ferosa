/* Checkout, Deliver to Me: the customer marks the house on a map. Fetched only when "Pin My House" is pressed; the map comes from OpenStreetMap. */
(()=>{
 let map=null,mark=null;const inside=(a,o)=>a>9.9&&a<11.4&&o>-61.95&&o<-60.45;
 const add=(tag,o)=>new Promise((ok,no)=>{const e=document.createElement(tag);Object.assign(e,o);e.onload=ok;e.onerror=no;document.head.append(e)}),CDN='https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.';
 const CENTRE={'Port of Spain':[10.66,-61.515],'San Fernando':[10.28,-61.46],Arima:[10.637,-61.282],Chaguanas:[10.517,-61.411],'Point Fortin':[10.174,-61.684],'Diego Martin':[10.72,-61.566],Tobago:[11.18,-60.735],'Sangre Grande':[10.587,-61.13],Siparia:[10.14,-61.5],'Princes Town':[10.27,-61.37]};
 window.ferosaPin=async(box,start,region,done)=>{
  if(!document.getElementById('pinCss')){const s=document.createElement('style');s.id='pinCss';s.textContent='.pinMap{height:min(300px,46vh);border-radius:12px;border:1px solid var(--line);z-index:0}.pinRow{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}.pinDot{font-size:34px;line-height:36px;text-align:center}';document.head.append(s)}
  if(!window.L)await Promise.all([add('link',{rel:'stylesheet',href:CDN+'css'}).catch(()=>0),add('script',{src:CDN+'js'})]);
  if(map){try{map.remove()}catch{}map=null;mark=null}
  box.innerHTML='<div class="pinRow"><button type="button" class="btn small" data-pin="me">◎ Use Where I Am Now</button></div><div class="pinMap"></div><p class="hint" role="status">Press the map exactly where your house is. You can drag the pin.</p>';
  const say=t=>{box.querySelector('[role=status]').textContent=t},m=map=L.map(box.querySelector('.pinMap')).setView(start||CENTRE[region]||[10.45,-61.35],start?17:CENTRE[region]?13:9);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,referrerPolicy:'strict-origin-when-cross-origin',attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'}).addTo(m);
  const put=(a,o,near)=>{if(!inside(a,o))return say('That is outside Trinidad & Tobago.');if(!mark){mark=L.marker([a,o],{draggable:true,icon:L.divIcon({className:'pinDot',html:'📍',iconSize:[36,36],iconAnchor:[18,34]})}).addTo(m);mark.on('dragend',()=>{const p=mark.getLatLng();put(p.lat,p.lng)})}else mark.setLatLng([a,o]);done([+a.toFixed(5),+o.toFixed(5)]);say(near>60?'Found you to about '+Math.round(near)+' m. Drag the pin onto your house.':'✓ Pin set. Drag it if it is not exactly on your house.')};
  m.on('click',e=>put(e.latlng.lat,e.latlng.lng));if(start)put(...start);setTimeout(()=>map===m&&m.invalidateSize(),150);
  box.querySelector('[data-pin]').onclick=()=>{if(!navigator.geolocation)return say('This device does not share its location. Press the map instead.');say('Looking for you…');navigator.geolocation.getCurrentPosition(p=>{const c=p.coords;m.setView([c.latitude,c.longitude],17);put(c.latitude,c.longitude,c.accuracy)},()=>say('The location was not shared. Press the map instead.'),{enableHighAccuracy:true,timeout:15000})}};
})();
