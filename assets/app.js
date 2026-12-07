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
/* Shade codes and names transcribed from the corresponding Knitting Happiness product pages, 2026-12-07. These are manufacturer-listed variants, NOT verified store inventory. */
const VERIFIED_SHADE_CATALOGUE={"0":[["DSR001","Lilac"],["DSR002","Beige"],["DSR003","Jet Black"],["DSR004","Cream"],["DSR005","Aqua"],["DSR006","Bright Red"],["DSR007","White"],["DSR008","Sky Blue"],["DSR009","Witch Purple"],["DSR010","Pinky Peach"],["DSR011","Melange Grey"],["DSR012","Yellow Pop"],["DSR013","Corn Field"],["DSR014","Charcoal"],["DSR015","Rain Forest"],["DSR017","Light Coral"],["DSR018","Celery"],["DSR019","Dark Olive"],["DSR021","Dark Beige"],["DSR022","Wood Brown"],["DSR023","Cappucino"],["DSR024","Sulphur Spring"],["DSR025","Pear Green"],["DSR028","Tiffany Blue"],["DSR029","Purple Glaze"],["DSR030","Wheat"],["DSR031","Rust"],["DSR032","Azure Blue"],["DSR033","Turkish Tile"],["DSR035","Neon Orange"],["DSR036","Poppy Fuchsia"],["DSR037","Flamingo"],["DSR038","Peach Blush"],["DSR039","Milano Red"],["DSR040","Uniform Navy"],["DSR041","Rouge"],["DSR042","Dandelion"],["DSR043","Zucchini"],["DSR044","Rice Cake"],["DSR045","Chocolate"],["DSR046","Cream Wave"],["DSR047","Green Ochre"],["DSR048","Green Grey Mist"],["DSR049","Mauve Jazz"],["DSR050","Glacier Grey"],["DSR051","Light Yellow"],["DSR052","Peanut"],["DSR053","Velvet Maroon"],["DSR054","Purple Grey"],["DSR055","Purple Jam"],["DSR056","Teal Blue"],["DSR057","Deep Sea Green"],["DSR058","Navy Blue"],["DSR059","Parrot Green"],["DSR060","Midnight Blue"]],"1":[["OLV001","Melange Grey"],["OLV002","Sky Blue"],["OLV003","Beige"],["OLV004","Navy"],["OLV005","White"],["OLV006","Jet Black"],["OLV007","Royal Blue"],["OLV008","Tomato Red"],["OLV009","Baby Pink"],["OLV010","Charcoal Grey"],["OLV011","Cream"],["OLV012","Crimson"],["OLV013","Dull Azure"],["OLV014","Chocolate"],["OLV015","Sun Yellow"],["OLV016","Light Green"],["OLV017","Dark Green"],["OLV018","Witch Purple"],["OLV019","Deep Green"],["OLV020","Butter"],["OLV021","Cold Purple"],["OLV022","Aqua"],["OLV023","Lemon"],["OLV024","Medium Turquoise"],["OLV025","Magenta"],["OLV026","Pink Pop"],["OLV027","Slate Grey"],["OLV028","Golden Olive"],["OLV029","Green Oasis"],["OLV030","Green Teal"],["OLV031","Scotch Mist"],["OLV032","Rust"],["OLV033","Azure Blue"],["OLV034","Teal"],["OLV035","Living Coral"],["OLV036","Orange"],["OLV037","Poppy Fuchsia"],["OLV038","Flamingo"],["OLV039","Peach Blush"],["OLV040","Lavender"],["OLV041","Pacific Blue"],["OLV042","Persian Green"],["OLV043","Turtle Green"],["OLV044","Brown Bramble"],["OLV045","Cadet Bluish Green"],["OLV046","Shadow Green"],["OLV047","Old Dusky Lavender"],["OLV048","Dusky Rosewood"],["OLV049","Parsley"],["OLV050","Royal Azure"],["OLV051","Dark Shadow Green"],["OLV052","Bright Red"],["OLV053","Faded Pink"],["OLV054","Raspberry Rose"],["OLV055","Old Dusky Lilac"],["OLV056","Pearl Lilac"],["OLV057","Stone"],["OLV058","Spectra Green"],["OLV059","Spring Rain"],["OLV060","Dark Fern"],["OLV061","Faded Red"],["OLV062","Kiwi Green"]],"2":[["COD001","White"],["COD002","Off White"],["COD003","Stonewall"],["COD004","Heathered Grey"],["COD005","Greenish Grey"],["COD006","Dove Grey"],["COD007","Squirrel Brown"],["COD008","Dark Olive"],["COD009","Jet Black"],["COD010","Midnight Blue"],["COD011","Witch Purple"],["COD013","French Rose"],["COD014","Wild Watermelon"],["COD015","Rose Bud"],["COD016","Baby Pink"],["COD017","Spring Rain"],["COD018","Ocean Green"],["COD019","Pale Spring Rain"],["COD020","Blue Chill"],["COD021","Seagull"],["COD022","Heathered Blue"],["COD023","Amethyst Smoke"],["COD024","Salmon"],["COD025","Light Cinnabar"],["COD026","Tangy Orange"],["COD027","Sterling Red"],["COD028","Dark Red"],["COD029","Saddle Brown"],["COD031","Celery"],["COD032","Glass Cream"],["COD033","Lemon"],["COD034","Bright Yellow"],["COD035","Rouge"],["COD036","Charcoal Grey"],["COD037","Dark Grey"],["COD038","Medium Grey"],["COD039","Light Grey"],["COD040","Light Glass Cream"],["COD041","Cotton Seed"],["COD042","Winter Hazel"],["COD043","Vanilla Peach"],["COD044","Sun Yellow"],["COD045","Golden Brown"],["COD046","Bronze Olive"],["COD047","Old Brick"],["COD048","Deep Chocolate"],["COD049","Lime"],["COD050","Dusty Green"],["COD051","Forest Sage"],["COD052","Lemon Ginger"],["COD053","Shamrock Green"],["COD054","Zucchini"],["COD055","Dark Palm Green"],["COD056","Green Jewel"],["COD057","Pacific Blue"],["COD058","Azure Blue"],["COD059","French Blue"],["COD060","Fountain Blue"],["COD061","Water Leaf"],["COD062","Pink Rose"],["COD063","Poppy Pink"],["COD064","Dark Amethyst"],["COD065","Arctic Mist"],["COD066","Bluebell Sky"],["COD067","Ocean Breeze"],["COD068","Navy Blue"],["COD069","Royal Blue"],["COD070","Royal Amethyst"],["COD072","Purple"],["COD073","Purple Passion"],["COD074","Lavender Bloom"],["COD075","Light Lavender"],["COD076","Lavender"],["COD077","Dark Lavender"],["COD078","Soft Violet"],["COD079","Pink Fuchsia"],["COD080","Cerise"],["COD081","Magenta Pink"],["COD082","Rosewood Blush"],["COD083","Baby Pink"],["COD084","Blush Cream"],["COD085","Dusty Rose"],["COD086","Dark Navy Blue"],["COD087","Sky Blue"],["COD088","Dusty Teal"],["COD090","Bright Green"],["COD091","Olive Green"],["COD092","Dark Olive Green"],["COD093","Lime Green"],["COD094","Apple Green"],["COD095","Pastel Yellow"],["COD096","Bright Orange"],["COD097","Burnt Orange"],["COD098","Marigold"],["COD099","Coral Red"],["COD100","Bright Red"],["COD101","Wine"],["COD102","Dusty Mauve"],["COD103","Taupe Grey"],["COD104","Sand"],["COD105","Ice Mint"]],"3":[["CCY001","Jet Black"],["CCY002","Corn Yellow"],["CCY003","Royal Ivory"],["CCY004","Cream"],["CCY006","White"],["CCY007","Earth Brown"],["CCY008","Roman Coffee"],["CCY009","Old Rose Red"],["CCY010","Crimson"],["CCY011","Dark Red"],["CCY012","Tomato Red"],["CCY013","Mustard"],["CCY014","Bright Yellow"],["CCY016","Glass Cream"],["CCY017","Spring Rain"],["CCY018","Slime Green"],["CCY019","Dark Spring Green"],["CCY020","Dark Green"],["CCY021","Army Green"],["CCY022","French Blue"],["CCY023","Skyway"],["CCY024","Cold Purple"],["CCY025","Water Lily"],["CCY026","Lavender"],["CCY027","Baby Pink"],["CCY028","Vanilla Peach"]],"4":[["PIC003","Sour Dough"],["PIC004","Blue Mist"],["PIC005","Heather Grey"],["PIC007","Coal Mine"],["PIC010","Roman Coffee"],["PIC011","Deep Chocolate"],["PIC014","Maroon"],["PIC015","Sterling Red"],["PIC016","Chestnut"],["PIC017","Bright Sun"],["PIC018","Ochre Yellow"],["PIC019","Tangerine Yellow"],["PIC024","Smoke Olive"],["PIC025","Shadow Green"],["PIC026","Army Green"],["PIC031","Blue Chill"],["PIC033","Tiffany Blue"],["PIC037","Orchid Pink"],["PIC041","Cold Purple"],["PIC042","Witch Purple"]],"5":[["BLK001","BLK001"],["BLK002","BLK002"],["BLK003","BLK003"],["BLK004","BLK004"],["BLK005","BLK005"],["BLK006","BLK006"],["BLK007","BLK007"],["BLK008","BLK008"],["BLK009","BLK009"],["BLK010","BLK010"],["BLK011","BLK011"],["BLK012","BLK012"],["BLK013","BLK013"],["BLK014","BLK014"],["BLK015","BLK015"],["BLK016","BLK016"],["BLK017","BLK017"],["BLK018","BLK018"],["BLK019","BLK019"],["BLK020","BLK020"],["BLK021","BLK021"],["BLK022","BLK022"],["BLK023","BLK023"],["BLK024","BLK024"],["BLK025","BLK025"],["BLK026","BLK026"],["BLK027","BLK027"],["BLK028","BLK028"],["BLK029","BLK029"],["BLK030","BLK030"],["BLK031","BLK031"],["BLK032","BLK032"],["BLK033","BLK033"],["BLK034","BLK034"],["BLK035","BLK035"],["BLK036","BLK036"],["BLK037","BLK037"],["BLK038","BLK038"],["BLK039","BLK039"],["BLK041","BLK041"],["BLK042","BLK042"],["BLK043","BLK043"],["BLK044","BLK044"],["BLK045","BLK045"],["BLK046","BLK046"],["BLK047","BLK047"],["BLK048","BLK048"],["BLK049","BLK049"],["BLK050","BLK050"],["BLK051","BLK051"]],"6":[["BLM001","BLM001"],["BLM002","BLM002"],["BLM003","BLM003"],["BLM004","BLM004"],["BLM005","BLM005"],["BLM006","BLM006"],["BLM007","BLM007"],["BLM008","BLM008"],["BLM009","BLM009"],["BLM010","BLM010"],["BLM011","BLM011"],["BLM012","BLM012"],["BLM013","BLM013"],["BLM014","BLM014"],["BLM015","BLM015"],["BLM016","BLM016"],["BLM017","BLM017"],["BLM018","BLM018"],["BLM021","BLM021"],["BLM022","BLM022"],["BLM023","BLM023"],["BLM024","BLM024"],["BLM025","BLM025"],["BLM026","BLM026"],["BLM027","BLM027"],["BLM029","BLM029"],["BLM030","BLM030"],["BLM035","BLM035"]],"7":[["PSH001","Bright White"],["PSH002","Glass Cream"],["PSH003","Jet Black"],["PSH004","Sour Dough"],["PSH005","Baby Pink"],["PSH006","Bubble Gum"],["PSH007","Sun Yellow"],["PSH008","Dark Beige"],["PSH009","Water Leaf"],["PSH010","Little Boy Blue"],["PSH011","Grey Goose"],["PSH012","Sterling Red"],["PSH013","Nile Blue"],["PSH014","Chambray"],["PSH016","Military Green"],["PSH017","Lime"],["PSH018","Spring Bud"],["PSH019","Baby Blue"],["PSH020","Green Teal"],["PSH021","Blue Teal"],["PSH023","Sweet Corn"],["PSH024","Baby Purple"],["PSH025","Purple Bush"],["PSH026","Bright Orchid"],["PSH027","Light Salmon"]],"9":[["PTT1416","Blissful"],["PTT1424","Thundering Blue"],["PTT1427","Electro Pink"],["PTT1430","Blue Waves"],["PTT1433","Pink Dawn"],["PTT1434","Ocean"],["PTT1912","Espresso"],["PTT1913","Mermaid"],["PTT1917","Carnival"],["PTT1918","Jurassic"],["PTT1919","Pink Dew"],["PTT1920","Bright Day"],["PTT2526","Energetic"],["PTT2541","Peacock"],["PTT2542","Fudge"],["PTT5013","Sunset"],["PTT5174","Violet Wave"],["PTT5194","Night Sky"],["PTT5221","Classy"],["PTT5245","Autumn Vibe"],["FXT6846","Mountain Mist"],["FXT6847","Gunsmoke"],["FXT6848","Fire Bush"],["FXT6849","Spring Valley"],["FXT6850","Turbo"],["FXT6851","Marigold"],["FXT6852","Space Shuttle"],["FXT6853","Paradise"],["FXT6854","Abstract"],["FXT6855","Thunderbird"],["FXT6856","Hurricane"],["FXT6857","Pacific"],["FXT6858","Sunview"],["FXT6859","Evening Blaze"]],"10":[["SUB002","Ocean"],["SUB003","Volcano"],["SUB007","Bloom"],["SUB008","Pink Galaxy"],["SUB010","Sky Dive"],["SUB013","Carnival"],["SUB014","Violet Stream"],["SUB015","Raspberry"],["SUB016","Island"],["SUB017","Iceberg"],["SUB018","Blossom"],["SUB020","Morning Glory"],["SUB021","Candy Floss"]],"11":[["SST003","Black"],["SST028","Purple Taupe"],["SST029","Winter Purple"],["SST030","Fern Green"],["SST032","Dark Sandal"],["SST034","Roman Coffee"],["SST035","Hazel Brown"],["SST036","Dusky Pink"],["SST038","Silver Grey"],["SST041","Deepa Teal"],["SST042","Marigold"],["SST043","Regal Blue"],["SST044","Dark Red"],["SST046","Parsley"],["SST047","Deep Teal"],["SST048","Coconut Cream"],["SST049","Cloud Blue"]]};
const MORE_SHADES=[[["DSR007","White"],["DSR004","Cream"],["DSR012","Yellow Pop"],["DSR025","Pear Green"],["DSR056","Teal Blue"],["DSR058","Navy Blue"]],[["OLV001","Melange Grey"],["OLV005","White"],["OLV009","Baby Pink"],["OLV018","Witch Purple"]],[["COD001","White"],["COD014","Wild Watermelon"],["COD060","Fountain Blue"]],[["CCY013","Mustard"],["CCY022","French Blue"],["CCY026","Lavender"]],[["PIC004","Blue Mist"],["PIC037","Orchid Pink"]],[],[],[],[["SPT001","Shade 001"],["SPT002","Shade 002"],["SPT003","Shade 003"],["SPT004","Shade 004"],["SPT005","Shade 005"],["SPT006","Shade 006"],["SPT007","Shade 007"],["SPT008","Shade 008"],["SPT009","Shade 009"],["SPT010","Shade 010"],["SPT011","Shade 011"],["SPT012","Shade 012"],["SPT013","Shade 013"],["SPT014","Shade 014"],["SPT015","Shade 015"],["SPT016","Shade 016"],["SPT017","Shade 017"],["SPT018","Shade 018"],["SPT019","Shade 019"],["SPT020","Shade 020"],["SPT021","Shade 021"],["SPT022","Shade 022"],["SPT023","Shade 023"],["SPT024","Shade 024"],["SPT025","Shade 025"],["SPT026","Shade 026"],["SPT027","Shade 027"],["SPT028","Shade 028"],["SPT029","Shade 029"],["SPT030","Shade 030"],["SPT031","Shade 031"],["SPT032","Shade 032"],["SPT033","Shade 033"],["SPT034","Shade 034"],["SPT035","Shade 035"]],[["PTT1427","Electro Pink"],["PTT1913","Mermaid"],["PTT1424","Thundering Blue"]],[["SUB002","Ocean"],["SUB003","Volcano"],["SUB021","Candy Floss"]],[],[],[],[],[],[]];
P.forEach((p,i)=>{
 const source=VERIFIED_SHADE_CATALOGUE[i];
 const base=[...p.variants.map(v=>[v[0],v[1]]),...(MORE_SHADES[i]||[])];
 const byCode=new Map((source||base).map(s=>[s[0],s]));
 for(const s of base)if(!byCode.has(s[0]))byCode.set(s[0],s);
 p.colors=[...byCode.values()];
});
const WEIGHTS=[2,3,4,5,6,7].map(n=>[n+" ply","Explore yarns",n]);
const FIBRES=["All","Acrylic","Cotton","Polyester","Blend"];

