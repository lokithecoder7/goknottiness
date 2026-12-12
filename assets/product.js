(()=>{
"use strict";
const catalogue=window.GKCatalogue;
if(!catalogue){document.getElementById("product-name").textContent="Catalogue unavailable";return}
const {P,photoCandidates,slugFor,productUrl}=catalogue;
const $=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const inr=n=>"₹"+Number(n).toLocaleString("en-IN");
const safeRead=(key,fallback)=>{try{const value=JSON.parse(localStorage.getItem(key)||"null");return value??fallback}catch(_){return fallback}};
const save=(key,data)=>{try{localStorage.setItem(key,JSON.stringify(data))}catch(_){}};
const query=new URLSearchParams(location.search),requested=query.get("yarn")||window.__GKTestSlug||"";
const p=P.find(item=>slugFor(item)===requested)||(!requested?P[0]:null);
if(!p){$("#product-name").textContent="Yarn not found";$("#product-description").innerHTML='<a href="index.html#shop">Browse the yarn collection ↗</a>';$("#product-detail").classList.add("missing-product");return}
let selected=null,quantity=1,visible=p.id===0?p.colors.length:12,needle="",recent=safeRead("gk-recent-v1",[]),cart=safeRead("gk-cart-v3",[]);
cart=Array.isArray(cart)?cart.filter(line=>Number.isInteger(line.id)&&P[line.id]&&Number.isFinite(line.n)&&line.n>0):[];
const shadeLabel=(product,code)=>{const s=product.colors.find(v=>v[0]===code);return s?(s[0]===s[1]?s[0]:s[0]+" · "+s[1]):code||"Shade not selected"};
function art(product,shade,loading="lazy"){
 const code=shade||product.variants[0]?.[0]||product.colors[0]?.[0]||"";
 const urls=photoCandidates(product,code);
 if(!urls.length)return'<span class="gk-photo-missing"><strong>'+esc(code||product.name)+'</strong><span>Photo unavailable</span></span>';
 return '<img class="gk-product-photo" src="'+esc(urls[0])+'" data-photo-index="0" data-photo-options="'+esc(encodeURIComponent(JSON.stringify(urls)))+'" data-shade="'+esc(code)+'" alt="'+esc(product.name+' shade '+code)+'" loading="'+loading+'" decoding="async">';
}
function pictureUnavailable(img){const span=document.createElement("span");span.className="gk-photo-missing";const s=document.createElement("strong");s.textContent=img.dataset.shade||"Yarn";const t=document.createElement("span");t.textContent="Shade photograph unavailable";span.append(s,t);img.replaceWith(span)}
document.addEventListener("error",e=>{const img=e.target;if(!(img instanceof HTMLImageElement)||!img.classList.contains("gk-product-photo"))return;let options=[];try{options=JSON.parse(decodeURIComponent(img.dataset.photoOptions||"[]"))}catch(_){}const next=Number(img.dataset.photoIndex||0)+1;if(next<options.length){img.dataset.photoIndex=String(next);img.src=options[next];return}pictureUnavailable(img)},true);
function specs(){const entries=[["Material",p.blend],["Yarn weight",p.weight],["Ball weight",p.grams?p.grams+" g":""],["Length",p.metres?p.metres+" m":""],["Crochet hook",p.hook?p.hook+" mm":""],["Knitting needles",p.knit?p.knit+" mm":""],["MRP",inr(p.price)]];$("#specs-list").innerHTML=entries.filter(x=>x[1]).map(([label,value])=>'<div><dt>'+esc(label)+'</dt><dd>'+esc(value)+'</dd></div>').join("")}
function previewPhoto(){const code=selected||(p.id===0?"DSR012":null)||p.variants[0]?.[0]||p.colors[0]?.[0]||null;$("#main-photo").innerHTML='<span class="image-badge">GANGA ACROWOOLS</span>'+art(p,code,"eager");$("#photo-note").textContent=selected?shadeLabel(p,selected)+" · Manufacturer photograph where available":"Example product photograph · Select a shade to see the matching colour"}
function renderThumbs(){
 const entries=p.id===0?["DSR007","DSR012","DSR006","DSR001","DSR041","DSR054"].map(code=>[code,p.colors.find(v=>v[0]===code)?.[1]||code]):p.variants.slice(0,6);
 $("#photo-thumbs").innerHTML=entries.map(v=>'<button type="button" data-thumb="'+esc(v[0])+'" aria-pressed="'+(selected===v[0])+'"><span class="sr-only">Preview shade </span>'+art(p,v[0])+'</button>').join("");
 $("#photo-thumbs").hidden=entries.length<2;
}
function renderShades(){
 const live=window.GKCustomerStock;
 const results=p.colors.filter(s=>(s[0]+" "+s[1]).toLowerCase().includes(needle));
 if(live?.ready)results.sort((a,b)=>Number(live.available(b[0])>0)-Number(live.available(a[0])>0));$("#shade-grid").innerHTML=results.slice(0,visible).map(s=>'<button class="shade" type="button" data-shade="'+esc(s[0])+'" aria-pressed="'+(selected===s[0])+'"><span class="sr-only">Select shade </span><span class="shade-art" aria-hidden="true">'+art(p,s[0])+'</span><span class="code">'+esc(s[0])+'</span><span class="name">'+esc(s[1])+'</span></button>').join("")||'<p class="rec-empty">No colours match your search.</p>';
 const more=$("#more-shades");more.hidden=results.length<=visible;more.textContent="View more shades ("+Math.min(12,results.length-visible)+" of "+(results.length-visible)+" remaining) ↓";
}
function selectShade(code){
 if(!p.colors.some(s=>s[0]===code))return;
 selected=code;
 $("#selected-shade").textContent="Selected: "+shadeLabel(p,code);
 $("#add-cart").disabled=false;
 $("#add-cart").textContent="Add selected shade to bag ↗";
 previewPhoto();
 /* Do not rebuild 60 images on selection: update only the active state. */
 $("#shade-grid").querySelectorAll("[data-shade]").forEach(btn=>btn.setAttribute("aria-pressed",String(btn.dataset.shade===code)));
 $("#photo-thumbs").querySelectorAll("[data-thumb]").forEach(btn=>btn.setAttribute("aria-pressed",String(btn.dataset.thumb===code)));
}
function toast(message){const el=$("#toast");el.textContent=message;el.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove("show"),1900)}
function renderCart(){cart=cart.filter(l=>P[l.id]&&l.n>0);const total=cart.reduce((sum,line)=>sum+P[line.id].price*line.n,0);const headerCount=$("#cart-count");const count=cart.reduce((sum,line)=>sum+line.n,0);headerCount.textContent=count;headerCount.hidden=!count;$("#cart-total").textContent=inr(total);$("#cart-lines").innerHTML=cart.length?cart.map((l,i)=>{const product=P[l.id],missing=product.colors.length&&!l.shade;return '<div class="cart-line"><div class="cart-mini">'+art(product,l.shade)+'</div><div><strong>'+esc(product.name)+'</strong><small>'+(l.shade?esc(shadeLabel(product,l.shade)):'Shade not yet selected')+'</small><div class="cart-sub">'+inr(product.price)+' × '+l.n+'</div><div class="cart-actions"><button type="button" data-qty="minus" data-index="'+i+'" aria-label="Reduce '+esc(product.name)+' quantity">−</button><button type="button" data-qty="plus" data-index="'+i+'" aria-label="Increase '+esc(product.name)+' quantity">+</button><a href="'+productUrl(product)+'#colours">'+(missing?'Choose colour':'Edit colour')+'</a><button type="button" data-qty="remove" data-index="'+i+'">Remove</button></div></div><strong>'+inr(product.price*l.n)+'</strong></div>'}).join(""):'<p class="rec-empty">Your bag is waiting for its first yarn.</p>';
 const invalid=cart.some(l=>P[l.id].colors.length&&!l.shade),checkout=$("#checkout");checkout.setAttribute("aria-disabled",String(!cart.length||invalid));const lines=cart.map(l=>{const product=P[l.id];return '• '+product.name+(l.shade?' — '+shadeLabel(product,l.shade):' — shade to confirm')+' × '+l.n+' = '+inr(product.price*l.n)});checkout.href=cart.length&&!invalid?'checkout.html':'#';checkout.target='_self';checkout.removeAttribute('rel');save("gk-cart-v3",cart)}
function openCart(){renderCart();$("#cart-scrim").hidden=false;$("#cart-drawer").hidden=false;$("#cart-drawer").classList.add("open");$("#cart-drawer").setAttribute("aria-hidden","false");$("#cart-close").focus()}
function closeCart(){$("#cart-scrim").hidden=true;$("#cart-drawer").classList.remove("open");$("#cart-drawer").setAttribute("aria-hidden","true");$("#cart-drawer").hidden=true;$("#cart-open").focus()}
function addToCart(){
 if(p.colors.length&&!selected)return;
 if(!p.colors.length){if(window.GK_ENVIRONMENT==='development'){toast('DEV ONLY — WhatsApp messaging is disabled.');return;}window.open('https://wa.me/918548091019?text='+encodeURIComponent('Hi GoKnottiness! Please confirm available colours for '+p.name+'.'),'_blank','noopener');return}
 const live=window.GKCustomerStock;
 if(!live?.ready){toast('Checking live inventory. Please retry.');return}
 const remaining=Math.max(0,live.maxFor(selected)-live.inBag(selected));
 if(quantity>remaining||quantity<1){toast('Only '+remaining+' more available for '+selected+'.');return}
 const existing=cart.find(l=>l.id===p.id&&l.shade===selected);
 if(existing)existing.n+=quantity;else cart.push({id:p.id,shade:selected,n:quantity});
 renderCart();toast(p.name+' · '+selected+' added to bag');openCart();
}
function recCard(product){const code=product.variants[0]?.[0]||product.colors[0]?.[0]||null;return '<article class="rec"><a href="'+productUrl(product)+'"><div class="rec-art">'+art(product,code)+'</div><div class="rec-info"><h3>'+esc(product.name)+'</h3><p>'+esc([product.fibre,product.weight].filter(Boolean).join(' · '))+'</p><span class="rec-price">'+inr(product.price)+'</span><span class="rec-view">Full view ↗</span></div></a></article>'}
function renderRecommendations(){const previous=recent.filter(id=>id!==p.id&&P[id]).slice(0,4);$("#recent-products").innerHTML=previous.length?previous.map(id=>recCard(P[id])).join(''):'<div class="rec-empty">Your recently viewed yarns will appear here as you explore.</div>';
 const scored=P.filter(item=>item.id!==p.id).map(item=>({item,score:(item.fibre&&item.fibre===p.fibre?4:0)+(item.weight&&item.weight===p.weight?3:0)+(Math.abs(item.price-p.price)<35?1:0)})).sort((a,b)=>b.score-a.score||a.item.id-b.item.id).map(x=>x.item);
 const recommended=scored.slice(0,4);$("#recommended-products").innerHTML=recommended.map(recCard).join("");const paired=P.filter(item=>item.id!==p.id&&!recommended.includes(item)).sort((a,b)=>Math.abs(a.price-p.price)-Math.abs(b.price-p.price)).slice(0,4);$("#paired-products").innerHTML=paired.map(recCard).join("");
 recent=[p.id,...recent.filter(id=>id!==p.id&&P[id])].slice(0,8);save("gk-recent-v1",recent)}
function init(){if(p.id===0)document.body.classList.add('product-desire');document.title=p.name+' | GoKnottiness';$("#crumb-product").textContent=p.name;$("#product-name").textContent=p.name;$("#product-kicker").textContent=[p.fibre,p.weight,p.colors.length?p.colors.length+" manufacturer shades":""].filter(Boolean).join(" · ").toUpperCase();$("#product-description").textContent="Explore genuine Ganga yarn photographs, check the technical details and choose the right shade for your project.";$("#product-price").textContent=inr(p.price);$("#product-pills").innerHTML=[p.blend,p.grams?p.grams+" g":"",p.metres?p.metres+" m":"",p.hook?p.hook+" mm crochet hook":""].filter(Boolean).map(s=>'<span>'+esc(s)+'</span>').join('');$("#shade-count").textContent=p.colors.length?p.colors.length+' listed shades':p.manufacturerShadeCount?p.manufacturerShadeCount+' manufacturer-listed shades · confirm colour codes':'Ask about shades';specs();previewPhoto();renderThumbs();renderShades();renderCart();renderRecommendations();$("#footer-year").textContent=new Date().getFullYear();if(!p.colors.length){$("#shade-search-wrap").hidden=true;$("#selected-shade").textContent="Shade availability confirmed on WhatsApp";$("#add-cart").disabled=false;$("#add-cart").textContent="Enquire about colours ↗"}}
$("#shade-grid").addEventListener('click',e=>{const button=e.target.closest('[data-shade]');if(button)selectShade(button.dataset.shade)});
$("#photo-thumbs").addEventListener('click',e=>{const b=e.target.closest('[data-thumb]');if(b)selectShade(b.dataset.thumb)});
$("#shade-search").addEventListener('input',e=>{needle=e.target.value.trim().toLowerCase();visible=p.id===0?p.colors.length:12;renderShades()});
$("#more-shades").addEventListener('click',()=>{visible+=12;renderShades()});
$("#qty-minus").addEventListener('click',()=>{$("#qty-value").textContent=quantity=Math.max(1,quantity-1)});
$("#qty-plus").addEventListener('click',()=>{
 const live=window.GKCustomerStock,max=selected&&live?.ready?Math.max(0,live.maxFor(selected)-live.inBag(selected)):0;
 if(quantity>=max)return;
 $("#qty-value").textContent=quantity=Math.min(max,quantity+1);
});
$("#add-cart").addEventListener('click',addToCart);
$("#cart-open").addEventListener('click',openCart);$("#cart-close").addEventListener('click',closeCart);$("#cart-scrim").addEventListener('click',closeCart);
$("#cart-lines").addEventListener('click',e=>{
 const b=e.target.closest('[data-qty]');if(!b)return;
 const i=Number(b.dataset.index),line=cart[i],live=window.GKCustomerStock;if(!line)return;
 if(b.dataset.qty==='remove')cart.splice(i,1);
 else if(b.dataset.qty==='plus'){
  if(!live?.ready||live.inBag(line.shade)>=live.maxFor(line.shade)){toast('No more available for this shade.');return}
  line.n++;
 }else if(--line.n<=0)cart.splice(i,1);
 renderCart();
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$("#cart-drawer").classList.contains("open"))closeCart()});
/* Shared homepage-style header interactions on product pages. */
const headerMenu=$("#menu-btn"),headerNav=$("#nav"),header=$("#header");
function closeHeaderMenu(){
 headerNav.classList.remove("open");
 headerMenu.setAttribute("aria-expanded","false");
 headerMenu.setAttribute("aria-label","Open menu");
}
headerMenu.addEventListener("click",()=>{
 const open=headerNav.classList.toggle("open");
 headerMenu.setAttribute("aria-expanded",String(open));
 headerMenu.setAttribute("aria-label",open?"Close menu":"Open menu");
});
headerNav.addEventListener("click",e=>{if(e.target.closest("a"))closeHeaderMenu()});
const searchLayer=$("#pdp-search-overlay"),searchField=$("#pdp-search-input"),searchResults=$("#pdp-search-results");
let searchFocus=null;
function renderProductSearch(){
 const term=searchField.value.trim().toLowerCase();
 const list=(term?P.filter(x=>(x.name+" "+x.fibre+" "+x.blend+" "+x.weight).toLowerCase().includes(term)):P).slice(0,12);
 searchResults.innerHTML=list.length?list.map(x=>
  '<a href="'+productUrl(x)+'"><span>'+esc(x.name)+'</span><small>MRP '+inr(x.price)+'</small></a>'
 ).join(""):'<p>No matching yarns. Try another name or fibre.</p>';
}
function openProductSearch(){
 searchFocus=document.activeElement;
 searchLayer.hidden=false;searchField.value="";renderProductSearch();searchField.focus();
}
function closeProductSearch(){
 searchLayer.hidden=true;
 if(searchFocus&&searchFocus.isConnected)searchFocus.focus();
}
$("#search-open").addEventListener("click",openProductSearch);
$("#pdp-search-close").addEventListener("click",closeProductSearch);
searchLayer.addEventListener("click",e=>{if(e.target===searchLayer)closeProductSearch()});
searchField.addEventListener("input",renderProductSearch);
function trapModalTab(e,root){
 if(e.key!=='Tab'||!root)return;
 const selectable='a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
 const items=[...root.querySelectorAll(selectable)].filter(el=>el.getClientRects().length&&el.tabIndex>=0);
 if(!items.length){e.preventDefault();root.focus();return}
 const first=items[0],last=items[items.length-1];
 if(e.shiftKey&&(document.activeElement===first||!root.contains(document.activeElement))){e.preventDefault();last.focus()}
 else if(!e.shiftKey&&(document.activeElement===last||!root.contains(document.activeElement))){e.preventDefault();first.focus()}
}
document.addEventListener("keydown",e=>{
 const active=!$("#pdp-search-overlay").hidden?$("#pdp-search-overlay"):$("#cart-drawer").classList.contains("open")?$("#cart-drawer"):null;
 if(e.key==='Tab'){trapModalTab(e,active);return}

 if(e.key!=="Escape")return;
 if(!searchLayer.hidden)closeProductSearch();
 else if(headerNav.classList.contains("open"))closeHeaderMenu();
});
const updateProductHeader=()=>header.classList.toggle("stuck",window.scrollY>10);
window.addEventListener("scroll",updateProductHeader,{passive:true});updateProductHeader();

init();
window.addEventListener('gk:stock-updated',()=>renderShades());
})();