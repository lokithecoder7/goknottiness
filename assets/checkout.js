/* GoKnottiness checkout: live inventory limits before any reservation RPC. */
(()=>{'use strict';
const I=window.GKInventory,P=window.GKCatalogue?.P||[],photoCandidates=window.GKCatalogue?.photoCandidates,$=s=>document.querySelector(s);
const Auth=window.GKCustomerAuth;
let verifiedPhone='',pendingOtpPhone='',lastOtpRequestAt=0,otpRequestInFlight=false,otpVerifyInFlight=false;
function verifiedUi(phone){
 verifiedPhone=phone;
 $('#phone').value=phone;
 $('#verified-phone').textContent=phone;
 $('#otp-panel').hidden=true;$('#verified-identity').hidden=false;
 $('#order-form').hidden=false;
 render();
}
function signInUi(){
 verifiedPhone='';pendingOtpPhone='';
 $('#phone').value='';
 $('#verified-identity').hidden=true;$('#order-form').hidden=true;
 $('#otp-panel').hidden=false;$('#otp-verify-form').hidden=true;
 $('#otp-feedback').textContent='';
 render();
}
$('#otp-request-form').addEventListener('submit',async e=>{
 e.preventDefault();
 if(otpRequestInFlight||!Auth?.configured)return;
 const mobile=$('#otp-mobile').value.trim();
 if(Date.now()-lastOtpRequestAt<60000){
  $('#otp-feedback').textContent='An OTP was recently requested. Please check your SMS before trying again.';
  return;
 }
 const btn=$('#otp-send');otpRequestInFlight=true;btn.disabled=true;
 $('#otp-feedback').textContent='Requesting an SMS verification code…';
 try{
  pendingOtpPhone=await Auth.requestOtp(mobile);
  lastOtpRequestAt=Date.now();
  $('#otp-sent-to').textContent='SMS verification code sent to '+pendingOtpPhone;
  $('#otp-verify-form').hidden=false;
  $('#otp-feedback').textContent='Enter the six-digit code received by SMS.';
  $('#otp-code').focus();
 }catch(err){
  pendingOtpPhone='';
  $('#otp-verify-form').hidden=true;
  $('#otp-feedback').textContent='Could not send OTP: '+String(err.message||err);
 }finally{otpRequestInFlight=false;btn.disabled=false}
});
$('#otp-verify-form').addEventListener('submit',async e=>{
 e.preventDefault();
 if(otpVerifyInFlight||!pendingOtpPhone)return;
 const btn=$('#otp-verify');otpVerifyInFlight=true;btn.disabled=true;
 $('#otp-feedback').textContent='Verifying code…';
 try{
  const result=await Auth.verifyOtp(pendingOtpPhone,$('#otp-code').value.trim());
  $('#otp-code').value='';
  verifiedUi(result.phone);
 }catch(err){$('#otp-feedback').textContent='OTP verification failed: '+String(err.message||err)}
 finally{otpVerifyInFlight=false;btn.disabled=false}
});
$('#otp-change').addEventListener('click',async()=>{
 await Auth.signOut();
 signInUi();
});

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
const UPI_ADDRESS='Q464372024@ybl';
const payChoice=()=>{
 const choice=document.querySelector('[name="payment_choice"]:checked')?.value||'upi';
 return choice==='online'&&!paymentEnabled?'upi':choice;
};
function updatePaymentChoice(){
 const choice=payChoice();
 $('#submit').textContent=choice==='online'?'Continue to verified PhonePe checkout':
   choice==='upi'?'Reserve & pay by UPI':'Reserve for pickup';
 $('#payment-explanation').textContent=choice==='online'
   ?'PhonePe verifies the payment on our server and finalizes stock only after confirmation.'
   :choice==='upi'
   ?'Your order is reserved first. Then pay to our real UPI merchant QR; staff must verify the received payment before marking it paid.'
   :'Reserve now and pay at pickup. No online payment is collected.';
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

/* Use the actual selected shade's catalogue photos, never a different colour. */
function checkoutPhoto(product,shadeCode){
 const urls=typeof photoCandidates==='function'?photoCandidates(product,shadeCode):[];
 if(!urls?.length)return '<span class="checkout-photo-missing" aria-label="Yarn photo unavailable">Photo unavailable</span>';
 const alt=product.name+' — shade '+shadeCode;
 return '<img class="checkout-product-photo" src="'+esc(urls[0])+'"'
   +' data-photo-index="0" data-photo-options="'+esc(encodeURIComponent(JSON.stringify(urls)))+'"'
   +' data-shade="'+esc(shadeCode)+'" alt="'+esc(alt)+'" loading="lazy" decoding="async" width="88" height="88">';
}
$('#items').addEventListener('error',event=>{
 const img=event.target;
 if(!(img instanceof HTMLImageElement)||!img.classList.contains('checkout-product-photo'))return;
 let urls=[];try{urls=JSON.parse(decodeURIComponent(img.dataset.photoOptions||'[]'))}catch(_){}
 const index=Number(img.dataset.photoIndex||0)+1;
 if(index<urls.length){
  img.dataset.photoIndex=String(index);img.src=urls[index];return;
 }
 const fallback=document.createElement('span');
 fallback.className='checkout-photo-missing';
 fallback.setAttribute('role','img');
 fallback.setAttribute('aria-label','Photo unavailable for shade '+(img.dataset.shade||''));
 fallback.textContent='Photo unavailable';
 img.replaceWith(fallback);
},true);
function render(){
 $('#items').innerHTML=cart.length?cart.map(l=>{
  const p=P[l.id],shade=p.colors.find(s=>s[0]===l.shade),count=left(l.shade),max=allowed(l.shade),invalid=loaded&&l.n>max;
  const status=!loaded?'Checking available stock…':count<1?'Out of stock':count+' available'+(invalid?' · Please reduce quantity':'');
  return '<article class="item'+(invalid?' item-warning':'')+'"><div class="checkout-photo">'+checkoutPhoto(p,l.shade)+'</div><div class="item-info"><strong>'+esc(p.name)+'</strong><small>'+esc(l.shade+' · '+(shade?.[1]||l.shade))+'</small>'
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
 $('#submit').disabled=requesting||!result.ok||!verifiedPhone;
 if(!requesting&&!$('#success').hidden)return;
 $('#status').textContent=!verifiedPhone?'Verify your mobile by SMS OTP to continue.':
   (result.ok?'All selected shades are available. Stock is rechecked when you reserve.':result.message);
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
 const name=$('#name').value.trim(),phone=verifiedPhone;
 if(!Auth?.configured||!verifiedPhone){$('#status').textContent='Verify your mobile number first.';return}
 const address={
  line1:$('#address-line1').value.trim(),
  line2:$('#address-line2').value.trim(),
  landmark:$('#address-landmark').value.trim(),
  city:$('#address-city').value.trim(),
  state:$('#address-state').value.trim(),
  postal_code:$('#address-postal').value.trim()
 };
 if(name.length<2||name.length>80||address.line1.length<8||address.line1.length>180
   ||address.city.length<2||address.city.length>80
   ||address.state.length<2||address.state.length>80
   ||!/^[1-9][0-9]{5}$/.test(address.postal_code)){
  $('#status').textContent='Complete your name, delivery address, city, state and six-digit PIN code.';return;
 }
 const chosenPayment=payChoice();
 requesting=true;render();$('#status').textContent='Rechecking live inventory before reserving…';
 try{
  const fresh=await I.available();
  if(!(fresh instanceof Map))throw Error('Could not verify available stock.');
  stock=fresh;loaded=true;
  const check=validate();
  if(!check.ok){$('#status').textContent=check.message;return;}
  const items=cart.map(l=>({sku:l.shade,qty:l.n}));
  const data=await Auth.placeOrder(name,address,items,requestId);
  // A reservation is not a confirmed payment. Gateway payments are server-verified;
  // direct static QR transfers must be reconciled by staff.
  if(chosenPayment==='online'){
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
  }else if(chosenPayment==='upi'){
   $('#payment-note').textContent='Order reserved — payment pending verification. Scan the UPI QR, pay the exact amount, then staff can confirm receipt in the merchant account. Scanning alone does not mark this order paid.';
  }else $('#payment-note').textContent='Payment is due at pickup. No online payment was made.';
  $('#order-form').hidden=true;$('#success').hidden=false;
  $('#order-id').textContent=data.order_id;
  $('#expires').textContent=data.reserved_until?new Date(data.reserved_until).toLocaleString('en-IN'):'See your order confirmation';
  const upiDetails=$('#upi-order-payment');
  upiDetails.hidden=chosenPayment!=='upi';
  if(chosenPayment==='upi'){
   const amount=Number(data.total_inr);
   $('#upi-due').textContent=fmt(amount);
   $('#upi-reference').textContent=data.order_id;
   // This opens an installed UPI app with amount prefilled; it does NOT verify payment.
   const paymentParams=new URLSearchParams({pa:UPI_ADDRESS,pn:'PhonePeMerchant',am:amount.toFixed(2),cu:'INR',tn:'GK'+String(data.order_id).slice(0,12)});
   $('#upi-app-link').href='upi://pay?'+paymentParams.toString();
  }
  const details=cart.map(l=>P[l.id].name+' · '+l.shade+' × '+l.n).join('\n');
  $('#whatsapp').href='https://wa.me/918548091019?text='+encodeURIComponent('Hi GoKnottiness! I placed an order reservation.\nOrder reference: '+data.order_id+'\n'+details+'\nName: '+name+'\nVerified phone: '+phone+'\nPlease confirm my pickup/payment details.');
  try{localStorage.removeItem('gk-cart-v3')}catch(_){}
 }catch(err){
  const message=String(err?.message||'Could not reserve stock');
  $('#status').textContent='Reservation not confirmed: '+message+'. If a network error occurred, check with the studio before submitting a new order.';
  try{stock=await I.available();loaded=true}catch(_){loaded=false}
 }finally{requesting=false;if($('#success').hidden){const preserved=$('#status').textContent;render();if(preserved.startsWith('Reservation not confirmed:'))$('#status').textContent=preserved;}}
});
window.addEventListener('focus',()=>{if(!document.hidden&&!requesting)refresh()});
if(!Auth?.configured){
 $('#otp-feedback').textContent='Phone OTP sign-in is not connected to the development authentication service.';
 $('#otp-send').disabled=true;
}else Auth.ensureSession().then(session=>{
 if(session?.phone)verifiedUi(session.phone);
 else signInUi();
}).catch(()=>signInUi());
if(!I?.configured){$('#setup-notice').hidden=false;render();}
else{
 refresh();
 I.phonePeConfig().then(config=>{
  paymentEnabled=!!config?.enabled&&config?.mode==='sandbox';
  const online=document.querySelector('input[name="payment_choice"][value="online"]');
  const upi=document.querySelector('input[name="payment_choice"][value="upi"]');
  online.disabled=!paymentEnabled;
  upi.checked=true;
  $('#payment-choices').hidden=false;
  updatePaymentChoice();
 }).catch(()=>{
  paymentEnabled=false;
  document.querySelector('input[name="payment_choice"][value="online"]').disabled=true;
  document.querySelector('input[name="payment_choice"][value="upi"]').checked=true;
  $('#payment-choices').hidden=false;
  updatePaymentChoice();
 });
}
})();