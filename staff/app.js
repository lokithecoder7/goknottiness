/* GoKnottiness private POS. No demo sales; every confirmed action uses transactional database RPCs. */
(()=>{'use strict';
const I=window.GKInventory;const $=s=>document.querySelector(s);
const fmt=n=>'₹'+Number(n||0).toLocaleString('en-IN');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let stock=[],products=[],orders=[],lines=[],history=[],deliveryAddresses=[],priceBook=[],manualBill=[],role='cashier',bill=[],billId=crypto.randomUUID(),busy=false,timer=null,stockPage=0,selectedProduct='all',selectedPly='all',stockView='available',catalogLimit=36,lastReceipt='',lastWhatsAppUrl='',pendingReview=null;
const stockPageSize=50;
const devWhatsappSimulation=false; // Explicit staff consent enables real WhatsApp chat sharing in development.
let lastTestWhatsAppReceipt='';
const views=['bill','stock','orders','receipts','history'];
function toast(message){const e=$('#toast');e.textContent=message;e.classList.add('visible');clearTimeout(timer);timer=setTimeout(()=>e.classList.remove('visible'),3600)}
function setStatus(text){$('#sync-status').textContent=text}
function show(section){for(const id of ['setup','login','app'])$('#'+id).hidden=id!==section;$('#logout').hidden=section!=='app';}
function tab(name){for(const id of views)$('#tab-'+id).hidden=id!==name;for(const el of document.querySelectorAll('[data-tab]')){const yes=el.dataset.tab===name;el.classList.toggle('active',yes);el.setAttribute('aria-selected',String(yes));el.tabIndex=yes?0:-1;}$('#mobile-cart-jump').hidden=name!=='bill'||!(bill.length+manualBill.length);if(name==='receipts')void window.GKReceipts?.open();}
const available=s=>s.reviewed?Math.max(0,s.on_hand-s.reserved):0;
const product=s=>products.find(p=>p.id===s.product_id)||{name:'Yarn',mrp_inr:0};
// Prefer a stored shade name, then the verified manufacturer catalogue, then the SKU.
const catalogueShadeNames=new Map((window.GKCatalogue?.P||[]).flatMap(p=>
 (p.colors||[]).map(([sku,name])=>[p.id+'|'+String(sku).trim().toUpperCase(),name])
));
const shadeDisplayName=s=>{
 const supplied=String(s.shade_name||'').trim(),sku=String(s.sku||'').trim();
 if(supplied&&supplied.toUpperCase()!==sku.toUpperCase())return supplied;
 return catalogueShadeNames.get(s.product_id+'|'+sku.toUpperCase())||'Shade name unverified';
};
const fullName=s=>product(s).name+' · '+shadeDisplayName(s);
// Ply metadata comes from the shared yarn catalogue, not from SKU prefixes
// or an inferred hook size. Never show or infer classifications that are unverified.
const plyByProductName=new Map((window.GKCatalogue?.P||[]).map(p=>{
 const raw=typeof p.weight==='string'?p.weight.trim():'';
 const manufacturerClass=/^[1-7]\s+(?:Super Fine|Fine|Light|Medium|Bulky|Super Bulky|Jumbo)$/i.test(raw);
 return [p.name.trim().toLowerCase(),manufacturerClass?raw:null];
}));
const plyFor=s=>plyByProductName.get(product(s).name.trim().toLowerCase())||null;
function renderMetrics(){
 $('#metric-units').textContent=stock.reduce((total,s)=>total+available(s),0).toLocaleString('en-IN');
 $('#metric-shades').textContent=stock.filter(s=>available(s)>0).length;
 $('#metric-pending').textContent=orders.filter(o=>o.channel==='online'&&o.status==='reserved').length;
 $('#metric-bills').textContent=orders.filter(o=>o.channel==='pos'&&o.status==='completed').length;
}
function matchesStockView(s){
 const n=available(s);
 return stockView==='available'?n>0:stockView==='low'?n>0&&n<=3:n===0;
}
function matchingShades(){
 const q=$('#sku-search').value.trim().toLowerCase();
 return stock.filter(s=>product(s).active!==false&&matchesStockView(s)&&(selectedProduct==='all'||String(s.product_id)===selectedProduct)&&(selectedPly==='all'||plyFor(s)===selectedPly)&&(fullName(s)+' '+s.sku).toLowerCase().includes(q)).sort((a,b)=>{
  const aq=a.sku.toLowerCase()===q?0:1,bq=b.sku.toLowerCase()===q?0:1;
  return aq-bq||product(a).name.localeCompare(product(b).name)||shadeDisplayName(a).localeCompare(shadeDisplayName(b),undefined,{numeric:true});
 });
}
function renderProductFilters(){
 const ready=products.filter(p=>p.active!==false&&stock.some(s=>s.product_id===p.id&&matchesStockView(s)));
 if(selectedProduct!=='all'&&!ready.some(p=>String(p.id)===selectedProduct))selectedProduct='all';
 const count=stock.filter(s=>matchesStockView(s)&&product(s).active!==false).length;
 const chip=(id,name,n)=>'<button type="button" class="product-filter'+(selectedProduct===id?' active':'')+'" data-product-filter="'+esc(id)+'" aria-pressed="'+(selectedProduct===id)+'">'+esc(name)+' <span>'+n+'</span></button>';
 $('#product-filters').innerHTML=chip('all','All yarns',count)+ready.map(p=>chip(String(p.id),p.name,stock.filter(s=>s.product_id===p.id&&matchesStockView(s)).length)).join('');
 renderPlyFilters();
 for(const btn of document.querySelectorAll('[data-stock-view]')){
  const active=btn.dataset.stockView===stockView;btn.classList.toggle('active',active);btn.setAttribute('aria-pressed',String(active));
 }
 $('#catalog-section-label').textContent=stockView==='available'?'READY TO SELL':stockView==='low'?'RUNNING LOW':'CURRENTLY UNAVAILABLE';
 $('#catalog-selection-hint').textContent=stockView==='out'?'View only · not sellable':'Tap a shade to add it';
}
function renderPlyFilters(){
 const eligible=stock.filter(s=>product(s).active!==false&&matchesStockView(s)&&(selectedProduct==='all'||String(s.product_id)===selectedProduct));
 const counts=new Map();
 for(const s of eligible){
  const ply=plyFor(s);if(ply)counts.set(ply,(counts.get(ply)||0)+1);
 }
 const values=[...counts.keys()].sort((a,b)=>parseInt(a,10)-parseInt(b,10));
 // Hide the weight filter when no verified classification is available.
 // The affected yarns remain available in the main catalogue.
 const section=document.querySelector('.ply-filter-section');
 if(section)section.hidden=values.length===0;
 // A single yarn with one weight needs only its applicable weight, not an
 // additional "All weights" button. Keep the complete filter for All yarns
 // and for any product with multiple applicable weights.
 const singleWeight=selectedProduct!=='all'&&values.length===1;
 if(!values.length)selectedPly='all';
 else if(singleWeight)selectedPly=values[0];
 else if(selectedPly!=='all'&&!counts.has(selectedPly))selectedPly='all';
 const chip=(value,label,count)=>'<button type="button" class="ply-filter'+(selectedPly===value?' active':'')+'" data-ply-filter="'+esc(value)+'" aria-pressed="'+(selectedPly===value)+'">'+esc(label)+' <span>'+count+'</span></button>';
 $('#ply-filters').innerHTML=(singleWeight?'':chip('all','All weights',eligible.length))+values.map(value=>chip(value,value,counts.get(value))).join('');
}
function shadePhotoMarkup(s,p){
 const reference=window.GKCatalogue?.P?.[s.product_id];
 const possible=reference&&window.GKCatalogue?.photoCandidates?window.GKCatalogue.photoCandidates(reference,s.sku).slice(0,7):[];
 const label=esc(p.name+' '+(shadeDisplayName(s)));
 const fallback='<span class="sku-photo-fallback" aria-hidden="true"><span>✳</span><small>NO PHOTO</small></span>';
 if(!possible.length)return fallback;
 return '<img class="sku-photo" src="'+esc(possible[0])+'" data-photo-options="'+esc(encodeURIComponent(JSON.stringify(possible)))+'" data-photo-index="0" alt="'+label+'" loading="lazy" decoding="async" width="68" height="68">';
}
function renderSearch(){
 const list=matchingShades();
 $('#catalog-count').textContent=list.length+' shade'+(list.length===1?'':'s');
 const shown=list.slice(0,catalogLimit);
 $('#sku-search-results').innerHTML=shown.map(s=>{
  const quantity=available(s),p=product(s),low=quantity<=3,isOut=quantity===0,needsReview=!s.reviewed;
  const inCartQty=bill.find(l=>l.sku===s.sku)?.qty||0;
  const limit=Math.min(99,quantity),sku=esc(s.sku),shade=esc(shadeDisplayName(s));
  const name=esc(p.name),status=needsReview?'Needs verification':isOut?'Out of stock':quantity+' available'+(low?' · Low stock':'');
  const label=esc(p.name+' '+(shadeDisplayName(s)));
  return '<div class="sku-result'+(isOut?' is-unavailable':'')+(inCartQty?' is-in-cart':'')+'" data-catalog-card="'+sku+'" role="group" aria-label="'+label+'">'
   +'<span class="sku-image-frame">'+shadePhotoMarkup(s,p)+'</span>'
   +'<div class="sku-details"><small class="sku-product">'+name+(plyFor(s)?' · '+esc(plyFor(s)):'')+'</small><strong>'+shade+'</strong>'+(shade===sku?'':'<small>'+sku+'</small>')
   +'<span class="sku-availability'+(low&&!isOut?' low':'')+(isOut?' unavailable':'')+'">'+esc(status)+'</span></div>'
   +'<div class="sku-side"><strong class="sku-card-price">'+fmt(p.mrp_inr)+'</strong>'
   +'<div class="catalog-stepper" role="group" aria-label="Quantity in bill for '+label+'">'
   +'<button type="button" class="catalog-step-btn minus" data-catalog-step="-1" data-sku="'+sku+'" aria-label="Remove one '+label+' from bill"'+(inCartQty===0||busy?' disabled':'')+'>−</button>'
   +'<output class="catalog-step-count" aria-label="Quantity in bill">'+inCartQty+'</output>'
   +'<button type="button" class="catalog-step-btn plus" data-catalog-step="1" data-sku="'+sku+'" aria-label="Add one '+label+' to bill"'+(isOut||busy||inCartQty>=limit?' disabled':'')+'>+</button></div></div></div>';
 }).join('')||'<div class="catalog-empty"><span aria-hidden="true">⌕</span><strong>No matching shades</strong><p>'+(stockView==='out'?'No unavailable shades match your filters.':'Try a different yarn name, shade or SKU.')+'</p></div>';
 if(list.length>shown.length)$('#sku-search-results').insertAdjacentHTML('beforeend','<button type="button" class="load-more" data-load-more>Show more shades ('+(list.length-shown.length)+' remaining)</button>');
}
function syncCatalogueSteppers(){
 for(const card of document.querySelectorAll('[data-catalog-card]')){
  const sku=card.dataset.catalogCard,shade=stock.find(s=>s.sku===sku);
  if(!shade)continue;
  const qty=bill.find(l=>l.sku===sku)?.qty||0;
  const minus=card.querySelector('[data-catalog-step="-1"]');
  const plus=card.querySelector('[data-catalog-step="1"]');
  const output=card.querySelector('.catalog-step-count');
  if(output)output.textContent=qty;
  if(minus)minus.disabled=busy||qty===0;
  if(plus)plus.disabled=busy||qty>=Math.min(99,available(shade));
  card.classList.toggle('is-in-cart',qty>0);
 }
}
$('#sku-search-results').addEventListener('error',e=>{
 const img=e.target;
 if(!(img instanceof HTMLImageElement)||!img.classList.contains('sku-photo'))return;
 let urls=[];
 try{urls=JSON.parse(decodeURIComponent(img.dataset.photoOptions||'[]'))}catch(_){}
 const next=Number(img.dataset.photoIndex||0)+1;
 if(next<urls.length){img.dataset.photoIndex=String(next);img.src=urls[next];return;}
 const missing=document.createElement('span');missing.className='sku-photo-fallback';
 const glyph=document.createElement('span');glyph.textContent='✳';
 const note=document.createElement('small');note.textContent='NO PHOTO';
 missing.append(glyph,note);img.replaceWith(missing);
},true);
function renderBill(){
 const count=bill.reduce((total,l)=>total+l.qty,0)+manualBill.reduce((total,l)=>total+l.qty,0);
 const total=bill.reduce((tot,l)=>{const s=stock.find(x=>x.sku===l.sku);return tot+(s?product(s).mrp_inr*l.qty:0)},0)+manualBill.reduce((s,l)=>s+l.qty*l.price,0);
 const stockHtml=bill.map(l=>{
  const s=stock.find(v=>v.sku===l.sku);if(!s)return'';
  const price=product(s).mrp_inr,sku=esc(l.sku),left=available(s);
  return '<article class="bill-line"><div class="bill-line-details"><small>'+esc(product(s).name)+'</small><strong>'+esc(shadeDisplayName(s))+'</strong><small>'+sku+' · '+fmt(price)+' each</small></div><div class="bill-line-actions"><div class="qty-stepper" role="group" aria-label="Quantity for '+sku+'"><button type="button" data-bill-step="-1" data-bill-sku="'+sku+'" aria-label="Decrease '+sku+' quantity"'+(l.qty<=1||busy?' disabled':'')+'>−</button><input type="number" inputmode="numeric" min="1" max="'+Math.min(99,left)+'" value="'+l.qty+'" data-bill-qty="'+sku+'" aria-label="Set quantity for '+sku+'"'+(busy?' disabled':'')+'><button type="button" data-bill-step="1" data-bill-sku="'+sku+'" aria-label="Increase '+sku+' quantity"'+(l.qty>=Math.min(99,left)||busy?' disabled':'')+'>+</button></div><strong class="line-price">'+fmt(price*l.qty)+'</strong><button class="line-remove" type="button" data-bill-remove="'+sku+'" aria-label="Remove '+sku+' from bill"'+(busy?' disabled':'')+'>×</button></div></article>';
 }).join('');
 const manualHtml=manualBill.map(l=>{
  const id=esc(l.id),name=esc(l.name),unit=esc(l.unit);
  return '<article class="bill-line manual-bill-line"><div class="bill-line-details"><small>Manual · no stock deduction</small><strong>'+name+'</strong><small>'+fmt(l.price)+' / '+unit+'</small></div><div class="bill-line-actions"><div class="qty-stepper" role="group" aria-label="Quantity for '+name+'"><button type="button" data-manual-step="-1" data-manual-id="'+id+'" aria-label="Decrease '+name+'"'+(l.qty<=1||busy?' disabled':'')+'>−</button><input type="number" min="1" max="99" value="'+l.qty+'" inputmode="numeric" data-manual-qty="'+id+'" aria-label="Manual item quantity"'+(busy?' disabled':'')+'><button type="button" data-manual-step="1" data-manual-id="'+id+'" aria-label="Increase '+name+'"'+(l.qty>=99||busy?' disabled':'')+'>+</button></div><strong class="line-price">'+fmt(l.price*l.qty)+'</strong><button class="line-remove" type="button" data-manual-remove="'+id+'" aria-label="Remove '+name+'"'+(busy?' disabled':'')+'>×</button></div></article>';
 }).join('');
 $('#bill-lines').innerHTML=stockHtml+manualHtml||'<div class="cart-empty"><span class="cart-empty-art" aria-hidden="true"><img src="../assets/goknottiness-mark.webp" alt="" loading="lazy"></span><strong>Your basket is ready</strong><p>Pick a shade or add a manual item to begin your next sale.</p></div>';
 $('#bill-total').textContent=fmt(total);
 $('#bill-units').textContent=count+' unit'+(count===1?'':'s');
 $('#bill-count').textContent=count+' item'+(count===1?'':'s');
 const entries=bill.length+manualBill.length;
 $('#complete-sale').textContent=busy?'Saving your bill…':entries?'Review sale · '+fmt(total):'Select an item to begin';
 const invalid=entries>30||bill.some(l=>{const s=stock.find(v=>v.sku===l.sku);return !s||l.qty>available(s)||l.qty<1||l.qty>99})
   ||manualBill.some(l=>!Number.isInteger(l.qty)||l.qty<1||l.qty>99||!Number.isInteger(l.price)||l.price<1||l.price>100000)
   ||total>9999999;
 $('#complete-sale').disabled=!entries||busy||invalid;
 $('#clear-bill').disabled=!entries||busy;
 $('#mobile-cart-count').textContent=count+' item'+(count===1?'':'s');
 $('#mobile-cart-total').textContent=fmt(total);
 $('#mobile-cart-jump').hidden=!entries||$('#tab-bill').hidden;
 if(invalid)$('#bill-error').textContent='Check stock limits, manual quantities, prices and the 30-line bill limit.';
 else if(!$('#bill-error').textContent.startsWith('Could not confirm sale:'))$('#bill-error').textContent='';
 syncCatalogueSteppers();
}
function renderPriceBook(){
 const q=$('#price-book-search').value.trim().toLowerCase();
 const matches=priceBook.filter(p=>p.item_name.toLowerCase().includes(q));
 $('#price-book-list').innerHTML=matches.map(p=>'<button type="button" class="manual-preset" data-manual-preset="'+esc(p.item_name)+'"><span>'+esc(p.item_name)+'</span><small>'+(p.price_inr==null?'Set price':fmt(p.price_inr)+' / '+esc(p.unit_label))+'</small></button>').join('')||'<p>No matching accessories.</p>';
}
function addSku(sku){
 if(busy)return false;
 const shade=stock.find(x=>x.sku===sku);if(!shade||available(shade)<1)return false;
 const existing=bill.find(l=>l.sku===sku);
 if(existing){if(existing.qty>=Math.min(99,available(shade))){toast('Maximum available quantity reached for '+sku);return false;}existing.qty++;}
 else{if(bill.length+manualBill.length>=30){toast('A bill can include up to 30 entries');return false;}bill.push({sku,qty:1});}
 $('#sale-success').hidden=true;
 renderBill();return true;
}
function stockStatus(s){const n=available(s);return !s.reviewed?'review':n<1?'out':n<=3?'low':'available'}
function filteredInventory(){
 const q=$('#stock-search').value.trim().toLowerCase(),status=$('#stock-status').value;
 return stock.filter(s=>(status==='all'||stockStatus(s)===status)&&(fullName(s)+' '+s.sku).toLowerCase().includes(q));
}
function renderInventory(){
 const filtered=filteredInventory(),pageCount=Math.max(1,Math.ceil(filtered.length/stockPageSize));
 stockPage=Math.max(0,Math.min(stockPage,pageCount-1));
 const from=stockPage*stockPageSize,rows=filtered.slice(from,from+stockPageSize);
 $('#stock-table').innerHTML=rows.map(s=>{
 const n=available(s),st=stockStatus(s),flag={review:'Needs review',out:'Out of stock',low:'Low stock',available:'Available'}[st];
 const cls=st==='available'?'':st;
 return '<tr><td>'+esc(fullName(s))+'</td><td>'+esc(s.sku)+'</td><td>'+s.on_hand+'</td><td>'+s.reserved+'</td><td><strong>'+n+'</strong></td><td><span class="pill '+cls+'">'+flag+'</span></td><td>'+(role!=='cashier'?'<button type="button" class="button" data-adjust="'+esc(s.sku)+'">Adjust</button>':'—')+'</td></tr>';
 }).join('')||'<tr><td colspan="7">No inventory matches your filters.</td></tr>';
 const start=filtered.length?from+1:0,end=filtered.length?from+rows.length:0;
 $('#stock-summary').textContent='Showing '+start+'–'+end+' of '+filtered.length+' matching shades · '+stock.length+' total shade records';
 $('#stock-page-label').textContent='Page '+(stockPage+1)+' of '+pageCount;
 $('#stock-prev').disabled=stockPage===0;
 $('#stock-next').disabled=stockPage>=pageCount-1;
 $('#stock-export').disabled=!filtered.length;
}
/* CSV exports are restricted to the authenticated staff UI. Spreadsheet formula prefixes are neutralized. */
function csvCell(value){
 let text=String(value??'');if(/^[\s]*[=+@\-]/.test(text))text="'"+text;
 return '"'+text.replace(/"/g,'""')+'"';
}
function exportInventory(){
 const rows=filteredInventory();if(!rows.length)return;
 const data=[['Product','Shade','SKU','MRP (INR)','On hand','Reserved','Available','Status','Reviewed']];
 for(const s of rows){const p=product(s);data.push([p.name,shadeDisplayName(s),s.sku,p.mrp_inr,s.on_hand,s.reserved,available(s),stockStatus(s),s.reviewed?'Yes':'No'])}
 const csv='\uFEFF'+data.map(row=>row.map(csvCell).join(',')).join('\r\n');
 const link=document.createElement('a'),url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
 link.href=url;link.download='goknottiness-inventory-'+new Date().toISOString().slice(0,10)+'.csv';document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),0);
 toast('Exported '+rows.length+' shade records');
}
function renderHistory(){
 $('#history-table').innerHTML=history.map(h=>'<tr><td>'+esc(new Date(h.created_at).toLocaleString('en-IN'))+'</td><td>'+esc(h.sku)+'</td><td>'+esc(h.event_kind.replace(/_/g,' '))+'</td><td>'+Number(h.delta_on_hand)+'</td><td>'+Number(h.delta_reserved)+'</td><td>'+esc(h.reason||'—')+'</td></tr>').join('')||'<tr><td colspan="6">No stock movements recorded yet.</td></tr>';
}
function renderOrders(){
 const relevant=orders.filter(o=>o.channel==='online').slice(0,75);
 $('#online-orders').innerHTML=relevant.map(o=>{
 const items=lines.filter(l=>l.order_id===o.id).map(l=>esc(l.sku)+' × '+l.quantity).join(' · ');
 const addr=deliveryAddresses.find(a=>a.order_id===o.id);
 const delivery=addr?
  '<div class="order-delivery" style="margin-top:10px;padding:10px;background:#f0f6f3;border:1px solid #d6e4dc;border-radius:8px">'
   +'<strong>Delivery address</strong><br>'
   +esc(addr.recipient_name)+' · '+esc(addr.phone)+'<br>'
   +esc(addr.line1)+(addr.line2?', '+esc(addr.line2):'')+'<br>'
   +(addr.landmark?esc(addr.landmark)+'<br>':'')
   +esc(addr.city)+', '+esc(addr.state)+' – '+esc(addr.postal_code)+', India'
   +'</div>'
  :'<p class="footnote">No delivery address recorded (older or pickup-only order).</p>';
 const active=o.status==='reserved';
 return '<article class="order"><div class="order-top"><div><strong>#'+o.receipt_no+' · '+esc(o.customer_name)+'</strong><small>'+esc(o.customer_phone)+' · '+new Date(o.created_at).toLocaleString('en-IN')+'</small><small>'+items+'</small></div><div><span class="pill '+(!active?'out':'')+'">'+esc(o.status)+'</span><strong>'+fmt(o.total_inr)+'</strong></div></div>'+delivery+(active?'<div class="order-actions"><select aria-label="Payment method" data-order-payment="'+o.id+'"><option value="upi">UPI</option><option value="cash">Cash</option><option value="card">Card</option><option value="other">Other</option></select><button type="button" class="primary" data-confirm="'+o.id+'">Confirm sale</button><button type="button" class="button" data-cancel="'+o.id+'">Cancel reservation</button></div><p class="footnote">Held until '+new Date(o.reserved_until).toLocaleString('en-IN')+'</p>':'')+'</article>';
 }).join('')||'<p class="empty">No online orders yet.</p>';
}
async function refresh(){
 try{
 setStatus('Syncing…');
 // Calling stock availability also expires timed-out online reservations.
 await I.available();
 const [p,s,o,l,ev,addresses,book]=await Promise.all([
  I.table('gk_products','id,name,mrp_inr,active','order=id.asc'),
  I.tableAll('gk_stock','sku,product_id,shade_name,on_hand,reserved,reviewed,source,notes','order=product_id.asc,sku.asc'),
  I.table('gk_orders','id,receipt_no,channel,status,customer_name,customer_phone,total_inr,payment_method,created_at,reserved_until','order=created_at.desc&limit=500'),
  I.table('gk_order_lines','order_id,sku,quantity','order=id.desc&limit=1500'),
  I.table('gk_stock_events','sku,delta_on_hand,delta_reserved,event_kind,order_id,reason,created_at','order=created_at.desc&limit=300'),
  I.table('gk_order_delivery_addresses','order_id,recipient_name,phone,line1,line2,landmark,city,state,postal_code','order=created_at.desc&limit=500'),
  I.table('gk_pos_price_book','item_name,price_inr,unit_label,active','active=eq.true&order=item_name.asc')
 ]);
 products=p;stock=s;orders=o;lines=l;history=ev;deliveryAddresses=addresses;priceBook=book;renderPriceBook();
 renderMetrics();renderProductFilters();renderSearch();renderBill();renderInventory();renderOrders();renderHistory();
 window.GKReceipts?.invalidate();if(!$('#tab-receipts').hidden)void window.GKReceipts?.open();
 setStatus('Synced '+new Date().toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'}));
 }catch(e){setStatus('Sync failed');toast(e.message)}
}
async function enter(){
 show('app');
 try{
 const roles=await I.table('gk_staff','role',`user_id=eq.${encodeURIComponent(I.userId)}`);
 if(!roles.length)throw Error('Your login does not have permission to access billing');
 role=roles[0].role;await refresh();
 }catch(e){show('login');I.signOut();$('#login-error').textContent=e.message;return}
 tab('bill');
}
$('#login-form').addEventListener('submit',async e=>{
 e.preventDefault();$('#login-error').textContent='';const btn=e.target.querySelector('button');btn.disabled=true;
 const pin=$('#staff-passcode').value;
 if(!/^[0-9]{4}$/.test(pin)){$('#login-error').textContent='Enter exactly four digits.';btn.disabled=false;return}
 try{await I.signInPin(pin);$('#staff-passcode').value='';await enter();}
 catch(err){$('#staff-passcode').value='';$('#login-error').textContent=err.message}finally{btn.disabled=false}
});
$('#logout').addEventListener('click',()=>{I.signOut();window.GKReceipts?.clear();stock=[];bill=[];manualBill=[];priceBook=[];lastReceipt='';lastWhatsAppUrl='';lastTestWhatsAppReceipt='';pendingReview=null;$('#sale-success').hidden=true;$('#printed-receipt').innerHTML='';$('#reprint-receipt').hidden=true;$('#reshare-whatsapp').hidden=true;show('login')});
$('#refresh').addEventListener('click',refresh);
document.querySelector('.tabs').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(b)tab(b.dataset.tab)});
$('#sku-search').addEventListener('input',()=>{catalogLimit=36;renderSearch()});
$('#sku-search').addEventListener('keydown',e=>{
 if(e.key!=='Enter'||busy)return;
 const query=e.target.value.trim().toLowerCase();if(!query)return;
 const matches=matchingShades().filter(s=>available(s)>0);
 const exact=matches.find(s=>s.sku.toLowerCase()===query);
 const target=exact||(matches.length===1?matches[0]:null);
 if(!target)return;
 e.preventDefault();
 if(addSku(target.sku)){e.target.value='';catalogLimit=36;renderSearch();}
});
$('#catalog-stock-views').addEventListener('click',e=>{
 const b=e.target.closest('[data-stock-view]');if(!b)return;
 stockView=b.dataset.stockView;catalogLimit=36;renderProductFilters();renderSearch();
});
$('#product-filters').addEventListener('click',e=>{
 const b=e.target.closest('[data-product-filter]');if(!b)return;
 selectedProduct=b.dataset.productFilter;
 // Switching yarn types should not preserve an unrelated weight choice.
 selectedPly='all';catalogLimit=36;renderProductFilters();renderSearch();
});
// Standard arrow-key navigation for the accessible staff tablist.
document.querySelector('.tabs').addEventListener('keydown',e=>{
 if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
 const current=e.target.closest('[role="tab"][data-tab]');
 if(!current)return;
 const tabs=[...document.querySelectorAll('.tabs [role="tab"][data-tab]')];
 const index=tabs.indexOf(current);
 if(index<0)return;
 const next=e.key==='Home'?tabs[0]:e.key==='End'?tabs[tabs.length-1]:
   tabs[(index+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length];
 e.preventDefault();
 tab(next.dataset.tab);
 next.focus();
});
$('#ply-filters').addEventListener('click',e=>{
 const b=e.target.closest('[data-ply-filter]');if(!b)return;
 selectedPly=b.dataset.plyFilter;catalogLimit=36;renderPlyFilters();renderSearch();
});
document.addEventListener('keydown',e=>{
 const t=e.target,editing=t instanceof HTMLElement&&(t.isContentEditable||['INPUT','TEXTAREA','SELECT'].includes(t.tagName));
 if((e.key==='/'&&!editing)||((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k')){
  e.preventDefault();if(!$('#tab-bill').hidden)$('#sku-search').focus();
 }
 if(e.key==='Escape'&&document.activeElement===$('#sku-search')){
  $('#sku-search').value='';catalogLimit=36;renderSearch();$('#sku-search').blur();
 }
});
$('#payment-options').addEventListener('click',e=>{
 const b=e.target.closest('[data-payment-method]');if(!b)return;
 $('#payment').value=b.dataset.paymentMethod;
 for(const choice of document.querySelectorAll('[data-payment-method]')){
  const active=choice===b;choice.classList.toggle('selected',active);choice.setAttribute('aria-pressed',String(active));
 }
});
$('#price-book-search').addEventListener('input',renderPriceBook);
$('#price-book-list').addEventListener('click',e=>{
 const btn=e.target.closest('[data-manual-preset]');if(!btn)return;
 const entry=priceBook.find(p=>p.item_name===btn.dataset.manualPreset);if(!entry)return;
 $('#manual-name').value=entry.item_name;
 $('#manual-price').value=entry.price_inr??'';
 $('#manual-unit').value=entry.unit_label;
 $('#manual-qty').value='1';
 (entry.price_inr==null?$('#manual-price'):$('#manual-qty')).focus();
});
$('#manual-item-form').addEventListener('submit',e=>{
 e.preventDefault();if(busy)return;
 const name=$('#manual-name').value.trim(),qty=Number($('#manual-qty').value),
       price=Number($('#manual-price').value),unit=$('#manual-unit').value;
 if(name.length<2||name.length>100||!Number.isInteger(qty)||qty<1||qty>99||
    !Number.isInteger(price)||price<1||price>100000){toast('Enter a product name, quantity (1–99), and a valid unit price.');return;}
 if(bill.length+manualBill.length>=30){toast('A bill can include at most 30 entries.');return;}
 manualBill.push({id:crypto.randomUUID(),name,qty,price,unit});
 $('#manual-item-form').reset();$('#manual-qty').value='1';
 $('#manual-price').value='';
 $('#sale-success').hidden=true;
 renderBill();toast(name+' added as an untracked manual item.');
});
$('#clear-bill').addEventListener('click',()=>{
 if(busy||!(bill.length+manualBill.length))return;
 if(!confirm('Clear all items from this bill? No stock will be changed.'))return;
 bill=[];manualBill=[];billId=crypto.randomUUID();$('#bill-error').textContent='';renderBill();$('#sku-search').focus();
});
$('#mobile-cart-jump').addEventListener('click',()=>$('#checkout-panel').scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'}));
$('#reprint-receipt').addEventListener('click',()=>{if(!lastReceipt)return;$('#printed-receipt').innerHTML=lastReceipt;window.print()});
$('#stock-search').addEventListener('input',()=>{stockPage=0;renderInventory()});
$('#stock-status').addEventListener('change',()=>{stockPage=0;renderInventory()});
$('#stock-prev').addEventListener('click',()=>{stockPage=Math.max(0,stockPage-1);renderInventory()});
$('#stock-next').addEventListener('click',()=>{stockPage++;renderInventory()});
$('#stock-export').addEventListener('click',exportInventory);
$('#sku-search-results').addEventListener('click',e=>{
 const more=e.target.closest('[data-load-more]');
 if(more){catalogLimit+=36;renderSearch();return;}
 const btn=e.target.closest('[data-catalog-step]');
 if(!btn||busy)return;
 const sku=btn.dataset.sku,step=Number(btn.dataset.catalogStep);
 if(step===1){addSku(sku);return;}
 if(step!==-1)return;
 const idx=bill.findIndex(line=>line.sku===sku);
 if(idx<0)return;
 if(bill[idx].qty===1)bill.splice(idx,1);
 else bill[idx].qty--;
 $('#sale-success').hidden=true;
 renderBill();
});
$('#bill-lines').addEventListener('click',e=>{
 if(busy)return;
 const manualRemove=e.target.closest('[data-manual-remove]');
 if(manualRemove){manualBill=manualBill.filter(l=>l.id!==manualRemove.dataset.manualRemove);renderBill();return;}
 const manualStep=e.target.closest('[data-manual-step]');
 if(manualStep){
  const line=manualBill.find(l=>l.id===manualStep.dataset.manualId);if(!line)return;
  line.qty=Math.max(1,Math.min(99,line.qty+Number(manualStep.dataset.manualStep)));
  renderBill();return;
 }
 const remove=e.target.closest('[data-bill-remove]');
 if(remove){bill=bill.filter(l=>l.sku!==remove.dataset.billRemove);renderBill();return;}
 const step=e.target.closest('[data-bill-step]');if(!step)return;
 const line=bill.find(l=>l.sku===step.dataset.billSku),shade=stock.find(v=>v.sku===step.dataset.billSku);
 if(!line||!shade)return;
 line.qty=Math.max(1,Math.min(99,available(shade),line.qty+Number(step.dataset.billStep)));
 renderBill();
});
$('#bill-lines').addEventListener('change',e=>{
 const manualInput=e.target.closest('[data-manual-qty]');
 if(manualInput&&!busy){
  const line=manualBill.find(l=>l.id===manualInput.dataset.manualQty);
  if(line){line.qty=Math.max(1,Math.min(99,Number(manualInput.value)||1));renderBill();}
  return;
 }
 const input=e.target.closest('[data-bill-qty]');if(!input||busy)return;
 const line=bill.find(l=>l.sku===input.dataset.billQty),shade=stock.find(v=>v.sku===input.dataset.billQty);
 if(!line||!shade)return;
 line.qty=Math.max(1,Math.min(99,available(shade),Number(input.value)||1));
 renderBill();
});

$('#complete-sale').addEventListener('click',()=>{
 if(busy||!(bill.length+manualBill.length))return;
 const name=$('#customer-name').value.trim(),phone=$('#customer-phone').value.trim(),method=$('#payment').value;
 if(name.length<2){$('#bill-error').textContent='Enter a customer name (at least 2 characters).';$('#customer-name').focus();return;}
 if(!/^[0-9+ ()-]{8,18}$/.test(phone)){$('#bill-error').textContent='Enter a valid customer phone number.';$('#customer-phone').focus();return;}
 if(bill.some(l=>{const shade=stock.find(s=>s.sku===l.sku);return !shade||l.qty>available(shade)||l.qty>99;})){renderBill();toast('Check basket quantities');return;}
 const items=bill.map(l=>({...l})),manualItems=manualBill.map(l=>({name:l.name,qty:l.qty,price:l.price,unit:l.unit}));
 const total=items.reduce((sum,l)=>{const shade=stock.find(s=>s.sku===l.sku);return sum+product(shade).mrp_inr*l.qty},0)+manualItems.reduce((sum,l)=>sum+l.qty*l.price,0);
 if(total>9999999||items.length+manualItems.length>30){toast('Bill exceeds limits');return;}
 pendingReview={name,phone,method,items,manualItems,requestId:billId,total,whatsappConsent:$("#whatsapp-receipt-consent").checked};
 const trackedRows=items.map(l=>{
  const shade=stock.find(s=>s.sku===l.sku),p=product(shade);
  return '<div class="review-line"><span><strong>'+esc(p.name)+' · '+esc(shadeDisplayName(shade))+'</strong><small>'+esc(l.sku)+' · '+l.qty+' × '+fmt(p.mrp_inr)+'</small></span><strong>'+fmt(l.qty*p.mrp_inr)+'</strong></div>';
 }).join('');
 const manualRows=manualItems.map(l=>'<div class="review-line"><span><strong>'+esc(l.name)+'</strong><small>Manual · '+l.qty+' × '+fmt(l.price)+' / '+esc(l.unit)+' · Untracked</small></span><strong>'+fmt(l.qty*l.price)+'</strong></div>').join('');
 $('#sale-review-lines').innerHTML=trackedRows+manualRows;
 $('#sale-review-total').textContent=fmt(total);
 syncReviewConsent();
 $('#bill-error').textContent='';
 $('#sale-review-dialog').showModal();
});
const reviewDialog=$('#sale-review-dialog');
function syncReviewConsent(){
 if(!pendingReview)return;
 pendingReview.whatsappConsent=$('#whatsapp-receipt-consent').checked;
 const sale=pendingReview;
 const valid=!sale.whatsappConsent||!!whatsappNumber(sale.phone);
 $('#sale-review-confirm').textContent=sale.whatsappConsent?'Save & send to WhatsApp':'Save bill';
 $('#sale-review-confirm').disabled=!valid;
 $('#sale-review-customer').textContent=sale.name+' · '+sale.phone+' · '+sale.method.toUpperCase()+(valid?'':' · Invalid WhatsApp number. Go back to edit.');
}
$('#whatsapp-receipt-consent').addEventListener('change',syncReviewConsent);
function closeReview(){if(reviewDialog.open)reviewDialog.close();pendingReview=null;}
$('#sale-review-cancel').addEventListener('click',closeReview);
$('#sale-review-x').addEventListener('click',closeReview);
reviewDialog.addEventListener('close',()=>{if(!busy)pendingReview=null;});
function whatsappNumber(input){
 const raw=String(input||'').trim(),n=raw.replace(/\D/g,'');
 if(/^[6-9]\d{9}$/.test(n))return '91'+n;
 if(/^0[6-9]\d{9}$/.test(n))return '91'+n.slice(1);
 if(/^91[6-9]\d{9}$/.test(n))return n;
 if(raw.startsWith('+')&&/^\d{8,15}$/.test(n))return n;
 return '';
}
function whatsappReceipt(data,sale){
 return window.GKReceipts.receiptText(posReceiptData(data,sale.items,sale.name,sale.phone,sale.method,sale.manualItems));
}
$('#sale-review-confirm').addEventListener('click',async()=>{
 if(!pendingReview||busy||(pendingReview.whatsappConsent&&!whatsappNumber(pendingReview.phone)))return;
 const sale=pendingReview;pendingReview=null;reviewDialog.close();
 // Open synchronously to preserve the browser user gesture; navigate only after saving.
 const waWindow=sale.whatsappConsent?window.open('about:blank','_blank'):null;
 if(waWindow)waWindow.opener=null;
 busy=true;renderBill();
 let data;
 try{
  data=await I.rpc('gk_checkout_pos_v2',{p_name:sale.name,p_phone:sale.phone,p_method:sale.method,p_lines:sale.items,p_manual_lines:sale.manualItems,p_request_id:sale.requestId});
 }catch(err){
  if(waWindow&&!waWindow.closed)waWindow.close();
  // Keep the request ID and basket intact. A network failure can happen after a database commit.
  $('#bill-error').textContent='Could not confirm sale: '+err.message+'. Check recent bills before retrying; the same bill reference will be used.';
  toast('Sale status uncertain. Refresh/check bills before retrying.');
  busy=false;renderBill();return;
 }
 data.receiptDisplayDate=new Date().toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'});
 lastReceipt=renderReceipt(data,sale.items,sale.name,sale.phone,sale.method,sale.manualItems);
 $('#printed-receipt').innerHTML=lastReceipt;$('#reprint-receipt').hidden=false;
 // Real sharing is authorized by the staff checkbox.
 lastTestWhatsAppReceipt=devWhatsappSimulation?whatsappReceipt(data,sale):'';
 const waNumber=whatsappNumber(sale.phone);
 lastWhatsAppUrl=waNumber?'https://wa.me/'+waNumber+'?text='+encodeURIComponent(whatsappReceipt(data,sale)):'';
 $('#sale-success-whatsapp').disabled=devWhatsappSimulation?!lastTestWhatsAppReceipt:!lastWhatsAppUrl;
 $('#sale-success-whatsapp').textContent=devWhatsappSimulation?'Copy test receipt':(lastWhatsAppUrl?'Send via WhatsApp':'WhatsApp number unavailable');
 $('#reshare-whatsapp').hidden=devWhatsappSimulation||!lastWhatsAppUrl;
 $('#sale-success-title').textContent='Bill #'+data.receipt_no+' saved successfully';
 $('#sale-success-details').textContent=fmt(data.total_inr??sale.total)+' · '+sale.method.toUpperCase()+' payment · '+(sale.items.length?'Tracked inventory updated':'Manual items do not change stock');
 $('#sale-success').hidden=false;
 const delivery=$('#sale-success-delivery');
 delivery.dataset.status='';
 delivery.textContent=sale.whatsappConsent?'Opening customer WhatsApp…':'Bill saved. WhatsApp not requested.';
 bill=[];manualBill=[];billId=crypto.randomUUID();$('#customer-name').value='';$('#customer-phone').value='';$('#sku-search').value='';
 $('#whatsapp-receipt-consent').checked=false;
 $('#bill-error').textContent='';
 busy=false;renderBill();
 if(sale.whatsappConsent){
  if(waWindow&&!waWindow.closed&&lastWhatsAppUrl){
   waWindow.location.replace(lastWhatsAppUrl);
   delivery.textContent='Customer WhatsApp opened with receipt ready. Press Send in WhatsApp to deliver it.';
  }else{
   if(waWindow&&!waWindow.closed)waWindow.close();
   delivery.textContent='Bill saved. WhatsApp could not open automatically; use Send via WhatsApp.';
  }
 }
 try{await refresh()}catch(err){toast('Bill saved, but stock refresh failed: '+err.message)}
 toast('Bill saved successfully. '+(sale.whatsappConsent?'WhatsApp status shown above.':'Print or manually share a receipt.'));
});
$('#sale-success-print').addEventListener('click',()=>{if(lastReceipt){$('#printed-receipt').innerHTML=lastReceipt;window.print()}});
$('#sale-success-whatsapp').addEventListener('click',async()=>{
 if(devWhatsappSimulation){
  if(!lastTestWhatsAppReceipt)return;
  try{
   await navigator.clipboard.writeText(lastTestWhatsAppReceipt);
   toast('Test receipt copied. No WhatsApp message was sent.');
  }catch(_){toast('Could not copy test receipt. The printed receipt is still available.')}
  return;
 }
 if(!lastWhatsAppUrl)return;
 window.open(lastWhatsAppUrl,'_blank','noopener,noreferrer');
});
$('#reshare-whatsapp').addEventListener('click',()=>{if(!devWhatsappSimulation&&lastWhatsAppUrl)window.open(lastWhatsAppUrl,'_blank','noopener,noreferrer')});
$('#sale-success-dismiss').addEventListener('click',()=>$('#sale-success').hidden=true);

function posReceiptData(data,items,name,phone,method,manualItems=[]){
 const tracked=items.map(l=>{const s=stock.find(x=>x.sku===l.sku),p=s?product(s):{name:'Yarn',mrp_inr:0};return {name:p.name,detail:window.GKReceipts.receiptShadeDetail(s?shadeDisplayName(s):'',l.sku),qty:Number(l.qty),rate:Number(p.mrp_inr)};});
 const manual=manualItems.map(l=>({name:l.name,detail:'',qty:Number(l.qty),rate:Number(l.price)}));
 return {number:data.receipt_no,date:data.receiptDisplayDate||new Date().toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'}),channel:'In-store',name,phone,items:[...tracked,...manual],total:data.total_inr,payment:String(method).toUpperCase()};
}
function renderReceipt(data,items,name,phone,method,manualItems=[]){return window.GKReceipts.receiptMarkup(posReceiptData(data,items,name,phone,method,manualItems));}
$('#stock-table').addEventListener('click',e=>{
 const b=e.target.closest('[data-adjust]');if(!b||role==='cashier')return;
 const s=stock.find(x=>x.sku===b.dataset.adjust);if(!s)return;
 $('#adjust-sku').value=s.sku;$('#adjust-title').textContent='Adjust '+s.sku;
 $('#adjust-quantity').value=s.on_hand;$('#adjust-reason').value='';$('#adjust-reviewed').checked=s.reviewed;$('#adjust-modal').hidden=false;$('#adjust-quantity').focus();
});
$('#adjust-cancel').addEventListener('click',()=>$('#adjust-modal').hidden=true);
$('#adjust-form').addEventListener('submit',async e=>{
 e.preventDefault();if(busy)return;
 const sku=$('#adjust-sku').value,qty=Number($('#adjust-quantity').value),reason=$('#adjust-reason').value.trim();
 if(!Number.isInteger(qty)||qty<0||reason.length<5){toast('Enter a valid quantity and reason');return;}
 busy=true;
 try{
  await I.rpc('gk_adjust_stock',{p_sku:sku,p_new_quantity:qty,p_reason:reason,p_mark_reviewed:$('#adjust-reviewed').checked});
  $('#adjust-modal').hidden=true;toast('Stock adjustment recorded');await refresh();
 }catch(err){toast(err.message)}finally{busy=false}
});
$('#online-orders').addEventListener('click',async e=>{
 const confirmBtn=e.target.closest('[data-confirm]'),cancelBtn=e.target.closest('[data-cancel]');if(!confirmBtn&&!cancelBtn||busy)return;
 const id=(confirmBtn||cancelBtn).dataset.confirm||(confirmBtn||cancelBtn).dataset.cancel;
 const order=orders.find(o=>o.id===id);if(!order||order.status!=='reserved')return;
 const yes=confirmBtn?'Complete this online sale and deduct reserved units?':'Cancel this reservation and release held units?';
 if(!confirm(yes))return;
 busy=true;
 try{
  if(confirmBtn){const payment=document.querySelector('[data-order-payment="'+id+'"]')?.value||'other';await I.rpc('gk_confirm_online_order',{p_order_id:id,p_method:payment});toast('Online order confirmed; inventory reduced');}
  else{await I.rpc('gk_cancel_online_order',{p_order_id:id});toast('Hold cancelled and stock released');}
  await refresh();
 }catch(err){toast(err.message)}finally{busy=false}
});
async function start(){
 if(!I?.configured){show('setup');return;}
 show('login');
 try{if(await I.ensureSession())await enter()}catch(_){I.signOut();show('login')}
}
start();
})();
