/* PhonePe Payment Gateway v2 for GoKnottiness.
 * Disabled unless PHONEPE_PG_ENABLED=true and production/sandbox merchant credentials are configured.
 * All amounts come from already-reserved database orders; never from the browser.
 * Status is verified against PhonePe server, never via redirect parameters.
 */
import { createClient } from "npm:@supabase/supabase-js@2.95.0";

type PaymentRow={order_id:string;merchant_order_id:string;amount_paise:number;state:string;checkout_url:string|null;provider_order_id:string|null};
const site="https://goknottiness.com";
const origins=new Set([site,"https://www.goknottiness.com"]);
const project=Deno.env.get("SUPABASE_URL")||"";
const mode=Deno.env.get("PHONEPE_PG_MODE")==="live"?"live":"sandbox";
const enabled=Deno.env.get("PHONEPE_PG_ENABLED")==="true";
const clientId=Deno.env.get("PHONEPE_CLIENT_ID")||"";
const clientSecret=Deno.env.get("PHONEPE_CLIENT_SECRET")||"";
const clientVersion=Deno.env.get("PHONEPE_CLIENT_VERSION")||"";
const username=Deno.env.get("PHONEPE_WEBHOOK_USERNAME")||"";
const password=Deno.env.get("PHONEPE_WEBHOOK_PASSWORD")||"";
const configured=enabled&&!!clientId&&!!clientSecret&&!!clientVersion&&!!username&&!!password&&!!project;
const authUrl=mode==="live"?
  "https://api.phonepe.com/apis/identity-manager/v1/oauth/token":
  "https://api-preprod.phonepe.com/apis/pg-sandbox/v1/oauth/token";
const baseUrl=mode==="live"?
  "https://api.phonepe.com/apis/pg/checkout/v2":
  "https://api-preprod.phonepe.com/apis/pg-sandbox/checkout/v2";
