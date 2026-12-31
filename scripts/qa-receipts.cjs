'use strict';
// Receipt regression tests run locally with mock saved sales, never customer data.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const elements=new Map();
const element=id=>{
 if(!elements.has(id))elements.set(id,{value:'',handlers:{},addEventListener(type,fn){this.handlers[type]=fn;},showModal(){},focus(){}});
 return elements.get(id);
};
const tracked=[
 {sku:'BLM028',product_id:1,shade_name:'Shade name unverified',quantity:2,unit_mrp_inr:110},
 {sku:'SPT035',product_id:2,shade_name:'Colour name not listed',quantity:2,unit_mrp_inr:125},
 {sku:'DSR056',product_id:3,shade_name:'Teal Blue',quantity:1,unit_mrp_inr:99}
];
const manual=[{item_name:'Aluminum Crochet hook set',quantity:1,unit_price_inr:260,unit_label:'pack'},{item_name:'Magnet button',quantity:1,unit_price_inr:12,unit_label:'piece'},{item_name:'Claw clip small',quantity:1,unit_price_inr:35,unit_label:'pair'}];
const products=[{id:1,name:'Blankie Multi',mrp_inr:110},{id:2,name:'Spectrum',mrp_inr:125},{id:3,name:'Desire',mrp_inr:99}];
const total=876;
const order={id:'test',receipt_no:22,channel:'pos',status:'completed',customer_name:'Test',customer_phone:'9999999999',total_inr:total,payment_method:'upi',created_at:'2026-12-31T13:57:00Z'};
let copied='',printed='';
const I={configured:true,tableAll:async()=>[order],table:async table=>({gk_products:products,gk_order_lines:tracked,gk_pos_manual_lines:manual}[table])};
const context={window:{GKInventory:I,print(){printed=element('#printed-receipt').innerHTML}},document:{querySelector:element},navigator:{clipboard:{writeText:async v=>{copied=v;}}},console};
vm.createContext(context);
vm.runInContext(read('staff/receipts.js'),context,{filename:'staff/receipts.js'});
const receipts=context.window.GKReceipts;
function check(markup,text){
 for(const v of [markup,text]){
  assert.doesNotMatch(v,/Manual item|No stock deduction|Shade name unverified|Colou?r name not listed|\b(?:piece|pack|pair)\b/i);
  for(const word of ['BLM028','SPT035','Teal Blue · DSR056','Aluminum Crochet hook set','Magnet button','Claw clip small','₹876.00'])assert.ok(v.includes(word),word);
 }
 assert.match(text,/Aluminum Crochet hook set\n1 × ₹260\.00 = ₹260\.00/);
 assert.doesNotMatch(text,/Review needed/);
}
(async()=>{
 // Re-open an already-saved sale and exercise the same print/copy handlers as the UI.
 element('#receipt-channel').value='all';
 await receipts.open();
 element('#receipts-table').handlers.click({target:{closest:()=>({hasAttribute:()=>false,dataset:{receiptView:order.id}})}});
 await new Promise(resolve=>setImmediate(resolve));
 await element('#receipt-copy').handlers.click();
 element('#receipt-print').handlers.click();
 check(printed,copied);
 // Run the actual new-sale receipt adapter from app.js against the same fixture.
 const app=read('staff/app.js');
 const start=app.indexOf('function posReceiptData('),end=app.indexOf('function renderReceipt(',start);
 assert.ok(start>=0&&end>start);
 Object.assign(context,{stock:tracked,product:s=>products.find(p=>p.id===s.product_id),shadeDisplayName:s=>s.shade_name});
 vm.runInContext(app.slice(start,end),context);
 const data=context.posReceiptData({receipt_no:22,total_inr:total},tracked.map(l=>({sku:l.sku,qty:l.quantity})),'Test','9999999999','upi',manual.map(l=>({name:l.item_name,qty:l.quantity,price:l.unit_price_inr,unit:l.unit_label})));
 check(receipts.receiptMarkup(data),receipts.receiptText(data));
 assert.equal(receipts.receiptShadeDetail('spt035','SPT035'),'SPT035');
 assert.equal(receipts.receiptShadeDetail('', 'SPT035'),'SPT035');
 console.log('PASS new and archived customer receipts (WhatsApp text and print/PDF markup)');
})().catch(err=>{console.error(err);process.exitCode=1;});
