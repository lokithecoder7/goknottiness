(()=>{
"use strict";
const WA="918548091019";
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const inr=n=>"₹"+n.toLocaleString("en-IN");
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

/* ---------- catalogue ---------- */
const HUES=[352,200,28,168,265,45,330,150,12,222,95,305];
const P=[["Desire","Acrylic","100% Acrylic",110,4,6.5],["Olivia","Acrylic","100% Acrylic",103,3,4.5],["Cotton Delight","Cotton","100% Cotton",135,3,4.5],["Cotton Candy","Blend","52% Cotton, 48% Acrylic",125,2,4.5],["Picnic (50 g)","Cotton","100% Cotton",80,4,5.5],["Blankie Basic","Polyester","100% Polyester",110,6,9],["Blankie Multi","Polyester","100% Polyester",110,6,9],["Plush","Polyester","100% Polyester",115,5,6.5],["Spectrum","Acrylic","100% Acrylic",125,2,4.5],["Crypto","Acrylic","100% Acrylic",130,3,4.5],["Summer Bloom","Cotton","100% Cotton",160,3,4.5],["Super Stitch","Polyester","100% Polyester",300,7,20],["T-Shirt Yarn","","",300,null,null],["Milka","Acrylic","100% Acrylic",75,3,4.5],["Fluffy","Polyester","Polyester yarn",300,null,null],["Loose Hanks Yarn","Cotton","100% Cotton",125,4,null],["Velvet Yarn","","",90,null,null]].map((a,i)=>({id:i,name:a[0],fibre:a[1],blend:a[2],price:a[3],weight:a[4]?a[4]+" ply":"",hook:a[5],shades:0,best:i<5,hue:HUES[i%HUES.length]}));
/* Manufacturer shade examples and specs are recorded separately from GK MRP. */
const DETAILS=[{"grams":100,"metres":200,"knit":5.5,"source":"https://knittinghappiness.com/products/desire-knitting-yarn","variants":[["DSR006","Bright Red","https://knittinghappiness.com/cdn/shop/products/DSR006.jpg?v=1753603684&width=1600"],["DSR001","Lilac","https://knittinghappiness.com/cdn/shop/products/DSR001.jpg?v=1753603683"]]},{"grams":100,"metres":266,"knit":4,"source":"https://knittinghappiness.com/products/olivia-double-knit-yarn","variants":[["OLV002","Sky Blue","https://cdn.shopify.com/s/files/1/0625/0794/2065/products/OLV002_1000x1000.jpg?v=1663071419"],["OLV016","Light Green","https://knittinghappiness.com/cdn/shop/products/OLV016.jpg?v=1753603656&width=3840"],["OLV017","Dark Green","https://knittinghappiness.com/cdn/shop/products/OLV17.jpg?v=1753603656&width=3840"]]},{"grams":100,"metres":169,"knit":4,"source":"https://knittinghappiness.com/products/cotton-delight-knitting-yarn","variants":[["COD062","Pink Rose","https://knittinghappiness.com/cdn/shop/files/COD062.jpg?v=1777963722&width=1024"],["COD033","Lemon","https://knittinghappiness.com/cdn/shop/products/COD033.jpg?v=1775820953&width=3840"],["COD006","Dove Grey","https://knittinghappiness.com/cdn/shop/products/COD006.jpg?v=1775820953&width=3840"]]},{"grams":100,"metres":280,"knit":"3.5–3.75","source":"https://knittinghappiness.com/products/cotton-candy","variants":[["CCY027","Baby Pink","https://knittinghappiness.com/cdn/shop/files/CCY027.jpg?v=1775822464"],["CCY012","Tomato Red","https://knittinghappiness.com/cdn/shop/files/CCY012.jpg?v=1775822464&width=3840"],["CCY011","Dark Red","https://knittinghappiness.com/cdn/shop/files/CCY011.jpg?v=1775822464&width=3840"]]},{"grams":50,"metres":77,"knit":4.5,"source":"https://knittinghappiness.com/products/picnic","variants":[["PIC003","Sour Dough","https://knittinghappiness.com/cdn/shop/files/PIC003.jpg?v=1753603315&width=3840"],["PIC019","Tangerine Yellow","https://knittinghappiness.com/cdn/shop/files/PIC019_New_tag_2000x2000.jpg?v=1753603314"]]},{"grams":100,"metres":50,"knit":8,"source":"https://knittinghappiness.com/products/blankie-speckled-blanket-yarn","variants":[["BLK001","Optical White","https://knittinghappiness.com/cdn/shop/products/BLK001.jpg?v=1753603717&width=3840"],["BLK019","Skyway","https://knittinghappiness.com/cdn/shop/products/BLK019.jpg?v=1753603718&width=3840"],["BLK004","Bright Yellow","https://knittinghappiness.com/cdn/shop/products/BLK004.jpg?v=1753603717&width=3840"]]},{"grams":100,"metres":50,"knit":8,"source":"https://knittinghappiness.com/products/blankie-multicolor-knitting-yarn","variants":[["BLM001","BLM001","https://knittinghappiness.com/cdn/shop/products/BLM001_1000x1000.jpg?v=1662710955"]]},{"grams":100,"metres":110,"knit":6.5,"source":"https://knittinghappiness.com/products/plush-luxurious-chenille-yarn-pack-of-2-balls-100-g-2-200-g","variants":[["PSH005","Baby Pink","https://knittinghappiness.com/cdn/shop/files/PSH005.jpg?v=1775819609&width=1024"],["PSH001","Bright White","https://knittinghappiness.com/cdn/shop/files/PSH001.jpg?v=1775819609&width=3840"],["PSH007","Sun Yellow","https://knittinghappiness.com/cdn/shop/files/PSH007.jpg?v=1775819609&width=3840"]]},{"grams":100,"knit":"3.75–4","source":"https://knittinghappiness.com/products/spectrum-knitting-yarn","variants":[["SPT010","SPT010","https://knittinghappiness.com/cdn/shop/products/SPT010_814203_a.jpg?v=1753603629&width=1024"],["SPT001","SPT001","https://knittinghappiness.com/cdn/shop/products/SPT001_814202_a_1000x1000.jpg?v=1753603628"]]},{"grams":100,"knit":4.5,"hook":4,"source":"https://knittinghappiness.com/products/crypto-knitting-yarn","variants":[["PTT1430","Blue Waves","https://knittinghappiness.com/cdn/shop/products/ptt1430_1.jpg?v=1753603691&width=1024"],["PTT1433","Pink Dawn","https://knittinghappiness.com/cdn/shop/products/PTT1433_1_1000x1000.jpg?v=1753603691"],["FXT6849","Spring Valley","https://knittinghappiness.com/cdn/shop/files/FXT6849s.jpg?v=1753603695&width=1024"],["PTT5013","Sunset","https://knittinghappiness.com/cdn/shop/products/PTT5013_1_1000x1000.jpg?v=1753603693"]]},{"grams":100,"metres":210,"knit":3.75,"source":"https://knittinghappiness.com/products/summer-bloom","variants":[["SUB015","Rasberry","https://knittinghappiness.com/cdn/shop/files/SUB015.jpg?v=1758604228&width=3840"]]},{"grams":300,"metres":33,"knit":20,"source":"https://knittinghappiness.com/products/new-super-stitch-quick-knit-yarn","variants":[["SST035","SST035","https://knittinghappiness.com/cdn/shop/files/SST035w.jpg?v=1775819974"]]},{"variants":[]},{"variants":[]},{"variants":[]},{"variants":[]},{"variants":[]}];
P.forEach((p,i)=>Object.assign(p,DETAILS[i]));
const MORE_SHADES=[[["DSR007","White"],["DSR004","Cream"],["DSR012","Yellow Pop"],["DSR025","Pear Green"],["DSR056","Teal Blue"],["DSR058","Navy Blue"]],[["OLV001","Melange Grey"],["OLV005","White"],["OLV009","Baby Pink"],["OLV018","Witch Purple"]],[["COD001","White"],["COD014","Wild Watermelon"],["COD060","Fountain Blue"]],[["CCY013","Mustard"],["CCY022","French Blue"],["CCY026","Lavender"]],[["PIC004","Blue Mist"],["PIC037","Orchid Pink"]],[],[],[],[["SPT001","Shade 001"],["SPT002","Shade 002"],["SPT003","Shade 003"],["SPT004","Shade 004"],["SPT005","Shade 005"],["SPT006","Shade 006"],["SPT007","Shade 007"],["SPT008","Shade 008"],["SPT009","Shade 009"],["SPT010","Shade 010"],["SPT011","Shade 011"],["SPT012","Shade 012"],["SPT013","Shade 013"],["SPT014","Shade 014"],["SPT015","Shade 015"],["SPT016","Shade 016"],["SPT017","Shade 017"],["SPT018","Shade 018"],["SPT019","Shade 019"],["SPT020","Shade 020"],["SPT021","Shade 021"],["SPT022","Shade 022"],["SPT023","Shade 023"],["SPT024","Shade 024"],["SPT025","Shade 025"],["SPT026","Shade 026"],["SPT027","Shade 027"],["SPT028","Shade 028"],["SPT029","Shade 029"],["SPT030","Shade 030"],["SPT031","Shade 031"],["SPT032","Shade 032"],["SPT033","Shade 033"],["SPT034","Shade 034"],["SPT035","Shade 035"]],[["PTT1427","Electro Pink"],["PTT1913","Mermaid"],["PTT1424","Thundering Blue"]],[["SUB002","Ocean"],["SUB003","Volcano"],["SUB021","Candy Floss"]],[],[],[],[],[],[]];
P.forEach((p,i)=>{const map=new Map(p.variants.map(v=>[v[0],[v[0],v[1]]]));for(const sh of MORE_SHADES[i]||[])if(!map.has(sh[0]))map.set(sh[0],sh);p.colors=[...map.values()]});
const WEIGHTS=[2,3,4,5,6,7].map(n=>[n+" ply","Explore yarns",n]);
const FIBRES=["All","Acrylic","Cotton","Polyester","Blend"];

/* ---------- real manufacturer photos and shade codes ---------- */
const getVariant=(p,code)=>p.variants.find(v=>v[0]===code)||p.variants[0];
const shadeName=(p,code)=>{const v=p.colors.find(v=>v[0]===code);return v?v[0]+" · "+v[1]:code||"Shade to confirm"};
const specs=p=>[p.blend,p.weight,p.grams?p.grams+" g":null,p.metres?p.metres+" m":null,p.hook?p.hook+" mm crochet hook":null].filter(Boolean).join(" · ");
function art(p,shade){
 const v=getVariant(p,shade);
 return v?'<img class="yarn-photo" src="'+esc(v[2])+'" alt="'+esc(p.name+" — "+v[1]+" ("+v[0]+")")+'" loading="lazy" decoding="async">'
   :'<span class="photo-unavailable"><strong>'+esc(p.name)+'</strong><small>Product photograph unavailable</small></span>';
}
/* Graceful fallback on any unavailable third-party image. */
document.addEventListener("error",e=>{
 const img=e.target;
 if(!(img instanceof HTMLImageElement)||!img.matches(".yarn-photo"))return;
 const span=document.createElement("span");
 span.className="photo-unavailable";
 const title=document.createElement("strong");
 title.textContent=img.alt.split(" — ")[0];
 const note=document.createElement("small");note.textContent="Photograph temporarily unavailable";
 span.append(title,note);img.replaceWith(span);
},true);

/* ---------- state ---------- */
let state={fibre:"All",weight:"All",q:"",sort:"featured"};
let cart=[];try{cart=JSON.parse(localStorage.getItem("gk-cart-v3")||"[]").filter(l=>P[l.id])}catch(e){}
const save=()=>{try{localStorage.setItem("gk-cart-v3",JSON.stringify(cart))}catch(e){}};

/* ---------- cards ---------- */
function card(p){
 const type=[p.fibre,p.weight].filter(Boolean).join(" · ")||"Yarn";
 return '<article class="card yarn-card">'
  +'<button class="card-img" data-qv="'+p.id+'" aria-label="Quick view '+esc(p.name)+'">'+art(p)
  +'<span class="photo-quick">Quick view <span aria-hidden="true">↗</span></span></button>'
  +'<div class="card-body"><div class="card-meta">'+esc(type)+'</div><h3>'+esc(p.name)+'</h3>'
  +'<div class="card-blend">'+esc(specs(p)||"Details available on request")+'</div>'
  +'<div class="card-foot"><span class="price"><small>MRP</small> '+inr(p.price)+'</span>'
  +'<button class="add" data-add="'+p.id+'" aria-label="Add '+esc(p.name)+' to bag">Add</button></div></div></article>';
}
function renderShop(){
 const q=state.q.trim().toLowerCase();
 let l=P.filter(p=>(state.fibre==="All"||p.fibre===state.fibre)&&(state.weight==="All"||p.weight===state.weight)&&(!q||(p.name+" "+p.fibre+" "+p.blend+" "+p.weight).toLowerCase().includes(q)));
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
 const a=e.target.closest("[data-add]");if(a){add(+a.dataset.add,1);return}
 const q=e.target.closest("[data-qv]");if(q)openQV(+q.dataset.qv);
});
renderShop();

/* ---------- cart ---------- */
function add(id,n,shade){
 const k=cart.find(l=>l.id===id&&l.shade===shade);
 if(k)k.n+=n;else cart.push({id,n,shade});
 save();renderCart();bump();toast(`${P[id].name} added`);
}
function bump(){const c=$("#cart-count");c.classList.remove("bump");void c.offsetWidth;c.classList.add("bump")}
function renderCart(){
 const cnt=cart.reduce((s,l)=>s+l.n,0),tot=cart.reduce((s,l)=>s+l.n*P[l.id].price,0);
 const c=$("#cart-count");c.textContent=cnt;c.hidden=!cnt;
 $("#cart-total").textContent=inr(tot);
 $("#cart-items").innerHTML=cart.length?cart.map((l,i)=>{const p=P[l.id];return `<div class="line">${art(p)}<div><b>${esc(p.name)}</b><small>MRP ${inr(p.price)}${l.shade?` · ${esc(shadeName(p,l.shade))}`:""}</small><div class="qty"><button data-dec="${i}" aria-label="Decrease">−</button><span>${l.n}</span><button data-inc="${i}" aria-label="Increase">+</button></div></div><div><b>${inr(p.price*l.n)}</b><br><button class="rm" data-rm="${i}">Remove</button></div></div>`}).join(""):`<div class="empty-bag"><p>Your bag is waiting for its first ball of yarn.</p></div>`;
 const lines=cart.map(l=>`• ${P[l.id].name}${l.shade?` (shade ${shadeName(P[l.id],l.shade)})`:""} × ${l.n} = ${inr(P[l.id].price*l.n)}`);
 const msg=cart.length?`Hi Goknottiness! I'd like to order:\n${lines.join("\n")}\nEstimated total: ${inr(tot)}\nPlease confirm shades, stock and final price.`:"Hi Goknottiness!";
 const co=$("#checkout");co.href=`https://wa.me/${WA}?text=${encodeURIComponent(msg)}`;co.setAttribute("aria-disabled",!cart.length);
 $("#clear").hidden=!cart.length;
}
$("#cart-items").addEventListener("click",e=>{
 const t=e.target.closest("button");if(!t)return;const d=t.dataset;
 if(d.inc!=null)cart[+d.inc].n++;
 if(d.dec!=null&&--cart[+d.dec].n<1)cart.splice(+d.dec,1);
 if(d.rm!=null)cart.splice(+d.rm,1);
 save();renderCart();
});
$("#clear").addEventListener("click",()=>{cart=[];save();renderCart()});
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
 q=q.trim().toLowerCase();const l=(q?P.filter(p=>(p.name+" "+p.fibre+" "+p.blend).toLowerCase().includes(q)):P.filter(p=>p.best)).slice(0,8);
 $("#search-res").innerHTML=(q?"":`<p class="note" style="margin:6px 8px">Explore yarns</p>`)+(l.length?l.map(p=>`<button class="sr-item" data-sr="${p.id}">${art(p)}<div><b>${esc(p.name)}</b><span>${p.fibre} · ${p.weight} · ${inr(p.price)}</span></div></button>`).join(""):`<p class="empty">Nothing found.</p>`);
}
$("#search2").addEventListener("input",e=>renderSR(e.target.value));
$("#search-res").addEventListener("click",e=>{const b=e.target.closest("[data-sr]");if(b){closeOv("#search-ov");openQV(+b.dataset.sr)}});

