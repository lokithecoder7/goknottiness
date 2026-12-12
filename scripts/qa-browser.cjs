'use strict';
// Local browser QA uses fixture stock and auth. It does NOT validate deployed site,
// supplier images, live payments, production inventory or real customer data.
const fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),out=path.join(root,'qa-results');
fs.mkdirSync(out,{recursive:true});
const mime={'.html':'text/html','.css':'text/css','.js':'application/javascript',
 '.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg',
 '.json':'application/json'};
const server=http.createServer((req,res)=>{
 let file;
 try{
  const url=new URL(req.url,'http://localhost');
  const base=decodeURIComponent(url.pathname);
  file=path.resolve(root,'.'+base,base.endsWith('/')?'index.html':'');
  if(!file.startsWith(root+path.sep))throw Error('invalid path');
 }catch(e){res.writeHead(403).end('Forbidden');return;}
 fs.readFile(file,(err,data)=>{
  if(err){res.writeHead(404).end('Not found');return;}
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream',
   'Cache-Control':'no-store'}).end(data);
 });
});
const inventoryMock="(()=>{\nconst products=()=> (window.GKCatalogue?.P||[]).map(p=>({id:p.id,name:p.name,mrp_inr:p.price,active:true}));\nconst stock=()=> (window.GKCatalogue?.P||[]).flatMap(p=>p.colors.map(([sku,name],i)=>({sku,product_id:p.id,shade_name:name,on_hand:1+i%6,reserved:0,reviewed:true,source:'qa-fixture',notes:''})));\nconst available=()=>new Map(stock().map(s=>[s.sku,s.on_hand]));\nwindow.GKInventory=Object.freeze({configured:true,userId:'00000000-0000-4000-8000-000000000001',\navailable:async()=>available(),signInPin:async()=>({access_token:'mock'}),ensureSession:async()=>false,signOut:()=>{},\ntable:async name=>name==='gk_staff'?[{role:'owner'}]:name==='gk_products'?products():[],\ntableAll:async name=>name==='gk_stock'?stock():[],phonePeConfig:async()=>({enabled:false}),\nplaceOnlineGuest:async()=>{throw Error('QA fixture cannot make a real order')},\nrpc:async()=>{throw Error('QA fixture cannot record a sale')},\nsendPosReceipt:async()=>{throw Error('QA fixture cannot send WhatsApp')}});\n})();";
const targets=[
 ['homepage','/index.html',false],
 // Exercise all 17 yarn families, including the five without shade inventories.
 ['desire','/product.html?yarn=desire',false],
 ['olivia','/product.html?yarn=olivia',false],
 ['cotton-delight','/product.html?yarn=cotton-delight',false],
 ['cotton-candy','/product.html?yarn=cotton-candy',false],
 ['picnic','/product.html?yarn=picnic-50-g',false],
 ['blankie','/product.html?yarn=blankie-basic',false],
 ['blankie-multi','/product.html?yarn=blankie-multi',false],
 ['plush','/product.html?yarn=plush',false],
 ['spectrum','/product.html?yarn=spectrum',false],
 ['crypto','/product.html?yarn=crypto',false],
 ['summer-bloom','/product.html?yarn=summer-bloom',false],
 ['super-stitch','/product.html?yarn=super-stitch',false],
 ['t-shirt-yarn','/product.html?yarn=t-shirt-yarn',false],
 ['milka','/product.html?yarn=milka',false],
 ['fluffy','/product.html?yarn=fluffy',false],
 ['loose-hanks','/product.html?yarn=loose-hanks-yarn',false],
 ['velvet','/product.html?yarn=velvet-yarn',false],
 ['checkout','/checkout.html',false],
 ['payment-status','/payment-status.html',false],
 ['staff','/staff/index.html',true]
];
const widths=[320,375,390,430,768,1024,1440];
const findings=[];
let blockers=0,passes=0;
async function audit(page,name,mode){
 await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
 const report=await page.evaluate(async()=>await axe.run(document,{
  runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}
 }));
 const issues=report.violations.map(v=>({
  id:v.id,impact:v.impact,count:v.nodes.length,
  samples:v.nodes.slice(0,120).map(x=>({target:x.target,html:x.html.slice(0,180),
   details:x.any.slice(0,2).map(q=>({message:q.message,
    data:q.data?{contrastRatio:q.data.contrastRatio,expectedContrastRatio:q.data.expectedContrastRatio,fgColor:q.data.fgColor,bgColor:q.data.bgColor}:null}))}))
 }));
 const serious=issues.filter(v=>v.impact==='serious'||v.impact==='critical');
 blockers+=serious.length;
 console.log('AXE '+name+' '+mode+' violations='+issues.length+' serious='+serious.length);
 for(const x of issues)console.log('  '+x.impact+' '+x.id+' count='+x.count+' '+JSON.stringify(x.samples.slice(0,1).map(v=>v.target)));
 findings.push({page:name,viewport:mode,category:'accessibility',issues});
}
async function verifyDialogKeyboard(page,selector,scope){
 const first=await page.evaluate(sel=>{
  const root=document.querySelector(sel);
  const items=[...root.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled])')].filter(e=>e.getClientRects().length);
  if(!items.length)return false;
  items[0].focus();
  return true;
 },selector);
 if(!first){blockers++;findings.push({page:scope,category:'keyboard',message:'No focusable item in dialog'});return;}
 await page.keyboard.press('Shift+Tab');
 const trapped=await page.evaluate(sel=>document.querySelector(sel).contains(document.activeElement),selector);
 if(trapped)passes++;else{
  blockers++;
  findings.push({page:scope,category:'keyboard',message:'Shift+Tab escaped active dialog'});
  console.error('FOCUS TRAP FAILED '+scope);
 }
}
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true});
 try{
  for(const [name,target,staff] of targets){
   const context=await browser.newContext({viewport:{width:390,height:844},
    colorScheme:'light',reducedMotion:'reduce'});
   const page=await context.newPage();
   // The checkout must be tested with an actual basket, not only the empty state.
   if(name==='checkout')await page.addInitScript(()=>{
     localStorage.setItem('gk-cart-v3',JSON.stringify([{id:0,shade:'DSR007',n:2}]));
   });
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',route=>{
    const u=new URL(route.request().url());
    if(u.origin===url){
     if(u.pathname==='/assets/inventory-client.js')return route.fulfill({
      status:200,contentType:'application/javascript',body:inventoryMock});
     return route.continue();
    }
    return route.abort();
   });
   try{
    await page.goto(url+target,{waitUntil:'domcontentloaded',timeout:18000});
    await page.waitForTimeout(220);
    if(staff){
     await page.locator('#staff-passcode').fill('1234');
     await page.locator('#login-form button[type="submit"]').click();
     await page.locator('#app:not([hidden])').waitFor({timeout:8000});
     await page.waitForTimeout(200);
    }
    for(const width of widths){
     await page.setViewportSize({width,height:width>=1024?900:844});
     await page.waitForTimeout(60);
     const metrics=await page.evaluate(()=>({
      screen:innerWidth,doc:document.documentElement.scrollWidth
     }));
     const overflow=Math.max(0,metrics.doc-metrics.screen);
     if(overflow>3){
      blockers++;
      const offenders=await page.evaluate(()=>[...document.querySelectorAll('body *')].map(e=>{
       const b=e.getBoundingClientRect();
       return {tag:e.tagName.toLowerCase(),id:e.id,cls:typeof e.className==='string'?e.className.slice(0,60):'',right:Math.round(b.right),width:Math.round(b.width)};
      }).filter(x=>x.right>innerWidth+3&&x.width>0).slice(0,12));
      console.error('OVERFLOW '+name+' '+width+' +'+overflow+'px offenders='+JSON.stringify(offenders));
      findings.push({page:name,viewport:width,category:'overflow-details',offenders});
     }else passes++;
     findings.push({page:name,viewport:width,category:'layout',overflowPx:overflow});
     if(width===320||width===390||width===1440){
      await page.screenshot({path:path.join(out,name+'-'+width+'.png'),
       fullPage:true,animations:'disabled'});
      if(width!==320)await audit(page,name,width);
     }
    }
    if(staff){
     await page.locator('[role="tab"]').first().focus();
     await page.keyboard.press('ArrowRight');
     const sel=await page.locator('[role="tab"][aria-selected="true"]').getAttribute('data-tab');
     if(sel==='stock')passes++;else{blockers++;console.error('TAB KEYBOARD FAILED '+sel);}
     await audit(page,'staff-inventory','keyboard');
     await page.locator('[data-tab="orders"]').click();
     await audit(page,'staff-orders','selected-tab');
     await page.locator('[data-tab="history"]').click();
     await audit(page,'staff-history','selected-tab');
    }
    if(name==='homepage'){
     await page.locator('#search-open').click();
     await audit(page,'home-search','overlay');
     await verifyDialogKeyboard(page,'#search-ov','home-search');
     await page.locator('#search-close').click();
     await page.locator('#cart-open').click();
     await audit(page,'home-cart','drawer');
     await verifyDialogKeyboard(page,'#drawer','home-cart');
     await page.locator('#cart-close').click();
     await page.locator('[data-qv]').first().click();
     await audit(page,'home-product-preview','quick-view');
     await verifyDialogKeyboard(page,'#qv','home-product-preview');
    }
    if(name==='desire'){
     await page.locator('#cart-open').click();
     await audit(page,'product-cart','drawer');
     await verifyDialogKeyboard(page,'#cart-drawer','product-cart');
    }
    if(errors.length){
     blockers+=errors.length;
     findings.push({page:name,category:'javascript',errors});
     console.error('JS ERRORS '+name+': '+errors.join(' | '));
    }
   }catch(e){
    blockers++;
    console.error('TEST ERROR '+name+': '+e.message);
    findings.push({page:name,category:'test-error',message:e.message});
   }finally{await context.close();}
  }
 }finally{await browser.close();server.close();}
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({
  note:'Local development branch with mocked stock/auth. Not a live-site/photo/payment audit.',
  date:new Date().toISOString(),passes,blockers,findings},null,2));
 console.log('BROWSER QA passed='+passes+' blockers='+blockers);
 if(blockers)process.exitCode=1;
})().catch(err=>{console.error(err);server.close();process.exitCode=1;});
