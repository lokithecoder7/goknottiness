/* Customer stock UI. Database reservation RPC remains authoritative. */
(()=>{'use strict';
const I=window.GKInventory,P=window.GKCatalogue?.P||[],$=s=>document.querySelector(s);
const MAX=5,MAX_LINES=8;
let stock=new Map(),loaded=false,syncPromise=null;
const available=sku=>loaded?Math.max(0,Number(stock.get(sku)||0)):0;
const maxFor=sku=>Math.min(MAX,available(sku));
const bag=()=>{try{const x=JSON.parse(localStorage.getItem('gk-cart-v3')||'[]');return Array.isArray(x)?x:[]}catch(_){return []}};
const inBag=sku=>bag().reduce((a,l)=>a+(l?.shade===sku&&Number.isInteger(l.n)&&l.n>0?l.n:0),0);
const showError=msg=>{const t=$('#toast');if(t){t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),3500)}else alert(msg)};
function validateCart(){
 const items=bag(),sum=new Map();
 if(!loaded||!I?.configured||!items.length)return {ok:false,message:'Live stock is unavailable or the bag is empty.'};
 for(const l of items){
  const p=P[l?.id];
  if(!p?.colors?.some(c=>c[0]===l.shade)||!Number.isInteger(l.n)||l.n<1)return {ok:false,message:'Invalid shade or quantity in bag.'};
  sum.set(l.shade,(sum.get(l.shade)||0)+l.n);
 }
 if(sum.size>MAX_LINES)return {ok:false,message:'A reservation can contain up to eight shades.'};
 for(const [sku,qty] of sum){
  if(qty>MAX)return {ok:false,message:'Maximum five balls per shade.'};
  if(qty>available(sku))return {ok:false,message:'Only '+available(sku)+' balls available for '+sku+'.'};
 }
 return {ok:true,message:''};
}
function setLink(){
 const checkout=$('#checkout');if(!checkout)return;
 const r=validateCart();
 checkout.setAttribute('aria-disabled',String(!r.ok));
 checkout.href=new URL('checkout.html',location.href).href;
 checkout.removeAttribute('target');
 checkout.textContent='Reserve available yarns ↗';checkout.title=r.ok?'Review your reservation':r.message;
}
function stableSort(nodes,rank){
 if(nodes.length<2)return;
 const ordered=nodes.map((n,i)=>({n,i,r:rank(n)})).sort((a,b)=>a.r-b.r||a.i-b.i).map(x=>x.n);
 if(ordered.some((n,i)=>nodes[i]!==n))nodes[0].parentElement.append(...ordered);
}
const productSlug=p=>p.name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'');
function updateCards(){
 const cards=[...document.querySelectorAll('#grid .yarn-card')];
 for(const card of cards){
  const a=card.querySelector('a[href*="product.html?yarn="]');if(!a)continue;
  const slug=new URL(a.href,location.href).searchParams.get('yarn');
  const p=P.find(item=>productSlug(item)===slug);if(!p)continue;
  const unknown=!p.colors.length,units=p.colors.reduce((sum,s)=>sum+available(s[0]),0);
  const rank=!loaded||unknown?1:units>0?0:2;
  card.dataset.stockRank=String(rank);
  const badge=card.querySelector('.gk-stock-badge')||document.createElement('span');
  badge.className='gk-stock-badge'+(rank===0?' in-stock':'');
  badge.textContent=!loaded?'Checking stock…':unknown?'Ask about availability':units>0?units+' available':'Out of stock';
  if(!badge.isConnected)card.querySelector('.card-img')?.appendChild(badge);
  card.dataset.inStock=rank===0?'true':'false';
 }
 if(loaded)stableSort(cards,c=>Number(c.dataset.stockRank||1));
}
function mark(btn,sku){
 const n=available(sku);
 btn.dataset.available=String(n);
 btn.classList.toggle('gk-out-of-stock',loaded&&n===0);
 // The visible SKU, colour name and stock badge already give the complete
 // accessible name. Do not override them with a code-only aria-label.
 btn.removeAttribute('aria-label');
 let note=btn.querySelector('.gk-stock-amount');
 if(!note){note=document.createElement('span');note.className='gk-stock-amount';btn.append(note)}
 const availableText=!loaded?'Checking':n?n+' available':'Sold out';
 if(note.textContent!==availableText)note.textContent=availableText;
}
function activeShade(){return [...document.querySelectorAll('#shade-grid [data-shade]')].find(b=>b.getAttribute('aria-pressed')==='true')?.dataset.shade||''}
function updatePDP(){
 const grid=$('#shade-grid');
 if(grid){
  const buttons=[...grid.querySelectorAll(':scope > button[data-shade]')];
  for(const btn of buttons)mark(btn,btn.dataset.shade);
  if(loaded)stableSort(buttons,b=>available(b.dataset.shade)?0:1);
 }
 const add=$('#add-cart');if(!add||!grid?.querySelector('[data-shade]'))return;
 const sku=activeShade(),left=sku?Math.max(0,maxFor(sku)-inBag(sku)):0;
 const qty=Number($('#qty-value')?.textContent||1);
 const plus=$('#qty-plus');if(plus)plus.disabled=!loaded||!sku||qty>=left;
 add.disabled=!loaded||!sku||qty<1||qty>left;
 if(sku&&loaded){
  add.textContent=left<1?'Unavailable in requested quantity':'Add selected shade to bag ↗';
  const sel=$('#selected-shade');if(sel){const p=P.find(v=>v.name===$('#product-name')?.textContent),shade=p?.colors.find(v=>v[0]===sku)?.[1]||sku;sel.textContent='Selected: '+sku+' · '+shade+' · '+available(sku)+' available · '+left+' can be added';}
 }
}
function updateQV(){
 const select=$('#qv-shade-select'),add=$('#qv-add');if(!select||!add)return;
 const sku=select.value,n=Number($('#qv-qty')?.textContent||1),left=sku?Math.max(0,maxFor(sku)-inBag(sku)):0;
 const plus=$('#qv-plus');if(plus)plus.disabled=!loaded||!sku||n>=left;
 add.disabled=!loaded||!sku||n<1||n>left;
 if(sku&&loaded)add.textContent=left<1?'Unavailable in requested quantity':'Add selected shade to bag';
 let note=$('#gk-qv-stock');
 if(!note){note=document.createElement('p');note.id='gk-qv-stock';note.className='gk-stock-note';select.insertAdjacentElement('afterend',note)}
 const statusText=!loaded?'Checking live stock…':!sku?'Choose a shade':available(sku)+' available · '+left+' more can be added (max 5)';
 // #qv-shades is observed for child changes; writing identical text would
 // schedule an endless observer -> render -> observer microtask loop.
 if(note.textContent!==statusText)note.textContent=statusText;
 const gallery=[...document.querySelectorAll('#qv-shade-gallery [data-photo-code]')];
 for(const b of gallery)mark(b,b.dataset.photoCode);
 if(loaded)stableSort(gallery,b=>available(b.dataset.photoCode)?0:1);
 const opts=[...select.options].filter(o=>o.value),selectedValue=select.value;
 if(loaded){stableSort(opts,o=>available(o.value)?0:1);if(select.value!==selectedValue)select.value=selectedValue;}
}
function updateCartControls(){
 const current=bag();
 for(const selector of ['#cart-items','#cart-lines']){
  const host=$(selector);if(!host)continue;
  for(const btn of host.querySelectorAll('[data-inc],[data-qty="plus"]')){
   const i=Number(btn.dataset.inc??btn.dataset.index),line=current[i];
   btn.disabled=!loaded||!line||inBag(line.shade)>=maxFor(line.shade);
   btn.title=btn.disabled?'Maximum available quantity reached':'Add one ball';
  }
 }
 setLink();
}
function refreshUI(){updateCards();updatePDP();updateQV();updateCartControls()}
async function sync(){
 if(syncPromise)return syncPromise;
 syncPromise=(async()=>{
  try{
   if(!I?.configured)throw Error('Inventory database unavailable');
   const next=await I.available();if(!(next instanceof Map))throw Error('Invalid stock data');
   stock=next;loaded=true;
  }catch(err){stock=new Map();loaded=false;console.warn('GoKnottiness live stock unavailable; ordering disabled',err)}
  refreshUI();window.dispatchEvent(new CustomEvent('gk:stock-updated',{detail:{ready:loaded}}));return loaded;
 })().finally(()=>syncPromise=null);
 return syncPromise;
}
window.GKCustomerStock=Object.freeze({get ready(){return loaded},available,maxFor,inBag,validateCart,refresh:sync});
function guardedAdd(e){
 const id=e.currentTarget.id,sku=id==='qv-add'?$('#qv-shade-select')?.value:activeShade();
 if(!sku)return; // enquiry-only products are not stock reservations
 const qty=Number((id==='qv-add'?$('#qv-qty'):$('#qty-value'))?.textContent||1);
 const left=maxFor(sku)-inBag(sku);
 if(!loaded||qty<1||qty>left){
  e.preventDefault();e.stopImmediatePropagation();
  showError(!loaded?'Stock is being checked. Please retry.':'Only '+Math.max(0,left)+' more available for '+sku+'.');
 }
}
for(const id of ['#add-cart','#qv-add'])$(id)?.addEventListener('click',guardedAdd,true);
for(const id of ['#qty-plus','#qv-plus'])$(id)?.addEventListener('click',e=>{
 const qv=e.currentTarget.id==='qv-plus',sku=qv?$('#qv-shade-select')?.value:activeShade();
 if(!sku)return;
 const qty=Number((qv?$('#qv-qty'):$('#qty-value'))?.textContent||1);
 if(!loaded||qty>=maxFor(sku)-inBag(sku)){
  e.preventDefault();e.stopImmediatePropagation();showError('No more available for '+sku+'.');
 }
},true);
for(const id of ['#shade-grid','#qv-shades','#qv-plus','#qv-minus','#qty-plus','#qty-minus','#photo-thumbs']){
 const node=$(id);
 if(node){node.addEventListener('click',()=>queueMicrotask(refreshUI));node.addEventListener('change',()=>queueMicrotask(refreshUI))}
}
for(const id of ['#grid','#shade-grid','#qv-shades','#cart-items','#cart-lines']){
 const el=$(id);if(!el)continue;
 let pending=false;
 new MutationObserver(()=>{
  if(pending)return;
  pending=true;queueMicrotask(()=>{
   pending=false;
   if(id==='#grid')updateCards();else if(id==='#shade-grid')updatePDP();else if(id==='#qv-shades')updateQV();else updateCartControls();
  });
 }).observe(el,{childList:true,subtree:id==='#qv-shades'});
}
for(const id of ['#cart-items','#cart-lines']){
 $(id)?.addEventListener('click',e=>{
  const b=e.target.closest('[data-inc],[data-qty="plus"]');if(!b)return;
  const l=bag()[Number(b.dataset.inc??b.dataset.index)];
  if(!loaded||!l||inBag(l.shade)>=maxFor(l.shade)){
   e.preventDefault();e.stopImmediatePropagation();showError('Maximum available stock reached for this shade.');
  }
 },true);
 $(id)?.addEventListener('click',()=>queueMicrotask(refreshUI));
}
$('#checkout')?.addEventListener('click',async e=>{
 e.preventDefault();e.stopImmediatePropagation();
 const online=await sync(),result=online?validateCart():{ok:false,message:'Could not check live stock.'};
 if(result.ok)location.assign(new URL('checkout.html',location.href).href);
 else showError(result.message);
},true);
const css='.gk-stock-badge{position:absolute;top:12px;left:12px;z-index:1;background:#f3e6d8;color:#713f31;padding:5px 8px;border-radius:5px;font:750 11px/1.3 system-ui}.gk-stock-badge.in-stock{background:#0b3747;color:#f1b83a}.gk-stock-amount{display:block;margin-top:5px;padding:3px 4px;border-radius:4px;text-align:center;background:#e4eddf;color:#245749;font:750 10px/1.2 system-ui}.gk-out-of-stock .gk-stock-amount{background:#f5e5db;color:#a44d34}.gk-out-of-stock{opacity:.77}.gk-out-of-stock img{filter:grayscale(.65)}.gk-stock-note{font:650 12px/1.5 system-ui;color:#0b3747;margin:5px 0 10px}.qty button:disabled,.cart-actions button:disabled{opacity:.42;cursor:not-allowed}';
const style=document.createElement('style');style.textContent=css;document.head.appendChild(style);
sync();
addEventListener('focus',()=>{if(!document.hidden)sync()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});
setInterval(()=>{if(!document.hidden)sync()},60000);
})();