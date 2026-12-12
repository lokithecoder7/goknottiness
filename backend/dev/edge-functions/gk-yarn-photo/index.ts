/* Public GoKnottiness shade-image resolver.
   Fetches exact-code Shopify metadata from trusted yarn sellers. No product photos are copied.
   Only a verified exact SKU match can be redirected to a supplier's photograph. */
const sources = [
  "https://pradhanembroiderystores.in",
  "https://knittinghappiness.com",
  "https://yarnbasket.in",
  "https://yarnwonders.com",
  "https://www.woolcraftstore.com",
];
const memory = new Map<string, { url: string | null; expires: number }>();
const maxEntries = 1200;
const photoHosts = new Set([
  "cdn.shopify.com",
  "shopify.com",
  "pradhanembroiderystores.in",
  "www.pradhanembroiderystores.in",
  "knittinghappiness.com",
  "www.knittinghappiness.com",
  "yarnbasket.in",
  "www.yarnbasket.in",
  "yarnwonders.com",
  "www.yarnwonders.com",
  "woolcraftstore.com",
  "www.woolcraftstore.com",
]);
const namePaths: Record<string,string> = {
  desire:"desire-knitting-yarn",
  olivia:"olivia-double-knit-yarn",
  "cotton delight":"cotton-delight-knitting-yarn",
  "cotton candy":"cotton-candy",
  "picnic (50 g)":"picnic",
  "blankie basic":"blankie-speckled-blanket-yarn",
  "blankie multi":"blankie-multicolor-knitting-yarn",
  plush:"plush-luxurious-chenille-yarn-pack-of-2-balls-100-g-2-200-g",
  spectrum:"spectrum-knitting-yarn",
  crypto:"crypto-knitting-yarn",
  "summer bloom":"summer-bloom",
  "super stitch":"new-super-stitch-quick-knit-yarn",
};
function safeImage(value: unknown): string | null {
  const candidate = typeof value==="string" ? value :
    value && typeof value==="object" ?
      (value as Record<string,unknown>).src ?? (value as Record<string,unknown>).url :
      null;
  if(typeof candidate!=="string"||!candidate.trim())return null;
  try {
    const u=new URL(candidate.startsWith("//")?"https:"+candidate:candidate);
    if(u.protocol!=="https:"||!photoHosts.has(u.hostname.toLowerCase()))return null;
    return u.href;
  }catch{return null;}
}
function matchCode(input: unknown, sku: string): boolean {
  if(typeof input!=="string")return false;
  return new RegExp("(^|[^A-Z0-9])"+sku+"(?=$|[^A-Z0-9])","i").test(input);
}
function imageFromProduct(product: any, sku: string): string|null {
  if(!product||typeof product!=="object")return null;
  const variants=Array.isArray(product.variants)?product.variants:[];
  const found=variants.find((v:any)=>matchCode(v?.sku,sku)||matchCode(v?.title,sku)||matchCode(v?.public_title,sku));
  if(found){
    const vImage=safeImage(found.featured_image)||safeImage(found.image);
    if(vImage)return vImage;
  }
  const images=Array.isArray(product.images)?product.images:[];
  const media=Array.isArray(product.media)?product.media:[];
  for(const item of [...media,...images]){
    // Shopify's product.images array commonly contains URL strings, not objects.
    // Check those exact-code filenames too; never use a generic product thumbnail.
    const urlOrFilename=typeof item==="string"?item:item?.filename??item?.src??item?.url;
    if(matchCode(item?.alt,sku)||matchCode(urlOrFilename,sku)){
      const url=safeImage(item);if(url)return url;
    }
  }
  const wholeProduct=matchCode(product.title,sku)||matchCode(product.handle,sku);
  // A single-shade product's featured image is appropriate; a multi-shade
  // product's generic first image is never substituted for an unmatched shade.
  if(wholeProduct){
    const main=safeImage(product.featured_image)||safeImage(product.image)||safeImage(images[0]);
    if(main)return main;
  }
  return null;
}
const upstreamCache=new Map<string,{value:Promise<any|null>,expires:number}>();
async function jsonAt(url: string): Promise<any|null> {
  const old=upstreamCache.get(url);
  if(old&&old.expires>Date.now())return old.value;
  if(upstreamCache.size>180)upstreamCache.clear();
  const value=(async()=>{
    try{
      const res=await fetch(url,{
        headers:{"Accept":"application/json"},
        redirect:"follow",
        signal:AbortSignal.timeout(5500),
      });
      if(!res.ok||Number(res.headers.get("content-length")||0)>950000)return null;
      return await res.json();
    }catch{return null;}
  })();
  upstreamCache.set(url,{value,expires:Date.now()+10*60*1000});
  return value;
}
// Shopify storefronts can provide an exact photo through Open Graph even
// when their public product JSON endpoint is unavailable.
async function openGraphImage(url:string,sku:string):Promise<string|null>{
 try{
  const res=await fetch(url,{headers:{"Accept":"text/html"},signal:AbortSignal.timeout(6500)});
  if(!res.ok||Number(res.headers.get("content-length")||0)>1250000)return null;
  // A missing shade may redirect to a collection page with an unrelated OG photo.
  // Require the product-page path and explicit SKU to agree before accepting it.
  const wanted=new URL(url),actual=new URL(res.url);
  if(actual.pathname.replace(/\/$/,"")!==wanted.pathname.replace(/\/$/,""))return null;
  const html=await res.text();
  if(!matchCode(html,sku))return null;
  for(const tag of html.match(/<meta\b[^>]*>/gi)||[]){
   if(!/property\s*=\s*["']og:image(?::secure_url)?["']/i.test(tag))continue;
   const content=tag.match(/content\s*=\s*(["'])(.*?)\1/i)?.[2];
   if(content){
    const exact=safeImage(content.replace(/&amp;/g,"&"));
    if(exact)return exact;
   }
  }
 }catch{}
 return null;
}
function slug(value:string):string {
  return value.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/(^-|-$)/g,"").slice(0,80);
}
async function exactLookup(sku:string, name:string, shade:string): Promise<string|null> {
  // Prefer the product the shop owner referenced. DSR064 produces
  // /products/desire-dsr064-crimson-velvet.js, not a guessed CDN filename.
  if(/^DSR\d{3}$/.test(sku)&&shade){
    const handle="desire-"+sku.toLowerCase()+"-"+slug(shade);
    const exactPage=sources[0]+"/products/"+handle;
    const p=await jsonAt(exactPage+".js");
    const img=imageFromProduct(p,sku);if(img)return img;
    const og=await openGraphImage(exactPage,sku);if(og)return og;
  }
  // The manufacturer's product has many shade variants and often provides a
  // featured_image per exact SKU. The variant match prevents wrong-colour photos.
  const cataloguePath=namePaths[name.toLowerCase()];
  if(cataloguePath){
    const p=await jsonAt(sources[1]+"/products/"+cataloguePath+".js");
    const img=imageFromProduct(p,sku);if(img)return img;
  }
  if(/^DSR\d{3}$/.test(sku)){
    const p=await jsonAt(sources[2]+"/products/ganga-desire-yarn.js");
    const img=imageFromProduct(p,sku);if(img)return img;
  }
  // Search trusted sources concurrently, preserving exact-SKU matching.
  // Return the first verified image instead of waiting for a slow supplier.
  const searches=sources.map(async base=>{
    const url=new URL(base+"/search/suggest.json");
    url.searchParams.set("q",sku);
    url.searchParams.set("resources[type]","product");
    url.searchParams.set("resources[limit]","10");
    const search=await jsonAt(url.href);
    const hits=search?.resources?.results?.products;
    if(Array.isArray(hits)){
      for(const p of hits){
        if(!matchCode(p?.title,sku)&&!matchCode(p?.handle,sku))continue;
        const img=imageFromProduct(p,sku)||safeImage(p.image)||safeImage(p.featured_image);
        if(img)return img;
        const path=typeof p.url==="string"?p.url:null;
        if(path&&path.startsWith("/products/")&&!path.includes("..")){
          const details=await jsonAt(base+path.replace(/\?.*$/,"")+".js");
          const detailed=imageFromProduct(details,sku);if(detailed)return detailed;
        }
      }
    }
    throw new Error("No exact image");
  });
  try{return await Promise.any(searches);}catch{return null;}
}
Deno.serve(async(req:Request)=>{
  const u=new URL(req.url),sku=(u.searchParams.get("sku")||"").trim().toUpperCase();
  const name=(u.searchParams.get("name")||"").trim().slice(0,70);
  const shade=(u.searchParams.get("shade")||"").trim().slice(0,80);
  const cors={
    "Access-Control-Allow-Origin":"https://dev.goknottiness.com",
    "Access-Control-Allow-Methods":"GET,OPTIONS",
    "Access-Control-Allow-Headers":"content-type,apikey",
    "Vary":"Origin",
  };
  if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
  if(req.method!=="GET")return new Response("Method not allowed",{status:405,headers:cors});
  if(!/^[A-Z]{2,6}[A-Z0-9_-]{2,14}$/.test(sku)||!/^[\p{L}\p{N}\s()&.+-]{2,70}$/u.test(name)||shade.length>80){
    return new Response("Invalid SKU",{status:400,headers:cors});
  }
  const key=sku+"|"+name.toLowerCase()+"|"+shade.toLowerCase();
  const entry=memory.get(key);
  let found: string|null=null;
  if(entry&&entry.expires>Date.now())found=entry.url;
  else {
    found=await exactLookup(sku,name,shade);
    if(memory.size>=maxEntries)memory.clear();
    memory.set(key,{url:found,expires:Date.now()+(found?24*60*60*1000:15*60*1000)});
  }
  if(u.searchParams.get("format")==="json"){
    return new Response(JSON.stringify({sku,image_url:found,found:!!found}),{
      status:200,headers:{...cors,"Content-Type":"application/json","Cache-Control":"public,max-age=900"}
    });
  }
  if(!found)return new Response("Exact shade image not found",{status:404,headers:{...cors,"Cache-Control":"public,max-age=600"}});
  return new Response(null,{status:302,headers:{...cors,"Location":found,"Cache-Control":"public,max-age=86400"}});
});
