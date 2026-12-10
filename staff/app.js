/* GoKnottiness private POS. No demo sales; every confirmed action uses transactional database RPCs. */
(()=>{'use strict';
const I=window.GKInventory;const $=s=>document.querySelector(s);
const fmt=n=>'₹'+Number(n||0).toLocaleString('en-IN');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let stock=[],products=[],orders=[],lines=[],history=[],role='cashier',bill=[],billId=crypto.randomUUID(),busy=false,timer=null,stockPage=0;
const stockPageSize=50;
const views=['bill','stock','orders','history'];
function toast(message){const e=$('#toast');e.textContent=message;e.classList.add('visible');clearTimeout(timer);timer=setTimeout(()=>e.classList.remove('visible'),3600)}
function setStatus(text){$('#sync-status').textContent=text}
function show(section){for(const id of ['setup','login','app'])$('#'+id).hidden=id!==section;$('#logout').hidden=section!=='app';}
function tab(name){for(const id of views)$('#tab-'+id).hidden=id!==name;for(const el of document.querySelectorAll('[data-tab]')){const yes=el.dataset.tab===name;el.classList.toggle('active',yes);el.setAttribute('aria-selected',String(yes));}}
const available=s=>s.reviewed?Math.max(0,s.on_hand-s.reserved):0;
const product=s=>products.find(p=>p.id===s.product_id)||{name:'Yarn',mrp_inr:0};
const fullName=s=>product(s).name+' · '+(s.shade_name||s.sku);
function renderMetrics(){
 $('#metric-units').textContent=stock.reduce((total,s)=>total+available(s),0).toLocaleString('en-IN');
 $('#metric-shades').textContent=stock.filter(s=>available(s)>0).length;
 $('#metric-pending').textContent=orders.filter(o=>o.status==='reserved').length;
 $('#metric-bills').textContent=orders.filter(o=>o.status==='completed').length;
}
function renderSearch(){
 const q=$('#sku-search').value.trim().toLowerCase();const list=stock.filter(s=>available(s)>0&&(fullName(s)+' '+s.sku).toLowerCase().includes(q)).slice(0,18);
 $('#sku-search-results').innerHTML=list.map(s=>'<button type="button" class="sku-result" data-sku="'+esc(s.sku)+'"><span><strong>'+esc(fullName(s))+'</strong><small>'+esc(s.sku)+' · '+available(s)+' available</small></span><em>'+fmt(product(s).mrp_inr)+' <b>+</b></em></button>').join('')||'<p class="empty">No matching in-stock shades.</p>';
}
function renderBill(){
 $('#bill-lines').innerHTML=bill.length?bill.map(l=>{
 const s=stock.find(v=>v.sku===l.sku);if(!s)return'';
 return '<div class="bill-line"><div><strong>'+esc(fullName(s))+'</strong><small>'+esc(l.sku)+' · '+fmt(product(s).mrp_inr)+'</small></div><input type="number" min="1" max="'+available(s)+'" value="'+l.qty+'" data-bill-qty="'+esc(l.sku)+'" aria-label="Quantity for '+esc(l.sku)+'"><button data-bill-remove="'+esc(l.sku)+'" type="button" aria-label="Remove item">✕</button></div>';
 }).join(''):'<p class="empty">Choose a yarn shade to begin.</p>';
 $('#bill-total').textContent=fmt(bill.reduce((tot,l)=>{const s=stock.find(x=>x.sku===l.sku);return tot+(s?product(s).mrp_inr*l.qty:0)},0));
 $('#complete-sale').disabled=!bill.length||busy;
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
 for(const s of rows){const p=product(s);data.push([p.name,s.shade_name,s.sku,p.mrp_inr,s.on_hand,s.reserved,available(s),stockStatus(s),s.reviewed?'Yes':'No'])}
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
 const active=o.status==='reserved';
 return '<article class="order"><div class="order-top"><div><strong>#'+o.receipt_no+' · '+esc(o.customer_name)+'</strong><small>'+esc(o.customer_phone)+' · '+new Date(o.created_at).toLocaleString('en-IN')+'</small><small>'+items+'</small></div><div><span class="pill '+(!active?'out':'')+'">'+esc(o.status)+'</span><strong>'+fmt(o.total_inr)+'</strong></div></div>'+(active?'<div class="order-actions"><select aria-label="Payment method" data-order-payment="'+o.id+'"><option value="upi">UPI</option><option value="cash">Cash</option><option value="card">Card</option><option value="other">Other</option></select><button type="button" class="primary" data-confirm="'+o.id+'">Confirm sale</button><button type="button" class="button" data-cancel="'+o.id+'">Cancel reservation</button></div><p class="footnote">Held until '+new Date(o.reserved_until).toLocaleString('en-IN')+'</p>':'')+'</article>';
 }).join('')||'<p class="empty">No online orders yet.</p>';
}
async function refresh(){
 try{
 setStatus('Syncing…');
 // Calling stock availability also expires timed-out online reservations.
 await I.available();
 const [p,s,o,l,ev]=await Promise.all([
  I.table('gk_products','id,name,mrp_inr,active','order=id.asc'),
  I.tableAll('gk_stock','sku,product_id,shade_name,on_hand,reserved,reviewed,source,notes','order=product_id.asc,sku.asc'),
  I.table('gk_orders','id,receipt_no,channel,status,customer_name,customer_phone,total_inr,payment_method,created_at,reserved_until','order=created_at.desc&limit=500'),
  I.table('gk_order_lines','order_id,sku,quantity','order=id.desc&limit=1500'),
  I.table('gk_stock_events','sku,delta_on_hand,delta_reserved,event_kind,order_id,reason,created_at','order=created_at.desc&limit=300')
 ]);
 products=p;stock=s;orders=o;lines=l;history=ev;
 renderMetrics();renderSearch();renderBill();renderInventory();renderOrders();renderHistory();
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
$('#logout').addEventListener('click',()=>{I.signOut();stock=[];bill=[];show('login')});
$('#refresh').addEventListener('click',refresh);
document.querySelector('.tabs').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(b)tab(b.dataset.tab)});
$('#sku-search').addEventListener('input',renderSearch);
$('#stock-search').addEventListener('input',()=>{stockPage=0;renderInventory()});
$('#stock-status').addEventListener('change',()=>{stockPage=0;renderInventory()});
$('#stock-prev').addEventListener('click',()=>{stockPage=Math.max(0,stockPage-1);renderInventory()});
$('#stock-next').addEventListener('click',()=>{stockPage++;renderInventory()});
$('#stock-export').addEventListener('click',exportInventory);
$('#sku-search-results').addEventListener('click',e=>{
 const b=e.target.closest('[data-sku]');if(!b)return;const s=stock.find(x=>x.sku===b.dataset.sku);if(!s||available(s)<1)return;
 const existing=bill.find(l=>l.sku===s.sku);if(existing){if(existing.qty<available(s))existing.qty++}else bill.push({sku:s.sku,qty:1});
 renderBill();toast('Added '+s.sku);
});
$('#bill-lines').addEventListener('input',e=>{
 const sku=e.target.dataset.billQty;if(!sku)return;
 const s=stock.find(x=>x.sku===sku),line=bill.find(l=>l.sku===sku);if(!s||!line)return;
 line.qty=Math.max(1,Math.min(available(s),Number(e.target.value)||1));renderBill();
});
$('#bill-lines').addEventListener('click',e=>{const b=e.target.closest('[data-bill-remove]');if(!b)return;bill=bill.filter(l=>l.sku!==b.dataset.billRemove);renderBill()});
$('#complete-sale').addEventListener('click',async()=>{
 if(busy||!bill.length)return;
 const name=$('#customer-name').value.trim(),phone=$('#customer-phone').value.trim();
 if(name.length<2||!/^[0-9+ ()-]{8,18}$/.test(phone)){toast('Enter customer name and valid phone number');return;}
 if(!confirm('Complete this sale and permanently deduct the listed quantities?'))return;
 busy=true;renderBill();const copy=bill.map(l=>({...l}));const method=$('#payment').value;
 try{
  const data=await I.rpc('gk_checkout_pos',{p_name:name,p_phone:phone,p_method:method,p_lines:copy,p_request_id:billId});
  toast('Bill #'+data.receipt_no+' saved; inventory reduced.');
  const receipt=renderReceipt(data,copy,name,phone,method);
  $('#printed-receipt').innerHTML=receipt;
  bill=[];billId=crypto.randomUUID();$('#customer-name').value='';$('#customer-phone').value='';
  await refresh();window.print();
 }catch(e){toast('Sale NOT completed: '+e.message)}finally{busy=false;renderBill()}
});
function renderReceipt(data,items,name,phone,method){
 const rows=items.map(l=>{const s=stock.find(x=>x.sku===l.sku),rate=s?product(s).mrp_inr:0;return '<tr><td>'+esc(s?product(s).name:'Yarn')+'<br><small>'+esc(l.sku)+'</small></td><td>'+l.qty+'</td><td>'+fmt(rate)+'</td><td>'+fmt(rate*l.qty)+'</td></tr>'}).join('');
 return '<h1>GOKNOTTINESS</h1><p>Electronic City, Bengaluru</p><p>Sales receipt #'+data.receipt_no+' · '+new Date().toLocaleString('en-IN')+'</p><p>Customer: '+esc(name)+' · '+esc(phone)+'</p><table><tr><th>Item</th><th>Qty</th><th>MRP</th><th>Amount</th></tr>'+rows+'</table><h2>Total: '+fmt(data.total_inr)+'</h2><p>Payment: '+esc(method.toUpperCase())+'</p><p>Thank you for shopping with us.</p>';
}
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