/* quick view: manufacturer photos, documented shade codes, specs */
let qv={id:0,n:1,shade:null};
function showQVPhoto(p){
 const v=getVariant(p,qv.shade);
 $("#qv-art").innerHTML=art(p,qv.shade);
 const note=$("#qv-photo-note");
 if(note)note.textContent=v?("Photograph: "+v[1]+" · "+v[0]+(qv.shade&&qv.shade!==v[0]?" · example shade":"")):"No manufacturer photograph verified";
}
function openQV(id){
 const p=P[id];if(!p)return;
 qv={id,n:1,shade:p.variants[0]?.[0]||null};
 $("#qv-meta").textContent=[p.fibre,p.weight].filter(Boolean).join(" · ")||"Yarn";
 $("#qv-title").textContent=p.name;
 $("#qv-price").innerHTML='<small>MRP</small> '+inr(p.price);
 const detail=[p.blend,p.grams?p.grams+" g":null,p.metres?p.metres+" m":null,p.hook?"Crochet hook "+p.hook+" mm":null,p.knit?"Knitting needle "+p.knit+" mm":null].filter(Boolean);
 $("#qv-blend").innerHTML=detail.map(v=>'<span class="qv-spec">'+esc(v)+'</span>').join("")||"Product details confirmed on request";
 const shadeBox=$("#qv-shades");
 shadeBox.innerHTML=p.colors.length?'<label for="qv-shade-select">Manufacturer shade options</label><select id="qv-shade-select">'+p.colors.map(v=>'<option value="'+esc(v[0])+'">'+esc(v[0]+" · "+v[1])+'</option>').join("")+'</select>':
 '<p class="shade-help">Shade and colour options confirmed on WhatsApp.</p>';
 shadeBox.insertAdjacentHTML("beforeend",'<p id="qv-photo-note" class="qv-photo-note" aria-live="polite"></p>');
 if(p.variants.length>1)shadeBox.insertAdjacentHTML("beforeend",'<div class="qv-thumb-rail">'+p.variants.map(v=>'<button type="button" class="qv-thumb" data-photo-code="'+esc(v[0])+'" aria-label="See '+esc(v[1])+'"><img src="'+esc(v[2])+'" alt="" loading="lazy" decoding="async"></button>').join("")+'</div>');
 showQVPhoto(p);
 $("#qv-qty").textContent=1;openOv("#qv","#qv-close");
}
$("#qv-shades").addEventListener("change",e=>{
 if(e.target.id!=="qv-shade-select")return;
 qv.shade=e.target.value;showQVPhoto(P[qv.id]);
});
$("#qv-shades").addEventListener("click",e=>{
 const b=e.target.closest("[data-photo-code]");if(!b)return;
 qv.shade=b.dataset.photoCode;const sel=$("#qv-shade-select");if(sel)sel.value=qv.shade;
 showQVPhoto(P[qv.id]);
});
$("#qv-minus").addEventListener("click",()=>{qv.n=Math.max(1,qv.n-1);$("#qv-qty").textContent=qv.n});
$("#qv-plus").addEventListener("click",()=>{qv.n=Math.min(99,qv.n+1);$("#qv-qty").textContent=qv.n});
$("#qv-add").addEventListener("click",()=>{add(qv.id,qv.n,qv.shade);closeOv("#qv");openCart()});
$("#qv-close").addEventListener("click",()=>closeOv("#qv"));
$("#qv").addEventListener("click",e=>{if(e.target.id==="qv")closeOv("#qv")});

document.addEventListener("keydown",e=>{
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
