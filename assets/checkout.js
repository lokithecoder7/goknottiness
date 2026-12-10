(()=>{'use strict';
const I=window.GKInventory,P=window.GKCatalogue?.P||[],fmt=n=>'₹'+Number(n||0).toLocaleString('en-IN'),$=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&quot;'}[c]));
let cart=[];try{cart=JSON.parse(localStorage.getItem('gk-cart-v3')||'[]')}catch(_){}
cart=Array.isArray(cart)?cart.filter(l=>P[l.id]&&l.shade&&l.n>0&&P[l.id].colors.some(s=>s[0]===l.shade)):[];
let stock=new Map(),requestId=crypto.randomUUID(),requesting=false;
function render(){
 $('#items').innerHTML=cart.length?cart.map(l=>{const p=P[l.id],shade=p.colors.find(s=>s[0]===l.shade),left=stock.get(l.shade)||0;
 return '<div class="item"><div><strong>'+esc(p.name)+'</strong><small>'+esc(l.shade+' · '+(shade?.[1]||l.shade))+' · '+l.n+' ball(s)</small><small>'+(!I.configured?'Stock not connected':left<l.n?'Not enough stock ('+left+' available)':'In stock ('+left+' available)')+'</small></div><b>'+fmt(p.price*l.n)+'</b></div>';}).join(''):'<p>Your bag is empty. <a href="index.html#shop">Browse yarns ↗</a></p>';
 const total=cart.reduce((sum,l)=>sum+P[l.id].price*l.n,0);$('#total').textContent=fmt(total);
 const valid=I.configured&&cart.length&&cart.length<=8&&cart.every(l=>l.n<=5&&(stock.get(l.shade)||0)>=l.n);
 $('#submit').disabled=!valid||requesting;
 if(I.configured&&cart.length&&!valid)$('#status').textContent='Some shades have insufficient stock, or the order exceeds the limit of 8 shades / 5 balls per shade.';
}
async function start(){
 if(!I?.configured){$('#setup-notice').hidden=false;$('#submit').disabled=true;render();return;}
 try{stock=await I.available();render()}catch(e){$('#status').textContent='Could not check inventory: '+e.message;$('#submit').disabled=true}
}
$('#order-form').addEventListener('submit',async e=>{
 e.preventDefault();if(requesting||!I.configured)return;
 const name=$('#name').value.trim(),phone=$('#phone').value.trim();if(name.length<2||!/^[0-9+ ()-]{8,18}$/.test(phone)){$('#status').textContent='Please enter a valid name and phone number';return;}
 requesting=true;render();$('#status').textContent='Checking and reserving stock…';
 try{
  const data=await I.placeOnline(name,phone,cart.map(l=>({sku:l.shade,qty:l.n})),requestId);
  $('#order-form').hidden=true;$('#success').hidden=false;$('#order-id').textContent=data.order_id;$('#expires').textContent=data.reserved_until?new Date(data.reserved_until).toLocaleString('en-IN'):'Refer to your order confirmation';
  const detail=cart.map(l=>{const p=P[l.id];return p.name+' · '+l.shade+' × '+l.n}).join('\n');
  const message='Hi GoKnottiness! I placed an order reservation.\nOrder reference: '+data.order_id+'\n'+detail+'\nName: '+name+'\nPhone: '+phone+'\nPlease confirm my pickup/payment details.';
  $('#whatsapp').href='https://wa.me/918548091019?text='+encodeURIComponent(message);
  localStorage.removeItem('gk-cart-v3');
 }catch(err){$('#status').textContent='Order was not placed: '+err.message;try{stock=await I.available()}catch(_){}render();}
 finally{requesting=false}
});
start();
})();
