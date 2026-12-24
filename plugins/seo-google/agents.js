/* AI agents (WebMCP): what a visitor's AI assistant may do in this shop. It uses the same functions as the buttons: search, open a product, fill the cart and
   fill in the order form. It cannot send a pre-order, a payment or a message: that stays the customer's own press. Only browsers that have such an
   assistant load this file (see public.js). */
(()=>{
 const mc=document.modelContext||navigator.modelContext;if(!mc||typeof mc.registerTool!=='function')return;
 const SHOP='https://ferosah.com/',wait=ms=>new Promise(r=>setTimeout(r,ms)),round=n=>Math.round((+n||0)*100)/100;
 const until=async(ok,ms)=>{const t=performance.now();while(!ok()&&performance.now()-t<ms)await wait(150);return ok()};
 const ready=()=>until(()=>typeof items!=='undefined'&&items.length>0&&document.querySelector('#results>*'),20000);
 const abroad=()=>typeof geoView==='function'&&geoView();
 const allowed=()=>PARTS?PARTS.parts.filter(p=>typeof supplierPartAllowed!=='function'||supplierPartAllowed(p)).map(p=>p.file):[];
 const all=async()=>{const f=allowed();if(f.some(x=>!partLoaded.has(x))){await loadParts(f,false);await until(()=>f.every(x=>partLoaded.has(x)),30000)}return items};
 const find=async id=>{const q=String(id||'').trim().toLowerCase(),n=shopNoQ(q),hit=()=>items.find(i=>(n&&shopNo(i)===n)||[i.pid,i.sku,i.id].some(x=>x&&String(x).toLowerCase()===q));return q?hit()||(await all(),hit()):null};
 const brief=i=>({product_number:shopNo(i),name:i.name,price:round(effPrice(i)),currency:'TTD',sold_per:unitLabel(i),availability:stockStatus(i)==='out'?'sold out, can be pre-ordered':isInStore(i)?'in store':'ordered in',link:SHOP+'?p='+encodeURIComponent(i.pid||i.id)});
 const full=i=>{const d={...brief(i),department:catPath(i.catId).map(c=>c.name).join(' > ')};for(const k of ['color','shape','size','material','brand','description'])if(i[k])d[k]=String(i[k]).slice(0,600);return d};
 const cartNow=()=>{const l=cartLines();return {lines:l.map(({c,it})=>({product_number:shopNo(it),name:it.name,quantity:c.qty,...(c.opt?{option:c.opt}:{}),line_total:round(effPrice(it)*c.qty)})),total:round(cartTotal()),currency:'TTD'}};
 const missing=id=>({error:'No product with number '+String(id||'').slice(0,40)+'. Use find_products first.'});
 const PRODUCT={type:'string',description:'Product number as shown in the shop, such as FL-0012',maxLength:60};
 const shape=(properties,required=[])=>({type:'object',properties,required,additionalProperties:false});
 const TOOLS=[
  ['find_products','Search the products of Ferosa the Beads Lady by words (name, colour, shape, material, brand or product number) and get names, prices in Trinidad & Tobago dollars and links. Does not change the page.',
   shape({words:{type:'string',description:'What to look for, such as "gold plated clasp" or "FL-0012"',minLength:1,maxLength:120},max_price:{type:'number',description:'Only products up to this price in TTD',minimum:0},limit:{type:'integer',description:'How many products to return, 10 if left out',minimum:1,maximum:40}},['words']),
   async({words,max_price,limit})=>{const t=String(words||'').toLowerCase().split(/\s+/).filter(Boolean);if(!t.length)return {error:'Give at least one word to search for.'};
    const one=await find(words),hits=one?[one]:(await all()).filter(i=>{const h=searchHay(i);return t.every(x=>h.includes(x))&&(max_price==null||effPrice(i)<=+max_price)});
    hits.sort((a,b)=>isInStore(b)-isInStore(a));return {found:hits.length,products:hits.slice(0,Math.min(40,Math.max(1,+limit||10))).map(brief)}},{readOnlyHint:true,untrustedContentHint:false}],
  ['get_product','Get the details of one product: price, availability, department, colour, size and link.',shape({product_number:PRODUCT},['product_number']),
   async({product_number:n})=>{const i=await find(n);return i?full(i):missing(n)},{readOnlyHint:true}],
  ['list_departments','List the departments of the shop with the number of products in each.',shape({}),
   async()=>({departments:viewRoots().map(c=>({name:c.name,products:countIn(c.id),sections:childrenOf(c.id).map(x=>({name:x.name,products:countIn(x.id)}))}))}),{readOnlyHint:true}],
  ['open_product','Show one product to the customer in the shop, with its picture and details.',shape({product_number:PRODUCT},['product_number']),
   async({product_number:n})=>{const i=await find(n);if(!i)return missing(n);openView(i.id);return {shown:brief(i)}}],
  ['add_to_cart','Put a product in the customer\'s pre-order cart. Nothing is ordered or paid by this.',shape({product_number:PRODUCT,quantity:{type:'integer',description:'How many packs or pieces, 1 if left out',minimum:1,maximum:999},option:{type:'string',description:'Size or other option, only for products that have one',maxLength:60}},['product_number']),
   async({product_number:n,quantity,option})=>{if(abroad())return {error:'Ordering is only for customers in Trinidad & Tobago. The account page has a form to apply for access.'};
    const i=await find(n);if(!i)return missing(n);const q=quantity==null?1:Math.floor(+quantity);if(!(q>=1&&q<=999))return {error:'The quantity must be a whole number from 1 to 999.'};
    const had=cart.reduce((a,c)=>a+c.qty,0);addToCart(i.id,q,option);await wait(60);
    return cart.reduce((a,c)=>a+c.qty,0)>had?{added:{...brief(i),quantity:q},cart:cartNow()}:{error:'This product needs an option first. The shop is now showing the choices to the customer.'}}],
  ['view_cart','See what is in the customer\'s pre-order cart and the total in TTD.',shape({}),async()=>cartNow(),{readOnlyHint:true}],
  ['change_cart','Change how many of a product are in the cart. Quantity 0 takes it out.',shape({product_number:PRODUCT,quantity:{type:'integer',description:'The new quantity, 0 to remove the product',minimum:0,maximum:999}},['product_number','quantity']),
   async({product_number:n,quantity})=>{const i=await find(n),l=i&&cartLines().find(x=>x.it===i),q=Math.floor(+quantity);if(!l)return {error:'That product is not in the cart.'};if(!(q>=0&&q<=999))return {error:'The quantity must be a whole number from 0 to 999.'};
    if(q)l.c.qty=q;else cart.splice(cart.indexOf(l.c),1);saveCart();renderCart();return cartNow()}],
  ['open_checkout','Open the cart so the customer can check it and send the pre-order. The assistant cannot send it.',shape({}),
   async()=>{if(abroad())return {error:'Ordering is only for customers in Trinidad & Tobago.'};openCart();return {...cartNow(),next:cart.length?'The cart is open. The customer checks it, fills in name and email, and presses Send Pre-Order.':'The cart is empty. Add products first.'}}]];
 for(const [name,description,inputSchema,run,annotations] of TOOLS){
  const execute=async input=>{try{if(!await ready())return {error:'The shop is still loading. Try again in a moment.'};return await run(input||{})}catch(e){return {error:'That did not work: '+String(e&&e.message||e).slice(0,160)}}};
  try{const r=mc.registerTool({name,description,inputSchema,execute,annotations:annotations||{readOnlyHint:false}});r&&r.catch&&r.catch(()=>{})}catch{}
 }
 // the shop's own forms (toolname="…" in the page): tell the assistant what happened after it filled one in
 addEventListener('submit',e=>{
  if(!e.agentInvoked||typeof e.respondWith!=='function')return;const id=e.target.id,back=f=>e.respondWith(f().catch(()=>({error:'That did not work.'})));e.preventDefault();
  if(id==='searchForm')back(async()=>{await wait(300);await until(()=>partsReady()&&(!state.q||document.getElementById('pageTitle').textContent.includes(state.q)),30000);const l=filtered();return {shown_on_page:l.length,first:l.slice(0,10).map(brief)}});
  else if(id==='orderForm')back(async()=>{if(abroad())return {error:'Ordering is only for customers in Trinidad & Tobago.'};openCart();return cart.length?{filled_in:true,...cartNow(),next:'Nothing was sent. The customer checks the cart and presses Send Pre-Order.'}:{error:'The cart is empty. Add products first.'}});
  else back(async()=>({sent_by_customer:true,note:'The page shows the shop\'s answer.'}));
 },true);
})();
