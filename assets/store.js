const products=[
{name:"Desire Knitting Yarn",weight:"Medium",fibre:"Acrylic",blend:"100% Acrylic",price:130,shades:56,img:"https://knittinghappiness.com/cdn/shop/products/DSR007.jpg?v=1753603684&width=900",tag:"Bestseller"},
{name:"Olivia Double Knit Yarn",weight:"Light",fibre:"Acrylic",blend:"100% Acrylic",price:130,shades:60,img:"https://knittinghappiness.com/cdn/shop/products/OLV012.jpg?v=1753603656&width=900",tag:"Bestseller"},
{name:"Cotton Delight Knitting Yarn",weight:"Light",fibre:"Cotton",blend:"100% Cotton",price:155,shades:97,img:"https://knittinghappiness.com/cdn/shop/products/COD029s.jpg?v=1775820953&width=900",tag:"Bestseller"},
{name:"Blankie Knitting Yarn",weight:"Super Bulky",fibre:"Polyester",blend:"100% Polyester",price:125,shades:47,img:"https://knittinghappiness.com/cdn/shop/products/BLK001.jpg?v=1753603717&width=900"},
{name:"Picnic",weight:"Medium",fibre:"Cotton",blend:"100% Cotton",price:85,shades:37,img:"https://knittinghappiness.com/cdn/shop/files/PIC003.jpg?v=1775819683&width=900",tag:"Bestseller"},
{name:"Hobby India Crochet Thread",weight:"Super Fine",fibre:"Acrylic",blend:"100% Acrylic",price:125,shades:50,img:"https://knittinghappiness.com/cdn/shop/products/10.jpg?v=1753603672&width=900"},
{name:"Summer Love · Pack of 3",weight:"Fine",fibre:"Cotton",blend:"100% Cotton · 3 × 50 g",price:240,shades:25,img:"https://knittinghappiness.com/cdn/shop/products/SUL001.jpg?v=1775820654&width=900",tag:"Bestseller"},
{name:"Alisha Knitting Yarn",weight:"Medium",fibre:"Acrylic",blend:"100% Acrylic",price:240,shades:46,img:"assets/yarn-placeholder.svg",tag:"Bestseller"},
{name:"Cuddly 4 Ply Acrylic Yarn",weight:"Fine",fibre:"Acrylic",blend:"100% Acrylic",price:255,shades:79,img:"assets/yarn-placeholder.svg"},
{name:"Spectrum Knitting Yarn",weight:"Fine",fibre:"Acrylic",blend:"100% Acrylic",price:130,shades:31,img:"assets/yarn-placeholder.svg"},
{name:"Cotton Candy",weight:"Fine",fibre:"Blend",blend:"52% Cotton, 48% Acrylic",price:145,shades:22,img:"assets/yarn-placeholder.svg",tag:"Bestseller"},
{name:"Soft N Strong Low Pill Yarn",weight:"Medium",fibre:"Acrylic",blend:"100% Acrylic",price:125,shades:27,img:"https://knittinghappiness.com/cdn/shop/products/SNS001.jpg?width=900"},
{name:"Crypto Knitting Yarn",weight:"Light",fibre:"Acrylic",blend:"100% Acrylic",price:135,shades:30,img:"assets/yarn-placeholder.svg"},
{name:"Snuggly Super Soft Yarn",weight:"Medium",fibre:"Polyester",blend:"100% Polyester",price:125,shades:15,img:"assets/yarn-placeholder.svg"},
{name:"Nova Exclusive Knitting Yarn",weight:"Light",fibre:"Acrylic",blend:"100% Acrylic",price:125,shades:35,img:"assets/yarn-placeholder.svg"},
{name:"Blankie Multicolor Knitting Yarn",weight:"Super Bulky",fibre:"Polyester",blend:"100% Polyester",price:135,shades:29,img:"https://knittinghappiness.com/cdn/shop/products/BLM001.jpg?width=900"},
{name:"Giggles Knitting Yarn",weight:"Fine",fibre:"Acrylic",blend:"100% Acrylic",price:65,shades:40,img:"assets/yarn-placeholder.svg"},
{name:"Taj Mahal Merino Yarn",weight:"Light",fibre:"Merino Wool",blend:"100% Merino Wool",price:300,shades:33,img:"assets/yarn-placeholder.svg"},
{name:"Rosella Knitting Yarn",weight:"Medium",fibre:"Blend",blend:"61% Cotton, 39% Acrylic",price:155,shades:12,img:"assets/yarn-placeholder.svg"},
{name:"STARLITE Knitting Yarn",weight:"Medium",fibre:"Acrylic",blend:"99% Anti Pill Acrylic, 1% Metal",price:140,shades:17,img:"assets/yarn-placeholder.svg"},
{name:"Super Stitch Quick Knit Yarn",weight:"Jumbo",fibre:"Polyester",blend:"100% Polyester",price:340,shades:13,img:"assets/yarn-placeholder.svg"},
{name:"Baby Pearl Knitting Yarn",weight:"Super Fine",fibre:"Acrylic",blend:"100% Acrylic",price:40,shades:20,img:"assets/yarn-placeholder.svg"},
{name:"Rangoli Arte Knitting Yarn",weight:"Medium",fibre:"Acrylic",blend:"100% Acrylic",price:130,shades:11,img:"assets/yarn-placeholder.svg"},
{name:"Plush Luxurious Chenille · Pack of 2",weight:"Bulky",fibre:"Polyester",blend:"100% Polyester · 2 × 100 g",price:270,shades:22,img:"assets/yarn-placeholder.svg"}
];
let fibre="All",weight="All",cart=[];
const grid=document.getElementById("product-grid");
function render(){
 let list=products.filter(p=>(fibre==="All"||p.fibre===fibre)&&(weight==="All"||p.weight===weight)&&p.name.toLowerCase().includes(document.getElementById("search").value.toLowerCase()));
 const sort=document.getElementById("sort").value;if(sort==="low")list.sort((a,b)=>a.price-b.price);if(sort==="high")list.sort((a,b)=>b.price-a.price);if(sort==="az")list.sort((a,b)=>a.name.localeCompare(b.name));
 grid.innerHTML=list.length?list.map((p)=>{const i=products.indexOf(p);return `<article class="product-card"><div class="product-image"><img loading="lazy" src="${p.img}" alt="${p.name}" onerror="this.onerror=null;this.src='assets/goknottiness-mark.webp';this.style.mixBlendMode='normal';this.style.padding='48px'">${p.tag?`<span class="product-tag">${p.tag}</span>`:""}</div><div class="product-info"><div class="product-meta"><span>${p.weight}</span><span>${p.shades} shades</span></div><h3>${p.name}</h3><p class="product-fibre">${p.blend}</p><div class="product-bottom"><span class="price">₹${p.price}</span><button class="add-button" data-add="${i}">Add to bag +</button></div><div class="shade-line">Explore available shade options in store</div></div></article>`}).join(""):`<div class="empty-state">No yarns match those filters. Try another fibre or weight.</div>`;
}
document.querySelectorAll("[data-fibre]").forEach(b=>b.addEventListener("click",()=>{fibre=b.dataset.fibre;document.querySelectorAll("[data-fibre]").forEach(x=>x.classList.toggle("active",x===b));render()}));
document.getElementById("weight").addEventListener("change",e=>{weight=e.target.value;render()});
document.getElementById("search").addEventListener("input",render);document.getElementById("sort").addEventListener("change",render);
document.querySelectorAll("[data-filter-link]").forEach(a=>a.addEventListener("click",()=>{fibre=a.dataset.filterLink;document.querySelectorAll("[data-fibre]").forEach(x=>x.classList.toggle("active",x.dataset.fibre===fibre));render()}));
document.querySelectorAll("[data-weight-link]").forEach(a=>a.addEventListener("click",()=>{weight=a.dataset.weightLink;document.getElementById("weight").value=weight;render()}));
grid.addEventListener("click",e=>{const b=e.target.closest("[data-add]");if(!b)return;cart.push(products[+b.dataset.add]);updateCart();openCart()});
const drawer=document.getElementById("cart-drawer"),shade=document.getElementById("drawer-shade");
function openCart(){drawer.classList.add("open");shade.classList.add("open");drawer.setAttribute("aria-hidden","false")}
function closeCart(){drawer.classList.remove("open");shade.classList.remove("open");drawer.setAttribute("aria-hidden","true")}
document.getElementById("cart-open").onclick=openCart;document.getElementById("cart-close").onclick=closeCart;shade.onclick=closeCart;
function updateCart(){document.getElementById("cart-count").textContent=cart.length;document.getElementById("cart-total").textContent="₹"+cart.reduce((s,p)=>s+p.price,0);document.getElementById("cart-items").innerHTML=cart.length?cart.map((p,i)=>`<div class="cart-row"><span>${p.name}<br><small>₹${p.price}</small></span><button data-remove="${i}">Remove</button></div>`).join(""):"<p>Your bag is waiting for its first ball of yarn.</p>"}
document.getElementById("cart-items").addEventListener("click",e=>{const b=e.target.closest("[data-remove]");if(b){cart.splice(+b.dataset.remove,1);updateCart()}});
document.getElementById("whatsapp-order").onclick=()=>{if(!cart.length){alert("Your bag is empty.");return}const msg="Hello Goknottiness! I'd like to enquire about:%0A"+cart.map(p=>"- "+p.name+" (₹"+p.price+")").join("%0A")+"%0APlease confirm shade availability and final price.";window.open("https://wa.me/918548091019?text="+msg,"_blank")};
document.querySelector(".menu-toggle").onclick=()=>{const nav=document.querySelector(".main-nav");const isOpen=nav.classList.toggle("open");document.querySelector(".menu-toggle").setAttribute("aria-expanded",String(isOpen));document.querySelector(".menu-toggle").setAttribute("aria-label",isOpen?"Close menu":"Open menu")};
render();

