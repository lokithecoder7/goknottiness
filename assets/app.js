(()=>{
"use strict";
const WA="918548091019";
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const inr=n=>"₹"+n.toLocaleString("en-IN");
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

/* ---------- catalogue ---------- */
const {P,WEIGHTS,FIBRES,photoCandidates,productUrl}=window.GKCatalogue;
// Only products with a configured shade catalogue are shown in customer
// listings. Staff and inventory records remain unchanged.
const storefrontProducts=P.filter(p=>Array.isArray(p.colors)&&p.colors.length>0);
const shadeName=(p,code)=>{const v=p.colors.find(v=>v[0]===code);return v?v[0]+" · "+v[1]:code||"Shade to confirm"};
const specs=p=>[p.blend,p.weight,p.grams?p.grams+" g":null,p.metres?p.metres+" m":null,p.hook?p.hook+" mm crochet hook":null].filter(Boolean).join(" · ");
function art(p,shade){
 const code=shade||p.variants[0]?.[0]||p.colors[0]?.[0]||"";
 const images=photoCandidates(p,code);
 const title=p.colors.find(v=>v[0]===code)?.[1]||p.variants.find(v=>v[0]===code)?.[1]||"";
 if(!images.length)return'<span class="photo-unavailable"><strong>'+esc(p.name)+'</strong><small>Product photograph unavailable</small></span>';
 return '<img class="yarn-photo" src="'+esc(images[0])+'" data-photo-options="'+esc(encodeURIComponent(JSON.stringify(images)))+'" data-photo-index="0" data-photo-code="'+esc(code)+'" alt="'+esc(p.name+" — "+code+" "+title)+'" loading="lazy" decoding="async">';
}
function setPhotoNote(message){
 const note=$("#qv-photo-note");if(note)note.textContent=message;
}
function unavailablePhoto(img){
 const span=document.createElement("span");span.className="photo-unavailable";
 const label=document.createElement("strong");label.textContent=img.dataset.photoCode||img.alt.split(" — ")[0];
 const note=document.createElement("small");note.textContent="Shade photograph unavailable";
 span.append(label,note);img.replaceWith(span);
}
/* Retry only alternative files with the SAME shade code; never substitute another colour. */
document.addEventListener("error",e=>{
 const img=e.target;
 if(!(img instanceof HTMLImageElement)||!img.matches(".yarn-photo"))return;
 let urls=[];try{urls=JSON.parse(decodeURIComponent(img.dataset.photoOptions||"[]"))}catch(_){}
 const next=Number(img.dataset.photoIndex||0)+1;
 if(next<urls.length){img.dataset.photoIndex=String(next);img.src=urls[next];return}
 if(img.closest("#qv-art"))setPhotoNote(shadeName(P[qv.id],img.dataset.photoCode)+" — photograph unavailable for this shade");
 unavailablePhoto(img);
},true);
document.addEventListener("load",e=>{
 const img=e.target;
 if(img instanceof HTMLImageElement&&img.matches(".yarn-photo")&&img.closest("#qv-art")){
  setPhotoNote(shadeName(P[qv.id],img.dataset.photoCode)+" — manufacturer photograph");
 }
},true);

/* ---------- state ---------- */
let state={fibre:"All",weight:"All",q:"",sort:"featured"};
let cart=[];try{cart=JSON.parse(localStorage.getItem("gk-cart-v3")||"[]").filter(l=>P[l.id]&&Number.isInteger(l.n)&&l.n>0)}catch(e){}
const save=()=>{try{localStorage.setItem("gk-cart-v3",JSON.stringify(cart))}catch(e){}};

/* ---------- cards ---------- */
function card(p){
 const type=[p.fibre,p.weight,p.colors.length?`${p.colors.length} shades`:""].filter(Boolean).join(" · ")||"Yarn";
 const href=productUrl(p);
 return '<article class="card yarn-card">'
  +'<div class="card-picture"><a class="card-img" href="'+href+'">'+art(p)+'</a>'
  +'<button type="button" class="photo-quick" data-qv="'+p.id+'" aria-label="Quick view '+esc(p.name)+'">Quick view <span aria-hidden="true">↗</span></button></div>'
  +'<div class="card-body"><div class="card-meta">'+esc(type)+'</div><h3><a href="'+href+'">'+esc(p.name)+'</a></h3>'
  +'<div class="card-blend">'+esc(specs(p)||"Details available on request")+'</div>'
  +'<div class="card-foot"><span class="price"><small>MRP</small> '+inr(p.price)+'</span>'
  +'<a class="add" href="'+href+'#colours" aria-label="Choose colour for '+esc(p.name)+'">Choose colour</a></div></div></article>';
}
function renderShop(){
 const q=state.q.trim().toLowerCase();
 let l=storefrontProducts.filter(p=>(state.fibre==="All"||p.fibre===state.fibre)&&(state.weight==="All"||p.weight===state.weight)&&(!q||(p.name+" "+p.fibre+" "+p.blend+" "+p.weight).toLowerCase().includes(q)));
 if(state.sort==="low")l.sort((a,b)=>a.price-b.price);
 if(state.sort==="high")l.sort((a,b)=>b.price-a.price);
 if(state.sort==="az")l.sort((a,b)=>a.name.localeCompare(b.name));
 $("#grid").innerHTML=l.length?l.map(card).join(""):`<div class="empty">No yarns match that. <br><button data-reset>Clear filters</button></div>`;
 $("#result").textContent=`${l.length} yarn${l.length===1?"":"s"}`+(state.fibre!=="All"?` · ${state.fibre}`:"")+(state.weight!=="All"?` · ${state.weight}`:"");
 $$("#chips .chip").forEach(c=>c.setAttribute("aria-pressed",c.dataset.f===state.fibre));
 $("#weight").value=state.weight;$("#search").value=state.q;$("#sort").value=state.sort;
}
$("#chips").innerHTML=FIBRES.map(f=>`<button class="chip" data-f="${f}" aria-pressed="false">${f}</button>`).join("");
if($("#weights"))$("#weights").innerHTML=WEIGHTS.map(w=>`<button data-w="${w[0]}"><b>0${w[2]}</b><span><strong>${w[0]}</strong><small>${w[1]}</small><span class="bar" style="width:${w[2]*13+8}%"></span></span><i>↗</i></button>`).join("");
function goShop(){document.getElementById("shop").scrollIntoView({behavior:"smooth"})}
$("#chips").addEventListener("click",e=>{const c=e.target.closest("[data-f]");if(c){state.fibre=c.dataset.f;renderShop()}});
$("#weight").addEventListener("change",e=>{state.weight=e.target.value;renderShop()});
$("#sort").addEventListener("change",e=>{state.sort=e.target.value;renderShop()});
$("#search").addEventListener("input",e=>{state.q=e.target.value;renderShop()});
$("#weights")?.addEventListener("click",e=>{const b=e.target.closest("[data-w]");if(b){state={...state,weight:b.dataset.w,fibre:"All",q:""};renderShop();goShop()}});
$("#grid").addEventListener("click",e=>{if(e.target.closest("[data-reset]")){state={fibre:"All",weight:"All",q:"",sort:"featured"};renderShop()}});
document.addEventListener("click",e=>{
 const a=e.target.closest("[data-add]");if(a){openQV(+a.dataset.add);return}
 const q=e.target.closest("[data-qv]");if(q)openQV(+q.dataset.qv);
});
renderShop();
window.addEventListener('gk:stock-updated',()=>{
 if(!$("#qv").hidden)renderShadeGallery(P[qv.id]);
});

/* ---------- cart ---------- */
function add(id,n,shade){
 const live=window.GKCustomerStock;
 if(!shade||!live?.ready){toast("Live stock is being checked. Please retry.");return false;}
 const remaining=Math.max(0,live.maxFor(shade)-live.inBag(shade));
 if(!Number.isInteger(n)||n<1||n>remaining){toast("Only "+remaining+" more available for this shade (maximum 5 per shade).");return false;}
 const k=cart.find(l=>l.id===id&&l.shade===shade);
 if(k)k.n+=n;else cart.push({id,n,shade});
 save();renderCart();bump();toast(P[id].name+" added");return true;
}
function bump(){const c=$("#cart-count");c.classList.remove("bump");void c.offsetWidth;c.classList.add("bump")}
function renderCart(){
 const cnt=cart.reduce((s,l)=>s+l.n,0),tot=cart.reduce((s,l)=>s+l.n*P[l.id].price,0);
 const c=$("#cart-count");c.textContent=cnt;c.hidden=!cnt;
 $("#cart-total").textContent=inr(tot);
 $("#cart-items").innerHTML=cart.length?cart.map((l,i)=>{const p=P[l.id];return `<div class="line">${art(p,l.shade)}<div><b>${esc(p.name)}</b><small>MRP ${inr(p.price)}${l.shade?` · ${esc(shadeName(p,l.shade))}`:""}</small><div class="qty"><button data-dec="${i}" aria-label="Decrease">−</button><span>${l.n}</span><button data-inc="${i}" aria-label="Increase">+</button></div></div><div><b>${inr(p.price*l.n)}</b><br><button class="rm" data-rm="${i}">Remove</button></div></div>`}).join(""):`<div class="empty-bag"><p>Your bag is waiting for its first ball of yarn.</p></div>`;
 const lines=cart.map(l=>`• ${P[l.id].name}${l.shade?` (shade ${shadeName(P[l.id],l.shade)})`:""} × ${l.n} = ${inr(P[l.id].price*l.n)}`);
 const msg=cart.length?`Hi Goknottiness! I'd like to order:\n${lines.join("\n")}\nEstimated total: ${inr(tot)}\nPlease confirm shades, stock and final price.`:"Hi Goknottiness!";
 const co=$("#checkout");co.href="checkout.html";co.target="_self";co.textContent="Review bag & reserve";const incomplete=cart.some(l=>P[l.id].colors.length&&!l.shade);co.setAttribute("aria-disabled",String(!cart.length||incomplete));if(!cart.length||incomplete)co.href="#";
 $("#clear").hidden=!cart.length;
}
$("#cart-items").addEventListener("click",e=>{
 const t=e.target.closest("button");if(!t)return;
 const d=t.dataset,live=window.GKCustomerStock;
 if(d.inc!=null){
  const l=cart[Number(d.inc)];
  if(!l||!live?.ready||live.inBag(l.shade)>=live.maxFor(l.shade)){toast("Available stock limit reached.");return}
  l.n++;
 }else if(d.dec!=null){
  const i=Number(d.dec),l=cart[i];if(!l)return;
  if(--l.n<1)cart.splice(i,1);
 }else if(d.rm!=null){cart.splice(Number(d.rm),1)}
 save();renderCart();
});
$("#clear").addEventListener("click",()=>{cart=[];save();renderCart()});
$("#checkout").addEventListener("click",e=>{if($("#checkout").getAttribute("aria-disabled")==="true"){e.preventDefault();toast("Choose a shade for every yarn before checkout")}});
renderCart();

/* ---------- drawer / overlays ---------- */
let lastFocus=null;
function lock(on){document.body.classList.toggle("lock",on)}
function openCart(){lastFocus=document.activeElement;$("#shade").hidden=false;const d=$("#drawer");d.classList.add("open");d.setAttribute("aria-hidden","false");lock(true);$("#cart-close").focus()}
function closeCart(){$("#shade").hidden=true;const d=$("#drawer");d.classList.remove("open");d.setAttribute("aria-hidden","true");lock(false);lastFocus&&lastFocus.focus&&lastFocus.focus()}
$("#cart-open").addEventListener("click",openCart);$("#cart-close").addEventListener("click",closeCart);$("#shade").addEventListener("click",closeCart);

function openOv(id,focus){lastFocus=document.activeElement;$(id).hidden=false;lock(true);focus&&$(focus).focus()}
function closeOv(id){$(id).hidden=true;lock(false);lastFocus&&lastFocus.focus&&lastFocus.focus()}
$("#search-open").addEventListener("click",()=>{openOv("#search-ov","#search2");renderSR("")});
$("#search-close").addEventListener("click",()=>closeOv("#search-ov"));
$("#search-ov").addEventListener("click",e=>{if(e.target.id==="search-ov")closeOv("#search-ov")});
function renderSR(q){
 q=q.trim().toLowerCase();const l=(q?storefrontProducts.filter(p=>(p.name+" "+p.fibre+" "+p.blend).toLowerCase().includes(q)):storefrontProducts.filter(p=>p.best)).slice(0,8);
 $("#search-res").innerHTML=(q?"":`<p class="note" style="margin:6px 8px">Explore yarns</p>`)+(l.length?l.map(p=>`<button class="sr-item" data-sr="${p.id}">${art(p)}<div><b>${esc(p.name)}</b><span>${p.fibre} · ${p.weight} · ${inr(p.price)}</span></div></button>`).join(""):`<p class="empty">Nothing found.</p>`);
}
$("#search2").addEventListener("input",e=>renderSR(e.target.value));
$("#search-res").addEventListener("click",e=>{const b=e.target.closest("[data-sr]");if(b){closeOv("#search-ov");openQV(+b.dataset.sr)}});

/* quick view: manufacturer photos, documented shade codes, specs */
let qv={id:0,n:1,shade:null};
function showQVPhoto(p){
 const code=qv.shade;
 $("#qv-art").innerHTML=art(p,code);
 setPhotoNote(code?shadeName(p,code)+" — loading matching shade photograph":"Example photograph only · choose a shade to see the corresponding colour");
}
function renderShadeGallery(p){
 const gallery=$("#qv-shade-gallery");if(!gallery)return;
 const query=(qv.photoQuery||"").trim().toLowerCase();
 const live=window.GKCustomerStock;
 const matching=p.colors.filter(v=>(v[0]+" "+v[1]).toLowerCase().includes(query));
 if(live?.ready)matching.sort((a,b)=>Number(live.available(b[0])>0)-Number(live.available(a[0])>0));
 gallery.innerHTML=matching.slice(0,qv.photoLimit).map(v=>
  '<button type="button" class="qv-shade-item" data-photo-code="'+esc(v[0])+'" aria-label="Preview '+esc(v[1])+' ('+esc(v[0])+')" aria-pressed="'+(v[0]===qv.shade)+'">'
  +'<span class="qv-shade-art">'+art(p,v[0])+'</span>'
  +'<span class="qv-shade-code">'+esc(v[0])+'</span>'
  +'<span class="qv-shade-name">'+esc(v[1])+'</span></button>'
 ).join("")||'<p class="shade-help">No matching shades.</p>';
 const more=$("#qv-shade-more");
 if(more){more.hidden=matching.length<=qv.photoLimit;more.textContent="Show more colours ("+Math.min(18,matching.length-qv.photoLimit)+" of "+(matching.length-qv.photoLimit)+" remaining)";}
}
function openQV(id){
 const p=P[id];if(!p)return;
 qv={id,n:1,shade:null,photoQuery:"",photoLimit:18};
 $("#qv-meta").textContent=[p.fibre,p.weight].filter(Boolean).join(" · ")||"Yarn";
 $("#qv-title").textContent=p.name;
 $("#qv-price").innerHTML='<small>MRP</small> '+inr(p.price);
 const detail=[p.blend,p.grams?p.grams+" g":null,p.metres?p.metres+" m":null,p.hook?"Crochet hook "+p.hook+" mm":null,p.knit?"Knitting needle "+p.knit+" mm":null].filter(Boolean);
 $("#qv-blend").innerHTML=detail.map(v=>'<span class="qv-spec">'+esc(v)+'</span>').join("")||"Product details confirmed on request";
 const shadeBox=$("#qv-shades");
 shadeBox.innerHTML=p.colors.length?'<label for="qv-shade-select">Manufacturer shades ('+p.colors.length+')</label>'+(p.colors.length>15?'<input id="qv-shade-search" type="search" placeholder="Search shade code or name" autocomplete="off" aria-label="Search manufacturer shades">':'')+'<select id="qv-shade-select"><option value="">Select a shade</option>'+p.colors.map(v=>'<option value="'+esc(v[0])+'">'+esc(v[0]+" · "+v[1])+'</option>').join("")+'</select>':
 '<p class="shade-help">Shade and colour options confirmed on WhatsApp.</p>';
 shadeBox.insertAdjacentHTML("beforeend",'<p id="qv-photo-note" class="qv-photo-note" aria-live="polite"></p>');
 if(p.colors.length){
 shadeBox.insertAdjacentHTML("beforeend",'<p class="qv-gallery-heading">Browse colour photographs</p><div class="qv-shade-gallery" id="qv-shade-gallery" role="group" aria-label="Shade photos"></div><button id="qv-shade-more" class="qv-shade-more" type="button">Show more colours</button>');
 const select=$("#qv-shade-select");if(select)select.value=qv.shade||"";
 renderShadeGallery(p);
}
 showQVPhoto(p);
 $("#qv-qty").textContent=1;$("#qv-add").disabled=!!p.colors.length;$("#qv-add").textContent=p.colors.length?"Choose a shade first":"Ask about colours";openOv("#qv","#qv-close");
}
$("#qv-shades").addEventListener("input",e=>{
 if(e.target.id!=="qv-shade-search")return;
 const p=P[qv.id],needle=e.target.value.trim().toLowerCase();qv.photoQuery=needle;qv.photoLimit=18;
 const matches=p.colors.filter(v=>(v[0]+" "+v[1]).toLowerCase().includes(needle));
 const sel=$("#qv-shade-select");if(!sel)return;
 sel.innerHTML=matches.length?matches.map(v=>'<option value="'+esc(v[0])+'">'+esc(v[0]+" · "+v[1])+'</option>').join(""):'<option value="">No matching shades</option>';
 if(qv.shade&&matches.some(v=>v[0]===qv.shade))sel.value=qv.shade;renderShadeGallery(p);
});
$("#qv-shades").addEventListener("change",e=>{
 if(e.target.id!=="qv-shade-select")return;
 qv.shade=e.target.value||null;$("#qv-add").disabled=!qv.shade;$("#qv-add").textContent=qv.shade?"Add selected shade to bag":"Choose a shade first";showQVPhoto(P[qv.id]);renderShadeGallery(P[qv.id]);
});
$("#qv-shades").addEventListener("click",e=>{
 if(e.target.closest("#qv-shade-more")){qv.photoLimit+=18;renderShadeGallery(P[qv.id]);return}
 const b=e.target.closest("[data-photo-code]");if(!b)return;
 qv.shade=b.dataset.photoCode;$("#qv-add").disabled=false;$("#qv-add").textContent="Add selected shade to bag";const sel=$("#qv-shade-select");if(sel)sel.value=qv.shade;
 showQVPhoto(P[qv.id]);renderShadeGallery(P[qv.id]);
});
$("#qv-minus").addEventListener("click",()=>{qv.n=Math.max(1,qv.n-1);$("#qv-qty").textContent=qv.n});
$("#qv-plus").addEventListener("click",()=>{
 const live=window.GKCustomerStock;
 const max=qv.shade&&live?.ready?Math.max(0,live.maxFor(qv.shade)-live.inBag(qv.shade)):0;
 if(qv.n>=max)return;
 qv.n=Math.min(max,qv.n+1);$("#qv-qty").textContent=qv.n;
});
$("#qv-add").addEventListener("click",()=>{const p=P[qv.id];if(!p.colors.length){if(window.GK_ENVIRONMENT==="development"){toast("DEV ONLY — WhatsApp messaging is disabled.");return;}window.open("https://wa.me/"+WA+"?text="+encodeURIComponent("Hi GoKnottiness! Please confirm shade options for "+p.name)," _blank".trim(),"noopener");return}if(!qv.shade){toast("Select a shade first");return}if(add(qv.id,qv.n,qv.shade)){closeOv("#qv");openCart()}});
$("#qv-close").addEventListener("click",()=>closeOv("#qv"));
$("#qv").addEventListener("click",e=>{if(e.target.id==="qv")closeOv("#qv")});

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
 const active=!$("#qv").hidden?$("#qv"):!$("#search-ov").hidden?$("#search-ov"):$("#drawer").classList.contains("open")?$("#drawer"):null;
 if(e.key==='Tab'){trapModalTab(e,active);return}

 if(e.key!=="Escape")return;
 if(!$("#qv").hidden)closeOv("#qv");else if(!$("#search-ov").hidden)closeOv("#search-ov");else if($("#drawer").classList.contains("open"))closeCart();else closeMenu();
});

