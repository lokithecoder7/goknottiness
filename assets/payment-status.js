/* PhonePe redirect is NOT proof of payment. Check only the server-verified order status. */
(()=>{'use strict';
const $=s=>document.querySelector(s),id=new URL(location.href).searchParams.get('order')||'';
let saved=null;try{saved=JSON.parse(sessionStorage.getItem('gk-phonepe-pending-v1')||'null')}catch(_){}
const valid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id);
const authorized=valid&&saved?.order_id===id&&typeof saved?.phone==='string'&&(Date.now()-Number(saved?.created_at||0)<86400000);
$('#order-ref').textContent=valid?'Reservation reference: '+id:'';
let busy=false,pollCount=0,pollTimer=null;
const MAX_AUTO_CHECKS=12;
function scheduleNext(){
 if(pollTimer!==null){clearTimeout(pollTimer);pollTimer=null;}
 if(pollCount>=MAX_AUTO_CHECKS||document.hidden)return;
 pollTimer=setTimeout(()=>{pollTimer=null;verify();},15000);
}
async function verify(){
 if(busy)return;
 if(!authorized){$('#verify-heading').textContent='Payment verification unavailable';$('#verify-result').textContent='This browser does not have the matching reservation. Contact our studio with your order reference for help. No payment was marked successful.';$('#check-again').disabled=true;return}
 busy=true;$('#check-again').disabled=true;$('#verify-result').textContent='Confirming payment with PhonePe…';
 try{
  const r=await window.GKInventory.phonePeStatus(id,saved.phone);
  const status=r?.status||'verification_unavailable';
  $('#verify-result').dataset.result=status;
  if(status==='pending'||status==='initiation_uncertain'||status==='verification_unavailable'||status==='not_started'){
   pollCount++;
   scheduleNext();
  }else if(pollTimer!==null){clearTimeout(pollTimer);pollTimer=null;}
  if(status==='completed'){
   $('#verify-heading').textContent='Payment verified';
   $('#verify-result').textContent='PhonePe payment confirmed, and your GoKnottiness order has been finalized. Receipt number: '+(r.receipt_no||'See confirmation')+'. Thank you!';
   try{localStorage.removeItem('gk-cart-v3');sessionStorage.removeItem('gk-phonepe-pending-v1')}catch(_){}
   $('#check-again').hidden=true;
  }else if(status==='paid_review'){
   $('#verify-heading').textContent='Payment received — review needed';
   $('#verify-result').textContent='PhonePe confirmed your payment, but the yarn reservation is no longer active. We have flagged it for manual fulfilment or refund. Please contact our studio; do not pay again.';
   $('#check-again').hidden=true;
  }else if(status==='failed'){
   $('#verify-heading').textContent='Payment not completed';
   $('#verify-result').textContent='PhonePe reports that the payment failed. Your reservation may still be active. Do not attempt another payment for this order without confirming its status with our studio.';
  }else if(status==='amount_mismatch'){
   $('#verify-heading').textContent='Payment needs review';
   $('#verify-result').textContent='The payment amount could not be matched to your order. Our team must review it. Do not pay again.';
  }else if(status==='pending'){
   $('#verify-heading').textContent='Payment being processed';
   $('#verify-result').textContent='PhonePe has not confirmed payment. Checking automatically every 15 seconds while this page is open; do not pay a second time.';
  }else{
   $('#verify-heading').textContent='Payment confirmation unavailable';
   $('#verify-result').textContent='The gateway could not verify this payment right now. No successful payment is assumed. Please contact our studio before retrying.';
  }
 }catch(_){
  $('#verify-heading').textContent='Could not verify payment';
  $('#verify-result').textContent='We could not contact the verification service. Do not pay again without checking your PhonePe transaction history and contacting our studio.';
 }finally{busy=false;$('#check-again').disabled=false}
}
$('#check-again').addEventListener('click',()=>{pollCount=0;verify()});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&pollTimer!==null){clearTimeout(pollTimer);pollTimer=null;}
 else if(!document.hidden&&pollCount<MAX_AUTO_CHECKS&&!busy&&$('#verify-result').dataset.result==='pending')scheduleNext();
});
window.addEventListener('pagehide',()=>{if(pollTimer!==null)clearTimeout(pollTimer)});
verify();
})();