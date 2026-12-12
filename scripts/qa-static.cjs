'use strict';
/* GoKnottiness development static QA. No network, credentials or database writes. */
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
let passed=0;
const check=(ok,msg)=>{if(!ok){console.error('FAIL '+msg);process.exitCode=1;}else{passed++;console.log('PASS '+msg);}};
const text=file=>fs.readFileSync(path.join(root,file),'utf8');
const files=[];
const walk=dir=>{for(const entry of fs.readdirSync(path.join(root,dir),{withFileTypes:true})){const f=path.posix.join(dir,entry.name);if(entry.isDirectory())walk(f);else files.push(f);}};
for(const dir of ['assets','staff'])walk(dir);
const all=new Set(files.concat(['index.html','product.html','checkout.html','payment-status.html','manifest.webmanifest','robots.txt']));
for(const file of files.filter(f=>f.endsWith('.js'))){try{new vm.Script(text(file),{filename:file});check(true,'syntax '+file);}catch(err){check(false,'syntax '+file+': '+err.message);}}
const pages=['index.html','product.html','checkout.html','payment-status.html','staff/index.html'];
for(const page of pages){
 const html=text(page);
 const matches=[...html.matchAll(/<(?:script|img|link)\\b[^>]*\\b(?:src|href)=["']([^"']+)["']/gi)];
 let missing=[];
 for(const match of matches){
  const ref=match[1].split('?')[0].split('#')[0];
  if(!ref||/^(?:[a-z]+:|\/\/)/i.test(ref))continue;
  const resolved=path.posix.normalize(path.posix.join(path.posix.dirname(page),ref));
  if(!all.has(resolved))missing.push(resolved);
 }
 check(!missing.length,'local assets in '+page+(missing.length?' missing: '+missing.join(', '):''));
}
const htmlPages=['index.html','product.html','checkout.html','staff/index.html'];
const versions=htmlPages.map(p=>text(p).match(/catalogue\\.js\\?v=([A-Za-z0-9-]+)/)?.[1]);
check(versions.every(v=>v&&v===versions[0]),'same catalogue cache version on homepage, PDP, checkout and POS');
const sandbox={window:{},location:{hostname:'dev.goknottiness.com'},URL,URLSearchParams};
try{vm.runInNewContext(text('assets/catalogue.js'),sandbox,{filename:'assets/catalogue.js'});}
catch(err){check(false,'catalogue runtime: '+err.message);}
const catalogue=sandbox.window.GKCatalogue;
check(!!catalogue&&catalogue.P.length===17,'17 product definitions');
if(catalogue){
 const seen=new Set();
 let total=0,duplicates=0,unlabelled=0,wrongResolver=0,noCandidates=0;
 for(const product of catalogue.P)for(const [sku,name] of product.colors){
  total++;
  if(seen.has(sku))duplicates++;
  seen.add(sku);
  if(!name||!String(name).trim())unlabelled++;
  const urls=catalogue.photoCandidates(product,sku);
  if(!urls.length)noCandidates++;
  if(!urls.some(u=>u.includes('zxzudirblgbrafizmvha.supabase.co/functions/v1/gk-yarn-photo')))wrongResolver++;
 }
 check(total===471,'471 mapped shade entries');
 check(duplicates===0,'no duplicate SKU identities');
 check(unlabelled===0,'no blank catalogue labels');
 check(noCandidates===0,'every SKU has a photo lookup candidate (not an HTTP/photo verification)');
 check(wrongResolver===0,'every SKU uses isolated development image resolver');
 const seed=text('backend/dev/seed.sql');
 const priceRows=[...seed.matchAll(/^\\((\\d+),'([^']+)',(\\d+),true\\),?$/gm)];
 const prices=new Map(priceRows.map(m=>[Number(m[1]),{name:m[2],price:Number(m[3])}]));
 check(prices.size===17,'all 17 seeded product prices found');
 check(catalogue.P.every(p=>prices.get(p.id)?.name===p.name&&prices.get(p.id)?.price===p.price),'catalogue prices match seed');
}
check(text('assets/app.js').includes('art(p,l.shade)'), 'homepage basket uses selected shade image');
check(text('assets/product.js').includes("checkout.href=cart.length&&!invalid?'checkout.html':'#'"),'PDP basket links to site checkout');
check(text('assets/checkout.js').includes('I.placeOnlineGuest('),'checkout uses server-validated guest reservation');
check(text('backend/dev/reset.sql').includes("source<>'synthetic-qa'"),'reset refuses to overwrite imported stock');
check(text('backend/dev/seed.sql').includes("source<>'synthetic-qa'"),'seed refuses to overwrite imported stock');
console.log('QA checks passed: '+passed+'; exit='+process.exitCode);
