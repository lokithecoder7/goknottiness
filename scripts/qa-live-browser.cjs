'use strict';
// Real public DEV pages only. Never submits a form, signs in, or initiates UPI/PhonePe.
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const base='https://dev.goknottiness.com';
const out=path.resolve(__dirname,'../qa-results/live');
fs.mkdirSync(out,{recursive:true});
const targets=[
 ['homepage','/'],
 ['product-desire','/product.html?yarn=desire'],
 ['product-blankie','/product.html?yarn=blankie-basic'],
 ['checkout-empty','/checkout.html'],
 ['payment-status','/payment-status.html'],
 ['staff-login','/staff/']
];
const widths=[320,390,1440],findings=[];
let failures=0,passed=0;
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  for(const [name,route]of targets){
   const context=await browser.newContext({viewport:{width:390,height:844},
    reducedMotion:'reduce',colorScheme:'light'});
   const page=await context.newPage();
   const jsErrors=[];
   page.on('pageerror',err=>jsErrors.push(err.message));
   try{
    const requested=base+route;
    const response=await page.goto(requested,{waitUntil:'domcontentloaded',timeout:25000});
    if(response?.status()!==200||new URL(page.url()).hostname!=='dev.goknottiness.com')
     throw Error('Host/HTTP mismatch: '+response?.status()+' '+page.url());
    await page.waitForTimeout(550);
    if(!(await page.locator('.gk-dev-banner').count()))
     throw Error('Expected development-only banner missing');
    passed++;
    for(const width of widths){
     await page.setViewportSize({width,height:width===1440?900:844});
     await page.waitForTimeout(160);
     const metric=await page.evaluate(()=>({
      screen:innerWidth,documentWidth:document.documentElement.scrollWidth,
      missingImages:document.querySelectorAll('.photo-unavailable,.gk-photo-missing,.checkout-photo-missing,.sku-photo-fallback').length
     }));
     const overflow=Math.max(0,metric.documentWidth-metric.screen);
     if(overflow>3){failures++;console.error('LIVE OVERFLOW '+name+' '+width+' '+overflow+'px');}
     else passed++;
     findings.push({page:name,width,overflow,missingImageFallbacksVisibleInDOM:metric.missingImages});
     if(width===390||width===1440){
      await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
      const audit=await page.evaluate(async()=>await window.axe.run(document,{
       runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}
      }));
      const issues=audit.violations.map(v=>({id:v.id,impact:v.impact,count:v.nodes.length,
       targets:v.nodes.slice(0,12).map(n=>n.target)}));
      const serious=issues.filter(v=>v.impact==='serious'||v.impact==='critical');
      failures+=serious.length;
      findings.push({page:name,width,category:'WCAG',issues});
      console.log('LIVE AXE '+name+' '+width+' issues='+issues.length+' serious='+serious.length);
      for(const issue of issues)console.log('  '+issue.impact+' '+issue.id+' '+issue.count+' '+JSON.stringify(issue.targets.slice(0,2)));
      await page.screenshot({path:path.join(out,name+'-'+width+'.png'),
       fullPage:true,animations:'disabled',timeout:25000});
     }
    }
    if(jsErrors.length){
     findings.push({page:name,category:'js-errors',errors:jsErrors});
     failures+=jsErrors.length;
     console.error('LIVE JS ERROR '+name+' '+jsErrors.join(' | '));
    }
   }catch(err){
    failures++;
    findings.push({page:name,category:'probe-failure',message:String(err?.message||err)});
    console.error('LIVE PAGE FAILURE '+name+': '+String(err?.message||err));
   }finally{await context.close();}
  }
 }finally{await browser.close();}
 fs.writeFileSync(path.join(out,'live-report.json'),JSON.stringify({
  scope:'Read-only real dev public pages; no login, orders, payments, WhatsApp or inventory mutation.',
  passed,failures,findings
 },null,2));
 console.log('LIVE BROWSER QA passed='+passed+' blockers='+failures);
 if(failures)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
