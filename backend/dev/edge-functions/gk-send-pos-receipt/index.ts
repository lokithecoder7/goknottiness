/* GoKnottiness development-only WhatsApp receipt simulator.
 * Validates exactly the same trust boundary as real receipt submission:
 * - DEV Supabase project and origin, authenticated staff, completed own POS sale
 * - explicit customer consent, valid customer phone, item and total checks
 * - one simulation audit per order (no real phone numbers stored)
 * Never calls Meta, wa.me, or any external messaging endpoint.
 */
import { createClient } from "npm:@supabase/supabase-js@2.95.0";
const expectedUrl="https://zxzudirblgbrafizmvha.supabase.co";
const allowedOrigin="https://dev.goknottiness.com";
function defaultKey(jsonName:string,legacyName:string):string {
  const raw=Deno.env.get(jsonName)||"";
  if(raw){try{
    const value=JSON.parse(raw);
    if(typeof value.default==="string")return value.default;
  }catch(_){/* fallback to direct environment key */}}
  return Deno.env.get(legacyName)||"";
}
function headers(origin:string):Record<string,string>{
  return {
    "Content-Type":"application/json; charset=utf-8",
    "Cache-Control":"no-store",
    "Vary":"Origin",
    "Access-Control-Allow-Origin":origin===allowedOrigin?allowedOrigin:"null",
    "Access-Control-Allow-Headers":"authorization,apikey,content-type,x-client-info",
    "Access-Control-Allow-Methods":"POST,OPTIONS",
  };
}
function reply(origin:string,status:number,body:Record<string,unknown>):Response{
  return new Response(JSON.stringify(body),{status,headers:headers(origin)});
}
function validPhone(value:string):boolean {
  const raw=value.trim(),digits=raw.replace(/\D/g,"");
  return /^[6-9]\d{9}$/.test(digits)
      || /^0[6-9]\d{9}$/.test(digits)
      || /^91[6-9]\d{9}$/.test(digits)
      || (raw.startsWith("+")&&/^\d{8,15}$/.test(digits));
}
type ReceiptLine={quantity:number;unit_mrp_inr:number;sku:string};
Deno.serve(async(req:Request)=>{
  const origin=req.headers.get("origin")||"";
  if(req.method==="OPTIONS")
    return origin===allowedOrigin
      ?new Response(null,{status:204,headers:headers(origin)})
      :reply(origin,403,{status:"forbidden",message:"Development origin only"});
  if(origin!==allowedOrigin)return reply(origin,403,{status:"forbidden",message:"Development origin only"});
  if(req.method!=="POST")return reply(origin,405,{status:"error",message:"POST required"});
  const projectUrl=(Deno.env.get("SUPABASE_URL")||"").replace(/\/$/,"");
  const publicKey=defaultKey("SUPABASE_PUBLISHABLE_KEYS","SUPABASE_ANON_KEY");
  const secretKey=defaultKey("SUPABASE_SECRET_KEYS","SUPABASE_SERVICE_ROLE_KEY");
  if(projectUrl!==expectedUrl||!publicKey||!secretKey)
    return reply(origin,503,{status:"not_configured",message:"Development service is unavailable"});
  const authorization=req.headers.get("authorization")||"";
  if(!/^Bearer [^\s]+$/.test(authorization))
    return reply(origin,401,{status:"unauthorized",message:"Staff sign-in required"});
  const token=authorization.slice(7);
  try {
    const staff=createClient(projectUrl,publicKey,{
      auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
      global:{headers:{Authorization:"Bearer "+token}}
    });
    const {data:user,error:userError}=await staff.auth.getUser(token);
    if(userError||!user?.user?.id)
      return reply(origin,401,{status:"unauthorized",message:"Staff session expired"});
    const {data:isStaff,error:staffError}=await staff.rpc("gk_is_staff");
    if(staffError||isStaff!==true)
      return reply(origin,403,{status:"forbidden",message:"Staff permission required"});
    const requestBody=await req.text();
    if(requestBody.length>500)
      return reply(origin,400,{status:"error",message:"Invalid receipt request"});
    let body:{order_id?:unknown;customer_opt_in?:unknown};
    try{body=JSON.parse(requestBody)}catch(_){
      return reply(origin,400,{status:"error",message:"Invalid receipt request"});
    }
    const orderId=String(body?.order_id||"");
    if(!/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(orderId))
      return reply(origin,400,{status:"error",message:"Invalid saved order reference"});
    if(body?.customer_opt_in!==true)
      return reply(origin,200,{status:"consent_required",message:"Simulation not run: receipt consent not selected"});
    const admin=createClient(projectUrl,secretKey,{
      auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}
    });
    const {data:order,error:orderError}=await admin.from("gk_orders")
      .select("id,channel,status,customer_phone,receipt_no,total_inr,created_by")
      .eq("id",orderId).maybeSingle();
    if(orderError)
      return reply(origin,502,{status:"error",message:"Could not load saved bill"});
    if(!order||order.channel!=="pos"||order.status!=="completed")
      return reply(origin,409,{status:"error",message:"A completed POS test bill is required"});
    if(order.created_by!==user.user.id)
      return reply(origin,403,{status:"forbidden",message:"Only the staff member who saved this bill may simulate its receipt"});
    if(!validPhone(String(order.customer_phone||"")))
      return reply(origin,200,{status:"invalid_phone",message:"A valid test phone number is required"});
    const {data:lines,error:linesError}=await admin.from("gk_order_lines")
      .select("sku,quantity,unit_mrp_inr").eq("order_id",orderId).order("sku");
    if(linesError||!lines?.length)
      return reply(origin,502,{status:"error",message:"Could not load saved bill items"});
    const data=lines as ReceiptLine[];
    if(data.some(line=>!Number.isInteger(line.quantity)||line.quantity<1||
      !Number.isInteger(line.unit_mrp_inr)||line.unit_mrp_inr<0))
      return reply(origin,409,{status:"error",message:"Invalid bill line detected"});
    const calculated=data.reduce((sum,line)=>sum+line.quantity*line.unit_mrp_inr,0);
    if(!Number.isSafeInteger(calculated)||calculated!==order.total_inr)
      return reply(origin,409,{status:"error",message:"Saved receipt total did not match line items"});
    // At-most-once simulation. Records only receipt totals, never test contact details.
    const {error:insertError}=await admin.from("gk_qa_whatsapp_receipts").insert({
      order_id:orderId,staff_id:user.user.id,receipt_no:order.receipt_no,
      item_count:data.reduce((sum,line)=>sum+line.quantity,0),
      total_inr:calculated,status:"simulated"
    });
    if(insertError&&insertError.code!=="23505")
      return reply(origin,502,{status:"error",message:"Could not save test receipt audit"});
    return reply(origin,200,{
      status:"simulated",duplicate:!!insertError,
      message:"Development receipt simulation passed. No WhatsApp message was sent.",
      receipt_no:order.receipt_no,total_inr:calculated,
      items:data.reduce((sum,line)=>sum+line.quantity,0)
    });
  }catch(err){
    console.error("GoKnottiness DEV receipt simulator:",err instanceof Error?err.name:"Unknown error");
    return reply(origin,503,{status:"error",message:"Receipt simulation could not complete. The saved bill is unaffected."});
  }
});
