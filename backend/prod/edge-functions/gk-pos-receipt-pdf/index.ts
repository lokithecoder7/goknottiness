/* GoKnottiness POS PDF receipts. Dev never sends an external WhatsApp message.
 * After dev approval, the same implementation may be promoted with live delivery
 * enabled and an approved Meta utility template with a DOCUMENT header.
 * PDF is generated from saved, server-verified order data; clients cannot
 * alter names, amounts, recipient, or order ownership.
 */
import { createClient } from "npm:@supabase/supabase-js@2.95.0";
import { PDFDocument, PageSizes, StandardFonts, rgb } from "npm:pdf-lib@1.17.1";
import { GK_BRAND_ICON_B64 } from "./brand-icon.ts";

const ALLOWED_ORIGINS=new Set(["https://goknottiness.com","https://www.goknottiness.com"]);
const LIVE_DELIVERY=true; // Requires the approved Meta PDF utility template and secret credentials.
const projectUrl=Deno.env.get("SUPABASE_URL")||"";
function envKey(jsonName:string,legacyName:string):string {
  const raw=Deno.env.get(jsonName);
  if(raw){try{const obj=JSON.parse(raw);if(typeof obj.default==="string")return obj.default}catch{}}
  return Deno.env.get(legacyName)||"";
}
const publishable=envKey("SUPABASE_PUBLISHABLE_KEYS","SUPABASE_ANON_KEY");
const serviceKey=envKey("SUPABASE_SECRET_KEYS","SUPABASE_SERVICE_ROLE_KEY");
const placeholder=/^(?:shade name unverified|colou?r name not listed|name not specified|not specified|unspecified|unknown|n\/?a|not available|tbd|pending verification)$/i;
const money=(amount:number)=>"INR "+Number(amount).toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2});
const clean=(value:unknown)=>String(value??"").trim();
function cors(req:Request):Record<string,string>{
  const origin=req.headers.get("origin")||"";
  return {
    "Access-Control-Allow-Origin":ALLOWED_ORIGINS.has(origin)?origin:"https://goknottiness.com",
    "Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods":"POST,OPTIONS",
    "Access-Control-Expose-Headers":"Content-Disposition",
    "Vary":"Origin",
    "Cache-Control":"no-store",
  };
}
function reply(req:Request,code:number,data:Record<string,unknown>):Response {
  return new Response(JSON.stringify(data),{status:code,headers:{...cors(req),"Content-Type":"application/json; charset=utf-8"}});
}
type PurchasedItem={name:string;detail:string;quantity:number;price:number};
type SavedOrder={id:string;receipt_no:number;customer_name:string;customer_phone:string;payment_method:string;created_at:string;completed_at:string|null;total_inr:number;channel:string;status:string};
function phoneForWhatsApp(value:string):string|null {
  const raw=value.trim(),digits=raw.replace(/\D/g,"");
  if(/^[6-9]\d{9}$/.test(digits))return "91"+digits;
  if(/^0[6-9]\d{9}$/.test(digits))return "91"+digits.slice(1);
  if(/^91[6-9]\d{9}$/.test(digits))return digits;
  if(raw.startsWith("+")&&/^\d{8,15}$/.test(digits))return digits;
  return null;
}
function validShade(value:unknown,sku:string):string {
  const name=clean(value);
  return name&&name.toUpperCase()!==sku.toUpperCase()&&!placeholder.test(name)?name:"";
}
async function savedReceipt(admin:ReturnType<typeof createClient>,id:string):Promise<{order:SavedOrder,items:PurchasedItem[]}> {
  const {data:order,error:orderError}=await admin.from("gk_orders")
    .select("id,receipt_no,customer_name,customer_phone,payment_method,created_at,completed_at,total_inr,channel,status")
    .eq("id",id).maybeSingle();
  if(orderError)throw Error("Unable to load saved receipt");
  if(!order||order.channel!=="pos"||order.status!=="completed")throw Error("Only completed in-store bills can be shared");
  const [trackedRes,manualRes]=await Promise.all([
    admin.from("gk_order_lines").select("id,sku,product_id,shade_name,quantity,unit_mrp_inr").eq("order_id",id).order("id"),
    admin.from("gk_pos_manual_lines").select("id,line_index,item_name,quantity,unit_price_inr,unit_label").eq("order_id",id).order("line_index"),
  ]);
  if(trackedRes.error||manualRes.error)throw Error("Unable to load saved receipt items");
  const tracked=trackedRes.data||[],manual=manualRes.data||[];
  if(!tracked.length&&!manual.length)throw Error("Receipt has no saved items");
  const productIds=[...new Set(tracked.map(r=>r.product_id).filter((n):n is number=>Number.isInteger(n)))];
  const skus=[...new Set(tracked.map(r=>clean(r.sku).toUpperCase()).filter(Boolean))];
  const [pRes,stockRes]=await Promise.all([
    productIds.length?admin.from("gk_products").select("id,name").in("id",productIds):Promise.resolve({data:[],error:null}),
    skus.length?admin.from("gk_stock").select("sku,shade_name").in("sku",skus):Promise.resolve({data:[],error:null}),
  ]);
  if(pRes.error||stockRes.error)throw Error("Unable to load product details");
  const productNames=new Map<number,string>((pRes.data||[]).map(p=>[p.id,clean(p.name)]));
  const verifiedNames=new Map<string,string>((stockRes.data||[]).map(s=>[clean(s.sku).toUpperCase(),clean(s.shade_name)]));
  const items:PurchasedItem[]=[
    ...tracked.map(l=>{
      const sku=clean(l.sku).toUpperCase(),actualName=productNames.get(l.product_id)||"Yarn";
      const shade=validShade(l.shade_name,sku)||validShade(verifiedNames.get(sku),sku);
      return {name:actualName,detail:shade?shade+" · "+sku:sku,quantity:Number(l.quantity),price:Number(l.unit_mrp_inr)};
    }),
    ...manual.map(l=>({
      name:clean(l.item_name),detail:"",quantity:Number(l.quantity),price:Number(l.unit_price_inr)
    }))
  ];
  if(items.length>100||items.some(l=>!l.name||!Number.isInteger(l.quantity)||l.quantity<1||l.quantity>9999||!Number.isInteger(l.price)||l.price<0))
    throw Error("Saved line data is invalid");
  const total=items.reduce((sum,l)=>sum+l.quantity*l.price,0);
  if(total!==Number(order.total_inr))throw Error("Saved receipt totals do not reconcile");
  return {order:order as SavedOrder,items};
}
// Standard PDF font encodes Latin characters. Reject unsupported characters
// rather than silently changing a customer's name or product description.
function printable(value:unknown):string {
  const text=clean(value).replace(/\s+/g," ");
  if(/[^\u0020-\u007e\u00a1-\u00ff]/.test(text))
    throw Error("Receipt contains non-Latin characters requiring a Unicode PDF font");
  return text;
}
async function buildPdf(order:SavedOrder,items:PurchasedItem[]):Promise<Uint8Array>{
  const pdf=await PDFDocument.create();
  pdf.setTitle("GoKnottiness Sales Receipt #"+order.receipt_no);
  pdf.setAuthor("GoKnottiness - GK Yarn Studio");
  pdf.setSubject("Customer receipt");
  // Embed the existing official GK logo mark (not a generic icon).
  const brandIcon=await pdf.embedPng(Uint8Array.from(atob(GK_BRAND_ICON_B64),c=>c.charCodeAt(0)));
  const normal=await pdf.embedFont(StandardFonts.Helvetica);
  const bold=await pdf.embedFont(StandardFonts.HelveticaBold);
  const dark=rgb(0.043,0.216,0.278),gold=rgb(0.71,0.51,0.24),grey=rgb(0.34,0.40,0.42),white=rgb(1,1,1);
  const W=PageSizes.A4[0],H=PageSizes.A4[1],margin=43;
  let page=pdf.addPage(PageSizes.A4),y=H;
  function text(t:string,x:number,yy:number,size=10,isBold=false,color=dark){
    page.drawText(printable(t),{x,y:yy,size,font:isBold?bold:normal,color});
  }
  function rightAligned(value:string,right:number,yy:number,size=9,isBold=false,color=dark){
    const label=printable(value),font=isBold?bold:normal;
    text(label,right-font.widthOfTextAtSize(label,size),yy,size,isBold,color);
  }
  function rule(yy:number){page.drawLine({start:{x:margin,y:yy},end:{x:W-margin,y:yy},thickness:.7,color:rgb(.78,.82,.81)});}
  function firstPage(){
    page.drawRectangle({x:0,y:H-149,width:W,height:149,color:dark});
    page.drawRectangle({x:margin,y:H-153,width:58,height:4,color:gold});
    page.drawImage(brandIcon,{x:W-145,y:H-129,width:89,height:89});
    page.drawText("GoKnottiness",{x:margin,y:H-63,size:27,font:bold,color:white});
    page.drawText("GK Yarn Studio",{x:margin,y:H-88,size:11,font:normal,color:white});
    page.drawText("Electronic City Phase 1, Bengaluru",{x:margin,y:H-109,size:10,font:normal,color:white});
    page.drawText("SALES RECEIPT",{x:margin,y:H-131,size:10,font:bold,color:rgb(0.95,0.84,0.61)});
    y=H-179;
    const date=new Date(order.completed_at||order.created_at).toLocaleString("en-IN",
      {timeZone:"Asia/Kolkata",day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"});
    text("Receipt no.  #"+order.receipt_no,margin,y,11,true);
    text("Date  "+date,310,y,10);
    y-=23;text("Customer  "+order.customer_name,margin,y,10);
    y-=20;text("Mobile  "+order.customer_phone,margin,y,10);
    y-=18;rule(y);y-=27;tableHeader();
  }
  function tableHeader(){
    page.drawRectangle({x:margin,y:y-8,width:W-margin*2,height:24,color:rgb(.93,.96,.96)});
    text("ITEM",margin+6,y,9,true);text("QTY",348,y,9,true);text("RATE",395,y,9,true);text("AMOUNT",474,y,9,true);
    y-=32;
  }
  function newPage(){
    page=pdf.addPage(PageSizes.A4);y=H-50;
    text("GoKnottiness  |  Receipt #"+order.receipt_no+" (continued)",margin,y,12,true);
    y-=21;rule(y);y-=28;tableHeader();
  }
  function wrap(value:string,maxWidth:number,size:number,isBold=false):string[]{
    const str=printable(value),font=isBold?bold:normal;
    const words=str.split(" "),lines:string[]=[];let line="";
    for(const word of words){
      const cand=line?line+" "+word:word;
      if(font.widthOfTextAtSize(cand,size)<=maxWidth){line=cand;continue}
      if(line){lines.push(line);line="";}
      if(font.widthOfTextAtSize(word,size)<=maxWidth){line=word;continue}
      let seg="";for(const c of word){if(seg&&font.widthOfTextAtSize(seg+c,size)>maxWidth){lines.push(seg);seg=c}else seg+=c}
      line=seg;
    }
    if(line)lines.push(line);
    return lines.length?lines:[""];
  }
  firstPage();
  for(const item of items){
    const main=wrap(item.name,282,10,true),detail=item.detail?wrap(item.detail,282,8):[];
    const rowHeight=Math.max(31,main.length*13+detail.length*11+10);
    if(y-rowHeight<105)newPage();
    let yy=y;for(const line of main){text(line,margin+5,yy,10,true);yy-=13}
    for(const line of detail){text(line,margin+5,yy,8,false,grey);yy-=11}
    text(String(item.quantity),348,y,10);
    rightAligned(money(item.price),465,y,9);
    rightAligned(money(item.price*item.quantity),W-margin-4,y,9);
    y-=rowHeight;rule(y+7);y-=10;
  }
  if(y<150)newPage();
  const qty=items.reduce((sum,i)=>sum+i.quantity,0);
  text("Total quantity  "+qty,margin,y,10,false,grey);y-=29;
  text("GRAND TOTAL",margin,y,13,true,dark);
  rightAligned(money(order.total_inr),W-margin-4,y,13,true,dark);
  y-=27;text("Payment method  "+clean(order.payment_method).toUpperCase(),margin,y,10);
  for(const p of pdf.getPages()){
    p.drawLine({start:{x:margin,y:69},end:{x:W-margin,y:69},thickness:.8,color:rgb(.82,.85,.84)});
    p.drawText("Thank you for shopping with us!  Happy crafting!",{x:margin,y:52,size:9,font:bold,color:dark});
    p.drawText("Instagram: @goknottiness  |  WhatsApp: +91 85480 91019",{x:margin,y:36,size:8,font:normal,color:grey});
  }
  return await pdf.save();
}
async function sendPdf(admin:ReturnType<typeof createClient>,order:SavedOrder,pdf:Uint8Array):Promise<{status:string,message:string,provider_message_id?:string}>{
  if(!LIVE_DELIVERY)
    return {status:"test_only",message:"Development PDF validation passed. No WhatsApp message was sent."};
  const accessToken=Deno.env.get("WA_ACCESS_TOKEN")||"";
  const numberId=Deno.env.get("WA_PHONE_NUMBER_ID")||"";
  const templateName=Deno.env.get("WA_PDF_TEMPLATE_NAME")||"";
  const language=Deno.env.get("WA_PDF_TEMPLATE_LANGUAGE")||"en";
  const version=Deno.env.get("WA_GRAPH_VERSION")||"v24.0";
  if(!accessToken||!(/^\d{6,20}$/).test(numberId)||!(/^[a-z][a-z0-9_]{2,120}$/).test(templateName))
    return {status:"not_configured",message:"Meta credentials or an approved PDF-document utility template are not configured."};
  const to=phoneForWhatsApp(order.customer_phone);
  if(!to)return {status:"invalid_phone",message:"Saved customer phone is not a valid WhatsApp number."};
  const {data:existing,error:lookupError}=await admin.from("gk_pdf_receipt_deliveries")
    .select("status,provider_message_id").eq("order_id",order.id).maybeSingle();
  if(lookupError)throw Error("Unable to check prior PDF deliveries");
  if(existing)return {status:existing.status,message:"This bill already has a PDF delivery attempt. Check delivery status before retrying.",
    provider_message_id:existing.provider_message_id||undefined};
  const {error:reserveError}=await admin.from("gk_pdf_receipt_deliveries")
    .insert({order_id:order.id,status:"processing"});
  if(reserveError)return {status:"duplicate",message:"A PDF send request has already started for this receipt."};
  const api="https://graph.facebook.com/"+version+"/"+numberId;
  const headers={Authorization:"Bearer "+accessToken};
  const fail=async(message:string)=>{
    await admin.from("gk_pdf_receipt_deliveries")
      .update({status:"failed",last_error:message,updated_at:new Date().toISOString()}).eq("order_id",order.id);
    return {status:"failed",message};
  };
  const media=new FormData();
  media.append("messaging_product","whatsapp");
  media.append("type","application/pdf");
  media.append("file",new Blob([new Uint8Array(pdf)],{type:"application/pdf"}),
    "GoKnottiness-Receipt-"+order.receipt_no+".pdf");
  let upload:Response;
  try{upload=await fetch(api+"/media",{method:"POST",headers,body:media})}
  catch{return await fail("Could not connect to Meta media upload. PDF was not sent.")}
  const uploadBody=await upload.json().catch(()=>({}));
  if(!upload.ok||typeof uploadBody?.id!=="string")
    return await fail("Meta rejected the PDF upload ("+upload.status+").");
  const body={messaging_product:"whatsapp",to,type:"template",
    template:{name:templateName,language:{code:language},components:[
      {type:"header",parameters:[{type:"document",document:{
        id:uploadBody.id,filename:"GoKnottiness-Receipt-"+order.receipt_no+".pdf"
      }}]}
    ]}};
  // Business-initiated PDF messages require an approved utility template
  // whose header is configured as DOCUMENT. No free-form cold messages.
  let response:Response;
  try{response=await fetch(api+"/messages",{
    method:"POST",headers:{...headers,"Content-Type":"application/json"},body:JSON.stringify(body)
  })}catch{
    // The network may have failed after Meta accepted the request.
    return {status:"processing",message:"Submission status is uncertain. Do not resend this bill automatically."};
  }
  const data=await response.json().catch(()=>({}));
  if(!response.ok)return await fail("Meta rejected the document message ("+response.status+").");
  const messageId=clean(data?.messages?.[0]?.id);
  if(!messageId)return {status:"processing",message:"Meta response had no message ID. Delivery status is uncertain."};
  await admin.from("gk_pdf_receipt_deliveries")
    .update({status:"accepted",provider_message_id:messageId,updated_at:new Date().toISOString()})
    .eq("order_id",order.id);
  return {status:"accepted",message:"WhatsApp accepted the PDF receipt. Final delivery is not yet confirmed.",provider_message_id:messageId};
}

Deno.serve(async(req:Request)=>{
  const origin=req.headers.get("origin")||"";
  if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors(req)});
  if(req.method!=="POST")return reply(req,405,{status:"error",message:"POST required"});
  if(!ALLOWED_ORIGINS.has(origin))return reply(req,403,{status:"error",message:"Origin not authorized"});
  if(!projectUrl||!publishable||!serviceKey)return reply(req,503,{status:"error",message:"Receipt service not configured"});
  const auth=req.headers.get("authorization")||"";
  if(!/^Bearer \S+$/.test(auth))return reply(req,401,{status:"error",message:"Staff login required"});
  const token=auth.slice(7),staff=createClient(projectUrl,publishable,{
    auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
    global:{headers:{Authorization:"Bearer "+token}}
  });
  const {data:user,error:userError}=await staff.auth.getUser(token);
  if(userError||!user?.user?.id)return reply(req,401,{status:"error",message:"Staff session expired"});
  const {data:isStaff,error:staffError}=await staff.rpc("gk_is_staff");
  if(staffError||isStaff!==true)return reply(req,403,{status:"error",message:"Authorized staff only"});
  let body:any;
  try{body=await req.json()}catch{return reply(req,400,{status:"error",message:"Invalid receipt request"})}
  const orderId=clean(body?.order_id),action=body?.action;
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(orderId)||!["download","send"].includes(action))
    return reply(req,400,{status:"error",message:"Invalid receipt selection"});
  if(action==="send"&&body?.customer_opt_in!==true)
    return reply(req,400,{status:"consent_required",message:"Customer consent is required before sending a PDF"});
  const admin=createClient(projectUrl,serviceKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
  try{
    const {order,items}=await savedReceipt(admin,orderId);
    if(action==="send"&&!phoneForWhatsApp(order.customer_phone))
      return reply(req,422,{status:"invalid_phone",message:"Customer phone number is not valid for WhatsApp"});
    const pdf=await buildPdf(order,items);
    if(pdf.length<100||new TextDecoder().decode(pdf.slice(0,5))!=="%PDF-")
      throw Error("PDF generation was not valid");
    if(action==="download")
      return new Response(new Uint8Array(pdf),{status:200,headers:{
        ...cors(req),"Content-Type":"application/pdf",
        "Content-Disposition":'attachment; filename="GoKnottiness-Receipt-'+order.receipt_no+'.pdf"'
      }});
    const result=await sendPdf(admin,order,pdf);
    return reply(req,200,{...result,receipt_no:order.receipt_no,pdf_bytes:pdf.length});
  }catch(err){
    const message=err instanceof Error?err.message:"Unexpected receipt service error";
    // Generic server error with no private bill data or provider credentials.
    return reply(req,422,{status:"error",message});
  }
});
