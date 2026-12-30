/* GoKnottiness DEV receipt archive.
 * All data is fetched through the existing authenticated, RLS-protected staff client.
 * Old bills use saved line prices, not today's product selling prices.
 * No real WhatsApp messages are sent from the DEV site.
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
        +'<button type="button" class="button" data-receipt-whatsapp="'+id+'">Send to WhatsApp</button></td></tr>';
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
    const rows=await I.table('gk_order_lines','order_id,sku,product_id,shade_name,quantity,unit_mrp_inr',
      'order_id=eq.'+encodeURIComponent(order.id)+'&order=id.asc');
    if(!rows.length)throw Error('This bill has no saved line items and cannot be reconstructed');
    lineCache.set(order.id,rows);return rows;
  }
  function itemName(l){
    const product=products.get(l.product_id)||'Product';
    const shade=String(l.shade_name||'').trim();
    return product+(shade&&shade.toUpperCase()!==l.sku.toUpperCase()?' · '+shade:'');
  }
  function htmlFor(order,items){
    const rows=items.map(l=>'<tr><td>'+escapeHTML(itemName(l))+'<br><small>'+escapeHTML(l.sku)+'</small></td>'
      +'<td>'+Number(l.quantity)+'</td><td>'+money(l.unit_mrp_inr)+'</td>'
      +'<td>'+money(l.quantity*l.unit_mrp_inr)+'</td></tr>').join('');
    const calculated=items.reduce((sum,l)=>sum+Number(l.quantity)*Number(l.unit_mrp_inr),0);
    return '<img src="../assets/goknottiness-wordmark.png" alt="GoKnottiness" style="display:block;width:175px;max-width:100%;height:auto;margin:0 auto 8px">'
      +'<h1>GOKNOTTINESS</h1><p>Electronic City, Bengaluru</p>'
      +'<p>Sales receipt #'+escapeHTML(order.receipt_no)+' · '+escapeHTML(localDate(order.completed_at||order.created_at))+'</p>'
      +'<p>'+escapeHTML(displayChannel(order))+' · Customer: '+escapeHTML(order.customer_name)+' · '+escapeHTML(order.customer_phone)+'</p>'
      +'<table><thead><tr><th>Item</th><th>Qty</th><th>MRP</th><th>Amount</th></tr></thead><tbody>'+rows+'</tbody></table>'
      +'<h2>Total: '+money(order.total_inr)+'</h2>'
      +(calculated!==Number(order.total_inr)?'<p><strong>Review needed:</strong> saved line total differs from receipt total.</p>':'')
      +'<p>Payment: '+escapeHTML(String(order.payment_method||'—').toUpperCase())+'</p>'
      +'<p>Thank you for shopping with us.</p>';
  }
  function textFor(order,items){
    const itemsText=items.map(l=>itemName(l)+'\n'+l.sku+' | '+l.quantity+' × '+money(l.unit_mrp_inr)+' = '+money(l.quantity*l.unit_mrp_inr)).join('\n\n');
    return '*DEV TEST RECEIPT — NOT SENT*\n\n*GoKnottiness*\nElectronic City, Bengaluru\n\n'
      +'*Receipt #'+order.receipt_no+'*\nDate: '+localDate(order.completed_at||order.created_at)
      +'\nType: '+displayChannel(order)+'\nCustomer: '+order.customer_name
      +'\n\n*Items*\n'+itemsText+'\n\n*Total: '+money(order.total_inr)+'*'
      +'\nPayment: '+String(order.payment_method||'—').toUpperCase()
      +'\n\nThank you for shopping with us!';
  }
  async function load(id,action){
    const order=receipts.find(o=>o.id===id&&o.status==='completed');
    if(!order){summary.textContent='Receipt not found';return;}
    try{
      const items=await linesFor(order);
      const markup=htmlFor(order,items);
      if(action==='print'){
        $('#printed-receipt').innerHTML=markup;
        window.print();return;
      }
      selected=order;selectedLines=items;status.textContent='';
      $('#receipt-whatsapp-phone').value='';$('#receipt-whatsapp-confirm').checked=false;
      preview.innerHTML=markup;
      $('#receipt-dialog-title').textContent='Receipt #'+order.receipt_no;
      const simulate=$('#receipt-simulate');
      simulate.hidden=order.channel!=='pos';
      simulate.disabled=false;
      dialog.showModal();
      if(action==='whatsapp') $('#receipt-whatsapp-phone').focus();
    }catch(err){
      summary.textContent='Receipt #'+order.receipt_no+': '+err.message;
    }
  }
  $('#receipts-table').addEventListener('click',e=>{
    const button=e.target.closest('button[data-receipt-view],button[data-receipt-print],button[data-receipt-whatsapp]');
    if(!button)return;
    const action=button.hasAttribute('data-receipt-print')?'print':button.hasAttribute('data-receipt-whatsapp')?'whatsapp':'view';
    const id=button.dataset.receiptPrint||button.dataset.receiptWhatsapp||button.dataset.receiptView;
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
  // Manual WhatsApp sharing deliberately opens a composer to a staff-entered TEST number.
  // The browser does not send a WhatsApp message or change database state.
  function testWhatsappNumber(raw){
    const digits=String(raw||'').replace(/\D/g,'');
    if(/^[6-9]\d{9}$/.test(digits))return '91'+digits;
    if(/^91[6-9]\d{9}$/.test(digits))return digits;
    if(/^0[6-9]\d{9}$/.test(digits))return '91'+digits.slice(1);
    return '';
  }
  $('#receipt-whatsapp').addEventListener('click',()=>{
    if(!selected)return;
    const target=testWhatsappNumber($('#receipt-whatsapp-phone').value);
    if(!target){status.textContent='Enter a valid 10-digit Indian test WhatsApp number.';$('#receipt-whatsapp-phone').focus();return;}
    if(!$('#receipt-whatsapp-confirm').checked){status.textContent='Confirm that this is a test recipient before opening WhatsApp.';return;}
    const message=textFor(selected,selectedLines).replace('*DEV TEST RECEIPT — NOT SENT*','*GOKNOTTINESS DEVELOPMENT TEST RECEIPT — NOT A REAL PURCHASE*');
    const link='https://wa.me/'+target+'?text='+encodeURIComponent(message);
    const win=window.open(link,'_blank','noopener,noreferrer');
    status.textContent=win===null
      ?'WhatsApp window may have been blocked by your browser. Allow pop-ups for this page.'
      :'WhatsApp composer opened. The message is only sent if you press Send in WhatsApp.';
  });
  $('#receipt-copy').addEventListener('click',async()=>{
    if(!selected)return;
    try{
      await navigator.clipboard.writeText(textFor(selected,selectedLines));
      status.textContent='Test receipt copied. No WhatsApp message was sent.';
    }catch(err){status.textContent='Copy failed: '+err.message;}
  });
  $('#receipt-simulate').addEventListener('click',async()=>{
    if(!selected||selected.channel!=='pos')return;
    const target=selected;
    const button=$('#receipt-simulate');button.disabled=true;
    status.textContent='Checking saved bill in test mode…';
    try{
      const outcome=await I.sendPosReceipt(target.id);
      if(outcome?.status==='simulated'){
        status.textContent=outcome.duplicate
          ?'This bill was already simulated. No new message was sent.'
          :'Receipt test recorded. No real WhatsApp message was sent.';
      }else status.textContent='Test result: '+(outcome?.message||outcome?.status||'Unknown');
    }catch(err){status.textContent='Simulation was not completed: '+err.message;}
    finally{button.disabled=false;}
  });
  window.GKReceipts=Object.freeze({open,invalidate,clear});
})();