/* ---------- code-matched manufacturer photographs ---------- */
/* Every selected shade gets its own photo candidates. Never display a different shade as a substitute.
   Ganga's Shopify gallery uses several file naming conventions, so missing images are shown honestly. */
const PHOTO_ROOT="https://knittinghappiness.com/cdn/shop/";
const verifiedPhoto=(p,code)=>p.variants.find(v=>v[0]===code)?.[2]||"";
function photoCandidates(p,code){
 if(!code)return[];
 const candidates=[];
 const known=verifiedPhoto(p,code);
 if(known)candidates.push(known);
 /* Only these 12 products have a verified Knitting Happiness source page. */
 if(!p.source||p.id>11)return candidates;
 const suffixes=[code+".jpg"];
 const dirs=(p.id===0||p.id===1||p.id===2||p.id===5||p.id===6||p.id===8||p.id===9)?["products","files"]:["files","products"];
 switch(p.id){
  case 2:suffixes.push(code+"s.jpg",code+"S.jpg");break;
  case 4:suffixes.push(code+"_New_tag_2000x2000.jpg");break;
  case 6:suffixes.unshift(code+"_1000x1000.jpg");break;
  case 8:{const shadeNumber=Number(code.slice(3));if(/^SPT\\d{3}$/.test(code)&&shadeNumber>=1&&shadeNumber<=35){const v=shadeNumber<=4?1753603628:shadeNumber<=9?1753603629:shadeNumber<=15?1753603630:shadeNumber<=21?1753603631:shadeNumber<=27?1753603632:shadeNumber<=33?1753603633:1753603634;candidates.push(PHOTO_ROOT+"products/"+code+"_1001x1001.jpg?v="+v+"&width=900")}suffixes.push(code+"_1001x1001.jpg",code+"_1000x1000.jpg");break;}
  case 9:
   suffixes.unshift(code+"_1.jpg",code+"_1_1000x1000.jpg");
   if(code.startsWith("PTT"))suffixes.push(code.toLowerCase()+"_1.jpg");
   if(code.startsWith("FXT"))suffixes.push(code+"s.jpg");
   break;
  case 11:suffixes.unshift(code+"w.jpg");break;
 }
 suffixes.push(code+"_1000x1000.jpg");
 /* Priority is by file convention, then Shopify CDN directory. */
 for(const stem of [...new Set(suffixes)])for(const dir of dirs)candidates.push(PHOTO_ROOT+dir+"/"+stem+"?width=900");
 return [...new Set(candidates)];
}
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
let cart=[];try{cart=JSON.parse(localStorage.getItem("gk-cart-v3")||"[]").filter(l=>P[l.id])}catch(e){}
const save=()=>{try{localStorage.setItem("gk-cart-v3",JSON.stringify(cart))}catch(e){}};

