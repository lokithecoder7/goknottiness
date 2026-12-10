/* Optional live stock UI for the GoKnottiness website. Works only once Supabase is connected.
   The database RPC enforces stock even when a browser modifies the UI. */
(()=>{'use strict';
const I=window.GKInventory; if(!I?.configured)return;
const P=window.GKCatalogue?.P||[];
const $=s=>document.querySelector(s);
let stock=new Map(),loaded=false,fetchFailed=false;
const avail=sku=>stock.get(sku)||0;
const inBag=()=>{try{return JSON.parse(localStorage.getItem('gk-cart-v3')||'[]')}catch(_){return []}};
function setLink(){
 const checkout=$('#checkout');if(!checkout)return;
 const bag=inBag(),incomplete=bag.some(l=>!l.shade||!P[l.id]?.colors.some(s=>s[0]===l.shade));
 const canProceed=loaded&&!fetchFailed&&bag.length&&!incomplete&&bag.every(l=>avail(l.shade)>=l.n);
 if(checkout.getAttribute('aria-disabled')!==String(!canProceed))checkout.setAttribute('aria-disabled',String(!canProceed));
 if(checkout.href!==new URL('checkout.html',location.href).href)checkout.href=new URL('checkout.html',location.href).href;
 checkout.removeAttribute('target');if(checkout.textContent!=='Reserve yarns online ↗')checkout.textContent='Reserve yarns online ↗';
}
function updatePDP(){
 const mainName=$('#product-name')?.textContent,product=P.find(x=>x.name===mainName);
 if(!product||!$('#shade-grid'))return;
 for(const b of document.querySelectorAll('#shade-grid [data-shade]')){
  const n=avail(b.dataset.shade);b.dataset.available=String(n);
  b.classList.toggle('gk-out-of-stock',loaded&&n<1);
  b.setAttribute('aria-label',b.getAttribute('aria-label')?.replace(/ · (In stock|Out of stock).*$/,'')+' · '+(loaded?n?'In stock':'Out of stock':'Checking stock'));
 }
 const status=$('#selected-shade'),add=$('#add-cart');
 const chosen=[...document.querySelectorAll('#shade-grid [data-shade]')].find(b=>b.getAttribute('aria-pressed')==='true')?.dataset.shade;
 if(add&&product.colors.length){
  const n=chosen?avail(chosen):0;
  add.disabled=!loaded||n<1;
  if(loaded&&chosen){
   if(status){const shade=product.colors.find(s=>s[0]===chosen);const next='Selected: '+chosen+(shade?' · '+shade[1]:'')+' · '+(n>0?n+' available':'Out of stock');if(status.textContent!==next)status.textContent=next;}
   add.textContent=n>0?'Add selected shade to bag ↗':'Shade out of stock';
  }
 }
}
function updateQV(){
 const add=$('#qv-add');if(!add)return;
 const select=$('#qv-shade-select');if(!select)return;
 const sku=select.value,qty=Number($('#qv-qty')?.textContent||1);
 const n=avail(sku);
 add.disabled=!loaded||!sku||n<qty;
 const label=$('#gk-qv-stock')||document.createElement('p');
 label.id='gk-qv-stock';label.className='gk-stock-note';
 const nextLabel=!loaded?'Checking live stock…':n<1?'Out of stock':n<qty?`Only ${n} left`:`${n} ball${n===1?'':'s'} available`;if(label.textContent!==nextLabel)label.textContent=nextLabel;
 if(!label.isConnected)select.insertAdjacentElement('afterend',label);
 // Shade gallery remains browseable even if a shade is sold out.
 for(const b of document.querySelectorAll('#qv-shade-gallery [data-photo-code]'))b.classList.toggle('gk-out-of-stock',loaded&&avail(b.dataset.photoCode)<1);
}
function updateCardCounts(){
 const cards=document.querySelectorAll('#grid .yarn-card');
 for(const card of cards){const a=card.querySelector('a[href*="product.html?yarn="]');if(!a)continue;
  const u=new URL(a.href,location.href),slug=u.searchParams.get('yarn');
  const product=P.find(p=>p.name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'')===slug);
  if(!product)continue;const n=product.colors.reduce((sum,v)=>sum+avail(v[0]),0);
  card.dataset.inStock=String(n>0);const badge=card.querySelector('.gk-stock-badge')||document.createElement('span');badge.className='gk-stock-badge';badge.textContent=n?'In stock':'Out of stock';
  if(!badge.isConnected)card.querySelector('.card-img')?.appendChild(badge);
 }
}
function refreshUI(){updatePDP();updateQV();updateCardCounts();setLink()}
async function sync(){try{stock=await I.available();loaded=true;fetchFailed=false;refreshUI()}catch(e){fetchFailed=true;loaded=false;refreshUI();console.error('GoKnottiness inventory unavailable',e)}}
// Observe product/shade grids for new nodes when filtering or reopening Quick View.
for(const id of ['#grid','#shade-grid','#qv-shades']){const element=$(id);if(element)new MutationObserver(()=>{if(id==='#grid')updateCardCounts();else if(id==='#shade-grid')updatePDP();else updateQV()}).observe(element,{childList:true,subtree:id==='#qv-shades'});}
for(const id of ['#shade-grid','#qv-shades','#qv-plus','#qv-minus','#photo-thumbs']){
 const node=$(id);if(node)node.addEventListener('click',()=>queueMicrotask(refreshUI));
}
const select=$('#qv-shades');if(select)select.addEventListener('change',()=>queueMicrotask(updateQV));
for(const id of ['#add-cart','#qv-add']){
 const b=$(id);if(b)b.addEventListener('click',e=>{
  if(!loaded){e.preventDefault();e.stopImmediatePropagation();return}
  const selected=id==='#qv-add'?$('#qv-shade-select')?.value:[...document.querySelectorAll('#shade-grid [data-shade]')].find(x=>x.getAttribute('aria-pressed')==='true')?.dataset.shade;
  const quantity=id==='#qv-add'?Number($('#qv-qty')?.textContent||1):Number($('#qty-value')?.textContent||1);
  if(!selected||avail(selected)<quantity){e.preventDefault();e.stopImmediatePropagation();alert('This shade is out of stock or has insufficient quantity.');}
 },true);
}
const co=$('#checkout');if(co){
 co.addEventListener('click',e=>{
   e.preventDefault();e.stopImmediatePropagation();
   const bag=inBag(),ready=loaded&&bag.length&&bag.every(l=>l.shade&&avail(l.shade)>=l.n);
   if(ready)window.location.assign(new URL('checkout.html',location.href).href);
   else alert('Select available shades and check stock before ordering.');
 },true);
 new MutationObserver(()=>queueMicrotask(setLink)).observe(co,{attributes:true,attributeFilter:['href','aria-disabled']});
}
const style=document.createElement('style');style.textContent='.gk-stock-badge{position:absolute;top:12px;left:12px;padding:5px 8px;border-radius:4px;background:#eff7ee;color:#1f6752;font:700 10px/1.4 system-ui}.yarn-card[data-in-stock="false"] .gk-stock-badge{background:#f9ebe7;color:#9c443b}.gk-out-of-stock{position:relative;opacity:.53}.gk-out-of-stock:after{content:"OUT OF STOCK";position:absolute;bottom:3px;left:3px;right:3px;text-align:center;font:800 8px/1.3 system-ui;color:#9f3535;background:#fff9;padding:2px}.gk-stock-note{font:600 12px/1.4 system-ui;color:#526f69;margin:5px 0 10px}';document.head.appendChild(style);
sync();setInterval(()=>{if(!document.hidden)sync()},60000);
})();