/* toast */
let tt;function toast(m){const t=$("#toast");t.textContent=m;t.classList.add("show");clearTimeout(tt);tt=setTimeout(()=>t.classList.remove("show"),1800)}

/* ---------- nav / header ---------- */
const menuBtn=$("#menu-btn"),nav=$("#nav");
function closeMenu(){nav.classList.remove("open");menuBtn.setAttribute("aria-expanded","false");menuBtn.setAttribute("aria-label","Open menu")}
menuBtn.addEventListener("click",()=>{const o=nav.classList.toggle("open");menuBtn.setAttribute("aria-expanded",o);menuBtn.setAttribute("aria-label",o?"Close menu":"Open menu")});
nav.addEventListener("click",e=>{if(e.target.closest("a"))closeMenu()});
addEventListener("scroll",()=>$("#header").classList.toggle("stuck",scrollY>10),{passive:true});

/* reveal on scroll */
if("IntersectionObserver" in window){
 const io=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){x.target.classList.add("in");io.unobserve(x.target)}}),{threshold:.12});
 $$(".reveal").forEach(el=>io.observe(el));
}else $$(".reveal").forEach(el=>el.classList.add("in"));
setTimeout(()=>$$(".reveal").forEach(el=>el.classList.add("in")),1500);

/* ---------- colour game ---------- */
(()=>{
 let round=1,score=0,t=[0,0,0];
 const sl=["r","g","b"].map(i=>$("#"+i));
 const rgb=a=>`rgb(${a.join(",")})`;
 const mine=()=>sl.map(s=>+s.value);
 const paint=()=>$("#sw-yours").style.background=rgb(mine());
 function next(){t=[0,0,0].map(()=>Math.floor(Math.random()*256));$("#sw-target").style.background=rgb(t);sl.forEach(s=>s.value=128);paint();$("#g-round").textContent=round}
 sl.forEach(s=>s.addEventListener("input",paint));
 $("#g-lock").addEventListener("click",()=>{
  const m=mine(),d=Math.sqrt(m.reduce((s,v,i)=>s+(v-t[i])**2,0)),pts=Math.max(0,Math.round(100-d/4.42));
  score+=pts;$("#g-score").textContent=score;
  if(round>=5){$("#g-msg").textContent=`Final score ${score}/500 — ${score>420?"you have a designer’s eye!":score>300?"lovely colour sense!":"keep playing with colour!"}`;round=1;score=0;$("#g-lock").textContent="Play again";next();return}
  $("#g-msg").textContent=`+${pts} points — ${pts>85?"spot on!":pts>60?"close!":"try the next one!"}`;round++;$("#g-lock").textContent="Lock it in";next();
 });
 next();
})();
})();


/* Scroll-linked continuous yarn reveal */
(function(){
  const strand=document.querySelector(".thread-line");
  if(!strand||!strand.getTotalLength)return;
  const length=strand.getTotalLength();
  strand.style.strokeDasharray=String(length);
  strand.style.strokeDashoffset=String(length);
  let ticking=false;
  const update=()=>{
    const max=document.documentElement.scrollHeight-window.innerHeight;
    const progress=max>0?Math.min(1,Math.max(0,window.scrollY/max)):0;
    strand.style.strokeDashoffset=String(length*(1-progress));
    ticking=false;
  };
  const onScroll=()=>{if(!ticking){window.requestAnimationFrame(update);ticking=true;}};
  window.addEventListener("scroll",onScroll,{passive:true});
  window.addEventListener("resize",update);
  update();
})();