/* ---------- cards ---------- */
function card(p){
 const type=[p.fibre,p.weight,p.colors.length?`${p.colors.length} shades`:""].filter(Boolean).join(" · ")||"Yarn";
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
 const code=qv.shade;
 $("#qv-art").innerHTML=art(p,code);
 setPhotoNote(code?shadeName(p,code)+" — loading shade photograph":"No verified manufacturer photograph");
}
function renderShadeGallery(p){
 const gallery=$("#qv-shade-gallery");if(!gallery)return;
 const query=(qv.photoQuery||"").trim().toLowerCase();
 const matching=p.colors.filter(v=>(v[0]+" "+v[1]).toLowerCase().includes(query));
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
 qv={id,n:1,shade:p.variants[0]?.[0]||p.colors[0]?.[0]||null,photoQuery:"",photoLimit:18};
 $("#qv-meta").textContent=[p.fibre,p.weight].filter(Boolean).join(" · ")||"Yarn";
 $("#qv-title").textContent=p.name;
 $("#qv-price").innerHTML='<small>MRP</small> '+inr(p.price);
 const detail=[p.blend,p.grams?p.grams+" g":null,p.metres?p.metres+" m":null,p.hook?"Crochet hook "+p.hook+" mm":null,p.knit?"Knitting needle "+p.knit+" mm":null].filter(Boolean);
 $("#qv-blend").innerHTML=detail.map(v=>'<span class="qv-spec">'+esc(v)+'</span>').join("")||"Product details confirmed on request";
 const shadeBox=$("#qv-shades");
 shadeBox.innerHTML=p.colors.length?'<label for="qv-shade-select">Manufacturer shades ('+p.colors.length+')</label>'+(p.colors.length>15?'<input id="qv-shade-search" type="search" placeholder="Search shade code or name" autocomplete="off" aria-label="Search manufacturer shades">':'')+'<select id="qv-shade-select">'+p.colors.map(v=>'<option value="'+esc(v[0])+'">'+esc(v[0]+" · "+v[1])+'</option>').join("")+'</select>':
 '<p class="shade-help">Shade and colour options confirmed on WhatsApp.</p>';
 shadeBox.insertAdjacentHTML("beforeend",'<p id="qv-photo-note" class="qv-photo-note" aria-live="polite"></p>');
 if(p.colors.length){
 shadeBox.insertAdjacentHTML("beforeend",'<p class="qv-gallery-heading">Browse colour photographs</p><div class="qv-shade-gallery" id="qv-shade-gallery" role="group" aria-label="Shade photos"></div><button id="qv-shade-more" class="qv-shade-more" type="button">Show more colours</button>');
 const select=$("#qv-shade-select");if(select)select.value=qv.shade;
 renderShadeGallery(p);
}
 showQVPhoto(p);
 $("#qv-qty").textContent=1;openOv("#qv","#qv-close");
}
$("#qv-shades").addEventListener("input",e=>{
 if(e.target.id!=="qv-shade-search")return;
 const p=P[qv.id],needle=e.target.value.trim().toLowerCase();qv.photoQuery=needle;qv.photoLimit=18;
 const matches=p.colors.filter(v=>(v[0]+" "+v[1]).toLowerCase().includes(needle));
 const sel=$("#qv-shade-select");if(!sel)return;
 sel.innerHTML=matches.length?matches.map(v=>'<option value="'+esc(v[0])+'">'+esc(v[0]+" · "+v[1])+'</option>').join(""):'<option value="">No matching shades</option>';
 if(matches.length){qv.shade=sel.value;showQVPhoto(p)}renderShadeGallery(p);
});
$("#qv-shades").addEventListener("change",e=>{
 if(e.target.id!=="qv-shade-select")return;
 qv.shade=e.target.value;showQVPhoto(P[qv.id]);renderShadeGallery(P[qv.id]);
});
$("#qv-shades").addEventListener("click",e=>{
 if(e.target.closest("#qv-shade-more")){qv.photoLimit+=18;renderShadeGallery(P[qv.id]);return}
 const b=e.target.closest("[data-photo-code]");if(!b)return;
 qv.shade=b.dataset.photoCode;const sel=$("#qv-shade-select");if(sel)sel.value=qv.shade;
 showQVPhoto(P[qv.id]);renderShadeGallery(P[qv.id]);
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