const palette=["#d7a4a0","#e7c65d","#6d8d79","#274d61","#d18b54","#b8a6c9","#e5ded0","#8c494a"];
let round=0,score=0,target=null,started=false;
function nextGame(){if(!started){started=true;round=0;score=0}if(round>=5){document.getElementById("game-feedback").textContent=`You matched ${score} of 5 shades. Thanks for playing!`;document.getElementById("next-round").textContent="Play again ↗";started=false;document.getElementById("game-options").innerHTML="";return}
round++;target=palette[Math.floor(Math.random()*palette.length)];document.getElementById("game-round").textContent=`ROUND ${round} / 5`;document.getElementById("target-swatch").style.background=target;let opts=[target];while(opts.length<4){let c=palette[Math.floor(Math.random()*palette.length)];if(!opts.includes(c))opts.push(c)}opts.sort(()=>Math.random()-.5);document.getElementById("game-options").innerHTML=opts.map(c=>`<button class="swatch" style="background:${c}" data-colour="${c}" aria-label="Choose shade"></button>`).join("");document.getElementById("game-feedback").textContent="Choose the matching shade.";document.getElementById("next-round").textContent="Next round ↗"}
document.getElementById("next-round").onclick=nextGame;
document.getElementById("game-options").onclick=e=>{const b=e.target.closest("[data-colour]");if(!b||b.disabled)return;document.querySelectorAll(".swatch").forEach(x=>x.disabled=true);if(b.dataset.colour===target){score++;document.getElementById("game-feedback").textContent="That's a match!";}else document.getElementById("game-feedback").textContent="Not quite — keep going.";document.getElementById("next-round").textContent=round===5?"See score ↗":"Next round ↗";};
