'use strict';
/* Read-only deployment QA: never logs in, submits an order, or initiates payment. */
const base='https://dev.goknottiness.com';
const checks=[
 {path:'/',name:'homepage',marker:'customer-stock.js?v=20261213-qv-observer-v4'},
 {path:'/product.html?yarn=desire',name:'product page',marker:'mobile-fit.css?v=20261213-three-thumbnails-v5'},
 {path:'/checkout.html',name:'checkout',marker:'checkout.css?v=20261213-basket-photo-aa-v2'},
 {path:'/staff/',name:'staff sign-in',marker:'brand-v3.css?v=20261213-wcag-billing-v4'}
];
let failed=0;
(async()=>{
 for(const check of checks){
  const requested=new URL(check.path,base);
  try{
   const response=await fetch(requested,{
    signal:AbortSignal.timeout(18000),redirect:'follow',
    headers:{Accept:'text/html','User-Agent':'GoKnottiness-QA/1.0'}
   });
   const html=await response.text();
   const actual=new URL(response.url);
   const correctHost=actual.hostname==='dev.goknottiness.com';
   const valid=response.status===200&&correctHost&&html.includes('DEVELOPMENT TEST SITE');
   const deployed=html.includes(check.marker);
   if(!valid||!deployed){
    failed++;
    console.error('FAIL '+check.name+' HTTP='+response.status+' finalHost='+actual.hostname+
      ' devBanner='+html.includes('DEVELOPMENT TEST SITE')+
      ' expectedRevision='+deployed);
   }else console.log('PASS '+check.name+' HTTP 200; isolated dev banner and expected asset revision present');
  }catch(error){
   failed++;
   console.error('BLOCKED '+check.name+': '+String(error?.message||error));
  }
 }
 console.log('LIVE DEPLOYMENT PROBE: '+(checks.length-failed)+'/'+checks.length+
  ' pages verified. These are read-only HTML checks, not end-to-end UI/payment tests.');
 if(failed)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
