(()=>{
"use strict";
const WA="918548091019";
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const inr=n=>"₹"+n.toLocaleString("en-IN");
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

/* ---------- catalogue ---------- */
const HUES=[352,200,28,168,265,45,330,150,12,222,95,305];
const P=[
["Desire Knitting Yarn","Medium","Acrylic","100% Acrylic",130,56,1],
["Olivia Double Knit Yarn","Light","Acrylic","100% Acrylic",130,60,1],
["Cotton Delight Knitting Yarn","Light","Cotton","100% Cotton",155,97,1],
["Blankie Knitting Yarn","Super Bulky","Polyester","100% Polyester",125,47,0],
["Picnic","Medium","Cotton","100% Cotton",85,37,1],
["Hobby India Crochet Thread","Super Fine","Acrylic","100% Acrylic",125,50,0],
["Summer Love · Pack of 3","Fine","Cotton","100% Cotton · 3 × 50 g",240,25,1],
["Alisha Knitting Yarn","Medium","Acrylic","100% Acrylic",240,46,1],
["Cuddly 4 Ply Acrylic Yarn","Fine","Acrylic","100% Acrylic",255,79,0],
["Spectrum Knitting Yarn","Fine","Acrylic","100% Acrylic",130,31,0],
["Cotton Candy","Fine","Blend","52% Cotton, 48% Acrylic",145,22,1],
["Soft N Strong Low Pill Yarn","Medium","Acrylic","100% Acrylic",125,27,0],
["Crypto Knitting Yarn","Light","Acrylic","100% Acrylic",135,30,0],
["Snuggly Super Soft Yarn","Medium","Polyester","100% Polyester",125,15,0],
["Nova Exclusive Knitting Yarn","Light","Acrylic","100% Acrylic",125,35,0],
["Blankie Multicolor Knitting Yarn","Super Bulky","Polyester","100% Polyester",135,29,0],
["Giggles Knitting Yarn","Fine","Acrylic","100% Acrylic",65,40,0],
["Taj Mahal Merino Yarn","Light","Merino Wool","100% Merino Wool",300,33,1],
["Rosella Knitting Yarn","Medium","Blend","61% Cotton, 39% Acrylic",155,12,0],
["STARLITE Knitting Yarn","Medium","Acrylic","99% Anti Pill Acrylic, 1% Metal",140,17,0],
["Super Stitch Quick Knit Yarn","Jumbo","Polyester","100% Polyester",340,13,0],
["Baby Pearl Knitting Yarn","Super Fine","Acrylic","100% Acrylic",40,20,0],
["Rangoli Arte Knitting Yarn","Medium","Acrylic","100% Acrylic",130,11,0],
["Plush Luxurious Chenille · Pack of 2","Bulky","Polyester","100% Polyester · 2 × 100 g",270,22,0]
].map((a,i)=>({id:i,name:a[0],weight:a[1],fibre:a[2],blend:a[3],price:a[4],shades:a[5],best:!!a[6],hue:HUES[i%HUES.length]}));
const WEIGHTS=[["Super Fine","Delicate details",1],["Fine","Lightweight projects",2],["Light","Everyday crochet",3],["Medium","Versatile favourites",4],["Bulky","Chunky texture",5],["Super Bulky","Big, cosy stitches",6],["Jumbo","Bold statement makes",7]];
const FIBRES=["All","Acrylic","Cotton","Merino Wool","Polyester","Blend"];

/* ---------- generated yarn art (no external images) ---------- */
const col=(h,s=62,l=54)=>`hsl(${h} ${s}% ${l}%)`;
let uid=0;
function ball(h,pale){
 const id="y"+(uid++),a=col(h,pale?40:62,pale?80:60),b=col(h,66,pale?60:40);
 return `<svg viewBox="0 0 120 120" role="img" aria-hidden="true"><defs><radialGradient id="${id}" cx=".35" cy=".3"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient></defs><ellipse cx="60" cy="108" rx="34" ry="5" fill="#000" opacity=".1"/><circle cx="60" cy="58" r="46" fill="url(#${id})"/><g fill="none" stroke="#fff" stroke-opacity=".38" stroke-width="2.4" stroke-linecap="round"><path d="M18 50c22 16 62 16 84-4"/><path d="M15 66c26 18 70 16 90-6"/><path d="M24 82c20 12 52 12 72-2"/><path d="M30 32c16 12 44 14 62 4"/></g><path d="M100 80c10 6 12 14 4 20" fill="none" stroke="${b}" stroke-width="3" stroke-linecap="round"/></svg>`;
}
const art=p=>ball(p.hue,p.fibre==="Cotton");
const shadeHues=p=>Array.from({length:Math.min(p.shades,10)},(_,i)=>(p.hue+i*28)%360);

/* ---------- state ---------- */
let state={fibre:"All",weight:"All",q:"",sort:"featured"};
let cart=[];try{cart=JSON.parse(localStorage.getItem("gk-cart")||"[]").filter(l=>P[l.id])}catch(e){}
const save=()=>{try{localStorage.setItem("gk-cart",JSON.stringify(cart))}catch(e){}};

/* ---------- cards ---------- */
function card(p){
 return `<article class="card">${p.best?'<span class="badge">Bestseller</span>':""}<button class="card-img" data-qv="${p.id}" aria-label="Quick view ${esc(p.name)}">${art(p)}</button><div class="card-body"><div class="card-meta">${p.fibre} · ${p.weight}</div><h3>${esc(p.name)}</h3><div class="card-blend">${esc(p.blend)} · ${p.shades} shades</div><div class="dots" aria-hidden="true">${shadeHues(p).slice(0,6).map(h=>`<i style="background:${col(h)}"></i>`).join("")}</div><div class="card-foot"><span class="price">${inr(p.price)} <small>/ ball</small></span><button class="add" data-add="${p.id}" aria-label="Add ${esc(p.name)} to bag">Add</button></div></div></article>`;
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
$("#best-rail").innerHTML=P.filter(p=>p.best).map(card).join("");
$("#weights").innerHTML=WEIGHTS.map(w=>`<button data-w="${w[0]}"><b>0${w[2]}</b><span><strong>${w[0]}</strong><small>${w[1]}</small><span class="bar" style="width:${w[2]*13+8}%"></span></span><i>↗</i></button>`).join("");
function goShop(){document.getElementById("shop").scrollIntoView({behavior:"smooth"})}
$("#chips").addEventListener("click",e=>{const c=e.target.closest("[data-f]");if(c){state.fibre=c.dataset.f;renderShop()}});
$("#weight").addEventListener("change",e=>{state.weight=e.target.value;renderShop()});
$("#sort").addEventListener("change",e=>{state.sort=e.target.value;renderShop()});
$("#search").addEventListener("input",e=>{state.q=e.target.value;renderShop()});
$$("[data-pick]").forEach(a=>a.addEventListener("click",()=>{state={...state,fibre:a.dataset.pick,weight:"All",q:""};renderShop()}));
$("#weights").addEventListener("click",e=>{const b=e.target.closest("[data-w]");if(b){state={...state,weight:b.dataset.w,fibre:"All",q:""};renderShop();goShop()}});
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
 $("#cart-items").innerHTML=cart.length?cart.map((l,i)=>{const p=P[l.id];return `<div class="line">${art(p)}<div><b>${esc(p.name)}</b><small>${inr(p.price)} / ball${l.shade!=null?` · shade #${l.shade+1}`:""}</small><div class="qty"><button data-dec="${i}" aria-label="Decrease">−</button><span>${l.n}</span><button data-inc="${i}" aria-label="Increase">+</button></div></div><div><b>${inr(p.price*l.n)}</b><br><button class="rm" data-rm="${i}">Remove</button></div></div>`}).join(""):`<div class="empty-bag"><p>Your bag is waiting for its first ball of yarn.</p></div>`;
 const lines=cart.map(l=>`• ${P[l.id].name}${l.shade!=null?` (shade #${l.shade+1})`:""} × ${l.n} = ${inr(P[l.id].price*l.n)}`);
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
 $("#search-res").innerHTML=(q?"":`<p class="note" style="margin:6px 8px">Popular right now</p>`)+(l.length?l.map(p=>`<button class="sr-item" data-sr="${p.id}">${art(p)}<div><b>${esc(p.name)}</b><span>${p.fibre} · ${p.weight} · ${inr(p.price)}</span></div></button>`).join(""):`<p class="empty">Nothing found.</p>`);
}
$("#search2").addEventListener("input",e=>renderSR(e.target.value));
$("#search-res").addEventListener("click",e=>{const b=e.target.closest("[data-sr]");if(b){closeOv("#search-ov");openQV(+b.dataset.sr)}});

/* quick view */
let qv={id:0,n:1,shade:0};
function openQV(id){
 qv={id,n:1,shade:0};const p=P[id];
 $("#qv-art").innerHTML=art(p);$("#qv-meta").textContent=`${p.fibre} · ${p.weight}`;$("#qv-title").textContent=p.name;
 $("#qv-price").innerHTML=`${inr(p.price)} <small>/ ball</small>`;$("#qv-blend").textContent=`${p.blend} · ${p.shades} shades available`;
 $("#qv-shades").innerHTML=shadeHues(p).map((h,i)=>`<button style="background:${col(h)}" data-sh="${i}" aria-label="Shade ${i+1}" aria-pressed="${i===0}"></button>`).join("");
 $("#qv-qty").textContent=1;openOv("#qv","#qv-close");
}
$("#qv-shades").addEventListener("click",e=>{const b=e.target.closest("[data-sh]");if(!b)return;qv.shade=+b.dataset.sh;$$("#qv-shades button").forEach(x=>x.setAttribute("aria-pressed",x===b));const p=P[qv.id];$("#qv-art").innerHTML=ball(shadeHues(p)[qv.shade],p.fibre==="Cotton")});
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
$("#best-prev").addEventListener("click",()=>$("#best-rail").scrollBy({left:-280,behavior:"smooth"}));
$("#best-next").addEventListener("click",()=>$("#best-rail").scrollBy({left:280,behavior:"smooth"}));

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
