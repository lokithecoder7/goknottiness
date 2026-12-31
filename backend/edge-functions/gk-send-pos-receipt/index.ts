/* GoKnottiness POS WhatsApp receipt sender.
   Requires approved Meta utility template, and server-side secrets.
   Browser controls stock/bill only; receipt is reconstructed from saved order.
   At-most-once transmission reduces accidental duplicate receipt messages.
*/
import { createClient } from "npm:@supabase/supabase-js@2.95.0";

const projectUrl = Deno.env.get("SUPABASE_URL") || "";
function defaultKey(jsonVar: string, legacy: string): string {
  const raw = Deno.env.get(jsonVar);
  if (raw) {
    try {
      const value = JSON.parse(raw);
      if (typeof value.default === "string") return value.default;
    } catch {}
  }
  return Deno.env.get(legacy) || "";
}
const publicKey = defaultKey("SUPABASE_PUBLISHABLE_KEYS","SUPABASE_ANON_KEY");
const secretKey = defaultKey("SUPABASE_SECRET_KEYS","SUPABASE_SERVICE_ROLE_KEY");
const allowedOrigins = new Set(["https://goknottiness.com","https://www.goknottiness.com"]);
function cors(req:Request):Record<string,string> {
  const origin=req.headers.get("origin") || "";
  return {
    "Access-Control-Allow-Origin":allowedOrigins.has(origin)?origin:"https://goknottiness.com",
    "Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods":"POST,OPTIONS",
    "Vary":"Origin",
  };
}
function reply(req:Request,code:number,result:Record<string,unknown>) {
  return new Response(JSON.stringify(result),{
    status:code,headers:{...cors(req),"Content-Type":"application/json","Cache-Control":"no-store"},
  });
}
function phoneForWhatsApp(value:string):string|null {
  const raw=value.trim(),digits=raw.replace(/\D/g,"");
  if(/^[6-9]\d{9}$/.test(digits))return "91"+digits;
  if(/^0[6-9]\d{9}$/.test(digits))return "91"+digits.slice(1);
  if(/^91[6-9]\d{9}$/.test(digits))return digits;
  if(raw.startsWith("+") && /^\d{8,15}$/.test(digits))return digits;
  return null;
}
function money(input:unknown):string {
  const n=Number(input);
  return Number.isFinite(n)?n.toLocaleString("en-IN",{maximumFractionDigits:2}):"0";
}
type Line={sku:string;quantity:number;unit_mrp_inr:number;product_id:number;shade_name:string|null};
function receiptItems(rows:Line[],productNames:Map<number,string>):string {
  const descriptions=rows.map(row=>{
    const product=productNames.get(row.product_id)||"Yarn";
    const code=String(row.sku||"").trim().toUpperCase();
    const shade=String(row.shade_name||"").trim();
    const placeholder=/^(?:shade name unverified|colou?r name not listed|name not specified|not specified|unspecified|unknown|n\/?a|not available|tbd|pending verification)$/i;
    const hasName=shade&&shade.toUpperCase()!==code&&!placeholder.test(shade);
    return product+(hasName?" "+shade:"")+" ("+code+") x"+row.quantity+" = ₹"+money(row.quantity*row.unit_mrp_inr);
  });
  let result="";
  const limit=680;
  for(let i=0;i<descriptions.length;i++){
    const next=descriptions[i];
    const remaining=descriptions.length-i-1;
    const suffix=remaining?"; +"+remaining+" other shades (full details on paper receipt)":"";
    if(result.length+(result?2:0)+next.length+suffix.length>limit){
      result+=(result?"; ":"")+"+"+(descriptions.length-i)+" other shades (full details on paper receipt)";
      break;
    }
    result+=(result?"; ":"")+next;
  }
  return result||"Please refer to paper receipt for purchased shades";
}
Deno.serve(async(req:Request)=>{
  if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors(req)});
  if(req.method!=="POST")return reply(req,405,{status:"error",message:"POST required"});
  if(!allowedOrigins.has(req.headers.get("origin")||""))
    return reply(req,403,{status:"forbidden",message:"Origin not authorized"});
  if(!projectUrl||!publicKey||!secretKey)
    return reply(req,503,{status:"not_configured",message:"Supabase credentials unavailable"});
  const authorization=req.headers.get("authorization")||"";
  if(!/^Bearer [^\s]+$/.test(authorization))
    return reply(req,401,{status:"unauthorized",message:"Staff sign-in required"});
  const token=authorization.slice(7);
  const staff=createClient(projectUrl,publicKey,{
    auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
    global:{headers:{Authorization:"Bearer "+token}},
  });
  const {data:userData,error:userError}=await staff.auth.getUser(token);
  if(userError||!userData?.user?.id)
    return reply(req,401,{status:"unauthorized",message:"Staff session expired"});
  const {data:isStaff,error:roleError}=await staff.rpc("gk_is_staff");
  if(roleError||!isStaff)
    return reply(req,403,{status:"forbidden",message:"Staff permission required"});
  let payload:{order_id?:unknown;customer_opt_in?:unknown};
  try{payload=await req.json()}catch{return reply(req,400,{status:"error",message:"Invalid JSON"})}
  const orderId=String(payload?.order_id||"");
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(orderId))
    return reply(req,400,{status:"error",message:"Invalid saved order ID"});
  if(payload.customer_opt_in!==true)
    return reply(req,200,{status:"consent_required",message:"No customer consent for WhatsApp receipt"});

  const admin=createClient(projectUrl,secretKey,{auth:{
    persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,
  }});
  const {data:order,error:orderError}=await admin.from("gk_orders")
    .select("id,channel,status,customer_name,customer_phone,receipt_no,total_inr,payment_method,created_at,created_by")
    .eq("id",orderId).maybeSingle();
  if(orderError)return reply(req,502,{status:"error",message:"Could not load saved bill"});
  if(!order||order.channel!=="pos"||order.status!=="completed")
    return reply(req,409,{status:"error",message:"A completed POS bill is required"});
  if(order.created_by!==userData.user.id)
    return reply(req,403,{status:"forbidden",message:"Only the staff member who completed this sale may submit its receipt"});
  const phone=phoneForWhatsApp(String(order.customer_phone||""));
  if(!phone)return reply(req,200,{status:"invalid_phone",message:"Customer phone is not a valid WhatsApp number"});
  const accessToken=Deno.env.get("WA_ACCESS_TOKEN")||"";
  const phoneNumberId=Deno.env.get("WA_PHONE_NUMBER_ID")||"";
  const templateName=Deno.env.get("WA_TEMPLATE_NAME")||"";
  const language=Deno.env.get("WA_TEMPLATE_LANGUAGE")||"en";
  const graphVersion=Deno.env.get("WA_GRAPH_VERSION")||"v24.0";
  if(!accessToken||!/^\d{6,20}$/.test(phoneNumberId)||!/^[a-z][a-z0-9_]{2,120}$/.test(templateName))
    return reply(req,200,{status:"not_configured",message:"Meta WhatsApp credentials or approved receipt template not configured"});
  const {data:previous,error:previousError}=await admin.from("gk_whatsapp_deliveries")
    .select("status,attempted_at").eq("order_id",orderId).maybeSingle();
  if(previousError)return reply(req,502,{status:"error",message:"Cannot check receipt delivery log"});
  if(previous)return reply(req,200,{status:previous.status,duplicate:true,message:"A WhatsApp receipt attempt already exists; automatic resending is blocked"});

  const {data:lines,error:linesError}=await admin.from("gk_order_lines")
    .select("sku,quantity,unit_mrp_inr,product_id,shade_name").eq("order_id",orderId).order("sku");
  if(linesError||!lines?.length)return reply(req,502,{status:"error",message:"Could not retrieve saved bill items"});
  const productIds=[...new Set(lines.map(x=>x.product_id).filter((x):x is number=>Number.isInteger(x)))];
  const {data:products,error:productError}=await admin.from("gk_products").select("id,name").in("id",productIds);
  if(productError)return reply(req,502,{status:"error",message:"Could not retrieve saved product names"});
  const names=new Map<number,string>((products||[]).map(p=>[p.id,p.name]));
  const summary=receiptItems(lines as Line[],names);
  const purchasedAt=new Date(order.created_at).toLocaleString("en-IN",{
    timeZone:"Asia/Kolkata",day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit",
  });
  const values=[
    String(order.customer_name||"Customer").slice(0,80),
    String(order.receipt_no),
    summary,
    money(order.total_inr),
    String(order.payment_method||"other").toUpperCase(),
    purchasedAt,
  ];
  const now=new Date().toISOString();
  const {error:insertError}=await admin.from("gk_whatsapp_deliveries").insert({
    order_id:orderId,status:"processing",template_name:templateName,
    attempted_at:now,consent_at:now,updated_at:now,
  });
  if(insertError){
    if(insertError.code==="23505")
      return reply(req,200,{status:"processing",duplicate:true,message:"Receipt already queued"});
    return reply(req,502,{status:"error",message:"Could not create a receipt delivery record"});
  }
  try{
    const res=await fetch("https://graph.facebook.com/"+graphVersion+"/"+phoneNumberId+"/messages",{
      method:"POST",
      headers:{"Authorization":"Bearer "+accessToken,"Content-Type":"application/json"},
      body:JSON.stringify({
        messaging_product:"whatsapp",recipient_type:"individual",to:phone,type:"template",
        template:{name:templateName,language:{code:language},
          components:[{type:"body",parameters:values.map(text=>({type:"text",text}))}]},
      }),
      signal:AbortSignal.timeout(12000),
    });
    const response=await res.json().catch(()=>({}));
    if(!res.ok||!response?.messages?.[0]?.id){
      const providerError=String(response?.error?.message||("Meta API HTTP "+res.status)).slice(0,300);
      await admin.from("gk_whatsapp_deliveries").update({
        status:"failed",last_error:providerError,updated_at:new Date().toISOString(),
      }).eq("order_id",orderId);
      return reply(req,200,{status:"failed",message:"Meta rejected the WhatsApp receipt: "+providerError});
    }
    const messageId=String(response.messages[0].id);
    await admin.from("gk_whatsapp_deliveries").update({
      status:"submitted",message_id:messageId,updated_at:new Date().toISOString(),
    }).eq("order_id",orderId);
    return reply(req,200,{status:"submitted",message:"Receipt submitted to WhatsApp (delivery confirmation not available)"});
  }catch{
    await admin.from("gk_whatsapp_deliveries").update({
      status:"failed",last_error:"Meta API timeout; submission may have succeeded, no automatic retry",
      updated_at:new Date().toISOString(),
    }).eq("order_id",orderId);
    return reply(req,200,{status:"uncertain",message:"WhatsApp submission uncertain; automatic retry disabled to avoid duplicates"});
  }
});
