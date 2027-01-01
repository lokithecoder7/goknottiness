/* GoKnottiness DEV receipt archive.
 * All data is fetched through the existing authenticated, RLS-protected staff client.
 * Old bills use saved line prices, not today's product selling prices.
 * PDF is generated from a saved bill by the authenticated Edge Function.
 * Dev simulates WhatsApp delivery without contacting customers.
 */
(() => {
  'use strict';
  const I=window.GKInventory;
  const $=selector=>document.querySelector(selector);
  const money=value=>'₹'+Number(value||0).toLocaleString('en-IN');
  const escapeHTML=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const localDate=value=>value?new Date(value).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'}):'—';
  const pageSize=25;
  let receipts=[],products=new Map(),lineCache=new Map(),page=0,loaded=false,loading=false,epoch=0,selected=null,selectedLines=[];
  const dialog=$('#receipt-dialog');
  const summary=$('#receipts-summary');
  const search=$('#receipt-search');
  const channel=$('#receipt-channel');
  const preview=$('#receipt-preview');
  const status=$('#receipt-action-status');

  const displayChannel=o=>o.channel==='pos'?'In-store':o.channel==='online'?'Online':o.channel;
  const rowsForFilter=()=>{
    const q=search.value.trim().toLowerCase(),type=channel.value;
    return receipts.filter(o=>(type==='all'||o.channel===type)&&
      (!q||[o.receipt_no,o.customer_name,o.customer_phone,o.payment_method,displayChannel(o)]
        .some(x=>String(x??'').toLowerCase().includes(q))));
  };
  function render(){
    const filtered=rowsForFilter(),totalPages=Math.max(1,Math.ceil(filtered.length/pageSize));
    page=Math.min(page,totalPages-1);
    const subset=filtered.slice(page*pageSize,(page+1)*pageSize);
    $('#receipts-table').innerHTML=subset.map(o=>{
      const id=escapeHTML(o.id),number=escapeHTML(o.receipt_no);
      return '<tr><td><strong>#'+number+'</strong><small>'+escapeHTML(displayChannel(o))+'</small></td>'
        +'<td>'+escapeHTML(localDate(o.completed_at||o.created_at))+'</td>'
        +'<td>'+escapeHTML(o.customer_name)+'<small>'+escapeHTML(o.customer_phone)+'</small></td>'
        +'<td>'+escapeHTML(String(o.payment_method||'—').toUpperCase())+'</td>'
        +'<td><strong>'+money(o.total_inr)+'</strong></td>'
        +'<td class="receipts-row-actions">'
        +'<button type="button" class="button" data-receipt-view="'+id+'">View</button>'
        +'<button type="button" class="button" data-receipt-print="'+id+'">Print receipt</button>'
        +(o.channel==='pos'?'<button type="button" class="button" data-receipt-whatsapp="'+id+'">Send PDF to WhatsApp</button>'
        +'<button type="button" class="receipt-download-icon" data-receipt-download="'+id+'" aria-label="Download PDF for receipt #'+number+'" title="Download PDF">'+"<svg viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M12 3v12m0 0 4-4m-4 4-4-4M4 17v3h16v-3\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>"+'</button>':'')+'</td></tr>';
    }).join('')||'<tr><td colspan="6" class="receipts-empty">No completed receipts match your search.</td></tr>';
    const from=filtered.length?page*pageSize+1:0;
    summary.textContent='Showing '+from+'–'+(from+subset.length)+' of '+filtered.length+' completed receipts';
    $('#receipts-page').textContent='Page '+(page+1)+' of '+totalPages;
    $('#receipts-prev').disabled=page===0;
    $('#receipts-next').disabled=page>=totalPages-1;
  }
  async function open(force=false){
    if(!I?.configured){summary.textContent='Inventory service not connected';return;}
    if(loading)return;
    if(loaded&&!force){render();return;}
    const version=++epoch;loading=true;
    summary.textContent='Loading saved receipts…';
    try{
      const [saved,productRows]=await Promise.all([
        I.tableAll('gk_orders','id,receipt_no,channel,status,customer_name,customer_phone,total_inr,payment_method,created_at,completed_at',
          'status=eq.completed&order=created_at.desc'),
        I.table('gk_products','id,name','order=id.asc')
      ]);
      if(version!==epoch)return;
      receipts=saved.filter(o=>o.status==='completed');
      products=new Map(productRows.map(p=>[p.id,p.name]));
      loaded=true;render();
    }catch(err){
      if(version!==epoch)return;
      summary.textContent='Could not load receipts: '+err.message;
      $('#receipts-table').innerHTML='<tr><td colspan="6" class="receipts-empty">Receipts unavailable. Use Refresh to retry.</td></tr>';
    }finally{if(version===epoch)loading=false;}
  }
  function invalidate(){loaded=false;lineCache.clear();}
  function clear(){
    ++epoch;loading=false;loaded=false;receipts=[];products.clear();lineCache.clear();page=0;
    selected=null;selectedLines=[];search.value='';channel.value='all';
    summary.textContent='Open this tab to load completed bills.';
    $('#receipts-table').innerHTML='';
    if(dialog.open)dialog.close();
    preview.innerHTML='';status.textContent='';
  }
  async function linesFor(order){
    if(lineCache.has(order.id))return lineCache.get(order.id);
    const [tracked,manual]=await Promise.all([
      I.table('gk_order_lines','order_id,sku,product_id,shade_name,quantity,unit_mrp_inr',
        'order_id=eq.'+encodeURIComponent(order.id)+'&order=id.asc'),
      I.table('gk_pos_manual_lines','order_id,line_index,item_name,quantity,unit_price_inr',
        'order_id=eq.'+encodeURIComponent(order.id)+'&order=line_index.asc')
    ]);
    const rows=[...tracked,...manual.map(l=>({
      manual:true,sku:'',product_id:null,item_name:l.item_name,
      quantity:l.quantity,unit_mrp_inr:l.unit_price_inr
    }))];
    if(!rows.length)throw Error('This bill has no saved line items and cannot be reconstructed');
    lineCache.set(order.id,rows);return rows;
  }
  // Customer receipts show only a genuine shade name and its SKU, never staff-only placeholders.
  // Prefer verified shade names. Some yarns are identified solely by SKU.
  // Never place catalogue placeholders or invented colours on a receipt.
  const shadePlaceholder=/^(?:shade name unverified|colou?r name not listed|name not specified|not specified|unspecified|unknown|n\/?a|not available|tbd|pending verification)$/i;
  const usableShade=(value,code)=>{
    const name=String(value??'').trim();
    return !!name&&name.toUpperCase()!==code&&!shadePlaceholder.test(name);
  };
  function receiptShadeName(shadeName,sku,productId){
    const code=String(sku??'').trim().toUpperCase(),supplied=String(shadeName??'').trim();
    if(usableShade(supplied,code))return supplied;
    const product=window.GKCatalogue?.P?.find(p=>String(p.id)===String(productId));
    const listed=product?.colors?.find(c=>String(c[0]??'').trim().toUpperCase()===code)?.[1];
    if(usableShade(listed,code))return String(listed).trim();
    return code;
  }
  function receiptShadeDetail(shadeName,sku,productId){
    const code=String(sku??'').trim().toUpperCase(),name=receiptShadeName(shadeName,sku,productId);
    return name&&name!==code?name+' · '+code:code;
  }
  function receiptMarkup({number,date,channel,name,phone,items,total,payment,warning=false}){
    const e=escapeHTML, m=v=>'₹'+Number(v||0).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
    const meta=(label,value)=>'<div class="receipt-meta-row"><span>'+label+'</span><strong>'+e(value||'—')+'</strong></div>';
    return '<article class="gk-receipt"><header class="receipt-brand"><h1 class="receipt-studio-name">GoKnottiness</h1><p>GK Yarn Studio</p><p>Electronic City Phase 1, Bengaluru</p><h2>SALES RECEIPT</h2></header>'
      +'<section class="receipt-meta">'+meta('Receipt no.','#'+number)+meta('Date',date)+meta('Channel',channel)+meta('Customer',name)+meta('Mobile',phone)+'</section>'
      +'<table class="receipt-items"><thead><tr><th scope="col">Item</th><th scope="col">Qty</th><th scope="col">Rate</th><th scope="col">Amount</th></tr></thead><tbody>'
      +items.map(l=>'<tr><td><strong>'+e(l.name)+'</strong>'+(l.detail?'<small>'+e(l.detail)+'</small>':'')+'</td><td>'+e(l.qty)+'</td><td>'+m(l.rate)+'</td><td>'+m(l.qty*l.rate)+'</td></tr>').join('')
      +'</tbody></table><section class="receipt-totals">'+meta('Total quantity',items.reduce((s,l)=>s+Number(l.qty),0))+'<div class="receipt-grand"><strong>Grand total</strong><strong>'+m(total)+'</strong></div>'+meta('Payment method',payment)
      +(warning?'<p>Review needed: saved line total differs from receipt total.</p>':'')+'</section><footer class="receipt-footer"><strong>Thank you for shopping with us!</strong><p>Happy crafting!</p><p>Instagram: @goknottiness</p><p>WhatsApp: +91 85480 91019</p></footer></article>';
  }
  function receiptData(order,items){
    return {number:order.receipt_no,date:localDate(order.completed_at||order.created_at),channel:displayChannel(order),name:order.customer_name,phone:order.customer_phone,items:items.map(l=>({name:l.manual?l.item_name:(products.get(l.product_id)||'Product'),detail:l.manual?'':receiptShadeDetail(l.shade_name,l.sku,l.product_id),qty:Number(l.quantity),rate:Number(l.unit_mrp_inr)})),total:order.total_inr,payment:String(order.payment_method||'—').toUpperCase(),warning:Math.abs(items.reduce((s,l)=>s+Number(l.quantity)*Number(l.unit_mrp_inr),0)-Number(order.total_inr))>0.005};
  }
  function receiptText({number,date,channel,name,phone,items,total,payment,warning=false}){
    const m=v=>'₹'+Number(v||0).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
    const rule='──────────────────';
    return ['*GoKnottiness*','GK Yarn Studio','Electronic City Phase 1, Bengaluru','','*SALES RECEIPT*',rule,'Receipt no.: #'+number,'Date: '+date,'Channel: '+channel,'Customer: '+name,'Mobile: '+phone,rule,'*Purchased items*','',items.map(l=>[l.name,l.detail,l.qty+' × '+m(l.rate)+' = '+m(l.qty*l.rate)].filter(Boolean).join('\n')).join('\n\n'),rule,'Total quantity: '+items.reduce((s,l)=>s+Number(l.qty),0),'*Grand total: '+m(total)+'*','Payment method: '+payment,...(warning?['Review needed: saved line total differs from receipt total.']:[]),rule,'Thank you for shopping with us!','Happy crafting!','Instagram: @goknottiness','WhatsApp: +91 85480 91019'].join('\n');
  }
  function htmlFor(order,items){return receiptMarkup(receiptData(order,items));}
  function textFor(order,items){return receiptText(receiptData(order,items));}
  async function downloadPdf(order){
    status.textContent='Generating PDF receipt…';
    try{await I.downloadReceiptPdf(order.id,order.receipt_no);status.textContent='PDF downloaded.';}
    catch(err){status.textContent='PDF download failed: '+err.message;}
  }
  async function sendPdf(order){
    if(!confirm('Send receipt #'+order.receipt_no+' as a PDF to the saved customer phone '+order.customer_phone+'? Confirm customer consent.'))return;
    const button=$('#receipt-whatsapp');
    button.disabled=true;
    status.textContent='Submitting PDF to WhatsApp Business…';
    try{
      const result=await I.sendReceiptPdf(order.id);
      status.textContent=result.message||'PDF send request processed.';
    }catch(err){status.textContent='PDF WhatsApp send failed: '+err.message}
    finally{button.disabled=false}
  }
  async function load(id,action){
    const order=receipts.find(o=>o.id===id&&o.status==='completed');
    if(!order){summary.textContent='Receipt not found';return;}
    if((action==='download'||action==='whatsapp')&&order.channel!=='pos'){summary.textContent='PDF delivery is available for in-store POS receipts only.';return;}
    if(action==='download'){await downloadPdf(order);summary.textContent=status.textContent;return;}
    if(action==='whatsapp'){await sendPdf(order);summary.textContent=status.textContent;return;}
    try{
      const items=await linesFor(order),markup=htmlFor(order,items);
      if(action==='print'){$('#printed-receipt').innerHTML=markup;window.print();return;}
      selected=order;selectedLines=items;status.textContent='';
      const isPOS=order.channel==='pos';
      $('#receipt-whatsapp').hidden=!isPOS;
      $('#receipt-download').hidden=!isPOS;
      $('#receipt-whatsapp-phone').closest('.receipt-whatsapp-share').hidden=!isPOS;
      $('#receipt-whatsapp-phone').value=order.customer_phone||'';
      preview.innerHTML=markup;
      $('#receipt-dialog-title').textContent='Receipt #'+order.receipt_no;
      dialog.showModal();
    }catch(err){summary.textContent='Receipt #'+order.receipt_no+': '+err.message;}
  }
  $('#receipts-table').addEventListener('click',e=>{
    const button=e.target.closest('button[data-receipt-view],button[data-receipt-print],button[data-receipt-whatsapp],button[data-receipt-download]');
    if(!button)return;
    const action=button.hasAttribute('data-receipt-download')?'download':button.hasAttribute('data-receipt-print')?'print':button.hasAttribute('data-receipt-whatsapp')?'whatsapp':'view';
    const id=button.dataset.receiptDownload||button.dataset.receiptPrint||button.dataset.receiptWhatsapp||button.dataset.receiptView;
    void load(id,action);
  });
  search.addEventListener('input',()=>{page=0;render();});
  channel.addEventListener('change',()=>{page=0;render();});
  $('#receipts-prev').addEventListener('click',()=>{if(page>0){page--;render();}});
  $('#receipts-next').addEventListener('click',()=>{page++;render();});
  $('#receipts-refresh').addEventListener('click',()=>{invalidate();void open(true);});
  $('#receipt-close').addEventListener('click',()=>dialog.close());
  $('#receipt-dialog-close').addEventListener('click',()=>dialog.close());
  $('#receipt-print').addEventListener('click',()=>{
    if(!selected)return;
    $('#printed-receipt').innerHTML=htmlFor(selected,selectedLines);
    window.print();
  });
  $('#receipt-download').addEventListener('click',async()=>{
    if(selected)await downloadPdf(selected);
  });
  $('#receipt-whatsapp').addEventListener('click',async()=>{
    if(selected)await sendPdf(selected);
  });
  $('#receipt-copy').addEventListener('click',async()=>{
    if(!selected)return;
    try{
      await navigator.clipboard.writeText(textFor(selected,selectedLines));
      status.textContent='Receipt text copied.';
    }catch(err){status.textContent='Copy failed: '+err.message;}
  });
  window.GKReceipts=Object.freeze({open,invalidate,clear,receiptShadeName,receiptShadeDetail,receiptMarkup,receiptText});
})();