function key(name:string,legacy:string):string{
 const raw=Deno.env.get(name);
 if(raw){try{const obj=JSON.parse(raw);if(typeof obj.default==="string")return obj.default;}catch{}}
 return Deno.env.get(legacy)||"";
}
const secret=key("SUPABASE_SECRET_KEYS","SUPABASE_SERVICE_ROLE_KEY");
const admin=project&&secret?createClient(project,secret,{
 auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}
}):null;
function headers(req:Request):Record<string,string>{
 const origin=req.headers.get("origin")||"";
 return {"Access-Control-Allow-Origin":origins.has(origin)?origin:site,
  "Access-Control-Allow-Headers":"content-type, apikey, authorization, x-client-info",
  "Access-Control-Allow-Methods":"GET,POST,OPTIONS",
  "Cache-Control":"no-store","Vary":"Origin"};
}
function respond(req:Request,status:number,payload:Record<string,unknown>){
 return new Response(JSON.stringify(payload),{
  status,headers:{...headers(req),"Content-Type":"application/json"}
 });
}
function validOrder(x:unknown):x is string{
 return typeof x==="string"&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(x);
}
function digits(s:string){return s.replace(/\D/g,"");}
function validPhone(requested:string,stored:string):boolean{
 const a=digits(requested),b=digits(stored);
 if(!/^\d{10,13}$/.test(a)||!/^\d{10,13}$/.test(b))return false;
 return a===b||(a.length===10&&b==="91"+a)||(b.length===10&&a==="91"+b);
}
let cachedToken:{value:string;until:number}|null=null;
async function token():Promise<string>{
 if(cachedToken&&Date.now()<cachedToken.until)return cachedToken.value;
 const params=new URLSearchParams({client_id:clientId,client_secret:clientSecret,client_version:clientVersion,grant_type:"client_credentials"});
 const response=await fetch(authUrl,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:params,signal:AbortSignal.timeout(8000)});
 const json=await response.json().catch(()=>({}));
 if(!response.ok||typeof json.access_token!=="string")throw Error("PhonePe authentication unavailable");
 const until=Number(json.expires_at)>Date.now()/1000?Number(json.expires_at)*1000-45000:Date.now()+45000;
 cachedToken={value:json.access_token,until};
 return json.access_token;
}
async function phonepe(url:string,method:"GET"|"POST",body?:Record<string,unknown>):Promise<any>{
 const bearer=await token();
 const response=await fetch(url,{method,headers:{"Content-Type":"application/json","Authorization":"O-Bearer "+bearer},
  body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(10000)});
 const result=await response.json().catch(()=>({}));
 if(!response.ok)throw Error("PhonePe gateway request was rejected (HTTP "+response.status+")");
 return result;
}
async function storedOrder(id:string){
 if(!admin)throw Error("Payment backend not initialized");
 const {data,error}=await admin.from("gk_orders")
  .select("id,channel,status,reserved_until,total_inr,customer_phone,receipt_no,payment_method")
  .eq("id",id).maybeSingle();
 if(error)throw Error("Unable to check order");
 return data;
}
async function storedPayment(id:string):Promise<PaymentRow|null>{
 if(!admin)throw Error("Payment backend not initialized");
 const {data,error}=await admin.from("gk_phonepe_payments")
  .select("order_id,merchant_order_id,amount_paise,state,checkout_url,provider_order_id")
  .eq("order_id",id).maybeSingle();
 if(error)throw Error("Unable to check payment record");
 return data as PaymentRow|null;
}
async function setPay(id:string,changes:Record<string,unknown>){
 if(!admin)throw Error("Payment backend not initialized");
 const {error}=await admin.from("gk_phonepe_payments")
 .update({...changes,updated_at:new Date().toISOString()}).eq("order_id",id);
 if(error)throw Error("Unable to update gateway payment state");
}
function checkoutLink(raw:unknown):string|null{
 if(typeof raw!=="string")return null;
 try{
  const u=new URL(raw);
  if(u.protocol!=="https:"||!(u.hostname==="phonepe.com"||u.hostname.endsWith(".phonepe.com")))return null;
  return u.href;
 }catch{return null;}
}
async function initiate(req:Request,id:string,customerPhone:string){
 if(!admin)return respond(req,503,{status:"unavailable"});
 const order=await storedOrder(id);
 if(!order||order.channel!=="online"||!validPhone(customerPhone,order.customer_phone))
  return respond(req,404,{status:"not_found",message:"Reservation not found"});
 if(order.status!=="reserved")
  return respond(req,409,{status:"unavailable",message:"Only an active reservation can be paid"});
 const secs=Math.floor((new Date(order.reserved_until).getTime()-Date.now())/1000);
 if(secs<420)return respond(req,409,{status:"expired",message:"Reservation is too close to expiry for a safe payment"});
 const amount=Number(order.total_inr)*100;
 if(!Number.isSafeInteger(amount)||amount<100)
  return respond(req,422,{status:"invalid_amount",message:"Invalid saved order amount"});
 const existing=await storedPayment(id);
 if(existing){
  if(existing.checkout_url&&existing.state==="pending")
   return respond(req,200,{status:"pending",order_id:id,redirect_url:existing.checkout_url});
  return respond(req,409,{status:existing.state,message:"Payment already created; check the status before attempting another payment"});
 }
 const merchantId="GK_"+id.replace(/-/g,"");
 const {error}=await admin.from("gk_phonepe_payments").insert({
  order_id:id,merchant_order_id:merchantId,amount_paise:amount,state:"initiating"
 });
 if(error)return respond(req,409,{status:"duplicate",message:"Payment initiation was already requested"});
 try{
  const result=await phonepe(baseUrl+"/pay","POST",{
   merchantOrderId:merchantId,amount,
   expireAfter:Math.max(300,Math.min(900,secs-120)),
   paymentFlow:{type:"PG_CHECKOUT",merchantUrls:{redirectUrl:site+"/payment-status.html?order="+encodeURIComponent(id)}},
   disablePaymentRetry:true,
   metaInfo:{udf1:id}
  });
  const url=checkoutLink(result.redirectUrl);
  if(!url||result.state!=="PENDING")throw Error("PhonePe returned an invalid payment link");
  await setPay(id,{state:"pending",checkout_url:url,provider_order_id:String(result.orderId||"")});
  return respond(req,200,{status:"pending",order_id:id,redirect_url:url});
 }catch{
  // Provider may have created payment before a network failure.
  // Do not automatically create a second transaction under the same merchant ID.
  await setPay(id,{state:"initiation_uncertain",last_error:"Initiation failed or response timed out; reconcile through status before retrying"});
  return respond(req,502,{status:"initiation_uncertain",message:"PhonePe initiation could not be confirmed; no second charge was attempted"});
 }
}
async function checkStatus(id:string):Promise<Record<string,unknown>>{
 const payment=await storedPayment(id);
 if(!payment)return {status:"not_started"};
 if(!configured)return {status:"not_configured"};
 if(payment.state==="completed"||payment.state==="paid_review")
  return {status:payment.state};
 const result=await phonepe(baseUrl+"/order/"+encodeURIComponent(payment.merchant_order_id)+"/status","GET");
 const state=String(result.state||"").toUpperCase();
 const amount=Number(result.amount);
 if(state==="COMPLETED"){
  if(!Number.isSafeInteger(amount)||amount!==Number(payment.amount_paise))
   return {status:"amount_mismatch",message:"Provider amount does not match the saved order; manual review required"};
  const modes=Array.isArray(result.paymentDetails)?result.paymentDetails:[];
  const primary=modes.find((p:any)=>p.state==="COMPLETED")||modes[0]||{};
  const paymentMode=String(primary.paymentMode||"");
  const method=paymentMode.startsWith("UPI")?"upi":paymentMode.startsWith("CARD")?"card":"other";
  if(!admin)throw Error("Payment database unavailable");
  const {data,error}=await admin.rpc("gk_phonepe_finalize",{
    p_order_id:id,p_merchant_order_id:payment.merchant_order_id,p_amount_paise:amount,
    p_payment_method:method,p_provider_transaction_id:primary.transactionId?String(primary.transactionId):null,
  });
  if(error)throw Error("Verified payment could not be finalized; staff reconciliation required");
  return {status:data?.result||"paid_review",receipt_no:data?.receipt_no||null};
 }
 if(state==="FAILED"){
  if(payment.state!=="completed")await setPay(id,{state:"failed",verified_at:new Date().toISOString()});
  return {status:"failed"};
 }
 return {status:"pending"};
}
async function sha256(raw:string):Promise<string>{
 const hash=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(raw));
 return Array.from(new Uint8Array(hash)).map(n=>n.toString(16).padStart(2,"0")).join("");
}
function equalConstant(a:string,b:string):boolean{
 if(a.length!==b.length)return false;
 let same=0;for(let i=0;i<a.length;i++)same|=a.charCodeAt(i)^b.charCodeAt(i);
 return same===0;
}
async function webhook(req:Request,payload:any){
 if(!configured||!username||!password||!admin)return respond(req,503,{status:"not_configured"});
 const expected=await sha256(username+":"+password);
 const authorization=(req.headers.get("authorization")||"").replace(/^SHA256\s+/i,"").trim();
 if(!equalConstant(authorization.toLowerCase(),expected))
  return respond(req,401,{status:"invalid_signature"});
 if(!["checkout.order.completed","checkout.order.failed"].includes(payload?.event))
  return respond(req,200,{status:"ignored"});
 const mid=String(payload?.payload?.merchantOrderId||"");
 if(!/^GK_[a-f0-9]{32}$/i.test(mid))return respond(req,200,{status:"ignored"});
 const raw=mid.slice(3);
 const id=raw.slice(0,8)+"-"+raw.slice(8,12)+"-"+raw.slice(12,16)+"-"+raw.slice(16,20)+"-"+raw.slice(20);
 const payment=await storedPayment(id);
 if(!payment||payment.merchant_order_id!==mid)return respond(req,200,{status:"unknown_order"});
 // Do not rely solely on the webhook body; verify with PhonePe's status endpoint.
 // The completion can be reconciled by the customer's return page as well.
 try{
  const out=await checkStatus(id);
  return respond(req,200,{status:out.status});
 }catch{
  return respond(req,503,{status:"verification_deferred"});
 }
}
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:headers(req)});
 const url=new URL(req.url);
 if(req.method==="GET"&&url.searchParams.get("action")==="config")
  return respond(req,200,{enabled:configured,provider:"phonepe",mode:configured?mode:null});
 if(req.method!=="POST")return respond(req,405,{status:"method_not_allowed"});
 let data:any;
 try{data=await req.json()}catch{return respond(req,400,{status:"invalid_json"})}
 if(data&&typeof data.event==="string")return await webhook(req,data);
 if(!origins.has(req.headers.get("origin")||""))
  return respond(req,403,{status:"not_allowed"});
 if(!configured||!admin)return respond(req,200,{status:"not_configured",message:"PhonePe gateway is not activated"});
 if(!validOrder(data?.order_id)||typeof data?.phone!=="string")
  return respond(req,400,{status:"invalid_request",message:"Reservation and customer phone are required"});
 try{
  if(data.action==="create")return await initiate(req,data.order_id,data.phone);
  if(data.action==="status"){
   const order=await storedOrder(data.order_id);
   if(!order||!validPhone(data.phone,order.customer_phone))
    return respond(req,404,{status:"not_found"});
   return respond(req,200,await checkStatus(data.order_id));
  }
  return respond(req,400,{status:"invalid_action"});
 }catch{
  return respond(req,503,{status:"verification_unavailable",message:"Payment service temporarily unavailable; check the payment status before trying again"});
 }
});