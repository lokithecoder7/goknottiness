/* GoKnottiness checkout: live inventory limits before any reservation RPC. */
(()=>{'use strict';
const I=window.GKInventory,P=window.GKCatalogue?.P||[],$=s=>document.querySelector(s);
const fmt=n=>'₹'+Number(n||0).toLocaleString('en-IN');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MAX_PER_SHADE=5,MAX_SHADES=8;
function readBag(){
 let rows=[];try{rows=JSON.parse(localStorage.getItem('gk-cart-v3')||'[]')}catch(_){}
 if(!Array.isArray(rows))return [];
 const combined=new Map();
 for(const l of rows){
  if(!Number.isInteger(l?.id)||!P[l.id]||!P[l.id].colors.some(s=>s[0]===l.shade)||!Number.isInteger(l.n)||l.n<1)continue;
  const key=l.shade,entry=combined.get(key);
  if(entry)entry.n+=l.n;else combined.set(key,{id:l.id,shade:key,n:l.n});
 }
 return [...combined.values()];
}
let cart=readBag(),stock=new Map(),loaded=false,requestId=crypto.randomUUID(),requesting=false;
let paymentEnabled=false;
const payChoice=()=>paymentEnabled&&document.querySelector('[name="payment_choice"]:checked')?.value==='online'?'online':'pickup';
function updatePaymentChoice(){
 const online=payChoice()==='online';
 $('#submit').textContent=online?'Continue to verified PhonePe checkout':'Reserve for pickup';
 $('#payment-explanation').textContent=online
  ?'Payment is processed by PhonePe, including UPI options. Your order is confirmed as paid only after our server verifies the gateway transaction.'
  :paymentEnabled
   ?'Reserve for pickup, without an online payment. Payment and collection will be confirmed by staff.'
   :'Online payment is not activated. This test site will not take real money or automatically confirm payment from the static merchant QR.';
}
document.getElementById('payment-choices').addEventListener('change',updatePaymentChoice);
const left=sku=>loaded?Math.max(0,Number(stock.get(sku)||0)):0;
const allowed=sku=>Math.min(MAX_PER_SHADE,left(sku));
function validate(){
 if(!I?.configured||!loaded)return {ok:false,message:'Live inventory is temporarily unavailable. Reservations are paused.'};
 if(!cart.length)return {ok:false,message:'Your bag is empty.'};
 if(cart.length>MAX_SHADES)return {ok:false,message:'Please choose no more than 8 different shades per order.'};
 for(const l of cart){
  if(!Number.isInteger(l.n)||l.n<1||l.n>MAX_PER_SHADE)return {ok:false,message:'Maximum five balls per shade ('+l.shade+').'};
  if(l.n>left(l.shade))return {ok:false,message:'Only '+left(l.shade)+' available for shade '+l.shade+'. Adjust your bag.'};
 }
 return {ok:true,message:''};
}
function saveBag(){try{localStorage.setItem('gk-cart-v3',JSON.stringify(cart))}catch(_){}}
function render(){
 $('#items').innerHTML=cart.length?cart.map(l=>{
  const p=P[l.id],shade=p.colors.find(s=>s[0]===l.shade),count=left(l.shade),max=allowed(l.shade),invalid=loaded&&l.n>max;
  const status=!loaded?'Checking available stock…':count<1?'Out of stock':count+' available'+(invalid?' · Please reduce quantity':'');
  return '<article class="item'+(invalid?' item-warning':'')+'"><div class="item-info"><strong>'+esc(p.name)+'</strong><small>'+esc(l.shade+' · '+(shade?.[1]||l.shade))+'</small>'
   +'<span class="item-stock'+(invalid?' shortage':'')+'">'+esc(status)+'</span>'
   +'<div class="checkout-qty" role="group" aria-label="Quantity of '+esc(p.name+' '+l.shade)+'">'
   +'<button type="button" data-change="-1" data-sku="'+esc(l.shade)+'" aria-label="Reduce '+esc(l.shade)+' quantity"'+(requesting?' disabled':'')+'>−</button>'
   +'<output>'+l.n+'</output>'
   +'<button type="button" data-change="1" data-sku="'+esc(l.shade)+'" aria-label="Increase '+esc(l.shade)+' quantity"'+(!loaded||requesting||l.n>=max?' disabled':'')+'>+</button>'
   +'<button type="button" class="item-remove" data-remove="'+esc(l.shade)+'"'+(requesting?' disabled':'')+'>Remove</button>'
   +(invalid&&max>0?'<button type="button" class="item-fix" data-fix="'+esc(l.shade)+'">Set to '+max+' available</button>':'')
   +'</div></div><b>'+fmt(p.price*l.n)+'</b></article>';
 }).join(''):'<p>Your bag is empty. <a href="index.html#shop">Browse yarns ↗</a></p>';
 const total=cart.reduce((sum,l)=>sum+P[l.id].price*l.n,0);
 $('#total').textContent=fmt(total);
 const result=validate();
 $('#submit').disabled=requesting||!result.ok;
 if(!requesting&&!$('#success').hidden)return;
 $('#status').textContent=result.ok?'All selected shades are available. Stock is rechecked when you reserve.':result.message;
}
async function refresh(){
 try{const map=await I.available();if(!(map instanceof Map))throw Error('Invalid inventory response');stock=map;loaded=true;}
 catch(err){loaded=false;stock=new Map();$('#status').textContent='Could not refresh live stock: '+err.message;}
 render();return loaded;
}
$('#items').addEventListener('click',e=>{
 if(requesting)return;
 const remove=e.target.closest('[data-remove]'),fix=e.target.closest('[data-fix]'),step=e.target.closest('[data-change]');
 if(!remove&&!fix&&!step)return;
 const sku=remove?.dataset.remove||fix?.dataset.fix||step?.dataset.sku;
 const item=cart.find(l=>l.shade===sku);if(!item)return;
 if(remove)cart=cart.filter(l=>l.shade!==sku);
 else if(fix){item.n=Math.min(item.n,allowed(sku));if(item.n<1)cart=cart.filter(l=>l.shade!==sku);}
 else{
  const delta=Number(step.dataset.change);
  if(delta===1){if(!loaded||item.n>=allowed(sku))return;item.n++;}
  else if(item.n===1)cart=cart.filter(l=>l.shade!==sku);
  else item.n--;
 }
 saveBag();render();
});
$('#order-form').addEventListener('submit',async e=>{
 e.preventDefault();if(requesting||!I?.configured)return;
 const name=$('#name').value.trim(),phone=$('#phone').value.trim();
 if(name.length<2||!/^[0-9+ ()-]{8,18}$/.test(phone)){$('#status').textContent='Please enter a valid name and phone number.';return;}
 requesting=true;render();$('#status').textContent='Rechecking live inventory before reserving…';
 try{
  const fresh=await I.available();
  if(!(fresh instanceof Map))throw Error('Could not verify available stock.');
  stock=fresh;loaded=true;
  const check=validate();
  if(!check.ok){$('#status').textContent=check.message;return;}
  const items=cart.map(l=>({sku:l.shade,qty:l.n}));
  const data=await I.placeOnline(name,phone,items,requestId);
  // A reservation is not a payment. The order is finalized only by the
  // server after it verifies PhonePe's transaction status.
  if(payChoice()==='online'){
   try{
    sessionStorage.setItem('gk-phonepe-pending-v1',JSON.stringify({order_id:data.order_id,phone,created_at:Date.now()}));
    const pay=await I.phonePeCreate(data.order_id,phone);
    if(pay.status!=='pending'||!/^https:\/\/[^\s]+$/.test(pay.redirect_url||''))
      throw Error(pay.message||'Payment gateway could not create checkout');
    const redirect=new URL(pay.redirect_url);
    if(!redirect.hostname.endsWith('.phonepe.com')||redirect.protocol!=='https:')
      throw Error('Payment provider returned an unexpected checkout address');
    location.assign(redirect.href);
    return;
   }catch(paymentError){
    $('#payment-note').textContent='PhonePe payment was not started or confirmed: '+paymentError.message+'. Your yarn is reserved. Do not create a duplicate order; contact our team for payment assistance.';
   }
  }else $('#payment-note').textContent='Payment is due at pickup. No online payment was made.';
  $('#order-form').hidden=true;$('#success').hidden=false;
  $('#order-id').textContent=data.order_id;
  $('#expires').textContent=data.reserved_until?new Date(data.reserved_until).toLocaleString('en-IN'):'See your order confirmation';
  const details=cart.map(l=>P[l.id].name+' · '+l.shade+' × '+l.n).join('\n');
  $('#whatsapp').href='https://wa.me/918548091019?text='+encodeURIComponent('Hi GoKnottiness! I placed an order reservation.\nOrder reference: '+data.order_id+'\n'+details+'\nName: '+name+'\nPhone: '+phone+'\nPlease confirm my pickup/payment details.');
  try{localStorage.removeItem('gk-cart-v3')}catch(_){}
 }catch(err){
  const message=String(err?.message||'Could not reserve stock');
  $('#status').textContent='Reservation not confirmed: '+message+'. If a network error occurred, check with the studio before submitting a new order.';
  try{stock=await I.available();loaded=true}catch(_){loaded=false}
 }finally{requesting=false;if($('#success').hidden){const preserved=$('#status').textContent;render();if(preserved.startsWith('Reservation not confirmed:'))$('#status').textContent=preserved;}}
});
window.addEventListener('focus',()=>{if(!document.hidden&&!requesting)refresh()});
if(!I?.configured){$('#setup-notice').hidden=false;render();}
else{
 refresh();
 I.phonePeConfig().then(config=>{
  paymentEnabled=!!config?.enabled&&config?.mode==='sandbox';
  const online=document.querySelector('input[name="payment_choice"][value="online"]');
  const pickup=document.querySelector('input[name="payment_choice"][value="pickup"]');
  online.disabled=!paymentEnabled;
  online.checked=paymentEnabled;
  pickup.checked=!paymentEnabled;
  $('#payment-choices').hidden=false;
  updatePaymentChoice();
 }).catch(()=>{
  paymentEnabled=false;
  document.querySelector('input[name="payment_choice"][value="online"]').disabled=true;
  document.querySelector('input[name="payment_choice"][value="pickup"]').checked=true;
  $('#payment-choices').hidden=false;
  updatePaymentChoice();
 });
}
})();